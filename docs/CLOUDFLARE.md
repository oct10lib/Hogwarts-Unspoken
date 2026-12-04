# Cloudflare Workers static deployment

The existing Workers Builds project is named `hogwarts-unspoken`. Its deploy
command is `npx wrangler deploy`. `wrangler.jsonc` now explicitly points Workers
Static Assets to `./dist`; no application Worker entry point is needed.

Wrangler's custom build runs `node scripts/build-cloudflare.mjs`. This fixes
`STORY_FILE=stories/hyunjae/story.json` to match the reviewed GitHub Pages release
and copies the static cache headers. The runtime bundles all seven routes.

Existing dashboard settings can remain:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Root directory: `/`
- Branch: `main`

The deploy command performs the authoritative build again. This is deliberate:
it works with the already configured dashboard and does not depend on missing
dashboard environment variables. The dashboard build command can alternatively
be cleared to avoid building twice; Wrangler still builds before deployment.

Run `npm ci`, then `npx wrangler deploy --dry-run --outdir work/cloudflare-dry-run`
to validate the build and asset directory without publishing. Deployments use
the project-local pinned Wrangler version.

Keep GitHub Pages available for existing players. Browser saves are scoped to
their origin and do not automatically transfer from `oct10lib.github.io` to a
Cloudflare hostname. No save reset, tracking, or player-content collection is
introduced by this configuration.
