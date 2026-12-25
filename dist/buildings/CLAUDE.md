# dist/buildings

Buildings from outside and inside: uses, furniture, rooms, signs, and the places made by hand. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `furnishing.js`: rooms are furnished only while the player is near. `furnishFloor()`, `roomsUpdate()`.
- `facade.js`: houses: façades, floors, stairs, roofs, near and far. `carved()`, `building()`.
- `doors.js`: doors and shutters, and the hand that opens them. `reachFor()`, `hangDoor()`, `hangShutter()`, `openDoor()`, `closeDoor()`, `doorInReach()` and more.
- `neon.js`: neon signs of the shops. `NEON` (picture, word and colour per use), `strokes()`, `design()`, `burning()` and `hang()` (pure: the tubes of a sign, when it is lit, where it goes) and `Neon`.
- `masonry.js`: carved pieces for façades and roofs (`m_crown`, `m_sill`, `m_bracket`, `m_fan`…), each one unit in size like the box it replaces.
- `purposes.js`: building uses (`USES`), the mix per district (`MIX`), opening hours, furniture (`ITEMS`) and `furnish()`.
- `rooms.js`: ceilings, mouldings, panelling, curtains, floors and lamps of rooms. `THEMES` (one per floor plan), `theme()`, `lines()` and `panel()` (pure) and `dressRoom()`.
- `homes.js`: what makes a home look lived in. `HOMES` (floor plans people live in), `HOME_ITEMS` (fireplace, island, shower, pictures, shelves…), `wallsOf()` and `covers()` (pure: which inner walls a room has, what hangs in a window) and `livedIn()`.
- `hearth.js`: fire behind a fireplace. `tongue()` (pure: how high the flames stand) and `hearthMaterial()`.
- `upholstery.js`: soft and turned shapes for furniture (`f_cushion`, `f_pillow`, `f_shade`, `f_tub`…), one unit in size. `puff()` and `tiny()` are pure (`tiny()`: a stream of numbers for looks only).
- `art.js`: paintings. `PICTURES` (title and label, in the order of the sheet), `hue()`, `which()` and `crop()` (pure: which picture a canvas shows, packed in its colour) and `artMaterial()`. The sheet in `dist/assets/art/` is painted by `tools/paint_pictures.py` (numpy and Pillow).
- `museum.js`: the museum's exhibition. `RELICS`, `spine()` and `reading()` (pure), `MUSEUM_ITEMS`, `canvas()` (a framed picture on any wall), `curate()` (hangs and places everything) and `Labels` (reading with E).
- `film.js`: screens, X-rays, posters and boards of notes. `beat()`, `show()` and `shown()` (pure) and `filmMaterial()`.
- `offices.js`: lobbies and office floors. `working()` (pure: what is on a computer), `officeChair()`, `clutter()`, `OFFICE_ITEMS` and `workplace()`.
- `civic.js`: schools and police stations. `classrooms()` (pure: where they are), `CIVIC_ITEMS`, `furnishSchool()` and `furnishPolice()`.
- `hotel.js`: hotels. `chambers()` (pure: where the guest rooms are), `HOTEL_ITEMS` and `furnishHotel()`.
- `clinic.js`: hospitals. `treat()` (pure), `hospitalBed()`, `CLINIC_ITEMS`, `equip()` (operating theatre, scanner, beds) and `FirstAid` (cabinets that heal the player).
- `aquarium.js`: the sea behind the glass of aquariums. `pane()` (pure: what a pane shows, packed in its colour) and `aquaMaterial()`.
- `glass.js`: `paneHit()` (which pane a bullet meets) and `Shards` (the pieces falling out of the frame).
- `embassy.js`: the player's hub, a hand-made building that is the same in every world. Tables for walls, rooms, furniture, shells and pavilions.
- `cityhall.js`: City Hall on block 0,1, hand-made and the same in every world. Tables for walls, rooms, furniture, places to be, council sessions and the mayor's places; `Clock` turns the hands on the tower.
- `basement.js`: what is under the embassy. `call()` (pure: when the lift goes) and `Basement` (the odd book, the lift in the office floor, the chamber, the console, the columns of light).
- `base.js`: Camp Cordial on blocks -1,-5 to 1,-5, hand-made and the same in every world. `zone()` (pure) and `Base` (what can be done there, trespassing, the general). `TURRETS` says where the auto turrets stand; `invasion/turret.js` runs them.
- `prison.js`: the prison on block -5,0, hand-made and the same in every world: outer wall, cells, reception, guard room. `CELLS`, `berth()`, `inYard()` and `forbidden()` are pure.

## Purposes, interiors, doors and façades

