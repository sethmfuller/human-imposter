# dist/story

Undercover rules and missions, and the large events of the city. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `detective.js`: inspectors. `GRAVE`, `TRAITS`, `traits()`, `recall()`, `likeness()`, `words()` and `Case` (pure: which deeds are looked into, what witnesses remember, how much somebody looks like the sketch, how a case goes cold) and `Detective` (sends the inspector, asks, draws, hangs the sketch on lamp posts, waits where the player likes to be).
- `events.js`: what is on in the city: a street market, a parade, a run, football. `EVENTS`, `STALLS`, `FLOATS`, `SIGNS`, `programme()`, `week()`, `venue()`, `along()`, `shopper()`, `line()`, `field()`, `ran()`, `places()` and `medal()` (pure: which day has which, where it finds room, who walks or runs where) and `Fest` (closed streets, stalls, floats, the band, taking part, the page on the phone).
- `lessons.js`: the first minutes. `LESSONS`, `pick()` and `ease()` (pure) and `Lessons` (which one is shown).
- `fold.js`: the city folded into a tube at night. `bent()`, `refold()`, `polar()`, `place()` (pure), `bendShaders()` (every material follows) and `Fold` (the evening, crossing over, the golden birds).
- `giant.js`: Upper Management, a Bob of 110 metres. `foothold()`, `Strider`, `allowed()`, `visiting()` (pure), `Colossus` (his body) and `Giant` (visits, climbing, riding, stamping).
- `fire.js`: buildings that burn. `risky()`, `burn()`, `Blaze` and `lob()` (pure: where fires start, how they grow, where water lands) and `Fire` (flames, smoke and soot, the brigade, onlookers, somebody trapped, the player's hose).
- `infiltration.js`: `Cover` (pure suspicion rules) and `Infiltration` (perception, missions, wardens, notebook, HUD).

## Undercover mode

- The premise: the world looks human, every resident is an alien, and the player is the only human. Keep new residents, pets and dialogue consistent with that.
- `Infiltration` reaches the engine only through the `G` object built in `street.js`. `Cover` has no DOM or Three.js, so test rule changes in `tests/`.
- Offences are listed in `OFFENCES`: `rate` applies while somebody watches, `hit` is one-off. Residents must face the player with a clear line of sight (`clearLine()`).
- To add a mission, add it to `MISSIONS` in `culture.js`, at any place. The story save remembers its `id` (`bookmark()`, `resume()`), so never change or reuse one. An `errand` has `steps` at City Hall, in the building's own metres; `Infiltration.did()` moves on to the next. New kinds also need a goal in `goal()` and a call to `advance()`.
- Wardens are people with `role:'Warden'` and state `hunt`; `Life.hunt()` moves them. They go round the player's car (`aroundCar()`), and stand around it (`post()`) while the player sits inside. After a chase, `dismiss()` lets them walk off; they are removed only when out of view, or turned back by `spawnWarden()`.
- A chase starts with `SQUAD` wardens on foot and one car; more come every `WAVE` seconds, up to `MAX_HUNTERS`.
- Story progress is saved under `human-imposter-story-v1`, separately from the world.
- Free roam (`mode: 'free'`) turns all of this off and allows flight.

## The first minutes

- `LESSONS` are shown one at a time in `#lesson`, when their `when` is true; what has been learned is in the story save (`taught`). A new mechanic gets a lesson with both a `text` and, if keys are named, a `touch` text.
- `ease(mission)` makes the first five missions easier: slower suspicion, fewer and unarmed wardens, a shorter time to lose them. Shooting, attacking, stealing or blowing things up (`wild`) turns that off until the chase is over.
- `Cover.add()` is scaled by clothes and by `ease()`. Whatever must expose the player for certain (alarms, searches) uses `Infiltration.expose()`.

## Inspectors and the sketch

- `Infiltration.event()` tells `Detective.deed()` who saw it. One case at a time, in `detective.case`, saved under `human-imposter-case-v1` with the seed. It only exists undercover, in the phase `quiet`.
- What witnesses remember is the look the player had during the deed (`case.at.look`), disguise included; `like` compares the sketch with the look of now. A new choice in `look.js` needs words in `TRAITS`; a test checks it.
- `offence()` gives `wanted` or `alike` when somebody who has studied the sketch sees the player: inspectors, wardens, and four in ten residents, but nobody on a block where a sketch was torn down.
- The inspector (`p.inspector`) and whoever is being asked have `p.scene` (the `Detective`) and `p.caper`. Far from the player nobody walks: `update()` lets a feature turn up every hour and a half.
- `found()` closes the case when the player is caught. With `#dev` no inspector comes by themselves (`calm`).

## Fires

- `fire.list` holds what burns (`f.b` the building, `f.blaze` its heat). A fire never damages parts: it breaks panes, leaves soot, burns the shop's stock and hurts whoever stands close. It starts by accident (`accident()`, once an hour at most) or after an explosion (`blast()`); with `#dev` never by itself (`fire.calm`).
- `b.burning` keeps people out of a building, and the repair crew waits.
- The engine is ordinary traffic of the type `fire` until it stands; the crew are people with `p.brigade`, moved by `Fire.think()` and `arrived()`. `p.trapped` marks somebody inside who is waiting to be led out.
- Flames, smoke, water and soot are one mesh each, placed by uniforms. They leave the picture's alpha alone. Flames sway slowly and never flicker, for the same reason as lightning.
- While `fire.hose` is set, `useTool()` belongs to the hose.

## Events and the stadium

- `programme()` says which event a day has: every four days bring each once. One at a time, in `fest.on` (`E.fest`); its `t` is seconds since it began for good (before that it is negative). With `#dev` nothing begins by itself (`calm`); `fest.begin(kind, skip)` starts one.
- Streets are closed with `fest.shut(axis, line, i)`: `Life.plan()` and `spawnCar()` ask it, and parked cars there are hidden like cars that were driven away. `holds()` keeps signals red while something long goes past. `venue()` only takes streets that leave drivers a way out at both ends.
- Everybody in an event has a place that follows from the time alone (`at(t)` of an entry in `cast.list`) and a body only while the player is near. Nobody appears in view. They have the state `beam` and `p.fest`; `free()` makes them ordinary passers-by again.
- Stalls, barriers and the finishing line are a set (`E.newSet()`), like stations: nothing of an event is a part of the city, and nothing is saved but the best place in the run and the medals (`human-imposter-events-v1`).
- What people carry (`p.prop`) is drawn by `prop()` from their joints; how they hold it is `propArms()` in `poses.js`.
- The stadium is one group of four blocks without streets (`whole` in `Plan`, kind `stadium`). Part IDs are named with `named()`: add and reorder entries, never rename them. `standAt()` is the height of the rows for residents and for the player; a test compares them with the seats. `stadium: 1` in the world save means it knows it.
- `Match` is stepped only while the player is near and caught up with otherwise, so it always ends in time. Most spectators are `Stands`: thousands of residents who share five poses (`seatPose()`) and are only drawn; those close to the player are people.

## The folded city

- Only the drawing is bent. Collision, people, streaming and saves stay flat; `player.x` jumps when the player goes round the tube or crosses its middle (`Fold.step()`), and anything that follows with a delay must be moved along, as the camera is.
- `ShaderChunk.project_vertex` is changed at import (`gfx.js`): it reads one matrix per row of blocks from `ROWS`. Instances turn by their own position, meshes by theirs, and a mesh at the origin point by point. A `ShaderMaterial` on city ground needs `bendOwn()`. Shadow maps stay flat.
- `apply()` and `undo()` wrap `post.render()`: they fill `ROWS`, turn the camera and leave out blocks that are out of view. The engine's own culling is off meanwhile.
- `fold.state` is `off`, `load`, `close`, `on` or `open`. While it is on, `desiredChunks()` takes `fold.rows()`: always the same twelve rows, `home` in the middle.
- Whatever takes the player elsewhere calls `fold.drop()`. It never starts near the embassy, indoors, in a chase or during the invasion (`refuse()`).
- It comes by itself between 22:00 and 3:00 until the birds are caught; then only with O. Saved under `human-imposter-fold-v1`.

## Upper Management

- `Colossus` is a `Hexapod` with Bob's model, `S` metres to one unit. It is not in `life.people`, has no collision and cannot be hurt. `stand()` places all bones from `giant.b`.
- `Strider` plants the feet only in the middle of streets (`foothold()`), one group of three at a time. A stamp waits until all feet stand.
- `giant.on` is `climb`, `ride` or `slide`. Then `move()` and `updateCamera()` only call `Giant`, and the player's position is the place on his body (`way()`, `along()`), so streaming follows. Whatever takes the player elsewhere calls `giant.drop()`.
- Ordinary steps crush traffic and knock people out, but never damage parts. Only a stamp does, through `detonate()` and `wreck()`.
- While the player is high up, `air()` thins the haze and sets `giant.far`, so that `Skyline` shows more blocks.
- He comes between 15:00 and 18:00, never on the embassy's estate (`allowed()`) and not into the folded city. After the first ride H calls him. Saved under `human-imposter-giant-v1`.
