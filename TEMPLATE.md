# Maintaining the existing collection

Use [README](README.md) for current commands, controls, architecture and deployment. Older versions of this guide described the retired cube mirror, numbered cabinet UI and seven career rooms; those descriptions do not apply to the current implementation.

## Verified portfolio content

Edit `docs/assets/js/catalogue.js`, preserving IDs so shared project links continue working. Each entry retains title/subtitle/category/summary/description, links and its existing presentation/animation behavior. The `dossier` fields are the consistent portfolio structure:

- `goal`: the actual project/research question.
- `role`: your personal responsibilities and contribution.
- `implementation`: technologies and implementation you actually used.
- `results`: demonstrated outcomes, with evidence and units if quantitative.
- `status`: current development/publication status.
- `verification`: `awaiting-owner-review` until you review the content.

Keep missing fields null and `placeholder: true`. Do not infer awards, affiliations, research findings or metrics from a project name or its repository. Set the placeholder to false only after the author verifies the record. Existing links have not been independently verified during the audit.

## Artwork and media

Preserve the supplied photos and vector/procedural artwork. `scene.js` controls the portrait crop without modifying the original PNG. `scripts/extract-face.py` documents the vector extraction source; `vector-art.js` and the art/material modules handle geometry and procedural surfaces.

The projector retains photographic crops and live selectable titles/descriptions; entries are in `projector.js`. Regenerate slide source renders on macOS with `swift scripts/render-slides.swift` after intentionally replacing `docs/assets/images/PPT.pdf`. Review captions and geometry afterward.

The film master is ignored; the published browser MP4 remains in `docs/assets/video/`. `bash scripts/prepare-film.sh` requires ffmpeg and does not overwrite existing output. Verify duration against the chosen master before replacing an existing film; prior documentation recorded different master and published durations, not a confirmed approved edit.

## Changes and rollback

Keep behavior changes small. Run syntax, Node tests, maintained acceptance and build. Keep the full historical browser suite visible and triage its failures separately. Review screenshots for art/layout changes: passing DOM tests cannot establish visual fidelity.

See `maintenance/audit/PLAN.md` for changes requiring explicit author approval. Use a separate commit for each approved repair after reviewing the working diff; until then use `git diff -- <files>` to inspect, and selectively restore only the relevant hunks/files. Do not erase unrelated work.
