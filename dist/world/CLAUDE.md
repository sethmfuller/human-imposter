# dist/world

The land and the streets: where they run, how high, what is solid, what lies or grows there, weather and seasons. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `street.js`: streets and what stands along them: lamps, signals, benches, shelters, parked cars. `wallRoad()`, `road()`, `planter()`, `lamp()`, `outdoorSpot()`, `bench()` and more.
- `stream.js`: blocks come and go around the player. `createChunk()`, `disposeChunk()`, `desiredChunks()`, `stream()`.
- `parts.js`: shapes, parts and batches: what blocks are built of, and how it breaks and is put back together. `shape()`, `box()`, `aabb()`, `collider()`, `floor()`, `part()` and more.
- `parks.js`: parks: trees, shrubs, ponds, playgrounds and what goes on there. `tree()`, `shrub()`, `park()`.
- `layout.js`: what stands on each block: districts, parks, buildings, and how the city changes from day to day. The same seed and place always give the same layout. `survey()`, `turnCity()`, `cityUpdate()`, `layout()`.
- `daytime.js`: the clock, the light of the hour, the weather and the seasons. `hazy()`, `setTime()`, `passTime()`, `wake()`, `skipTime()`, `setWeather()` and more.
- `collision.js`: what is solid: walls, floors and ceilings around a place, room for a car, lines of sight. `insideBuilding()`, `localChunks()`, `overlap()`, `activePart()`, `blocked()`, `wedged()` and more.
- `storm.js`: weather. `WEATHER` (the kinds, how long each lasts and what follows it), `wet()`, `sight()`, `Forecast`, `flash()`, `thunderAfter()` and `bolt()` (pure: when it rains, and lightning) and `Storm` (drops, splashes, clouds closing, lightning).
- `air.js`: what moves in the air of the streets. `steaming()`, `pressure()` and `shed()` (pure: which manholes steam and how much, where leaves land) and `Air` (steam, falling and fallen leaves).
- `pigeons.js`: pigeons in parks and on street corners. `flocks()`, `startle()` and `steer()` (pure: where they gather, how close somebody may come, turning in the air), `pigeonGeometry()` and `Pigeons` (pecking, taking off, circling, landing).
- `wear.js`: what years of traffic do to streets. `across()` (pure: where on a street a place is), `ROAD` and `PAVE` (GLSL for asphalt and pavement) and `worn()` (chipped paint).
- `water.js`: rivers and pools. `sheet()` (pure: a grid that knows how deep the water is), `sheetGeometry()`, `waterMaterial()` and `WAKES` (where the boats are).
- `skyline.js`: the city beyond the loaded blocks. `boxes()` and `ring()` (pure) and `Skyline`.
- `grass.js`: blades of grass near the camera. `patches()` and `minus()` (pure) and `Grass`.
- `scars.js`: holes, soot and things that go over. `matter()`, `MATTER`, `room()`, `topples()`, `kick()`, `paint()`, `HEAVY` and `STREET` (pure: what a surface is made of and what a bullet does to it, when something tips, how heavy it is) and `Scars` (marks, flying chips, hydrants that spout, what cars and runners knock over).
- `stadium.js`: Sunbreak Field on blocks 3,-1 to 4,0, hand-made and the same in every world. `inStadium()`, `stadiumLayout()`, `standAt()`, `letters()` and `seats()` (pure: the layout, how high the rows are, the word in the seats) and `buildStadium()`.
- `seasons.js`: the year (pure): `YEAR` (days), `SEASONS`, `yearDay()`, `seasonOf()`, `trees()` (how far leaves have turned, fallen, budded), `degrees()`, `freezing()`, `sunHour()` (short winter days), `Ground` (snow that settles, ruts, slush, melting), `plough()` and `cleared()` (where the plough has been).
- `snow.js`: what seasons look like. `SNOW` (the numbers all materials share), `snowShaders()` (snow on everything open to the sky), `snowKinds()`, `twigs()` and `Winter` (temperature, footprints, snowmen, coats, breath, the snow plough, snowballs).
- `change.js`: a city that changes (pure). `SHOPS`, `BUILT`, `shopOn()`, `siteOn()` (what a shop or a plot is on a day), `evolve()` (changes a building of a layout), `signature()`, `news()` and `rehire()` (what those who work there do then).
- `sites.js`: building sites. `well()` and `flight()` (pure: the opening for the stairs, the steps), `frame()`, `scaffold()`, `farSite()`, `shopfront()` (papered windows, banners, flags) and `Sites` (cranes, diggers, builders).
- `posters.js`: posters, billboards, pillars. `bill()` (pure: what hangs on a sheet on a day), `print()` (paints all sheets into one picture), `poster()`, `posterMaterial()` and `hangPosters()`.
- `lie.js`: the lie of the land: streets that bend. `Lie` (pure: `node()`, how far a crossing is moved; `at()`, `back()`, `look()`, `turn()`, `ray()`), `strain()`, `lieShaders()`, `lieOwn()`, `bend` (camera and lights while a picture is drawn) and `seen()` (where to put a mark on the screen).
- `avenue.js`: boulevards that cut across a block, and roundabouts. `swerve()`, `ringWay()`, `cutWay()`, `along()`, `clear()`, `lane()` and `zebra()` (pure: how cars get through, who gives way, where people cross), `buildCut()` and `buildRing()`.
- `slope.js`: rolling ground (pure, no Three.js). `Slope` (`node()`: how high a crossing is; `land()`, `terraces()`, `field()`, `up()`, `grade()`), `climb()`, `deep()` and `walls()` (where a terrace needs a retaining wall).
- `freeway.js`: the elevated highway (pure, no Three.js). `freeLine()`, `freeRow()`, `exitLine()`, `rampOf()` (where it runs, which blocks have ramps), `PATH`, `along()`, `onRamp()` (the way down), `freeSolids()`, `upOn()`, `nextExit()` and `follow()` (how drivers keep their distance).
- `overpass.js`: what the highway looks like and who drives on it. `buildHighway()` (deck, walls, pillars, ramps, signs, what goes on underneath) and `Freeway` (traffic, exits, where police cars come from).
- `estate.js`: the hill the embassy stands on (pure, no Three.js): where it is, the height of the ground, the driveway, and which streets it interrupts.
- `ground.js`: what is solid, everywhere (pure, no Three.js): streets, the hill, river valleys with their winding road, tunnel and bridges, and the subway with its timetable. `street()` here says which streets exist.
- `plan.js`: the plan of the city (pure). `Plan` (which streets were never built, what lies there), `arrange()` (houses on their plot), `yards()` (open corners), `hill()`, `rise()` and `climbAt()` (parks that are hills).
- `quarter.js`: what that looks like. `between()` (strips where a street is missing), `yard()`, `buildHill()` and `strideAt()` (how high residents stand there).
- `valley.js`: what the valleys look like (`buildValley()`) and `Valley` (boats, traffic on the winding road).
- `subway.js`: `buildEntrance()` (the square with the stairs), `berth()`, `aboardX()` and `doorway()` (pure: where soldiers stand on a train and get in) and `Subway` (stations, tunnels, trains, passengers).
- `scenery.js`: what the hill looks like: `Estate` (land, driveway, water, rocks, mist) and `buildGrounds()` (outer wall, gate, trees, lamps).
- `forms.js`: curved shapes for both (shells, discs, the great tree, the ship, pinnacles).

