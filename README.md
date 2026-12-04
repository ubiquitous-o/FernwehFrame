# Fernweh Frame

A single monitor (Newsoul 22MT01-S, 22-inch 2560×1440) hides behind an [IKEA RÖDALM frame for 3 pictures](https://www.ikea.com/jp/ja/p/roedalm-frame-for-3-pictures-white-10553726/) (57×30 cm, three 13×18 cm openings), hung in portrait orientation — three 18×13 landscape windows stacked vertically. Each opening becomes a live window: three different YouTube live cameras from around the world, rotating on the hour.

![The finished frame on the wall, and the build: a 22-inch monitor fixed behind the RÖDALM frame with 3D-printed corner jigs](img/fernweh_frame.jpg)

Based on [Fernweh](https://github.com/ubiquitous-o/Fernweh) — the video discovery pipeline (GitHub Actions → YouTube Data API → `videos.json`) is inherited as-is; the frontend is rebuilt as a triptych kiosk view.

**🪟🪟🪟Live Demo:** https://ubiquitous-o.github.io/FernwehFrame/ 🪟🪟🪟

## How it works

```
[GitHub Actions cron (every 2 hours)]
  → YouTube Data API v3 search (per-region local-language queries)
  → title blocklist → Gemini check: single-place live camera? (drops compilations / non-camera streams)
  → location resolution (dictionary → Gemini → Nominatim)
  → per-region cap (by where the camera actually is) + per-channel cap
  → public/videos.json → git push

[Browser (kiosk, fullscreen behind the frame)]
  → 3 independent YouTube IFrame players
  → each window is a "postcard": textured card, real hagaki-size (148×100 mm)
    by default; width/height adjustable in mm from calibration (P key), and
    the content (video fit, type, margins, decor) re-flows to the new ratio
  → 7 postcard designs (stamp / airmail / fullbleed / letters / softframe /
    border / blob),
    re-rolled on every switch so a window never shows the same design twice
    in a row
  → rendered area 180×130 mm, aperture 170×120 mm (5 mm bleed on all sides)
  → the paper (the design's base color, texture and relief) fills the whole
    rendered area, not just the card: enlarge the card to the aperture and
    the bleed around it stays the same color
  → windows stacked vertically (frame in portrait orientation)
  → window 1 switches at :00, window 2 at :20, window 3 at :40
  → next video preloads in a hidden back slot ~1 min before each scheduled
    switch, so the swap is instant (manual switches load under the frost)
  → frosted-glass transition per window (fog in → swap/load → clear)
  → no two windows show the same stream
```

## Controls

| Key | Action |
|-----|--------|
| Click a window | Switch that window to the next camera |
| `1` / `2` / `3` | Switch a specific window |
| `Space` / `N` / `→` | Switch all three windows |
| `F` / `F11` | Toggle fullscreen |
| `C` | Toggle calibration mode |
| `D` | Toggle debug view: a per-window load log (attempts, player states, timeouts) and the loading player shown unfrosted on top — for diagnosing slow switches on the kiosk |

## Postcard designs

Each switch picks a random design for the window — never the same one twice in a row (`public/js/designs.js`):

| Name | Look |
|------|------|
| `stamp` | Stamp-perforation edges + circular postmark (location & camera-local date) |
| `airmail` | Red/blue striped border to the card edge, centered video, title centered on top |
| `fullbleed` | Video across the card with a thin even margin; title top-left, time top-right, location bottom-right |
| `letters` | The location name in huge Climate Crisis type, video visible only through the letters; no title or time |
| `border` | Diamond-pattern border (same color rule as `blob`: the opposite of the thumbnail's dominant color), rounded video filling the inside, the place name in tilted ecru script across the lower part of the video (placed by its baseline, so descenders hang below instead of pushing the word up), sized to spill slightly past the video frame and tuck under the diamonds (never over them) — except short names, which stop growing at a fixed letter height so they do not cover the video; no title or time |
| `blob` | Poster style: the card is a flat color and the video shows through a large organic blob, a random smooth shape per video that bends around the text (time + title top-left, place name bottom-right). The color is the opposite of the thumbnail's dominant color (hue rotated 180°, lightness inverted). The playing video itself cannot be read (cross-origin iframe), so the live thumbnail stands in for the current frame; it is fetched fresh at every switch, because the same camera looks different by day and by night; text is pale white or soft black, whichever reads better |
| `softframe` | A color frame laid over the video: square on the outside like the other cards, soft-cornered on the inside, with rounded tabs for the title (top-left) and location/time (bottom-right). The frame color follows the same rule as `blob` and `border` (the opposite of the thumbnail's dominant color), and the caption text is white. Captions use only digital-looking typefaces (`DIGITAL_FONTS` in `frameWindow.js`) |

**Preview mode:** append `?design=<name>` to the URL (e.g. `?design=airmail`) to pin all three windows to one design while tweaking it. Omit the parameter for the normal random rotation.

## Calibration

The three on-screen rectangles default to RÖDALM's real dimensions in portrait orientation (frame 300×570 mm, windows 180×130 mm; assuming even vertical spacing: 45 mm margins/gaps, 60 mm sides), scaled to fit the viewport. To align them with the physical openings, press `C`:

| Key | Action |
|-----|--------|
| `0` | Select the whole frame |
| `1` / `2` / `3` | Select one window |
| `P` | Select the postcard (size in mm, shared by all three windows) |
| Arrow keys | Move selection (`Shift` = ×10) — with the postcard selected, `←`/`→` = width, `↑`/`↓` = height |
| `-` / `=` | Scale (whole frame) / width (window or postcard) |
| `[` / `]` | Height (window or postcard) |
| `M` | Enter the monitor's visible width in mm → true physical scale (windows become real 180×130 mm) |
| `R` | Reset to defaults |
| `C` / `Esc` | Save & exit |

The layout — including the postcard size — is saved to `localStorage` and survives reboots. The calibration panel is centered on the screen. Postcard size defaults to hagaki (148×100 mm) and can be anything from 50×40 up to the 180×130 mm render area; fonts, margins and decorations scale with the square root of the card area, and the 16:9 video shrinks to keep room for the caption when the ratio gets taller. Tip: put a real photo print in one opening while calibrating the others, or just nudge until the green outlines vanish behind the mat.

## Setup

### 1. Get a YouTube Data API v3 Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project
3. Enable **YouTube Data API v3** under APIs & Services > Library
4. Create an API key under APIs & Services > Credentials

### 2. Get a Gemini API Key (Free, optional)

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Create an API key (no credit card required)

### 3. Configure GitHub

1. Go to your repo's **Settings > Secrets and variables > Actions**
2. Add secrets:
   - `YOUTUBE_API_KEY` = your YouTube API key
   - `GEMINI_API_KEY` = your Gemini API key (optional — without it, streams are filtered by the title blocklist only and locations fall back to dictionary matching)
3. Go to **Settings > Pages** and set source to the `main` branch
4. Go to **Actions** and manually trigger "Fetch Live Videos" to seed initial data

### 4. Kiosk

Point a fullscreen Chromium at the deployed GitHub Pages URL (recommended — the video pool keeps refreshing there every 2 hours, and the nightly 4am reload picks up both new videos and new code), put the monitor behind the frame, press `C`, and line up the windows. `autostart.sh` does this for dedicated hardware; the local server is only needed for offline development.

Production monitor: **Newsoul 22MT01-S** (22-inch, 2560×1440) in portrait orientation. After mounting, press `C` → `M` and enter the measured visible width in mm for true physical scale — for this monitor the measured value is **268 mm**, which renders the postcards at exact hagaki size (148×100 mm).

```bash
# Local development
YOUTUBE_API_KEY=your_key node scripts/fetch-videos.js   # fetch videos locally
npx serve public                                        # serve the static site
```

For dedicated hardware (N100 kiosk, Raspberry Pi, etc.) see `setup.sh` / `autostart.sh` / `fernwehframe@.service`.

## Project Structure

```
fernwehframe/
├── public/                       # Static site root
│   ├── index.html                # 3 window containers + calibration UI
│   ├── css/styles.css            # Postcard styling, calibration overlay
│   ├── img/paper.jpg             # Postcard paper texture
│   ├── img/paper-grain.webp      # Paper relief only, laid over the whole card as a plain transparent image (no blend mode)
│   ├── img/paper-grain.jpg       # Source of paper-grain.webp (derived from paper.jpg)
│   ├── js/
│   │   ├── main.js               # Entry — 3 windows, staggered hourly rotation
│   │   ├── layout.js             # RÖDALM mm geometry → px rects + persistence
│   │   ├── frameWindow.js        # Per-window controller (player, postcard layout, caption, frost)
│   │   ├── designs.js            # Postcard design variants (rects, clips, decor)
│   │   ├── thumbColor.js         # blob / border / softframe: color from the thumbnail's dominant color
│   │   ├── calibration.js        # Keyboard alignment mode
│   │   ├── player.js             # YT.Player wrapper (slot-generic)
│   │   ├── videoPool.js          # Shared pool, watched list, active-ID exclusion
│   │   ├── locations.js          # Runtime location dictionary fallback
│   │   └── input.js              # Click / keyboard handlers
│   └── videos.json               # Video candidates (generated by Actions)
├── scripts/                      # Video discovery pipeline (inherited from Fernweh)
├── .github/workflows/            # fetch-videos.yml (cron) + deploy-pages.yml
└── server.js                     # Zero-dependency static server (local/kiosk mode)
```
