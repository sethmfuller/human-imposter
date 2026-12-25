# Human Imposter

You are the only human in a city of aliens pretending to be human. Blend in, learn their customs, search their buildings, and find out why they copied us. A browser game built on Three.js, formerly called Sunbreak City.

## Run locally

1. In a terminal in this folder, run:

   ```sh
   npm start
   ```

3. Open <http://localhost:8000> in your browser. Node.js is required. Three.js is already bundled, so you don't need to install packages to run this version.

On the title page, **Install as an app** (Chrome, Edge) gives the game its own window and icon. Its files stay on your computer, so the app also starts while the server is off. Run `npm start` again after an update, and open the game once, to get the new version.

Alternatively, run `python3 -m http.server 8000 --directory dist`.

## Source layout

- `dist/index.html` — game HUD, title page, wiki, controls
- `dist/ui/title.js` — the title page and its camera
- `dist/ui/wiki.js`, `dist/ui/guide.js` — the game wiki: its articles, and how they are shown
- `dist/style.css` — interface styles
- `dist/game.js` — starts the game, makes its systems and runs the loop
- `dist/core/` — what everything else is built on: shared state, scene, materials, saving
- The other folders of `dist/` hold one concern each: `world`, `buildings`, `people`, `vehicles`, `player`, `story`, `sports`, `invasion`, `render`, `audio`, `ui`. Each has a `CLAUDE.md` that lists its modules and their rules. Some of them:
- `dist/world/plan.js`, `dist/world/quarter.js` — the plan of the city: streets that were never built and what lies there instead, houses on their plots, hills in parks
- `dist/player/weapons.js` — fists, pistol, explosive charges and restocking, rifle, bazooka and sniper rifle
- `dist/player/store.js` — weapons and clothing stores, and improvements of the embassy: goods, prices and the counter
- `dist/vehicles/tuning.js` — garages: repairs, paint, wheels, tuning, and cars you keep and send for
- `dist/player/look.js`, `dist/people/human.js`, `dist/player/outside.js` — the player's own look: choices and wardrobe, the human body (sculpted by `tools/sculpt_human.py`), and the view from behind
- `dist/vehicles/drivers.js` — how others drive: overtaking, parking, the horn, arguments after a bump
- `dist/people/services.js` — ambulances for whoever lies in the street, tow trucks for wrecks
- `dist/people/onlookers.js` — crowds that gather, call for help, film, and make way
- `dist/audio/voices.js` — the language of the residents, and a voice for each of them
- `dist/people/bearing.js` — leaning, turning, shifting weight, and feet that find the steps
- `dist/people/reach.js`: hands that hold door handles, railings, cups and handlebars
- `dist/people/faces.js`: eyes that follow you, expressions, and mouths that shape words
- `dist/people/builds.js` and `dist/people/children.js`: bodies of every shape and age, and children at play
- `dist/people/talk.js`: residents talk to each other, and can be overheard
- `dist/story/detective.js`: inspectors who ask witnesses, and the sketch of the player
- `dist/world/scars.js`: bullet holes, splinters, soot, and furniture and street signs that go over
- `dist/vehicles/fuel.js`: petrol stations, filling up, mud and the car wash
- `dist/player/flat.js`: the player's own flat, its furniture and the guests who judge it
- `dist/player/vigor.js`: food, sleep and fitness
- `dist/vehicles/transit.js`: taxis, trams and buses to ride in
- `dist/story/events.js`, `football.js`, `stadium.js`: street markets, parades, a run through the city and football
- `dist/world/seasons.js`, `snow.js`: the four seasons, snow, slush, bare trees and the snow plough
- `dist/world/change.js`, `sites.js`, `posters.js`: shops that change hands, building sites that grow, and posters
- `dist/world/lie.js`, `avenue.js`: streets that bend, boulevards across blocks and roundabouts
- `dist/world/slope.js`: hills, terraces and retaining walls
- `dist/ui/hud.js`, `dist/hud.css`: the display while playing: radar, wheel of tools, messages, threats
- `dist/world/freeway.js`, `dist/world/overpass.js`: the elevated highway, its ramps and its traffic
- `dist/people/ragdoll.js` — bodies that fall by their own weight
- `dist/sports/race.js`, `hoops.js`, `angling.js`, `arcade.js`, `sports.js` — street races, basketball, fishing, arcade machines, and what joins them
- `dist/player/business.js` — shops the player owns: buying, stock, prices, staff, the till
- `dist/audio/tunes.js`, `dist/audio/radio.js` — the car radio: songs composed and played in the browser, six stations, their hosts and the news
- `dist/vehicles/moto.js` — motorbikes: scooter, road bike and trail bike, with wheelies, jumps and falls
- `dist/vehicles/dents.js` — cars that dent where they are hit, and lose bumpers, bonnets, lamps and mirrors
- `dist/player/caper.js` — bank robberies with a plan: scouting, three ways in, a crew of two, and the getaway
- `dist/people/scenes.js` — small things that happen in the street: a stolen bag, a car that gives up, somebody on one knee
- `dist/ui/phone.js`, `dist/ui/feed.js` — the phone: what residents post about you, contacts, and a map that finds the way
- `dist/story/fire.js`, `dist/ui/paper.js`, `dist/people/favours.js` — fires and the brigade, the newspaper about what really happened, and favours for residents
- `dist/people/census.js`, `dist/people/bonds.js`, `dist/people/trade.js`, `dist/people/chatter.js`, `dist/people/town.js` — permanent residents with homes, jobs, families and memories, and shops that run out
- `dist/player/disguise.js`, `dist/player/hide.js`, `dist/player/jobs.js`, `dist/player/climb.js` — disguises and gossip, hiding places, undercover jobs, fire escapes
- `dist/render/swift.js` — which pieces cast shadows, and shaders made ready during loading
- `dist/buildings/masonry.js`, `dist/people/wardrobe.js` — mouldings and roof machinery; uniforms, clothes, hats and glasses
- `dist/render/scans.js`, `dist/render/probe.js`, `dist/world/grass.js` — photographed surfaces, live reflections, blades of grass
- `dist/story/lessons.js` — what the first missions teach, and how much easier they are
- `dist/audio/acoustics.js` — echo, sounds behind walls, footsteps by surface
- `dist/audio/music.js`, `dist/ui/photo.js` — the songs, blended into each other with silences in between; photo mode
- `dist/buildings/embassy.js`, `dist/world/estate.js`, `dist/world/scenery.js`, `dist/world/forms.js` — the embassy, the hill it stands on, and their shapes
- `dist/buildings/cityhall.js` — City Hall, where the mayor works
- `dist/people/address.js` — the mayor's daily speech at noon
- `dist/player/heist.js` — money, bank vaults and the safe in the embassy
- `dist/buildings/basement.js`, `dist/invasion/soldier.js`, `dist/invasion/squad.js` — the hidden basement of the embassy, and the player's soldiers
- `dist/invasion/teams.js`, `dist/invasion/leaders.js`, `dist/invasion/command.js` — the four squads, where their leaders are lost, and the command view
- `dist/invasion/campaign.js`, `dist/buildings/base.js`, `dist/invasion/shield.js`, `dist/invasion/war.js`, `dist/invasion/reign.js` — what has been stolen from the army, its base, the shield, the invasion, and governing afterwards
- `dist/story/fold.js` — how the city is folded at night
- `dist/story/giant.js` — Upper Management, and riding on his hat
- `dist/invasion/flight.js`, `dist/invasion/mothership.js` — the player's ship, its beam, weapons and dogfights, and what hides above the clouds
- `dist/invasion/capture.js`, `dist/buildings/prison.js` — wounded and captured soldiers, the armoured wagon, and the prison they are taken to
- `dist/people/relief.js` — troop carriers that bring new wardens to empty posts
- `dist/player/toss.js` — small things to pick up and throw
- `dist/people/crew.js` — the alien repair crew that puts damaged blocks back together
- `dist/vehicles/bodywork.js` — what bullets do to cars: broken windows, flat tires, holes
- `dist/buildings/glass.js` — windows that shatter when shot
- `dist/render/gfx.js` — procedural materials, `Atmosphere` (sun, sky and environment by hour) and `Post` (ambient occlusion, bloom, tone mapping; quality `auto`/`low`/`high`).
- `dist/vehicles/models.js`: vehicle, foliage and people geometry. Vehicles face -z, people face +z.
- `dist/buildings/purposes.js`: building uses (`USES`), the mix per district (`MIX`), opening hours, furniture (`ITEMS`) and `furnish()`.
- `dist/people/nav.js`: walkable grid and A* pathfinding. `dist/people/poses.js`: activity poses and walk/run cycles.
- `dist/people/life.js`: the `Life` class: people, jobs, routines, dialogue, dogs, traffic and signals.
- `dist/people/culture.js`: story data only: names, skin tones, dialogue, `CUSTOMS`, `MISSIONS` and `missionAt()`.
- `dist/story/infiltration.js`: `Cover` (pure suspicion rules) and `Infiltration` (perception, missions, wardens, notebook, HUD).
- `dist/people/pursuit.js`: the player's health, wardens' gunfire, police cars, patrols and being hit by traffic.
- `dist/vendor/three/three.module.min.js` and `dist/vendor/three/three.core.min.js` — vendored Three.js v0.179.1
- `dist/vendor/three/LICENSE.txt` — Three.js license
- `dist/vendor/rapier/` — vendored Rapier v0.21.0 physics engine and its license (Apache 2.0)
- `server.mjs` — small local-only development server
- `package.json` and `package-lock.json` — project package metadata

