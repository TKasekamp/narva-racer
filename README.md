# Narva 1939: Old Town time trials

A browser rally game on the streets of Narva's Old Town, most of which was destroyed in 1944.

**Play:** open `index.html` in a browser. There is nothing to install or build.

| Key | Action |
|---|---|
| W A S D / arrows | Drive (brake also reverses) |
| Space | Handbrake |
| R | Reset to the road, +5 s |
| Backspace | Restart the stage |
| C | Camera |
| N / M | Co-driver voice / all sound |
| Esc | Pause |

Best times, splits and the ghost of your best run are stored in your browser (localStorage).

## What is real and what is guessed

| Part | Basis |
|---|---|
| Street lines, river, bridge, fortress outlines | Traced by eye from the 1929 plan, scaled from its own scale bar (1.83 m per pixel) |
| Street names | Only names I could read on the plan; other streets are left unnamed |
| Town Hall, cathedral tower, St John's, Hermann Castle, Ivangorod | Right places, simplified shapes based on period photos |
| Ordinary houses | **Invented**, in a matching style. Individual houses are not accurate |
| Heights | **Estimated**. The plan has no spot heights |
| Street widths, road surfaces | Widths approximate and adjusted for driving; surfaces guessed |
| The rally | Fictional |

## Code

- `js/data.js`: traced streets, river, heights and stages, in pixel coordinates of the scan
- `js/world.js`: terrain, houses, landmarks, stage corridor and pace notes
- `js/car.js`: driving physics and car model
- `js/game.js`: stages, timing, ghost, cameras, HUD
- `js/audio.js`: synthesised sound

`index.html?auto` lets the test driver drive. `NR.sim(0)` in the console runs a stage instantly.

## Sources

- F. Kabanov, *Narva linna plaan*, 1929, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Narva_linna_plaan,_1929.jpg), listed as CC BY-SA 3.0 (`reference/narva-1929.jpg`)
- Looked at for style, not copied or included: Fjodor Šantsõn's model at [Narva Museum](https://narvamuuseum.ee/est/muuseum/vana-narva-makett/), [ERR's exhibition gallery](https://news.err.ee/1608985904), and period photos on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Old_Town_(Narva))
- [three.js](https://threejs.org) r160, MIT licence (`vendor/`)
