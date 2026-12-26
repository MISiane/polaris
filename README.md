# Polaris

A minimal mobile photobooth PWA. Works as a personal camera or a tablet kiosk,
Android-first, and keeps working offline after the first load. No accounts, no
backend, and Polaris never stores your photos.

## What it does

- **Layouts:** Single, Polaroid, Strip 3, Strip 4, Grid 4
- **Filters:** 12 film looks — Original, B&W, Noir, Warm Film, Faded, Vintage,
  Flash, Digicam, Y2K, Soft Glow, Golden, VHS — picked from a 4×3 filter sheet
  that keeps the viewfinder visible, with live preview. The chosen look is
  baked into the saved photo (not just a CSS overlay).
- **Zoom:** 1× / 2× / 5× pill inside the viewfinder; centre-crop software zoom
  that applies to both the preview and the captured photo. Resets to 1× on
  flip, retry, and every new session; never saved.
- **Camera:** starts on the front camera, mirrored; flip, mirror, torch where
  supported, 3-2-1 countdown, classic film date imprint toggle, and synthesized
  countdown/shutter sound plus vibration (switchable in Settings)
- **Result screen:** Download/Save, Share, Print, Discard. After any action the
  photo leaves memory and a fresh session starts.
- **Remembers settings:** sound, vibration, last layout/filter and date-stamp
  toggle are kept in local storage (preferences only, never photos). Android's
  back button closes the filter sheet, closes Settings, or discards the Result
  instead of leaving the app.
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
- `npm test` — layout geometry, cover-fit/zoom crop, date/filename, filter
  presets and look engine, preferences validation
- `npm run lint` — oxlint

## Notes and limits

- **Download/Save** downloads the image to the phone's `Downloads` folder; a
  plain web app cannot write directly into the camera roll.
- **Share** opens the Android share sheet, which can save to Photos or send the
  image to other apps.
- **Print** opens the system print dialog from a print-only sheet.
- Photos are never written to storage. Only small preferences (sound, vibration,
  last layout/filter, date toggle) are saved locally. Closing the app mid-session
  loses an unsaved result by design.
- **Zoom is software crop**, not the phone's optical/hardware zoom. The stream
  is requested near 2560×1920 (capped around 5 MP to keep camera start and
  preview light). Its 5× sharpness depends on the camera mode the phone grants;
  on a phone that only offers 1080p, 5× is an upscaled crop.
- Filter preview and captured photo use the same grade and layers, but preview
  blends happen in CSS while the photo is composited on canvas, so subtle
  grain/blend differences are expected. Film date imprint is always drawn on
  top of the filter.
- Torch support varies by device. iOS Safari is not a target.
- Deploy `client/dist` to any static HTTPS host (Vercel, Netlify, Cloudflare
  Pages, GitHub Pages).

## Structure

- `client/src/App.jsx` — screen state, toast, install prompt
- `client/src/components/` — `CameraScreen`, `ResultScreen`, `FilterSheet`, `FilterLayers`, `FilterSwatch`, `SettingsSheet`, `Header`, `Icons`
- `client/src/hooks/` — `useCamera`, `useInstallPrompt`, `usePrefs`, `useBackGuard`
- `client/src/utils/` — `layouts`, `presets`, `filterLayers`, `compose`, `date`, `share`, `prefs`, `feedback`
- `client/tests/polaris.test.js` — unit checks for the pure helpers
