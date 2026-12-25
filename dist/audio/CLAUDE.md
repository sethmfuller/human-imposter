# dist/audio

Everything that is heard. Rules for the whole game are in the `CLAUDE.md` at the root.

## Modules

- `cues.js`: every sound the game makes: recordings, the generated cues that stand in for them, and the city in the background. `sound()`, `ambient()`, `openAir()`, `hum()`.
- `voices.js`: what residents sound like. `translate()`, `alien()`, `syllables()`, `voiceOf()`, `prosody()` and `mouth()` (pure: their language, a voice for everybody, when each syllable sounds, how far the mouth is open), `Voices` (who speaks, and from where) and `sing()` (makes it heard, also offline).
- `tunes.js`: songs nobody recorded. `STYLES`, `compose()`, `chord()` and `bar()` (pure: the notes of a song, bar by bar) and `Band` (plays them with oscillators and noise, also offline).
- `radio.js`: the car radio. `STATIONS`, `playlist()`, `onAir()`, `tuneTo()`, `news()` and `shade()` (pure: who sends what when, the bulletin, what a colour is called) and `Radio` (key R in a car).
- `audio.js`: `Sounds`, the recorded effects and background loops, with their volumes, and `Motor`, the recorded engine and tires of the player's car, whose pitch follows the speed. `sound()` in `cues.js` plays these and falls back to its generated cues. Files are cut from the raw library (`assets/sounds/`, not in git) by `tools/pack_sounds.py`; the safe, bullets on metal and the bursting tire are computed by `tools/make_sounds.py`, which needs no library.
- `acoustics.js`: where a sound is. `ROOMS`, `STEPS`, `UNDER`, `space()`, `through()`, `side()`, `impulse()` and `top()` (pure: how places answer, what walls let through, what a floor sounds like) and `Acoustics` (echo, muffling, left and right, footsteps).
- `music.js`: the songs. `lay()` and `loud()` (pure: when each song of a set plays, and how loud) and `Music`. A set is every song in `SONGS`, blended over `BLEND` seconds, then `REST` seconds of silence. Pausing and chases hold it (a chase has its own loop in `ambient()`). The MP3s in `dist/assets/music/` are made from `assets/music/` by `tools/pack_music.py`, which makes them equally loud; the recordings stop abruptly, so all fades happen here.

## Where sounds are

- `sound(name, volume, at)`: give `at` as `[x, z, y]` whenever something in the world makes the sound. `Acoustics.bus()` then puts it on the right side, behind walls and into the echo of the place. Without `at` the player makes it. Names in `DRY` belong to the interface and have no echo.
- The volume still comes from `nearness()`; `through()` only takes away what walls keep.
- A new sound made in `cues.js` connects to `dest||audio.destination`, never to the destination alone.
- A footstep asks what is drawn under the foot (`floor()`): the highest entry whose material is in `UNDER`. A new floor material needs a line there, or it sounds like stone.
- `loop()` takes the highest note that comes through as `cut`; the same recording can run twice (`crowd#wall`: people in the next room).

## Voices

- Whoever shows a line with `speak()` or `caption()` makes it heard as well: `Voices.line()` looks for the person of that name. `sound('voice',volume,at)` in the same breath only sets how loud; without a line it is a murmur. `what` with radio, phone or loudspeaker in it takes away the lows and the highs.
- The language is worked out from the English word alone, so it is the same in every world. `HEAD`, `V`, `TAIL` and `ENDS` are its sounds: changing them changes every word. `ODD` keeps out what would mean something in ours; a test reads all texts of the game for it.
- A voice follows from `p.seed` and who somebody is. Soldiers, leaders and humans speak as the player does (`ours()`).
- `p.voice` is what somebody is saying; the jaw follows it (`jaw()` in `resident.js`).

## The car radio

- Only in cars (`vehicle`, not tanks). While `radio.heard`, `Music` and the loop of a chase are silent. The volume is the one of the music.
- A station is always at the same place in its list for a given `radio.clock`; nothing is stored but the station (`human-imposter-radio-v1`).
- Songs follow from station and number. `perform()` hands the band one bar at a time, `AHEAD` seconds early; never schedule a whole song, or the browser chokes on thousands of oscillators.
- A new instrument is a case in `Band.play()`; a new style an entry in `STYLES` and a branch in `bar()`. Render it with an `OfflineAudioContext` and compare the loudness with the others. A new station needs `talk`, `songs` and a `style`; the wiki lists it by itself.
- `E.bulletin()` gives `news()` what happened: stories of the paper, the sky, and the player's car while they are hunted.
- No vocals and no real songs: everything on it must be our own.
