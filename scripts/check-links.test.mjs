import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLinks, validateLinks } from './check-links.mjs';
const page = (html, path='/') => inspectLinks(html,path);
test('checks inline HTML, relative, absolute and nofollow links outside docs', () => {
 const pages = new Map([['/',page('<p>Read <a href="/logs/missing">guide</a><a rel="nofollow" href="https://fluxzero.io/gone">x</a><a href="relative">y</a></p>')]]);
 assert.equal(validateLinks(pages,new Set()).length,3);
});
test('follows redirects, preserves anchors and permits downloads and external links',()=>{
 const pages=new Map([['/',page('<a href="/old#ok">x</a><a href="/file.pdf">file</a><a href="https://example.org">external</a>')],['/new',page('<h2 id="ok">OK</h2>')]]);
 assert.deepEqual(validateLinks(pages,new Set(['/file.pdf']),new Map([['/old','/new/']])),[]);
});
test('fails missing anchors, broken redirect targets and redirect loops',()=>{
 const pages=new Map([['/',page('<a href="/new#missing">x</a><a href="/old">y</a><a href="/loop">z</a>')],['/new',page('<h2 id="ok">OK</h2>')]]);
 const errors=validateLinks(pages,new Set(),new Map([['/old','/gone'],['/loop','/loop']]));
 assert.equal(errors.length,3);
});

test('an SDK dispatch requires its exact release entry in the rendered changelog', () => {
    const url = 'https://github.com/fluxzero-io/fluxzero-sdk-java/releases/tag/2.26.1';
    const entry = `<a class="changelog-release__link" href="${url}">GitHub</a>`;
    const pages = new Map([
        ['/docs/changelog', page(`<a href="${url}">Reference in other notes</a>`)],
        ['/elsewhere', page(entry)],
    ]);
    const check = version => validateLinks(pages, new Set(), new Map(), version);
    assert.deepEqual(check(''), []);
    assert.match(check('2.26.1').join(), /2\.26\.1/);
    pages.set('/docs/changelog/page/2', page(entry));
    assert.deepEqual(check('2.26.1'), []);
    assert.match(check('2.26.10').join(), /2\.26\.10/);
});
