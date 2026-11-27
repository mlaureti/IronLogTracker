# IronLog Training Tracker

Offline-first, minimalist mobile Progressive Web App (PWA) for logging strength workouts, tracking progression, and backing up training history locally with zero backend servers or external CDNs.

## Features

- **1-Tap Rep Capture:** Log sets in one tap around your previous session's rep target (`2 rows x 5` buttons) with live per-set deltas.
- **Built-In Rest Timer:** Auto-starts your exercise rest interval with Start, Pause, Stop, and completion chime.
- **Local IndexedDB Storage:** Powered by **Dexie.js** (`IronLogDB`) so all exercises and logs persist reliably on your device offline.
- **Versioned JSON Backup & Restore:** Strict **Zod**-validated `schemaVersion: "1.0.0"` export/import with Merge, Replace, legacy migration, and atomic transaction rollback.
- **Zero External CDNs:** System fonts, bundled Lucide icons, Workbox Service Worker precaching, and strict `'self'` production CSP.

## Local Development

Prerequisites: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000/` in your browser.

## Verification Commands

```bash
npm test       # Run Vitest unit & IndexedDB portability tests
npm run lint   # Run strict TypeScript typecheck (tsc --noEmit)
npm run build  # Build production PWA into dist/
```

## Deploying to Your Phone (GitHub Pages)

1. In GitHub, open **Settings -> Pages** and set **Build and deployment -> Source** to **GitHub Actions**.
2. Every push to `main` runs `.github/workflows/deploy.yml` (tests, typecheck, build, and deploy) and publishes the HTTPS PWA to:
   `https://mlaureti.github.io/IronLogTracker/`
3. Install on your phone:
   - **iPhone (Safari):** Open the URL -> tap **Share** -> **Add to Home Screen**.
   - **Android (Chrome):** Open the URL -> tap the browser menu (3 dots) -> **Install app**.

*(To build for root `/` hosting such as Netlify or Cloudflare Pages instead of `/IronLogTracker/`, set `VITE_BASE_PATH=/ npm run build`.)*
