# Last Circle — original game, modular project

This project is the original Last Circle game, retaining its original canvas presentation, gameplay rules, bot opponents, chest and weapon loot, keyboard/mouse controls, touch controls, and HUD. It replaces the separate stylized rebuild in the target repository.

## Island and match flow

- The expanded 18,000 × 18,000 ocean-backed island has 36 named POIs across six regions, 48 winding road connections, 48 varied wilderness landmarks, two shallow streams, and six organically blended terrain regions. Landmarks have individually positioned centers, connected by a spanning road backbone and local dirt-road loops rather than a grid. The streams are shallow, traversable scenery; ocean collision is unchanged. The irregular coastline retains approximately 191 million playable square units (close to the previous 196 million), with beaches, coves, peninsulas and an impassable sea. The original nine landmarks and exotic vaults remain, joined by harbors, camps, farms, research stations, industrial sites and ruins.
- Choose any of the 36 landing locations or random deployment. Tap the minimap or press M for a labeled island overview with storm circles; Escape closes it. Each match includes region-specific and wilderness chests, one rotating rare chest, 300 floor weapons, 245 typed ammo packs, 64 floor consumables, and six rotating single-use exotic encounters.
- The main modes feature 60 contestants and longer early storm phases, while Juggernaut uses a smaller local starting circle.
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
- Every ordinary chest awards consumables alongside compatible ammo and weapon loot. The nine exotics are earned through distinct POI encounters; each active reward can be claimed once per match. The inspection panel displays actual item stats and scripted effects.

## Lobby and cosmetics
- Expedition lobby with a character stage, battle-pass summary, dedicated deployment panel, seven visual mode cards, and a schematic island preview using the real coastline and all 36 landmark coordinates. Select a mode, choose a landing location, then deploy.
- Dedicated Play, Modes, Locker, 100-tier Battle Pass, 100-offer Shop, Career and Settings screens; local profile storage tracks fixed XP/token rewards, outfit collection, recent matches, milestones, and pickup settings. Settings contains practice mode, auto-pickup, sound and control references. The tab bar supports arrow keys and Home/End.
- The scrollable reward track has 100 individually claimable cosmetic and fixed-token rewards, with claim-all, earned/locked/claimed indicators, and persistent claims. Previously unlocked outfits and claimed tiers are retained. Equip outfits, back charms, trails, weapon finishes, elimination effects and banners independently. The reward track and cosmetic shop use free gameplay progression only; no paid track, random rewards or gameplay-stat bonuses.
- Select a hotbar item with a tap, then use the separate USE button for a consumable (U on keyboard). Inventory drag works with touch, mouse or stylus and supports move-to-slot as a fallback.

## POI exotic encounters

Each regular match selects three standard, two dynamic and one hidden encounter. Practice offers all nine on the full island; the smaller Juggernaut starting circle can limit available encounters. Dynamic encounters activate after a delay; hidden encounters appear on the map when approached or discovered.

| Location | Exotic | Encounter |
|---|---|---|
| Sunspill Station | Solar Cannon | Restore three generators and charge the reactor |
| Rainwater Works | Frostbite | Collect and deliver three coolant supplies |
| Driftstone Quarry | Void Reaper | Activate three anchors and stabilize the anomaly |
| Northstar Relay | Thunderstrike | Synchronize three antennas under a short deadline |
| Sunset Basin | Dragon's Breath | Activate three guardian seals and hold the charge |
| Glasshouse Gardens | Exotic Arc Caster | Route power in the correct B-A-C order |
| Copper Grove | Prism Weaver | Align violet, amber and jade prisms in order |
| Slate Yards | Gravity Lance | Collect and install two counterweights, activate lever |
| Willow Crossing | Aether Bloom | Collect three seeds and nurture them at the core |

Progress is personal; the reward is shared and single-use. Interact with highlighted objective stations and return to the core after completing all stages. All objective interactions take time and are interrupted by damage, leaving range or loss of line of sight. Wrong circuit/prism sequences reset progress. Deadlines are mode-adjusted and storm exposure cancels an entire encounter. Bots follow the same rules. The final claim requires a 4.5-second uninterrupted channel, and the reward appears as a manual pickup. Guardian seals and counterweights are interaction-based, not autonomous bosses or simulated physics objects.

## Modes

- Solo: 60 contestants.
- Duo: 30 two-member teams. Trio: 20 three-member teams. Squads: 15 four-member teams. Teammates are AI, with shared victory, allied markers, no friendly fire and automatic teammate spectating after elimination.
- Steady Storm: continuous shrinking after a 10-second grace period. Blitz: faster initial and subsequent circles.
- Juggernaut: the player starts with 600 health, 100 shield, two standard upgraded weapons and elimination recovery (+60 health, +25 shield), versus eight allied AI challengers.
- All modes are local; no online matchmaking or revive system. Progression uses the top third of each mode's field rather than rewarding every team placement.

## Art pipeline
- All 36 original PNG sprites are retained, with three new original exotic sprites; original character rendering and procedural ground/floor visuals are restored.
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
