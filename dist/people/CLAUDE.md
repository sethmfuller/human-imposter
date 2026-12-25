# dist/people

Residents: who they are, how they move, look, talk and react, and the crews that come when something has happened. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `wardrobe.js`: what modelled residents wear. `KITS` (uniforms), `casual()` (pure: clothes on days off), the shader that sews both, and `gear()` (hats, badges, belts, glasses).
- `pursuit.js`: what can hurt the player. `Health`, `route()`, `impact()` and `aimChance()` (pure) and `Pursuit` (wardens' gunfire, police cars, patrols, traffic hitting the player).
- `crew.js`: the Housekeepers' repair crew. `Schedule`, `order()` and `directions()` (pure) and `Crew` (truck, workers, flying pieces).
- `relief.js`: new wardens for empty posts. `Roster` (pure: who is missing where, and when somebody sets out) and `Relief` (the troop carrier, climbing out).
- `services.js`: ambulances and tow trucks. `trail()`, `order()`, `deck()` and `hoist()` (pure: carrying behind somebody, whom to fetch first, where a car stands on the truck) and `Services` (calls, the stretcher, the winch).
- `onlookers.js`: what people do when something has happened. `EVENTFUL`, `ring()`, `parts()`, `aside()` and `SAYS` (pure: what is worth looking at, where they stand, who does what, how they make way) and `Onlookers`.
- `human.js`: `Human`, the player's body: a `Resident` put together from the pieces in `dist/assets/you/`. `HUMAN` (joints), `readPiece()` (pure), the shaders of skin, hair and cloth, `wearables()` (hats, glasses). The pieces are sculpted by `tools/sculpt_human.py` (numpy).
- `reach.js`: hands that touch things. `clasp()`, `along()`, `sip()` and `tableOf()` (pure: how firmly a hand holds, the place on a railing, when a cup is at the mouth, how high a table is) and `Hands` (doors, railings, tables, cups, handlebars).
- `faces.js`: what a face shows. `MIENS`, `mien()`, `blend()`, `gaze()`, `saccade()` and `lips()` (pure: expressions and who has which, moving from one to another, where eyes look, their small jumps, the shape of the mouth for a vowel) and `Faces` (who looks at whom).
- `builds.js`: what bodies are like (pure). `build()` (belly, chest, hips, limbs, height, age, a stick), `aged()`, `skips()`, `carry()` (the pose of old and young), `SHAPE` and `AGE` (GLSL: the surface of the figure, and lines on the skin).
- `children.js`: children out and about. `flight()`, `pursue()`, `caught()` and `beside()` (pure: tag, and walking beside a grown-up) and `Children` (hand in hand, prams, games of tag, drawing sticks and prams).
- `talk.js`: residents who talk to each other. `CHATS`, `TIPS`, `dialogue()` and `seconds()` (pure: what they say, and which line gives something away) and `Talk` (finds two near each other, subtitles, what the player learns, the envelope).
- `address.js`: the mayor's daily speech. `SPEECHES`, `moment()` and `assembling()` (pure) and `Address` (lectern, crowd, applause, subtitles, bell).
- `nav.js`: walkable grid and A* pathfinding. `poses.js`: activity poses.
- `life.js`: the `Life` class: people, jobs, routines, dialogue, dogs, traffic and signals.
- `census.js`: the permanent residents. `settle()` (pure: who lives and works where, families, friends, grudges), `dayOf()`, `doing()`, `dressed()` (pure: somebody's day), `JOBS` and `shifts()` (who works in which building) and `Census` (one quarter of 6×6 blocks at a time).
- `bonds.js`: what residents think of the player. `mood()`, `travels()` (pure: how news spreads) and `Bonds` (pure, saved).
- `trade.js`: what the shops have. `GOODS`, `KEY` (whom a shop cannot do without), `bare()`, `short()` and `Ledger` (pure, saved).
- `chatter.js`: what residents say about themselves and each other. `says()` and `about()` (pure).
- `town.js`: `Town` connects those four to the running game: where everybody should be, going there, being served, hospital, shelves, delivery vans.
- `favours.js`: what residents ask the player to do. `FAVOURS`, `able()`, `offer()`, `words()` and `options()` (pure) and `Favours` (asking, the marker, handing over).
- `scenes.js`: what happens in the street. `SCENES`, `fitting()`, `next()`, `deal()` and `directions()` (pure) and `Scenes` (finding room and passers-by, acting it out, what comes of it).
- `ragdoll.js`: bodies that fall by their own weight (pure). `Ragdoll` (fifteen points held together by rods: `take()`, `begin()`, `push()`, `update()`, and the matrices `Life.body()` draws from), `blow()` and `speed()` (what a hit does to each point).
- `bearing.js`: how people carry themselves between two poses (pure). `manner()` (everybody's own walk), `turning()`, `heading()` (turning before walking), `foot()`, `lifted()` (a leg on a higher step), `weight()` (which leg they stand on) and `Bearing` (leaning into corners, steps while turning, out of breath, the ground under each foot).
- `gait.js`: how the player's body moves on foot (pure). `gait()` (everything about one speed, from a table), `leg()`, `hips()`, `roll()` (one moment of a stride), `flying()` (a jump), `cadence()` (strides per second), `ahead()`, `landing()` and `Motion` (starting, stopping, stairs, corners, steps on the spot, landings).
- `onfoot.js`: how everybody but the player walks and runs (pure). `legsOf()` (the legs of a design), `WAYS` and `wayOf()` (residents, wardens, soldiers, the old…), `strides()` (the strides of `gait.js` as rows of poses, worked out once), `going()` (the pose of somebody on foot), `tread()` (moves their legs on), `paced()` (steps in time with music).
- `legs.js`: walking on six legs. `Gait` (pure: where feet stand, which may step) and `bend()` (two-bone IK).
- `wraith.js`: the Iron Wraith's body (pure): `IRON` (joints, and which bone moves what), `stride()`, `step()` and `blow()` (how it walks and strikes). The class `Wraith` in `resident.js` draws it.
- `resident.js`: modelled residents, from unrigged meshes in `dist/assets/`. `Model` is one shared design: it builds skin weights at load from a table in `DESIGNS` (`TOURIST`, `SARA`, `WARDEN`, `BOB`, `OFFICIAL`, `TROOPER`, `OKAFOR`, `SENTINEL`, `IRON`). `Resident` is one body in the scene (bones, colours, eyelids, jaw, antenna springs). `Crowd` lends bodies to the nearest people.
- `throng.js`: everybody farther away, and the spectators: the same residents, all of one design drawn at once. `level()`, `rest()` and `seatPose()` (pure: which mesh, how often limbs move, what spectators do), `Throng` (people) and `Stands` (the stadium).
- `culture.js`: story data only: names, skin tones, dialogue, `CUSTOMS`, `MISSIONS` and `missionAt()`.

## Life and the bodies of residents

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
- The Iron Wraith (`p.wraith`) takes nothing from the poses but where it looks. Its feet follow the way the body has gone, so it needs no state of its own to walk; it has no ragdoll, and `Throng` never draws it. `later: 'wraith'` keeps its files until `Crowd.also('wraith')`. Its two sides differ, so every joint is listed in `centre`.
- Source models and concept art are in `assets/characters/<name>/`; the game never loads those.
- `Crowd.lend()` serves wardens first, so a chase is never drawn with simple bodies.
- One resident per civilian design (`p.star`, on block 0,0) keeps the model's original colours. `starCheck()` and `starThink()` in `life.js` place them and keep them on their block.
- `openAir()` says how much of the outdoors the player hears: 1 outside, and indoors whatever comes through this building's open doors. `ambient()` scales street, rain and traffic by it.

## The permanent residents

- Everybody in the census (`p.who` on a body in `life.people`) follows from the world seed and has an `id` that never changes. Nothing of the census is saved except who has been replaced after a death. `census.js` has its own random numbers: never use those of the blocks, and never change the order of draws in `settle()`, or everybody becomes somebody else while saved bonds keep their ids.
- `town.want(p)` says where somebody should be now: hospital, an errand, or their day. `Life.think()` asks `town.think(p)` first and only falls back to strolling. `town.live` holds who has a body, so that nobody exists twice; `Life.remove()` clears it.
- `Life.populate()` hands every building with an entry in `JOBS` (`town.runs(b)`) to `town.fill()`. Guards, patients, hotel guests, City Hall and the bases still get anonymous people. While the player is inside, nobody may appear out of thin air: `summon()` lets them come in from the street.
- `Life.person()` draws every number in the same order for the same person, so they look alike in and out of uniform. Add draws at the end, and draw them always.
- A role in `JOBS` must be the `role` of a staff spot in that building, or the person works at any free one. The first role of a shop with goods should be the one in `KEY`; a test checks that every opening hour has somebody.
- `town.fell()` (from `Life.down()`) puts people in hospital, or replaces them if the player ran them over. `Infiltration.event()` calls `town.deed()`: only what was seen spreads.
- Friends are left out of `perceive()`; enemies cause the offence `known` in any clothes.
- Shelves are emptied by `off` on entries of furniture (`WARES` in `town.js`), never by removing parts. The supply chain is worked out once an hour for the quarter the player is in; only a shop the player can see waits for a real van.
- The clock of the town is `day * 24 + hour`. Saved under `human-imposter-town-v1` with the seed; a new world clears it.

## How people carry themselves

- `Life.bear()` puts `Bearing` on top of the pose just before a body is drawn, in a copy: `p.cur` stays the pose itself. It gives back the lean of the whole body (`p.sway`), where the hips go (`p.shift`) and the ground under both feet (`p.bear.h`, `tilt`), which `body()` and `Resident.finish()` use.
- A pose only has to say what somebody does. Do not add swaying, steps or stairs to it.
- Whoever sits, lies, rides or is thrown about is left alone, and so is everybody farther than 45 metres. The ground under single feet is only asked within 24 metres.
- Turn people with `turning()`, not with an ease of your own, or their feet cannot keep up.

## Everybody else on foot

- `going()` gives the whole pose of whoever is moving, from the speed at which they really go. There is no separate run: it comes with the speed. What they carry is put on top of it, as before.
- **Whoever moves a person calls `tread(p, dt)`** after setting `p.v`, and leaves `p.ph` alone: the legs go exactly as far as the body. The left foot lands where the sine of `p.ph` is 1.
- How somebody walks is a line in `WAYS`: factors for the columns of the table in `gait.js`. A change of that table changes everybody's walk.
- Rows are made at the first use of a pair of legs and a way, and only looked up afterwards, so a full street stays cheap. Do not work out strides per person and frame.
- `poses` from `tilt` on belong to walking: the hips turn under the chest, and `lF`, `rF`, `lT`, `rT` are the angles of feet and toes. Other poses leave them at 0. Feet that bend have a bone `toes` in their design.
- The legs of a pose are not eased while somebody walks (`p.stepping`), or their feet would lag behind and slide.
- The mayor (`stately`) uses the same strides through `Mayor.finish()`. Bobs sink, sway and lean with their feet (`ride`). The Iron Wraith has its own steps in `wraith.js`.

## The player on foot

- Seen from behind, the player is not posed by `poses.js` but by `Motion` in `gait.js`: the feet are placed first and stay where they stand, and `Human.stand()` bends the legs to them. `Outside.draw()` sets `p.motion` for that one call of `Life.body()`; without it (bikes, exercises, flying) `Human` takes poses like everybody.
- `w.mood` (optional) carries fear, tiredness, a limp and the like into `Motion.tick()`; it comes from `nerves.js`. Anybody else can leave it out.
- One clock for all of it: `player.gait` counts strides (a foot lands at every half) and is moved on in `movement.js` by `cadence()`. Steps are heard, the eyes bob and the hands in front of them sway by it, so never give one of them a rhythm of its own.
- How far a foot travels while it stands follows from speed, `duty` and `f`. Change the table in `gait.js`, never the path of a foot, or it slides. `tests/gait.test.mjs` checks knees, sliding and jumps.
- `Human` has two pairs of joints more than the pieces know: `toes` and `tips` (of the fingers). `divide()` gives them their share of the skin when a piece is loaded.

## Falling down

- `Life.down()` gives everybody but Bobs and the mayor a `p.rag`. The first time `body()` draws them it hands over their joints (`take()`), and `topple()` lets go; from then on the ragdoll writes the joint matrices, for the simple and the modelled body alike. Somebody nobody looks at just lies down, as before.
- `how` is `punch`, `shot`, `head`, `car`, `blast` or `drop`. A new kind of blow is a case in `blow()` and `speed()`.
- While they lie there, `p.x`, `p.y`, `p.z` follow the hips. Whoever sets another state than `down` needs to do nothing else: `rise()` puts them back on their pose from where they lay.
- The world is only asked again for a point that has moved (`around()`), and nothing is worked out once they lie still. `push()` wakes them.

## Hands that touch things

- `Hands.of()` says for each hand where it should be and how firmly (`k`); `Resident.hold()` then bends the arm from where the pose has it to that place. Poses stay as they are: only modelled bodies close to the camera reach for things, never Bobs, soldiers or the mayor.
- `E.hands.touch(p,x,y,z,seconds)` lets somebody reach for a place once; `follow` is asked again every frame for things that move. `openDoor()` does this for the handle: the leaves marked `grip` in `hangDoor()`.
- A railing is any part with a collider whose name matches `RAIL`.
- `GRIPS` in `bike.js` repeats where the handlebars end in `models.js` and `moto.js`: change both together. The driver's arms are drawn in `throughGlass()` and again in `Bodywork.cabin()`.
- The player's own hand: `reachFor()` in `doors.js` for doors and places, in first person drawn by `Weapons.reaching()`, seen from behind by `Hands`. Whatever is used by hand should call it.

## Faces

- `Faces.turn()` turns the head part of the way towards whoever somebody looks at, before the pose is eased; `Faces.of()` gives eyes, lids, brows and mouth to `Resident.express()`. Only within 16 metres, never for Bobs, soldiers or the mayor.
- What a face says is a key of `MIENS`: chosen by `mien()` from what somebody does and thinks of the player, or set with `p.mien` (and `p.eyes`, a place to look at) for scenes.
- The skin is moved by `features()` in the shader, around the heights in `face` of a design. Pupils are painted by `paint` with `gz` and `uPupil`: a design whose eyes are part of its texture has to paint them, or they cannot move.

## Bodies and children

- `Life.person()` gives everybody a `p.build`, worked out from `p.seed`: draw nothing for it. `p.old` is somebody retired, or one in seven of those without an entry in the census; `p.scale` and `p.speed` already include it.
- `SHAPE` moves the surface of the standing figure before the bones bend it, so clothes and all three meshes follow. Uniforms get 40% of it, because belts and radios hang where they were measured.
- **Nobody can harm a child** (`p.kid`): `down()` lets them flee, `dodge()` takes them out of the way of a car, and bullets, fists and throws leave them out. Keep it that way in anything new that hurts people.
- A child with `p.guide` walks at the hand of a grown-up and one with `p.game` plays tag; both have the state `beam`, so `Life.step()` leaves them to `Children`. When the pair or the game ends they go on by themselves (`part()`, `stop()`).
- `p.grab` belongs to `Hands`: a place to touch, or nothing. How long a warden has held on to the player is `clutch`, a number.
- `p.grab` with a very long time and `follow` is how two hands stay together. With `#dev` no game starts by itself (`calm`).

## Conversations between residents

- `p.chat` is the conversation somebody is in (`a`, `b`, `i`: the line). Whoever sits or stands goes on doing it (`still`); passers-by are borrowed with `p.scene` (the `Talk`) and `p.caper`, and `end()` sends them on where they were going (`p.back`).
- What they say comes from `facts()` (their entry in the census) and `city()`. A new topic is an entry in `CHATS`: `need` returns what goes into the braces, or null.
- A tip must be true: `know()` finds something in the running game, and `learn()` hands it over once the player was within `EAR` when the line `D.tip` was said. A new kind needs an entry in `TIPS`, a case in both, and a line in the wiki.
- They show their lines with `caption()`, so they never interrupt anybody who speaks to the player. With `#dev` no conversation starts by itself (`calm`).

## The mayor's speech

- While the mission of kind `applaud` is on, the mayor speaks whenever the player comes near during office hours (`extra`), besides the daily speech.
- `Address` runs it: `gather` from `GATHER` (11.6), `speak` once the mayor stands at `PODIUM` and it is `START`, then `off`, with `done` until the next day. All speeches must end before 14:00, when the council sits; a test checks it.
- While it is open, `address.stand()` tells `mayorThink()` where to go; `p.podium` is set while the mayor stands there, `p.speaking` while a line is spoken.
- Listeners are ordinary people on spots with `crowd: true` (`ch.crowd`, places in `AUDIENCE`). `fill()` calls people from the block, and adds new ones only where the player is not looking.
- The lectern is a part with `occupied` set while it is put away, so it is neither drawn nor solid. Do not use `claim()` for it.
- Lines appear through `E.caption()`, which never replaces a conversation. In story mode, a player in the crowd (`among()`) who does not hold Q during applause commits the offence `silent`.
- A shot, an explosion (`Life.scare()`) or knocking out the mayor ends it.

## Favours

- One at a time, in `favours.on`, saved under `human-imposter-favours-v1` with the grudges that were settled (`census.peace`). People are kept by their `id` and may be anywhere: `where()` finds their body, or the door of the building they are in.
- A question with `run(i)` in `cover.question` is answered by that function, in free roam too. Use it for new conversations with choices.
- What can be asked must be possible: `able()` decides. A new favour needs an entry in `FAVOURS`, a case there and in `offer()`, and a `step`.

## Street scenes

- One at a time, in `scenes.on` (`happen` in `core/state.js`), never saved, and with `#dev` never by itself (`calm`). `begin(kind)` starts one.
- The cast are ordinary passers-by with `p.scene` and `p.place` (where to stand, what to do). `Life.think()` and `arrive()` hand them to `Scenes.think()`; `let()` gives them back. Whoever is needed besides comes from out of sight.
- `step` is `come` (they walk there), `wait`, for the bag `run` and `back`, for the wallet `lies` and `have`, then `end`.
- A new scene is an entry in `SCENES` with a `cast` and `cases`; every case needs one way each of `good`, `odd` and `bad`. A test checks it, and that the wiki covers it.
- The car that gives up is ordinary traffic with a calm `bail`; `mend()` puts it back into its lane.

## Onlookers

- Whatever is worth looking at calls `E.onlookers.see(kind,x,z,of)`: a new kind needs an entry in `EVENTFUL` and lines in `SAYS`.
- The first who comes calls for help, and only then (`told()`) an ambulance is sent. The second kneels beside whoever is hurt. The others stand in a `ring()` on the pavement and leave the way to the ambulance free (`part()`).
- They have `p.scene` and `p.caper` like the cast of a street scene, `p.sight` and `p.role2`. Whoever is frightened leaves. With `#dev` nobody gathers by themselves (`calm`).
- `gape()` slows traffic down that goes past.

## Health, police cars and gunfire

- `Pursuit.hurt(n, why)` is the only way the player loses health. At zero it calls `die()` in `respawn.js`, whose texts are in `DEATHS`; being caught and dying both end in `wakeUp()`. Health is not saved. It works in free roam too, where dying costs no money.
- Police cars of this module are entries in `life.cars` with `unit: true`, so drawing, collisions, bullets and explosions treat them like traffic, but `Pursuit.drive()` moves them, not `Life.drive()`. Police cars without `unit` are ordinary traffic.
- They follow the roads (`route()`) and only leave them to ram the player's car nearby. When the player is on foot or stopped, the crew gets out; when the player drives off, wardens run back (`p.ride`) and get in.
- Wardens in a car have state `ride` and are not in `life.people`; only `c.crew` and `cover.wardens` hold them. `watching()` makes a crew count as a watcher during a chase.
- `Life.hunt()` stands still while `p.aim` is set; `guns()` sets it and fires. Bullets go through `Weapons.incoming()`: cars stop them and glass breaks. Nobody shoots while the player is on the embassy grounds.
- Wardens on patrol have `p.patrol` and `p.guard`, so they see like bank guards until `callGuards()` turns them into hunters. `p.unit` is the car they stand beside.
- The player's car kills people it hits at `RUNOVER` m/s or faster (`Life.runOver()`, `p.killed`); below that they step aside. Traffic brakes for the player but cannot stop at once, and `struck()` handles the hit.
- Ordinary traffic pulls over for `pursuit.sirens`.
- `Life.plan()` picks a car's turn at the crossing `c.next`; `drive()` calls it again as soon as the next crossing is another one. Of two oncoming cars turning left, one waits for the other.

## Posts, troop carriers and wardens who notice

- A warden at a post or on a beat has `p.stand`. When one is taken out, `Relief.lost()` notes the gap and nobody may appear there by themselves (`relief.empty()`), until a carrier (`c.carrier`, a truck like the crew's) has driven up and somebody has walked there (`p.homing`). Anything that places guards must ask `relief.empty()`.
- `relief.bring(ch, n, make)` sends a carrier with anybody; the invasion uses it for reinforcements. A carrier that is shot at stops and they climb out there.
- Whatever makes noise calls `life.scare()` (shots, blasts) or `life.rouse(x, z, r)` (breaking glass, a thing that lands). Wardens in earshot go and look (`p.alarm`); whoever sees a fight or a colleague on the ground joins (`alert()`, `muster()`). Shooting at one makes the others fight back (`pursuit.provoke()`), also in free roam.
- Never add wardens to a fight out of thin air near the player: use the ones there are, or a carrier.

## The repair crew

- `setAlive()` and `breakPane()` call `crew.damaged()`. After `QUIET` seconds without new damage on a block (and no chase), `dispatch()` sends a truck. One job at a time: `drive`, `work`, `pack`.
- The truck is ordinary traffic with `works`, `steer(k)` (its turn at each crossing) and `park` (where to stop); `Life.drive()` moves it until it is `parked`. Afterwards `leave()` makes it normal traffic.
- Workers are people with `p.works` (their job); `Life.think()` and `arrive()` hand them to `Crew`. Fewer workers standing means slower repairs.
- `held()` lists what must wait: pieces where the player or their car stands, the whole building the player is in, and buildings still collapsing. Never repair around the player, or they are walled in.
- Damaged blocks without detail nearby are forgotten after `AWAY` seconds (`forget()` in `save.js`); they are drawn whole anyway. The embassy's estate is never repaired: aliens do not enter it. River valleys are only repaired this way.

- `job.guards` are wardens at repairs of `SITE` pieces or more, in story mode; they have `p.site` until the crew leaves. `Life.news()` lets residents talk about damage (`E.removed`) and recent repairs (`crew.mended`) on their block.
- `crew.truck` is the last truck sent, also after it has become ordinary traffic. The mission of kind `ride` counts the metres the player spends hidden in it.

## Ambulances and tow trucks

- `Life.down()` calls `services.call(p)`; `fallen()` leaves whoever `awaits()` help lying there. `Physics` asks `services.keeps(c)` before it takes a wreck or an empty car away. Without help (`closed`: with `#dev`, in the invasion, underground) everything disappears as before.
- One ambulance (`job`) and one tow truck (`tow`) at a time, sent by `crew.arrive()`. With `c.siren` a car drives through the middle past a queue (`Drivers.queue()`) and over a red light if the crossing is empty (`free()`).
- The first paramedic (`lead`) walks, by `walk()`: straight, or over the pavement. The second has the state `beam` and is pulled along by `trail()`, and so is the patient (`job.on`) on the stretcher.
- A car on the winch, on the deck or behind the truck is no longer in `life.cars` but in `services.cargo`: only drawn, with a matrix of its own (`c.wreck.m`), until the truck is gone.
