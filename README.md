# Last Circle — original game, modular project

This repository now contains the original Last Circle build rather than the separate stylized rebuild. The existing canvas presentation, game rules, bots, touch and keyboard controls, weapon/chest loot, and HUD are retained.

## Project layout

- `index.html` — page shell and game mount points
- `css/style.css` — responsive layout and menu styling
- `js/config.js` — arena constants, weapon definitions, rarity data, and loot odds
- `js/math.js` — shared math helpers
- `js/systems/world.js` — arena wall grid, collision checks, and free-position sampling
- `js/systems/loot.js` — weapon pickup and rarity selection helpers
- `js/systems/canvas.js` — canvas drawing primitives
- `js/game.js` — game loop and integration: simulation, bots, input, HUD, and rendering
- `.github/workflows/deploy-pages.yml` — syntax validation and GitHub Pages deployment

## Run locally

ES modules must be served over HTTP rather than opened as `file://`. From this directory run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deployment

Pushing to `main` runs JavaScript syntax checks and deploys the root site to GitHub Pages. The workflow can also be started manually from the Actions tab.
