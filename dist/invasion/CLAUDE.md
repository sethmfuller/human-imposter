# dist/invasion

Soldiers, the war, governing, the ship and the mothership. The plan is in `docs/INVASION.md`. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `soldier.js`: `soldierGeometry()`: the simple armour, worn only while the models are missing, and the rifle.
- `squad.js`: what soldiers do. `slot()`, `inLine()`, `stepAside()`, `choose()` and `rival()` (pure) and `Squad` (orders of each squad, following, fighting, radio, the panel).
- `teams.js`: the four squads (pure): `TEAMS` (leader, size, health, weapons, colour), `missing()` (whom the beam brings), `place()` and `clearOf()` (when a rocket may be fired).
- `leaders.js`: `Leaders`: the leaders lost in the city (`PLACES`), and finding them.
- `command.js`: the command view. `ground()`, `middle()` and `apart()` (pure) and `Command` (camera, marks, clicks).
- `capture.js`: soldiers who go down. `Army` (who is in prison or dead, saved), `chances()`, `raid()` and `nearest()` (pure) and `Capture` (wounds, arrests, the armoured wagon, prisoners, rescues).
- `campaign.js`: `Campaign` (pure, saved): how far the war is: `phase`, what was stolen or sabotaged (`PLANS`), places taken, the reserve.
- `shield.js`: `Shield`, the dome over the city and how it falls.
- `war.js`: the invasion. `PLACES`, `guards()`, `armour()`, `chance()`, `assault()`, `repel()` and `standing()` (pure) and `War` (defenders, tanks, landing, squads far away, attacks on what is held, General Vorn, retreat, defeat, victory).
- `elite.js`: the Iron Wraith. `WRAITH`, `HOMES`, `harm()`, `reaches()` and `escort()` (pure) and `Elite` (who turns out and when, what it withstands, its blow).
- `turret.js`: the auto turrets of the base. `TURRET`, `SHAPE`, `mode()`, `ease()` and `bite()` (pure) and `Turrets` (whom they shoot at, damage, engineers who turn one round, the picture).
- `reign.js`: after the victory. `Rule`, `DECREES` and `rebels()` (pure) and `Reign` (the desk, risings, the alien among the troopers, revolt).
- `flight.js`: the player's ship. `fly()`, `lead()`, `chase()`, `blur()` and `record()` (pure) and `Flight` (boarding, camera, cannon, missiles, tractor beam, fighters, sea of clouds, display).
- `mothership.js`: what hangs above the clouds. `GATES`, `bend()`, `hits()`, `confine()`, `bump()` and `fire()` (pure) and `Mothership` (emitters, hatch, tunnel, reactor, escape).

## The basement and the soldiers

- This is step 1 of the invasion in `docs/INVASION.md`.
- The chamber (`CHAMBER`) and the lift (`LIFT`) are in `ground.js`, like the subway: `walled()`, `seeThrough()` and `hitGround()` have a case for them. What it looks like is a set (`E.newSet()`), not a chunk, and cannot be damaged.
- The podium, the office floor and the land have a hole above the lift; the moving `deck` fills it. `Basement.update()` runs before `move()`, so the lift carries the player.
- Whatever only asks for x and z finds the embassy above. Ask `basement.inside()` too, as `insideBuilding()` does (there it is no building).
- Soldiers are people in `life.people` with `soldier: true` and state `squad`; `Life.step()` hands them to `Squad.step()`. They have no chunk, are never witnesses (`G.people()` leaves them out), and the player's bullets, punches and car do not hurt them; explosions do.
- They wear the models `TROOPER` and `OKAFOR` (class `Trooper` in `resident.js`). Each plate follows one bone and only the cloth between them bends: `plates()` has the weights for both, measured on the trooper; Okafor's heights go through `onTrooper()`, and the coat has its own rule. `Trooper` lays the rifle and then bends both arms to it.
- Squads with `heavy` in `TEAMS` wear `SENTINEL`, leader included. It is not built like the trooper (short legs, wide chest, closed fists), so it has its own weights (`SIDES`, `CROTCH`) and its own `hold` for the rifle. Bodies are scaled until the hips match, so its `tall` is smaller than it looks.
- Designs with `later` are loaded by `Crowd.fetch()`, once the player pulls the odd book. The beam waits for them.
- If a model is missing, `body()` draws the pieces of `ARMOUR`. There the rifle is laid from the right hand to the left (`Life.rifle()`), so a pose only has to bring both hands to it.
- Following: straight if the way is free, else in the player's own steps (`trail`), else over the block's grid. Whoever is far behind or stuck turns up again out of the player's sight (`rejoin()`).
- They never shoot through a friend, and step out of the way when the player holds a gun and they stand in front of it.
- `p.foe` on a warden is the soldier they fight. `Life.hunt()` then ignores the player, and `Squad.duel()` fires instead of `Pursuit.guns()`.
- On cars `unit` is `true`; on people it is the car they stand beside. Use `isCar()` where both can come.
- In story mode, being seen with them is the offence `army`, and a fight exposes the player. Wardens on patrol are only attacked on an order.
- Whatever takes the player to the embassy calls `squad.retreat()`. The squad is not saved.

## Capture and the prison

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

## Squads, leaders and the command view

