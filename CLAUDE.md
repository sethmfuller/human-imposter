# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project shape

Human Imposter (formerly Sunbreak City) is a static ES-module browser game: an infinite, procedurally generated city sandbox built on Three.js (WebGL). The runtime source is the checked-in `dist/` directory. It is **not** build output: edit those files directly.

Every folder has a `CLAUDE.md` of its own with its modules and their rules. A new module goes into the folder of its concern and gets a line there; its name must be unique in all of `dist/`. Texts and comments name modules without their folder.

| Folder | What is in it |
| --- | --- |
| `dist/core/` | What every other folder is built on: shared state, measures and random numbers, scene, materials, saving, test hooks. |
| `dist/world/` | The land and the streets: where they run, how high, what is solid, what lies or grows there, weather and seasons. |
| `dist/buildings/` | Buildings from outside and inside: uses, furniture, rooms, signs, and the places made by hand. |
| `dist/people/` | Residents: who they are, how they move, look, talk and react, and the crews that come when something has happened. |
| `dist/vehicles/` | Everything with wheels, who drives it, what damages it, and the physics engine. |
| `dist/player/` | What the player carries, wears, owns, earns and can do. |
| `dist/story/` | Undercover rules and missions, and the large events of the city. |
| `dist/sports/` | Races, basketball, fishing, arcade machines and football. |
| `dist/invasion/` | Soldiers, the war, governing, the ship and the mothership. The plan is in `docs/INVASION.md`. |
| `dist/render/` | How the picture is made: materials, light, haze, photographed surfaces, shadows. |
| `dist/audio/` | Everything that is heard. |
| `dist/ui/` | Everything that is read or clicked: display, menus, phone, wiki, newspaper, photo mode. |

Outside those folders:

- `dist/game.js`: starts the game, makes its systems, fills `E`, and runs the loop (`animate()`).
- `dist/sw.js`: a service worker that keeps all files on the player's computer. `server.mjs` lists the version of every file in `/files.json`; the list is asked for at every start, so an edited file is used at the next reload, and without a server the game starts from what is kept. A server without that list switches it off. The page with `#dev` does not start it. `dist/app.webmanifest` and `dist/assets/icons/` make the game an app that can be installed.
- `dist/vendor/rapier/`: the Rapier physics engine, unmodified `@dimforge/rapier3d-compat` v0.21.0 (`rapier.mjs` renamed to `rapier.js`, source map comment removed). Only `physics.js` imports it, once the game runs.
- `tools/shoot_guide.mjs`: takes the pictures of the wiki inside the game, into `dist/assets/guide/`.
- `tools/repair_bob.py`: run before packing Bob. The generated mesh had no rear thighs; this rebuilds the rear legs from the front ones. Then pack with `--colours`.
- `tools/pack_resident.py`: turns a generated GLB into the three files the game loads (`name.glb`, `name-mid.glb`, `name-far.glb`). With `--crowd` it makes the two lighter ones for `throng.js` (`name-crowd.glb`, `name-stand.glb`) out of `name-far.glb`.
- `tools/pack_turret.py`: cuts the generated turret into foot and top, and makes `turret.glb` and `turret-far.glb`.
- `tools/pack_titan.py`: cuts the generated suit into the plates that `bulwark.js` moves, and makes `titan.glb` and `titan-far.glb`.
- `dist/index.html`: HUD, welcome screen and menu DOM. `dist/style.css`: styles, including the responsive and touch layouts.
- `dist/vendor/three/three.module.min.js` and `dist/vendor/three/three.core.min.js`: Three.js v0.179.1, vendored. All modules import that file directly. Don't switch to the npm `three` package (listed in package.json) unless asked.
- `dist/vendor/three/addons/`: unmodified Three.js v0.179.1 add-ons (`GLTFLoader`). They import `three` by name, which the import map in `index.html` points at the bundled copy.
- `server.mjs`: a local-only static server for `dist/`. It binds to 127.0.0.1 and guards against path traversal; keep that behavior.

## Commands

- `npm start`: serves at <http://localhost:8000> (`PORT=8080 npm start` for another port). No `npm install` is needed.
- Alternative: `python3 -m http.server 8000 --directory dist`
- `npm run check`: runs `node --check` on every module in `dist/` that we wrote and on `server.mjs`. This checks syntax only.

`npm test` runs the rule tests in `tests/` with Node's test runner; run one with `node --test --test-name-pattern="chase" tests/rules.test.mjs`. `npm run smoke` plays the first minutes in a real browser (`tests/browser/smoke.mjs`); it needs Playwright with Chromium, and also runs on GitHub. On a Mac, `GL=metal npm run smoke` draws with the graphics card. Add a step there for a feature that touches the engine. Its first step starts the game without `#dev`, as players do: whatever is `calm` with `#dev` is only seen by that one, so load the page without it too before you call a feature done. There is no linter or build step. `npm run format` lays out the code with Prettier (`.prettierrc.json`); run it before a commit. To verify a gameplay change, run the server and load the page in a browser. `window.imposter` exposes read-only debug getters (seed, player position, loaded blocks, explored blocks, removed pieces, pending chunks, people, traffic, time). Loading the page with `#dev` also exposes `window.dev`, with teleport (`go`), clock (`time`), weather (`rain`) and engine internals for testing.

