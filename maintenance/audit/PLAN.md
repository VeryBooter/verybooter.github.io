# Modification Plan — 2026-12-25

Scope: maintain the existing House of Curiosities; preserve artwork, geometry, scene interactions, animation, reflection quality and technology stack. No deployment is authorized by this plan.

Order: source/document inventory → feature/dependency inventory → runtime/test baseline → evidence-based issues → this plan → bounded repairs → regression → final report.

## Low-risk repairs in this pass

1. Restore a parallel text project index through the existing Gallery menu, with hints and accessible controls. Keep the three attendant buttons unchanged. Do not reinstate the removed numbered cabinet panel.
2. Add a consistent empty, explicitly unverified project dossier schema. Keep all existing supplied names/links and animation modes. Display missing fields as awaiting author input.
3. Distinguish local and public VoxelCraft modes; do not auto-connect public visitors to loopback. Offer explicit local connection, timed status and cleanup without a backend or dependencies. Avoid implying iframe load proves game health.
4. Scope walking keyboard interception to the focused scene. Preserve keyboard access to menus and links. Document touchscreen limitations.
5. Correct mirror telemetry for the Reflector back-facing early return; keep reflection resolution, sampling, timing and fog behavior unchanged. Do not claim GPU success from CPU counters.
6. Move production preview off the game's port. Ignore generated Java bin/class outputs; cancel tracking only reproducible .class files while preserving local files and original source/resources.
7. Add unit tests and a small proven browser acceptance suite to CI; keep older suites and their failures visible. Do not make a known-failing historical suite a deployment gate or silently delete it.
8. Replace contradictory current-operation documentation with verified current behavior, retain historical implementation as explicitly archived information where useful.

## Approval-required / deferred

- On-demand rendering, reflection throttling or changed resolution/MSAA, shader/fog redesign, broad scene/resource lifecycle refactor.
- Repositioning/removing existing artwork, changing map destinations or private/public collection boundaries.
- Game hosting, dependencies, game rewrite, external backend or cloud services.
- Touch joystick or other new movement UI; determine intended mobile walking interaction first.
- Removing ambiguous copied bin resources, old mirror implementation, or archived features. Reproducible .class untracking is within the requested cleanup scope.

All edits remain uncommitted and reviewable via git diff. Revert selected files/hunks against the recorded baseline commit; preserve unrelated work. See REPORT.md for evidence and remaining issues.
