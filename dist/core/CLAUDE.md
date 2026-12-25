# dist/core

What every other folder is built on. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `basics.js`: what everything else is built with: measures, random numbers, places of blocks, the player, and E, which modules ask for things of the game.
- `dev.js`: for tests: window.dev, only with #dev in the address.
- `keep.js`: what stays on the computer besides the save. `stamp()` (pure), `kept()` (bytes that take long to work out, until the files they come from change), `settle()` (starts `sw.js`) and the button that installs the app.
- `materials.js`: materials, shapes and what draws the picture. The photographs of surfaces are loaded here, before anything is built.
- `save.js`: what is kept between visits: saving, loading, repairing everything, and new worlds.
- `stage.js`: the canvas, the scene, the camera and the lights.
- `state.js`: `state`, what the running game shares: values that change, and its systems.

## Rules

- `state` holds what more than one module changes (`state.hour`, `state.vehicle`), and the systems `game.js` makes (`state.life`). It is sealed: add a new name to `state.js` first. What only one module changes stays there, as an exported `let`.
- Two ways lead to the running game. The modules that came out of `game.js` (this folder, `world/parts.js`, `buildings/facade.js`, `ui/controls.js`…) import `state` and each other. All others get `E` from `game.js` and import neither, so that Node can load them for tests. `E` is an empty object in `basics.js` until `game.js` fills it.
- Those modules import one another in circles, which is fine for functions. While a module loads (outside of functions) it may only use `basics.js`, `stage.js`, `materials.js` and modules outside the circle. Whatever needs `E`, or a save that has been loaded, is made in `game.js`.
- `materials.js` waits for the photographed surfaces, so everything that imports it does too.
