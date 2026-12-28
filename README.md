# Last Circle

A self-contained, top-down battle-royale game. Thirty combatants enter a compact arena, collect weapons and supplies, and try to survive the shrinking storm.

## Play

Open **index.html** in a modern browser. No build step or package installation is required.

To publish with GitHub Pages:
1. Open the repository's **Settings → Pages**.
2. Choose **Deploy from a branch**.
3. Select **main** and **/(root)**, then save.
4. Open the Pages URL GitHub provides.

## Controls

### Keyboard and mouse
- **WASD** — move
- **Mouse** or **Space** — fire
- **T** — toggle auto aim
- **H** — use a medkit
- **R** — reload
- **Q** — cycle weapon

### Touch
- Drag the **left side** to move.
- Hold the **right side** to fire.
- Drag the fire control to aim manually.
- Tap the **AUTO AIM** chip at the top center to toggle target assistance.

## Gameplay

- 30 combatants, including the player and 29 bots.
- Weapon pickups, medkits, and armor.
- Five weapon classes: pistol, SMG, shotgun, rifle, and sniper.
- A shrinking storm that damages players outside its safe area.
- Last-survivor victory and placement results.

## Project notes

The game is implemented in a single HTML file with Canvas rendering and vanilla JavaScript. It uses no runtime dependencies; the optional Google Font falls back to system fonts when offline.
