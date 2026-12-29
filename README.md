# Polaris

A minimal mobile photobooth PWA. Works as a personal camera or a tablet kiosk,
Android-first, and keeps working offline after the first load. No accounts, no
backend, and Polaris never stores your photos.

## What it does

- **Layouts:** Single, Polaroid, Strip 3, Strip 4, Grid 4. Each layout shoots at
  its own photo aspect — Single/Polaroid 3:4 portrait, strips 3:2 landscape,
  Grid 4 2:3 portrait — and the viewfinder matches it, so framing is what gets
  captured. Photos are never stretched: every cell has the same aspect as its
  shot.
- **Filters:** 18 film looks — Original, Portra, Gold 200, Ektar, Kodachrome,
  Ultramax, Fallen Angel, Fallen Haze, B&W, Noir, Warm Film, Faded, Vintage,
  Flash, Digicam, Y2K, Soft Glow, VHS. The Kodak-inspired set adds soft
  Portra, sunny Gold 200 (the old Golden preset, re-authored), vivid Ektar,
  moody Kodachrome and grainy Ultramax; Fallen Angel and Fallen Haze are two
  takes on the Wong Kar-wai emerald-night look — deep green contrast versus
  a lifted, hazier version. The camera's Filter tool button shows the current
  look and opens a 4-column filter sheet that keeps the viewfinder visible,
  with live preview. A **Strength** slider (0–100%,
  disabled for Original) fades the look — grade, washes, grain and scanlines —
  toward the unfiltered image in both the live preview and the saved photo.
  The chosen look and strength are baked into the saved photo (not just a CSS
  overlay). On the Result screen, **Change** opens the same sheet to re-apply
  a look to the photo you just took; there the sheet docks under the photo (or
  beside it in landscape) so the whole preview stays visible. The finished
  image, download, share and print all update.
- **Themes, title & font:** eight frame themes — Paper, Noir, Sky, Cherry,
  Blush, Lilac, Sunset, Mint (gradient frames with matching title ink) — plus
  an optional title
  drawn in a footer band below the photos (up to 32 characters) in one of four
  font styles: Classic, Bold, Typewriter, Script. A title starts in the theme's
  own style (Classic for serif themes, Bold caps for display themes) until a
  font is picked. The same Theme sheet has a **Date imprint** switch: an
  optional seven-segment digital-clock date (`'26 12 25`) in the bottom-right
  corner, previewed in the viewfinder and baked into every shot (and re-rendered
  when toggled after capture). A small viewfinder **DATE** toggle flips the same
  setting, so the preview and the saved result agree. All of it is edited from
  the Result screen's Theme pill and re-renders the finished photo live.
- **Retake one photo:** on Strip 3, Strip 4 and Grid 4, the Result screen shows
  a numbered thumbnail of each shot; tapping one returns to the camera in
  retake mode for just that slot (cancel with Cancel or back). The new shot
  keeps the layout, look, theme, title and font. Single/Polaroid shots are
  retaken by discarding the result.
- **Zoom:** 1× / 2× / 5× pill inside the viewfinder; centre-crop software zoom
  that applies to both the preview and the captured photo. Resets to 1× on
  flip, retry, and every new session; never saved.
- **Camera:** starts on the front camera, mirrored; flip, mirror, torch where
  supported, and synthesized countdown/shutter sound plus vibration (switchable
  in Settings). Settings also adds a preview-only 3×3 framing grid and a
  countdown timer of Off / 3s / 5s / 10s. On Strip 3, Strip 4 and Grid 4 one
  shutter press runs the whole roll: countdown (when on) → flash → a short
  "Get ready" beat → next photo, with a `2 / 4` progress chip and Cancel to
  stop and discard the roll. While Polaris is open it asks the browser to keep
  the screen awake, and **Settings → Display** has a Fullscreen switch on
  browsers that support it.
- **Result screen:** Look change, theme/title/font/date-imprint edit, per-photo
  retake on
  multi-shot layouts, Download/Save, Share, Print, Discard. Saving, sharing and
  printing keep the result open so you can change the look, theme or title and
  save as many versions as you like; only Discard (or Android back, after
  confirming) leaves the Result and starts a fresh camera session.