Run `npm run check` to check the JavaScript syntax and `npm test` to test the game rules.

## Playing

The title page leads to the **game wiki**, which explains every character, building, vehicle, weapon and mission. It is also in the pause menu, and `#wiki` at the end of the address opens it directly.

- **Go undercover:** a story of 15 missions, then endless assignments. Residents notice running, jumping, weapons, attacks, trespassing and wrong answers. If you are exposed, get out of sight.
- **Free roam:** the same city with no suspicion, plus flight.

Anything small can be picked up with **E** and thrown: hold the button to aim, let go to throw. Cups, bottles, vases and monitors shatter, a hit on the head knocks people out, and the noise draws wardens away from their posts.

Wardens who are taken out are not replaced by magic. Their post stays empty until a troop carrier has driven up with new ones, and it can be stopped on the way. Wardens in earshot of a fight join it.

The weather changes by itself: clear, cloudy, rain, storms and fog. In rain and fog nobody sees as far.

Weapons stores (marked **W** on the map) sell a rifle (**5**, hold to keep firing) for $6,000, a bazooka (**6**) for $15,000 and a sniper rifle (**7**, right click or **C** for the scope) for $11,000, plus ammunition and charges. They only take the cash you carry; the safe in the embassy lets you take money out. Bought guns are yours for good, even after being caught or in a new world.

