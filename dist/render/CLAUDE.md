# dist/render

How the picture is made: materials, light, haze, photographed surfaces, shadows. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `effects.js`: dust, rings and flying pieces, frame by frame. `updateEffects()`.
- `citylights.js`: which lamps, headlights and signs shine tonight, and the city beyond the loaded blocks. `lampsUpdate()`, `cityLights()`, `skylineUpdate()`.
- `gfx.js`: procedural materials, `Atmosphere` (sun, sky and environment by hour) and `Post` (ambient occlusion, bloom, tone mapping; quality `auto`/`low`/`high`).
- `nightlights.js`: the city after dark. `light()`, `choose()` and `carLights()` (pure: what shines, and which lights are drawn) and `NightLights` (lights the finished picture from its depth).
- `haze.js`: mist and haze. `mist()` and `glow()` (pure: how much, by hour, sun and weather) and `HAZE` (GLSL for the last step of the picture).
- `scans.js`: photographed surfaces, loaded before the city is built. `SURFACES` (names, and the metres one picture covers), `files()` (pure) and `loadScans()`. The pictures in `dist/assets/surfaces/` are made by `tools/pack_surfaces.py` from Poly Haven's (CC0).
- `probe.js`: `Probe`, pictures of the surroundings that cars, glass and polished stone reflect.
- `swift.js`: speed. `casts()` (pure: which pieces are worth drawing into the shadow map), `sortCasters()`, `limitShadow()`, `prepare()`, which compiles shaders ahead, `upload()`, which hands pictures and meshes to the graphics card ahead, and `Gate`, which leaves something new out of the picture until its shaders are ready.

## Batches, shaders and lamps

- In a batch, pieces that cast no shadow worth seeing stand last, and the shadow pass stops before them. `sortCasters()` renumbers `e.index` for this, so never keep an index from before `buildMeshes()`. Panes are counted per part and are not affected.
- Every shader is compiled while the loading screen is up, with the lamps lit and unlit: `samples()` covers all of `mats`, `E.prepare(object)` whatever is made later (modelled residents, before anybody wears them). A new material outside `mats` that is not in the scene at the start should go through it too, or the game stutters at the first look. `renderer.info.programs` shows whether something was missed.
- `Gate` catches what was missed: `animate()` calls `enter()` before anything is drawn and `leave()` afterwards. It is a net, not a reason to skip `E.prepare()`: what it holds back appears a few frames late.
- Reflecting changes a shader, so `Probe.blank()` gives every material empty surroundings before the first shaders are made. A new material with `userData.probe` goes through `Probe.wear()` (`E.prepare()` and `Gate` do that).
- `lampPool` is a fixed set of point lights that is shown or hidden as a whole. Changing the number of visible lights recompiles every shader.

## Wet streets and light

- `wetness` (core/state.js) rises within seconds of rain and dries slowly; it is `U.wet` in the shaders. `raining` only says whether drops fall.
- `soaked()` in `gfx.js` puts puddles on `road` and `pave` and writes how much a spot mirrors into the picture's alpha, as a negative number. `Post` follows rays from there (`mirror`). Other opaque materials must leave alpha alone.
- `Post.render()` also draws sun shafts (`shafts`) and speed blur (`rush`). All three are off on Low quality.

## Mist and haze

- Both are added in `Post`'s last step from the picture's depth, on every quality: mist is thin and low (it fills river valleys), haze is tall and only shows towards the sun. They come after the lamps' light on things and before the glow of the lamps in the air.
- `hazy()` in `daytime.js` says how much. It must stay off where the picture's depth is not the flat city: underground, in the folded city and above the clouds.
- They take their colour from the scene's fog and the sun, so keep those two in step with the sky. They only change what is drawn: nobody sees less because of them.

## The city after dark

- Lamps, headlights, tail lights, sirens, signals and shop signs are not Three.js lights. `cityLights()` in `citylights.js` lists them each frame, `choose()` keeps the nearest `MAX`, and `NightLights` draws a rectangle for each over the finished picture, at half its size: once for what falls on things (`tL`, which multiplies the picture, so things keep their colours) and once for the glow in the air (`tH`).
- They do not cast shadows and pass through walls, so keep a light's reach (`r`) short, and give it a direction where it hangs on a wall.
- A new light outdoors goes through `addLight()` (set `.p` if it belongs to a part that can break), or `cityLights()` if it moves. Lights with `b` or `deep` are for rooms and the subway, and only use `lampPool`.
- Off on Low quality, where the pool lights the street more strongly, in the folded city, underground and by day.

## Photographed surfaces, reflections and grass

- `core/materials.js` waits for `loadScans()`; the bar on the loading screen shows it. `makeMaterials(renderer, scans)` uses a scan where there is one and paints the surface otherwise, so the game also works without the pictures.
- Colours are packed with the same average as the painted surfaces, because entries tint them. To swap a photograph, change its line in `tools/pack_surfaces.py` and run it; keep the average.
- Scanned materials have the define `SCAN`. Their `roughnessMap` holds cavities in red and roughness around one half in green; the changed shader chunks at the top of `gfx.js` read both from one lookup. Do not add an `aoMap`. `tune()` drops this map on Low.
- A material reflects the surroundings if it has `userData.probe` (how strongly). `userData` is copied as JSON when a material is cloned, so never put textures in it.
- `clouds.webp` holds how much cloud there is (red) and how bright (green); the sky's shader lights it for the hour.
- Lawns are found from the grass boxes and tiles of detailed blocks; blades are never parts and are not saved.
- On Auto, a machine that stays too slow loses first the renewed reflections, then the blades (`spare`).
- `Post` maps colours with AgX and sharpens slightly. A new bright colour looks paler than its hex value; that is on purpose.
