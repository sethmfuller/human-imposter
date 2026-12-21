# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project shape

Human Imposter (formerly Sunbreak City) is a static ES-module browser game: an infinite, procedurally generated city sandbox built on Three.js (WebGL). The runtime source is the checked-in `dist/` directory. It is **not** build output: edit those files directly.

- `dist/game.js`: the core (world generation, chunk streaming, collision, controls, player driving, lifts, destruction/repair, clock and weather, UI wiring, animation loop). Lines are dense and long, so find code with `grep -n "function name(" dist/game.js` instead of paging through it.
- `dist/gfx.js`: procedural materials, `Atmosphere` (sun, sky and environment by hour) and `Post` (ambient occlusion, bloom, tone mapping; quality `auto`/`low`/`high`).
- `dist/models.js`: vehicle, foliage and people geometry. Vehicles face -z, people face +z.
- `dist/purposes.js`: building uses (`USES`), the mix per district (`MIX`), opening hours, furniture (`ITEMS`) and `furnish()`.
- `dist/nav.js`: walkable grid and A* pathfinding. `dist/poses.js`: activity poses and walk/run cycles.
- `dist/life.js`: the `Life` class: people, jobs, routines, dialogue, dogs, traffic and signals.
- `dist/culture.js`: story data only: names, skin tones, dialogue, `CUSTOMS`, `MISSIONS` and `missionAt()`.
- `dist/infiltration.js`: `Cover` (pure suspicion rules) and `Infiltration` (perception, missions, wardens, notebook, HUD).
- `dist/index.html`: HUD, welcome screen and menu DOM. `dist/style.css`: styles, including the responsive and touch layouts.
- `dist/three.module.min.js` and `dist/three.core.min.js`: Three.js v0.179.1, vendored. `game.js` imports `./three.module.min.js` directly. Don't switch to the npm `three` package (listed in package.json) unless asked.
- `server.mjs`: a local-only static server for `dist/`. It binds to 127.0.0.1 and guards against path traversal; keep that behavior.

## Commands

- `npm start`: serves at http://localhost:8000 (`PORT=8080 npm start` for another port). No `npm install` is needed.
- Alternative: `python3 -m http.server 8000 --directory dist`
- `npm run check`: runs `node --check` on every module in `dist/` that we wrote and on `server.mjs`. This checks syntax only.

`npm test` runs the rule tests in `tests/` with Node's test runner; run one with `node --test --test-name-pattern="chase" tests/rules.test.mjs`. There is no linter or build step. To verify a gameplay change, run the server and load the page in a browser. `window.imposter` exposes read-only debug getters (seed, player position, loaded blocks, explored blocks, removed pieces, pending chunks, people, traffic, time). Loading the page with `#dev` also exposes `window.dev`, with teleport (`go`), clock (`time`), weather (`rain`) and engine internals for testing.

## Architecture

### Deterministic generation
- `worldSeed` is the root of all generation. `hash(x, z, seed)` and `rand(seed)` produce deterministic per-chunk random streams.
- `district(ix, iz)` picks one of six themes. `layout(ix, iz)` builds the chunk's park/building layout, names, purposes and landmark metadata. `createChunk(ix, iz, detail)` turns the layout into Three.js geometry, using `building()` (detailed) or `simpleBuilding()` (reduced detail).
- **The same seed and coordinates must always give the same layout.** If you change the order of generation or how many random values are drawn, every chunk generated after that point changes too. Removed-part IDs saved for existing worlds then point at the wrong pieces.

### Chunk streaming and the shape → part → batch model
- Chunks are `CELL` (54) units square. `coord()` converts a world position to a chunk coordinate and `chunkKey()` builds the `"x,z"` key.
- `desiredChunks(cx, cz)` selects a 7×7 area, with detailed chunks near the player and reduced-detail ones farther out. `stream()` queues work in `pendingChunks`, and `disposeChunk()` unloads.
- `shape()`, `box()` and `floor()` collect geometry entries keyed by geometry and material. `batchFinalize()` turns each batch into a `THREE.InstancedMesh`.
- A chunk's `parts` array is its interactive, damageable model. `part()` creates a logical piece with bounds, collider/floor references, batch entries and building metadata, and `object()`/`slab()` wrap it. Anything that should collide, take damage or be repaired must go through these helpers, not be added as a standalone mesh.
- `setAlive()` is the only place damage and repair are applied. It updates the persistent removed IDs and calls `visibility()` to zero or restore instance matrices. Never just toggle a mesh's `visible` flag for a damageable part.

