# saciv

South Africa drawn as a Civilization-style hex map: 9 provinces, 36 cities, resources, landmarks and five data lenses. Inspired by Andrej Karpathy's [usaciv](https://karpathy.ai/usaciv/).

Built with [Nuxt 4](https://nuxt.com) and [Nuxt UI 4](https://ui.nuxt.com). The map is drawn on a `<canvas>`; the chrome around it (top bar, lenses, city and province panels, search, modals) uses Nuxt UI components.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run generate   # static site in .output/public
npm run typecheck
```

## Deploy

Every push to `main` builds the static site and publishes it to GitHub Pages via `.github/workflows/deploy.yml`.
Turn it on once under **Settings → Pages → Build and deployment → Source: GitHub Actions**.
The site is then served at `https://<user>.github.io/<repo>/`; the workflow sets `NUXT_APP_BASE_URL` to match the repo name.

## Layout

| Path | What it holds |
| --- | --- |
| `app/data/content.ts` | Provinces, cities, landmarks, resources (Census 2022 etc.) |
| `app/data/geography.ts` | Hand-traced borders, rivers, roads, mountain lines |
| `app/lib/world.ts` | Projection, hex grid, terrain classification, lens colours. No DOM. |
| `app/lib/renderer.ts` | Canvas renderer, camera, pointer input. Framework-agnostic. |
| `app/composables/useSaciv.ts` | Shared app state (lens, selection, modals) |
| `app/components/` | Nuxt UI chrome: `TopBar`, `LensBar`, `MapLegend`, `InfoPanel`, `CityView`, `ProvinceView`, `SearchPalette`, `HelpModal`, `AlmanacModal` |

## Controls

Drag / WASD to pan · scroll, `+` `-` or pinch to zoom · click a city or province · `/` or `⌘K` search · `L` cycle lenses · `R` resources · `?` help.

## Data caveats

Figures are rounded and borders are hand-traced, so expect errors of a few hexes. The population lens is modelled from city and province totals, not measured per hex. See the in-app Almanac for sources.
