# House of Curiosities · Kevin Li

An existing Vite/Three.js classical museum: walk-in architecture, a hinged collection cabinet, procedural exhibits, framed artwork, attendants, planar mirrors, lighting and room navigation. Maintenance preserves this design; this is not a replacement website.

## Run locally

Requires Node.js 20.19+ (CI uses Node 22).

```sh
npm ci
npm run dev
# http://127.0.0.1:5173/
```

Use Vite, not file:// or Live Server: the source imports npm modules. `/#room/cabinet` and `/#gallery` enter the gallery; `/#project/rocket` opens a project directly. Stop the server with Ctrl+C.

```sh
npm run build
npm run preview
# http://127.0.0.1:4179/ — separate from the game's port 4173
```

## Controls and text access

- The physical entrance and Gallery menu enter the museum. Click a cabinet handle to toggle the doors and an object to inspect it.
- **Gallery → Project index & controls** provides the parallel text index and instructions. The keyboard skip link opens it directly. This does not reinstate the removed numbered cabinet panel.
- Focus/click the scene for WASD or arrow-key walking in Gallery, Render Room and SailBot. Drag to look. Movement pauses for dialogs and transitions; keyboard navigation elsewhere is not intercepted.
- Touchscreen navigation is available through the text index, menus and map. Touch walking controls are not implemented; physical mobile-device acceptance remains outstanding.
- Escape closes native dialogs/inspections. Outside returns to the courtyard. The sun/moon button changes lighting. Other archived weather/replay controls remain in source but are hidden by the existing design.
- The archived opening is disabled. Roman, Butler and Fox girl remain selectable; VoxelCraft/Kichua handoffs take 2500 ms. Most other exhibit sequences take 750 ms. Effect/display/interactive exhibits do not all open a story window.

The six career room IDs are `cabinet`, `museum`, `optics`, `benedum`, `bellefield`, `sailbot`. The current simplified visual map intentionally presents only Gallery, Render Room and SailBot. Other career rooms retain direct routes. The separate `/personal-website/` entry contains seven home/arts rooms and initially opens Library. This boundary is navigation organization, not authentication or privacy protection.

## Source structure

- `docs/index.html`: semantic page, dialogs, controls and text access.
- `docs/assets/css/style.css`: museum styling and responsive rules; historical overrides remain under review.
- `docs/assets/js/main.js`: DOM behavior, routing, preferences and scene integration.
- `catalogue.js`: 13 catalogue records (01–12 plus research R), links, animation modes and unverified dossier fields.
- `controller.js`: transition state/timer ownership; `preferences.js`: safe storage.
- `scene.js`: camera/state updates, raycasting, animation and render loop.
- `building.js`, `models.js`, `ornaments.js`, `attendants.js`: existing architecture, objects and actors.
- `spaces.js`, `space-catalogue.js`, `exhibition-rooms.js`, `sailbot-room.js`, `palace.js`: room construction and materials.
- `planar-mirror.js`: live planar reflection; `mirror-capture.js` is an older cube implementation retained for reference/tests and not the active mirror.
- `room-walk.js`, `camera.js`, `room-views.js`: input, collision and camera paths.
- `projector.js`, `vector-art.js`, `vector-label.js`, ceramic/art modules: slide controls and existing vector/procedural artwork.
- `voxelcraft-embed.js`: explicit public/local game boundary and iframe cleanup.
- `scripts/`: checks, builds, asset preparation and repeatable runtime sampling.
- `test/`: Node unit/DOM tests; `e2e/`: Playwright browser tests.
- `integrations/voxelcraft/`: independently copied Java game source, original license and documentation; see [integration notes](integrations/README.md).

## Project information

All catalogue entries are currently marked `placeholder: true`; `dossier` has `goal`, `role`, `implementation`, `results`, `status` and a verification marker. Null means awaiting verified author input. Existing names, descriptions and links are not proof of a role, affiliation, award or result. Verify them before clearing placeholders. [Customization guide](TEMPLATE.md).

## VoxelCraft: local versus public

```sh
npm run voxelcraft
# Java service: http://127.0.0.1:4173
```

Requires the game's documented JDK/toolchain. In local website development the computer exhibit connects to this service. On a public hostname it shows a deployment explanation and connects only after **Connect to my local game**. Browser local-network/mixed-content restrictions may still prevent embedding. An iframe loading does not prove the game is healthy; the status text explains how to open/check it directly. Closing the exhibit removes the iframe and its status timer.