Weapons are always at hand: **1** punch, **2** revolver (unlimited ammunition), **3** explosive charge (five-second fuse), and **4** repairs damage. Fists and revolver knock out anybody, wardens included. Bullets also shatter windows, but nothing else in the city except cars: their windows break, their tires burst and the metal keeps the holes. A car with flat tires is slow and pulls to one side, and so are the police. Shoot at somebody's car and they jump out and run; the car is yours. You can also jump through a broken window if it is big enough. Charges blow up any structure. You carry up to five; restock at the crate in the embassy's weapons room, behind the entrance hall.

What you destroy does not stay destroyed. About 20 seconds after the last damage on a block, an orange Housekeeper truck (orange on the map) drives there and a crew floats the pieces back into place. They wait while you are inside the building. Knock them out or blow up the truck and another comes later. Blocks you leave behind are repaired while you are away. Only the embassy is yours to repair.

There is one odd book in the office of your embassy. Pull it out, ride down, and beam in Sergeant Okafor and three troopers. **Z**: follow me, **X**: hold here, **V**: attack what is in the middle of the view. Being seen with them raises suspicion, and a fight gives you away.

Three more leaders are lost in the city: Tiny Kowalski and the heavies, Vex and the rocketeers, Doc Marlowe and the engineers. The war table in the basement says where to look, and the map shows a pulsing ring. Every squad follows its own orders: **B** chooses one squad, or all of them. **M** opens the command view: the city from above, while time crawls. Click a squad to choose it, a place to send it there, or an enemy to attack.