## The plan of the city

- Blocks still lie on the grid of `CELL`, but `Plan` joins two to six of them, and the streets inside such a group do not exist. It follows from the seed alone and is not saved. `survey()` in `layout.js` makes it and hands it to `ground.js` (`lay()`); call it whenever `worldSeed` changes.
- Ask `street()` before anything drives, parks or stops anywhere; never assume that a block has four streets. `l.sides` holds the sides without one (`e`, `w`, `n`, `s`), each with its `kind`; `l.inner(i, j)` says whether a corner is inside a group (0 or -1 each).
- Joined blocks never enclose a dead end: every crossing keeps two streets or more, or has none. That holds as long as a group has no hole, which six blocks or fewer cannot have (`SIZES`, `grow()`). Every block keeps at least one street, because fire engines, vans and trucks must be able to come; tests check both.
- Each block draws its own half of a strip (6 m wide, 42 m long). What stands in the middle is drawn by the northern or western block (`first`); the other one calls `keep()`, so that paths go round it. Numbers both must know come from `mine`, all others from `r`. The last three metres at both ends stay free, because people cross there.
- `arrange()` moves buildings but never changes what they are, how many there are or their order, so residents stay who they are. It has its own numbers. Blocks near the plaza (`byHand()`) keep their layout, because missions, pictures and tests use them.
- The walking grid (`buildNav()`) reaches to the middle of a strip. People cross one at the same corners as a street, but do not wait (`cross.free`).
- A hill is `l.hill`; `l.level()` is its height for residents, `l.height()` for everything else, by way of `ground.js`. Things on it are lifted with `raised()`.
- `streets: 1` in the world save means it knows the plan; `load()` drops older damage in every block that was laid out anew.
- `skyline.js` and `mapUpdate()` draw strips too: a new kind needs a colour in `BETWEEN`, a dress in `DRESS`, a place in `MIXED` and a line in the wiki.

