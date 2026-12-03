# Ember Coast Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/claracare101-prog/ember-coast-grand-prix/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/claracare101-prog/ember-coast-grand-prix/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A top-down 2D circuit racer around a sunset coast: a hairpin that doubles back on itself, S-curves across the top, a chicane home to a chequered finish line. Three laps, five cars with different handling, drift with skid marks, boost pads, oil slicks, a minimap and a full race HUD.

## How to play

- **Arrows / WASD** drive — Up is throttle, Down is brake, Left/Right steer.
- **Space** drifts: hold the wheel hard at speed and the rear steps out, leaving skid marks.
- **P** pauses, **R** restarts, **Enter** or click starts the race.
- Brake early for the hairpin: the cars that win are the ones that slow down in time, not the ones with the highest top speed. Ride the orange boost pads, dodge the oil slicks.
- You start last on the grid (P5). Vela, Kestrel, Mako and Sable each drive differently — Kestrel is fastest on the straights, Sable claws it back in the corners.

## Play it

Serve `game/` locally and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no external files — the game is plain static files (`game/index.html` and its ES modules).

## Structure

- `game/src/config.js` — tuning numbers, palette, the circuit's control points, the five cars
- `game/src/track.js` — the circuit: centreline, geometry, painting the road, kerbs, finish line
- `game/src/physics.js` — the driving model: steering, drift, skid marks, sand, boost, oil, bumps
- `game/src/car.js` — the player's car: grid placement, keyboard into driving
- `game/src/ai.js` — the four rivals: racing line, corner braking, rubber band
- `game/src/race.js` — the race itself: the grid, the clock, one step of the whole field
- `game/src/render.js` — the canvas: beach, sea, track, cars, speed streaks
- `game/src/hud.js` — lap, position, time, speed, standings, minimap, menus, results
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the four screenshot scenes, each a real race played forward
- `game/src/main.js` — boot and the one loop: menu, countdown, race, paused, results

Entry for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).