## Architecture

### Rules that cross folders

- **Read the `CLAUDE.md` of a folder before changing anything in it**, also when you come from another folder. They load by themselves only once a file there is read.
- **Taking the player elsewhere** (teleport, embassy, caught, asleep, a menu that moves them): first let go of whatever holds them. That is `rides.drop()`, `bikes.drop()`, `flight.drop()`, `giant.drop()`, `titan.drop()`, `fold.drop()`, `climb.drop()`, `vigor.drop()`, `sports.drop()`, `hide.leave()`, `phone.open(false)`, and on the way to the embassy `caper.abandon()`, `capture.abandon()` and then `squad.retreat()`. `wakeUp()` and `home()` in `respawn.js` show the order.
- **Looking for the player**: ask `rides.hidden()` besides a clear line, and multiply how far somebody sees by `G.sight()`.
- **Nobody can harm a child** (`p.kid`), whatever the means.
- **Nothing flickers**: lightning, flames, neon, screens. It can cause seizures. Respect reduced motion.
- **Only `detonate()` and `setAlive()` damage the city**; bullets break glass and nothing else.
- **The picture is bent and lifted, the game is flat** (`world/lie.js`, `world/slope.js`): a mark on the screen goes through `seen()`, a line of sight through `lie.ray()`.
- **Alpha of the picture says how much a place mirrors**: materials outside `gfx.js` and `water.js` leave it alone.
- **`#dev` is calm**: things that start by themselves check `calm`, so that tests are repeatable.

### The game wiki: keep it up to date

- **Every feature the player can notice belongs in the wiki, in the same commit.** Write or change its article in `dist/ui/wiki.js`. When a rule changes, search the articles for what they say about it.
- `covers` names what an article explains (`use:bank`, `vehicle:taxi`, `offence:throw`…). `tests/wiki.test.mjs` fails when a building use, vehicle, mission, outfit, article of a shop, squad, place of the invasion, kind of weather, thing to throw or offence has no article. For a new table of that sort, add its line to the test.
- Take numbers from the game's tables (`price()`, `hours()`, `kmh()`), never type them. Give a surprise `spoiler: true`: it is only told on request.
- An article needs a `pic`: a scene of that name in `tools/shoot_guide.mjs` (`node tools/shoot_guide.mjs name`), or the picture of another article in `BORROW`.
- While the wiki is open, `animate()` stops at once. Its keys never reach the game. `#wiki/<id>` in the address opens an article.

### Language

- The game has no profanity, no foul language, nothing sexual, and never uses God's name in vain. This holds for every text: dialogue, wiki, names, signs, comments. `tests/town.test.mjs` reads all modules for it; extend the list there rather than working around it.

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

### Player, interaction and persistence

- `animate()` drives movement, streaming, camera, effects, rain and rendering. The rules run inside `carefully()`: an error there is printed once and the picture goes on, but whatever came after it in that frame is skipped, so it still has to be fixed.
- `blocked()`, `floorAt()` and `ceiling()` query chunk colliders and floors. `useTool()` hands slots 1 to 3 to `Weapons` and handles Repair (slot 4) itself; `target()` finds the removed piece to repair.
- `interact()` handles talking (`life.talkTarget()`), restocking charges (`weapons.interact()`), lifts (`findLift()`) and parked cars (`findCar()`).
- `save()` debounces world state to `localStorage` under the key `human-imposter-world-v1`: seed, removed part IDs, visited chunks, discovered districts, charges left and vaults. `load()` also reads `sunbreak-world-v3` saves, and v2 saves without their removed parts, whose IDs no longer match. If you change that schema, update `load()`, `resetWorld()` and `newWorld()` to match.

## How much to test

- Test in proportion to the change, and use common sense. Once is enough: don't repeat a check that passed.
- After a merge without conflicts, push. Don't run the tests again.
- Text and documentation need no tests. `npm run check` and `npm test` are enough for most code; keep `npm run smoke`, pictures and timings for changes to the engine or the look.

## Conventions

- Put changes in the module that owns the concern. Modules receive engine helpers through the `E` object, which `game.js` fills; nobody imports `game.js`. `dist/core/CLAUDE.md` says who may import `state`.
- New UI goes in `index.html` (markup, with element IDs), `style.css` (styles) and `ui/controls.js` (wiring, with elements looked up through the `$()` ID helper).
- All `dist/` modules are browser-only (DOM, pointer lock, touch, `localStorage`). Don't use Node APIs in them.

## Known limits

Only people and traffic near the player have a body; they are recreated when an area loads again. Residents of the census are the same people wherever they are met, but away from the player they are only a place in their day. Traffic follows lanes and signals; only rubble and cars that have just been hit are moved by the physics engine.

The roadmap and library decisions are in `docs/GAME_PLAN.md`.
