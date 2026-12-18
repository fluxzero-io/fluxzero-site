import { bindings, defineConfig } from 'cf/config';
import { corePages } from './scripts/core-pages.mjs';
import { legacyMonitoringPaths } from './src/server/legacy-redirects.mjs';

const target = process.env.CLOUDFLARE_ENV;
if (target && target !== 'preview' && target !== 'production') {
    throw new Error('Expected CLOUDFLARE_ENV to be preview or production');
}

export default defineConfig({
    accountId: 'fbb4ae392a349c3a4c7b713ec57dbc29',
    worker: {
        name: target ? `flux-website-${target}` : 'flux-website',
        entrypoint: './src/worker.mjs',
        compatibilityDate: '2025-06-04',
        compatibilityFlags: ['nodejs_compat', 'global_fetch_strictly_public'],
        observability: { enabled: true },
        domains: target === 'production' ? ['fluxzero.io', 'www.fluxzero.io'] : [],
        assets: {
            runWorkerFirst: [
                ...corePages.flatMap(path => path === '/' ? ['/', '/index.html']
                    : [path.slice(0, -1), path, path + 'index.html']),
                ...legacyMonitoringPaths,
            ],
        },
        env: {
            ASSETS: bindings.assets(),
            FEEDBACK_PROVIDER: bindings.text(target ? 'github-issues' : 'memory'),
            ...(target ? { GITHUB_REPO: bindings.text('fluxzero-io/fluxzero-site') } : {}),
            GITHUB_APP_CLIENT_ID: bindings.secret(),
            GITHUB_APP_CLIENT_SECRET: bindings.secret(),
            COOKIE_SECRET: bindings.secret(),
            GITHUB_TOKEN: bindings.secret(),
        },
    },
});
