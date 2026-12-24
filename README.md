# Ishaan Potle - the war room

An interactive Three.js portfolio: pick up objects on a world-map table, open
project worlds, explore the papers, or use the plain-text list.

Production URL: **https://ishaanpotle.github.io/**

The homepage at `/` is the war room. `/table` remains an alternate entry point.
The site is a Next.js static export hosted on GitHub Pages; no application server
or API keys are needed.

## Local development

```sh
npm ci
npm run dev
```

Open http://localhost:3000/. Edit content in [src/data/work.ts](./src/data/work.ts),
not in the scene code. Yatra One and Mukta are self-hosted by `next/font`.

## Validate and deploy

```sh
npm run lint
npm run build
```

The build creates `out/`, including `index.html` and the static scripts, fonts
and assets. Preview that directory with a static HTTP server rather than
`next start`.

The [Pages workflow](./.github/workflows/deploy.yml) installs dependencies, lints,
builds, and deploys `out/` whenever `main` changes. Work on a branch, and only
publish with the owner's approval.

## Scene behavior

- Click an object or pin to open its world or information card.
- Drag to move objects or orbit the table; scroll to zoom.
- Press Escape or use the on-screen control to return.
- Sound starts only after interacting with the tanpura.
- If WebGL or WebAssembly fails, the content opens in a readable list.

Read [docs/HANDOFF.md](./docs/HANDOFF.md) for the design decisions, verified
content, scene structure, and performance constraints.
