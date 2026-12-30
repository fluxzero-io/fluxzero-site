<a href="https://fluxzero.io"><img src="https://raw.githubusercontent.com/fluxzero-io/.github/main/assets/brand/2026-09/repository-header.svg" alt="Fluxzero — The cloud for the AI era" width="1280"></a>

# Fluxzero Website

Source code for the [Fluxzero website](https://fluxzero.io) and [documentation](https://fluxzero.io/docs).

- The marketing site explains Fluxzero to people building products with AI.
- The documentation under `/docs` provides Building with Fluxzero (tutorials, how-to guides, explanation and reference), Developer Guides for SDK programming, and shared Tools & automation. Coding agents use the SDK’s dedicated agent documentation.
- The application is deployed as a Cloudflare Worker.

## Requirements

- Node.js 22.22 or newer (CI uses Node 24)
- pnpm 10 (the exact version is pinned in `package.json`)
- A checkout of [`fluxzero-sdk-java`](https://github.com/fluxzero-io/fluxzero-sdk-java) for the SDK-owned documentation

By default, the docs sync expects both repositories to have the same parent directory:

```text
flux/
├── flux-website/
└── fluxzero-sdk-java/
    └── docs/developer/
```

If the SDK repository lives elsewhere, set `FLUXZERO_SDK_DOCS_SOURCE` to its `docs/developer` directory when running development or build commands.

## Local development

Install the dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

The site is then available at <http://localhost:4321>.

`pnpm dev` refreshes the Astro content, copies the current SDK documentation into the site, and starts Astro. The SDK-sourced files under `src/content/docs/docs/` are generated and ignored by Git; edit their source in `fluxzero-sdk-java` instead. Builder and tooling pages currently use this same source pipeline. Sidebar organization lives in `astro.config.mjs`; tool schemas and full configuration remain owned by their linked component repositories. Update the human guide and its source links together when an interface changes.

Developer Guides keep Overview, Core concepts and Fluxzero 2.0 at the top level for orientation. Tutorials, How-to guides and Reference group the remaining pages by reader need; explanation remains directly accessible rather than adding another sidebar layer. A how-to should solve a bounded task; catalogs of APIs, annotations, options and behavioral contracts belong in Reference, even when their titles start with a verb or they contain examples. Keep each page in one sidebar location and retain topic groups within longer sections. Add new developer pages explicitly to `astro.config.mjs`; the source directory and stable URL do not determine the documentation type. Keep the existing `/docs/guides` overview aligned with these entry points.

Builder guides use native Starlight components for steps, cards and asides. Shared `AgentPrompt` (copyable prose) and `GuideFlow` (responsive ordered stages) components live in `src/components/docs/`, with scoped guide styles in `src/styles/docs-guides.css`. SDK MDX imports these through `~/components/docs/`; publish the website components before or together with documentation that imports them. Keep product wording in the SDK source, rather than embedding it in presentation components.

`Jdoclink` renders a normal API link with an on-demand class-description preview. The build generates
`/javadoc-index.json` from the same published Javadoc index, preserving nested type filenames. Preview navigation
uses this index too; classes without a class description can still be opened in the full Javadoc. Run
`pnpm test:javadoc` when changing the preview lookup.

Relative Markdown links to `.md` and `.mdx` source files are resolved to the target's frontmatter `slug` when rendered. Query strings and fragments are preserved. Missing targets or slugs fail the build, and the final link check validates the published routes.

A GitHub token is not required for ordinary local development. The docs sync can read public releases without authentication, although setting `GITHUB_TOKEN` avoids GitHub's lower anonymous rate limit:

```bash
GITHUB_TOKEN=your_token pnpm dev
```

The changelog is generated during the build from GitHub releases and `src/data/changelog-cache.json`;
opening the published page does not fetch new releases. SDK notifications with a non-empty `sdk_version`
always rebuild the site, even when developer documentation is unchanged. The SDK sends these notifications
after successful GitHub release publication. Notifications without a version retain the documentation-change filter.

The local feedback provider defaults to in-memory storage. Testing the deployed GitHub-backed feedback and sign-in flow additionally requires the Cloudflare runtime variables used in production: `FEEDBACK_PROVIDER`, `GITHUB_REPO`, `GITHUB_TOKEN`, `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, and `COOKIE_SECRET`. Put local Cloudflare secrets in `.dev.vars`; never commit that file.

### Recovering a local build after dependency updates

Use the pinned pnpm version and a supported Node version (CI uses Node 24). If a
build fails in Starlight's `htmlToHast` with `Invalid typed array length` after an
incremental dependency update, move the existing `node_modules` out of the
checkout, then run `pnpm install --frozen-lockfile`. Preserve the lockfile. A stale pnpm hoisted native Sätteri
binding can pair a different binary version with the JavaScript parser bundled
for prerendering; a fresh install restores the matching dependency layout.
Stop the dev server before replacing its dependencies and restart it afterwards.

A missing sidebar slug is a separate source problem: make sure the sibling SDK
checkout contains the current documentation, or set `FLUXZERO_SDK_DOCS_SOURCE`
to a compatible checkout. Generated website docs are overwritten during sync.

### Website account menu and OIDC

The marketing header always has a Dashboard link. The profile icon is always visible on marketing and docs pages. Website OIDC runs only when enabled for the current origin; other previews keep a neutral menu whose Login and Create account links open Dashboard’s account flow. The icon uses the neutral text color (white on the marketing site) in both session states. When signed out, its fill fades in on hover or keyboard focus and out when leaving, with the outline continuously visible. When signed in, the icon stays filled and white at rest, with a subtle opacity change on hover. It also remains filled while the menu is open; reduced-motion preferences disable the transitions. Login appears above Create account in the signed-out menu. On mobile marketing pages, account actions are part of the hamburger menu, using the same typography and touch targets as the navigation; Dashboard remains in the header. The desktop popover uses the shared neutral marketing background. The Dashboard link keeps the same styling regardless of session state. The user's name is inside the menu. A per-tab visual hint, valid for up to 12 hours, restores the signed-in menu before the next silent check completes; an expired or revoked IDP session can still briefly show the old menu until that check clears it. The hint contains no tokens. An absent session or failed silent check leaves the site usable without a visible error. The website checks the IDP session with Authorization Code + PKCE and `prompt=none` in a hidden iframe. On Chrome-prerendered pages, this check starts only after activation so the callback retains its tab-bound state and PKCE verifier. Login and Create account start interactive flows and return to the same website page; Profile opens the IDP account page with the website client ID and exact current page for a validated return link. Logout uses the IDP end-session endpoint. Tokens are kept in memory. With OIDC disabled, the menu remains available without checking or claiming a website session.

Create account uses the standard [`prompt=create` registration request](https://openid.net/specs/openid-connect-prompt-create-1_0.html) when the issuer advertises `create` in discovery's `prompt_values_supported`. The existing OIDC library still creates state, nonce and PKCE and retains the exact website page for the callback. If discovery omits this capability, Create account starts the normal authorization flow and the visitor selects account creation on the IDP login page. This allows the website change to ship before IDP I274 is deployed; no additional client identifier or rollout flag is required. The capability is cached for the current page by the OIDC library, so reload an already open website page after an IDP rollout. A registration error is not silently retried as login.

Login, Create account and Profile carry `theme=dark|light|system`: marketing uses `dark`, while docs use the current Starlight preference (including `system` for Auto). Login and Create account pass this through `/oauth2/auth`; the IDP owns the bound registration/login continuation. The website never constructs a registration `returnTo` itself. Client registration, exact callbacks, CORS, same-site cookies and registration policy still apply; discovery describes protocol support, not permission to create accounts.

The **website-only stub** is the default local demo and needs no custom host name:

```bash
pnpm dev:website-stub
# or: fz dev --profile website-stub
```

Open <http://localhost:4321/> (or Devboard App preview). Its stub issuer is `http://localhost:4390`, on the same site but a different port. Login and Create account sign in as Demo Builder without sending email. The stub listens only on loopback and does not use the IDP repository. To try named local hosts instead, set `WEBSITE_STUB_ORIGIN=http://site.fluxzero.localhost:4321` before starting the stub; optionally set `WEBSITE_STUB_HOSTNAME=login.fluxzero.localhost` for a separate same-site issuer. The stub's exact callbacks and CORS origin follow `WEBSITE_STUB_ORIGIN`. [`.localhost` and its subdomains are special-use names](https://www.rfc-editor.org/rfc/rfc6761.html#section-6.3), but the normal stub flow does not depend on subdomain resolution or hosts-file entries.

The **website-live-idp** profile uses the separately started IDP `identity-local` profile. It defaults to:

| Setting | Local live value | Purpose |
| --- | --- | --- |
| `PUBLIC_WEBSITE_OIDC_ENABLED` | `true` | Enables the OIDC client for the account menu. The live profile forces this on. |
| `PUBLIC_WEBSITE_OIDC_ISSUER` | `http://login.fluxzero.localhost:4300` | IDP issuer and discovery base URL. |
| `PUBLIC_WEBSITE_OIDC_CLIENT_ID` | `fluxzero-website` | Seeded **public** website client; no client secret. |
| `PUBLIC_WEBSITE_OIDC_SITE_ORIGIN` | `http://site.fluxzero.localhost:4321` | Exact website origin registered by this seeded client. On another origin, including Devboard's `localhost` preview, the account control remains visible with Dashboard links and no OIDC session check. |
| `PUBLIC_WEBSITE_DASHBOARD_URL` | `http://localhost:4200/` | Header Dashboard and account menu's Goto Dashboard destination. It does not configure the IDP issuer. |
| `PUBLIC_WEBSITE_OIDC_RESOURCE` | unset | Set only if the chosen IDP client requires an OAuth resource. |

On the first IDP run, prepare its local material with `node scripts/prepare-local-oidc.mjs --fluxzero-only --test-support` in the IDP repository. Start `fz dev --profile identity-local` there, then `fz dev --profile website-live-idp` here (or `pnpm dev:website-live-idp`). Open <http://site.fluxzero.localhost:4321/> as a **top-level page** for login, registration, profile and logout. Devboard App preview uses `http://localhost:4321/` inside an iframe; that origin is not registered for the seeded IDP client and is intentionally only a non-auth preview. The `identity-local` profile seeds local demo accounts and routes local mail to Rebound; `../fluxzero-idp/docs/local-development.md` describes those accounts. The live website profile loads optional overrides from an ignored `.env.local`; already exported environment variables take precedence. Restart the profile after changing them.

The seeded local client accepts these exact website addresses:

| Purpose | Address |
| --- | --- |
| Token endpoint CORS origin | `http://site.fluxzero.localhost:4321` |
| Interactive callback | `http://site.fluxzero.localhost:4321/oidc/callback/` |
| Silent iframe callback | `http://site.fluxzero.localhost:4321/oidc/silent-callback/` |
| Post-logout callback | `http://site.fluxzero.localhost:4321/oidc/logout-callback/` |

For **production**, the IDP has a separate `fluxzero-website` public client with Authorization Code, PKCE S256 and `openid profile`. The website needs `PUBLIC_WEBSITE_OIDC_ENABLED=true`, `PUBLIC_WEBSITE_OIDC_ISSUER=https://login.fluxzero.io`, `PUBLIC_WEBSITE_OIDC_CLIENT_ID=fluxzero-website` and `PUBLIC_WEBSITE_OIDC_SITE_ORIGIN=https://fluxzero.io` **at build time**. Its registered callbacks are `https://fluxzero.io/oidc/callback/`, `https://fluxzero.io/oidc/silent-callback/` and `https://fluxzero.io/oidc/logout-callback/` exactly. The IDP must allow `https://fluxzero.io` for token CORS and as a frame ancestor of its authorization endpoint; its session cookie must be available in that same-site iframe. The origin gate disables OIDC on separate `www` and Worker origins unless they have their own registered client; their account menu remains visible with Dashboard links. Set `PUBLIC_WEBSITE_DASHBOARD_URL` to the intended dashboard destination, or omit it to use `https://dashboard.fluxzero.io/`. These `PUBLIC_` values are browser configuration, never secrets. `auth.fluxzero.io` is the current Dashboard login destination; it is not the website client's issuer.

CI builds with OIDC enabled only for `main`; pull-request previews keep it disabled. The OIDC tests run before the build. A Worker runtime binding change cannot enable OIDC in already generated HTML. Merging the change that sets these CI values activates the website OIDC flows on `https://fluxzero.io`, including login and account creation for visitors without a session. The current PR deploy targets one shared `preview` Worker environment, not an isolated URL per PR. To exercise production-like OIDC before merging, use a stable HTTPS preview hostname under `fluxzero.io`, give it a separately registered public client with exact callbacks and browser origin, and pass its settings to the preview build. A `workers.dev` hostname is cross-site from the production IDP and cannot be relied on for the hidden-iframe session check.

For **Profile → Back to website** and a website card on the IDP profile, the IDP client additionally needs trusted `accountNavigation` metadata: `visible: true`, `startUri: https://fluxzero.io/`, and `returnBases: ["https://fluxzero.io/"]`. The website supplies `app_client=fluxzero-website` and an encoded `app_return` containing the exact current page; the IDP validates that URL against the registered return base. The machine browser-application `PUT` used for the original registration is create/adopt only and rejects changed configuration. Update the existing client through a separately reviewed, authorized IDP administration command, publish the OIDC configuration, and read it back. Until that metadata and the IDP account-navigation routes are live, ordinary login and registration can still work, but the profile page cannot promise a return link or app card. Merge this activation branch only after verifying those dependencies and the production callback, token and silent-session flows.

## Commands

Run commands from the repository root.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Sync content and SDK docs, then start Astro at `localhost:4321` |
| `pnpm dev:website-stub` | Start Astro and the website-only local OIDC stub |
| `pnpm dev:website-live-idp` | Start Astro for a separately running local IDP |
| `pnpm test:website-oidc` | Check configuration, Chrome prerender lifecycle, account actions and real OIDC-library code+PKCE callbacks against the local stub |
| `pnpm build` | Create the production Worker and static assets in `.cloudflare/output/v1/` |
| `pnpm test:worker` | Exercise the built Worker on loopback with synthetic auth bindings, without publishing or contacting GitHub login |
| `pnpm preview` | Serve the existing production build locally with Astro and workerd |
| `pnpm sync:docs` | Refresh SDK docs, release notes and paginated changelog pages |
| `pnpm astro sync` | Refresh Astro content and generated types from the synced docs |
| `pnpm test:changelog` | Run the changelog import regression tests |
| `pnpm test:discovery` | Test the discoverability release checks and source modification dates |
| `pnpm check:discovery` | Check the existing build without rebuilding |
| `pnpm test:llms` | Verify Markdown export, code formatting, and semantic content |
| `pnpm test:product-code` | Compile the Java and Kotlin page examples and test their behavior with the published SDK (Java 25 and Maven required) |
| `pnpm astro ...` | Run another Astro CLI command |

The production build also generates `.cloudflare/output/v1/workers/default/assets/llms.txt` and per-page Markdown from the rendered core marketing pages. These files are build artifacts; the website HTML remains their source of truth. `/llms-full.txt` temporarily redirects to `/llms.txt`.

After CSS inlining, `scripts/protect-homepage-styles.mjs` adds a stylesheet Content
Security Policy to the homepage. Hashes permit its exact built styles while
blocking injected stylesheets that could recolor its existing dark theme. Inline
style attributes remain available for star positions and animation properties.
Verify this policy with a production build; the development server does not apply it.

The [product-code tests](tests/product-code/README.md) extract both Java and Kotlin examples from the sources rendered by `/product-code` and exercise their behavior with the real SDK `TestFixture`. They run locally and in CI without an SDK checkout or a running Fluxzero server.

## Project structure

| Path | Contents |
| --- | --- |
| `src/pages/` | Marketing pages and server API routes |
| `src/components/marketing/` | Shared marketing navigation, footer, and UI components |
| `src/content/docs/` | Starlight content collection; SDK-owned docs are synced into its ignored `docs/` directory |
| `public/` | Static assets and marketing styles |
| `scripts/sync-sdk-docs.mjs` | SDK documentation and static changelog sync |
| `scripts/generate-llms.mjs` | Machine-readable marketing-content generation |
| `cloudflare.config.ts` | Cloudflare Worker environments, bindings, and production domains |

The changelog is generated in pages of 20 releases, newest first. Older pages stay
out of the main docs sidebar and are reachable through Newer/Older links. Existing
release fragments forward to the page containing that release when JavaScript is
enabled, including after new releases shift the page boundaries. Each page imports
only its own release bodies.

Headings inside each release body have release-scoped, GitHub-compatible anchor
IDs. Fragment links in the imported notes resolve within that release, so repeated
headings in other releases cannot redirect readers to the wrong section. Missing
targets still fail the ordinary production link check.

`src/data/changelog-cache.json` is generated site data. A normal sync or build may update it; commit the change only after confirming that it contains expected public release data and no secrets.

## Build and deployment

Run the same checks used by the deployment workflow before publishing a change:

```bash
pnpm test:changelog
pnpm test:llms
pnpm test:discovery
pnpm test:product-code
pnpm build
pnpm test:worker
```

To run the built Worker locally after that:

```bash
pnpm preview
```

Deployment is automated by [`.github/workflows/build-and-deploy.yaml`](.github/workflows/build-and-deploy.yaml):

- A PR preview requires a same-repository branch, a human author and a human event sender. Bot and fork PRs run the same build and runtime checks without publishing a preview.
- A push to `main` builds and deploys the `production` environment at [fluxzero.io](https://fluxzero.io).
- `workflow_dispatch` can start the workflow manually.
- An SDK repository dispatch rebuilds the website when any file under `docs/developer/` changed, including Markdown, MDX and images. Documentation-only SDK pushes can trigger this refresh without an SDK release; the dispatch pins the exact source commit.

Production runs queue instead of cancelling an earlier documentation refresh when a later SDK dispatch has no docs changes. PR previews retain cancellation of superseded runs.

The workflow checks out the SDK docs, installs dependencies with the frozen lockfile, tests the changelog import, builds the site, and deploys it with `cf deploy --prebuilt`. Deployment credentials are managed as GitHub Actions secrets: `CLOUDFLARE_API_TOKEN`, `CF_GITHUB_APP_CLIENT_ID`, `CF_GITHUB_APP_CLIENT_SECRET`, `CF_COOKIE_SECRET`, and `CF_GITHUB_TOKEN`. Do not replace this process with manually managed local production secrets.

The Cloudflare environment is selected at build time with `CLOUDFLARE_ENV`, then
the Cloudflare CLI uses the generated deployment configuration. For a local preview, use
`CLOUDFLARE_ENV=preview pnpm build` followed by `pnpm preview`; do not select a
different environment after building. Public HTML, CSS, images and text exports
live in `.cloudflare/output/v1/workers/default/assets/`; private Worker modules live in `.cloudflare/output/v1/workers/default/bundle/`. Keep build
postprocessing and release checks pointed at the client directory. The pinned Cloudflare CLI deploys that same output after postprocessing.

Starlight's server HTML processors require Satteri's optional WASI target when
bundled for workerd. `pnpm-workspace.yaml` installs that target alongside the
native host target. The same file records two scoped security overrides and
their upstream review conditions. TypeScript remains on 6 because Astro Check
does not yet support 7; Mermaid remains on 11 until its Astro integration supports
12. The [Captain Patch policy](.captainpatch.yml) keeps pnpm major upgrades out of
routine updates and covers npm, GitHub Actions and the product-code Maven
project. Automatic merges require `Website required checks`.

`pnpm test:worker` starts and cleans up its own local Worker with synthetic
bindings. It checks the ten core pages, Markdown/HEAD negotiation, redirects,
404 handling and GitHub-auth state/return boundaries. It never follows the
external authorization redirect or sends a token exchange. The website uses its
existing OIDC client and sealed feedback cookies; it does not use Astro sessions
and therefore disables the adapter's automatic session KV provisioning.

## Search and agent discovery

`scripts/core-pages.mjs` defines the required marketing and documentation routes.
The full `llms.txt` stays self-contained: the homepage introduction, one building
instruction, and a reading index followed by the six substantive marketing pages.
`inlineMarketingPages` selects those pages independently of the required
discoverable routes.
Get started contributes its instruction to the opening and is not repeated as a
full page; Contact is linked without transcribing its form. Both retain their
standalone Markdown pages. `/llms-full.txt` is a compatibility URL that returns
HTTP 302 to `/llms.txt`; there is no second text export. The index and HTML refer
directly to `/llms.txt`, never back to the alias. All copy is generated from
rendered HTML.

Each core page also has a generated `index.md` version (for example,
`/product-code/index.md`), linked from the index and marketing HTML via
`rel="alternate" type="text/markdown"`. These are production build assets, served
with a Markdown content type. The same core HTML URLs also support explicit
`Accept: text/markdown` preferences for GET and HEAD, including quality weights.
HTML is the default for browsers, wildcards and equal explicit preferences.
Both representations include `Vary: Accept`; Markdown also identifies its static
URL through `Content-Location`. Conditional asset requests retain their semantics.

The custom Astro Worker entry point handles these core routes before static
assets. `assets.runWorkerFirst` lists the supported core-page aliases and legacy redirects;
other assets and API routes keep their existing routing.
Use `pnpm preview` on the production build to verify negotiation (Astro's dev
server does not execute the production Worker entry point):

```bash
curl -H 'Accept: text/markdown' http://localhost:8787/product-code/
```

To review a compact index without changing the published files:

```bash
node scripts/generate-llms.mjs --short-proposal /tmp/llms-short-proposal.txt
```

The published opening and compact proposal use the visible homepage H1, existing
page metadata, HTML paragraphs
marked `data-llms-summary`, and the exact Get started prompt marked
`data-llms-instruction`. Selection and ordering are explicit; the text itself has one
source of truth. No model runs during generation. Proposals must remain outside
`.cloudflare/output/v1/` and are never deployed by this command.

Every build verifies that required pages exist, are in the sitemap and LLM index,
have a self-canonical URL and an incoming internal link, and have no `noindex` meta
tag. Retired routes must not occur in HTML, internal links, sitemap or text exports.
Unlisted routes in `scripts/core-pages.mjs` remain directly accessible but require
`noindex`, have no incoming site links, and stay outside the sitemap and text
exports. The build removes them from the generated sitemap and verifies these
boundaries.
Unknown URLs use `src/pages/404.astro`, the shared marketing error page.
Starlight’s default 404 is disabled so missing website URLs do not show the docs
shell. The response retains HTTP 404 and the page is marked noindex.

Pricing is temporarily offline: `/pricing/` returns 404 and is excluded from navigation,
sitemap and text exports. Its components and calculator remain available in source for
reactivation. Shared documentation links to pricing resolve to Contact while it is offline.

Removing a route lets the deployed site return 404; do not block it in robots.txt,
so crawlers can observe its removal. External search results take time to disappear.

`/sitemap.xml` permanently redirects to `/sitemap-index.xml`, the canonical
index advertised in robots.txt.

Sitemap `lastmod` values come from the last Git commit touching the page source,
including the SDK source for documentation. CI checks out full history. Unknown
dates are omitted instead of substituting the build date. Shared footer or style
changes do not pretend every page's primary content changed.

After production deployment, IndexNow receives the core and retired URLs. The
script first checks the deployed ownership key, release content and retired-page
status. A failed notification fails that workflow step without rolling back a
successful deployment. Retry the notification with `node scripts/submit-indexnow.mjs`
from the matching build. The public ownership file is not an account credential.
Acceptance means the URLs were received, not that they have been indexed.

Google discovers the sitemap through `robots.txt`. Submit
`https://fluxzero.io/sitemap-index.xml` once in the verified Search Console property,
then use URL Inspection and the Pages report to check indexing after substantive
releases. Do not use the retired Google sitemap-ping endpoint. Search Console
submission requires an authorized property; it is not simulated by the build.

## Changelog

`pnpm sync:docs` fetches releases from `fluxzero-sdk-java` before Astro reads the docs.
It generates every changelog page, its release bodies and the fragment index from
the same list. Both `pnpm dev` and `pnpm build` run this step automatically.

The sync fetches the full history if either the 1.x or 2.x line is missing from
`src/data/changelog-cache.json`. Otherwise it updates each line up to and including
its newest cached release and retains older history. It includes semantic versions
from `0.1192.0` onward, including prereleases, and skips drafts and empty notes.

CI requires a successful GitHub import. On release notifications, the link check
also requires the announced SDK release in the rendered changelog before deployment.
For local work, set `FLUXZERO_ALLOW_CACHED_RELEASES=true` to use cached releases
if GitHub is unavailable. A failed fetch leaves the cache intact. Without a usable cache
the sync fails.

## Contributing

Keep marketing copy outcome-first and keep technical implementation details in the docs. Preserve semantic HTML and responsive behavior so both people and machine-readable renderers can understand the site.

Before committing:

1. Run the focused tests for the change.
2. Run `pnpm build`.
3. Inspect any generated changelog-cache change and the relevant passage in `.cloudflare/output/v1/workers/default/assets/llms.txt` when marketing content changed.

## License

This repository uses separate licenses for code and documentation:

- **Website code:** [European Union Public Licence 1.2](./LICENSE.code).
- **Documentation and content:** [CC BY-NC-SA 4.0](./LICENSE.docs).
- **Logos and branding:** All rights reserved.

For licensing questions, contact [alen@fluxzero.io](mailto:alen@fluxzero.io).


---

<p align="center"><strong>Are you a builder or coding agent?</strong><br>We welcome your ideas, issues, and pull requests!</p>

<p align="center">
  <a href="https://github.com/fluxzero-io/fluxzero-sdk-java"><picture><source media="(max-width: 520px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/sdk-mobile-dark.svg"><source media="(max-width: 520px)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/sdk-mobile-light.svg"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/sdk-dark.svg"><img src="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/sdk-light.svg" alt="SDK — Connect your code to Fluxzero"></picture></a>
  <a href="https://github.com/fluxzero-io/fluxzero-agent-plugins"><picture><source media="(max-width: 520px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/agents-mobile-dark.svg"><source media="(max-width: 520px)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/agents-mobile-light.svg"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/agents-dark.svg"><img src="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/agents-light.svg" alt="Agent plugins — Guide your coding agent"></picture></a>
  <a href="https://github.com/fluxzero-io/fluxzero-cli"><picture><source media="(max-width: 520px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/cli-mobile-dark.svg"><source media="(max-width: 520px)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/cli-mobile-light.svg"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/cli-dark.svg"><img src="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/cli-light.svg" alt="CLI — Create, run, and deploy apps"></picture></a>
  <a href="https://github.com/fluxzero-io/fluxzero-dev-server"><picture><source media="(max-width: 520px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/dev-server-mobile-dark.svg"><source media="(max-width: 520px)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/dev-server-mobile-light.svg"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/dev-server-dark.svg"><img src="https://raw.githubusercontent.com/fluxzero-io/.github/21a1ad90e2cd306a35b6f7f9f969f500e99dd70a/assets/brand/2026-09/profile/dev-server-light.svg" alt="Dev Server — Develop and test locally"></picture></a>
</p>

<p align="center">
  <a href="https://fluxzero.io/">Website</a> &nbsp;·&nbsp;
  <a href="https://fluxzero.io/how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="https://fluxzero.io/docs">Docs</a> &nbsp;·&nbsp;
  <a href="https://fluxzero.io/about">About us</a> &nbsp;·&nbsp;
  <a href="https://fluxzero.io/contact">Contact us</a>
</p>

### Rendered link validation and marketing CSS

`pnpm build` checks links from all generated HTML with `scripts/check-links.mjs`,
including inline MDX anchors, same-origin absolute URLs, relative URLs and
`nofollow` links. Targets must exist as built pages or files. The checker follows
build-generated redirects, rejects redirect loops and checks destination IDs.
It does not crawl external domains or execute client-generated links. Keep these
checks in the build when adding new rendering or deployment steps.

Marketing pages embed their compiled CSS during the build to avoid extra
render-blocking requests. The source stylesheets remain authoritative; docs keep
separate stylesheets. This trades shared stylesheet caching between marketing
pages for faster first visits. `pnpm test:discovery` and `pnpm test:seo` cover the
link checker and stylesheet transformation.
