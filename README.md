# Chain Reaction

A browser-based chain-reaction puzzle with 30 phases, built with plain HTML, CSS, and JavaScript. No build step or dependencies are required.

## Play

Open `index.html` in a modern browser, then click or tap the field once to place a spark. Blasts spread from node to node; catch at least the displayed target to clear the phase. Use **Retry** to reset, **Next** to browse, or the phase selector and progress dots to jump directly to a phase.

Cleared phases are saved in browser storage. The sound button toggles optional synthesized effects.

## Phases

| Phase | Challenge | Catch |
| ---: | --- | ---: |
| 1 | First Spark | 4 / 8 |
| 2 | The Bridge | 7 / 10 |
| 3 | Slow Drift | 6 / 12 |
| 4 | Orbit Ring | 7 / 10 |
| 5 | Tiny Window | 8 / 14 |
| 6 | The Figure-Eight | 10 / 14 |
| 7 | Micro-Burst | 11 / 16 |
| 8 | Pendulum Swing | 10 / 15 |
| 9 | Expanding Wave | 12 / 16 |
| 10 | High-Speed Rush | 14 / 20 |
| 11 | Introduction to Splitters | 10 / 14 |
| 12 | Blocker Walls | 12 / 16 |
| 13 | Gravity Wells | 13 / 18 |
| 14 | Repulsor Shock | 12 / 17 |
| 15 | Armored Nodes | 11 / 15 |
| 16 | The Gauntlet | 14 / 18 |
| 17 | Dampener Field | 13 / 18 |
| 18 | Portal Pairs | 15 / 20 |
| 19 | Chain Multiplier | 15 / 20 |
| 20 | Rotating Cross | 16 / 22 |
| 21 | Ricochet Chamber | 16 / 22 |
| 22 | Phase-Shift Nodes | 15 / 20 |
| 23 | Domino Relay | 18 / 22 |
| 24 | Twin Orbits & Dampeners | 17 / 22 |
| 25 | Gravity Slingshot | 18 / 24 |
| 26 | Shrinking Arena | 20 / 25 |
| 27 | Hazard Mines | 18 / 24 |
| 28 | Portal Pinball | 21 / 26 |
| 29 | Synchronized Pulse | 22 / 28 |
| 30 | Grand Convergence | 26 / 30 |

The later phases add splitters, blockers, attractors, repulsors, armored nodes, dampeners, portals, mega-nodes, Void Nodes, phase shifting, and synchronized pulses.

## Project files

- `index.html` — game layout and ordered phase loading.
- `style.css` — responsive dark interface.
- `script.js` — canvas rendering, node behavior, chain simulation, and progress.
- `phases/phase-NN.js` — one configuration file for each phase.
