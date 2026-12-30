# Last Circle — original game, modular project

This project is the original Last Circle game, retaining its original canvas presentation, gameplay rules, bot opponents, chest and weapon loot, keyboard/mouse controls, touch controls, and HUD. It replaces the separate stylized rebuild in the target repository.

## Island and match flow

- Nine handcrafted POIs: Copper Grove, Rainwater Works, Slate Yards, Glasshouse Gardens, Willow Crossing, Sunspill Station, Sunset Basin, Driftstone Quarry, and Northstar Relay. Each has distinct floor styles, landmarks, layouts, and chest budgets. Twelve continuous road connectors with 24 curved corner pieces, 41 accessible rooms and open countryside link the locations.
- Choose any of the nine landing locations or random deployment. Tap the minimap or press M for a full, labeled island map with storm circles; Escape closes it. Loot locations vary each round, with 78 standard chests (62 at POIs, 16 elsewhere), one rotating rare chest, 80 floor weapons, 49 typed ammo packs, and six one-time exotic vaults.
- Bots can open nearby unopened chests using a timed interaction. Large rooms now contain solid themed furniture, with the central paths and all four entrances preserved.
- Shared resupply caches arrive at 35 and 105 seconds if the match is still active and a valid safe spot is available. Their cyan map markers disappear after opening. Both players and bots can open them to collect medical, shield and reserve ammo supplies.
- Tap anywhere inside the full map to place a waypoint; tap it again to clear it. The HUD points toward the waypoint and displays its distance. It clears on arrival or on starting a new match.
- Match results show placement, duration and eliminations; eliminated players can watch remaining contestants and cycle between them.
- Toggle brief interface, chest, and zone sound cues in the lobby.

## Inventory and loot
- Five shared item slots; consumables stack and are explicitly used. Open inventory with I or its button, tap to inspect, drag or choose a destination slot to rearrange, and drop or equip as needed.
- Weapons require manual pickup (E or Take) by default; enable automatic pickup in the lobby to opt in. Supplies and ammo packs still auto-collect.
- Seven independent ammo families—Light, Medium, Shell, Precision, Energy, Heavy, and Bolt—have distinct ground items and reserve limits. Reloads consume only the equipped item's family. Inventory shows each separate reserve and supports dropping a pack. Chest ammo matches the weapon families in that chest; resupply caches include three families.
- Rare chests now award legendary/epic standard weapons, not exotics. Scoped sniper variants and Thunderstrike zoom out while equipped. Bots cannot directly fire at a human player from outside that player's viewport.
- Every ordinary chest awards consumables alongside compatible ammo and weapon loot. The six exotics are earned by opening POI vaults after meeting the listed conditions; only one claim per match. The inspection panel displays actual item stats and scripted effects.

## Lobby and cosmetics
- Full Play, Locker, 18-tier Battle Pass, 10-offer Shop and Career screens; local profile storage tracks fixed XP/token rewards, outfit collection, recent matches, milestones, and pickup settings.
- The scrollable reward track has 18 individually claimable outfit and fixed-token rewards, with claim-all, earned/locked/claimed indicators, and persistent claims. Previously unlocked outfits are retained. The reward track and cosmetic shop use free gameplay progression only; no paid track, random rewards or gameplay-stat bonuses.
- Select a hotbar item with a tap, then use the separate USE button for a consumable (U on keyboard). Inventory drag works with touch, mouse or stylus and supports move-to-slot as a fallback.

## POI exotic vaults

| Location | Exotic | Requirements |
|---|---|---|
| Sunspill Station | Solar Cannon | 3 local chests; 65s match; 25s in POI; 1 elimination |
| Rainwater Works | Frostbite | 2 local chests; 55s match; 30s in POI; 75 shield |
| Driftstone Quarry | Void Reaper | 2 local chests; 60s match; 35s in POI; 1 local elimination |
| Northstar Relay | Thunderstrike | 3 local chests; 75s match; 25s in POI; 10 precision reserve |
| Sunset Basin | Dragon's Breath | 2 local chests; 70s match; 30s in POI; 2 eliminations; 50 shield |
| Glasshouse Gardens | Exotic Arc Caster | 3 local chests; 60s match; 40s in POI; 90 local damage |

Progress is individual; both contestants must be inside the same POI for local combat credit. Only standard local chests count. Players and bots must complete a 2.5-second uninterrupted unlock, cannot fire during it, and lose progress if damaged, out of range, behind cover, or no longer meeting a requirement. A vault can only be opened once per match. Markers are violet on the map. The developer spawn menu remains available in practice mode without progression.

## Art pipeline
- All 36 original PNG sprites are restored exactly; original character rendering and procedural ground/floor visuals are restored.
- The asset manifest shares mappings with the inventory and preserves image aspect ratios.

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

This checks syntax for every module and runs a gameplay smoke test covering startup, match creation, bot simulation, chest opening, player firing, district deployment, bot chest interactions, spectator lifecycle, map controls, POI walkability and nine-map loot/deployment stress tests.

## Deployment

Pushing to `main` runs validation and deploys the root site to GitHub Pages. The workflow can also be started manually from the Actions tab.
