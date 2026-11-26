# AGENTS.md

Conventions and traps for agents working in this repo. `README.md` is the
product and architecture document — start there for how the app works and how
the source is laid out. This file carries what the code does not spell out.

## Hard rules

- **250-line ceiling** on every `.js`/`.jsx` under `src/`. `npm run check:size`
  fails otherwise. Split on a responsibility boundary, or add a justified entry
  to `EXEMPTIONS` in `scripts/check-file-length.js`.
- **No linter or formatter is configured.** Match the surrounding file:
  two-space indent, double quotes, semicolons, trailing commas.
- **Front-end only.** No application server — rooms are peer-to-peer over
  PeerJS and photos are composed on a browser canvas. There is nowhere to put
  server-side state.

## Layout conventions

### Atomic Design

`src/components/atoms` → `molecules` → `organisms` → `src/templates` →
`src/pages`. Screens compose bottom-up into a template; a page is a thin shell
over one template. Put a new UI element in the lowest layer that can hold it.

### Styles

All styling goes through MUI `sx`. Long style objects live in
`src/theme/styles/<name>.js` — one module per component, or per group of
related components. Each module exports one or more named objects ending in
`Styles`. An export is either a flat MUI style object used directly
(`sx={photoPreviewDialogStyles}`) or a map of named slots accessed by key
(`sx={cameraStageStyles.stage}`). Colour values are written literally in these
modules rather than pulled from a shared token file (see Known drift).

### JSDoc

Every component carries a JSDoc block describing each prop by name, type and
role. All 31 source components under `src/components`, `src/templates` and
`src/pages` do this — keep the block in step with the signature.

### Frames

A frame is authored once in fixed design units per layout and scaled to the
output canvas by a single context transform, so one template serves every
resolution. Draw order is fixed: background and decoration first, photos
clipped into their slots next, then only the foreground pieces that sit on
frame edges. Frames encode as JPEG to stay inside the transfer limit.

`src/rendering/frames/units.js` is the barrel every frame renderer imports
from; the implementation lives in `src/rendering/frames/units/`.

Adding a frame means three coordinated edits: `FRAMES` + `FRAME_GROUPS` in
`src/lib/constants.js`, a renderer in `src/rendering/frames/`, and an entry in
the `FRAME_RENDERERS` registry in `src/rendering/PhotoRenderer.js` —
`src/rendering/__tests__/frameRegistry.test.js` enforces the registry in both
directions. The picker thumbnail is derived from the renderer itself
(`getFrameThumbnail` calls `renderPhoto`), so it needs no separate edit.

## Traps

- **`style-regression.test.jsx` reaches outside the styles.** It asserts on the
  raw objects in `src/theme/styles/` and greps `README.md` for its
  MUI/Emotion/npm-run instructions. Changing a breakpoint value or rewriting
  the README's developer section fails a test whose name gives no hint.
- **Vitest reads `vitest.config.js`, not the `test` block in `vite.config.js`.**
  `vitest.config.js` also excludes `.worktrees/**` and `worktrees/**`; without
  that exclusion a worktree's copy of the suite runs twice.
- **Photos are capped at 4 MB.** `PhotoTransfer` rejects any data URL over
  `MAX_PHOTO_SIZE` and chunks at 12 000 characters. Check the cap before
  adding a payload field.
- **Peers are trusted more than they should be.** Validate every field of an
  incoming room message: `PeerRoomMessaging`, `PhotoTransfer` and
  `PeerRoomLifecycle` are the boundaries. No historical code-review report is
  committed; the tests in `src/services/__tests__/` are the current spec.
- **Vite loads `.env` in every mode, including tests.** Keep real TURN values in
  `.env.local` only; an active `VITE_TURN_URLS` in `.env` changes `createPeer()`
  and fails `peerFactory.test.js`.
- **The dev server is LAN-exposed.** `vite.config.js` sets
  `server.host: true`, so `npm run dev` is reachable from other devices on the
  network.

## Known drift

- `src/theme/tokens.js` is orphaned — nothing imports it, and the style
  modules inline literal colours. Its docstring and the README now say so;
  don't reintroduce the "shared tokens" convention without wiring it up. The
  README project tree is generated from the current source tree; keep it that
  way.

## Where to look

- `README.md` — product behaviour and the generated source tree.
- `src/services/__tests__/` and `src/hooks/__tests__/` — room/rejoin/capture
  behaviour specs, including the defects fixed in this working tree.
- `docs/` — supplementary snippets only; no planning reports are committed.

## Commits

Conventional prefixes: `feat:`, `fix:`, `refactor:`, `chore:`, with an
optional `(#N)` PR reference. Default branch `main`; remote
`github.com/rdejito/photobooth`.