- `assignUse()` gives each building a use from its own hash stream, so it does not disturb `layout()`'s random sequence. To add a building type, add it to `USES` in `purposes.js` and let it replace a repeated entry in `MIX`. A list of a different length changes the use of every other building in those districts, and with it their saved damage.
- Floors are furnished only near the player (`roomsUpdate()` → `furnishFloor()`). Their part IDs are namespaced `key:r{building}.{floor}.{n}`; saved damage depends on them, so changing furnishing order shifts saved damage.
- Doors: `hangDoor()` and `hangShutter()` add moving entries to the `Doorway` and shutter bay parts, in their own `door|…` batches; `poseDoor()` moves them. The player opens them with E (`doorInReach()`); only uses in `AUTOMATIC` open by themselves. Residents open a door when their path leads through it (`headsThrough()`), and never use shutters. Shut doors stop the player in `blocked()` but are left out of `ch.colliders`, so paths go through them. Shut wooden doors and shutters also block `clearLine()`.
- Outside walls use materials made by `outer()` in `gfx.js` (`stucco`, `brickwall`, `limestone`, `cladding`, `ledge`): `weather()` adds stains, dirt and faded paint by world position, only on faces whose local normal is +z. `facade()` therefore turns every piece so that its +z looks outwards. Use the plain `brick`, `paint` and `concrete` indoors.
- `piece()` in `facade()` takes a geometry as its last argument; use the profiles in `masonry.js` for mouldings instead of plain boxes. Every new pair of geometry and material is another draw call per block. `carved()` gives stone houses trim of their own stone.
- `trimFacade()` adds relief (cornices, corner stones, window surrounds, rain pipes) to existing parts. It must not make parts, draw random numbers or add panes, or saved damage shifts.
- Distant buildings are plain boxes; `farMaterial()` draws storeys and windows on them. Its table `FAR` repeats `OPENING`, `GF` and `FH` from `facade.js`: change both together, or buildings change shape as the player comes near.

## The embassy and its hill

- The embassy's estate replaces 7×7 blocks (`AREA`: 0,7 and three blocks each way), south of the city. `makeLayout()` returns `embassyLayout()` for block 0,7 and `estateLayout()` for the others; `createChunk()` calls `buildEmbassy()` and `buildGrounds()`. Nothing there uses the world seed.
- It is the only spawn point: first load, Return to embassy, being caught and a new world all use `embassySpawn()`.
- The city is flat at y = 0; only the estate has height. `heightAt(x, z)` is the single source for it: the mesh, `floorAt()`, cars, bullets (`hitGround()`) and the map all use it. Change the land in `raw()` in `estate.js`, never the mesh alone.
- Code made for the city's level can build on the hill by setting `ch.up` (use `raised()`), which lifts everything `shape()`, `part()` and `addLight()` make.
- To change the building, edit the tables at the top of `embassy.js`. Part IDs come from entry names (`0,7:embassy/office.desk#0`, `0,3:estate/…`), so entries can be added and reordered freely, but not renamed or reused.
- The land, driveway, water, rocks and low bushes (class `Estate`) are plain meshes and cannot be damaged. The building, walls, trees and lamps are parts.
- Wardens, traffic and police never enter: `onGrounds()`, `gatePost()` and `around()` keep people out, `street()` tells cars which roads exist. They wait at the gate, so nobody but the player ever needs to walk on slopes.
- Only the ground floor can be entered. The storeys above, the roof garden and the landing pad are for looking at; their windows (`salon`) do not break.
- Its furniture uses `placeItem()` from `purposes.js`, but the activity spots are dropped, so residents never go there on purpose.
- `embassy: 2` in the world save means the embassy stands on its hill. `load()` drops the removed parts of older saves for the old block 0,1 and for the estate.
- The sky's `estate` uniform (two moons, far mountains) and the clearer air fade in with `upHill`.

## City Hall and the mayor

- `makeLayout()` returns `hallLayout()` for block 0,1 (`civic: true`), and `createChunk()` calls `buildHall()`. Part IDs are `0,1:hall/<name>#n`, by the same rules as in the embassy: add and reorder entries, never rename them.
- The outside is built the same way at reduced detail, but with `salon` panes and nothing inside.
- Furniture is made by `b.fit()`, which `furnishFloor()` calls instead of `furnish()`. Unlike in the embassy, its activity spots are kept, so ordinary residents work and queue here.
- A spot may have `when(hour)`: it is only used, and its user only stays, while that is true. The council uses it (`SESSIONS`).
- `levelAt()` is the height of the stairs and the landing for residents (`l.level` in `Life.groundAt()`); the slabs in `base()` are the same for the player. Change both together; a test compares them.
- The records room is private: `b.isPrivate()` gives the offence `records`.
- The mayor (`p.mayor`) is one person. `mayorCheck()` puts them in the office, `mayorThink()` walks them between `MAYOR_SPOTS`. They never flee, sit, test the player or count as a witness, and only leave the building for the daily speech. If the model is missing there is no mayor.
- `Mayor` in `resident.js` keeps the sculpted bearing instead of following the poses: only the legs, the cane arm, the scroll arm and the head move. The lower arms belong to the trunk. The upper arms differ, so their bones are in `centre`; `aside` moves the off-centre sculpture to the middle. Pack with `--colours`.
- `hall: 1` in the world save means it knows City Hall; `load()` drops older damage on block 0,1.

