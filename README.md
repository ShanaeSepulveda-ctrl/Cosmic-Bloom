# Ancient Rhythm — The Living Sanctuary

**Remember the rhythms. Explore the patterns. Reconnect with the living world.**

Ancient Rhythm is a responsive, installable web sanctuary for exploring nature, astronomy, cycles, sound, creativity, reflection, and the patterns of life.

The site opens directly into the Ancient Rhythm sanctuary. The former Cosmic Bloom generative-art page has been retired and is no longer part of the visitor experience.

## What's included

- A responsive sanctuary landing page with a daily reflection and lunar observatory.
- NASA lunar imagery and measurements, with clearly labelled fallback information when live data is unavailable.
- Preserved Ancient Rhythm tools under **Sky & Cycles**, including the lunar calendar, Moon Flow tracker, cycle companion, Celestial Timeline, personal history, and Wisdom Library.
- A breathing pause that can be stopped at any time.
- A private, browser-local journal with JSON export.
- Backup and careful import tools for the four identified legacy Ancient Rhythm storage keys.
- An installable Progressive Web App (PWA) with an Ancient Rhythm home-screen icon and an offline shell.

## Privacy and data

Journal entries and tracker information are stored locally in the browser. They are not automatically uploaded or synchronized between devices. Export a backup before clearing browser data or changing phones. The offline shell does not cache personal journal or tracker data.

Live NASA imagery and astronomy information require an internet connection. Where an approximate fallback is used, the page labels it as approximate rather than presenting it as live data.

## Install on a phone

- **iPhone or iPad:** open the site in Safari, tap Share, choose Add to Home Screen, enable Open as Web App if offered, then tap Add.
- **Android:** open the site in Chrome, open the browser menu, and choose Install app or Add to Home screen.

Ancient Rhythm is a Progressive Web App, not a native App Store or Google Play application. Its hosted URL is public; purchase of a guide or download does not by itself create private access controls.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

For a production build:

```sh
npm run build
npm test
npm run verify:dist
```

## Project structure

- `sanctuary.html` — primary Ancient Rhythm experience.
- `public/legacy/` — preserved original Sky & Cycles tools.
- `public/manifest.webmanifest` — install identity and shortcuts.
- `public/sw.js` — offline application shell.
- `public/offline.html` — offline explanation.
- `src/data/nasa-moon.js` — NASA lunar data and labelled fallbacks.
- `src/data/legacy-storage.js` — conservative legacy backup/import helpers.
- `src/pwa-install.js` — phone installation guidance and service-worker registration.

The root `index.html` redirects visitors to `sanctuary.html`.
