# COSMIC BLOOM — The Living Geometry Engine (v0.3)

A generative artwork combining a small sample of Gaia DR4 stellar catalogue measurements with procedural mathematical geometry and optional local sound analysis.

## What's new in v0.3

- Three live geometry modes: Sacred Bloom, Spiral System, and Wave Interference.
- New depth control for subtle parallax in the decorative background field.
- Expanded geometry engine with distinct mathematical constructions.
- Cleaner controls and more explicit scientific labels.

## Scientific integrity

- Gaia positions are plotted in an equirectangular sky projection using catalogue right ascension and declination. This is not a 3D map.
- The archive query requests up to 1,800 bright sources. It is not a statistically complete or uniform all-sky sample.
- BP-RP is a measured colour index mapped to an artistic hue palette, not calibrated stellar colour.
- Proper-motion ticks are exaggerated direction cues, not physical displacements over a specified time.
- Decorative background points and all geometry are procedural art, not astronomical measurements.
- The wave-interference mode is an artistic wave model, not a visualization of quantum states. No claim is made that sacred geometry is a law of quantum physics.
- Microphone input is analyzed locally in the browser and is not recorded or uploaded by this application.

## Data source

ESA Gaia Archive: https://gea.esac.esa.int/archive/documentation/GDR4/

TAP endpoint: `https://gea.esac.esa.int/tap-server/tap/sync`

Table: `gaiadr4.gaia_source`

The ADQL query and field mapping live in `src/data/gaia.js`.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build:

```bash
npm run build
npm run preview
```

## Publish with GitHub Pages

The repository includes `.github/workflows/deploy.yml`. Push the project to the `main` branch, then in GitHub open **Settings → Pages → Build and deployment** and select **GitHub Actions**. The workflow builds and publishes the site. The deployed URL appears in the Actions run and Pages settings.

## Controls

- Geometry mode: switch between Sacred Bloom, Spiral System, and Wave Interference.
- Symmetry: changes the radial structure.
- Drift: changes animation speed.
- Resonance: controls how strongly sound affects the artwork.
- Depth: adjusts subtle movement in the procedural background.
- Show Gaia star catalogue: toggles the catalogue sample.
- Enable microphone: optional local audio analysis; requires HTTPS or localhost and browser permission.
- Save image: exports the current canvas as PNG.

## Stack

JavaScript ES modules · p5.js · Vite · ESA Gaia Archive TAP/ADQL · Web Audio API