- **Remembers settings:** sound, vibration, last layout, filter and look
  strength, last theme, date-stamp toggle, framing grid and timer length are
  kept in local storage
  (preferences only, never photos; the title is per photo and not saved).
  Android's back button closes the open theme or filter sheet, closes Settings,
  or asks to discard the Result instead of leaving the app.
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
- `npm test` — layout geometry (per-layout shot aspect and title band),
  cover-fit/zoom crop, date/filename and seven-segment date stamp geometry,
  midnight rollover, filter presets, look engine and look strength, theme
  presets, title fonts, thumbnail sizing and back-action precedence,
  preferences validation (including grid, timer, theme and strength)
- `npm run lint` — oxlint

## Notes and limits

- **Download/Save** downloads the image to the phone's `Downloads` folder; a
  plain web app cannot write directly into the camera roll. Download/Save,
  **Share** and **Print** keep the Result on screen (with a short confirmation
  toast where useful) so you can edit the look, theme or title and save another
  version before tapping **Discard**.
- **Share** opens the Android share sheet, which can save to Photos or send the
  image to other apps; if file sharing isn't available it falls back to a
  download.
- **Print** opens the system print dialog from a print-only sheet. On browsers
  where the print dialog reports closing immediately (or the print is
  cancelled), the Result stays open instead of being discarded.
- Photos are never written to storage. Only small preferences (sound, vibration,
  last layout/filter/look strength/theme, date toggle, framing grid, timer) are
  saved locally.
  Closing the app mid-session loses an unsaved result by design. While the
  Result screen is open, the ungraded shots stay in memory so the look, frame
  theme and title can be changed; they are dropped when the result is
  discarded.
- The 3×3 framing grid is a viewfinder guide only and is not drawn into photos.
- Picking a look (including its strength), theme or date-imprint setting on the
  Result screen also remembers it for the next camera shot; the title and font
  apply only to the current photo. The date is stamped at capture time, so a
  retaken shot gets today's date (rendered in seven-segment digits to match the
  viewfinder); the viewfinder date rolls over at local midnight. The strength
  slider applies to every look except Original, and changing look keeps the
  current strength.
- With the timer Off, a multi-shot roll fires each frame after the short "Get
  ready" beat with no countdown. Cancel mid-roll discards the partial roll and
  returns to the camera.
- Keeping the screen awake and Fullscreen depend on browser support and
  permissions: the wake lock is best-effort (battery saver can refuse it), the
  Fullscreen switch only appears when the Fullscreen API is enabled, and
  fullscreen is not remembered across reloads.
- Title text is drawn with system fonts (serif italic, bold display caps,
  typewriter or a system script face; Bold/Typewriter are uppercased), so it
  can look slightly different across phones — the Script face in particular
  varies by device.
- A retake uses the camera settings current at that moment (look, zoom, mirror,
  timer) and the result's locked layout and date-stamp choice; the retaken
  shot gets a fresh date imprint. Leaving the Result screen for a retake keeps
  the previous image in memory until the new one is ready.
- **Zoom is software crop**, not the phone's optical/hardware zoom. The stream
  is requested near 2560×1920 (capped around 5 MP to keep camera start and
  preview light). Its 5× sharpness depends on the camera mode the phone grants;
  on a phone that only offers 1080p, 5× is an upscaled crop.
- Filter preview and captured photo use the same grade and layers, but preview
  blends happen in CSS while the photo is composited on canvas, so subtle
  grain/blend differences are expected. Film date imprint is always drawn on
  top of the filter.
- **No page scroll:** the app shell is pinned to the visible viewport (`body`
  fixed, `html`/`#root` clipped) so Android Chrome's collapsing toolbar after a
  reload cannot leave the page scrollable. Sheets scroll inside themselves.
- Torch support varies by device. iOS Safari is not a target.
- Deploy `client/dist` to any static HTTPS host (Vercel, Netlify, Cloudflare
  Pages, GitHub Pages).

## Structure

- `client/src/App.jsx` — screen state, toast, install prompt
- `client/src/components/` — `CameraScreen`, `ResultScreen`, `ConfirmDialog`, `DateStamp`, `FilterSheet`, `FilterLayers`, `FilterSwatch`, `ThemeSheet`, `ThemeSwatch`, `SettingsSheet`, `ToggleRow`, `Header`, `Icons`
- `client/src/hooks/` — `useCamera`, `useInstallPrompt`, `usePrefs`, `useBackGuard`, `useWakeLock`, `useFullscreen`, `useToday`
- `client/src/utils/` — `backAction`, `layouts`, `presets`, `filterLayers`, `themes`, `compose`, `date`, `share`, `prefs`, `feedback`
- `client/tests/polaris.test.js` — unit checks for the pure helpers
