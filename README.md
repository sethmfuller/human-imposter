# Sunbreak City — local development

This is the source of the published infinite-city sandbox, version 2 (source commit ffc2f54). The hosted project ID and repository credentials are deliberately excluded; this export is independent and can be opened in Codex locally.

## Run locally

1. Extract the ZIP and open the **sunbreak-city** folder in Codex.
2. In a terminal in that folder, run:

   ```sh
   npm start
   ```

3. Open http://localhost:8000 in your browser. Node.js is required. Three.js is already bundled, so you don't need to install packages to run this version.

Alternatively, run `python3 -m http.server 8000 --directory dist`.

## Source layout

- `dist/index.html` — game HUD, welcome screen, controls
- `dist/style.css` — interface styles
- `dist/game.js` — world generation, streaming, collision, controls, driving, destruction, repair and weather
- `dist/gfx.js` — procedural materials, `Atmosphere` (sun, sky and environment by hour) and `Post` (ambient occlusion, bloom, tone mapping; quality `auto`/`low`/`high`).
- `dist/models.js`: vehicle, foliage and people geometry. Vehicles face -z, people face +z.
- `dist/purposes.js`: building uses (`USES`), the mix per district (`MIX`), opening hours, furniture (`ITEMS`) and `furnish()`.
- `dist/nav.js`: walkable grid and A* pathfinding. `dist/poses.js`: activity poses and walk/run cycles.
- `dist/life.js`: the `Life` class: people, jobs, routines, dialogue, dogs, traffic and signals.
- `dist/three.module.min.js` and `dist/three.core.min.js` — vendored Three.js v0.179.1
- `dist/THREE-LICENSE.txt` — Three.js license
- `server.mjs` — small local-only development server
- `package.json` and `package-lock.json` — project package metadata

Run `npm run check` to check the JavaScript syntax.

## Current state and next development pass

This version is a living city: deterministic, streamed blocks in six districts; 29 building uses such as homes, cafés, hospitals, schools and fire stations, with furnished floors; people with jobs and daily routines who walk, work, eat, sleep and can be talked to; moving traffic that obeys signals; a running day and night clock with weather; lifts, drivable cars, destruction and repair.

Saves from the earlier version keep their city and explored blocks, but not their removed pieces.

Ideas for later: a dedicated physics engine, interiors for more specialised buildings, and residents who are remembered between visits.

This is a browser game, not an Unreal Engine project. If moving to another engine, use this as a reference for gameplay and procedural generation rather than expecting its Three.js code to transfer directly.