A soldier who goes down is wounded: press **E** beside them, or let a comrade help. Wardens who get there first march them to an armoured wagon. Stop it (shoot the tires, block the road, then force the back doors), or they end up in the Guest House, marked **P** on the map, until somebody gets them out: pick the locks or blow up the bars, walk in dressed as a warden with forged papers, or send your squad from the table in the basement.

Their army sits in Camp Cordial, across the river north of the plaza. Dressed as a warden you can walk in; the command building wants an officer's uniform. Steal the plans and codes, sabotage the tanks, and take the core of the shield that covers the city. The war table lists what is done.

When you are ready, or not, give the signal at the war table. Five places have to be taken. Each one is good for something, and they come back for it, so leave guards behind. General Vorn defends the last one. Your reserve replaces those who fall. You can call a retreat; when nobody is left, the invasion has failed, but what you stole stays stolen. Once the city is yours, sit down at the mayor's desk in City Hall and govern it. The residents stay loyal to the old council, so keep an eye on the unrest, and on your own troopers.

The ship on the pad beside the embassy is yours. Press **E** under it to beam up; **K** calls it to you wherever there is open sky. Look where you want to go: **W** flies, **Shift** boosts, **Space** and **C** go up and down. Click fires the cannon, **R** sends a missile after whatever is marked, and holding **Q** switches on the tractor beam, which lifts cars and residents. Let go high up, and whatever it held comes down hard. They send fighters if you overdo it.

One of the clouds over the city is humming. Behind it hangs their mothership. Break its four shield emitters, fly in through the hatch, get past fourteen moving gates to the reactor, and be outside again before the fire is.

Upper Management inspects the city every afternoon from three to six. He is more than a hundred metres tall and steps over the houses. When he stands still, walk up to one of his feet and press **E**, then climb with **W**. Hold **Space** when he feels you. From his hat you decide where he walks (**W**, **Shift** to hurry) and what he stamps flat (click); **C** shows him from outside, **E** gets you down. After that, **H** calls him.

Late at night the city is put away. Be outdoors, on foot, when the loudspeakers say so: the streets curl up until the city closes over your head. While it is folded you weigh next to nothing. Hold **Space** to float, right across to the houses above, where down is the other way. Bring back seven golden birds and you may fold the city yourself, with **O**.

You have 100 health. Wardens shoot during a chase, and moving cars hurt: both cost health, which returns after a few seconds without harm. At zero you wake up in the embassy without the money you carried. Wardens patrol on foot and beside parked police cars; if you drive away they get in and follow. Your own car kills anybody you hit at speed, and people notice.

You can ride in the back of a pickup: walk up to one that is waiting or moving slowly and press E. It takes you wherever the driver goes. People on the street can see you, and find it odd, unless you lie down with C. That also shakes off wardens. E or Space hops off.

This works with parked pickups and trucks as well, and with one you drove yourself; they just do not go anywhere.

Trucks are better hiding places. Stand behind one that waits at a light and press E to force its back doors. Inside nobody sees you; C opens the doors a crack to look out. If somebody saw you get in, the wardens will stop the truck and search it.

Cars have weight: each type accelerates, grips and turns differently, and slides more in the rain. W A S D or the arrow keys drive, S brakes, Space is the handbrake for drifting, F honks, and the mouse looks around.

Bicycles stand in racks around the city. E takes one, W pedals, Shift goes faster than any warden can run, and F rings the bell. They fit through parks and gaps where cars cannot follow. The residents ride them too, mostly round and round the same block.

Motorbikes stand at the kerb. W goes, Space brakes, Shift lifts the front wheel, and a wall at speed sends you on without the bike.

E talks, searches, drives, uses lifts, and opens and closes doors and shutters. Hospital, grocery and hotel doors open by themselves. Hold Q to mimic a resident. The mayor speaks in front of City Hall every day at noon; whoever stands in the crowd is expected to clap (Q). J opens your notebook.

Saves from Sunbreak City are carried over; the oldest ones lose their list of removed pieces.

The roadmap is in [docs/GAME_PLAN.md](docs/GAME_PLAN.md).

This is a browser game, not an Unreal Engine project. If moving to another engine, use this as a reference for gameplay and procedural generation rather than expecting its Three.js code to transfer directly.
