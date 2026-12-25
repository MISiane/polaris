# Polaris

A minimal mobile photobooth PWA. Works as a personal camera or a tablet kiosk,
Android-first, and keeps working offline after the first load. No accounts, no
backend, and Polaris never stores your photos.

## What it does

- **Layouts:** Single, Polaroid, Strip 3, Strip 4, Grid 4
- **Filters:** Original, B&W, Warm Film, Faded, Cool, Vintage
- **Camera:** starts on the front camera, mirrored; flip, mirror, torch where
  supported, 3-2-1 countdown, classic film date imprint toggle, and synthesized
  countdown/shutter sound plus vibration (switchable in Settings)
- **Result screen:** Download/Save, Share, Print, Discard. After any action the
  photo leaves memory and a fresh session starts.
- **PWA:** installable, offline app shell and capture

## Run

```bash
cd client
npm install
npm run dev
```

The camera needs a secure context: `localhost` works for development; deploy
over HTTPS. In `client/`:

- `npm run build` — production build in `client/dist`
- `npm run preview` — serve the production build locally
- `npm test` — layout geometry, cover-fit crop, date/filename, presets
- `npm run lint` — oxlint

## Notes and limits

- **Download/Save** downloads the image to the phone's `Downloads` folder; a
  plain web app cannot write directly into the camera roll.
- **Share** opens the Android share sheet, which can save to Photos or send the
  image to other apps.
- **Print** opens the system print dialog from a print-only sheet.
- Nothing is written to app storage. Closing the app mid-session loses an
  unsaved result by design.
- Torch support varies by device. iOS Safari is not a target.
- Deploy `client/dist` to any static HTTPS host (Vercel, Netlify, Cloudflare
  Pages, GitHub Pages).

## Structure

- `client/src/App.jsx` — screen state, toast, install prompt
- `client/src/components/` — `CameraScreen`, `ResultScreen`, `SettingsSheet`, `Header`, `Icons`
- `client/src/hooks/` — `useCamera`, `useInstallPrompt`
- `client/src/utils/` — `layouts`, `presets`, `compose`, `date`, `share`
- `client/tests/polaris.test.js` — unit checks for the pure helpers
