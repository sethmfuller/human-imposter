# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project shape

Human Imposter (formerly Sunbreak City) is a static ES-module browser game: an infinite, procedurally generated city sandbox built on Three.js (WebGL). The runtime source is the checked-in `dist/` directory. It is **not** build output: edit those files directly.

- `dist/game.js`: the core (world generation, chunk streaming, collision, controls, player driving, lifts, destruction/repair, clock and weather, UI wiring, animation loop). Lines are dense and long, so find code with `grep -n "function name(" dist/game.js` instead of paging through it.
- `dist/render/gfx.js`: procedural materials, `Atmosphere` (sun, sky and environment by hour) and `Post` (ambient occlusion, bloom, tone mapping; quality `auto`/`low`/`high`).
- `dist/render/nightlights.js`: the city after dark. `light()`, `choose()` and `carLights()` (pure: what shines, and which lights are drawn) and `NightLights` (lights the finished picture from its depth).
- `dist/world/storm.js`: weather. `WEATHER` (the kinds, how long each lasts and what follows it), `wet()`, `sight()`, `Forecast`, `flash()`, `thunderAfter()` and `bolt()` (pure: when it rains, and lightning) and `Storm` (drops, splashes, clouds closing, lightning).
- `dist/render/haze.js`: mist and haze. `mist()` and `glow()` (pure: how much, by hour, sun and weather) and `HAZE` (GLSL for the last step of the picture).
- `dist/buildings/neon.js`: neon signs of the shops. `NEON` (picture, word and colour per use), `strokes()`, `design()`, `burning()` and `hang()` (pure: the tubes of a sign, when it is lit, where it goes) and `Neon`.
- `dist/world/air.js`: what moves in the air of the streets. `steaming()`, `pressure()` and `shed()` (pure: which manholes steam and how much, where leaves land) and `Air` (steam, falling and fallen leaves).
- `dist/world/pigeons.js`: pigeons in parks and on street corners. `flocks()`, `startle()` and `steer()` (pure: where they gather, how close somebody may come, turning in the air), `pigeonGeometry()` and `Pigeons` (pecking, taking off, circling, landing).
- `dist/world/wear.js`: what years of traffic do to streets. `across()` (pure: where on a street a place is), `ROAD` and `PAVE` (GLSL for asphalt and pavement) and `worn()` (chipped paint).
- `dist/world/water.js`: rivers and pools. `sheet()` (pure: a grid that knows how deep the water is), `sheetGeometry()`, `waterMaterial()` and `WAKES` (where the boats are).
- `dist/world/skyline.js`: the city beyond the loaded blocks. `boxes()` and `ring()` (pure) and `Skyline`.
- `dist/render/scans.js`: photographed surfaces, loaded before the city is built. `SURFACES` (names, and the metres one picture covers), `files()` (pure) and `loadScans()`. The pictures in `dist/assets/surfaces/` are made by `tools/pack_surfaces.py` from Poly Haven's (CC0).
- `dist/render/probe.js`: `Probe`, pictures of the surroundings that cars, glass and polished stone reflect.
- `dist/world/grass.js`: blades of grass near the camera. `patches()` and `minus()` (pure) and `Grass`.
- `dist/render/swift.js`: speed. `casts()` (pure: which pieces are worth drawing into the shadow map), `sortCasters()`, `limitShadow()`, and `prepare()`, which compiles shaders ahead.
- `dist/buildings/masonry.js`: carved pieces for façades and roofs (`m_crown`, `m_sill`, `m_bracket`, `m_fan`…), each one unit in size like the box it replaces.
- `dist/people/wardrobe.js`: what modelled residents wear. `KITS` (uniforms), `casual()` (pure: clothes on days off), the shader that sews both, and `gear()` (hats, badges, belts, glasses).
- `dist/vehicles/models.js`: vehicle, foliage and people geometry, and what is held in the hands: the pistol (`pistolGeometry()`, shared by the player and the wardens), `machineGunGeometry()`, `bazookaGeometry()`, and the hands themselves (`gripGeometry()`, `foreGeometry()`, `fistGeometry()`, `packHandGeometry()`). All guns share the pistol's grip and the same fore-end, so the same two hands fit them. Vehicles face -z, people face +z.
- `dist/buildings/purposes.js`: building uses (`USES`), the mix per district (`MIX`), opening hours, furniture (`ITEMS`) and `furnish()`.
- `dist/buildings/rooms.js`: ceilings, mouldings, panelling, curtains, floors and lamps of rooms. `THEMES` (one per floor plan), `theme()`, `lines()` and `panel()` (pure) and `dressRoom()`.
- `dist/buildings/homes.js`: what makes a home look lived in. `HOMES` (floor plans people live in), `HOME_ITEMS` (fireplace, island, shower, pictures, shelves…), `wallsOf()` and `covers()` (pure: which inner walls a room has, what hangs in a window) and `livedIn()`.
- `dist/buildings/hearth.js`: fire behind a fireplace. `tongue()` (pure: how high the flames stand) and `hearthMaterial()`.
- `dist/buildings/upholstery.js`: soft and turned shapes for furniture (`f_cushion`, `f_pillow`, `f_shade`, `f_tub`…), one unit in size. `puff()` and `tiny()` are pure (`tiny()`: a stream of numbers for looks only).
- `dist/buildings/art.js`: paintings. `PICTURES` (title and label, in the order of the sheet), `hue()`, `which()` and `crop()` (pure: which picture a canvas shows, packed in its colour) and `artMaterial()`. The sheet in `dist/assets/art/` is painted by `tools/paint_pictures.py` (numpy and Pillow).
- `dist/buildings/museum.js`: the museum's exhibition. `RELICS`, `spine()` and `reading()` (pure), `MUSEUM_ITEMS`, `canvas()` (a framed picture on any wall), `curate()` (hangs and places everything) and `Labels` (reading with E).
- `dist/buildings/film.js`: screens, X-rays, posters and boards of notes. `beat()`, `show()` and `shown()` (pure) and `filmMaterial()`.
- `dist/buildings/offices.js`: lobbies and office floors. `working()` (pure: what is on a computer), `officeChair()`, `clutter()`, `OFFICE_ITEMS` and `workplace()`.
- `dist/buildings/civic.js`: schools and police stations. `classrooms()` (pure: where they are), `CIVIC_ITEMS`, `furnishSchool()` and `furnishPolice()`.
- `dist/buildings/hotel.js`: hotels. `chambers()` (pure: where the guest rooms are), `HOTEL_ITEMS` and `furnishHotel()`.
- `dist/buildings/clinic.js`: hospitals. `treat()` (pure), `hospitalBed()`, `CLINIC_ITEMS`, `equip()` (operating theatre, scanner, beds) and `FirstAid` (cabinets that heal the player).
- `dist/buildings/aquarium.js`: the sea behind the glass of aquariums. `pane()` (pure: what a pane shows, packed in its colour) and `aquaMaterial()`.
- `dist/player/weapons.js`: what the player carries. `Supply` (pure charge count), `Arsenal` (pure: bought guns and their ammunition) and `Weapons` (fists, pistol, machine gun, bazooka, charges, explosions, what is drawn in the hands).
- `dist/player/store.js`: weapons stores. `GOODS`, `refusal()` and `buy()` (pure: what is sold, and when it cannot be bought) and `Store` (the counter and its panel).
- `dist/player/heist.js`: money. `Wallet` (pure), `fortify()` (the vault in every bank), `buildSafe()` (the player's safe) and `Heist` (cracking, taking, depositing, cameras, alarm).
- `dist/player/caper.js`: robbing a bank with a plan. `SIGHTS`, `WAYS`, `CREW`, `ready()`, `minutes()`, `settle()` and `stars()` (pure) and `Caper` (looking it over, the crew, the way out, the page on the phone).
- `dist/people/pursuit.js`: what can hurt the player. `Health`, `route()`, `impact()` and `aimChance()` (pure) and `Pursuit` (wardens' gunfire, police cars, patrols, traffic hitting the player).
- `dist/people/crew.js`: the Housekeepers' repair crew. `Schedule`, `order()` and `directions()` (pure) and `Crew` (truck, workers, flying pieces).
- `dist/people/relief.js`: new wardens for empty posts. `Roster` (pure: who is missing where, and when somebody sets out) and `Relief` (the troop carrier, climbing out).
- `dist/player/toss.js`: small things to pick up and throw. `KINDS`, `kindOf()`, `sort()`, `force()`, `speed()`, `outcome()` and `arc()` (pure), `litter()` (bottles and cans on the street) and `Toss` (taking, aiming, throwing, breaking, hitting).
- `dist/vehicles/ride.js`: riding along with traffic. `reach()`, `inBed()`, `overSide()`, `atDoors()` and `intoHold()` (pure) and `Rides` (climbing on, being carried, hopping off, being out of sight).
- `dist/vehicles/drivers.js`: people at the wheel. `TEMPERS`, `temper()`, `room()`, `mayPass()`, `slots()` and `quarrel()` (pure: how somebody drives, and when they may overtake) and `Drivers` (overtaking, parking, pulling out, stopping in the second row, the horn, bumps and arguments).
- `dist/people/services.js`: ambulances and tow trucks. `trail()`, `order()`, `deck()` and `hoist()` (pure: carrying behind somebody, whom to fetch first, where a car stands on the truck) and `Services` (calls, the stretcher, the winch).
- `dist/people/onlookers.js`: what people do when something has happened. `EVENTFUL`, `ring()`, `parts()`, `aside()` and `SAYS` (pure: what is worth looking at, where they stand, who does what, how they make way) and `Onlookers`.
- `dist/audio/voices.js`: what residents sound like. `translate()`, `alien()`, `syllables()`, `voiceOf()`, `prosody()` and `mouth()` (pure: their language, a voice for everybody, when each syllable sounds, how far the mouth is open), `Voices` (who speaks, and from where) and `sing()` (makes it heard, also offline).
- `dist/vehicles/coach.js`: what a car looks like up close. `cabin()` and `panels()` (pure: the room behind the windows, and the seams), `fit()` (hands both to the shaders), `lookInside()` (the cabin behind the glass) and `coat()` (seams, metal flakes, road dirt).
- `dist/vehicles/drive.js`: the player's car. `HANDLING` (per type), `drive()`, `gears()`, `slide()`, `across()` and `scrape()` (pure), `rig()` (turning wheels, brake lamps) and `Driving` (camera, lean, tire marks, smoke).
- `dist/player/stride.js`: moving on foot (pure): `glide()` (getting up to speed), `Leap` (forgiving jumps) and `Eyes` (soft kerbs, landings, sidesteps).
- `dist/vehicles/bike.js`: bicycles. `pedal()`, `steer()`, `lap()` and `legs()` (pure) and `Bikes` (taking one, riding it, residents who ride round their block).
- `dist/audio/tunes.js`: songs nobody recorded. `STYLES`, `compose()`, `chord()` and `bar()` (pure: the notes of a song, bar by bar) and `Band` (plays them with oscillators and noise, also offline).
- `dist/sports/race.js`: street races. `EVENTS`, `meet()`, `circuit()`, `track()`, `spot()`, `lane()`, `pace()` and `standing()` (pure: where races begin, which way they go, the line on the road, how the others drive) and `Race` (the others, the gates).
- `dist/sports/hoops.js`: basketball. `lob()`, `need()`, `fly()` and `Word` (pure: the throw, the ball with ring and board, the game HUMAN) and `Hoops`.
- `dist/sports/angling.js`: fishing. `FISH`, `wait()`, `catchOf()`, `tug()`, `reel()` and `jettyAt()` (pure), `buildJetty()` (called by `valley.js`) and `Angling` (rod, float, line, what was caught).
- `dist/sports/arcade.js`: the machines in arcades: `Queue`, `Crossing`, `Windows` (whole games without DOM, but for `draw()`), `MACHINES`, `scores()` and `machine()` (which game a cabinet has).
- `dist/sports/sports.js`: `Sports` joins those four: what is near, the panel, the display while playing, records, the page on the phone. `book()` and `reward()` are pure.
- `dist/player/business.js`: shops the player owns. `TRADES`, `PRICES`, `EXTRAS`, `ASKS`, `forSale()`, `pull()`, `profit()`, `load()`, `worth()`, `tidy()`, `hour()` and `stars()` (pure: what a shop costs, sells and leaves) and `Business` (the board beside the door, the books, the page on the phone, fetching loads).
- `dist/player/look.js`: the player's own look. `SKINS`, `HAIR`, `TOPS`…, `START`, `DRESSED` (what a disguise looks like), `tidy()`, `pieces()` and `Look` (pure: what is worn, owned and what it costs) and `Wardrobe` (the panel; embassy, clothing stores, barbers).
- `dist/people/human.js`: `Human`, the player's body: a `Resident` put together from the pieces in `dist/assets/you/`. `HUMAN` (joints), `readPiece()` (pure), the shaders of skin, hair and cloth, `wearables()` (hats, glasses). The pieces are sculpted by `tools/sculpt_human.py` (numpy).
- `dist/player/outside.js`: the player seen from behind (key Y). `facing()`, `backwards()` and `room()` (pure) and `Outside` (camera, pose, mirror).
- `dist/audio/radio.js`: the car radio. `STATIONS`, `playlist()`, `onAir()`, `tuneTo()`, `news()` and `shade()` (pure: who sends what when, the bulletin, what a colour is called) and `Radio` (key R in a car).
- `dist/vehicles/moto.js`: motorbikes. `MOTOS` (scooter, road bike, trail bike), `throttle()`, `swing()`, `lean()`, `rear()`, `leap()`, `thrown()` and `stands()` (pure: speed, curves, front wheel up, leaving the ground, falling off, where they stand), `motoGeometry()`, `Fleet` (draws them) and `park()`.
- `dist/vehicles/physics.js`: what tumbles. `contact()`, `closing()`, `ease()` and `lanePose()` (pure) and `Physics` (rubble, cars out of control, what they fall on).
- `dist/vendor/rapier/`: the Rapier physics engine, unmodified `@dimforge/rapier3d-compat` v0.21.0 (`rapier.mjs` renamed to `rapier.js`, source map comment removed). Only `physics.js` imports it, once the game runs.
- `dist/vehicles/bodywork.js`: what bullets do to cars. `panes()`, `paneOf()`, `wheels()`, `wheelAt()`, `lean()` and `limp()` (pure) and `Bodywork` (the exact hit, broken windows, flat tires, bullet holes, the cabin behind the glass).
- `dist/vehicles/dents.js`: dents and lost parts. `span()`, `where()`, `bash()`, `crush()`, `lamps()` and `engine()` (pure: where metal gives, what comes off, what still works), `measure()` and `dented()` (the same in the shaders).
- `dist/vehicles/tuning.js`: garages and the player's cars. `PAINT`, `RIMS`, `STAGES`, `bill()`, `tuned()`, `worth()` and `packCar()` (pure), `finery()` (stripes, finish and wheels in the shader) and `Garage` (the workshop's panel, cars that are kept, the page on the phone).
- `dist/buildings/glass.js`: `paneHit()` (which pane a bullet meets) and `Shards` (the pieces falling out of the frame).
- `dist/audio/audio.js`: `Sounds`, the recorded effects and background loops, with their volumes, and `Motor`, the recorded engine and tires of the player's car, whose pitch follows the speed. `sound()` in `game.js` plays these and falls back to its generated cues. Files are cut from the raw library (`assets/sounds/`, not in git) by `tools/pack_sounds.py`; the safe, bullets on metal and the bursting tire are computed by `tools/make_sounds.py`, which needs no library.
- `dist/audio/acoustics.js`: where a sound is. `ROOMS`, `STEPS`, `UNDER`, `space()`, `through()`, `side()`, `impulse()` and `top()` (pure: how places answer, what walls let through, what a floor sounds like) and `Acoustics` (echo, muffling, left and right, footsteps).
- `dist/people/reach.js`: hands that touch things. `clasp()`, `along()`, `sip()` and `tableOf()` (pure: how firmly a hand holds, the place on a railing, when a cup is at the mouth, how high a table is) and `Hands` (doors, railings, tables, cups, handlebars).
- `dist/people/faces.js`: what a face shows. `MIENS`, `mien()`, `blend()`, `gaze()`, `saccade()` and `lips()` (pure: expressions and who has which, moving from one to another, where eyes look, their small jumps, the shape of the mouth for a vowel) and `Faces` (who looks at whom).
- `dist/people/builds.js`: what bodies are like (pure). `build()` (belly, chest, hips, limbs, height, age, a stick), `aged()`, `skips()`, `carry()` (the pose of old and young), `SHAPE` and `AGE` (GLSL: the surface of the figure, and lines on the skin).
- `dist/people/children.js`: children out and about. `flight()`, `pursue()`, `caught()` and `beside()` (pure: tag, and walking beside a grown-up) and `Children` (hand in hand, prams, games of tag, drawing sticks and prams).
- `dist/people/talk.js`: residents who talk to each other. `CHATS`, `TIPS`, `dialogue()` and `seconds()` (pure: what they say, and which line gives something away) and `Talk` (finds two near each other, subtitles, what the player learns, the envelope).
- `dist/story/detective.js`: inspectors. `GRAVE`, `TRAITS`, `traits()`, `recall()`, `likeness()`, `words()` and `Case` (pure: which deeds are looked into, what witnesses remember, how much somebody looks like the sketch, how a case goes cold) and `Detective` (sends the inspector, asks, draws, hangs the sketch on lamp posts, waits where the player likes to be).
- `dist/world/scars.js`: holes, soot and things that go over. `matter()`, `MATTER`, `room()`, `topples()`, `kick()`, `paint()`, `HEAVY` and `STREET` (pure: what a surface is made of and what a bullet does to it, when something tips, how heavy it is) and `Scars` (marks, flying chips, hydrants that spout, what cars and runners knock over).
- `dist/vehicles/fuel.js`: what a car needs. `TANK`, `burn()`, `power()`, `dirt()`, `muddy()`, `start()`, `brushes()` and `pumpAt()` (pure: petrol, mud, how high the brush hangs, which pump somebody stands at), `station()` (builds a petrol station) and `Upkeep` (filling up, the car wash, leaking pumps, the gauge).
- `dist/player/flat.js`: a flat of the player's own. `GOODS`, `NEEDS`, `ASKS`, `plan()`, `fits()`, `snap()`, `start()`, `judge()`, `stars()` and `tidy()` (pure: what is sold, the rooms, what fits where, what a guest thinks) and `Flat` (the board, building the floor, carrying furniture, guests, the page on the phone).
- `dist/player/vigor.js`: food, sleep and fitness. `MEALS`, `SNACKS`, `TRAITS`, `breath()`, `steady()`, `mends()`, `reach()`, `swing()`, `beat()`, `gain()` and `wakeAt()` (pure: what is served, what can be trained and what it is good for, how long somebody sleeps) and `Vigor` (tables, machines, beds, the breath bar, the page on the phone).
- `dist/vehicles/transit.js`: taxis, trams and buses with the player as a passenger. `FARE`, `fare()`, `route()`, `dropAt()`, `nextStop()` and `stopName()` (pure: what a ride costs, the way there, where a taxi or tram stops), `Transit` (hailing, stops, the cabin seen from inside, passengers, the page on the phone) and `buildTram()` (rails, wire, poles, stops).
- `dist/story/events.js`: what is on in the city: a street market, a parade, a run, football. `EVENTS`, `STALLS`, `FLOATS`, `SIGNS`, `programme()`, `week()`, `venue()`, `along()`, `shopper()`, `line()`, `field()`, `ran()`, `places()` and `medal()` (pure: which day has which, where it finds room, who walks or runs where) and `Fest` (closed streets, stalls, floats, the band, taking part, the page on the phone).
- `dist/sports/football.js`: a match. `Match`, `kick()`, `roll()` and `clockOf()` (pure: seven against seven, the ball, the clock), `seatGeometry()` and `Football` (players, spectators, scoreboards, the ball for the player's own feet).
- `dist/world/stadium.js`: Sunbreak Field on blocks 3,-1 to 4,0, hand-made and the same in every world. `inStadium()`, `stadiumLayout()`, `standAt()`, `letters()` and `seats()` (pure: the layout, how high the rows are, the word in the seats) and `buildStadium()`.
- `dist/world/seasons.js`: the year (pure): `YEAR` (days), `SEASONS`, `yearDay()`, `seasonOf()`, `trees()` (how far leaves have turned, fallen, budded), `degrees()`, `freezing()`, `sunHour()` (short winter days), `Ground` (snow that settles, ruts, slush, melting), `plough()` and `cleared()` (where the plough has been).
- `dist/world/snow.js`: what seasons look like. `SNOW` (the numbers all materials share), `snowShaders()` (snow on everything open to the sky), `snowKinds()`, `twigs()` and `Winter` (temperature, footprints, snowmen, coats, breath, the snow plough, snowballs).
- `dist/world/change.js`: a city that changes (pure). `SHOPS`, `BUILT`, `shopOn()`, `siteOn()` (what a shop or a plot is on a day), `evolve()` (changes a building of a layout), `signature()`, `news()` and `rehire()` (what those who work there do then).
- `dist/world/sites.js`: building sites. `well()` and `flight()` (pure: the opening for the stairs, the steps), `frame()`, `scaffold()`, `farSite()`, `shopfront()` (papered windows, banners, flags) and `Sites` (cranes, diggers, builders).
- `dist/world/posters.js`: posters, billboards, pillars. `bill()` (pure: what hangs on a sheet on a day), `print()` (paints all sheets into one picture), `poster()`, `posterMaterial()` and `hangPosters()`.
- `dist/world/lie.js`: the lie of the land: streets that bend. `Lie` (pure: `node()`, how far a crossing is moved; `at()`, `back()`, `look()`, `turn()`, `ray()`), `strain()`, `lieShaders()`, `lieOwn()`, `bend` (camera and lights while a picture is drawn) and `seen()` (where to put a mark on the screen).
- `dist/world/avenue.js`: boulevards that cut across a block, and roundabouts. `swerve()`, `ringWay()`, `cutWay()`, `along()`, `clear()`, `lane()` and `zebra()` (pure: how cars get through, who gives way, where people cross), `buildCut()` and `buildRing()`.
- `dist/world/slope.js`: rolling ground (pure, no Three.js). `Slope` (`node()`: how high a crossing is; `land()`, `terraces()`, `field()`, `up()`, `grade()`), `climb()`, `deep()` and `walls()` (where a terrace needs a retaining wall).
- `dist/world/freeway.js`: the elevated highway (pure, no Three.js). `freeLine()`, `freeRow()`, `exitLine()`, `rampOf()` (where it runs, which blocks have ramps), `PATH`, `along()`, `onRamp()` (the way down), `freeSolids()`, `upOn()`, `nextExit()` and `follow()` (how drivers keep their distance).
- `dist/world/overpass.js`: what the highway looks like and who drives on it. `buildHighway()` (deck, walls, pillars, ramps, signs, what goes on underneath) and `Freeway` (traffic, exits, where police cars come from).
- `dist/audio/music.js`: the songs. `lay()` and `loud()` (pure: when each song of a set plays, and how loud) and `Music`. A set is every song in `SONGS`, blended over `BLEND` seconds, then `REST` seconds of silence. Pausing and chases hold it (a chase has its own loop in `ambient()`). The MP3s in `dist/assets/music/` are made from `assets/music/` by `tools/pack_music.py`, which makes them equally loud; the recordings stop abruptly, so all fades happen here.
- `dist/ui/hud.js`: the display while playing. `tidy()`, `visible()` (when a part is shown), `bearing()`, `rim()`, `pick()`, `sector()`, `arc()`, `Feed`, `roll()`, `reach()` and `hint()` (pure) and `Hud` (radar, wheel of tools, messages, banners, threats). Its styles are in `dist/hud.css`.
- `dist/ui/photo.js`: photo mode (P). `review()` and `keep()` (pure) and `Photos` (who is in the picture, taking it, the notebook's pages). Pictures are saved under `human-imposter-photos-v1`. While it is open, `body.photo` hides the interface and tools do nothing; anything a picture shows counts as recorded (`Infiltration.noted()`).
- `dist/ui/title.js`: the title page. `SHOTS`, `glide()` and `standing()` (pure: the camera's way, and how far the player is) and `Title`.
- `dist/ui/wiki.js`: what the game wiki says: `SHELVES`, `ARTICLES`, `find()`, `links()` and `plain()`. Data only; numbers come from the game's own tables.
- `dist/ui/guide.js`: the wiki on the screen. `parse()` and `pieces()` (pure) and `Guide` (shelves, articles, search, the way back).
- `dist/ui/menu.js`: the pause menu. `Menu` shows one view of `#menu` at a time (`main`, `controls`, `settings`, `game`), handles Back, arrow keys and tabs, and asks twice before what cannot be undone (`confirm()`). Keep `main` a short list: a new setting goes in a view, a new key in one of the three tabs, and what E does near something is said by the hint there, not here.
- `dist/player/disguise.js`: what the player pretends to be (pure): `OUTFITS`, `excused()`, `Disguise` (clothes, forged papers, envelopes, improvements of the embassy) and `gossip()`.
- `dist/player/hide.js`: hiding places. `rounds()` (pure) and `Hide` (climbing in, wardens looking inside).
- `dist/player/jobs.js`: undercover jobs. `pour()`, `punctual()`, `due()` and `WAGES` (pure) and `Jobs` (a café shift, the bus route, delivery rounds, their panel).
- `dist/player/climb.js`: fire escapes. `fits()`, `sites()`, `climbTo()` and `thud()` (pure), `buildEscape()` and `Climb`.
- `dist/story/lessons.js`: the first minutes. `LESSONS`, `pick()` and `ease()` (pure) and `Lessons` (which one is shown).
- `dist/buildings/embassy.js`: the player's hub, a hand-made building that is the same in every world. Tables for walls, rooms, furniture, shells and pavilions.
- `dist/buildings/cityhall.js`: City Hall on block 0,1, hand-made and the same in every world. Tables for walls, rooms, furniture, places to be, council sessions and the mayor's places; `Clock` turns the hands on the tower.
- `dist/people/address.js`: the mayor's daily speech. `SPEECHES`, `moment()` and `assembling()` (pure) and `Address` (lectern, crowd, applause, subtitles, bell).
- `dist/world/estate.js`: the hill the embassy stands on (pure, no Three.js): where it is, the height of the ground, the driveway, and which streets it interrupts.
- `dist/world/ground.js`: what is solid, everywhere (pure, no Three.js): streets, the hill, river valleys with their winding road, tunnel and bridges, and the subway with its timetable. `street()` here says which streets exist.
- `dist/world/plan.js`: the plan of the city (pure). `Plan` (which streets were never built, what lies there), `arrange()` (houses on their plot), `yards()` (open corners), `hill()`, `rise()` and `climbAt()` (parks that are hills).
- `dist/world/quarter.js`: what that looks like. `between()` (strips where a street is missing), `yard()`, `buildHill()` and `strideAt()` (how high residents stand there).
- `dist/world/valley.js`: what the valleys look like (`buildValley()`) and `Valley` (boats, traffic on the winding road).
- `dist/world/subway.js`: `buildEntrance()` (the square with the stairs), `berth()`, `aboardX()` and `doorway()` (pure: where soldiers stand on a train and get in) and `Subway` (stations, tunnels, trains, passengers).
- `dist/buildings/basement.js`: what is under the embassy. `call()` (pure: when the lift goes) and `Basement` (the odd book, the lift in the office floor, the chamber, the console, the columns of light).
- `dist/invasion/soldier.js`: `soldierGeometry()`: the simple armour, worn only while the models are missing, and the rifle.
- `dist/invasion/squad.js`: what soldiers do. `slot()`, `inLine()`, `stepAside()`, `choose()` and `rival()` (pure) and `Squad` (orders of each squad, following, fighting, radio, the panel).
- `dist/invasion/teams.js`: the four squads (pure): `TEAMS` (leader, size, health, weapons, colour), `missing()` (whom the beam brings), `place()` and `clearOf()` (when a rocket may be fired).
- `dist/invasion/leaders.js`: `Leaders`: the leaders lost in the city (`PLACES`), and finding them.
- `dist/invasion/command.js`: the command view. `ground()`, `middle()` and `apart()` (pure) and `Command` (camera, marks, clicks).
- `dist/invasion/capture.js`: soldiers who go down. `Army` (who is in prison or dead, saved), `chances()`, `raid()` and `nearest()` (pure) and `Capture` (wounds, arrests, the armoured wagon, prisoners, rescues).
- `dist/invasion/campaign.js`: `Campaign` (pure, saved): how far the war is: `phase`, what was stolen or sabotaged (`PLANS`), places taken, the reserve.
- `dist/buildings/base.js`: Camp Cordial on blocks -1,-5 to 1,-5, hand-made and the same in every world. `zone()` (pure) and `Base` (what can be done there, trespassing, the general).
- `dist/invasion/shield.js`: `Shield`, the dome over the city and how it falls.
- `dist/invasion/war.js`: the invasion. `PLACES`, `guards()`, `armour()`, `chance()`, `assault()`, `repel()` and `standing()` (pure) and `War` (defenders, tanks, landing, squads far away, attacks on what is held, General Vorn, retreat, defeat, victory).
- `dist/invasion/reign.js`: after the victory. `Rule`, `DECREES` and `rebels()` (pure) and `Reign` (the desk, risings, the alien among the troopers, revolt).
- `dist/invasion/flight.js`: the player's ship. `fly()`, `lead()`, `chase()`, `blur()` and `record()` (pure) and `Flight` (boarding, camera, cannon, missiles, tractor beam, fighters, sea of clouds, display).
- `dist/invasion/mothership.js`: what hangs above the clouds. `GATES`, `bend()`, `hits()`, `confine()`, `bump()` and `fire()` (pure) and `Mothership` (emitters, hatch, tunnel, reactor, escape).
- `dist/story/fold.js`: the city folded into a tube at night. `bent()`, `refold()`, `polar()`, `place()` (pure), `bendShaders()` (every material follows) and `Fold` (the evening, crossing over, the golden birds).
- `dist/story/giant.js`: Upper Management, a Bob of 110 metres. `foothold()`, `Strider`, `allowed()`, `visiting()` (pure), `Colossus` (his body) and `Giant` (visits, climbing, riding, stamping).
- `dist/buildings/prison.js`: the prison on block -5,0, hand-made and the same in every world: outer wall, cells, reception, guard room. `CELLS`, `berth()`, `inYard()` and `forbidden()` are pure.
- `dist/world/scenery.js`: what the hill looks like: `Estate` (land, driveway, water, rocks, mist) and `buildGrounds()` (outer wall, gate, trees, lamps).
- `dist/world/forms.js`: curved shapes for both (shells, discs, the great tree, the ship, pinnacles).
- `dist/people/nav.js`: walkable grid and A* pathfinding. `dist/people/poses.js`: activity poses and walk/run cycles.
- `dist/people/life.js`: the `Life` class: people, jobs, routines, dialogue, dogs, traffic and signals.
- `dist/people/census.js`: the permanent residents. `settle()` (pure: who lives and works where, families, friends, grudges), `dayOf()`, `doing()`, `dressed()` (pure: somebody's day), `JOBS` and `shifts()` (who works in which building) and `Census` (one quarter of 6×6 blocks at a time).
- `dist/people/bonds.js`: what residents think of the player. `mood()`, `travels()` (pure: how news spreads) and `Bonds` (pure, saved).
- `dist/people/trade.js`: what the shops have. `GOODS`, `KEY` (whom a shop cannot do without), `bare()`, `short()` and `Ledger` (pure, saved).
- `dist/people/chatter.js`: what residents say about themselves and each other. `says()` and `about()` (pure).
- `dist/people/town.js`: `Town` connects those four to the running game: where everybody should be, going there, being served, hospital, shelves, delivery vans.
- `dist/story/fire.js`: buildings that burn. `risky()`, `burn()`, `Blaze` and `lob()` (pure: where fires start, how they grow, where water lands) and `Fire` (flames, smoke and soot, the brigade, onlookers, somebody trapped, the player's hose).
- `dist/ui/paper.js`: the newspaper. `STORIES`, `SMALL`, `merge()`, `edition()` and `lines()` (pure: what is printed) and `Paper` (what happened, photographs, the sheet, the headline boards).
- `dist/ui/feed.js`: what residents post on Blink (pure). `SAID` (per kind of news), `DAILY`, `CAPTIONS`, `feed()`, `won()` and `captions()`.
- `dist/ui/phone.js`: the phone. `trace()` (the way along the streets), `bearing()` and `Diary` (pure: the player's posts and followers), `Clips` (short films by witnesses) and `Phone` (key N, its apps).
- `dist/people/favours.js`: what residents ask the player to do. `FAVOURS`, `able()`, `offer()`, `words()` and `options()` (pure) and `Favours` (asking, the marker, handing over).
- `dist/people/scenes.js`: what happens in the street. `SCENES`, `fitting()`, `next()`, `deal()` and `directions()` (pure) and `Scenes` (finding room and passers-by, acting it out, what comes of it).
- `dist/people/ragdoll.js`: bodies that fall by their own weight (pure). `Ragdoll` (fifteen points held together by rods: `take()`, `begin()`, `push()`, `update()`, and the matrices `Life.body()` draws from), `blow()` and `speed()` (what a hit does to each point).
- `dist/people/bearing.js`: how people carry themselves between two poses (pure). `manner()` (everybody's own walk), `turning()`, `heading()` (turning before walking), `foot()`, `lifted()` (a leg on a higher step), `weight()` (which leg they stand on) and `Bearing` (leaning into corners, steps while turning, out of breath, the ground under each foot).
- `dist/people/legs.js`: walking on six legs. `Gait` (pure: where feet stand, which may step) and `bend()` (two-bone IK).
- `dist/people/resident.js`: modelled residents, from unrigged meshes in `dist/assets/`. `Model` is one shared design: it builds skin weights at load from a table in `DESIGNS` (`TOURIST`, `SARA`, `WARDEN`, `BOB`, `OFFICIAL`, `TROOPER`, `OKAFOR`). `Resident` is one body in the scene (bones, colours, eyelids, jaw, antenna springs). `Crowd` lends bodies to the nearest people.
- `dist/people/throng.js`: everybody farther away, and the spectators: the same residents, all of one design drawn at once. `level()`, `rest()` and `seatPose()` (pure: which mesh, how often limbs move, what spectators do), `Throng` (people) and `Stands` (the stadium).
- `tools/shoot_guide.mjs`: takes the pictures of the wiki inside the game, into `dist/assets/guide/`.
- `tools/repair_bob.py`: run before packing Bob. The generated mesh had no rear thighs; this rebuilds the rear legs from the front ones. Then pack with `--colours`.
- `tools/pack_resident.py`: turns a generated GLB into the three files the game loads (`name.glb`, `name-mid.glb`, `name-far.glb`). With `--crowd` it makes the two lighter ones for `throng.js` (`name-crowd.glb`, `name-stand.glb`) out of `name-far.glb`.
- `dist/people/culture.js`: story data only: names, skin tones, dialogue, `CUSTOMS`, `MISSIONS` and `missionAt()`.
- `dist/story/infiltration.js`: `Cover` (pure suspicion rules) and `Infiltration` (perception, missions, wardens, notebook, HUD).
- `dist/index.html`: HUD, welcome screen and menu DOM. `dist/style.css`: styles, including the responsive and touch layouts.
- `dist/vendor/three/three.module.min.js` and `dist/vendor/three/three.core.min.js`: Three.js v0.179.1, vendored. `game.js` imports `./three.module.min.js` directly. Don't switch to the npm `three` package (listed in package.json) unless asked.
- `dist/vendor/three/addons/`: unmodified Three.js v0.179.1 add-ons (`GLTFLoader`). They import `three` by name, which the import map in `index.html` points at the bundled copy.
- `server.mjs`: a local-only static server for `dist/`. It binds to 127.0.0.1 and guards against path traversal; keep that behavior.

## Commands

- `npm start`: serves at http://localhost:8000 (`PORT=8080 npm start` for another port). No `npm install` is needed.
- Alternative: `python3 -m http.server 8000 --directory dist`
- `npm run check`: runs `node --check` on every module in `dist/` that we wrote and on `server.mjs`. This checks syntax only.

`npm test` runs the rule tests in `tests/` with Node's test runner; run one with `node --test --test-name-pattern="chase" tests/rules.test.mjs`. `npm run smoke` plays the first minutes in a real browser (`tests/browser/smoke.mjs`); it needs Playwright with Chromium, and also runs on GitHub. Add a step there for a feature that touches the engine. Its first step starts the game without `#dev`, as players do: whatever is `calm` with `#dev` is only seen by that one, so load the page without it too before you call a feature done. There is no linter or build step. To verify a gameplay change, run the server and load the page in a browser. `window.imposter` exposes read-only debug getters (seed, player position, loaded blocks, explored blocks, removed pieces, pending chunks, people, traffic, time). Loading the page with `#dev` also exposes `window.dev`, with teleport (`go`), clock (`time`), weather (`rain`) and engine internals for testing.

## Architecture

### The game wiki: keep it up to date
- **Every feature the player can notice belongs in the wiki, in the same commit.** Write or change its article in `dist/ui/wiki.js`. When a rule changes, search the articles for what they say about it.
- `covers` names what an article explains (`use:bank`, `vehicle:taxi`, `offence:throw`…). `tests/wiki.test.mjs` fails when a building use, vehicle, mission, outfit, article of a shop, squad, place of the invasion, kind of weather, thing to throw or offence has no article. For a new table of that sort, add its line to the test.
- Take numbers from the game's tables (`price()`, `hours()`, `kmh()`), never type them. Give a surprise `spoiler: true`: it is only told on request.
- An article needs a `pic`: a scene of that name in `tools/shoot_guide.mjs` (`node tools/shoot_guide.mjs name`), or the picture of another article in `BORROW`.
- While the wiki is open, `animate()` stops at once. Its keys never reach the game. `#wiki/<id>` in the address opens an article.

### The display
- `E.hud`. A part with the class `fade` is shown while `visible()` says so: after a change (`HOLD` seconds), when it matters, or while Tab is held (`peek`). Call `hud.touch(id)` to show one for a moment. No boxes, no logos, no key lists: a key belongs in a hint, a lesson or the menu.
- Messages go through `notify()`; they queue in `Feed`. What the display shows anyway (the place, the tool in the hands) needs none. Large words are for `banner()`: exposed and mission complete, little else.
- The radar's city is painted by `cityMap()` once in a while, north up, and turned by CSS; `blips()` in `game.js` lists what moves. A mark with `rim` waits at the edge. Letters go into `names`, so that they stay upright.
- `pursuit.hurt(n, why, from)` with a place points at it. `hud.hit()` marks a shot that met somebody.
- While `hud.wheel` is open time runs at a fifth, and `look()` steers the wheel. `canArm()` says when it may open; elsewhere Tab only shows everything.
- `#targetHint` is written through `hud.hint.textContent`; a text that begins with a key and ` · ` gets a key cap.
- `#game[data-hud]` is the mode, `--hs` the size. On touch the radar is at the top, because thumbs need the lower corners.

### Language
- The game has no profanity, no foul language, nothing sexual, and never uses God's name in vain. This holds for every text: dialogue, wiki, names, signs, comments. `tests/town.test.mjs` reads all modules for it; extend the list there rather than working around it.

### The permanent residents
- Everybody in the census (`p.who` on a body in `life.people`) follows from the world seed and has an `id` that never changes. Nothing of the census is saved except who has been replaced after a death. `census.js` has its own random numbers: never use those of the blocks, and never change the order of draws in `settle()`, or everybody becomes somebody else while saved bonds keep their ids.
- `town.want(p)` says where somebody should be now: hospital, an errand, or their day. `Life.think()` asks `town.think(p)` first and only falls back to strolling. `town.live` holds who has a body, so that nobody exists twice; `Life.remove()` clears it.
- `Life.populate()` hands every building with an entry in `JOBS` (`town.runs(b)`) to `town.fill()`. Guards, patients, hotel guests, City Hall and the bases still get anonymous people. While the player is inside, nobody may appear out of thin air: `summon()` lets them come in from the street.
- `Life.person()` draws every number in the same order for the same person, so they look alike in and out of uniform. Add draws at the end, and draw them always.
- A role in `JOBS` must be the `role` of a staff spot in that building, or the person works at any free one. The first role of a shop with goods should be the one in `KEY`; a test checks that every opening hour has somebody.
- `town.fell()` (from `Life.down()`) puts people in hospital, or replaces them if the player ran them over. `Infiltration.event()` calls `town.deed()`: only what was seen spreads.
- Friends are left out of `perceive()`; enemies cause the offence `known` in any clothes.
- Shelves are emptied by `off` on entries of furniture (`WARES` in `town.js`), never by removing parts. The supply chain is worked out once an hour for the quarter the player is in; only a shop the player can see waits for a real van.
- The clock of the town is `day * 24 + hour`. Saved under `human-imposter-town-v1` with the seed; a new world clears it.

### Fires
- `fire.list` holds what burns (`f.b` the building, `f.blaze` its heat). A fire never damages parts: it breaks panes, leaves soot, burns the shop's stock and hurts whoever stands close. It starts by accident (`accident()`, once an hour at most) or after an explosion (`blast()`); with `#dev` never by itself (`fire.calm`).
- `b.burning` keeps people out of a building, and the repair crew waits.
- The engine is ordinary traffic of the type `fire` until it stands; the crew are people with `p.brigade`, moved by `Fire.think()` and `arrived()`. `p.trapped` marks somebody inside who is waiting to be led out.
- Flames, smoke, water and soot are one mesh each, placed by uniforms. They leave the picture's alpha alone. Flames sway slowly and never flicker, for the same reason as lightning.
- While `fire.hose` is set, `useTool()` belongs to the hose.

### The newspaper
- Whatever is news calls `E.paper.log(kind, data, x, z)` (from `Infiltration`: `G.news()`). A new kind needs a line in `STORIES`. Only events are saved (`human-imposter-paper-v1`, with the seed); `edition()` works out the pages from them, the same every time.
- An edition covers the 24 hours before `PRESS`. A story of weight `NEWS` or more brings an extra after `EXTRA` hours.
- `snap()` waits until the player looks at the place and then takes the picture from the canvas, right after a frame (`drawn()`). Only the last few are kept, because they are large.
- The headline boards are drawn only. They stand beside parts named `News stand`.
- `E.sky()` belongs to the folded city. Ask `E.forecast.kind` for the weather.

### The phone
- `E.phone` (`pocket` in `game.js`). The game goes on while it is open; keys go to `phone.key()` first and the mouse is free. Whatever opens a menu or moves the player elsewhere calls `phone.open(false)`.
- `feed()` works out all posts from the newspaper's events, the same every time. A new kind in `STORIES` needs lines in `SAID`; a test checks it. Only the player's own posts are saved (`human-imposter-phone-v1`, with the seed).
- `Clips.film()` looks for a witness with a clear view; `shoot()` draws a few small frames from their eyes just before the picture, and only while a film is being made. `Life.draw()` puts the player's own body last (`life.own`), and `shown()` switches it on for the film alone.
- `phone.mark` is where the player wants to go: it comes first in `aim()`. `bigMap()` draws the map of `mapUpdate()` into any canvas.

### Favours
- One at a time, in `favours.on`, saved under `human-imposter-favours-v1` with the grudges that were settled (`census.peace`). People are kept by their `id` and may be anywhere: `where()` finds their body, or the door of the building they are in.
- A question with `run(i)` in `cover.question` is answered by that function, in free roam too. Use it for new conversations with choices.
- What can be asked must be possible: `able()` decides. A new favour needs an entry in `FAVOURS`, a case there and in `offer()`, and a `step`.

### Street scenes
- One at a time, in `scenes.on` (`happen` in `game.js`), never saved, and with `#dev` never by itself (`calm`). `begin(kind)` starts one.
- The cast are ordinary passers-by with `p.scene` and `p.place` (where to stand, what to do). `Life.think()` and `arrive()` hand them to `Scenes.think()`; `let()` gives them back. Whoever is needed besides comes from out of sight.
- `step` is `come` (they walk there), `wait`, for the bag `run` and `back`, for the wallet `lies` and `have`, then `end`.
- A new scene is an entry in `SCENES` with a `cast` and `cases`; every case needs one way each of `good`, `odd` and `bad`. A test checks it, and that the wiki covers it.
- The car that gives up is ordinary traffic with a calm `bail`; `mend()` puts it back into its lane.

### The title page
- `#welcome` is the title page. While `title.on` is set, the camera follows `SHOTS` and `move()` does nothing. `title.pose` holds the camera still for pictures and tests.
- It begins at the embassy, where the game will start, so that nothing has to load at the first click. `title.streets` makes `desiredChunks()` load the blocks around `CITY` as well; the shots with `stand` are left out until those are there. `E.standAt()` moves the player there meanwhile, because people and traffic exist around the player, and `leave()` brings them back.
- Phones, Low quality and reduced motion stay at the embassy; with reduced motion the camera stands still.
- Blocks seen from there do not count as visited.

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
- `assignUse()` gives each building a use from its own hash stream, so it does not disturb `layout()`'s random sequence. To add a building type, add it to `USES` in `purposes.js` and let it replace a repeated entry in `MIX`. A list of a different length changes the use of every other building in those districts, and with it their saved damage.
- Floors are furnished only near the player (`roomsUpdate()` → `furnishFloor()`). Their part IDs are namespaced `key:r{building}.{floor}.{n}`; saved damage depends on them, so changing furnishing order shifts saved damage.
- Furniture items declare activity spots. `Life` sends people to spots along `nav.js` paths, and each spot's activity names a pose in `poses.js`. A new activity needs a pose.
- `setAlive()` calls `life.dirty(ch)` so paths are rebuilt after damage or repair.
- One game minute passes per real second. The clock (`hour`) drives lighting, opening hours and routines.
- People and vehicles are instanced and are not `part`s: they cannot be damaged piece by piece, only knocked out (`Life.down()`) or, for traffic, removed by an explosion. They only cast shadows on High quality.
- `body()` computes joint matrices once and either draws the simple instanced body or passes them to a `Resident`, so every pose works on both. `Crowd.lend()` gives modelled bodies to the nearest `max` people within `near` metres. Everybody else is drawn by `Throng`, which poses one skeleton per design (`Mannequin`) with the same `trunk()`, `limbs()` and `finish()` and keeps the result as a row in a picture that the shader reads. The simple body is only drawn when files are missing, or for a Bob beyond the limit.
- What is a uniform for a `Resident` (`uShirt`, `uKit`…) is read from a second picture there. A new uniform in `surface()` or `wardrobe.js` that differs from person to person needs a place in `NAMES`, `write()` and the shader of `throng.js`, or the throng does not know it. Hats and glasses are left out, as they are for lent bodies beyond 34 metres.
- Only people with `p.plain` can be modelled. Anyone whose job has a uniform in `DRESS` (police, doctors…) gets it as `p.kit` on the tourist's or Sara's body, never as a Bob; wardens have their own design. Uniforms must stay readable at a glance. `person()` dresses the simple body to match the model.
- A uniform is a branch of `dress()` in `wardrobe.js`: it colours the surface by its place on the standing figure (`vRest`), so it works on all three meshes. What sticks out is in `HATS`, `CHEST` and `HIPS`, measured on the same figure and hung on a bone. A new suit in `SUIT` needs an entry in `KITS` (only add at the end: the shader knows them by number) and a branch; a test checks the first.
- Off duty, `casual(p.seed)` chooses the pattern of the clothes (`p.print`) and something to wear (`p.extra`). Stars keep the model's own clothes.
- The mid and far meshes have no texture. `photograph()` takes front and back pictures of the full model at load, and the shader projects them by rest position.
- Everything specific to one design is in its table: joints, `fit` (where body regions blend), `eye`/`lid`/`jaw`, `paint` (GLSL that recolours by hue and rest-pose height) and optional `shape` (GLSL that moves the surface before skinning; Sara's skirt uses it when she sits). `loose` makes separate pieces of mesh move as one (the warden's baton and radio); `glow` lights the eyes. To add a design, write a table, add it to `DESIGNS`, and set `p.look` (its index) in `person()`.
- Bob (`p.six`) is a businessman with six legs, two long hanging arms and two small forearms, drawn by `Hexapod`, a `Resident`. The trunk follows the usual poses, but feet are planted in the world and step in two groups of three (`Gait`), and hands reach for wherever the simple body's hands are. Feet are pulled in next to walls. `Life.footing()` tells him about ground and walls.
- `Life.six()` turns a person into a Bob. `populate()` prefers offices (`business()`): most office rooms have one, other places few. The simple body has two legs, so `Crowd.lend()` always gives a Bob a modelled one.
- Bob's lighter meshes carry vertex colours (`colours` in the table; square roots of linear light) instead of `photograph()`, because his parts hide each other. His table has its own `skin()` weights; `loose` keeps the rear legs, which are separate pieces, apart from the coat.
- Source models and concept art are in `assets/characters/<name>/`; the game never loads those.
- `Crowd.lend()` serves wardens first, so a chase is never drawn with simple bodies.
- One resident per civilian design (`p.star`, on block 0,0) keeps the model's original colours. `starCheck()` and `starThink()` in `life.js` place them and keep them on their block.
- Doors: `hangDoor()` and `hangShutter()` add moving entries to the `Doorway` and shutter bay parts, in their own `door|…` batches; `poseDoor()` moves them. The player opens them with E (`doorInReach()`); only uses in `AUTOMATIC` open by themselves. Residents open a door when their path leads through it (`headsThrough()`), and never use shutters. Shut doors stop the player in `blocked()` but are left out of `ch.colliders`, so paths go through them. Shut wooden doors and shutters also block `clearLine()`.
- `openAir()` says how much of the outdoors the player hears: 1 outside, and indoors whatever comes through this building's open doors. `ambient()` scales street, rain and traffic by it.
- Outside walls use materials made by `outer()` in `gfx.js` (`stucco`, `brickwall`, `limestone`, `cladding`, `ledge`): `weather()` adds stains, dirt and faded paint by world position, only on faces whose local normal is +z. `facade()` therefore turns every piece so that its +z looks outwards. Use the plain `brick`, `paint` and `concrete` indoors.
- `piece()` in `facade()` takes a geometry as its last argument; use the profiles in `masonry.js` for mouldings instead of plain boxes. Every new pair of geometry and material is another draw call per block. `carved()` gives stone houses trim of their own stone.
- `trimFacade()` adds relief (cornices, corner stones, window surrounds, rain pipes) to existing parts. It must not make parts, draw random numbers or add panes, or saved damage shifts.
- Distant buildings are plain boxes; `farMaterial()` draws storeys and windows on them. Its table `FAR` repeats `OPENING`, `GF` and `FH` from `game.js`: change both together, or buildings change shape as the player comes near.
- In a batch, pieces that cast no shadow worth seeing stand last, and the shadow pass stops before them. `sortCasters()` renumbers `e.index` for this, so never keep an index from before `buildMeshes()`. Panes are counted per part and are not affected.
- Every shader is compiled while the loading screen is up, with the lamps lit and unlit: `samples()` covers all of `mats`, `E.prepare(object)` whatever is made later (modelled residents, before anybody wears them). A new material outside `mats` that is not in the scene at the start should go through it too, or the game stutters at the first look. `renderer.info.programs` shows whether something was missed.
- `lampPool` is a fixed set of point lights that is shown or hidden as a whole. Changing the number of visible lights recompiles every shader.

### The embassy and its hill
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

### The basement and the soldiers
- This is step 1 of the invasion in `docs/INVASION.md`.
- The chamber (`CHAMBER`) and the lift (`LIFT`) are in `ground.js`, like the subway: `walled()`, `seeThrough()` and `hitGround()` have a case for them. What it looks like is a set (`E.newSet()`), not a chunk, and cannot be damaged.
- The podium, the office floor and the land have a hole above the lift; the moving `deck` fills it. `Basement.update()` runs before `move()`, so the lift carries the player.
- Whatever only asks for x and z finds the embassy above. Ask `basement.inside()` too, as `insideBuilding()` does (there it is no building).
- Soldiers are people in `life.people` with `soldier: true` and state `squad`; `Life.step()` hands them to `Squad.step()`. They have no chunk, are never witnesses (`G.people()` leaves them out), and the player's bullets, punches and car do not hurt them; explosions do.
- They wear the models `TROOPER` and `OKAFOR` (class `Trooper` in `resident.js`). Each plate follows one bone and only the cloth between them bends: `plates()` has the weights for both, measured on the trooper; Okafor's heights go through `onTrooper()`, and the coat has its own rule. `Trooper` lays the rifle and then bends both arms to it.
- Designs with `later` are loaded by `Crowd.fetch()`, once the player pulls the odd book. The beam waits for them.
- If a model is missing, `body()` draws the pieces of `ARMOUR`. There the rifle is laid from the right hand to the left (`Life.rifle()`), so a pose only has to bring both hands to it.
- Following: straight if the way is free, else in the player's own steps (`trail`), else over the block's grid. Whoever is far behind or stuck turns up again out of the player's sight (`rejoin()`).
- They never shoot through a friend, and step out of the way when the player holds a gun and they stand in front of it.
- `p.foe` on a warden is the soldier they fight. `Life.hunt()` then ignores the player, and `Squad.duel()` fires instead of `Pursuit.guns()`.
- On cars `unit` is `true`; on people it is the car they stand beside. Use `isCar()` where both can come.
- In story mode, being seen with them is the offence `army`, and a fight exposes the player. Wardens on patrol are only attacked on an order.
- Whatever takes the player to the embassy calls `squad.retreat()`. The squad is not saved.

### Capture and the prison
- This is step 2 of the invasion. A soldier's `state` is `squad`, `down` (with `p.wound` while they can be saved), `captive` (walking, led by a warden with state `escort`), `caged` (in the wagon) or `cell`. Only `squad` and wounded ones are in `squad.members`; `Capture.step()` moves the others.
- `p.leader` marks a leader, `p.team` is the squad (index in `TEAMS`), `p.no` is only a free number. The name is who they are: use it to find somebody in `army`.
- Bullets only wound. A blast kills a trooper at once. When time runs out a trooper dies; a leader gets up again.
- `w.seize` is the wounded soldier a warden goes for; `Life.hunt()` then ignores the player. It gives way to `w.foe`, so nobody is arrested while a comrade nearby still fights.
- The wagon is a truck of the repair crew (`crew.bay()`, `crew.arrive()`) with `c.wagon`; `works` keeps it from being removed. `capture.job.state` is `come`, `load`, `go` or `unload`. `halt()` stops it, `unlock()` frees everybody inside.
- Whatever takes the player to the embassy calls `capture.abandon()` before `squad.retreat()`: the wounded and captives go to prison.
- Prisoners are people only while the block is loaded in detail (`cells()`). The front of an opened cell has `occupied` set, like a taken car; `cells()` puts it back when somebody new moves in.
- `capture.pass` runs while forged transfer papers are believed. Soldiers are then `unarmed` and not the offence `army`.
- Part IDs are `-5,0:prison/<name>#n`: add and reorder entries, never rename them. `prison: 1` in the world save means it knows the prison.
- Who is held and who is dead is saved under `human-imposter-army-v1`; only a new world clears it.

### Squads, leaders and the command view
- This is step 3 of the invasion. Every squad has its own entry in `squad.orders`; ask `squad.of(p)` for a soldier's. `squad.sel` is the squad that listens (-1: all), `squad.picked` its soldiers. Give orders through `give()`, `send()` or `set()`.
- What a squad is good at is a number in `TEAMS`, never a check of its name. Only add squads at the end: saves hold the index.
- `army.found` lists the squads whose leader has been found; only those can be beamed in. Kowalski is in `army.held` until freed, and `release()` marks a leader as found.
- Vex and Marlowe are people with state `lost` until spoken to. They have no spot and no chunk.
- The lift carries `LIFTED` followers. Those after them (`p.back`) turn up by `rejoin()` instead.
- Soldiers' rockets are the player's (`Weapons.rocketFrom()`), so they do real damage. `Squad.launch()` must keep asking `clearOf()`.
- While `command.on` is set, `animate()` slows `dt` by `SLOW`, `move()` ignores the keys, and clicks and keys go to `Command`. Whatever moves the player elsewhere or opens a menu closes it.
- The trooper's `paint` colours shoulders and helmet band by `p.top`, the squad's colour.

### The base, the shield, the invasion and governing
- These are steps 4 to 6. `E.war` is the `Campaign` (what is saved, under `human-imposter-war-v1`), `E.battle` the running invasion (`War`), `E.reign` what comes after. `E.war.phase` is `quiet`, `war` or `won`. `E.atWar` is also true during a rising.
- Undercover rules only hold in the phase `quiet`: `Infiltration.update()` returns early otherwise, and its panel shows `G.front()`.
- What is done in the base is a key of `PLANS`, with a number if there are several (`tanks0`). What it changes in the battle is asked of the `Campaign` (`has()`, `count()`, `shield`), never of the base.
- Outfit `officer` excuses `command`. Offences there are `base`, `command` and `sabotage`; `zone()` says which applies where. Part IDs follow the rules of the prison.
- A tank is a car of type `tank`. `c.enemy` marks one of theirs in the invasion (not `foe`: on a warden that is the soldier they fight), `c.armor` the hits it takes.
- Defenders exist only while the player is within `NEAR` of a place (`battle.posts`); elsewhere they are only a number (`left()`). They are wardens with a `post`, where they stand until `alert`.
- Squads sent to a place far away leave the scene (`battle.away`) and `assault()` decides. Whoever comes back is in `battle.coming`. Count both as present (`battle.absent`), or they are replaced twice.
- In the invasion troopers come from `war.reserve`; before and after it they are always replaced. `standing()` decides when it is lost.
- `battle.threat` is an attack on a place the player holds, or on `GATE`; after the victory, on the prison. `siege()` runs it: the attackers are people while the player is near, otherwise `decide()` asks `repel()`. A place's `id` is also the key in `war.guard`, the troopers left there (`station()`), who are drawn by `watchmen()`.
- What holding a place is good for is asked with `battle.mine(id)`; its text is `bonus` in `PLACES`. `battle.open` says whether the player can land somewhere, `battle.tanks(id)` whether a tank stands there.
- General Vorn (`p.boss`: hits left) defends the last place (`last()`). `Life.down()` asks `strike()` first; at zero they surrender (`p.yields`) and `war.general` is set. Squads cannot take the last place alone.
- `fail(true)` is a retreat, `fail()` a defeat. `war.gloat` makes the next noon speech one of `GLOAT`.
- Rockets of enemy tanks are `hostile`: they wound soldiers and never kill them at once.
- A `Rule` moves by itself to the `rest` of its style. Decrees are taken in order; every one needs an option that calms.
- `p.mole` marks the alien among the troopers. Talking to a trooper then opens a question with `mole: true`; `Infiltration.answer()` hands it to `Reign.accuse()`.

### The ship and the mothership
- While `flight.on` is set, `move()` and `updateCamera()` only call `Flight`, and keys go to it. The player's position is the ship's, so streaming follows. `insideBuilding()` is then undefined and `rides.hidden()` true.
- `flight.fast` (high or fast) loads only the outside of blocks (`desiredChunks()`), so there are no people below; `flight.high` (above `CLOUDS`) stops streaming and hides the city. Whatever changes with height goes through `flight.air()`.
- Whatever moves the player elsewhere calls `flight.drop()` first; `E.leave()` calls `drop(false)`, because boarding uses it.
- `this.held` hangs in the tractor beam: a person with state `beam` (`Life.step()` skips them) or a car handed to the physics engine. Soldiers, the mayor, stars, tanks and the wagon cannot be lifted.
- City damage by the cannon and by dropped cars goes through `detonate()`, like everything else.
- `mother.stage` is `cloud`, `outside`, `tunnel`, `core`, `escape`, `gone` or `away`. Its coordinates are its own (`HOME` is the middle); the tunnel's middle is `bend(z)`.
- A gate is solid by `hits()` and drawn from the same numbers: change both together. `works(g)` says whether it still moves (every second one stops during the escape). Broken emitters stay broken after being shot down.
- Only the three nearest turrets and two nearest fighters shoot; with more, nobody gets close. When changing speeds, gates or `fire()`, check that the way out can still be flown, not only that the test passes.
- Records and the golden paint are saved under `human-imposter-flight-v1`.

### The folded city
- Only the drawing is bent. Collision, people, streaming and saves stay flat; `player.x` jumps when the player goes round the tube or crosses its middle (`Fold.step()`), and anything that follows with a delay must be moved along, as the camera is.
- `ShaderChunk.project_vertex` is changed at import (`gfx.js`): it reads one matrix per row of blocks from `ROWS`. Instances turn by their own position, meshes by theirs, and a mesh at the origin point by point. A `ShaderMaterial` on city ground needs `bendOwn()`. Shadow maps stay flat.
- `apply()` and `undo()` wrap `post.render()`: they fill `ROWS`, turn the camera and leave out blocks that are out of view. The engine's own culling is off meanwhile.
- `fold.state` is `off`, `load`, `close`, `on` or `open`. While it is on, `desiredChunks()` takes `fold.rows()`: always the same twelve rows, `home` in the middle.
- Whatever takes the player elsewhere calls `fold.drop()`. It never starts near the embassy, indoors, in a chase or during the invasion (`refuse()`).
- It comes by itself between 22:00 and 3:00 until the birds are caught; then only with O. Saved under `human-imposter-fold-v1`.

### Upper Management
- `Colossus` is a `Hexapod` with Bob's model, `S` metres to one unit. It is not in `life.people`, has no collision and cannot be hurt. `stand()` places all bones from `giant.b`.
- `Strider` plants the feet only in the middle of streets (`foothold()`), one group of three at a time. A stamp waits until all feet stand.
- `giant.on` is `climb`, `ride` or `slide`. Then `move()` and `updateCamera()` only call `Giant`, and the player's position is the place on his body (`way()`, `along()`), so streaming follows. Whatever takes the player elsewhere calls `giant.drop()`.
- Ordinary steps crush traffic and knock people out, but never damage parts. Only a stamp does, through `detonate()` and `wreck()`.
- While the player is high up, `air()` thins the haze and sets `giant.far`, so that `Skyline` shows more blocks.
- He comes between 15:00 and 18:00, never on the embassy's estate (`allowed()`) and not into the folded city. After the first ride H calls him. Saved under `human-imposter-giant-v1`.

### City Hall and the mayor
- `makeLayout()` returns `hallLayout()` for block 0,1 (`civic: true`), and `createChunk()` calls `buildHall()`. Part IDs are `0,1:hall/<name>#n`, by the same rules as in the embassy: add and reorder entries, never rename them.
- The outside is built the same way at reduced detail, but with `salon` panes and nothing inside.
- Furniture is made by `b.fit()`, which `furnishFloor()` calls instead of `furnish()`. Unlike in the embassy, its activity spots are kept, so ordinary residents work and queue here.
- A spot may have `when(hour)`: it is only used, and its user only stays, while that is true. The council uses it (`SESSIONS`).
- `levelAt()` is the height of the stairs and the landing for residents (`l.level` in `Life.groundAt()`); the slabs in `base()` are the same for the player. Change both together; a test compares them.
- The records room is private: `b.isPrivate()` gives the offence `records`.
- The mayor (`p.mayor`) is one person. `mayorCheck()` puts them in the office, `mayorThink()` walks them between `MAYOR_SPOTS`. They never flee, sit, test the player or count as a witness, and only leave the building for the daily speech. If the model is missing there is no mayor.
- `Mayor` in `resident.js` keeps the sculpted bearing instead of following the poses: only the legs, the cane arm, the scroll arm and the head move. The lower arms belong to the trunk. The upper arms differ, so their bones are in `centre`; `aside` moves the off-centre sculpture to the middle. Pack with `--colours`.
- `hall: 1` in the world save means it knows City Hall; `load()` drops older damage on block 0,1.

### The mayor's speech
- While the mission of kind `applaud` is on, the mayor speaks whenever the player comes near during office hours (`extra`), besides the daily speech.
- `Address` runs it: `gather` from `GATHER` (11.6), `speak` once the mayor stands at `PODIUM` and it is `START`, then `off`, with `done` until the next day. All speeches must end before 14:00, when the council sits; a test checks it.
- While it is open, `address.stand()` tells `mayorThink()` where to go; `p.podium` is set while the mayor stands there, `p.speaking` while a line is spoken.
- Listeners are ordinary people on spots with `crowd: true` (`ch.crowd`, places in `AUDIENCE`). `fill()` calls people from the block, and adds new ones only where the player is not looking.
- The lectern is a part with `occupied` set while it is put away, so it is neither drawn nor solid. Do not use `claim()` for it.
- Lines appear through `E.caption()`, which never replaces a conversation. In story mode, a player in the crowd (`among()`) who does not hold Q during applause commits the offence `silent`.
- A shot, an explosion (`Life.scare()`) or knocking out the mayor ends it.

### The plan of the city
- Blocks still lie on the grid of `CELL`, but `Plan` joins two to six of them, and the streets inside such a group do not exist. It follows from the seed alone and is not saved. `survey()` in `game.js` makes it and hands it to `ground.js` (`lay()`); call it whenever `worldSeed` changes.
- Ask `street()` before anything drives, parks or stops anywhere; never assume that a block has four streets. `l.sides` holds the sides without one (`e`, `w`, `n`, `s`), each with its `kind`; `l.inner(i, j)` says whether a corner is inside a group (0 or -1 each).
- Joined blocks never enclose a dead end: every crossing keeps two streets or more, or has none. That holds as long as a group has no hole, which six blocks or fewer cannot have (`SIZES`, `grow()`). Every block keeps at least one street, because fire engines, vans and trucks must be able to come; tests check both.
- Each block draws its own half of a strip (6 m wide, 42 m long). What stands in the middle is drawn by the northern or western block (`first`); the other one calls `keep()`, so that paths go round it. Numbers both must know come from `mine`, all others from `r`. The last three metres at both ends stay free, because people cross there.
- `arrange()` moves buildings but never changes what they are, how many there are or their order, so residents stay who they are. It has its own numbers. Blocks near the plaza (`byHand()`) keep their layout, because missions, pictures and tests use them.
- The walking grid (`buildNav()`) reaches to the middle of a strip. People cross one at the same corners as a street, but do not wait (`cross.free`).
- A hill is `l.hill`; `l.level()` is its height for residents, `l.height()` for everything else, by way of `ground.js`. Things on it are lifted with `raised()`.
- `streets: 1` in the world save means it knows the plan; `load()` drops older damage in every block that was laid out anew.
- `skyline.js` and `mapUpdate()` draw strips too: a new kind needs a colour in `BETWEEN`, a dress in `DRESS`, a place in `MIXED` and a line in the wiki.

### River valleys and the subway
- Both are the same in every world. A valley replaces two rows of blocks (`valleyRow()`: -3 and -2, then every ten rows, and from 13 southwards). Subway lines run under the streets at `subwayLine(k)`; every fourth block north of a line is a square with stairs (`stationBlock()`).
- A place can have several levels, so ask with a height: `groundAt(x, z, y)`, `solidAt()`, `walled()` (used by `blocked()`), `seeThrough()` (used by `clearLine()`) and `hitGround()`. `heightAt()` in `estate.js` is only for the hill. Change shapes in `ground.js`, never the mesh alone.
- Across a valley, `v` is metres south of its middle; along it, `u` repeats every `PERIOD` metres (0 is the tunnel, ±216 where the road meets the street). Only some streets cross (`bridge()`); all others end there.
- The land, road, tunnel and everything in the subway cannot be damaged. Railings, arches, pylons, trees and lamps are parts, named with `named(…, 'valley')`.
- Cars have a height `c.y` and a `slope`. Those on the winding road have `c.way` and are moved by `Valley.drive()`. `life.hit()` takes a height, so cars under a bridge do not touch those on it.
- Stations and tunnels are not chunks but `sets` (`E.newSet()`), which `localChunks()` adds to the city's blocks. `Subway.update()` runs before `move()`, so a train carries the player along.
- Soldiers ride along: with the player aboard, `lead()` sends them to the nearest door and `board()` gives each a place (`berth()`) that moves with the train. The doors wait up to `HOLD` seconds for whoever is still coming (`waits()`), and they get off when the player does.
- Passengers are people with `p.still`: they never walk, plan a path or flee. Wardens do not go down, so the subway is a way to escape.
- `deep` and `dug` (game.js) replace daylight by lamplight underground; from the platforms the city is not drawn.
- `rivers: 1` in the world save means it knows both; `load()` drops older damage in the blocks they replaced.

### Undercover mode
- The premise: the world looks human, every resident is an alien, and the player is the only human. Keep new residents, pets and dialogue consistent with that.
- `Infiltration` reaches the engine only through the `G` object built in `game.js`. `Cover` has no DOM or Three.js, so test rule changes in `tests/`.
- Offences are listed in `OFFENCES`: `rate` applies while somebody watches, `hit` is one-off. Residents must face the player with a clear line of sight (`clearLine()`).
- To add a mission, add it to `MISSIONS` in `culture.js`, at any place. The story save remembers its `id` (`bookmark()`, `resume()`), so never change or reuse one. An `errand` has `steps` at City Hall, in the building's own metres; `Infiltration.did()` moves on to the next. New kinds also need a goal in `goal()` and a call to `advance()`.
- Wardens are people with `role:'Warden'` and state `hunt`; `Life.hunt()` moves them. They go round the player's car (`aroundCar()`), and stand around it (`post()`) while the player sits inside. After a chase, `dismiss()` lets them walk off; they are removed only when out of view, or turned back by `spawnWarden()`.
- A chase starts with `SQUAD` wardens on foot and one car; more come every `WAVE` seconds, up to `MAX_HUNTERS`.
- Story progress is saved under `human-imposter-story-v1`, separately from the world.
- Free roam (`mode: 'free'`) turns all of this off and allows flight.

### The first minutes
- `LESSONS` are shown one at a time in `#lesson`, when their `when` is true; what has been learned is in the story save (`taught`). A new mechanic gets a lesson with both a `text` and, if keys are named, a `touch` text.
- `ease(mission)` makes the first five missions easier: slower suspicion, fewer and unarmed wardens, a shorter time to lose them. Shooting, attacking, stealing or blowing things up (`wild`) turns that off until the chase is over.
- `Cover.add()` is scaled by clothes and by `ease()`. Whatever must expose the player for certain (alarms, searches) uses `Infiltration.expose()`.

### Disguises, gossip and hiding
- An outfit in `OUTFITS` excuses offences (`excuses`), if need be only in some buildings (`uses`). `Infiltration.update()` passes its list through `excused()`. A gun in the hands is never excused.
- Uniforms come off people who lie down (`from`: their roles) or from a clothing store. Colleagues (`asks`) come up with a question from `quiz`; the first option is right. A wrong answer blows the uniform for a while (`me.blown`; use `me.as`, not `me.worn`, to ask what people believe).
- What witnesses saw is in `p.knows`, with the clothes the player wore; `gossip()` spreads it. Whoever knows and sees the same clothes causes the offence `known`. Changing clothes unseen shakes it off. A new kind of deed needs a line in `DEEDS`.
- Clothes are saved under `human-imposter-disguise-v1`, separately from the world. Being caught costs the uniform, unless the embassy has a tailor.
- Goods in `store.js` have a `shop` (`clothes`, `embassy` for the improvements at the safe; none is the weapons store). Improvements are paid from the safe first (`Wallet.settle()`).
- `hide.on` is the part the player is in. `rides.hidden()` and `rides.target` ask `Hide`, so everything that asks them works for hiding too. Anything that moves the player elsewhere must call `hide.leave()`.

### Roofs
- `buildEscape()` runs last in `createChunk()` and names its own parts (`key:escape{building}.{storey}`), so no other ID moves. `sites()` lists places along the back wall; the first free one is used. A building without room has none.
- While `climb.on` is set, `move()` only calls `climb.move()`. A blown-up storey ends the climb there. In a chase, E prefers the ladder and hiding places to a chat.
- Falls hurt in story mode (`thud()`): one storey is free, eight are deadly.
- Wardens take the lift to the player's roof (`p.up`, `p.top` is the building). They never jump and stop at the edge; to follow to another roof they need the lift down and up again.

### Undercover jobs
- A delivery round (`van`) starts at the board that `Town.boards()` puts beside bakeries, warehouses and factories. It shares `doors()`, `there()` and `leg()` with the bus.
- A job is as good as the others do it: `good` calms suspicion, `perfect` pays more and raises it, `poor` hardly pays. Money goes into the wallet's cash at once.
- `jobs.on` is the current shift. While it is set, E goes to `jobs.press()` first (café) and F in the bus to `jobs.doors()`. A place rests for `REST` seconds after a shift. A chase, being caught or leaving the counter or the bus ends it.
- `furnish()` sets `b.bar`, the counter of a café. Bus stops are the `Bus shelter` parts of detailed blocks; `E.takeBus()` makes the bus and puts the player in it.

### Health, police cars and gunfire
- `Pursuit.hurt(n, why)` is the only way the player loses health. At zero it calls `die()` in `game.js`, whose texts are in `DEATHS`; being caught and dying both end in `wakeUp()`. Health is not saved. It works in free roam too, where dying costs no money.
- Police cars of this module are entries in `life.cars` with `unit: true`, so drawing, collisions, bullets and explosions treat them like traffic, but `Pursuit.drive()` moves them, not `Life.drive()`. Police cars without `unit` are ordinary traffic.
- They follow the roads (`route()`) and only leave them to ram the player's car nearby. When the player is on foot or stopped, the crew gets out; when the player drives off, wardens run back (`p.ride`) and get in.
- Wardens in a car have state `ride` and are not in `life.people`; only `c.crew` and `cover.wardens` hold them. `watching()` makes a crew count as a watcher during a chase.
- `Life.hunt()` stands still while `p.aim` is set; `guns()` sets it and fires. Bullets go through `Weapons.incoming()`: cars stop them and glass breaks. Nobody shoots while the player is on the embassy grounds.
- Wardens on patrol have `p.patrol` and `p.guard`, so they see like bank guards until `callGuards()` turns them into hunters. `p.unit` is the car they stand beside.
- The player's car kills people it hits at `RUNOVER` m/s or faster (`Life.runOver()`, `p.killed`); below that they step aside. Traffic brakes for the player but cannot stop at once, and `struck()` handles the hit.
- Ordinary traffic pulls over for `pursuit.sirens`.
- `Life.plan()` picks a car's turn at the crossing `c.next`; `drive()` calls it again as soon as the next crossing is another one. Of two oncoming cars turning left, one waits for the other.

### Banks and money
- `furnish()` calls `fortify()` for the back room of a bank. Its parts are named `key:vault{building}.{n}`, apart from the other furniture, so do not reorder them.
- A vault opens by its lock (E for `CRACK` seconds) or with a charge. Cash racks (`p.loot`) survive explosions. Breaking any piece of the vault rings the alarm, which exposes the player through `Infiltration.expose()` without a witness.
- Cameras count as watchers (`Heist.watching()`). Their dome is a pane of glass, so the pistol blinds them. Spots marked `guard` are filled first and stay occupied after closing. Bank guards are wardens (`p.guard`) who only see what is in front of them, until `callGuards()` turns them into hunters when a chase starts nearby.
- Money is saved under `human-imposter-money-v1`, separately from the world: `cash` is lost when caught, `safe` never is, not even in a new world. Opened vaults and taken racks are in the world save (`vaults`). Restore world locks vaults but does not refill them.
- Steel doors have two phases, moved by `work()` (pure): `w` turns the wheel and draws the bolts, then `t` swings the door; shutting is the reverse. The safe's panel appears only once its door is open, because it pauses the game.
- An entry with `off` set is not drawn (money that is not there). Move or hide single entries with `E.place(e)`.

### A bank robbery with a plan
- `caper.plan` (target, what was seen, way, crew) is saved under `human-imposter-caper-v1`; `caper.on` is the running job and is not. Its `phase` is `set`, `in` (the clock runs) or `away`.
- The bank asks `Caper` and works without it: `lock()` (seconds for the lock), `loops()` (cameras), `grace()` (alarm), `covered()` (nobody sees the money go). `blind(p)` says who sees nothing wrong; `perceive()` leaves them out.
- The crew are people with `p.caper` and `p.scene` (the `Caper`), moved by `think()` like the cast of a street scene.
- What is taken from the racks is ordinary cash. `finish()` only adds what the buyers pay on top, after the shares.
- Whatever takes the player to the embassy calls `caper.abandon()`.

### Posts, troop carriers and wardens who notice
- A warden at a post or on a beat has `p.stand`. When one is taken out, `Relief.lost()` notes the gap and nobody may appear there by themselves (`relief.empty()`), until a carrier (`c.carrier`, a truck like the crew's) has driven up and somebody has walked there (`p.homing`). Anything that places guards must ask `relief.empty()`.
- `relief.bring(ch, n, make)` sends a carrier with anybody; the invasion uses it for reinforcements. A carrier that is shot at stops and they climb out there.
- Whatever makes noise calls `life.scare()` (shots, blasts) or `life.rouse(x, z, r)` (breaking glass, a thing that lands). Wardens in earshot go and look (`p.alarm`); whoever sees a fight or a colleague on the ground joins (`alert()`, `muster()`). Shooting at one makes the others fight back (`pursuit.provoke()`), also in free roam.
- Never add wardens to a fight out of thin air near the player: use the ones there are, or a carrier.

### How people carry themselves
- `Life.bear()` puts `Bearing` on top of the pose just before a body is drawn, in a copy: `p.cur` stays the pose itself. It gives back the lean of the whole body (`p.sway`), where the hips go (`p.shift`) and the ground under both feet (`p.bear.h`, `tilt`), which `body()` and `Resident.finish()` use.
- A pose only has to say what somebody does. Do not add swaying, steps or stairs to it.
- Whoever sits, lies, rides or is thrown about is left alone, and so is everybody farther than 45 metres. The ground under single feet is only asked within 24 metres.
- Turn people with `turning()`, not with an ease of your own, or their feet cannot keep up.

### Falling down
- `Life.down()` gives everybody but Bobs and the mayor a `p.rag`. The first time `body()` draws them it hands over their joints (`take()`), and `topple()` lets go; from then on the ragdoll writes the joint matrices, for the simple and the modelled body alike. Somebody nobody looks at just lies down, as before.
- `how` is `punch`, `shot`, `head`, `car`, `blast` or `drop`. A new kind of blow is a case in `blow()` and `speed()`.
- While they lie there, `p.x`, `p.y`, `p.z` follow the hips. Whoever sets another state than `down` needs to do nothing else: `rise()` puts them back on their pose from where they lay.
- The world is only asked again for a point that has moved (`around()`), and nothing is worked out once they lie still. `push()` wakes them.

### Where sounds are
- `sound(name, volume, at)`: give `at` as `[x, z, y]` whenever something in the world makes the sound. `Acoustics.bus()` then puts it on the right side, behind walls and into the echo of the place. Without `at` the player makes it. Names in `DRY` belong to the interface and have no echo.
- The volume still comes from `nearness()`; `through()` only takes away what walls keep.
- A new sound made in `game.js` connects to `dest||audio.destination`, never to the destination alone.
- A footstep asks what is drawn under the foot (`floor()`): the highest entry whose material is in `UNDER`. A new floor material needs a line there, or it sounds like stone.
- `loop()` takes the highest note that comes through as `cut`; the same recording can run twice (`crowd#wall`: people in the next room).

### Hands that touch things
- `Hands.of()` says for each hand where it should be and how firmly (`k`); `Resident.hold()` then bends the arm from where the pose has it to that place. Poses stay as they are: only modelled bodies close to the camera reach for things, never Bobs, soldiers or the mayor.
- `E.hands.touch(p,x,y,z,seconds)` lets somebody reach for a place once; `follow` is asked again every frame for things that move. `openDoor()` does this for the handle: the leaves marked `grip` in `hangDoor()`.
- A railing is any part with a collider whose name matches `RAIL`.
- `GRIPS` in `bike.js` repeats where the handlebars end in `models.js` and `moto.js`: change both together. The driver's arms are drawn in `throughGlass()` and again in `Bodywork.cabin()`.
- The player's own hand: `reachFor()` in `game.js` for doors and places, in first person drawn by `Weapons.reaching()`, seen from behind by `Hands`. Whatever is used by hand should call it.

### Faces
- `Faces.turn()` turns the head part of the way towards whoever somebody looks at, before the pose is eased; `Faces.of()` gives eyes, lids, brows and mouth to `Resident.express()`. Only within 16 metres, never for Bobs, soldiers or the mayor.
- What a face says is a key of `MIENS`: chosen by `mien()` from what somebody does and thinks of the player, or set with `p.mien` (and `p.eyes`, a place to look at) for scenes.
- The skin is moved by `features()` in the shader, around the heights in `face` of a design. Pupils are painted by `paint` with `gz` and `uPupil`: a design whose eyes are part of its texture has to paint them, or they cannot move.

### Bodies and children
- `Life.person()` gives everybody a `p.build`, worked out from `p.seed`: draw nothing for it. `p.old` is somebody retired, or one in seven of those without an entry in the census; `p.scale` and `p.speed` already include it.
- `SHAPE` moves the surface of the standing figure before the bones bend it, so clothes and all three meshes follow. Uniforms get 40% of it, because belts and radios hang where they were measured.
- **Nobody can harm a child** (`p.kid`): `down()` lets them flee, `dodge()` takes them out of the way of a car, and bullets, fists and throws leave them out. Keep it that way in anything new that hurts people.
- A child with `p.guide` walks at the hand of a grown-up and one with `p.game` plays tag; both have the state `beam`, so `Life.step()` leaves them to `Children`. When the pair or the game ends they go on by themselves (`part()`, `stop()`).
- `p.grab` with a very long time and `follow` is how two hands stay together. With `#dev` no game starts by itself (`calm`).

### Conversations between residents
- `p.chat` is the conversation somebody is in (`a`, `b`, `i`: the line). Whoever sits or stands goes on doing it (`still`); passers-by are borrowed with `p.scene` (the `Talk`) and `p.caper`, and `end()` sends them on where they were going (`p.back`).
- What they say comes from `facts()` (their entry in the census) and `city()`. A new topic is an entry in `CHATS`: `need` returns what goes into the braces, or null.
- A tip must be true: `know()` finds something in the running game, and `learn()` hands it over once the player was within `EAR` when the line `D.tip` was said. A new kind needs an entry in `TIPS`, a case in both, and a line in the wiki.
- They show their lines with `caption()`, so they never interrupt anybody who speaks to the player. With `#dev` no conversation starts by itself (`calm`).

### Inspectors and the sketch
- `Infiltration.event()` tells `Detective.deed()` who saw it. One case at a time, in `detective.case`, saved under `human-imposter-case-v1` with the seed. It only exists undercover, in the phase `quiet`.
- What witnesses remember is the look the player had during the deed (`case.at.look`), disguise included; `like` compares the sketch with the look of now. A new choice in `look.js` needs words in `TRAITS`; a test checks it.
- `offence()` gives `wanted` or `alike` when somebody who has studied the sketch sees the player: inspectors, wardens, and four in ten residents, but nobody on a block where a sketch was torn down.
- The inspector (`p.inspector`) and whoever is being asked have `p.scene` (the `Detective`) and `p.caper`. Far from the player nobody walks: `update()` lets a feature turn up every hour and a half.
- `found()` closes the case when the player is caught. With `#dev` no inspector comes by themselves (`calm`).

### Holes, splinters and things that go over
- `Scars` never damages a part and nothing of it is saved. Marks are flat pictures from one sheet (`paint()`), each on an entry (`meet()` finds it by its real shape); they move with doors and go when their piece does, or once the repair crew has been.
- A new material needs a word in `OF`, or it breaks like stone. Marks leave the picture's alpha alone (`keep`).
- Bullets pass through the gaps in furniture and street props (`misses()` in `Weapons.trace()`), so the box of a part is no longer what stops them.
- `Toss.topple()` is the only way something goes over: it asks `topples()`, takes the thing out of its furniture (`take()`) and hands it to the physics engine. Nothing goes over while somebody sits on it.
- `toss.down` lists what lies about. After a while a resident nearby puts it back (`upright()`, `restore()`); otherwise it is back once the player is far away.
- `ram()` runs before the player's car asks for walls, so what is in `STREET` never stops a car that is fast enough. Only the player's car knocks things over. A street light goes dark because its light belongs to the part.

### Petrol, mud and the car wash
- A petrol station is a strip of the kind `fuel` in `plan.js`: some strips became one by their own number, so the others stay what they were. `fuel: 1` in the world save means it knows them. The northern or western block builds all of it (`ch.station`); the other one only calls `keep()`.
- `v.care` holds `fuel` (0 to 1) and `mud` (-1 just washed, 0 as most cars, 1 all over). It goes wherever `harm` and `tune` go, except that a car kept in a garage comes back full and clean. Ask `upkeep.of(v)`: it makes the numbers for a car that has none.
- An empty tank never stops a car (`power()`), and types without an entry in `TANK` never run dry. Keep it a small errand.
- Mud and foam are drawn by `coat()` from `userData.muck` of the player's model. While `upkeep.busy`, `move()` takes no steering.
- The brushes are plain meshes in the block's group; pumps, walls and roof are parts. A pump that is shot twice, or blown up, goes off through `detonate()`.

### The player's flat
- One floor of an apartment building, in `flat.own` (`E.flat`), saved under `human-imposter-flat-v1` with the seed. Which flats are for sale follows from their place alone.
- `furnishFloor()` calls `flat.build()` there instead of `furnish()`. Every piece has a number (`n`) that never changes, and its parts are named by it (`own{b}.{f}.{n}.`), so moving one does not touch the damage of another.
- `rebuild()` takes the floor down and makes it anew. Anything that keeps parts or entries of a room must let go of them there.
- The census still has people living there. They are never put on that floor (`Life.populate()`, `Town.think()`), only out of sight in the lift.
- Only the part round the lift is the player's (`R` in `plan()`); behind the inner walls is nothing.
- `GOODS` says what a piece is for, `NEEDS` what guests look for and say. A new purpose needs both; a test checks it. Guests are residents of the census with `p.scene` (the `Flat`).
- `calm()` makes suspicion rise more slowly once guests have spoken well of the flat.

### Food, sleep and fitness
- Everything here only adds something. Nobody starves or falls over: never add a penalty for not eating, sleeping or training. Being out of breath only takes a little of the running speed.
- `vigor.on` is what the player sits at, trains on or sleeps in; `move()` then only asks `moved()`. Whatever takes the player elsewhere calls `vigor.drop()`.
- A seat or machine in use has `used` set to the `Vigor` itself, so no resident takes it.
- Sleeping passes the time in small steps with `passTime()`, so that `Town` sees midnight. `wake()` takes residents of the census off the scene; they come back where their day says.
- What it changes is read elsewhere: `health.boost`, `weapons.steady`, `reach()` in `toss.js` and `climb.js`, `run()` in `move()`. Saved under `human-imposter-body-v1`, apart from the world.

### Taxis, trams and buses
- A ride is `rides.on` with `paid` (the type of car), so whatever asks `Rides` works: moving, hiding, taking the player elsewhere. `transit.on` is that ride, or null. `rides.drop()` calls `gone()`.
- Cars that stop for people have a `call` (`how`: `taxi` waits for the player, `stop` lets people on and off, `there` is the end of a ride) besides `park`. `halt()` sets it, `go()` ends it. While they stand they have `stop`, and others drive round them.
- From inside, the car itself is not drawn (`inside`); `cab()` builds the cabin once per type, in the car's own metres, and `place()` moves it with everybody in it after the traffic has moved and before people are drawn. C shows the car from outside.
- A tram is a car of the type `tram`: it never turns, moves over or gives up. Its streets are `tramLine()` in `ground.js`; no block may be joined across one. `streets: 2` in the world save means it knows that.
- With `#dev` no tram or bus comes by itself (`calm`); `transit.tram(line, dir, x, true)` makes one.

### Events and the stadium
- `programme()` says which event a day has: every four days bring each once. One at a time, in `fest.on` (`E.fest`); its `t` is seconds since it began for good (before that it is negative). With `#dev` nothing begins by itself (`calm`); `fest.begin(kind, skip)` starts one.
- Streets are closed with `fest.shut(axis, line, i)`: `Life.plan()` and `spawnCar()` ask it, and parked cars there are hidden like cars that were driven away. `holds()` keeps signals red while something long goes past. `venue()` only takes streets that leave drivers a way out at both ends.
- Everybody in an event has a place that follows from the time alone (`at(t)` of an entry in `cast.list`) and a body only while the player is near. Nobody appears in view. They have the state `beam` and `p.fest`; `free()` makes them ordinary passers-by again.
- Stalls, barriers and the finishing line are a set (`E.newSet()`), like stations: nothing of an event is a part of the city, and nothing is saved but the best place in the run and the medals (`human-imposter-events-v1`).
- What people carry (`p.prop`) is drawn by `prop()` from their joints; how they hold it is `propArms()` in `poses.js`.
- The stadium is one group of four blocks without streets (`whole` in `Plan`, kind `stadium`). Part IDs are named with `named()`: add and reorder entries, never rename them. `standAt()` is the height of the rows for residents and for the player; a test compares them with the seats. `stadium: 1` in the world save means it knows it.
- `Match` is stepped only while the player is near and caught up with otherwise, so it always ends in time. Most spectators are `Stands`: thousands of residents who share five poses (`seatPose()`) and are only drawn; those close to the player are people.

### Seasons and snow
- A year has `YEAR` days and begins in summer; everything follows from the day and the hour (`yearDay()`). Only what lies on the ground is saved (`ground` in the world save). With `#dev` it is always summer; `dev.season(t, {snow, road, ruts, slush})` sets a day of the year.
- In the cold `Forecast` turns rain into `snow` and storms into `blizzard` (`frozen()`): never call those from the table `next`. `wet()` is false for both; ask `snowing()`.
- Snow is not geometry. `snowShaders()` adds it to every standard material by the direction of the surface and by the picture from above that `Storm.look()` draws, so whatever is under a roof stays bare. A material that must stay without snow has the define `NOSNOW`; the others that need a rule of their own get a define in `snowKinds()`.
- `E.snow` is `Winter`: `lies` (is there snow), `slick()` (how slippery, for cars), `slow` (how fast traffic drives), `under()` (what a foot steps on).
- Trees change in the shader of `leaf` alone: leaves turn by a number of the tree, then give way to twigs. Evergreens and the embassy's great tree do not change.
- The coat `parka` is put over whoever is outdoors in the cold and has no uniform; `p.layer` holds what they had on and gives it back. Take nothing else from `p.kit` while `p.layer` is set.
- The plough is an ordinary car turned into a truck by `make()`. The map of cleared streets repeats every `SPAN` metres.

### A city that changes
- What a building is today follows from the seed, its place and the day (`cityNow`, which changes at `DAWN`); nothing of it is saved. `evolve()` runs last in `makeLayout()` and keeps what the building was in `b.first`. It has its own numbers. Blocks that `plan.fixed()` or `byHand()` keep never change, nor do shops the player owns.
- **`settle()` must only ask `b.first||b`**, or everybody becomes somebody else. `rehire()` then gives those who work there new jobs, and `p.idle` a day off while the shop is empty or the house is being built.
- `turnCity(day)` works out all layouts again; `cityUpdate()` builds a loaded block anew only while nobody looks (or after sleeping). Damage is saved with the `signature()` of its block (`looks` in the world save) and dropped when that is another one.
- The uses `vacant` and `site` are not in `MIX`. A plot being cleared or framed (`b.site.phase`) is not in `ch.buildings` but in `ch.sites`; with `skin` the house stands and only gets scaffolding.
- Steps in the frame must stay below .29 m each, or nobody can climb them; a test checks it.
- `hangPosters()` runs last in `createChunk()` and names its parts, so no other ID moves. A sheet is a `pane` with the material `poster` or `posterlit`; its colour is which sheet: use `poster()`. A new kind of picture is a case in `draw()`.
- With `#dev` the city stays as it was at first; `dev.city(day)` moves it to a day.

### Streets that bend
- **Only the picture is bent.** Everything else (collision, people, traffic, saves, all coordinates) stays on the straight grid, so nothing needs to know about it. `Lie.node(I, K)` says how far a crossing is moved; in between, everything moves by the four crossings around it. It follows from the seed.
- `lieShaders()` changes the shader chunks at import, as the folded city does. Things turn with the street they stand on; the ground bends point by point. A `ShaderMaterial` on city ground needs `lieOwn()`.
- `bend.enter()` and `leave()` go around every rendering of the city: they place the camera and the lights, and nothing else. Whatever hangs on the camera, and whatever has `userData.eye`, stays with it.
- Blocks made by hand (`PIECES` in `game.js`) keep their shape and only lean as a whole. A new one that spans several blocks belongs there.
- A mark on the screen for a place in the city goes through `seen()`. A line of sight goes through `lie.ray()`; weapons do that in `follow()`. The map draws through `pt()`.
- `stride()` lets the player go straight in the picture, so that one steers along a bend. `lie.k` is its strength: 0 in the folded city and above the clouds.
- Too strong a bend shears houses. `strain()` must stay below .5; a test checks it.

### Boulevards and roundabouts
- Both follow from the plan alone: `Plan.cut()` (parks marked by `broad()`, which keep all their streets) and `Plan.ring()` (crossings of four streets, never on a tram line). Ask `cutAt()` and `ringAt()` in `ground.js`. `streets: 3` in the world save means it knows them.
- A car on a boulevard, or turning left at a roundabout, is in one long `c.turn` with a `way` (a line of points) instead of three. `T.stop` is the line where it waits for the crossing at the other end (`clear()`); there is no signal for it.
- A roundabout has no signals: `signal()` is always green there, and `drive()` lets those in the ring go first. `lane()` leads cars round the island.
- What needs the middle of the road, such as races and parades, asks `roadOpen()`, which leaves roundabouts out.
- Between a boulevard's kerbs people only walk where `zebra()` says so. `l.cut` also moves the signals at its two corners.

### Rolling ground
- **Only the picture is lifted**, as with the bends: `lie.slope` belongs to `Lie`, and `lain()` adds the height to every point. Everything in the game stands on flat ground, so nothing needs to know about it. It follows from the seed.
- Streets are level across a crossing and climb evenly in between. `near()` keeps river valleys, subway squares and everything made by hand level (`flat` in `lay()`); a new hand-made block belongs in that list. `GRADE` limits how steep a street gets; a test checks it.
- Every house stands on a level terrace, as high as the pavement at its door. Terraces are a picture of numbers (`lieTop`) that repeats every `ROUND` blocks and is filled by `bend.rise()` around the camera; blocks farther away only follow the land. `field()` and the shader do the same sums: change both together.
- `terraces()` in `quarter.js` puts a stone base over the bank around each house, and steps before doors. It hugs the house, so that the pavement stays free. They are solid but not parts, and draw no random numbers.
- Whatever is drawn at one place moves with that place; large flat pieces need a fine mesh (`tile_fine`, `tile_near`, `tile_far` in `buildMeshes()`), or they cut through the ground.
- Heights below the street are not lifted (`deep()`). `lie.up()` and `lie.under()` change between the city's height and the picture's; `lie.ray()` and `lie.meet()` are for lines of sight.
- `climbs()` in `game.js` is the only rule: cars and bikes lose speed uphill and gain it downhill.

### The elevated highway
- It is the same in every world and runs above a street from west to east (`freeLine()`); every eighth avenue has ramps (`exitLine()`). The four blocks around such a crossing have no houses (`l.ramp`, part of `byHand()`), and are level. `streets: 4` in the world save means it knows it.
- `ground.js` asks `freeSolids()`: a place there has several levels, so ask with a height. `layered()` says which rows of blocks do (valleys too): use it wherever something only holds at street level.
- Deck, walls and pillars are plain meshes and `ch.colliders` without a part, so they cannot be damaged. What stands below the ramps are parts, named `highway/<name>#n`: add and reorder entries, never rename them.
- The drawing and `along()` use the same numbers. A test drives up all four kinds of ramp and looks for steps.
- Its cars have `c.way={hw:line}` and are moved by `Freeway.drive()`, on a ramp by `c.s` along `along()` (`c.ramp`). `down()` makes one ordinary traffic, and some on the avenue turn up the ramp.
- No block is joined across it, and no roundabout or boulevard lies below. Parades and markets keep away (`festRoad`).
- While the player is up there, police cars come along the highway (`Freeway.post()`). Those below stay below, and nobody gets out of one unless the player is on the same level.

### Throwing
- `Toss` finds single pieces inside furniture by their shape (`kindOf()`), so a new cup or vase can be taken without doing anything. What cannot be told by its shape is wrapped in `I.as(name, () => …)` in its item. Things of `KINDS` with `whole` are parts, taken with `E.claim()`.
- A piece that was taken is an entry with `off` and `taken`; repairing brings it back. Whole parts return when the player is far away. None of it is saved.
- What flies belongs to the physics engine (`physics.toss()`), or falls by itself without it. Frail things end in `smash()`; `outcome()` says what it does to somebody. Thrown things break glass, never parts.
- Bottles and cans on the street are `ch.small`; their places come from a hash of the block, never from its random stream.
- While something is held (`toss.held`) the weapons are put away and `useTool()` goes to `Toss`.

### Walls and what drives or walks along them
- A place for a car is asked with `fits()` (its whole outline), not `blocked()`. `wedged()` says whether a car stands in something, `unstick()` pushes it out of a wall it only just touches; use it after anything that puts a car down.
- Cars keep their distance bumper to bumper by their outlines, and people keep half their width from walls: paths go through `TIGHT` cells only when there is no other way.

### The repair crew
- `setAlive()` and `breakPane()` call `crew.damaged()`. After `QUIET` seconds without new damage on a block (and no chase), `dispatch()` sends a truck. One job at a time: `drive`, `work`, `pack`.
- The truck is ordinary traffic with `works`, `steer(k)` (its turn at each crossing) and `park` (where to stop); `Life.drive()` moves it until it is `parked`. Afterwards `leave()` makes it normal traffic.
- Workers are people with `p.works` (their job); `Life.think()` and `arrive()` hand them to `Crew`. Fewer workers standing means slower repairs.
- `held()` lists what must wait: pieces where the player or their car stands, the whole building the player is in, and buildings still collapsing. Never repair around the player, or they are walled in.
- Damaged blocks without detail nearby are forgotten after `AWAY` seconds (`forget()` in `game.js`); they are drawn whole anyway. The embassy's estate is never repaired: aliens do not enter it. River valleys are only repaired this way.

- `job.guards` are wardens at repairs of `SITE` pieces or more, in story mode; they have `p.site` until the crew leaves. `Life.news()` lets residents talk about damage (`E.removed`) and recent repairs (`crew.mended`) on their block.
- `crew.truck` is the last truck sent, also after it has become ordinary traffic. The mission of kind `ride` counts the metres the player spends hidden in it.

### Riding along
- A vehicle with a `deck` in `VEHICLES` (the pickup) can be climbed on. Deck sizes are in the car's own metres: `u` to its right, `v` to its rear, as in `toCar()`.
- Parked ones count too, and so does the one the player drove: `rides.standing()` lists them, and `take()` turns one into an entry of `life.cars` when the player climbs in. At the cab of a parked pickup E still drives it (`beside()`).
- A `hold` is a deck behind doors (the truck). Trucks in traffic use the hollow geometry `v_truck_open_trim`; `Life.doors()` draws their doors from `c.door` (0 shut, 1 open), which only `Rides.swing()` changes. Parked trucks are parts and use the closed geometry.
- A witnessed break-in sets `on.report`; `search()` then stops the truck (`c.held`), exposes the player and lets the first warden at the back open it. `rides.searched` counts as a watcher, so that chase does not time out.
- `Rides.carry()` runs right after `life.update()`, and the camera is updated again after it, or the view trembles against the car.
- While `rides.on` is set, `move()` only calls `walk()`, and collisions and `struck()` are skipped. Whatever moves the player somewhere else (`wakeUp()`, `home()`) must call `rides.drop()` first.
- `rides.hidden(x, y, z)` says whether the player is out of sight from there. Everything that looks for the player must ask it besides `clear()`.
- Wardens go to `rides.target`: once the player lies low and nobody sees them, that is the place where they were last seen, not where they are.
- A car the player rides on does not pull over for sirens.

### Physics
- Rapier only moves rubble (`pieces`) and cars out of control (`wrecks`). Everything else keeps its own movement; the player on foot and driving cars are `movers`, which push but are not pushed. Nothing is stepped while nothing moves.
- The game must work without the engine (it is 4 MB and loaded late): check `physics.ready`. Rubble then falls by `simple()`, and cars stop each other as in `move()`.
- `release(c)` hands a car over: `c.wreck` is set, and `Life`, `Pursuit` and `move()` leave it alone. `free(c)` takes it back. Anything that takes the player out of a car goes through `exitCar()`, which calls it.
- Two cars crash when they close in at `CRASH` m/s or faster, along the line from `contact()`. Slower ones only stop each other, as before.
- A traffic car that can drive on eases back into its lane (`c.off`, `before()` and `after()` around `Life.drive()`). One on its side, or facing the wrong way, is taken away after `GONE` seconds.
- Parked cars are parts until something hits them. `loosen()` turns one into an entry of `life.cars` with `empty` (its part), and `E.claim()` hides the part as if it had been driven away. `tidy()` puts it back when nobody looks.
- `surroundings()` adds colliders and squares of ground near what moves, and `leave()` drops them. A fast car is checked at its nose in `impact()`: if the engine gets a car that is already halfway through a wall, it pushes it out on the wrong side.
- Damage still only happens in `detonate()`: crashes never break parts.

### Drivers
- `Life.drive()` moves a car; `Drivers` says why. `c.temper` is a key of `TEMPERS`, given once.
- `c.over` is the slow car somebody passes, `c.back` that they gave up and fall in behind it again. Only one overtakes on a street at a time, and only with a gap to come back into (`gap()`, `boxed()`).
- `c.errand` (`park`, `double`) with `c.park` says where a car stops; crews and vans use `c.park` without an errand. `c.leaving` waits at the kerb until `clear()`.
- `stands(o)` is what others drive round: empty cars, `c.double` and `c.bump`. Anything new that stops in the lane belongs there.
- Whoever gets out has `p.scene` (the `Drivers`), `p.caper` and a `script`: steps `go`, `wait`, `say`, `do`, taken one by one in `think()`.
- `out()` makes the driver visible and leaves the seat empty (`c.sit`); `aboard()` is the way back in. If the driver is lost, `abandon()` leaves the car for anybody.
- With `#dev` nothing starts by itself (`calm`).

### Ambulances and tow trucks
- `Life.down()` calls `services.call(p)`; `fallen()` leaves whoever `awaits()` help lying there. `Physics` asks `services.keeps(c)` before it takes a wreck or an empty car away. Without help (`closed`: with `#dev`, in the invasion, underground) everything disappears as before.
- One ambulance (`job`) and one tow truck (`tow`) at a time, sent by `crew.arrive()`. With `c.siren` a car drives through the middle past a queue (`Drivers.queue()`) and over a red light if the crossing is empty (`free()`).
- The first paramedic (`lead`) walks, by `walk()`: straight, or over the pavement. The second has the state `beam` and is pulled along by `trail()`, and so is the patient (`job.on`) on the stretcher.
- A car on the winch, on the deck or behind the truck is no longer in `life.cars` but in `services.cargo`: only drawn, with a matrix of its own (`c.wreck.m`), until the truck is gone.

### Onlookers
- Whatever is worth looking at calls `E.onlookers.see(kind,x,z,of)`: a new kind needs an entry in `EVENTFUL` and lines in `SAYS`.
- The first who comes calls for help, and only then (`told()`) an ambulance is sent. The second kneels beside whoever is hurt. The others stand in a `ring()` on the pavement and leave the way to the ambulance free (`part()`).
- They have `p.scene` and `p.caper` like the cast of a street scene, `p.sight` and `p.role2`. Whoever is frightened leaves. With `#dev` nobody gathers by themselves (`calm`).
- `gape()` slows traffic down that goes past.

### Voices
- Whoever shows a line with `speak()` or `caption()` makes it heard as well: `Voices.line()` looks for the person of that name. `sound('voice',volume,at)` in the same breath only sets how loud; without a line it is a murmur. `what` with radio, phone or loudspeaker in it takes away the lows and the highs.
- The language is worked out from the English word alone, so it is the same in every world. `HEAD`, `V`, `TAIL` and `ENDS` are its sounds: changing them changes every word. `ODD` keeps out what would mean something in ours; a test reads all texts of the game for it.
- A voice follows from `p.seed` and who somebody is. Soldiers, leaders and humans speak as the player does (`ours()`).
- `p.voice` is what somebody is saying; the jaw follows it (`jaw()` in `resident.js`).

### Driving
- The player's car has `speed` (forward) and `side` (to its right), both in its own directions. `drive()` changes them; `across()` gives the movement in the world. Anything that sets `speed` from outside should also think of `side` and `spin`.
- A car only turns while it rolls. Grip limits the curve, less in the rain (`wetness`); the handbrake (Space) lets the rear slide.
- `physics.impact()` returns `true` for a crash, or `'x'` or `'z'` when a fast car only grazes a wall in that direction; `move()` then slides along it with `scrape()`.
- `v.roll` and `v.squat` are part of `bodywork.seat()`, so bullet holes lean along. Wheels are turned in the shader by `rig()`, on the player's car only.
- `Driving.camera()` stays outside buildings, looks around with the mouse and swings back by itself. Lean, speed blur, wider view and dips are off with reduced motion (`weapons.calm`).

### Wet streets and light
- `wetness` (game.js) rises within seconds of rain and dries slowly; it is `U.wet` in the shaders. `raining` only says whether drops fall.
- `soaked()` in `gfx.js` puts puddles on `road` and `pave` and writes how much a spot mirrors into the picture's alpha, as a negative number. `Post` follows rays from there (`mirror`). Other opaque materials must leave alpha alone.
- `Post.render()` also draws sun shafts (`shafts`) and speed blur (`rush`). All three are off on Low quality.

### Weather
- `raining` and `heavy` (game.js) are the weather people react to and switch at once; `storm.cloud` and `storm.fury` (0 to 1) follow within seconds and are what the sky, the fog and the light use. The kinds are the keys of `WEATHER`; ask `wet()` whether one is rain.
- **The player cannot change the weather**, and nothing in the game may offer it: only `Forecast` (and `dev`) calls `setWeather()`. It follows the table `WEATHER`, so clouds gather before it rains; the kind and the time left are in the world save (`weather`).
- In rain and fog residents, wardens and cameras see less far: whatever asks how far somebody sees multiplies it by `G.sight()`.
- `Forecast` does not run with `#dev`, so that tests stay dry. In tests `dev.wet(true, 'storm')` closes the clouds at once and `dev.storm.hit(metres)` makes lightning.
- Drops and splashes are moved by the shader. `Storm.look()` draws the fixed city from above into a small picture of heights, every few metres, and nothing falls below it. Something new that keeps rain off and is not in a chunk's group must be added to `solid` in `drawRain()`.
- They must leave the picture's alpha alone (`keep`), because puddles store there how much they mirror.
- Lightning is at most two flashes, seconds apart from the next, and off with reduced motion. Keep it that way: flicker can cause seizures.

### Neon signs
- They are drawn only: no parts, no collision, no random numbers, nothing saved. A new kind of shop gets a line in `NEON`; every letter of its word must be in the table `L`.
- A sign hangs on the nearest piece of wall (`s.p`) and is gone while that is; one in a window also goes with its pane (`s.pane.broken`).
- All signs are one mesh of tubes and one of boards. `make()` bends a sign once, nearest first and a few milliseconds per frame, and `join()` puts them together again only when something changed, so never call it every frame.
- Their light on walls and pavement is `neon.lights`, which `cityLights()` adds. Tubes that take turns do so slowly, and not at all with reduced motion; never let one flicker.

### Mist and haze
- Both are added in `Post`'s last step from the picture's depth, on every quality: mist is thin and low (it fills river valleys), haze is tall and only shows towards the sun. They come after the lamps' light on things and before the glow of the lamps in the air.
- `hazy()` in `game.js` says how much. It must stay off where the picture's depth is not the flat city: underground, in the folded city and above the clouds.
- They take their colour from the scene's fog and the sun, so keep those two in step with the sky. They only change what is drawn: nobody sees less because of them.

### Steam and leaves
- Which manholes steam depends on their place alone (`ch.vents`), so nothing is drawn from the random stream and nothing is saved.
- Steam uses the lamps and the colour of the air that `Storm.draw()` works out every frame (`storm.shared`), so `air.update()` runs after it. It must leave the picture's alpha alone, like rain (`keep`).
- A tree's leaves are worked out once (`p.shed`), one tree per frame, with `floorAt()` for the ground and on top of the blades on lawns. An instance stands where the leaf lies; the shader brings it down from the crown. They are gone with their tree.

### Pigeons
- Flocks belong to detailed blocks (`ch.flocks`), at places that depend on the block alone. They are not parts, are never saved and cannot be hurt.
- A bird is `ground`, `fly`, `land` or `away` (at night and in rain, or before it arrives). On the ground it only goes where `free()` says so. Parks have a round above the trees, street corners a narrow one above the crossing, so that nobody flies through houses.
- `Life.scare()` also scares them; how close the player may come is `startle()`, by speed.
- The mesh holds the folded wing as `position` and the spread one as `open`; the shader mixes them by `pose`.

### Worn streets
- `soaked()` calls `roadWear()` and `paveWear()` for whatever lies flat and uses `road` or `pave`. They draw from the place in the city alone, so wear is the same in every world, is not a part and is never saved.
- They know the street grid by its numbers (`PITCH`, `SIDE`, `LANE`): change them with `CELL`, `STREET` and the lanes in `road()`. The winding road in the valleys has its own material and stays clean.
- Look up textures before the first `if`, and widen thin lines by `px`, or they shimmer in the distance.
- Paint on the street uses the material `marking`, not `plain`: `worn()` lets it chip, with soft edges through the picture's samples (`alphaToCoverage`).

### Rooms
- `furnish()` ends with `dressRoom()`, which only draws: no parts, no random numbers. What it adds hangs on the inner walls, the outer walls (`p.inside`, the opening as seen from the room, set in `facade()`) and the slab above, and goes with them.
- A new floor plan needs an entry in `THEMES`; a test checks it. Lamps made with `light()` and `pendant()` are remembered, so that beams go beside them.
- Relief on a wall may stick out about 2 cm above the panelling and 8 cm below it, or furniture and paintings sink into it. Pale wood is drawn as paint.

### Homes and furniture
- In `ITEMS`, a box of the material `fabric` is drawn as a cushion by itself. Use `f_block` with `carpet` for cloth that must stay flat (towels, mats).
- How an item looks can change freely, but it must draw as many numbers from `r` as before, or everything after it on the floor moves. For small differences use `tiny()`, seeded with a colour or a number at hand.
- `livedIn()` runs after the floor plan, so its parts come last on their floor and saved damage keeps its place; a test checks it. Anything new for homes goes there, with its own numbers (`o.r` of `put()`), never into the plans.
- A painting in front of a window is `occupied`: it stays a part, but is neither drawn nor looked at.
- Flames move slowly and never flicker, for the same reason as lightning.

### Paintings and the museum
- A picture is a `pane` with the material `art`; its colour is not a colour but which picture it shows: use `hue()`. Hang one with `canvas()`. A new picture goes into `PICTURES` in `tools/paint_pictures.py` and in `art.js`, in the same order; the sheet holds 16.
- `curate()` runs after the floor plan with its own numbers, like `livedIn()`, so that saved damage keeps its place.
- Any item can have a label: `I.tag([title, text])`, or several with `I.mark(x, z, [title, text])`. E reads it when nothing else is in reach (`reading()`); keep texts in the voice of residents who misunderstand humans.

### Furniture of one kind of building
- Museum, hospital and offices follow one pattern: a module with its items (`…_ITEMS`, merged into `ITEMS` in `purposes.js`, where a name used twice is an error) and one function that runs after the floor plan. It has its own random numbers and finds room with `placer()`.
- What hangs from the ceiling has the options `ghost` and `air` (nothing below is in its way). Boards go through `onWall()` in `civic.js`: walls first, then windows.
- In the shader of `film.js`, a number that seeds a pattern must be rounded first, or neighbouring pixels disagree and the pattern falls apart.
- `monitor()` shows what `working()` picks, so every computer in the city has something on its screen.

### Hotels
- `chambers()` repeats the plan `rooms` in `purposes.js`, as `classrooms()` does with `school`: change both together, or furniture ends up in the walls.
- Clocks are panes of the kind `clock`: with 0 they show the game's hour (`U.hour`), otherwise the time somewhere else.

### Hospitals
- A screen or poster is a `pane` with the material `film`; its colour is what it shows: use `show()`. A new kind goes at the end of `FILMS`, with a branch in the shader. `beat()` is repeated there: change both together. The line wanders slowly and nothing blinks, for the same reason as with lightning.
- `equip()` runs after the floor plan with its own numbers. It finds room with `placer()` from `museum.js`; whatever must stay free (in front of the operating table) goes into `keep`.
- `I.aid()` makes a piece a first aid point: E fills the player's health, once in `REST_AID` seconds per cabinet.
- `I.at` is a number that belongs to the place of an item: use it to seed `tiny()` for differences in looks.

### Aquariums
- There are no bars, night clubs or alcohol in the city: the residents do not like them. Aquariums stand in their place in `MIX`; `tanks: 1` in the world save means it knows them.
- A tank is a flat opaque `pane` (or `cyl`, for jellyfish) with the material `aqua`; everything behind the glass is worked out per pixel. Its colour is not a colour but what it shows: use `pane()`.
- The ocean tunnel must stand along z (`k` 0), because its ceiling is a pane turned about x.

### Water
- `mats.river`, `mats.creek` and `mats.lagoon` come from `waterMaterial()`; fountains still use the plain `mats.water`. Their meshes need `aDepth` (metres of water, below zero under land) and `aFroth`, which `sheetGeometry()` makes from the height of the land. Let the sheet reach under the bank, so that the land draws the shoreline.
- The three share one shader, compiled at the start because the hill's water is in the scene from the beginning. Give a new one the same function, or the first look at it stutters.
- Water writes alpha below -6 and `Post`'s mirror follows rays from it as from puddles (`sea`); the sky comes from `Probe`. How strongly it mirrors from above stands in `water.js` and in the mirror: change both.
- `fx.water` turns the mirror on while a river or the hill is near, also when it is dry. `indoors` eases towards 0 and may stop just short of it, so compare it with .5, never with `!indoors`.

### The city after dark
- Lamps, headlights, tail lights, sirens, signals and shop signs are not Three.js lights. `cityLights()` in `game.js` lists them each frame, `choose()` keeps the nearest `MAX`, and `NightLights` draws a rectangle for each over the finished picture, at half its size: once for what falls on things (`tL`, which multiplies the picture, so things keep their colours) and once for the glow in the air (`tH`).
- They do not cast shadows and pass through walls, so keep a light's reach (`r`) short, and give it a direction where it hangs on a wall.
- A new light outdoors goes through `addLight()` (set `.p` if it belongs to a part that can break), or `cityLights()` if it moves. Lights with `b` or `deep` are for rooms and the subway, and only use `lampPool`.
- Off on Low quality, where the pool lights the street more strongly, in the folded city, underground and by day.

### The horizon
- Three layers follow each other: loaded blocks, then `Skyline` (tiles and boxes from `layoutAt()`, with the `far…` materials, so their windows light up at night), then towers painted on the sky by the `city` part of `SKY_F`. The haze (`haze`, the colour of the fog) hides where they meet, so whatever changes the fog's colour must reach the sky too.
- `skylineUpdate()` hides both in the folded city, underground and above the clouds. `eye` lowers the painted towers as the camera rises.
- `boxes()` repeats the shape of `simpleBuilding()`: change both together, or houses change shape when their block loads.

### Photographed surfaces, reflections and grass
- `game.js` waits for `loadScans()`; the bar on the loading screen shows it. `makeMaterials(renderer, scans)` uses a scan where there is one and paints the surface otherwise, so the game also works without the pictures.
- Colours are packed with the same average as the painted surfaces, because entries tint them. To swap a photograph, change its line in `tools/pack_surfaces.py` and run it; keep the average.
- Scanned materials have the define `SCAN`. Their `roughnessMap` holds cavities in red and roughness around one half in green; the changed shader chunks at the top of `gfx.js` read both from one lookup. Do not add an `aoMap`. `tune()` drops this map on Low.
- A material reflects the surroundings if it has `userData.probe` (how strongly). `userData` is copied as JSON when a material is cloned, so never put textures in it.
- `clouds.webp` holds how much cloud there is (red) and how bright (green); the sky's shader lights it for the hour.
- Lawns are found from the grass boxes and tiles of detailed blocks; blades are never parts and are not saved.
- On Auto, a machine that stays too slow loses first the renewed reflections, then the blades (`spare`).
- `Post` maps colours with AgX and sharpens slightly. A new bright colour looks paler than its hex value; that is on purpose.

### Damage to cars
- A car's damage is `c.harm` (`gone`: a bit for each broken window, `flat`: a bit for each tire, `holes`), in the car's own metres. It moves along when a parked car becomes traffic (`loosen()`), when the player gets in (`enterCar()`) and when they leave it. It is not saved.
- Everything that draws or hits a car must take its place from `bodywork.matrix(c)` (the player's own: `bodywork.seat(v)`), which includes leaning on flat tires. Otherwise holes float.
- Bullets use `bodywork.first()`, which tests the real shape. Rockets, and whatever only asks whether a car is in the way, use the box in `Weapons.traffic()`.
- Window numbers come from `paneOf()` and again from the shader in `glass()`: change both together. Only cars with a `roof` in `VEHICLES` are hollow; vans, trucks and buses show a dark opening.
- The driver of ordinary traffic that is shot at stops and runs (`Life.bail()`, `halt()`, `jumpOut()`). The car then is `empty` without a part (`c.empty.ch` is missing), so `tidy()` removes it instead of parking it. Traffic goes round it (`Life.passing()`). Police and the repair crew never bail out, and in a river valley drivers speed up instead.

### Dents
- `Bodywork.dent(c,x,z,speed)` is the only way a car gets dented; `Physics.crash()` and grazed walls call it. It is kept in `c.harm` as `dent` (one depth for each of `ZONES`) and `off` (bits of `LOOSE`). `fresh()` makes an empty `harm`; `mend(c)` clears it.
- `crush()` and the shader in `dented()` do the same sums, so that bullet holes stay on the metal: change both together. The windscreen does not move, so the front only gives up to where the glass begins.
- Traffic brings its dents as attributes (`aDentA`, `aDentB`), the player's car as uniforms (`userData.hurt`). An attribute that is missing reads 0,0,0,1: the fourth value is therefore stored the other way round, and other things with car paint stay whole.
- A part that came off is cut out in the shader by its place on the car. What is behind it is drawn by `Bodywork.bay()`.

### Garages and cars that are kept
- What was done to a car is `v.tune` (numbers, `plain()`); `v.own` is its number in `garage.cars`. Both go where `harm` goes: when the player gets in, gets out, or a parked car becomes traffic. Only the player's own model shows them.
- Ask `tuned(HANDLING[type],v.tune)` how a car drives, never `HANDLING` alone, and `tough()` how hard a blow is.
- A kept car is saved under `human-imposter-cars-v1`, separately from the world, and cannot be lost: `keep()` remembers its state, `call()` makes it anew at a kerb (`E.placeCar()`).
- While the panel is open the game is paused and `driving` turns the camera round the car. Only add choices at the end of a list: saves hold the index.
- A new colour ends a chase (`shake()`), but not while somebody is watching.

### Cars up close
- Windows are opaque geometry: `lookInside()` follows the line of sight through the glass and finds seats, dashboard, steering wheel, people, and beyond them the surroundings from `Probe`. There is nothing to move or hide, and the picture's alpha stays alone.
- `cabin()` takes its measures from `VEHICLES`; types without a `roof` keep dark glass. Where the seats stand is `SEAT`, and again in `Bodywork.cabin()`, which draws real ones once a window is gone: change both together.
- Who sits in a car is `aSit` for traffic and `userData.sit` for the player's model: 0 nobody, 1 to 2 the driver, from 1.95 on with a passenger; the fraction chooses what they look like.
- `mats.cglass` and `mats.carPaint` also cover other things (the ship, trains). Only geometry with the attributes from `fit()` gets a cabin or seams.
- Copies of a material lose `onBeforeCompile`: call `lookInside()` or `coat()` on the copy, as `makeCarModel()` does.
- Lamps of cars are cut out of the body's surface by `lens()` in `models.js`, so they fit any nose.

### Bicycles
- Bikes in the racks are entries of the `Bike rack` part (`ch.bikes`); a taken one has `off` set and stays gone until the next visit. Loose ones are in `bikes.loose`. None of it is saved.
- `move()` asks `bikes.push()` how far to go and then moves the player like somebody on foot, so walls, kerbs, stairs and gaps just work. `bikes.moved()` takes away the speed that a wall stopped.
- The player is seen from behind while riding; `bikes.rider` is a person outside `life.people` who is only drawn.
- Cyclists have `p.bike` and the activity `cycle`; `Bikes.cycle()` moves them along `lap()`, between parked cars and traffic, always round the same block. `Life.step()` does nothing else with them until they are knocked out.
- In the pose `cycle`, `t` is the angle of the pedals (`p.crank`), not time. `p.roll` leans a whole body to the side.
- Moving the player elsewhere must call `bikes.drop()` first, as with `rides.drop()`.

### Shops the player owns
- A firm is an entry in `business.firms`, saved under `human-imposter-firms-v1` with the seed. Its stock is the one in the town's `Ledger`; the ledger's own hour and `Town.call()` leave owned shops out, because `pass()` sells and pays for them.
- What is sold in front of the player (`town.sold()`) goes into the till at once and is taken off that hour's sales.
- Which shops are for sale follows from their place alone. A new trade needs an entry in `GOODS` and `KEY` (`trade.js`) and must pay for itself in 6 to 14 days; a test checks it.
- `rows()` lists what can be done; the panel and the phone both draw it. Boards are drawn only, like those of `Town.boards()`.
- `b.mine` marks a loaded building of the player: they may be inside after closing.

### Games and sports
- One at a time. `sports.on` says whether anything is played, `sports.foot` whether it takes the hands (ball or rod): weapons are then put away, `useTool()` does nothing and E stops. Whatever takes the player elsewhere calls `sports.drop()`.
- The others in a race are entries of `life.cars` with `race`, moved by `Race.drive()` along `track()`, not by `Life.drive()`. After a crash they ease back to the line (`race.lost`). `far()` is how many metres somebody has driven.
- Where races begin follows from the seed; races never enter river valleys or the embassy's hill (`roadOpen()`), because they are driven on the flat.
- `h.bx`, `h.bz` of a hoop (`ch.hoops`) point from the ring to its board. The ball is stepped by `fly()` in the ring's own metres, 120 times a second. The green part of the meter is `need()`: change the throw and that together; a test throws from everywhere.
- The opponent is a passer-by with `p.caper` and `p.scene` (the `Hoops`), moved by `think()` like the cast of a street scene.
- Jetties are parts of the valley (`jetty`, `jetty.rack`, `jetty.box`); one stands where `jettyAt()` finds room.
- An arcade game runs in its own loop while the panel is open and the city is paused. Its keys go to `sports.key()`. A new one is a class with `step()`, `score`, `over` and `draw()`, and an entry in `MACHINES` (this changes which game a cabinet has).
- Records are saved under `human-imposter-sports-v1`, apart from the world.

### The player's own look, and the view from behind
- There is one body, `E.you` (`life.crowd.you`). A figure with `p.you` is drawn with it: on bicycles, on the giant, in films, in the mirror and from behind. Until its pieces are loaded, or if they are missing, the simple body stands in.
- `Wardrobe.dress()` is the only place that changes it: own look, or `DRESSED` for a disguise. A new outfit in `disguise.js` needs an entry there; a test checks it. Saved under `human-imposter-look-v1`, apart from the world. Only add at the end of a list of colours: saves hold the index.
- All rules belong to the eyes. `Outside` puts its camera in place only between `enter()` and `leave()`, around `life.draw()` and the picture; anything in between that asks for the camera gets the one behind. Never aim or measure from there.
- `outside.free` says where the view exists at all (on foot, no special view), `live` whether it is shown now. It looks at what the eyes look at, so the ring is right in both.
- In the tool, joints repeat those of `HUMAN`: change both together. Skin under cloth is left out in the shader (`uCover`), and so is the shirt under a jacket (`uU`).
- A new piece of clothing: a function and a line in `PIECES` of the tool, an entry in `TOPS` or `LEGS`, its cloth in `WOVEN`, and `pieces()`. Give edges some thickness and round them (`both()` with a radius), or they fray in the mesh; `FINE` lists the boxes with a finer mesh.
- Trousers lie close to the body above 0.9 m, or they come through the top that hangs over them.
- The fourth number of a normal says how open a place is (`aOpen`, for shade in folds); for hair it is how far a place is from where the hair ends.
- Cloth is a photograph (`dist/assets/you/cloth-*.webp`, packed by `tools/pack_surfaces.py`: relief in red and green, light and dark in blue), tinted with the colour chosen. If one is missing, the cloth is plain. Skin is painted by the shader, pores included.
- Hair is drawn in `LAYERS`, each a little farther out and with fewer strands; `COMB` says which way they lie. The upper ones are only drawn close up.

### The car radio
- Only in cars (`vehicle`, not tanks). While `radio.heard`, `Music` and the loop of a chase are silent. The volume is the one of the music.
- A station is always at the same place in its list for a given `radio.clock`; nothing is stored but the station (`human-imposter-radio-v1`).
- Songs follow from station and number. `perform()` hands the band one bar at a time, `AHEAD` seconds early; never schedule a whole song, or the browser chokes on thousands of oscillators.
- A new instrument is a case in `Band.play()`; a new style an entry in `STYLES` and a branch in `bar()`. Render it with an `OfflineAudioContext` and compare the loudness with the others. A new station needs `talk`, `songs` and a `style`; the wiki lists it by itself.
- `E.bulletin()` gives `news()` what happened: stories of the paper, the sky, and the player's car while they are hunted.
- No vocals and no real songs: everything on it must be our own.

### Motorbikes
- They are bicycles with a `kind` (`bikes.on.kind`, `loose`, `p.bike.kind`): taking, leaving, `drop()` and residents on scooters are shared. `Bikes.drive()` and `rolled()` replace `push()` and `moved()`.
- They move like somebody on foot, so walls, kerbs and stairs just work. `animate()` makes more and smaller steps when they are fast, or they would pass through walls.
- Above `FALL` something solid throws the rider off (`fall()`), which costs health. Whatever else should do so calls it too.
- Parked ones (`ch.motos`) follow from the block's place, are not parts and are not saved.

### Weapons
- Fists affect people only. Bullets also break window glass, one pane at a time. Explosions (charges and rockets, both through `detonate()`) are the only thing that damages anything else, through `setAlive()`; keep it that way.
- Panes are entries of a part with material `glass` or `window`. `breakPane()` hides one and `mend()` puts them back; `setAlive()`, Repair and Restore world call `mend()`. A broken pane is saved among the removed parts as `partID~n`, so do not reorder the panes within a part.
- `Weapons.trace()` follows a bullet: it flies on through glass in parts marked `p.window` (facades, glass doors, embassy windows, bus shelters) and can hit somebody behind it. Glass on furniture breaks but does not let it through.
- The player can jump through a broken pane that is wide and tall enough (`gapAt()`): `blocked()` lets them pass once they are level with the sill, and `floorAt()` makes the sill a step. Entries marked `bar` (glazing bars) vanish with the glass.
- Only glass makes a sound when a bullet hits it. Cars (any part with `carPaint`) get a brighter spark and no dust.
- `carry()` moves what is held with the player's steps, by `sway()` (pure), from `player.phase` and `player.stride`. It is off for players who asked for reduced motion.
- Slots: 1 fists, 2 pistol, 3 charge, 4 repair, 5 machine gun, 6 bazooka. 5 and 6 stay hidden until bought. `animate()` keeps firing the machine gun while `Fire` (mouse or touch) or F is in `keys`; everything else fires once per press.
- A rocket follows the line of sight exactly; only its drawing starts at the tube. It explodes at the first solid thing, car or person, or after `ROCKET_RANGE`.
- Weapons stores are buildings with use `weapons`; `furnish()` sets `b.till`, the counter to buy from. They take cash only (`Wallet.spend()`); the safe pays out through `Wallet.withdraw()`. Guns and ammunition are saved under `human-imposter-arms-v1`, separately from the world, and are never lost. `stores: 1` in the world save means it is newer than the stores; `clearStores()` drops outdated damage from older ones.
- Charges are limited to `MAX_CHARGES`, refilled for free at the crate in the embassy's weapons room (`ch.supply`, set in `embassy.js`) or by starting a new world, and sold in weapons stores. The weapons room keeps the name `operations` in the tables, because saved damage depends on it.
- `Life.down(p, x, z, force, how)` takes a person out: state `down`, on the ground for 14 seconds, then removed. Code that looks for people must skip that state.
- A warden takes two body shots or one to the head (`WARDEN_SHOTS`, `HEAD`); punches and explosions, and any shot at a resident, take one.
- Shots are heard by everybody nearby. Attacks and explosions raise suspicion only if a resident sees the player (`Infiltration.event()`). Taking out every warden delays the next ones by `REINFORCE` seconds.

### Player, interaction and persistence
- `animate()` drives movement, streaming, camera, effects, rain and rendering.
- `blocked()`, `floorAt()` and `ceiling()` query chunk colliders and floors. `useTool()` hands slots 1 to 3 to `Weapons` and handles Repair (slot 4) itself; `target()` finds the removed piece to repair.
- `interact()` handles talking (`life.talkTarget()`), restocking charges (`weapons.interact()`), lifts (`findLift()`) and parked cars (`findCar()`).
- `save()` debounces world state to `localStorage` under the key `human-imposter-world-v1`: seed, removed part IDs, visited chunks, discovered districts, charges left and vaults. `load()` also reads `sunbreak-world-v3` saves, and v2 saves without their removed parts, whose IDs no longer match. If you change that schema, update `load()`, `resetWorld()` and `newWorld()` to match.

## How much to test
- Test in proportion to the change, and use common sense. Once is enough: don't repeat a check that passed.
- After a merge without conflicts, push. Don't run the tests again.
- Text and documentation need no tests. `npm run check` and `npm test` are enough for most code; keep `npm run smoke`, pictures and timings for changes to the engine or the look.

## Conventions
- Put changes in the module that owns the concern. Modules receive engine helpers through the `E` object from `game.js`; they do not import `game.js`.
- New UI goes in `index.html` (markup, with element IDs), `style.css` (styles) and `game.js` (wiring, with elements looked up through the `$()` ID helper).
- All `dist/` modules are browser-only (DOM, pointer lock, touch, `localStorage`). Don't use Node APIs in them.

## Known limits
Only people and traffic near the player have a body; they are recreated when an area loads again. Residents of the census are the same people wherever they are met, but away from the player they are only a place in their day. Traffic follows lanes and signals; only rubble and cars that have just been hit are moved by the physics engine.

The roadmap and library decisions are in `docs/GAME_PLAN.md`.
