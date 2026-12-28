# Last Circle — original build

The repository source is the modular project archive `Last_Circle_Modular.zip`. GitHub Actions extracts it into a clean deployment directory, validates the JavaScript ES modules, and publishes the unpacked original game to GitHub Pages.

This replaces the separate stylized rebuild that previously occupied this repository. The deployed game retains the original visual presentation and gameplay.

To work with the individual source files, download and extract `Last_Circle_Modular.zip`. The project contains `index.html`, `css/style.css`, `js/config.js`, `js/math.js`, `js/game.js`, and focused modules under `js/systems/`.

Run locally from the extracted folder with:

```bash
python -m http.server 8000
```

Then open http://localhost:8000. ES modules require an HTTP server; opening the page directly as `file://` will not work.
