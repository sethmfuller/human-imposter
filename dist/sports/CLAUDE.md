# dist/sports

Races, basketball, fishing, arcade machines and football. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `race.js`: street races. `EVENTS`, `meet()`, `circuit()`, `track()`, `spot()`, `lane()`, `pace()` and `standing()` (pure: where races begin, which way they go, the line on the road, how the others drive) and `Race` (the others, the gates).
- `hoops.js`: basketball. `lob()`, `need()`, `fly()` and `Word` (pure: the throw, the ball with ring and board, the game HUMAN) and `Hoops`.
- `angling.js`: fishing. `FISH`, `wait()`, `catchOf()`, `tug()`, `reel()` and `jettyAt()` (pure), `buildJetty()` (called by `valley.js`) and `Angling` (rod, float, line, what was caught).
- `arcade.js`: the machines in arcades: `Queue`, `Crossing`, `Windows` (whole games without DOM, but for `draw()`), `MACHINES`, `scores()` and `machine()` (which game a cabinet has).
- `sports.js`: `Sports` joins those four: what is near, the panel, the display while playing, records, the page on the phone. `book()` and `reward()` are pure.
- `football.js`: a match. `Match`, `kick()`, `roll()` and `clockOf()` (pure: seven against seven, the ball, the clock), `seatGeometry()` and `Football` (players, spectators, scoreboards, the ball for the player's own feet).

## Games and sports

- One at a time. `sports.on` says whether anything is played, `sports.foot` whether it takes the hands (ball or rod): weapons are then put away, `useTool()` does nothing and E stops. Whatever takes the player elsewhere calls `sports.drop()`.
- The others in a race are entries of `life.cars` with `race`, moved by `Race.drive()` along `track()`, not by `Life.drive()`. After a crash they ease back to the line (`race.lost`). `far()` is how many metres somebody has driven.
- Where races begin follows from the seed; races never enter river valleys or the embassy's hill (`roadOpen()`), because they are driven on the flat.
- `h.bx`, `h.bz` of a hoop (`ch.hoops`) point from the ring to its board. The ball is stepped by `fly()` in the ring's own metres, 120 times a second. The green part of the meter is `need()`: change the throw and that together; a test throws from everywhere.
- The opponent is a passer-by with `p.caper` and `p.scene` (the `Hoops`), moved by `think()` like the cast of a street scene.
- Jetties are parts of the valley (`jetty`, `jetty.rack`, `jetty.box`); one stands where `jettyAt()` finds room.
- An arcade game runs in its own loop while the panel is open and the city is paused. Its keys go to `sports.key()`. A new one is a class with `step()`, `score`, `over` and `draw()`, and an entry in `MACHINES` (this changes which game a cabinet has).
- Records are saved under `human-imposter-sports-v1`, apart from the world.
