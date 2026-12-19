# Baylight Rally

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/xiaobaiguyu/baylight-rally/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/xiaobaiguyu/baylight-rally/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Thread the rings over the bay. Bring the Kestrel home to Strip 36.**

A complete flight game that runs offline in a desktop browser from static
files — no build step, no libraries, no network requests, every sound
synthesised with WebAudio. You fly the Kestrel K-2 over a hand-built
coastline: bay and sailboats on your left, ridge and wind turbines on your
right, a gorge, a harbour, a lighthouse and one lit coastal strip.

## Three sorties

1. **Baylight Rally** — eight rings over bay, canyon and ridge, then land.
2. **Canyon Sprint** — six low rings through the gorge, half the fuel,
   twice the crosswind.
3. **Dusk Approach** — three rings in the last light, then a greaser onto
   the lit strip while the town watches.

Centre hits build your combo; a miss costs the combo, never the sortie.
Throttle, pitch and bank argue with each other — climb and you bleed speed,
dive and she runs away from you, stall and the nose drops with the horn
sounding. Fuel burns faster at full throttle, overspeed damages the
airframe, and the landing is judged honestly: greaser, firm arrival, belly
landing, splashdown. Every sortie ends with a ledger — rings, centres,
combo, time against par, fuel left, damage — and a grade from
S · Baylight Ace to D · The Bay Keeps The Receipt.

## How to fly

- **Arrows / A D** bank and pitch (pull up, push down), or **drag the mouse**
  like a stick.
- **W / S** throttle, **SPACE** air brake.
- **F** flaps (slower, steadier, lower stall), **G** landing gear.
- **C** chase / cockpit camera — the cockpit six-pack is live: airspeed,
  artificial horizon, altimeter, heading, fuel.
- **1 · 2 · 3** choose mission, **ENTER** fly, **P** pause, **R** restart,
  **B** briefing, **M** sound.

Altitude, airspeed and heading are always on the HUD, with a compass tape,
an objective card (distance, steer heading, ring altitude, direction arrow),
throttle/fuel/damage bars and a bay chart showing the whole course.

## Run it

```sh
node serve.ts          # http://localhost:8080
```

Screenshot scenes: `?shot=cover|cockpit|dusk|brief`.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/config.js` — missions, aircraft tuning, sky scripts
- `game/src/terrain.js` — coastline height field, gorge, landmarks
- `game/src/flight-model.js` — energy, stall, wind, fuel, touchdown judging
- `game/src/course.js` — rings, combo scoring, runway, sortie ledger
- `game/src/render-world.js` — perspective camera, terrain, rings, strip
- `game/src/render-plane.js` — the Kestrel, chase view and cockpit
- `game/src/render-hud.js` — HUD, compass, chart, briefing, debrief
- `game/src/audio.js` — synthesised engine, wind and ring chimes
- `game/src/input.js` — keyboard and mouse as pilot intent
- `game/src/main.js` — sortie director and screenshot scenes
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