## River valleys and the subway

- Both are the same in every world. A valley replaces two rows of blocks (`valleyRow()`: -3 and -2, then every ten rows, and from 13 southwards). Subway lines run under the streets at `subwayLine(k)`; every fourth block north of a line is a square with stairs (`stationBlock()`).
- A place can have several levels, so ask with a height: `groundAt(x, z, y)`, `solidAt()`, `walled()` (used by `blocked()`), `seeThrough()` (used by `clearLine()`) and `hitGround()`. `heightAt()` in `estate.js` is only for the hill. Change shapes in `ground.js`, never the mesh alone.
- Across a valley, `v` is metres south of its middle; along it, `u` repeats every `PERIOD` metres (0 is the tunnel, ±216 where the road meets the street). Only some streets cross (`bridge()`); all others end there.
- The land, road, tunnel and everything in the subway cannot be damaged. Railings, arches, pylons, trees and lamps are parts, named with `named(…, 'valley')`.
- Cars have a height `c.y` and a `slope`. Those on the winding road have `c.way` and are moved by `Valley.drive()`. `life.hit()` takes a height, so cars under a bridge do not touch those on it.
- Stations and tunnels are not chunks but `sets` (`E.newSet()`), which `localChunks()` adds to the city's blocks. `Subway.update()` runs before `move()`, so a train carries the player along.
- Soldiers ride along: with the player aboard, `lead()` sends them to the nearest door and `board()` gives each a place (`berth()`) that moves with the train. The doors wait up to `HOLD` seconds for whoever is still coming (`waits()`), and they get off when the player does.
- Passengers are people with `p.still`: they never walk, plan a path or flee. Wardens do not go down, so the subway is a way to escape.
- `deep` and `dug` (core/state.js) replace daylight by lamplight underground; from the platforms the city is not drawn.
- `rivers: 1` in the world save means it knows both; `load()` drops older damage in the blocks they replaced.

## Seasons and snow

- A year has `YEAR` days and begins in summer; everything follows from the day and the hour (`yearDay()`). Only what lies on the ground is saved (`ground` in the world save). With `#dev` it is always summer; `dev.season(t, {snow, road, ruts, slush})` sets a day of the year.
- In the cold `Forecast` turns rain into `snow` and storms into `blizzard` (`frozen()`): never call those from the table `next`. `wet()` is false for both; ask `snowing()`.
- Snow is not geometry. `snowShaders()` adds it to every standard material by the direction of the surface and by the picture from above that `Storm.look()` draws, so whatever is under a roof stays bare. A material that must stay without snow has the define `NOSNOW`; the others that need a rule of their own get a define in `snowKinds()`.
- `E.snow` is `Winter`: `lies` (is there snow), `slick()` (how slippery, for cars), `slow` (how fast traffic drives), `under()` (what a foot steps on).
- Trees change in the shader of `leaf` alone: leaves turn by a number of the tree, then give way to twigs. Evergreens and the embassy's great tree do not change.
- The coat `parka` is put over whoever is outdoors in the cold and has no uniform; `p.layer` holds what they had on and gives it back. Take nothing else from `p.kit` while `p.layer` is set.
- The plough is an ordinary car turned into a truck by `make()`. The map of cleared streets repeats every `SPAN` metres.

