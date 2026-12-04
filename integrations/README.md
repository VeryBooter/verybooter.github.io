# VoxelCraft local integration

`voxelcraft/` is an independent source snapshot of Kevin's repository:
https://github.com/VeryBooter/voxelcraft_reconstructed2

Source commit: `34cf891a43981dbb6c2f4bc587440f638dc7fa25`.
The original checkout and remote repository are unchanged. This is a local
source copy, not a new GitHub fork. Its existing license is preserved.

Local patch: mouse displacement is consumed after the first physics substep,
so longer browser frames do not multiply camera rotation. `MouseLookTest`
covers both short and long frames.

Run `npm run voxelcraft` from this website repository (requires JDK 17+;
Apple Silicon Metal also requires Xcode Command Line Tools), then run
`npm run dev -- --port 4178`. Select the VoxelCraft cabinet exhibit to use
the live computer window. The game listens on http://127.0.0.1:4173.
Click the game screen to lock the pointer; Esc releases it.

The original Java game handles the world, rendering, HUD and input. The
iframe embeds its existing browser transport. Closing the exhibit unloads
the iframe; the game pauses rendering when no browser requests frames.
The website's unit tests are limited to `test/`; the imported game's own
checks are documented in `voxelcraft/docs/WEB_CLIENT_CN.md`.

GitHub Pages cannot execute the Java backend. This integration runs on the
viewer's local machine while that local service is running. Public game
hosting would require a separate backend deployment.