### Purposes, interiors and life
- `assignUse()` gives each building a use from its own hash stream, so it does not disturb `layout()`'s random sequence. To add a building type, add it to `USES` and `MIX` in `purposes.js`.
- Floors are furnished only near the player (`roomsUpdate()` → `furnishFloor()`). Their part IDs are namespaced `key:r{building}.{floor}.{n}`; saved damage depends on them, so changing furnishing order shifts saved damage.
- Furniture items declare activity spots. `Life` sends people to spots along `nav.js` paths, and each spot's activity names a pose in `poses.js`. A new activity needs a pose.
- `setAlive()` calls `life.dirty(ch)` so paths are rebuilt after damage or repair.
- One game minute passes per real second. The clock (`hour`) drives lighting, opening hours and routines.
- People and vehicles are instanced and are not `part`s: they cannot be damaged. They only cast shadows on High quality.
- Doors: `hangDoor()` and `hangShutter()` add moving entries to the `Doorway` and shutter bay parts, in their own `door|…` batches; `poseDoor()` moves them. The player opens them with E (`doorInReach()`); only uses in `AUTOMATIC` open by themselves. Residents open a door when their path leads through it (`headsThrough()`), and never use shutters. Shut doors stop the player in `blocked()` but are left out of `ch.colliders`, so paths go through them. Shut wooden doors and shutters also block `clearLine()`.
- `lampPool` is a fixed set of point lights that is shown or hidden as a whole. Changing the number of visible lights recompiles every shader.

### Undercover mode
- The premise: the world looks human, every resident is an alien, and the player is the only human. Keep new residents, pets and dialogue consistent with that.
- `Infiltration` reaches the engine only through the `G` object built in `game.js`. `Cover` has no DOM or Three.js, so test rule changes in `tests/`.
- Offences are listed in `OFFENCES`: `rate` applies while somebody watches, `hit` is one-off. Residents must face the player with a clear line of sight (`clearLine()`).
- To add a mission, add it to `MISSIONS` in `culture.js`. New kinds also need a goal in `goal()` and a call to `advance()`.
- Wardens are people with `role:'Warden'` and state `hunt`; `Life.hunt()` moves them.
- Story progress is saved under `human-imposter-story-v1`, separately from the world.
- Free roam (`mode: 'free'`) turns all of this off and allows flight.

### Player, interaction and persistence
- `animate()` drives movement, streaming, camera, effects, rain and rendering.
- `blocked()`, `floorAt()` and `ceiling()` query chunk colliders and floors. `target()` raycasts against part bounds, and `useTool()` applies the Impact, Pulse and Repair tools.
- `interact()` handles talking (`life.talkTarget()`), lifts (`findLift()`) and parked cars (`findCar()`).
- `save()` debounces world state to `localStorage` under the key `human-imposter-world-v1`: seed, removed part IDs, visited chunks and discovered districts. `load()` also reads `sunbreak-world-v3` saves, and v2 saves without their removed parts, whose IDs no longer match. If you change that schema, update `load()`, `resetWorld()` and `newWorld()` to match.

## Conventions
- Put changes in the module that owns the concern. Modules receive engine helpers through the `E` object from `game.js`; they do not import `game.js`.
- New UI goes in `index.html` (markup, with element IDs), `style.css` (styles) and `game.js` (wiring, with elements looked up through the `$()` ID helper).
- All `dist/` modules are browser-only (DOM, pointer lock, touch, `localStorage`). Don't use Node APIs in them.

## Known limits
People and traffic near the player are simulated; they are not saved and are recreated when an area loads again. Traffic follows lanes and signals but there is no physics engine.

The roadmap and library decisions are in `docs/GAME_PLAN.md`.
