# dist/ui

Everything that is read or clicked: display, menus, phone, wiki, newspaper, photo mode. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `panels.js`: opening and closing the menu and the sheets: journal, newspaper, safe, store, war room, desk. `start()`, `leaveMenu()`, `readWiki()`, `showMenu()`, `newspaper()`, `journal()` and more.
- `map.js`: the map: streets, parks and houses from above, and what moves on it. `paintMap()`, `blips()`, `mapUpdate()`, `bigMap()`.
- `hints.js`: what E would do here, and the marker of the mission. `hintUpdate()`, `aim()`, `waypoint()`.
- `controls.js`: buttons, keys, mouse and touch. `listen()`.
- `hud.js`: the display while playing. `tidy()`, `visible()` (when a part is shown), `bearing()`, `rim()`, `pick()`, `sector()`, `arc()`, `Feed`, `roll()`, `reach()` and `hint()` (pure) and `Hud` (radar, wheel of tools, messages, banners, threats). Its styles are in `dist/hud.css`.
- `photo.js`: photo mode (P). `review()` and `keep()` (pure) and `Photos` (who is in the picture, taking it, the notebook's pages). Pictures are saved under `human-imposter-photos-v1`. While it is open, `body.photo` hides the interface and tools do nothing; anything a picture shows counts as recorded (`Infiltration.noted()`).
- `title.js`: the title page. `SHOTS`, `glide()` and `standing()` (pure: the camera's way, and how far the player is) and `Title`.
- `wiki.js`: what the game wiki says: `SHELVES`, `ARTICLES`, `find()`, `links()` and `plain()`. Data only; numbers come from the game's own tables.
- `guide.js`: the wiki on the screen. `parse()` and `pieces()` (pure) and `Guide` (shelves, articles, search, the way back).
- `menu.js`: the pause menu. `Menu` shows one view of `#menu` at a time (`main`, `controls`, `settings`, `game`), handles Back, arrow keys and tabs, and asks twice before what cannot be undone (`confirm()`). Keep `main` a short list: a new setting goes in a view, a new key in one of the three tabs, and what E does near something is said by the hint there, not here.
- `paper.js`: the newspaper. `STORIES`, `SMALL`, `merge()`, `edition()` and `lines()` (pure: what is printed) and `Paper` (what happened, photographs, the sheet, the headline boards).
- `feed.js`: what residents post on Blink (pure). `SAID` (per kind of news), `DAILY`, `CAPTIONS`, `feed()`, `won()` and `captions()`.
- `phone.js`: the phone. `trace()` (the way along the streets), `bearing()` and `Diary` (pure: the player's posts and followers), `Clips` (short films by witnesses) and `Phone` (key N, its apps).

## The display

- `E.hud`. A part with the class `fade` is shown while `visible()` says so: after a change (`HOLD` seconds), when it matters, or while Tab is held (`peek`). Call `hud.touch(id)` to show one for a moment. No boxes, no logos, no key lists: a key belongs in a hint, a lesson or the menu.
- Messages go through `notify()`; they queue in `Feed`. What the display shows anyway (the place, the tool in the hands) needs none. Large words are for `banner()`: exposed and mission complete, little else.
- The radar's city is painted by `cityMap()` once in a while, north up, and turned by CSS; `blips()` in `map.js` lists what moves. A mark with `rim` waits at the edge. Letters go into `names`, so that they stay upright.
- `pursuit.hurt(n, why, from)` with a place points at it. `hud.hit()` marks a shot that met somebody.
- While `hud.wheel` is open time runs at a fifth, and `look()` steers the wheel. `canArm()` says when it may open; elsewhere Tab only shows everything.
- `#targetHint` is written through `hud.hint.textContent`; a text that begins with a key and ` · ` gets a key cap.
- `#game[data-hud]` is the mode, `--hs` the size. On touch the radar is at the top, because thumbs need the lower corners.

## The title page

- `#welcome` is the title page. While `title.on` is set, the camera follows `SHOTS` and `move()` does nothing. `title.pose` holds the camera still for pictures and tests.
- It begins at the embassy, where the game will start, so that nothing has to load at the first click. `title.streets` makes `desiredChunks()` load the blocks around `CITY` as well; the shots with `stand` are left out until those are there. `E.standAt()` moves the player there meanwhile, because people and traffic exist around the player, and `leave()` brings them back.
- Phones, Low quality and reduced motion stay at the embassy; with reduced motion the camera stands still.
- Blocks seen from there do not count as visited.

## The phone

- `E.phone` (`pocket` in `core/state.js`). The game goes on while it is open; keys go to `phone.key()` first and the mouse is free. Whatever opens a menu or moves the player elsewhere calls `phone.open(false)`.
- `feed()` works out all posts from the newspaper's events, the same every time. A new kind in `STORIES` needs lines in `SAID`; a test checks it. Only the player's own posts are saved (`human-imposter-phone-v1`, with the seed).
- `Clips.film()` looks for a witness with a clear view; `shoot()` draws a few small frames from their eyes just before the picture, and only while a film is being made. `Life.draw()` puts the player's own body last (`life.own`), and `shown()` switches it on for the film alone.
- `phone.mark` is where the player wants to go: it comes first in `aim()`. `bigMap()` draws the map of `mapUpdate()` into any canvas.

## The newspaper

- Whatever is news calls `E.paper.log(kind, data, x, z)` (from `Infiltration`: `G.news()`). A new kind needs a line in `STORIES`. Only events are saved (`human-imposter-paper-v1`, with the seed); `edition()` works out the pages from them, the same every time.
- An edition covers the 24 hours before `PRESS`. A story of weight `NEWS` or more brings an extra after `EXTRA` hours.
- `snap()` waits until the player looks at the place and then takes the picture from the canvas, right after a frame (`drawn()`). Only the last few are kept, because they are large.
- The headline boards are drawn only. They stand beside parts named `News stand`.
- `E.sky()` belongs to the folded city. Ask `E.forecast.kind` for the weather.