## Neon signs

- They are drawn only: no parts, no collision, no random numbers, nothing saved. A new kind of shop gets a line in `NEON`; every letter of its word must be in the table `L`.
- A sign hangs on the nearest piece of wall (`s.p`) and is gone while that is; one in a window also goes with its pane (`s.pane.broken`).
- All signs are one mesh of tubes and one of boards. `make()` bends a sign once, nearest first and a few milliseconds per frame, and `join()` puts them together again only when something changed, so never call it every frame.
- Their light on walls and pavement is `neon.lights`, which `cityLights()` adds. Tubes that take turns do so slowly, and not at all with reduced motion; never let one flicker.

## Rooms

- `furnish()` ends with `dressRoom()`, which only draws: no parts, no random numbers. What it adds hangs on the inner walls, the outer walls (`p.inside`, the opening as seen from the room, set in `facade()`) and the slab above, and goes with them.
- A new floor plan needs an entry in `THEMES`; a test checks it. Lamps made with `light()` and `pendant()` are remembered, so that beams go beside them.
- Relief on a wall may stick out about 2 cm above the panelling and 8 cm below it, or furniture and paintings sink into it. Pale wood is drawn as paint.

## Homes and furniture

- In `ITEMS`, a box of the material `fabric` is drawn as a cushion by itself. Use `f_block` with `carpet` for cloth that must stay flat (towels, mats).
- How an item looks can change freely, but it must draw as many numbers from `r` as before, or everything after it on the floor moves. For small differences use `tiny()`, seeded with a colour or a number at hand.
- `livedIn()` runs after the floor plan, so its parts come last on their floor and saved damage keeps its place; a test checks it. Anything new for homes goes there, with its own numbers (`o.r` of `put()`), never into the plans.
- A painting in front of a window is `occupied`: it stays a part, but is neither drawn nor looked at.
- Flames move slowly and never flicker, for the same reason as lightning.

## Paintings and the museum

- A picture is a `pane` with the material `art`; its colour is not a colour but which picture it shows: use `hue()`. Hang one with `canvas()`. A new picture goes into `PICTURES` in `tools/paint_pictures.py` and in `art.js`, in the same order; the sheet holds 16.
- `curate()` runs after the floor plan with its own numbers, like `livedIn()`, so that saved damage keeps its place.
- Any item can have a label: `I.tag([title, text])`, or several with `I.mark(x, z, [title, text])`. E reads it when nothing else is in reach (`reading()`); keep texts in the voice of residents who misunderstand humans.

## Furniture of one kind of building

- Museum, hospital and offices follow one pattern: a module with its items (`…_ITEMS`, merged into `ITEMS` in `purposes.js`, where a name used twice is an error) and one function that runs after the floor plan. It has its own random numbers and finds room with `placer()`.
- What hangs from the ceiling has the options `ghost` and `air` (nothing below is in its way). Boards go through `onWall()` in `civic.js`: walls first, then windows.
- In the shader of `film.js`, a number that seeds a pattern must be rounded first, or neighbouring pixels disagree and the pattern falls apart.
- `monitor()` shows what `working()` picks, so every computer in the city has something on its screen.

## Hotels

- `chambers()` repeats the plan `rooms` in `purposes.js`, as `classrooms()` does with `school`: change both together, or furniture ends up in the walls.
- Clocks are panes of the kind `clock`: with 0 they show the game's hour (`U.hour`), otherwise the time somewhere else.

## Hospitals

- A screen or poster is a `pane` with the material `film`; its colour is what it shows: use `show()`. A new kind goes at the end of `FILMS`, with a branch in the shader. `beat()` is repeated there: change both together. The line wanders slowly and nothing blinks, for the same reason as with lightning.
- `equip()` runs after the floor plan with its own numbers. It finds room with `placer()` from `museum.js`; whatever must stay free (in front of the operating table) goes into `keep`.
- `I.aid()` makes a piece a first aid point: E fills the player's health, once in `REST_AID` seconds per cabinet.
- `I.at` is a number that belongs to the place of an item: use it to seed `tiny()` for differences in looks.

## Aquariums

- There are no bars, night clubs or alcohol in the city: the residents do not like them. Aquariums stand in their place in `MIX`; `tanks: 1` in the world save means it knows them.
- A tank is a flat opaque `pane` (or `cyl`, for jellyfish) with the material `aqua`; everything behind the glass is worked out per pixel. Its colour is not a colour but what it shows: use `pane()`.
- The ocean tunnel must stand along z (`k` 0), because its ceiling is a pane turned about x.