## A city that changes

- What a building is today follows from the seed, its place and the day (`cityNow`, which changes at `DAWN`); nothing of it is saved. `evolve()` runs last in `makeLayout()` and keeps what the building was in `b.first`. It has its own numbers. Blocks that `plan.fixed()` or `byHand()` keep never change, nor do shops the player owns.
- **`settle()` must only ask `b.first||b`**, or everybody becomes somebody else. `rehire()` then gives those who work there new jobs, and `p.idle` a day off while the shop is empty or the house is being built.
- `turnCity(day)` works out all layouts again; `cityUpdate()` builds a loaded block anew only while nobody looks (or after sleeping). Damage is saved with the `signature()` of its block (`looks` in the world save) and dropped when that is another one.
- The uses `vacant` and `site` are not in `MIX`. A plot being cleared or framed (`b.site.phase`) is not in `ch.buildings` but in `ch.sites`; with `skin` the house stands and only gets scaffolding.
- Steps in the frame must stay below .29 m each, or nobody can climb them; a test checks it.
- `hangPosters()` runs last in `createChunk()` and names its parts, so no other ID moves. A sheet is a `pane` with the material `poster` or `posterlit`; its colour is which sheet: use `poster()`. A new kind of picture is a case in `draw()`.
- With `#dev` the city stays as it was at first; `dev.city(day)` moves it to a day.

## Streets that bend

- **Only the picture is bent.** Everything else (collision, people, traffic, saves, all coordinates) stays on the straight grid, so nothing needs to know about it. `Lie.node(I, K)` says how far a crossing is moved; in between, everything moves by the four crossings around it. It follows from the seed.
- `lieShaders()` changes the shader chunks at import, as the folded city does. Things turn with the street they stand on; the ground bends point by point. A `ShaderMaterial` on city ground needs `lieOwn()`.
- `bend.enter()` and `leave()` go around every rendering of the city: they place the camera and the lights, and nothing else. Whatever hangs on the camera, and whatever has `userData.eye`, stays with it.
- Blocks made by hand (`PIECES` in `layout.js`) keep their shape and only lean as a whole. A new one that spans several blocks belongs there.
- A mark on the screen for a place in the city goes through `seen()`. A line of sight goes through `lie.ray()`; weapons do that in `follow()`. The map draws through `pt()`.
- `stride()` lets the player go straight in the picture, so that one steers along a bend. `lie.k` is its strength: 0 in the folded city and above the clouds.
- Too strong a bend shears houses. `strain()` must stay below .5; a test checks it.

## Boulevards and roundabouts

- Both follow from the plan alone: `Plan.cut()` (parks marked by `broad()`, which keep all their streets) and `Plan.ring()` (crossings of four streets, never on a tram line). Ask `cutAt()` and `ringAt()` in `ground.js`. `streets: 3` in the world save means it knows them.
- A car on a boulevard, or turning left at a roundabout, is in one long `c.turn` with a `way` (a line of points) instead of three. `T.stop` is the line where it waits for the crossing at the other end (`clear()`); there is no signal for it.
- A roundabout has no signals: `signal()` is always green there, and `drive()` lets those in the ring go first. `lane()` leads cars round the island.
- What needs the middle of the road, such as races and parades, asks `roadOpen()`, which leaves roundabouts out.
- Between a boulevard's kerbs people only walk where `zebra()` says so. `l.cut` also moves the signals at its two corners.

## Rolling ground

