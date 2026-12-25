# dist/vehicles

Everything with wheels, who drives it, what damages it, and the physics engine. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `entering.js`: finding a car, getting in, getting out, and what becomes of the one left behind. `findCar()`, `makeCarModel()`, `releaseParked()`, `claim()`, `enterCar()`, `exitCar()` and more.
- `models.js`: vehicle, foliage and people geometry, and what is held in the hands: the wardens' pistol (`pistolGeometry()`), the soldiers' `machineGunGeometry()` (the player's own guns are in `player/guns.js`, and fall back on these two), `bazookaGeometry()`, and the hands themselves (`gripGeometry()`, `foreGeometry()`, `fistGeometry()`, `packHandGeometry()`). All guns share the pistol's grip and the same fore-end, so the same two hands fit them. Vehicles face -z, people face +z.
- `ride.js`: riding along with traffic. `reach()`, `inBed()`, `overSide()`, `atDoors()` and `intoHold()` (pure) and `Rides` (climbing on, being carried, hopping off, being out of sight).
- `drivers.js`: people at the wheel. `TEMPERS`, `temper()`, `room()`, `mayPass()`, `slots()` and `quarrel()` (pure: how somebody drives, and when they may overtake) and `Drivers` (overtaking, parking, pulling out, stopping in the second row, the horn, bumps and arguments).
- `coach.js`: what a car looks like up close. `cabin()` and `panels()` (pure: the room behind the windows, and the seams), `fit()` (hands both to the shaders), `lookInside()` (the cabin behind the glass) and `coat()` (seams, metal flakes, road dirt).
- `drive.js`: the player's car. `HANDLING` (per type), `drive()`, `gears()`, `slide()`, `across()` and `scrape()` (pure), `rig()` (turning wheels, brake lamps) and `Driving` (camera, lean, tire marks, smoke).
- `bike.js`: bicycles. `pedal()`, `steer()`, `lap()` and `legs()` (pure) and `Bikes` (taking one, riding it, residents who ride round their block).
- `moto.js`: motorbikes. `MOTOS` (scooter, road bike, trail bike), `throttle()`, `swing()`, `lean()`, `rear()`, `leap()`, `thrown()` and `stands()` (pure: speed, curves, front wheel up, leaving the ground, falling off, where they stand), `motoGeometry()`, `Fleet` (draws them) and `park()`.
- `physics.js`: what tumbles. `contact()`, `closing()`, `ease()` and `lanePose()` (pure) and `Physics` (rubble, cars out of control, what they fall on).
- `bodywork.js`: what bullets do to cars. `panes()`, `paneOf()`, `wheels()`, `wheelAt()`, `lean()` and `limp()` (pure) and `Bodywork` (the exact hit, broken windows, flat tires, bullet holes, the cabin behind the glass).
- `dents.js`: dents and lost parts. `span()`, `where()`, `bash()`, `crush()`, `lamps()` and `engine()` (pure: where metal gives, what comes off, what still works), `measure()` and `dented()` (the same in the shaders).
- `tuning.js`: garages and the player's cars. `PAINT`, `RIMS`, `STAGES`, `bill()`, `tuned()`, `worth()` and `packCar()` (pure), `finery()` (stripes, finish and wheels in the shader) and `Garage` (the workshop's panel, cars that are kept, the page on the phone).
- `fuel.js`: what a car needs. `TANK`, `burn()`, `power()`, `dirt()`, `muddy()`, `start()`, `brushes()` and `pumpAt()` (pure: petrol, mud, how high the brush hangs, which pump somebody stands at), `station()` (builds a petrol station) and `Upkeep` (filling up, the car wash, leaking pumps, the gauge).
- `transit.js`: taxis, trams and buses with the player as a passenger. `FARE`, `fare()`, `route()`, `dropAt()`, `nextStop()` and `stopName()` (pure: what a ride costs, the way there, where a taxi or tram stops), `Transit` (hailing, stops, the cabin seen from inside, passengers, the page on the phone) and `buildTram()` (rails, wire, poles, stops).

## Walls and what drives or walks along them

