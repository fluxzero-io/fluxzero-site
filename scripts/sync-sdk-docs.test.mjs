import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { syncSdkDocs } from './sync-sdk-docs.mjs';

test('one docs sync renders both release lines, moves older notes and updates fragment navigation', async t => {
  const root = await mkdtemp(join(tmpdir(), 'sdk-docs-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = join(root, 'sdk');
  const output = join(root, 'src/content/docs/docs/about');
  const cache = join(root, 'src/data/changelog-cache.json');
  await mkdir(join(source, 'about'), { recursive: true });
  await writeFile(join(source, 'about/index.mdx'), '# Overview');
  await mkdir(join(root, 'src/data'), { recursive: true });

  const versions = [...Array.from({ length: 19 }, (_, i) => '2.0.' + (19 - i)), '1.0.0'];
  const releases = versions.map(version => ({
    version, date: '2026-10-01', body: 'Cached ' + version, url: 'https://example.com/' + version,
    year: 2026, quarter: 'Q4', quarterKey: '2026-Q4',
  }));
  // A formatted scope can look like a commit type. Rendering it again must preserve the scope.
  releases[18].body = '<li>docs: retain the scope</li>';
  await writeFile(cache, JSON.stringify({ latestVersion: versions[0], releases }));
  let requests = 0;
  await syncSdkDocs(root, source, async () => {
    requests++;
    return Response.json(['2.0.20', '1.0.1', '2.0.19', '1.0.0'].map(tag => ({
      tag_name: tag, name: tag, published_at: tag === '1.0.1' || tag === '2.0.20' ? '2026-10-02' : '2026-10-01',
      body: 'Updated ' + tag, html_url: 'https://example.com/' + tag,
    })));
  });

  const read = file => readFile(join(output, file), 'utf8');
  const first = await read('changelog.mdx');
  const second = await read('changelog-2.mdx');
  const bodies = JSON.parse(await read('changelog-release-bodies.json'));
  assert.equal(requests, 1);
  assert.match(first, /href="https:\/\/example.com\/2\.0\.20"/);
  assert.match(first, /href="https:\/\/example.com\/1\.0\.1"/);
  assert.match(first, /href="\/docs\/changelog\/page\/2\/" rel="next"/);
  const toc = JSON.parse(first.match(/^export const changelogTocScript = (.+);$/m)[1]);
  assert.ok(toc.includes('"oct-1-2026--201":2'));
  assert.match(second, /href="\/docs\/changelog\/" rel="prev"/);
  assert.deepEqual(Object.keys(bodies), ['2.0.20', '1.0.1', ...versions.slice(0, 18)]);
  assert.equal(bodies['1.0.1'], 'Updated 1.0.1');
  assert.equal(bodies['2.0.19'], 'Updated 2.0.19');
  assert.deepEqual(JSON.parse(await read('changelog-release-bodies-2.json')), {
    '2.0.1': '<li>docs: retain the scope</li>', '1.0.0': 'Updated 1.0.0',
  });
});