- **Only the picture is lifted**, as with the bends: `lie.slope` belongs to `Lie`, and `lain()` adds the height to every point. Everything in the game stands on flat ground, so nothing needs to know about it. It follows from the seed.
- Streets are level across a crossing and climb evenly in between. `near()` keeps river valleys, subway squares and everything made by hand level (`flat` in `lay()`); a new hand-made block belongs in that list. `GRADE` limits how steep a street gets; a test checks it.
- Every house stands on a level terrace, as high as the pavement at its door. Terraces are a picture of numbers (`lieTop`) that repeats every `ROUND` blocks and is filled by `bend.rise()` around the camera; blocks farther away only follow the land. `field()` and the shader do the same sums: change both together.
- `terraces()` in `quarter.js` puts a stone base over the bank around each house, and steps before doors. It hugs the house, so that the pavement stays free. They are solid but not parts, and draw no random numbers.
- Whatever is drawn at one place moves with that place; large flat pieces need a fine mesh (`tile_fine`, `tile_near`, `tile_far` in `buildMeshes()`), or they cut through the ground.
- Heights below the street are not lifted (`deep()`). `lie.up()` and `lie.under()` change between the city's height and the picture's; `lie.ray()` and `lie.meet()` are for lines of sight.
- `climbs()` in `movement.js` is the only rule: cars and bikes lose speed uphill and gain it downhill.

## The elevated highway

- It is the same in every world and runs above a street from west to east (`freeLine()`); every eighth avenue has ramps (`exitLine()`). The four blocks around such a crossing have no houses (`l.ramp`, part of `byHand()`), and are level. `streets: 4` in the world save means it knows it.
- `ground.js` asks `freeSolids()`: a place there has several levels, so ask with a height. `layered()` says which rows of blocks do (valleys too): use it wherever something only holds at street level.
- Deck, walls and pillars are plain meshes and `ch.colliders` without a part, so they cannot be damaged. What stands below the ramps are parts, named `highway/<name>#n`: add and reorder entries, never rename them.
- The drawing and `along()` use the same numbers. A test drives up all four kinds of ramp and looks for steps.
- Its cars have `c.way={hw:line}` and are moved by `Freeway.drive()`, on a ramp by `c.s` along `along()` (`c.ramp`). `down()` makes one ordinary traffic, and some on the avenue turn up the ramp.
- No block is joined across it, and no roundabout or boulevard lies below. Parades and markets keep away (`festRoad`).
- While the player is up there, police cars come along the highway (`Freeway.post()`). Those below stay below, and nobody gets out of one unless the player is on the same level.

## Weather

- `raining` and `heavy` (`core/state.js`) are the weather people react to and switch at once; `storm.cloud` and `storm.fury` (0 to 1) follow within seconds and are what the sky, the fog and the light use. The kinds are the keys of `WEATHER`; ask `wet()` whether one is rain.
- **The player cannot change the weather**, and nothing in the game may offer it: only `Forecast` (and `dev`) calls `setWeather()`. It follows the table `WEATHER`, so clouds gather before it rains; the kind and the time left are in the world save (`weather`).
- In rain and fog residents, wardens and cameras see less far: whatever asks how far somebody sees multiplies it by `G.sight()`.
- `Forecast` does not run with `#dev`, so that tests stay dry. In tests `dev.wet(true, 'storm')` closes the clouds at once and `dev.storm.hit(metres)` makes lightning.
- Drops and splashes are moved by the shader. `Storm.look()` draws the fixed city from above into a small picture of heights, every few metres, and nothing falls below it. Something new that keeps rain off and is not in a chunk's group must be added to `solid` in `drawRain()`.
- They must leave the picture's alpha alone (`keep`), because puddles store there how much they mirror.
- Lightning is at most two flashes, seconds apart from the next, and off with reduced motion. Keep it that way: flicker can cause seizures.

## Steam and leaves

