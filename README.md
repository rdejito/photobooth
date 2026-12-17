# Little Moments - Live Photobooth

A browser-based group photobooth built with React, Vite, and MUI, powered by
WebRTC via [PeerJS](https://peerjs.com/). Create a room, invite up to three
guests, choose a frame, and capture a group photo.

The app is a front-end only single-page application: there is no application
server. Rooms are peer-to-peer, and photos are composed on a `<canvas>` in the
browser.

## For users

Open the photobooth website in a modern browser and allow camera and microphone
access. To use it with remote guests, use a publicly reachable HTTPS deployment.

1. One person selects **Create a room** and shares the displayed room code.
2. Up to three guests open the same website, enter that code, and select
   **Join with code**.
3. Use **Camera off** or **Camera on** in the booth controls whenever you want to
   pause or resume your video. The live preview is mirrored and already shows the
   exact area that will be saved in the photo; the dashed **Photo area** frame
   inside it confirms that area.
4. When everyone's camera is ready, the room creator takes the photo. Choose a
   frame in the preview, then select **Save and share photo** to send it to
   guests and add it to **Photos**.
5. Download the finished photo or find it in **Photos**. The gallery is stored
   in that browser's local storage; it is not shared between guests or synced
   to a server.

Available frames are grouped in the picker: **Original set** (Classic, Arcade,
Polaroid, Film, None), **Pop family** (Pop, Blush, Noir, Mint) and
**Dark & Fantasy** (Scrapbook, Victorian, Steampunk, Cyberpunk). Every frame has
a real thumbnail rendered from its own renderer, and the picker shows one theme
group at a time so it stays usable on a phone. A photo can also be laid out
horizontally, vertically, or as a 2×2 grid. The capture is four posed shots —
each one counts down from three before the flash, and the host can pause to
re-pose between shots. The
host picks a frame, layout and optional event name in the preview, and the
finished photo is shared with guests and saved to **Photos** in the local
gallery. The event name is optional: leave it empty and the frame omits the
label cleanly.

## For developers

### Requirements

- Node.js and npm
- MUI and Emotion are installed from the project dependencies

### Run locally

```bash
npm install
npm run dev
```

For a reproducible install from the lockfile, use `npm ci` instead of
`npm install`.

Open the URL printed by Vite, usually `http://localhost:5173`. The development
server listens on the local network, so other devices on the same Wi-Fi can open
it using your computer's local IP address.

### Styling stack

This app uses:

- React + Vite for the app shell and build pipeline
- MUI for interface components, layout primitives, theme defaults, and
  responsive styling
- Emotion as MUI's styling engine; component-specific styles use MUI's `sx`
  prop, the shared theme in `src/theme/muiTheme.js`, and per-component style
  modules in `src/theme/styles/`
- No authored CSS stylesheets are required; specialized camera and photo layouts
  are implemented with responsive MUI styles

### Tests

```bash
npm run test
```

Vitest with jsdom and Testing Library. Tests live in `__tests__` folders next to
the code they cover. Rendering additionally has one real-canvas pixel smoke
suite (`@napi-rs/canvas`, dev-only). Browser-mode/axe coverage is deliberately
not adopted: the jsdom role/behavior assertions plus style-object contracts
cover the accessibility behaviors without a browser harness.

### Project structure

The codebase follows Atomic Design: components live in `atoms`, `molecules`,
`organisms`, `templates` and `pages` under `src/components`, and everything on
screen is composed bottom-up from there. Long MUI style objects live in
`src/theme/styles/<name>.js` so components stay under 250 lines. Colours are
currently written literally in those modules.

```
photobooth/
├── .env.example
├── AGENTS.md
├── README.md
├── index.html
├── package-lock.json
├── package.json
├── public/
│   └── icon.svg
├── scripts/
│   ├── check-file-length.js
│   └── run-vitest.js
├── src/
│   ├── App.jsx
│   ├── components/
│   │   ├── __tests__/
│   │   │   ├── app-entry.test.jsx
│   │   │   ├── booth-controls.test.jsx
│   │   │   ├── booth-readiness.test.jsx
│   │   │   ├── camera-crop-indicator.test.jsx
│   │   │   ├── frame-picker-layout.test.jsx
│   │   │   ├── frame-picker-thumbnails.test.jsx
│   │   │   ├── gallery-dialog.test.jsx
│   │   │   ├── gallery-panel.test.jsx
│   │   │   ├── home-page.test.jsx
│   │   │   ├── mui-theme.test.jsx
│   │   │   ├── photo-preview-storage-and-disposal.test.jsx
│   │   │   ├── style-regression.test.jsx
│   │   │   └── video-preview-disconnect.test.jsx
│   │   ├── atoms/
│   │   │   ├── ActionButton.jsx
│   │   │   ├── BrandMark.jsx
│   │   │   ├── CameraIcon.jsx
│   │   │   ├── FlashOverlay.jsx
│   │   │   ├── PhotoAreaGuide.jsx
│   │   │   └── StatusDot.jsx
│   │   ├── molecules/
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── ConnectionPill.jsx
│   │   │   ├── CountdownOverlay.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── GalleryCard.jsx
│   │   │   ├── JoinRoomPanel.jsx
│   │   │   ├── PickerOptionButton.jsx
│   │   │   ├── RoomCodeCard.jsx
│   │   │   ├── SiteNav.jsx
│   │   │   └── WaitingBanner.jsx
│   │   └── organisms/
│   │       ├── BoothHeader.jsx
│   │       ├── BoothIntro.jsx
│   │       ├── CameraStage.jsx
│   │       ├── FramePicker.jsx
│   │       ├── GalleryDialog.jsx
│   │       ├── GalleryPanel.jsx
│   │       ├── HomeHeroCopy.jsx
│   │       ├── LayoutPicker.jsx
│   │       ├── PhotoArtwork.jsx
│   │       ├── PhotoControls.jsx
│   │       ├── PhotoCustomizePanel.jsx
│   │       ├── PhotoPreview.jsx
│   │       └── VideoPreview.jsx
│   ├── hooks/
│   │   ├── __tests__/
│   │   │   ├── useCameraTileSizing.test.jsx
│   │   │   ├── usePeerRoom.test.jsx
│   │   │   ├── usePeerRoomCreateGate.test.jsx
│   │   │   ├── usePeerRoomGuards.test.jsx
│   │   │   ├── usePeerRoomRejoin.test.jsx
│   │   │   ├── usePeerRoomStartGuards.test.jsx
│   │   │   ├── usePhotoCapture.test.jsx
│   │   │   ├── usePhotoCaptureCancel.test.jsx
│   │   │   ├── usePhotoCapturePreview.test.jsx
│   │   │   ├── usePhotoGallery.test.js
│   │   │   └── peerRoomFixture.jsx
│   │   ├── capture/
│   │   │   ├── __tests__/
│   │   │   │   ├── captureSequence.test.js
│   │   │   │   ├── hostComposer.test.js
│   │   │   │   ├── hostComposerGeneration.test.js
│   │   │   │   ├── peerInbox.test.js
│   │   │   │   ├── photoClear.test.js
│   │   │   │   └── previewPublisher.test.js
│   │   │   ├── captureSequence.js
│   │   │   ├── hostComposer.js
│   │   │   ├── peerInbox.js
│   │   │   ├── photoComposer.js
│   │   │   └── previewPublisher.js
│   │   ├── boothCamera.js
│   │   ├── useCameraTileSizing.js
│   │   ├── usePeerRoom.js
│   │   ├── useRoomLifecycleEffects.js
│   │   ├── usePhotoCapture.js
│   │   └── usePhotoGallery.js
│   ├── lib/
│   │   ├── __tests__/
│   │   │   ├── cameraTileLayout.test.js
│   │   │   ├── download.test.js
│   │   │   └── rejoin.test.js
│   │   ├── cameraTileLayout.js
│   │   ├── constants.js
│   │   ├── download.js
│   │   ├── rejoin.js
│   │   └── utils.js
│   ├── main.jsx
│   ├── pages/
│   │   ├── BoothPage.jsx
│   │   └── HomePage.jsx
│   ├── rendering/
│   │   ├── PhotoRenderer.js
│   │   ├── __tests__/
│   │   │   ├── PhotoRenderer.test.js
│   │   │   ├── cropGuide.test.js
│   │   │   ├── designUnits.test.js
│   │   │   ├── frameLabels.test.js
│   │   │   ├── frameRegistry.test.js
│   │   │   ├── frameRenderStub.js
│   │   │   ├── frameText.test.js
│   │   │   ├── frameThumbnail.test.js
│   │   │   ├── groupShot.test.js
│   │   │   ├── realCanvasSmoke.test.js
│   │   │   └── slotPainting.test.js
│   │   ├── canvas.js
│   │   ├── cropGuide.js
│   │   ├── frameFonts.js
│   │   ├── frameThumbnail.js
│   │   └── frames/
│   │       ├── arcade.js
│   │       ├── classic.js
│   │       ├── cyberpunk.js
│   │       ├── darkVictorian.js
│   │       ├── film.js
│   │       ├── none.js
│   │       ├── polaroid.js
│   │       ├── pop/
│   │       │   ├── copy.js
│   │       │   ├── index.js
│   │       │   ├── ornaments.js
│   │       │   └── palettes.js
│   │       ├── scrapbook/
│   │       │   ├── index.js
│   │       │   ├── ornaments.js
│   │       │   └── paper.js
│   │       ├── shared.js
│   │       ├── steampunk.js
│   │       ├── units/
│   │       │   ├── designUnits.js
│   │       │   ├── primitives.js
│   │       │   └── slotPainting.js
│   │       └── units.js
│   ├── services/
│   │   ├── PeerRoomBroadcast.js
│   │   ├── PeerRoomLifecycle.js
│   │   ├── PeerRoomMessaging.js
│   │   ├── PeerRoomRoster.js
│   │   ├── PeerRoomSeat.js
│   │   ├── PeerRoomSession.js
│   │   ├── PhotoTransfer.js
│   │   ├── __tests__/
│   │   │   ├── PeerRoomCountdown.test.js
│   │   │   ├── PeerRoomFailJoin.test.js
│   │   │   ├── PeerRoomLifecycle.test.js
│   │   │   ├── PeerRoomLifecycleToken.test.js
│   │   │   ├── PeerRoomLifecycleSamePeer.test.js
│   │   │   ├── PeerRoomLifecycleThrottle.test.js
│   │   │   ├── PeerRoomMessaging.test.js
│   │   │   ├── PeerRoomMessagingFailure.test.js
│   │   │   ├── PeerRoomMessagingRejoin.test.js
│   │   │   ├── PeerRoomRosterValidation.test.js
│   │   │   ├── PeerRoomSession.test.js
│   │   │   ├── PeerRoomSessionCalls.test.js
│   │   │   ├── PeerRoomSessionRejoin.test.js
│   │   │   ├── PeerRoomSessionStartup.test.js
│   │   │   ├── PhotoClear.test.js
│   │   │   ├── PhotoTransfer.test.js
│   │   │   ├── PhotoTransferLifetime.test.js
│   │   │   ├── PhotoTransferValidation.test.js
│   │   │   ├── lifecycleTestHelpers.js
│   │   │   ├── peerFactory.test.js
│   │   │   └── sessionTestHelpers.js
│   │   └── peerFactory.js
│   ├── setupTests.js
│   ├── templates/
│   │   ├── BoothTemplate.jsx
│   │   └── HomeTemplate.jsx
│   └── theme/
│       ├── breakpoints.js
│       ├── muiTheme.js
│       ├── styles/
│       │   ├── actionButton.js
│       │   ├── boothHeader.js
│       │   ├── boothIntro.js
│       │   ├── boothShell.js
│       │   ├── boothTemplate.js
│       │   ├── cameraStage.js
│       │   ├── errorBoundary.js
│       │   ├── flashOverlay.js
│       │   ├── framePicker.js
│       │   ├── galleryCard.js
│       │   ├── galleryDialog.js
│       │   ├── galleryPanel.js
│       │   ├── homeHeroCopy.js
│       │   ├── homeTemplate.js
│       │   ├── joinRoomPanel.js
│       │   ├── layoutPicker.js
│       │   ├── photoAreaGuide.js
│       │   ├── photoArtwork.js
│       │   ├── photoControls.js
│       │   ├── photoPreview.js
│       │   ├── pickerOptionButton.js
│       │   ├── siteNav.js
│       │   └── videoPreview.js
├── vite.config.js
└── vitest.config.js
```

### Frames

Every frame — including the Original set and Film — is authored in fixed design
units (horizontal 1280×360, vertical 340×1090, grid 720×696) and drawn at
exactly that size — burst captures use it as the output directly, single
captures aspect-fit it into the inset layout canvas — so one template
serves every theme for a layout. Frames draw
background and decoration first, then photos clipped to their slots, then only
the foreground items that sit on frame edges — nothing decorative covers a
photo. Frames encode as JPEG (the output would otherwise exceed PhotoTransfer's
4 MB limit and the localStorage gallery budget).

See `docs/` for supplementary notes and code snippets.

### How it works

1. `usePeerRoom` asks for camera access and creates a `PeerRoomSession`.
2. The host claims a deterministic peer id derived from the room code
   (`roomToPeerId`); guests connect to that id.
3. The host keeps the participant roster and broadcasts it, plus camera state
   and countdown ticks, over data connections. Every pair of peers also
   establishes a direct media call for video.
4. When the host takes a photo, `usePhotoCapture` hands the 3 → 2 → 1 countdown
   and the four-shot snapshot timing to `captureSequence.js`; every flash grabs
   one snapshot per participant, then `hostComposer.js` renders the chosen frame
   and layout to a canvas via `PhotoRenderer`.
5. Frame/layout tweaks re-render and broadcast each revision through
   `previewPublisher.js`; guests apply the latest revision through
   `peerInbox.js`. Saving sends the final image to the room through
   `PhotoTransfer` and stores it locally via `usePhotoGallery`.

### Build and preview

```bash
npm run build
npm run preview
```

The production build is written to `dist/`. Deploy that directory to a static
host such as Vercel or Netlify. Camera access on deployed sites requires HTTPS;
localhost is allowed for local development.

### Connection notes

- Seats are capped at four participants (host plus three guests), enforced by
  the host in `PeerRoomMessaging.js`.
- PeerJS's public broker is used to coordinate connections. No application
  backend is required; video streams are sent directly between browsers.
- Direct peer-to-peer connections need both networks to allow UDP. Networks
  behind symmetric NAT or that block UDP often cannot connect without a TURN
  relay. PeerJS's shared free TURN is not guaranteed, so remote friends on
  different networks may fail to join. Set `VITE_TURN_URLS` (with optional
  `VITE_TURN_USERNAME`/`VITE_TURN_CREDENTIAL`) in a build-time `.env.local` to
  use your own relay; plain `turn:` URLs automatically get a `?transport=tcp`
  twin. See `.env.example`.
- If joining cannot complete, the app returns to the room form with a diagnostic
  message. Confirm the host is still in the booth and try another network or
  mobile data if WebRTC connections are blocked. If both networks allow UDP
  but ICE still fails, configure a TURN relay.
- For remote guests, deploy the site to a publicly reachable HTTPS host. A local
  development server is only reachable by devices on the same network unless you
  use a secure tunnel.
  