# tv-os-mini

MVP Apple TV-style local media center for Mac mini.

- Frontend: Vite + React + TypeScript (deployable static UI on GitHub Pages)
- Controller API: Node + Express (localhost-only)
- CLI bridge for natural-ish commands

## Features

- Fullscreen Apple TV-inspired launcher UI with large focusable tiles
- Tiles: Netflix, Prime Video, YouTube, Disney+ Hotstar, JioCinema (+ optional Plex)
- Keyboard/remote-friendly controls: arrow keys, Enter, Escape/Backspace
- Now Playing / Status panel with action feedback
- Local control endpoints:
  - `/open?app=<id>`
  - `/search?app=<id>&q=<query>`
  - `/playpause`
  - `/mute`
  - `/volume?set=<0-100>`
  - `/fullscreen`
  - `/home`
- Kiosk launcher for Mac mini Chrome/Chromium (Safari fallback)

## Project Structure

```text
tv-os-mini/
  ui/       # React app (static deploy)
  api/      # Local controller service
  scripts/  # kiosk launcher + CLI command bridge
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start API controller:

```bash
npm run start:api
```

3. In another terminal, start UI dev server:

```bash
npm run dev:ui
```

4. Open UI and launch kiosk mode:

```bash
npm run start:kiosk
```

## Scripts

- `npm run dev` - run UI + API in parallel
- `npm run build` - build UI and API
- `npm run preview` - preview built UI
- `npm run lint` - lint UI and API
- `npm run format` - prettier format all files
- `npm run start:api` - run controller API
- `npm run start:kiosk` - open fullscreen browser experience
- `npm run command -- "open netflix"` - CLI intent bridge

## CLI Bridge Examples

```bash
npm run command -- "open netflix"
npm run command -- "search youtube lo-fi coding music"
npm run command -- "playpause"
npm run command -- "mute"
npm run command -- "volume 35"
npm run command -- "home"
```

`TV_API_BASE_URL` can override API endpoint for `command` script.

## Environment Variables

### UI

- `VITE_API_BASE_URL` (default: `http://127.0.0.1:4791`)
- `VITE_ENABLE_PLEX=true` to show Plex tile

### API

- `PORT` (default: `4791`)
- `BROWSER_APP` (default: `Google Chrome`)

## Kiosk Notes (Mac mini)

- If Chrome exists: launches with `--start-fullscreen --app=<url>`
- If Chromium exists: same behavior
- If neither exists: opens Safari and prints fullscreen instructions

## OpenClaw Integration Example

Later topic-bot integration can issue local controller calls, e.g.:

```bash
curl "http://127.0.0.1:4791/open?app=netflix"
curl "http://127.0.0.1:4791/search?app=youtube&q=WWDC%20keynote"
```

## GitHub Pages

- Workflow: `.github/workflows/pages.yml`
- Deploys `ui/dist` on push to `main`
- UI is static; API remains local-only on Mac mini

## If GitHub Auth/Permissions Block Push or Pages

Run these exact commands after authenticating:

```bash
gh auth login
git remote add origin git@github.com:<your-username>/tv-os-mini.git
git push -u origin main
gh repo edit <your-username>/tv-os-mini --enable-pages --pages-branch gh-pages
```

If Pages setup via CLI fails, use GitHub web UI:

1. Repo `Settings`
2. `Pages`
3. Source: `GitHub Actions`

## Validation

```bash
npm run lint
npm run build
npm run smoke
```

## Production Run (Mac mini TV mode)

```bash
cd /Users/molty/.openclaw/workspace/tv-os-mini
npm install
npm run build
npm run start:api
# in another terminal
npm run start:kiosk
```

Optional remote commands while TV mode is running:

```bash
npm run command -- "open netflix"
npm run command -- "search youtube interstellar trailer"
npm run command -- "playpause"
```