- Which manholes steam depends on their place alone (`ch.vents`), so nothing is drawn from the random stream and nothing is saved.
- Steam uses the lamps and the colour of the air that `Storm.draw()` works out every frame (`storm.shared`), so `air.update()` runs after it. It must leave the picture's alpha alone, like rain (`keep`).
- A tree's leaves are worked out once (`p.shed`), one tree per frame, with `floorAt()` for the ground and on top of the blades on lawns. An instance stands where the leaf lies; the shader brings it down from the crown. They are gone with their tree.

## Pigeons

- Flocks belong to detailed blocks (`ch.flocks`), at places that depend on the block alone. They are not parts, are never saved and cannot be hurt.
- A bird is `ground`, `fly`, `land` or `away` (at night and in rain, or before it arrives). On the ground it only goes where `free()` says so. Parks have a round above the trees, street corners a narrow one above the crossing, so that nobody flies through houses.
- `Life.scare()` also scares them; how close the player may come is `startle()`, by speed.
- The mesh holds the folded wing as `position` and the spread one as `open`; the shader mixes them by `pose`.

## Worn streets

- `soaked()` calls `roadWear()` and `paveWear()` for whatever lies flat and uses `road` or `pave`. They draw from the place in the city alone, so wear is the same in every world, is not a part and is never saved.
- They know the street grid by its numbers (`PITCH`, `SIDE`, `LANE`): change them with `CELL`, `STREET` and the lanes in `road()`. The winding road in the valleys has its own material and stays clean.
- Look up textures before the first `if`, and widen thin lines by `px`, or they shimmer in the distance.
- Paint on the street uses the material `marking`, not `plain`: `worn()` lets it chip, with soft edges through the picture's samples (`alphaToCoverage`).

## Water

- `mats.river`, `mats.creek` and `mats.lagoon` come from `waterMaterial()`; fountains still use the plain `mats.water`. Their meshes need `aDepth` (metres of water, below zero under land) and `aFroth`, which `sheetGeometry()` makes from the height of the land. Let the sheet reach under the bank, so that the land draws the shoreline.
- The three share one shader, compiled at the start because the hill's water is in the scene from the beginning. Give a new one the same function, or the first look at it stutters.
- Water writes alpha below -6 and `Post`'s mirror follows rays from it as from puddles (`sea`); the sky comes from `Probe`. How strongly it mirrors from above stands in `water.js` and in the mirror: change both.
- `fx.water` turns the mirror on while a river or the hill is near, also when it is dry. `indoors` eases towards 0 and may stop just short of it, so compare it with .5, never with `!indoors`.

## The horizon

- Three layers follow each other: loaded blocks, then `Skyline` (tiles and boxes from `layoutAt()`, with the `far…` materials, so their windows light up at night), then towers painted on the sky by the `city` part of `SKY_F`. The haze (`haze`, the colour of the fog) hides where they meet, so whatever changes the fog's colour must reach the sky too.
- `skylineUpdate()` hides both in the folded city, underground and above the clouds. `eye` lowers the painted towers as the camera rises.
- `boxes()` repeats the shape of `simpleBuilding()`: change both together, or houses change shape when their block loads.

## Holes, splinters and things that go over

- `Scars` never damages a part and nothing of it is saved. Marks are flat pictures from one sheet (`paint()`), each on an entry (`meet()` finds it by its real shape); they move with doors and go when their piece does, or once the repair crew has been.
- A new material needs a word in `OF`, or it breaks like stone. Marks leave the picture's alpha alone (`keep`).
- Bullets pass through the gaps in furniture and street props (`misses()` in `Weapons.trace()`), so the box of a part is no longer what stops them.
- `Toss.topple()` is the only way something goes over: it asks `topples()`, takes the thing out of its furniture (`take()`) and hands it to the physics engine. Nothing goes over while somebody sits on it.
- `toss.down` lists what lies about. After a while a resident nearby puts it back (`upright()`, `restore()`); otherwise it is back once the player is far away.
- `ram()` runs before the player's car asks for walls, so what is in `STREET` never stops a car that is fast enough. Only the player's car knocks things over. A street light goes dark because its light belongs to the part.