- A place for a car is asked with `fits()` (its whole outline), not `blocked()`. `wedged()` says whether a car stands in something, `unstick()` pushes it out of a wall it only just touches; use it after anything that puts a car down.
- Cars keep their distance bumper to bumper by their outlines, and people keep half their width from walls: paths go through `TIGHT` cells only when there is no other way.

## Drivers

- `Life.drive()` moves a car; `Drivers` says why. `c.temper` is a key of `TEMPERS`, given once.
- `c.over` is the slow car somebody passes, `c.back` that they gave up and fall in behind it again. Only one overtakes on a street at a time, and only with a gap to come back into (`gap()`, `boxed()`).
- `c.errand` (`park`, `double`) with `c.park` says where a car stops; crews and vans use `c.park` without an errand. `c.leaving` waits at the kerb until `clear()`.
- `stands(o)` is what others drive round: empty cars, `c.double` and `c.bump`. Anything new that stops in the lane belongs there.
- Whoever gets out has `p.scene` (the `Drivers`), `p.caper` and a `script`: steps `go`, `wait`, `say`, `do`, taken one by one in `think()`.
- `out()` makes the driver visible and leaves the seat empty (`c.sit`); `aboard()` is the way back in. If the driver is lost, `abandon()` leaves the car for anybody.
- With `#dev` nothing starts by itself (`calm`).

## Riding along

- A vehicle with a `deck` in `VEHICLES` (the pickup) can be climbed on. Deck sizes are in the car's own metres: `u` to its right, `v` to its rear, as in `toCar()`.
- Parked ones count too, and so does the one the player drove: `rides.standing()` lists them, and `take()` turns one into an entry of `life.cars` when the player climbs in. At the cab of a parked pickup E still drives it (`beside()`).
- A `hold` is a deck behind doors (the truck). Trucks in traffic use the hollow geometry `v_truck_open_trim`; `Life.doors()` draws their doors from `c.door` (0 shut, 1 open), which only `Rides.swing()` changes. Parked trucks are parts and use the closed geometry.
- A witnessed break-in sets `on.report`; `search()` then stops the truck (`c.held`), exposes the player and lets the first warden at the back open it. `rides.searched` counts as a watcher, so that chase does not time out.
- `Rides.carry()` runs right after `life.update()`, and the camera is updated again after it, or the view trembles against the car.
- While `rides.on` is set, `move()` only calls `walk()`, and collisions and `struck()` are skipped. Whatever moves the player somewhere else (`wakeUp()`, `home()`) must call `rides.drop()` first.
- `rides.hidden(x, y, z)` says whether the player is out of sight from there. Everything that looks for the player must ask it besides `clear()`.
- Wardens go to `rides.target`: once the player lies low and nobody sees them, that is the place where they were last seen, not where they are.
- A car the player rides on does not pull over for sirens.

## Physics

- Rapier only moves rubble (`pieces`) and cars out of control (`wrecks`). Everything else keeps its own movement; the player on foot and driving cars are `movers`, which push but are not pushed. Nothing is stepped while nothing moves.
- The game must work without the engine (it is 4 MB and loaded late): check `physics.ready`. Rubble then falls by `simple()`, and cars stop each other as in `move()`.
- `release(c)` hands a car over: `c.wreck` is set, and `Life`, `Pursuit` and `move()` leave it alone. `free(c)` takes it back. Anything that takes the player out of a car goes through `exitCar()`, which calls it.
- Two cars crash when they close in at `CRASH` m/s or faster, along the line from `contact()`. Slower ones only stop each other, as before.
- A traffic car that can drive on eases back into its lane (`c.off`, `before()` and `after()` around `Life.drive()`). One on its side, or facing the wrong way, is taken away after `GONE` seconds.
- Parked cars are parts until something hits them. `loosen()` turns one into an entry of `life.cars` with `empty` (its part), and `E.claim()` hides the part as if it had been driven away. `tidy()` puts it back when nobody looks.
- `surroundings()` adds colliders and squares of ground near what moves, and `leave()` drops them. A fast car is checked at its nose in `impact()`: if the engine gets a car that is already halfway through a wall, it pushes it out on the wrong side.
- Damage still only happens in `detonate()`: crashes never break parts.

