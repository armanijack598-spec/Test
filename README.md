# Last Circle — original game, modular project

This project is the original Last Circle game, retaining its original canvas presentation, gameplay rules, bot opponents, chest and weapon loot, keyboard/mouse controls, touch controls, and HUD. It replaces the separate stylized rebuild in the target repository.

## Island and match flow

- Five distinct named districts with clustered buildings, region-specific floor and terrain colors, and minimap labels.
- Select a district or random deployment before a solo match.
- Bots can open nearby unopened chests using a timed interaction.
- Match results show placement, duration and eliminations; eliminated players can watch remaining contestants and cycle between them.
- Toggle brief interface, chest, and zone sound cues in the lobby.

## Inventory and loot
- Five shared item slots; consumables stack and are explicitly used. Open inventory with I or its button, tap to inspect, drag or choose a destination slot to rearrange, and drop or equip as needed.
- A shared finite ammo reserve is separate from the five item slots (36 starting rounds, 360 maximum). Reloads transfer only available stock into the selected item's magazine. Ammo boxes add reserve rather than filling magazines.
- Every chest awards a consumable and ammo alongside its gun loot; floor consumables and ammo boxes are less common. The inspection panel displays actual item stats and scripted effects.

## Art pipeline
- Hybrid art: original bold-outline weapon models, chests, crates, bushes and most supply icons alongside selected illustrated bandages, shield vials, repair kit, Frostbite, trees, rocks and repeating ground/floor textures. Original PNG files retain their exact dimensions; newer sprites are 192 × 192 transparent PNGs.
- `js/systems/sprites.js` is the single mapping and preload manifest. Standard rarity variants reuse their base sprite; exotic items have separate artwork.
- Classic character rendering is the default; the illustrated explorer is an optional lobby skin. The newer terrain and floor art stays, with no changes to arena collision or match rules. Both character looks retain their procedural movement effects.
- `scripts/sprite-test.mjs` validates every registered file, all weapon/supply mappings, unique content, sprite bounds, transparency and visible pixels.

## Project layout

- `index.html` — page shell and game mount points.
- `css/style.css` — original responsive presentation.
- `js/config.js` — arena constants, weapon definitions, rarity data, and loot odds.
- `js/math.js` — shared math helpers.
- `js/game.js` — composition root; wires the systems together and exposes the small test hook.
- `js/systems/world.js` — arena wall grid, collision checks, and free-position sampling.
- `js/systems/loot.js` — weapon and rarity selection helpers.
- `js/systems/inventory.js` — weapon pickup, swapping, and automatic upgrades.
- `js/systems/bots.js` — bot perception, target selection, and decisions.
- `js/systems/combat.js` — firing, reloads, healing, damage, eliminations, and explosions.
- `js/systems/player.js` — human player movement, aim, and targeting.
- `js/systems/input.js` — keyboard, pointer, mouse, and mobile touch controls.
- `js/systems/match.js` — match setup, arena population, match start, and end screen.
- `js/systems/zone.js` — shrinking storm schedule and movement.
- `js/systems/simulation.js` — frame updates, entity/loot interactions, projectiles, and effects.
- `js/systems/render.js` — world rendering and HUD composition.
- `js/systems/canvas.js` — low-level canvas drawing primitives.
- `js/systems/lifecycle.js` — animation loop and start-button wiring.
- `scripts/smoke-test.mjs` — automated boot/gameplay interaction checks.
- `.github/workflows/deploy-pages.yml` — validation and GitHub Pages deployment.

## Run locally

ES modules must be served over HTTP rather than opened as `file://`. From this directory run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Validation

```bash
npm test
```

This checks syntax for every module and runs a gameplay smoke test covering startup, match creation, bot simulation, chest opening, player firing, district deployment, bot chest interactions, and spectator lifecycle.

## Deployment

Pushing to `main` runs validation and deploys the root site to GitHub Pages. The workflow can also be started manually from the Actions tab.
