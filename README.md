# COSMIC BLOOM — The Living Geometry Engine (v0.3)

A generative artwork that can combine a small sample of Gaia DR4 stellar catalogue measurements with procedural mathematical geometry and optional local sound analysis.

## What's included

- Three geometry modes: Sacred Bloom, Spiral System, and Wave Interference.
- Controls for symmetry, drift, resonance, and background depth.
- Optional microphone input analyzed locally in the browser.
- Gaia DR4 catalogue positions when the archive is reachable.
- A device-local copy of the public Gaia sample after a successful request, allowing later visits to reuse it when the archive is offline or unavailable.
- A clear procedural-only state and a manual retry control when no catalogue sample is available.
- A link to the official ESA Gaia Archive and a return link to the Ancient Rhythm sanctuary.

## Scientific integrity

- Gaia positions are plotted in an equirectangular sky projection using catalogue right ascension and declination. This is not a 3D map.
- The live query requests up to 1,800 bright sources from a randomized Gaia DR4 subset (random_index less than 100,000). It avoids sorting the full catalogue by brightness and is not a statistically complete or uniform all-sky census.
- The official Gaia DR4 table is gaiadr4.gaia_source. Its catalogue reference epoch is J2017.5.
- BP-RP is a measured colour index mapped to an artistic hue palette, not calibrated stellar colour.
- Proper-motion ticks are exaggerated direction cues, not physical displacements over a specified time.
- Procedural background points and the central geometry are original generative artwork, not astronomical measurements or structures.
- The wave-interference mode is an artistic wave model, not a visualization of quantum states. No claim is made that sacred geometry is a law of quantum physics.
- Microphone input is analyzed locally in the browser and is not recorded or uploaded by this application.
- The saved Gaia sample contains public catalogue measurements only. It is stored locally on the device and is separate from the user's journals and personal tracker data.

## Data source

ESA Gaia Archive documentation: https://gea.esac.esa.int/archive/documentation/GDR4/

TAP endpoint: https://gea.esac.esa.int/tap-server/tap/sync

Table: gaiadr4.gaia_source

The ADQL query, catalogue field mapping, and local sample cache live in src/data/gaia.js.

A visitor's browser may be unable to reach the archive because of service load, connectivity, or cross-origin restrictions. Cosmic Bloom then uses a previously saved Gaia sample when one exists. On a first visit without a saved sample, the artwork remains usable in procedural-only mode and clearly labels the generated stars as non-catalogue data. The Retry Gaia connection button lets the visitor try again without reloading the page.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

    npm install
    npm run dev

Open the local URL printed by Vite. For a production build:

    npm run build
    npm run preview

## Publish with GitHub Pages

The repository includes .github/workflows/deploy.yml. Push the project to the main branch, then in GitHub open Settings → Pages → Build and deployment and select GitHub Actions. The workflow builds and publishes the site. The deployed URL appears in the Actions run and Pages settings.

## Controls

- Geometry mode: switch between Sacred Bloom, Spiral System, and Wave Interference.
- Symmetry: changes the radial structure.
- Drift: changes animation speed.
- Resonance: controls how strongly sound affects the artwork.
- Depth: adjusts subtle movement in the procedural background field.
- Show Gaia DR4 catalogue stars: toggles the catalogue sample when it is available.
- Retry Gaia connection: retries the official archive query without reloading the page.
- Enable microphone: optional local audio analysis; requires HTTPS or localhost and browser permission.
- Save image: exports the current canvas as PNG.

## Ancient Rhythm sanctuary preview

The integration branch adds an unpublished second page at sanctuary.html. The existing Cosmic Bloom experience remains at index.html.

For local development:

    npm install
    npm run dev

Open the Vite URL and append sanctuary.html to view the sanctuary.

The sanctuary includes a responsive landing page, NASA Dial-A-Moon imagery and live lunar measurements, daily reflection prompt, browser-local journal, journal export, and backup/import controls for the four identified legacy Ancient Rhythm storage keys. The preserved Sky & Cycles experience includes the original lunar calendar, cycle companion, Body Compass, Sky Now, Lunar Breath, Daily Quest, history, and Wisdom Library. Both the front page and Sky & Cycles use NASA's official Dial-A-Moon API and original NASA SVS lunar images. The optional quantum/double-slit demonstration has been removed from the integrated experience. The page is not deployed by the existing Pages workflow.

The integration branch is ancient-rhythm-sanctuary-foundation; review it in the draft pull request before any merge or publication.

## Browser preview

Open the Ancient Rhythm sanctuary preview in StackBlitz:
https://stackblitz.com/github/ShanaeSepulveda-ctrl/Cosmic-Bloom/tree/ancient-rhythm-sanctuary-foundation?title=Ancient%20Rhythm%20Sanctuary

It imports the public development branch and automatically runs the dev:sanctuary script. The preview has its own browser storage; it cannot read or change entries stored by the live Ancient Rhythm site. The original tracker backup/import controls stay disabled outside the GitHub Pages origin.

The preview is temporary and is not the public website. The live Cosmic Bloom and Ancient Rhythm sites are unchanged.

## Ancient Rhythm phone app preparation

The sanctuary is being prepared as an installable Progressive Web App (PWA), not a native App Store package. The manifest opens directly to sanctuary.html, and the same app identity is available from the sanctuary, Sky & Cycles, and Cosmic Bloom pages.

- iPhone and iPad users install through Safari's Share menu → Add to Home Screen → Open as Web App.
- Android users install from Chrome's menu → Install app / Add to Home screen.
- The first-party app shell and essential local pages can be cached for a limited offline launch. Live NASA and ESA services still require an internet connection unless a previously saved local Gaia sample is available.
- Journal and legacy tracker data remain in browser-local storage. They are not cloud-synced or automatically transferred between devices. Buyers should export backups before clearing browser data or changing phones.
- The service worker does not cache user entries or third-party astronomy API responses.

The intended Ko-fi release bundle can include a phone installation guide, feature tour, privacy/data-backup guide, and a support/troubleshooting page. Ko-fi delivers digital files or links after purchase; hosting the PWA on a public URL does not by itself restrict use to paying buyers. A paid-only access model would require a separate access-control design before advertising the app as exclusive.
