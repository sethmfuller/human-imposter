# dist/player

What the player carries, wears, owns, earns and can do. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `respawn.js`: back to the embassy: on request, when caught, or after dying. `home()`, `wakeUp()`, `die()`.
- `movement.js`: walking, driving, and where the camera is. `look()`, `stride()`, `updateCamera()`.
- `actions.js`: what the player does with the hands: tools, repairs, lifts, talking. `target()`, `pulseRingAt()`, `useTool()`, `findLift()`, `hideSpeech()`, `speak()` and more.
- `weapons.js`: what the player carries. `Supply` (pure charge count), `Arsenal` (pure: bought guns and their ammunition) and `Weapons` (fists, revolver, rifle, bazooka, sniper rifle, charges, explosions, what is drawn in the hands).
- `guns.js`: the models of the revolver, the rifle and the sniper rifle. `loadGuns()` fills `guns` before the city is built (`near` with a picture for the hands, `far` with one colour per point for the back and the stores); `BARREL` and `FORE` say where they shoot from and where the left hand goes. Without the files, the plain guns of `models.js` stand in. `tools/pack_guns.py` makes the files.
- `store.js`: weapons stores. `GOODS`, `refusal()` and `buy()` (pure: what is sold, and when it cannot be bought) and `Store` (the counter and its panel).
- `heist.js`: money. `Wallet` (pure), `fortify()` (the vault in every bank), `buildSafe()` (the player's safe) and `Heist` (cracking, taking, depositing, cameras, alarm).
- `caper.js`: robbing a bank with a plan. `SIGHTS`, `WAYS`, `CREW`, `ready()`, `minutes()`, `settle()` and `stars()` (pure) and `Caper` (looking it over, the crew, the way out, the page on the phone).
- `toss.js`: small things to pick up and throw. `KINDS`, `kindOf()`, `sort()`, `force()`, `speed()`, `outcome()` and `arc()` (pure), `litter()` (bottles and cans on the street) and `Toss` (taking, aiming, throwing, breaking, hitting).
- `stride.js`: moving on foot (pure): `glide()` (getting up to speed), `Leap` (forgiving jumps) and `Eyes` (soft kerbs, landings, sidesteps).
- `business.js`: shops the player owns. `TRADES`, `PRICES`, `EXTRAS`, `ASKS`, `forSale()`, `pull()`, `profit()`, `load()`, `worth()`, `tidy()`, `hour()` and `stars()` (pure: what a shop costs, sells and leaves) and `Business` (the board beside the door, the books, the page on the phone, fetching loads).
- `look.js`: the player's own look. `SKINS`, `HAIR`, `TOPS`…, `START`, `DRESSED` (what a disguise looks like), `tidy()`, `pieces()` and `Look` (pure: what is worn, owned and what it costs) and `Wardrobe` (the panel; embassy, clothing stores, barbers).
- `arms.js`: the player's arms in front of the eyes. `sleeve()` (pure: what a look shows on the forearms) and `Arms` (the hands everything is held with, dressed all at once).
- `outside.js`: the player seen from behind (key Y). `facing()` and `room()` (pure) and `Outside` (camera, mirror, and what hands, chest and head do on top of `Motion` in `gait.js`: `busy()` fills in only the joints that are needed).
- `flat.js`: a flat of the player's own. `GOODS`, `NEEDS`, `ASKS`, `plan()`, `fits()`, `snap()`, `start()`, `judge()`, `stars()` and `tidy()` (pure: what is sold, the rooms, what fits where, what a guest thinks) and `Flat` (the board, building the floor, carrying furniture, guests, the page on the phone).
- `vigor.js`: food, sleep and fitness. `MEALS`, `SNACKS`, `TRAITS`, `breath()`, `steady()`, `mends()`, `reach()`, `swing()`, `beat()`, `gain()` and `wakeAt()` (pure: what is served, what can be trained and what it is good for, how long somebody sleeps) and `Vigor` (tables, machines, beds, the breath bar, the page on the phone).
- `disguise.js`: what the player pretends to be (pure): `OUTFITS`, `excused()`, `Disguise` (clothes, forged papers, envelopes, improvements of the embassy) and `gossip()`.
- `hide.js`: hiding places. `rounds()` (pure) and `Hide` (climbing in, wardens looking inside).
- `jobs.js`: undercover jobs. `pour()`, `punctual()`, `due()` and `WAGES` (pure) and `Jobs` (a café shift, the bus route, delivery rounds, their panel).
- `climb.js`: fire escapes. `fits()`, `sites()`, `climbTo()` and `thud()` (pure), `buildEscape()` and `Climb`.
- `vault.js`: over walls and up ledges. `judge()` (what is in front, and whether there is a way), `course()` (where the feet are), `over()` and `grips()` (the body) and `long()` (pure) and `Vault`.
- `nerves.js`: what the body gives away. `dread()`, `lame()`, `slip()`, `glance()` and `HABITS` (pure) and `Nerves` (fear, tiredness, a limp, rain, stumbling, hands on walls and knees, small habits).
- `titan.js`: the Titan Bulwark, a suit that comes from the sky (key I). `TITAN`, `glide()`, `thrust()`, `noticed()` and `Armour` (pure) and `Titan` (calling, climbing in and out, walking, blows, leaps, plates, both views).
- `bulwark.js`: what the suit looks like and how it moves. `JOINTS`, `cadence()`, `duty()`, `foot()`, `bend()` and `arms()` (pure) and `Bulwark`.

## Weapons

- Fists affect people only. Bullets also break window glass, one pane at a time. Explosions (charges and rockets, both through `detonate()`) are the only thing that damages anything else, through `setAlive()`; keep it that way.
- Panes are entries of a part with material `glass` or `window`. `breakPane()` hides one and `mend()` puts them back; `setAlive()`, Repair and Restore world call `mend()`. A broken pane is saved among the removed parts as `partID~n`, so do not reorder the panes within a part.
- `Weapons.trace()` follows a bullet: it flies on through glass in parts marked `p.window` (facades, glass doors, embassy windows, bus shelters) and can hit somebody behind it. Glass on furniture breaks but does not let it through.
- The player can jump through a broken pane that is wide and tall enough (`gapAt()`): `blocked()` lets them pass once they are level with the sill, and `floorAt()` makes the sill a step. Entries marked `bar` (glazing bars) vanish with the glass.
- Only glass makes a sound when a bullet hits it. Cars (any part with `carPaint`) get a brighter spark and no dust.
- `carry()` moves what is held with the player's steps, by `sway()` (pure), from `player.phase` and `player.stride`. It is off for players who asked for reduced motion.
- Slots: 1 fists, 2 revolver, 3 charge, 4 repair, 5 rifle, 6 bazooka, 7 sniper rifle. `GUNNED` lists those that shoot. 5 to 7 stay hidden until bought. `animate()` keeps firing the rifle while `Fire` (mouse or touch) or F is in `keys`; everything else fires once per press.
- The scope (`Weapons.scope()`, right click or C) narrows the view in `widen()`, slows `look()`, and switches the view from behind off. `scoped` ends by itself as soon as the gun is put away. Beyond 110 metres `cast()` looks at one more ring of blocks.
- A rocket follows the line of sight exactly; only its drawing starts at the tube. It explodes at the first solid thing, car or person, or after `ROCKET_RANGE`.
- Weapons stores are buildings with use `weapons`; `furnish()` sets `b.till`, the counter to buy from. They take cash only (`Wallet.spend()`); the safe pays out through `Wallet.withdraw()`. Guns and ammunition are saved under `human-imposter-arms-v1`, separately from the world, and are never lost. `stores: 1` in the world save means it is newer than the stores; `clearStores()` drops outdated damage from older ones.
- Charges are limited to `MAX_CHARGES`, refilled for free at the crate in the embassy's weapons room (`ch.supply`, set in `embassy.js`) or by starting a new world, and sold in weapons stores. The weapons room keeps the name `operations` in the tables, because saved damage depends on it.
- `Life.down(p, x, z, force, how)` takes a person out: state `down`, on the ground for 14 seconds, then removed. Code that looks for people must skip that state.
- A warden takes two body shots or one to the head (`WARDEN_SHOTS`, `HEAD`); punches and explosions, and any shot at a resident, take one.
- Shots are heard by everybody nearby. Attacks and explosions raise suspicion only if a resident sees the player (`Infiltration.event()`). Taking out every warden delays the next ones by `REINFORCE` seconds.

## Throwing

- `Toss` finds single pieces inside furniture by their shape (`kindOf()`), so a new cup or vase can be taken without doing anything. What cannot be told by its shape is wrapped in `I.as(name, () => …)` in its item. Things of `KINDS` with `whole` are parts, taken with `E.claim()`.
- A piece that was taken is an entry with `off` and `taken`; repairing brings it back. Whole parts return when the player is far away. None of it is saved.
- What flies belongs to the physics engine (`physics.toss()`), or falls by itself without it. Frail things end in `smash()`; `outcome()` says what it does to somebody. Thrown things break glass, never parts.
- Bottles and cans on the street are `ch.small`; their places come from a hash of the block, never from its random stream.
- While something is held (`toss.held`) the weapons are put away and `useTool()` goes to `Toss`.

## The player's own look, and the view from behind

- There is one body, `E.you` (`life.crowd.you`). A figure with `p.you` is drawn with it: on bicycles, on the giant, in films, in the mirror and from behind. Until its pieces are loaded, or if they are missing, the simple body stands in.
- `Wardrobe.dress()` is the only place that changes it: own look, or `DRESSED` for a disguise. A new outfit in `disguise.js` needs an entry there; a test checks it. Saved under `human-imposter-look-v1`, apart from the world. Only add at the end of a list of colours: saves hold the index.
- All rules belong to the eyes. `Outside` puts its camera in place only between `enter()` and `leave()`, around `life.draw()` and the picture; anything in between that asks for the camera gets the one behind. Never aim or measure from there.
- Hands in front of the eyes come from `E.arms.hand(H, left)`, with `H` from `models.js`; never give them materials of their own. `Wardrobe.dress()` passes the same look to `E.you` and `E.arms`. A new top needs its case in `sleeve()`, a new print one in the shaders of both `human.js` and `arms.js`.
- `outside.free` says where the view exists at all (on foot, no special view), `live` whether it is shown now. It looks at what the eyes look at, so the ring is right in both.
- In the tool, joints repeat those of `HUMAN`: change both together. Skin under cloth is left out in the shader (`uCover`), and so is the shirt under a jacket (`uU`).
- A new piece of clothing: a function and a line in `PIECES` of the tool, an entry in `TOPS` or `LEGS`, its cloth in `WOVEN`, and `pieces()`. Give edges some thickness and round them (`both()` with a radius), or they fray in the mesh; `FINE` lists the boxes with a finer mesh.
- Trousers lie close to the body above 0.9 m, or they come through the top that hangs over them.
- The fourth number of a normal says how open a place is (`aOpen`, for shade in folds); for hair it is how far a place is from where the hair ends.
- Cloth is a photograph (`dist/assets/you/cloth-*.webp`, packed by `tools/pack_surfaces.py`: relief in red and green, light and dark in blue), tinted with the colour chosen. If one is missing, the cloth is plain. Skin is painted by the shader, pores included.
- Hair is drawn in `LAYERS`, each a little farther out and with fewer strands; `COMB` says which way they lie. The upper ones are only drawn close up.

## Disguises, gossip and hiding

- An outfit in `OUTFITS` excuses offences (`excuses`), if need be only in some buildings (`uses`). `Infiltration.update()` passes its list through `excused()`. A gun in the hands is never excused.
- Uniforms come off people who lie down (`from`: their roles) or from a clothing store. Colleagues (`asks`) come up with a question from `quiz`; the first option is right. A wrong answer blows the uniform for a while (`me.blown`; use `me.as`, not `me.worn`, to ask what people believe).
- What witnesses saw is in `p.knows`, with the clothes the player wore; `gossip()` spreads it. Whoever knows and sees the same clothes causes the offence `known`. Changing clothes unseen shakes it off. A new kind of deed needs a line in `DEEDS`.
- Clothes are saved under `human-imposter-disguise-v1`, separately from the world. Being caught costs the uniform, unless the embassy has a tailor.
- Goods in `store.js` have a `shop` (`clothes`, `embassy` for the improvements at the safe; none is the weapons store). Improvements are paid from the safe first (`Wallet.settle()`).
- `hide.on` is the part the player is in. `rides.hidden()` and `rides.target` ask `Hide`, so everything that asks them works for hiding too. Anything that moves the player elsewhere must call `hide.leave()`.

## Roofs

- `buildEscape()` runs last in `createChunk()` and names its own parts (`key:escape{building}.{storey}`), so no other ID moves. `sites()` lists places along the back wall; the first free one is used. A building without room has none.
- While `climb.on` is set, `move()` only calls `climb.move()`. A blown-up storey ends the climb there. In a chase, E prefers the ladder and hiding places to a chat.
- Falls hurt in story mode (`thud()`): one storey is free, eight are deadly.
- Wardens take the lift to the player's roof (`p.up`, `p.top` is the building). They never jump and stop at the edge; to follow to another roof they need the lift down and up again.

- `Vault.tries()` is asked every frame somebody wants to go somewhere: after a jump key, in a sprint, or in the air. While `vault.on` is set, `move()` only calls `vault.move()`, and nothing collides, so `judge()` must be sure of the landing first. Whoever is moved elsewhere in between is let go of; `vault.drop()` does it at once.
- It asks `E.solid` and `E.floorAt`, never the parts: broken windows and blown-up walls then count by themselves. Something is climbed only if it has a floor to stand on; a collider without one is only gone over.

## Body language

- `nerves.mood` is the only thing `Motion` in `gait.js` knows about the player's state (`w.mood`, optional). It changes how the body looks and never how fast it is.
- The eyes get a little of it through `nerves.eyes()`, which is off with reduced motion. Breath is one clock, `mood.lungs`: chest, eyes and sound go by it.
- What the hands hold by themselves goes through `p.grips` (left, right: `[x, y, z, how firmly, curl]`), read by `Hands.of()` in `reach.js`. With `#dev` no habit begins by itself (`calm`); `nerves.begin('watch')` starts one.

## The suit

- `titan.state` is where the suit is (`away`, `fall`, `empty`, `worn`, `rise`, `broken`), `titan.on` whether the player is in it (`board`, `in`, `out`). While `on` is set, `move()` only calls `titan.move()`, and `E.onFoot()` is false. It is there in every mode, from the first day; only `refuse()` says no.
- Whoever moves the player elsewhere calls `titan.drop()`. Climbing out properly is `leave()`, which looks for room beside it first.
- Nobody sees who is inside. `noticed()` leaves only the offences that can be seen from outside, and `suit` by itself stops at `ENOUGH`. Being seen climbing in or out is `board`. Witnesses of what the suit does never know the player for it.
- Harm goes to the plates (`titan.take()`, from `Pursuit.hurt()`), never to the player. When they give way the player stands beside it unhurt.
- Fists damage the city through `weapons.wreck()`, as every explosion does, and people through `Life.down()`, which spares children.
- Nobody can grab hold of it: `Life.hunt()` keeps wardens at a distance, and `Pursuit` lets all of them shoot, also in the first missions.
- It is one skeleton of hard plates: nothing bends, so every point follows one bone. Feet are placed first (`foot()`), then the hips, then the knees (`bend()`). A foot that stands goes back as fast as the ground, or it skids; a test checks it. `JOINTS` belongs to the model and to `tools/pack_titan.py`: change them together.

## Undercover jobs

- A delivery round (`van`) starts at the board that `Town.boards()` puts beside bakeries, warehouses and factories. It shares `doors()`, `there()` and `leg()` with the bus.
- A job is as good as the others do it: `good` calms suspicion, `perfect` pays more and raises it, `poor` hardly pays. Money goes into the wallet's cash at once.
- `jobs.on` is the current shift. While it is set, E goes to `jobs.press()` first (café) and F in the bus to `jobs.doors()`. A place rests for `REST` seconds after a shift. A chase, being caught or leaving the counter or the bus ends it.
- `furnish()` sets `b.bar`, the counter of a café. Bus stops are the `Bus shelter` parts of detailed blocks; `E.takeBus()` makes the bus and puts the player in it.

## Banks and money

- `furnish()` calls `fortify()` for the back room of a bank. Its parts are named `key:vault{building}.{n}`, apart from the other furniture, so do not reorder them.
- A vault opens by its lock (E for `CRACK` seconds) or with a charge. Cash racks (`p.loot`) survive explosions. Breaking any piece of the vault rings the alarm, which exposes the player through `Infiltration.expose()` without a witness.
- Cameras count as watchers (`Heist.watching()`). Their dome is a pane of glass, so the pistol blinds them. Spots marked `guard` are filled first and stay occupied after closing. Bank guards are wardens (`p.guard`) who only see what is in front of them, until `callGuards()` turns them into hunters when a chase starts nearby.
- Money is saved under `human-imposter-money-v1`, separately from the world: `cash` is lost when caught, `safe` never is, not even in a new world. Opened vaults and taken racks are in the world save (`vaults`). Restore world locks vaults but does not refill them.
- Steel doors have two phases, moved by `work()` (pure): `w` turns the wheel and draws the bolts, then `t` swings the door; shutting is the reverse. The safe's panel appears only once its door is open, because it pauses the game.
- An entry with `off` set is not drawn (money that is not there). Move or hide single entries with `E.place(e)`.

## A bank robbery with a plan

- `caper.plan` (target, what was seen, way, crew) is saved under `human-imposter-caper-v1`; `caper.on` is the running job and is not. Its `phase` is `set`, `in` (the clock runs) or `away`.
- The bank asks `Caper` and works without it: `lock()` (seconds for the lock), `loops()` (cameras), `grace()` (alarm), `covered()` (nobody sees the money go). `blind(p)` says who sees nothing wrong; `perceive()` leaves them out.
- The crew are people with `p.caper` and `p.scene` (the `Caper`), moved by `think()` like the cast of a street scene.
- What is taken from the racks is ordinary cash. `finish()` only adds what the buyers pay on top, after the shares.
- Whatever takes the player to the embassy calls `caper.abandon()`.

## Shops the player owns

- A firm is an entry in `business.firms`, saved under `human-imposter-firms-v1` with the seed. Its stock is the one in the town's `Ledger`; the ledger's own hour and `Town.call()` leave owned shops out, because `pass()` sells and pays for them.
- What is sold in front of the player (`town.sold()`) goes into the till at once and is taken off that hour's sales.
- Which shops are for sale follows from their place alone. A new trade needs an entry in `GOODS` and `KEY` (`trade.js`) and must pay for itself in 6 to 14 days; a test checks it.
- `rows()` lists what can be done; the panel and the phone both draw it. Boards are drawn only, like those of `Town.boards()`.
- `b.mine` marks a loaded building of the player: they may be inside after closing.

## The player's flat

- One floor of an apartment building, in `flat.own` (`E.flat`), saved under `human-imposter-flat-v1` with the seed. Which flats are for sale follows from their place alone.
- `furnishFloor()` calls `flat.build()` there instead of `furnish()`. Every piece has a number (`n`) that never changes, and its parts are named by it (`own{b}.{f}.{n}.`), so moving one does not touch the damage of another.
- `rebuild()` takes the floor down and makes it anew. Anything that keeps parts or entries of a room must let go of them there.
- The census still has people living there. They are never put on that floor (`Life.populate()`, `Town.think()`), only out of sight in the lift.
- Only the part round the lift is the player's (`R` in `plan()`); behind the inner walls is nothing.
- `GOODS` says what a piece is for, `NEEDS` what guests look for and say. A new purpose needs both; a test checks it. Guests are residents of the census with `p.scene` (the `Flat`).
- `calm()` makes suspicion rise more slowly once guests have spoken well of the flat.

## Food, sleep and fitness

- Everything here only adds something. Nobody starves or falls over: never add a penalty for not eating, sleeping or training. Being out of breath only takes a little of the running speed.
- `vigor.on` is what the player sits at, trains on or sleeps in; `move()` then only asks `moved()`. Whatever takes the player elsewhere calls `vigor.drop()`.
- A seat or machine in use has `used` set to the `Vigor` itself, so no resident takes it.
- Sleeping passes the time in small steps with `passTime()`, so that `Town` sees midnight. `wake()` takes residents of the census off the scene; they come back where their day says.
- What it changes is read elsewhere: `health.boost`, `weapons.steady`, `reach()` in `toss.js` and `climb.js`, `run()` in `move()`. Saved under `human-imposter-body-v1`, apart from the world.