## Driving

- The player's car has `speed` (forward) and `side` (to its right), both in its own directions. `drive()` changes them; `across()` gives the movement in the world. Anything that sets `speed` from outside should also think of `side` and `spin`.
- A car only turns while it rolls. Grip limits the curve, less in the rain (`wetness`); the handbrake (Space) lets the rear slide.
- `physics.impact()` returns `true` for a crash, or `'x'` or `'z'` when a fast car only grazes a wall in that direction; `move()` then slides along it with `scrape()`.
- `v.roll` and `v.squat` are part of `bodywork.seat()`, so bullet holes lean along. Wheels are turned in the shader by `rig()`, on the player's car only.
- `Driving.camera()` stays outside buildings, looks around with the mouse and swings back by itself. Lean, speed blur, wider view and dips are off with reduced motion (`weapons.calm`).

## Damage to cars

- A car's damage is `c.harm` (`gone`: a bit for each broken window, `flat`: a bit for each tire, `holes`), in the car's own metres. It moves along when a parked car becomes traffic (`loosen()`), when the player gets in (`enterCar()`) and when they leave it. It is not saved.
- Everything that draws or hits a car must take its place from `bodywork.matrix(c)` (the player's own: `bodywork.seat(v)`), which includes leaning on flat tires. Otherwise holes float.
- Bullets use `bodywork.first()`, which tests the real shape. Rockets, and whatever only asks whether a car is in the way, use the box in `Weapons.traffic()`.
- Window numbers come from `paneOf()` and again from the shader in `glass()`: change both together. Only cars with a `roof` in `VEHICLES` are hollow; vans, trucks and buses show a dark opening.
- The driver of ordinary traffic that is shot at stops and runs (`Life.bail()`, `halt()`, `jumpOut()`). The car then is `empty` without a part (`c.empty.ch` is missing), so `tidy()` removes it instead of parking it. Traffic goes round it (`Life.passing()`). Police and the repair crew never bail out, and in a river valley drivers speed up instead.

## Dents

- `Bodywork.dent(c,x,z,speed)` is the only way a car gets dented; `Physics.crash()` and grazed walls call it. It is kept in `c.harm` as `dent` (one depth for each of `ZONES`) and `off` (bits of `LOOSE`). `fresh()` makes an empty `harm`; `mend(c)` clears it.
- `crush()` and the shader in `dented()` do the same sums, so that bullet holes stay on the metal: change both together. The windscreen does not move, so the front only gives up to where the glass begins.
- Traffic brings its dents as attributes (`aDentA`, `aDentB`), the player's car as uniforms (`userData.hurt`). An attribute that is missing reads 0,0,0,1: the fourth value is therefore stored the other way round, and other things with car paint stay whole.
- A part that came off is cut out in the shader by its place on the car. What is behind it is drawn by `Bodywork.bay()`.

## Garages and cars that are kept

- What was done to a car is `v.tune` (numbers, `plain()`); `v.own` is its number in `garage.cars`. Both go where `harm` goes: when the player gets in, gets out, or a parked car becomes traffic. Only the player's own model shows them.
- Ask `tuned(HANDLING[type],v.tune)` how a car drives, never `HANDLING` alone, and `tough()` how hard a blow is.
- A kept car is saved under `human-imposter-cars-v1`, separately from the world, and cannot be lost: `keep()` remembers its state, `call()` makes it anew at a kerb (`E.placeCar()`).
- While the panel is open the game is paused and `driving` turns the camera round the car. Only add choices at the end of a list: saves hold the index.
- A new colour ends a chase (`shake()`), but not while somebody is watching.

## Cars up close

- Windows are opaque geometry: `lookInside()` follows the line of sight through the glass and finds seats, dashboard, steering wheel, people, and beyond them the surroundings from `Probe`. There is nothing to move or hide, and the picture's alpha stays alone.
- `cabin()` takes its measures from `VEHICLES`; types without a `roof` keep dark glass. Where the seats stand is `SEAT`, and again in `Bodywork.cabin()`, which draws real ones once a window is gone: change both together.
- Who sits in a car is `aSit` for traffic and `userData.sit` for the player's model: 0 nobody, 1 to 2 the driver, from 1.95 on with a passenger; the fraction chooses what they look like.
- `mats.cglass` and `mats.carPaint` also cover other things (the ship, trains). Only geometry with the attributes from `fit()` gets a cabin or seams.
- Copies of a material lose `onBeforeCompile`: call `lookInside()` or `coat()` on the copy, as `makeCarModel()` does.
- Lamps of cars are cut out of the body's surface by `lens()` in `models.js`, so they fit any nose.

## Bicycles

- Bikes in the racks are entries of the `Bike rack` part (`ch.bikes`); a taken one has `off` set and stays gone until the next visit. Loose ones are in `bikes.loose`. None of it is saved.
- `move()` asks `bikes.push()` how far to go and then moves the player like somebody on foot, so walls, kerbs, stairs and gaps just work. `bikes.moved()` takes away the speed that a wall stopped.
- The player is seen from behind while riding; `bikes.rider` is a person outside `life.people` who is only drawn.
- Cyclists have `p.bike` and the activity `cycle`; `Bikes.cycle()` moves them along `lap()`, between parked cars and traffic, always round the same block. `Life.step()` does nothing else with them until they are knocked out.
- In the pose `cycle`, `t` is the angle of the pedals (`p.crank`), not time. `p.roll` leans a whole body to the side.
- Moving the player elsewhere must call `bikes.drop()` first, as with `rides.drop()`.

## Motorbikes

- They are bicycles with a `kind` (`bikes.on.kind`, `loose`, `p.bike.kind`): taking, leaving, `drop()` and residents on scooters are shared. `Bikes.drive()` and `rolled()` replace `push()` and `moved()`.
- They move like somebody on foot, so walls, kerbs and stairs just work. `animate()` makes more and smaller steps when they are fast, or they would pass through walls.
- Above `FALL` something solid throws the rider off (`fall()`), which costs health. Whatever else should do so calls it too.
- Parked ones (`ch.motos`) follow from the block's place, are not parts and are not saved.

## Petrol, mud and the car wash

- A petrol station is a strip of the kind `fuel` in `plan.js`: some strips became one by their own number, so the others stay what they were. `fuel: 1` in the world save means it knows them. The northern or western block builds all of it (`ch.station`); the other one only calls `keep()`.
- `v.care` holds `fuel` (0 to 1) and `mud` (-1 just washed, 0 as most cars, 1 all over). It goes wherever `harm` and `tune` go, except that a car kept in a garage comes back full and clean. Ask `upkeep.of(v)`: it makes the numbers for a car that has none.
- An empty tank never stops a car (`power()`), and types without an entry in `TANK` never run dry. Keep it a small errand.
- Mud and foam are drawn by `coat()` from `userData.muck` of the player's model. While `upkeep.busy`, `move()` takes no steering.
- The brushes are plain meshes in the block's group; pumps, walls and roof are parts. A pump that is shot twice, or blown up, goes off through `detonate()`.

## Taxis, trams and buses

- A ride is `rides.on` with `paid` (the type of car), so whatever asks `Rides` works: moving, hiding, taking the player elsewhere. `transit.on` is that ride, or null. `rides.drop()` calls `gone()`.
- Cars that stop for people have a `call` (`how`: `taxi` waits for the player, `stop` lets people on and off, `there` is the end of a ride) besides `park`. `halt()` sets it, `go()` ends it. While they stand they have `stop`, and others drive round them.
- From inside, the car itself is not drawn (`inside`); `cab()` builds the cabin once per type, in the car's own metres, and `place()` moves it with everybody in it after the traffic has moved and before people are drawn. C shows the car from outside.
- A tram is a car of the type `tram`: it never turns, moves over or gives up. Its streets are `tramLine()` in `ground.js`; no block may be joined across one. `streets: 2` in the world save means it knows that.
- With `#dev` no tram or bus comes by itself (`calm`); `transit.tram(line, dir, x, true)` makes one.