GitHub Pages serves static files and cannot run Java. No game backend or external service is deployed by this project audit. Java gameplay/backend tests were not rerun in this maintenance pass.

## Verification

```sh
npm run check
npm test
npx playwright install chromium
npm run test:acceptance
npm run build
```

`test:acceptance` runs the maintained local acceptance set, using a separate Vite server on port 5174. For installed Chrome: `PLAYWRIGHT_CHANNEL=chrome npm run test:acceptance`.

`npm run test:browser` still runs **all** browser suites. Several historical tests refer to removed controls, old map counts and cube-reflection metrics; the full suite is currently not green. It is deliberately retained and documented, not silently filtered from the default command. CI gates on the explicitly maintained acceptance set plus all Node tests and the build. Linux GitHub Actions execution must still be confirmed after a separately approved push.

Screenshots/traces/reports are ignored under `artifacts/`. See [maintenance report](maintenance/audit/REPORT.md), [architecture](maintenance/audit/ARCHITECTURE.md) and [plan](maintenance/audit/PLAN.md) for evidence and limitations.

## Performance and assets

Reflections use a cropped projection at drawing-buffer pixel density with four samples. A guard band and 64-pixel allocation buckets avoid resizing for every small movement. Views crossing the eye plane fall back to the full buffer. The transmission and main passes share the same reflection for an unchanged camera. The simulation still ticks to handle input, asset arrivals and animation. Static views skip WebGL and CSS3D drawing. Gallery steam can redraw without recapturing the mirror.

In the browser console, `galleryDiagnostics().mirror` selects the active mirror or returns null. `galleryDiagnostics().rendering` reports the current room. Start opt-in asynchronous GPU timing with `mirrorMonitor.start(500)`, inspect `mirrorMonitor.samples` (last 600 only), then call `mirrorMonitor.stop()`. No data is sent externally. A new room resets room totals.

- `mainFps` and `reflectionFps` count actual submissions over the preceding second and may drop to zero at rest. `loopFps`, `frameTimeMs`, `p95Ms`, `p99Ms` and `low1Fps` use up to 180 animation-loop intervals. The last value uses the mean of the slowest 1% of intervals.
- `last` reports the last drawn frame's draw calls, triangles, shadow, transmission and reflection passes, and CPU submission time. `cpuTickMs` measures the latest tick, including skipped ticks. GPU timing covers WebGL work for the indicated GPU frame ID, if available. Heap bytes depend on browser support. Texture/geometry counts are renderer counters, not VRAM bytes.
- `lastCaptureMs` and `updateLatencyMs` describe CPU submission. Neither `baked` nor a complete framebuffer proves the reflected pixels are valid. The optional framebuffer check runs on a capture while monitoring. Run `npx playwright test e2e/render-budget.spec.js` for room switching, motion, light changes, idle reuse and resource checks.

With the dev server running, reproduce three warm-up/sample rounds at 1440×900, DPR 1:

```sh
node scripts/audit-runtime.mjs sample
# artifacts/audit/performance-sample.json
```

Headless samples are not physical-device acceptance, dedicated GPU timings, process memory or VRAM measurements. Resource caching and concurrent workloads affect results. GPU/process memory and long-session leak testing remain outstanding.

Fonts are locally bundled. Photos, supplied film and source assets remain in place. The film is assigned only when visiting Cinema; independent rooms, their environment targets and mirror buffers are released on departure and rebuilt on demand. The gallery shell stays mounted. Palace wall contact shading is precomputed in vertex colors at room creation, with no lightmap assets. The supplied film is about 42 MB; optimization/transcoding requires agreement on quality and master-version differences. No artwork was recompressed in this pass.

Generated `dist/`, `node_modules/`, browser artifacts, Gradle/build/bin outputs and `.class` files are ignored. 167 previously tracked Java .class files were removed from the index only; local files remain. Thirteen copied bin resources remain tracked pending source/resource comparison. Adding ignore rules alone does not remove tracked files.

## GitHub Pages

`.github/workflows/deploy.yml` builds from `docs/` and publishes **dist/** through GitHub Actions on `main` or manual dispatch. `scripts/prepare-pages.mjs` generates the separate personal entry using shared hashed assets. `base: "/"` is for the root user site; subpath hosting needs a separately reviewed base-path change. In repository Settings → Pages choose GitHub Actions, not the unbuilt docs folder.

This maintenance pass does not push, change repository settings or deploy. The local working tree is the reviewable deliverable.
