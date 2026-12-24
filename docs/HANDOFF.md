# Handoff

Last updated: 2026-12-24

## Goal

Turn this portfolio into a memorable 3D site. The owner asked for 3D interaction, objects you can move, seamless transitions and real depth. It must not look AI-generated.

## Current state

- **Chosen concept: the war room table** (2026-12-17), now with a **whole-world map** (Equal Earth projection, about 15,800 tiles).
- **Live as of 2026-12-24:** the owner authorized deployment at exactly https://ishaanpotle.github.io/. The tested `deploy/war-room-homepage` change was fast-forwarded to `main`, and [Pages run 51663556713](https://github.com/IshaanPotle/ishaanpotle.github.io/actions/runs/51663556713) successfully deployed source commit `36c424c7081eb19e75eb41305cd9ba9f571fd409`. `/` renders the interactive war room; `/table` remains a non-indexed alternate entry point.
- Yatra One and Mukta now load in the shared root layout. The homepage has the production canonical URL and no `noindex` directive. The original placeholder landing-page components remain in the source but are not rendered at `/`.
- The existing GitHub Pages workflow deploys the static `out/` export when `main` changes; it now runs lint before building. The scene requires Three.js and Rapier, already recorded in the dependency lockfile. There are no server routes or runtime API keys.
- Production-export checks passed: lint/build, root metadata and assets, 1024px desktop and 390px mobile layouts, opening/closing the cargo-ship world, all twelve list entries and five links, Escape navigation, the `/table` alias, and the readable fallback under a simulated WebGL failure. No uncaught errors or failed asset requests occurred during normal desktop/mobile checks.
- Live verification passed at the exact production root: all fifteen initial scripts/styles/fonts returned HTTP 200; the scene reached `ready`; the cargo-ship world opened and returned; the twelve-item mobile list scrolled without horizontal overflow. There were no uncaught errors or failed asset requests during the live browser check.
- **Every part of the owner's life is a world.** Clicking an object or pin turns the map into one: food supply becomes a ship, money laundering a coin, MLX meshing gears, the Mumbai air paper a skyline in smog, the disaster tweets paper a lighthouse, the podcast a microphone, music a record, geopolitics a globe, education a cap on books, documentaries a film camera. The incoming paper and the tanpura open cards only.
- On the map, objects sit in meaningful places (the microphone in New York, the chip in California) and are kept away from India so it stays readable. The smog over Mumbai *is* the air quality paper: clicking it opens that world. A gold thread runs from a ring at Mumbai to the Stony Brook pin, and six red threads run from Delhi to capitals.
- Speed: about 60 fps at Retina resolution in Chrome on an Apple M3, including opening worlds. **Not checked:** real phones, Safari, Firefox, or how the tanpura sounds.
- The other two concepts are in `~/Desktop/portfolio-concepts/` on the owner's Mac.
- **Profile README bundle:** `profile-readme/` is a separate local deliverable for `IshaanPotle/IshaanPotle`, not part of the portfolio deployment. Both the initial upload, [IshaanPotle/IshaanPotle#3](https://github.com/IshaanPotle/IshaanPotle/pull/3), and the GIF-first adjustment, [IshaanPotle/IshaanPotle#4](https://github.com/IshaanPotle/IshaanPotle/pull/4), are merged. Existing generated stats and workflows remain unchanged.
- The profile art reuses the real tile-to-ship transformation, coin, cargo ship and tanpura. Daylight and lamplight GIFs are eight seconds, 840 x 336, 80 frames, under 4 MiB each, with identical first/last decoded frames. The owner now explicitly wants GIF preferred even with reduced motion enabled. PNG posters are image-format fallbacks and optional still-image links, not automatic reduced-motion substitutes. GitHub does not allow README scripts for download-error detection or overriding browser playback policies.
- The offline renderer is in `scripts/readme-art/`. It uses the existing Three.js/TypeScript dependencies and FFmpeg, without adding application routes or changing the interactive scene. The Yatra One font includes its SIL license.
- Profile project descriptions were checked against the public project READMEs: food supply is an LSTM/ARIMA forecasting project, the health project is a research prototype with simulated wearable signals, and the sandbox is an interactive React/FastAPI workbench. The artwork contains illustrative diagrams, not verified experimental results.
- **Open-source work is a primary profile highlight**, always visible outside the Activity ledger and ahead of field notes and project demos, at the owner's request. Only stats stay collapsed. Apple MLX, NVIDIA Warp, Spotify Pedalboard and ByteDance DeerFlow have individual contribution cards; merged Transformers, Keras and Kornia documentation changes are linked below. Authorship and status were rechecked on 2026-12-22. NVIDIA's `0e76b6a` commit is an ancestor of `main`; its PR was closed, not merged, so label it "Landed commit." These are contributions, not employment affiliations.
- Profile validation: four asset tests, `npm run lint`, and `npm run build` passed. Initial layout checks at 375px and 1024px verified nine loaded images, theme variants, no horizontal overflow, and a working activity disclosure. The GIF-first branch was then tested on GitHub in both themes with normal and reduced motion: GIF remained selected in all four cases. Simulated unsupported GIF types selected the corresponding PNG in four further cases. Changing rendered frames confirmed real GIF playback with reduced motion enabled.
- Upload verification: all thirteen changed files match the local commit on the remote branch; GitHub renders nine images with contributions outside the disclosure, and both uploaded GIF URLs return HTTP 200.

### Where things are

| File | Purpose |
|---|---|
| `src/data/work.ts` | All words and links. Edit content here. |
| `src/table/experience.ts` | Scene, camera, physics, dragging. `morph` goes from 0 (map) to 1 (project world) and drives everything. |
| `src/table/tiles.ts` | The tiles. Movement runs in the shader, and again in the shadow pass. |
| `src/table/worlds.ts` | All worlds. Each is a `shape(x, y, z)` returning a colour, plus a floor style, moving parts and a camera view. Prepared a few milliseconds per frame. |
| `src/table/props.ts` | Objects, tanpura, threads, table and room, all built in code. |
| `src/table/fog.ts`, `tanpura-sound.ts` | Fog, and the synthesized tanpura. |
| `src/table/grid.ts` | Hex grid, projection and heights. Keep in step with `scripts/build-land-mask.mjs`. |
| `src/table/WarRoom.tsx`, `war-room.module.css` | Page text, cards and list. |
| `src/app/page.tsx`, `src/app/layout.tsx` | War-room homepage, canonical URL, metadata and shared self-hosted fonts. |
| `.github/workflows/deploy.yml` | Lint, static build, and deployment to the exact GitHub Pages root on changes to `main`. |
| `profile-readme/README.md`, `profile-readme/assets/` | Portable profile README and all referenced images. Upload to the profile repository, not this site's root. |
| `scripts/readme-art/README.md` | How to reproduce the artwork and run its asset tests. |

To add a world: add a `World` in `worlds.ts`, register it in `worlds`, and set `world: true` in `work.ts`.

## Facts about the owner (from the owner)

- MS in data science, does ML work, moving into C++ software development.
- Two IEEE papers published and a third on the way. See "Real content".
- Follows Indian politics and global geopolitics closely.
- Produced audio at university, listens to almost every podcast genre, loves documentaries.
- Briefly trained as a Hindustani classical singer.
- Listens to Hindi, Marathi, Telugu, Tamil, Malayalam, English, Russian, Pahadi, bhajan and much more.

## Real content

From the owner's LinkedIn export and public GitHub, checked 2026-12-17. Confirm the selection with the owner before publishing.

**Papers**
- "Ensemble Learning with Hybrid Modelling for Multivariate AQI, PM2.5, and PM10 Forecasting in Mumbai", IEEE, 2023: https://ieeexplore.ieee.org/abstract/document/10346745
- "Enhancing Disaster Tweet Classification with Ensemble Models and Multiple Embeddings", IEEE, 2023: https://ieeexplore.ieee.org/abstract/document/10353510
- Third paper: show it only as "Incoming", with no title or topic, until the owner says otherwise (decided 2026-12-17).

**Candidate projects** (github.com/IshaanPotle/...)
- `Global-Food-Supply-Chain-Resilience-Analyzer`: predicts disruptions from climate, economic and geopolitical data
- `Graph-Neural-Network-AML-Detection-Engine`: graph models for money laundering in crypto transactions
- `callgraph`: call transcripts to a scored table. Its README says all model output is simulated, so never present its scores as LLM results.
- `Mnemonic_Matrix`: tags memory-studies papers

Performance figures in these READMEs have not been verified.

**Open source, merged**
- Apple MLX, C++: out-of-range slices combined with index arrays gave wrong results or could crash. https://github.com/ml-explore/mlx/pull/4513
- Spotify pedalboard: malformed MIDI events were silently dropped. https://github.com/spotify/pedalboard/pull/507
- ByteDance DeerFlow: async tasks could be garbage-collected. https://github.com/bytedance/deer-flow/pull/5155
- Docs fixes: Keras 23505, Transformers 48474, kornia 3994, NVIDIA Warp 1939. GitHub shows Warp as closed, but a maintainer landed it as commit 0e76b6a.
- Not merged when checked: huggingface/datasets 8551 (open).

**Background**
- MS Data Science, Stony Brook University, 2024 to 2026. B.Tech Computer Engineering, NMIMS.
- Growth, strategy and analytics for the Ready Set Do Podcast, 2025 to 2026.
- Data Science Senator, Stony Brook Graduate Student Organization, 2025 to 2026.
- 2nd place, Saavishkar 2024 capstone competition.
- Speaks Hindi, Marathi and English, plus elementary Sanskrit.

## Decisions

| Decision | Reason |
|---|---|
| No radio concept | The owner rejected it. |
| No near-black background with neon glows, grain, pill buttons or default Geist look | It reads as AI-generated. |
| Map coloured by terrain, with no country borders | Takes no side on disputed borders such as Kashmir. |
| Yatra One and Mukta typefaces | Yatra One is based on hand-painted Indian railway signs. Mukta is from Ek Type, Mumbai. |
| Plain Three.js, not React Three Fiber | Tiles, physics and camera share one loop, with React only for text. |
| Reuse the existing war room at `/`, retaining `/table` | The owner wants the exact GitHub Pages homepage, not a separate host or a prototype-only URL. |
| Omit the unverified graduate-research-assistant claim from the education card | The handoff confirms the degree and GSO role, but does not verify that employment claim for publication. |
| Warm, physical materials: wood, brass, enamel, paper | Gives the site depth and character. |
| README uses rendered GIFs, not an embedded Three.js scene | GitHub sanitizes scripts and canvas elements. The actual portfolio remains the place for interaction. |
| GIF-first day/night pictures with typed PNG fallbacks | The owner wants GIF whenever supported. PNG is for format fallback or an explicitly chosen still view, not a reduced-motion substitution. |
| Keep generated stats paths and the existing profile workflow | New art is self-contained; the current stats automation continues without a new token or service. |

## Ideas for next

- Things to do inside a world, for example pushing the smog off Mumbai.
- A C++ centrepiece under the table: the visitor triggers the MLX bug, the machine jams, then the fix frees it. Possibly real C++ compiled to WebAssembly.
- Music by language: one record per language, with clips the owner has the rights to use.

## Watch out for

- **Speed.** It is limited by the graphics card. The tiles are drawn front to back (`grid.ts`), edge smoothing is off at Retina, the pixel ratio is capped at 1.5, and shadows redraw only when something moves. Keep all four. Measure with `/table?gfx=noshadow,dpr1,nomsaa`.
- The tile shader has fast paths for the map at rest and the world at rest. Keep them when changing tile movement.
- Keep India uncluttered: the owner found it too crowded when many objects sat there. Put new objects elsewhere, or merge them into what is already there.
- If you add country borders or names to the map, ask the owner first.
- Sound must only start after a click.
- Changes to tile movement must work in both the main and shadow shaders.
- `world-atlas`, `topojson-client` and `d3-geo` are needed only to rebuild the land mask, so they are not in `package.json`.

## Needed from the owner

1. Feedback on the prototype. The opening line and the documentaries card are drafts.
2. Which projects to feature, and a story for each.
3. Audio they produced that can be used.
4. Employment details, which they said they will give at the end.

## Next step

The war room is deployed and verified at the requested root URL. No separate
profile-README change is required because its portfolio link already points
there. Gather feedback on the live experience before making further refinements;
do not start new worlds unprompted. Future production changes still require the
owner's approval.