- This is step 3 of the invasion. Every squad has its own entry in `squad.orders`; ask `squad.of(p)` for a soldier's. `squad.sel` is the squad that listens (-1: all), `squad.picked` its soldiers. Give orders through `give()`, `send()` or `set()`.
- What a squad is good at is a number in `TEAMS`, never a check of its name. Only add squads at the end: saves hold the index.
- `army.found` lists the squads whose leader has been found; only those can be beamed in. Kowalski is in `army.held` until freed, and `release()` marks a leader as found.
- Vex and Marlowe are people with state `lost` until spoken to. They have no spot and no chunk.
- The lift carries `LIFTED` followers. Those after them (`p.back`) turn up by `rejoin()` instead.
- Soldiers' rockets are the player's (`Weapons.rocketFrom()`), so they do real damage. `Squad.launch()` must keep asking `clearOf()`.
- While `command.on` is set, `animate()` slows `dt` by `SLOW`, `move()` ignores the keys, and clicks and keys go to `Command`. Whatever moves the player elsewhere or opens a menu closes it.
- The trooper's `paint` colours shoulders and helmet band by `p.top`, the squad's colour.

## The base, the shield, the invasion and governing

- These are steps 4 to 6. `E.war` is the `Campaign` (what is saved, under `human-imposter-war-v1`), `E.battle` the running invasion (`War`), `E.reign` what comes after. `E.war.phase` is `quiet`, `war` or `won`. `E.atWar` is also true during a rising.
- Undercover rules only hold in the phase `quiet`: `Infiltration.update()` returns early otherwise, and its panel shows `G.front()`.
- What is done in the base is a key of `PLANS`, with a number if there are several (`tanks0`). What it changes in the battle is asked of the `Campaign` (`has()`, `count()`, `shield`), never of the base.
- Outfit `officer` excuses `command`. Offences there are `base`, `command` and `sabotage`; `zone()` says which applies where. Part IDs follow the rules of the prison.
- A tank is a car of type `tank`. `c.enemy` marks one of theirs in the invasion (not `foe`: on a warden that is the soldier they fight), `c.armor` the hits it takes.
- Defenders exist only while the player is within `NEAR` of a place (`battle.posts`); elsewhere they are only a number (`left()`). They are wardens with a `post`, where they stand until `alert`.
- Squads sent to a place far away leave the scene (`battle.away`) and `assault()` decides. Whoever comes back is in `battle.coming`. Count both as present (`battle.absent`), or they are replaced twice.
- In the invasion troopers come from `war.reserve`; before and after it they are always replaced. `standing()` decides when it is lost.
- `battle.threat` is an attack on a place the player holds, or on `GATE`; after the victory, on the prison. `siege()` runs it: the attackers are people while the player is near, otherwise `decide()` asks `repel()`. A place's `id` is also the key in `war.guard`, the troopers left there (`station()`), who are drawn by `watchmen()`.
- An Iron Wraith is a warden with `p.wraith` and `p.tough` (hits left; `Life.down()` asks `withstand()` first). It has no gun: `Pursuit.guns()` and `Squad.duel()` leave it out, and `Elite.update()` lets it strike. It never rides a car or arrests anybody. It is only called after an alarm (a chase in the base, reinforcements in `HOMES`), and `p.escort` marks the two beside General Vorn. The model is fetched on entering the base or once there is a war (`Crowd.also()`). Without it (`elite.ready`) none appears.
- A turret stands where `TURRETS` in `base.js` says. The part of the block (`p.turret`) is only its plinth and what it collides with; `turret.js` draws the rest in one batch, as long as the part is alive. It is never a car or a person: soldiers with rockets get it from `turrets.foes`, with `turret` and `enemy` set. `war.turned` holds the ids that fight for the player; one that is broken loses that. The model is loaded two blocks away and goes through `E.prepare()`.
- What holding a place is good for is asked with `battle.mine(id)`; its text is `bonus` in `PLACES`. `battle.open` says whether the player can land somewhere, `battle.tanks(id)` whether a tank stands there.
- General Vorn (`p.boss`: hits left) defends the last place (`last()`). `Life.down()` asks `strike()` first; at zero they surrender (`p.yields`) and `war.general` is set. Squads cannot take the last place alone.
- `fail(true)` is a retreat, `fail()` a defeat. `war.gloat` makes the next noon speech one of `GLOAT`.
- Rockets of enemy tanks are `hostile`: they wound soldiers and never kill them at once.
- A `Rule` moves by itself to the `rest` of its style. Decrees are taken in order; every one needs an option that calms.
- `p.mole` marks the alien among the troopers. Talking to a trooper then opens a question with `mole: true`; `Infiltration.answer()` hands it to `Reign.accuse()`.

## The ship and the mothership

- While `flight.on` is set, `move()` and `updateCamera()` only call `Flight`, and keys go to it. The player's position is the ship's, so streaming follows. `insideBuilding()` is then undefined and `rides.hidden()` true.
- `flight.fast` (high or fast) loads only the outside of blocks (`desiredChunks()`), so there are no people below; `flight.high` (above `CLOUDS`) stops streaming and hides the city. Whatever changes with height goes through `flight.air()`.
- Whatever moves the player elsewhere calls `flight.drop()` first; `E.leave()` calls `drop(false)`, because boarding uses it.
- `this.held` hangs in the tractor beam: a person with state `beam` (`Life.step()` skips them) or a car handed to the physics engine. Soldiers, the mayor, stars, tanks and the wagon cannot be lifted.
- City damage by the cannon and by dropped cars goes through `detonate()`, like everything else.
- `mother.stage` is `cloud`, `outside`, `tunnel`, `core`, `escape`, `gone` or `away`. Its coordinates are its own (`HOME` is the middle); the tunnel's middle is `bend(z)`.
- A gate is solid by `hits()` and drawn from the same numbers: change both together. `works(g)` says whether it still moves (every second one stops during the escape). Broken emitters stay broken after being shot down.
- Only the three nearest turrets and two nearest fighters shoot; with more, nobody gets close. When changing speeds, gates or `fire()`, check that the way out can still be flown, not only that the test passes.
- Records and the golden paint are saved under `human-imposter-flight-v1`.
