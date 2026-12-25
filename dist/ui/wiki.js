// The guide to the city: everything the game explains about itself, as articles. Pure data and small helpers; guide.js shows them.
// Numbers come from the game's own tables, so they cannot go out of date. `covers` names what an article explains ('use:bank', 'vehicle:taxi'…):
// tests/wiki.test.mjs fails when something in the game has no article. A new feature needs its article here, in the same commit.
// Text: paragraphs are separated by an empty line; '## ' starts a heading, '- ' a list item, '1. ' a step; [[id]] or [[id|words]] links to an article; `E` is a key.
import { STREET } from '../world/scars.js';
import { GRAVE, COLD, PRINT, LIKE, KNOWN } from '../story/detective.js';
import { EAR, CLOSE, PATIENCE, STASH, TIPS } from '../people/talk.js';
import { EVENTS } from '../sports/race.js';
import { value, THREE_FROM, WORD } from '../sports/hoops.js';
import { FISH } from '../sports/angling.js';
import { MACHINES, COIN, PURSE } from '../sports/arcade.js';
import { STAKE } from '../sports/sports.js';
import { USES } from '../buildings/purposes.js';
import { TRADES, EXTRAS, WAITS, LIMIT } from '../player/business.js';
import { TOPS, LEGS, HAIR, BEARDS } from '../player/look.js';
import { translate } from '../audio/voices.js';
import { EVENTFUL } from '../people/onlookers.js';
import { BEDS, HELP as CARE } from '../people/services.js';
import { PRESS, EXTRA, STORIES } from './paper.js';
import { SAID, GIFTS } from './feed.js';
import { SCENES } from '../people/scenes.js';
import { LOOSE, NAMES, engine } from '../vehicles/dents.js';
import { MOTOS, FALL } from '../vehicles/moto.js';
import { STATIONS } from '../audio/radio.js';
import { STAGES, PRICE, FINISH, RIMS, SPACES, COMFORT } from '../vehicles/tuning.js';
import { SIGHTS, WAYS, CREW, REST as REST_CAPER } from '../player/caper.js';
import { DAILY_POSTS, VOUCH } from './phone.js';
import { FAVOURS, HOURS as TIME } from '../people/favours.js';
import { VEHICLES } from '../vehicles/models.js';
import { HANDLING } from '../vehicles/drive.js';
import { MISSIONS, CUSTOMS } from '../people/culture.js';
import { OUTFITS } from '../player/disguise.js';
import { GOODS } from '../player/store.js';
import { TEAMS } from '../invasion/teams.js';
import { PLACES as FRONTS } from '../invasion/war.js';
import { WRAITH, HOMES } from '../invasion/elite.js';
import { TURRET } from '../invasion/turret.js';
import { PLANS } from '../invasion/campaign.js';
import { TURRETS } from '../buildings/base.js';
import { STYLES, DECREES } from '../invasion/reign.js';
import { WEATHER } from '../world/storm.js';
import { RANGE, PER_LITRE, CAN, WASH, TANK } from '../vehicles/fuel.js';
import { KINDS } from '../player/toss.js';
import { WAGES, CUPS, STOPS, HELP } from '../player/jobs.js';
import { GOODS as TRADE, KEY, CALLS } from '../people/trade.js';
import { MOODS, AGAIN, LASTS } from '../people/bonds.js';
import { FUSE, MAX_CHARGES, MAX_ROCKETS, MAX_ROUNDS, MAX_SHELLS, SCOPE } from '../player/weapons.js';
import { SPEED as SHIP } from '../invasion/flight.js';
import { OFFENCES } from '../story/infiltration.js';
import { LOAD as SEATS, WAIT } from '../people/relief.js';
import { EVERY, CRUISE } from '../world/freeway.js';
import { RELICS } from '../buildings/museum.js';
import { FARE } from '../vehicles/transit.js';
import { LEASE, EMPTY } from '../world/change.js';
import { YEAR, LENGTH } from '../world/seasons.js';
import { EVENTS as FEST, STALLS, RUNNERS, medal } from '../story/events.js';
import { TEAMS as SIDES } from '../sports/football.js';
import { TRAITS, SET, DAILY, HOTEL, breath } from '../player/vigor.js';
import { LOW, HIP, LEDGE } from '../player/vault.js';
import { SORE } from '../player/nerves.js';
import { TITAN, ENOUGH } from '../player/titan.js';
import { TALL } from '../player/bulwark.js';
import { GOODS as HOME_GOODS, NEEDS, REDO } from '../player/flat.js';
import { PICTURES } from '../buildings/art.js';

// The shelves of the guide, in order.
export const SHELVES = [
  { id: 'start', name: 'First steps', pic: 'city', about: 'What this is, and how to live through your first day.' },
  { id: 'story', name: 'Story', pic: 'b-library', about: 'Every mission, with a hint for each.' },
  {
    id: 'people',
    name: 'Characters',
    pic: 'residents',
    about: 'Who they are, and what they do when nobody is looking.',
  },
  { id: 'cover', name: 'Staying undercover', pic: 'outfits', about: 'Suspicion, clothes, customs and hiding.' },
  { id: 'buildings', name: 'Buildings', pic: 'hall', about: 'What is behind every door, and when it is open.' },
  { id: 'places', name: 'Places', pic: 'embassy', about: 'The parts of the city that are the same in every world.' },
  {
    id: 'transport',
    name: 'Transportation',
    pic: 'v-taxi',
    about: 'Cars, trains, bicycles, and things you should not ride.',
  },
  { id: 'gear', name: 'Weapons and tools', pic: 'gear', about: 'What you can hold, throw, buy and blow up.' },
  { id: 'army', name: 'Your army', pic: 'squad', about: 'The basement, the four squads, and getting them back.' },
  { id: 'war', name: 'The invasion', pic: 'invasion', about: 'Their base, their shield, their city. Then yours.' },
  { id: 'city', name: 'City life', pic: 'pigeons', about: 'Weather, money, repairs and birds.' },
  { id: 'secrets', name: 'Secrets', pic: 'fold', about: 'Things you would rather find yourself.' },
];
const cm = (m) => Math.round(m * 100) + ' cm';
const kmh = (v) => Math.round(v * 3.6) + ' km/h',
  money = (n) => '$' + n.toLocaleString('en-US');
export const hours = ([a, b]) => {
  if (b - a >= 24) return 'Day and night';
  const f = (h) => {
    h %= 24;
    return h === 0 ? 'midnight' : h === 12 ? 'noon' : (h % 12) + (h < 12 ? ' am' : ' pm');
  };
  return f(a)[0].toUpperCase() + f(a).slice(1) + ' to ' + f(b);
};
const title = (s) =>
  s[0] +
  s
    .slice(1)
    .toLowerCase()
    .replace(/(^|[\s&.·-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const price = (id) => money(GOODS.find((g) => g.id === id).price);

const WEIGHT = Object.keys(KINDS).sort((a, b) => KINDS[a].m - KINDS[b].m);
const L = [],
  add = (shelf, id, name, lead, body, o = {}) =>
    L.push({ shelf, id, name, lead, body: body.trim(), facts: [], covers: [], see: [], ...o });

// ---------- First steps ----------
add(
  'start',
  'premise',
  'You are the only human',
  'The city looks like home. Everybody in it is an alien, living a human life as well as they can.',
  `
The cafés, the traffic, the school run: all of it is a copy. The residents learned it from what people left behind, and they are proud of how well they do it. They have never met a human. They are fairly sure that humans have two arms.

You wear a mask. As long as you behave the way they do, you are one of them. Run in the street, carry a gun or climb a building, and somebody will start counting your fingers.

## Two ways to play
- **Undercover** is the story: [[missions]], [[suspicion]], [[wardens]], and later a [[invasion|war]].
- **Free roam** has no suspicion and no missions. You can fly with \`G\`, and nobody minds. Money, weapons and the city are the same.

You can change between the two at any time in the pause menu, under Story and city.`,
  { see: ['first-day', 'suspicion', 'missions'] },
);
add(
  'start',
  'first-day',
  'Your first day',
  'Ten minutes that will teach you most of what you need.',
  `
1. Walk down the hill from [[embassy|your embassy]] and out of the gate. The city begins on the other side of the road.
2. Talk to people with \`E\`. They think you are a neighbour.
3. Stop a few steps from somebody and watch them. Your notebook (\`J\`) writes down what they do.
4. Learn two [[customs]]. They will test you on them.
5. Hold \`Q\` next to somebody busy to copy them. That calms everybody down.
6. If it goes wrong, turn a corner, go through a door, or climb into a [[hiding|dumpster]].

The first five missions are gentler: residents take longer to grow suspicious, fewer wardens come, and they are not armed yet. Start shooting and that is over.

The marker on your screen shows where the mission is. The small map shows banks as $, weapons stores as W and the prison as P.`,
  { see: ['controls', 'missions', 'suspicion'] },
);
add(
  'start',
  'look',
  'Your own look',
  'You are the only one here with a face of your own.',
  `
In the bedroom of [[embassy|the embassy]] stands your wardrobe. \`E\` opens it: build, skin, eyes, hair colour and everything you own to wear. Turn yourself round with the slider. You arrive with a beard, a white T-shirt, cargo trousers, boots and a watch, and may change all of it.

## Where to get more
- **Clothing stores** have fitting rooms: press \`E\` at a clothes rail or a mannequin. ${Object.values(TOPS)
    .map((t) => t[0] + ' ' + money(t[1]))
    .join(', ')}. Then ${Object.values(LEGS)
    .map((t) => t[0].toLowerCase() + ' ' + money(t[1]))
    .join(', ')}, and shoes, hats, glasses, a watch.
- **Barbers** have chairs: press \`E\` beside one. A bob costs ${money(HAIR.bob[1])}, a full beard ${money(BEARDS.beard[1])}. It takes them a second. Do not ask how a beard gets longer.

What you buy stays yours, in every world. Colours cost nothing.

## Seeing yourself
\`Y\` moves the view behind your shoulder, and back into your eyes. Whatever the ring points at is what you hit, in both. Your own eyes see your arms as you dressed them: bare below a T-shirt, or in the sleeves, colour and pattern of whatever you wear, a disguise included. Close to a wall the view slips back into your head by itself.

## Good to know
- Your own clothes are not a [[outfits|disguise]] and excuse nothing. A disguise goes over them, and you can see it on you.
- On a bicycle, on a motorbike and in films that residents post, you look the same as here.`,
  { pic: 'look', covers: ['look'], see: ['outfits', 'embassy', 'b-clothes'] },
);
add(
  'start',
  'app',
  'The game as an app',
  'It can have its own window and icon, and it starts from your computer.',
  `
The first time you play, the browser fetches the files of the game. Fifteen seconds after the start it quietly fetches the rest, and from then on they stay on your computer. Whenever the game has been changed, only the files that are different are fetched again.

## Installing it
- **Chrome and Edge**: press **Install as an app** at the top of the title page. If it is not there, look for the install sign in the address bar, or the game is installed already.
- **Safari on a Mac**: choose **Add to Dock** in the File menu.

## Good to know
- Once everything has been fetched, the game also starts while its server is switched off. Start the server now and then: that is how changes arrive.
- The app and the page in the same browser share one save. Safari gives the app a save of its own.
- Clearing the data of this site in the browser also clears the kept files, and your save with them.`,
  { see: ['controls', 'first-day'] },
);
add(
  'start',
  'controls',
  'Controls',
  'The keys that matter most. The full list is in the pause menu.',
  `
- \`W A S D\` walk or drive, \`Shift\` run, \`U\` stroll, \`Space\` jump, get [[vaulting|over a wall]], or handbrake
- \`E\` does whatever the hint in the middle of the screen says: talk, open, climb, ride, buy, pick up
- \`1\` to \`6\` choose a [[weapons|weapon or tool]], or hold \`Tab\` for the wheel; click or \`F\` uses it
- \`Q\` mimics a resident, \`T\` changes [[outfits|clothes]], \`J\` opens the notebook
- \`Z\`, \`X\`, \`V\` tell your [[squads|soldiers]] to follow, hold or attack; \`B\` chooses a squad, \`M\` opens the [[command-view]]
- \`I\` calls [[titan|your suit of armour]], \`K\` [[ship|your ship]], \`P\` takes out the camera, \`Esc\` pauses

On a phone or tablet, the left circle walks, dragging looks around, and buttons appear for everything else.`,
  { see: ['screen', 'first-day', 'throwing'] },
);
add(
  'start',
  'screen',
  'What the screen tells you',
  'It speaks up when something changes, and is quiet otherwise.',
  `
Hold \`Tab\` to see everything at once. On foot, time crawls meanwhile and the **wheel** opens: point at a [[weapons|weapon or tool]] and let go. The mouse wheel takes the next one without it.

## The radar
It turns with you, and shows more of the city the faster you go. \`N\` on its rim is north.
- The arc on the left is your [[death|health]]. The one on the right is your [[body|breath]], while you are short of it
- Green dots are residents, white ones cars, blue ones police, and red ones [[wardens]] who are after you
- **$** is a [[b-bank|bank]], **W** a weapons store, **F** petrol, and the star is home
- Marks on the rim lie farther away in that direction. A diamond is your mission

## Eyes and arcs
- The five eyes at the top right open as [[suspicion]] rises
- Thin arcs around the middle of the view point at whoever is watching you. Thick red ones point at a warden who aims, or at where a blow came from
- A cross in the middle means that your shot has hit somebody; a red one, that they are down

## As you like it
Settings in the pause menu make everything larger or smaller, keep it on the screen for good, or leave only what matters. The radar can keep north at the top instead of turning.`,
  { pic: 'screen', see: ['controls', 'suspicion', 'weapons'] },
);
add(
  'start',
  'death',
  'Health, and waking up at home',
  'You can be hurt. You cannot be gone.',
  `
Gunfire, traffic and falls cost health. Five seconds without harm and it begins to come back. A first aid cabinet in a [[b-hospital|hospital]] fills it at once.

If your health runs out, or a warden gets hold of you, you wake up at [[embassy|the embassy]]. In the story you lose the cash you were carrying and the uniform you were wearing. What is in your safe stays there, and so do your weapons.

A fall of one storey is free. Eight are not.`,
  { see: ['money', 'wardens', 'embassy'] },
);

// ---------- Story ----------
add(
  'story',
  'missions',
  'The missions',
  'Fourteen missions with one question behind them: why would anybody build a city like this?'.replace(
    'Fourteen',
    MISSIONS.length === 14 ? 'Fourteen' : String(MISSIONS.length),
  ),
  `
They come one after another. The panel on the left says what to do now, and the marker shows where.

${MISSIONS.map((m) => '- [[m-' + m.id + '|' + m.title + ']]').join('\n')}

After the last one, assignments go on for ever: search a building, record new behaviours, pass more tests.

Searching means standing still while nobody looks. If somebody turns round, wait, or hold \`Q\`.`,
  { see: ['first-day', 'customs', 'endings'] },
);
const HINTS = {
  words: 'Anybody will do. Residents who sit or wait have the most time.',
  watching:
    'Keep somebody in the middle of the view from four or five steps away. Three different activities are needed, so look into a shop window too.',
  manners: 'Customs are mentioned in passing. Keep talking to different people until two of them have.',
  mimic: 'Stand next to somebody who is busy, let go of the walking keys, and hold `Q` until the bar is full.',
  shelf: 'The library is open from eight. Go when it is quiet, and choose a moment when nobody faces you.',
  payroll:
    'Offices are the one place where Bobs work. They have six legs, but only two eyes. An evening visit is easier: after eight the office is closed, and being there at all is suspicious.',
  permit:
    'Take a number, then ask at the first and the third counter, then go upstairs to [[mayor|the mayor]]. City Hall is open from eight to six.',
  speech:
    'Around noon is the great speech, but [[mayor|the mayor]] will speak whenever you turn up during the day. Hold `Q` when the others clap.',
  smalltalk: 'People you talk to sometimes ask a question back. The answers are in your notebook, under [[customs]].',
  bedside: "The files are behind the ward. A [[outfits|medic's coat]] makes searching a hospital perfectly normal.",
  poster: 'The police station never closes. Wardens inside only see what is in front of them.',
  truck:
    'Break something with a [[charges|charge]], leave, and wait nearby. When the crew is busy, open the back of their truck and climb in.',
  room: 'The museum is open from nine to seven. The room is at the back.',
  form: "The archivists leave at six. The guard walks a round: wait until they turn away. A [[outfits|civil servant's suit]] excuses you from all of it.",
  signal: 'There is no wrong answer. There are two [[endings]].',
};
for (const m of MISSIONS)
  add(
    'story',
    'm-' + m.id,
    m.title,
    m.brief,
    `
## How to do it
${HINTS[m.id] || 'Follow the marker.'}${m.steps ? '\n\n' + m.steps.map((s, i) => i + 1 + '. ' + s.goal).join('\n') : ''}`,
    {
      covers: ['mission:' + m.id],
      hidden: 'missions',
      facts: [
        ['Mission', MISSIONS.indexOf(m) + 1 + ' of ' + MISSIONS.length],
        [
          'Kind',
          {
            talk: 'Talk',
            observe: 'Watch',
            learn: 'Learn customs',
            mimic: 'Mimic',
            check: 'Pass tests',
            intel: 'Search',
            choice: 'Decide',
            applaud: 'Applaud',
            errand: 'City Hall',
            ride: 'Stow away',
          }[m.kind] || m.kind,
        ],
        ...(m.use ? [['Where', USES[m.use].label]] : []),
        ...(m.n && m.kind !== 'ride' ? [['How many', m.n + (m.kind === 'mimic' ? ' seconds' : '')]] : []),
      ],
      see: ['missions', ...(m.use && USES[m.use].open ? ['b-' + m.use] : [])],
    },
  );

// ---------- Characters ----------
add(
  'people',
  'language',
  'Their language',
  'You read what it means. This is what it sounds like.',
  `
Everybody in the city speaks the same language, and it is not ours. What they say appears below in both: their words in slanted letters, and what they mean.

It is a real language, in the sense that a word is always the same word:

- hello is **${translate('hello')}**
- please is **${translate('please')}**
- queue is **${translate('queue')}**
- tea is **${translate('tea')}**
- human is **${translate('human')}**

Several of something end in **-i**. What somebody is doing ends in **-ren**, and what they have done in **-av**. Names are left as they are, because they are proud of them.

Everybody has a voice of their own, and keeps it. Some have two throats and are always a little in harmony. Bobs rumble, [[wardens]] growl, children squeak, and the mayor takes their time.

Soldiers and other humans you may meet speak as you do. If you hear somebody whom you understand without reading, look again.`,
  { pic: 'residents', see: ['residents', 'b-cafe', 'suspicion'] },
);
add(
  'people',
  'movement',
  'How they move',
  'They have practised standing about.',
  `
No two residents walk alike. One swings both arms, one hardly any, one stoops. Whoever you have followed for a street you will know again from behind.

- **Standing**, they put their weight on one leg, and after a while on the other.
- **Turning round**, the head goes first, then the shoulders, then the feet, step by step.
- **Round a corner** they lean inwards, more so when they run.
- **Walking**, the heel lands first and the toes push off last, the hips swing under the chest, and a foot that stands stays where it is. The faster they go, the more of a run it becomes.
- **On stairs and slopes** every foot finds its own step.
- After a run they are **out of breath** for a while, and so are you.

## Told by the walk
You can often tell who is coming before you see a face.

- [[wardens]] keep their back straight and hardly swing their arms. If one does, you are being chased.
- **Children** bounce, and **the old** take short, flat steps.
- **Bobs** move one foot after the other, from back to front, and their body rides between their legs.
- [[mayor|The mayor]] sways from one leg to the other and has never hurried.
- **Soldiers** keep the rifle still over quick legs. Those in heavy armour roll from side to side, and every step comes down hard.
- The [[wraith]] throws its weight from leg to leg, and its thick arm always comes a little late.

## You
See yourself from behind (\`Y\`) and you will find that you were taught well.

- Your usual pace is an easy **jog**, \`Shift\` makes it a **sprint**. Press \`U\` to **stroll** like somebody who has time, and again to stop strolling.
- Your heel lands first and your toes leave last, and a foot that stands stays where it is. What you hear is each foot landing.
- Your hips and shoulders turn against each other, and your arms swing against your legs.
- **Jumping** with a run-up is a leap: the leg in front lands first. On the spot you jump off both feet. Either way your knees take the landing.
- When you turn on the spot, your feet come along step by step.

## What your body gives away
You need not look at the display to know how you are doing. Your body knows first.

- **Afraid**: the more they suspect you, and the closer a warden is, the higher your shoulders and the quicker your breath, and you look over one shoulder and then the other. You hear and feel the breath through your own eyes too.
- **In a crowd** you turn a shoulder to slip between people. Run straight into somebody, and you stumble.
- **Walls**: walk slowly beside one and your hand goes along it. Run into one and both hands go up.
- **Tired**: after a long sprint you stand with your hands on your knees until you have your breath back.
- **Hurt**: below ${SORE} of 100 health you begin to limp, a little at first. It is only for show: you run as fast as before. Being hit makes you stumble.
- **In the rain** you hunch your shoulders like everybody without an umbrella.
- **With nothing to do** you look at your watch, whether you wear one or not. The residents have been studying that for years.

How to get over walls is told in [[vaulting]].`,
  { pic: 'movement', see: ['residents', 'controls', 'vaulting', 'wardens'] },
);
add(
  'people',
  'residents',
  'Residents',
  'They work, shop, queue, walk the dog and go to bed. All of it is practice.',
  `
Every resident has a name, a home, a family and a favourite thing to do, and most have a job: see [[neighbours]]. They go to work in the morning, sit in cafés they do not drink in, and wait for buses with great dedication. When it rains they hurry inside, and are sorry for your loss.

They come with three shapes of head, all sorts of growths, and sometimes a tail. On a day off they choose their own clothes, which is why nobody matches.

## What they notice
They only see what is in front of them and not behind a wall. In rain and fog they see less far. Whatever they saw, they pass on: see [[gossip]].

## What scares them
Shots, explosions, a fight, or a car on the pavement. They run, and they remember what you wore. Whoever you hurt remembers you: see [[friends]].

A few of them still wear the face they were first given. You will find those around [[plaza|Sunbreak Plaza]].`,
  { pic: 'residents', see: ['neighbours', 'friends', 'bob', 'wardens', 'gossip', 'customs'] },
);
add(
  'people',
  'neighbours',
  'A day in the life',
  'Nobody here appears from nowhere. Follow somebody home and see.',
  `
The same people live in your city for as long as it stands. Each has a home, and works, goes to school or is retired. In the morning they come down in the lift, wait at the lights, and walk to work. They put on their uniform before they leave and take it off when they are back.

After work they do what they enjoy, visit a friend, or go home. At night they sleep in their own bed, and at the counter stands whoever has the next shift.

## If somebody is missing
Whoever you knock out spends about nine hours in hospital, and you can visit them there. Nobody does their job meanwhile, unless a colleague has the shift. See [[supply]].

Whoever is run over does not come back. A day or so later somebody new has their job, and feels strange about the cup on the shelf.

## Finding somebody again
Your notebook (\`J\`) lists the people you know: where they live and work, and what they are doing now.`,
  { pic: 'neighbours', see: ['friends', 'supply', 'opening'] },
);
add(
  'people',
  'friends',
  'Friends and enemies',
  'They remember you by name, or at least by hands.',
  `
Everybody you deal with forms an opinion. From best to worst: ${['friend', 'warm', 'none', 'cold', 'enemy'].map((k) => '**' + MOODS[k].toLowerCase() + '**').join(', ')}.

## Being liked
- Talk to them. It counts again after ${AGAIN} hours.
- Give the right answer when they test you. See [[customs]].
- Say yes when they ask for a [[favours|favour]]. Nothing works better, except leading them out of a [[fires|fire]].
- Serve them at the café, or bring their shop what it needs. See [[jobs]].

A friend looks the other way: they do not count as a witness, and what they see stays between you.

## Being disliked
Hitting somebody, throwing things at them, taking their uniform. Whoever cannot stand you knows you in any clothes, so stay out of their sight.

If anybody saw it, their family hears of it, then their friends and the people they work with, and all of them hold it against you. Whoever has a grudge against the person you hit is rather pleased. Ask around who does not speak to whom.

Feelings fade a little every day, in both directions.`,
  { pic: 'friends', covers: Object.keys(MOODS).map((k) => 'mood:' + k), see: ['neighbours', 'gossip', 'mimic'] },
);
add(
  'people',
  'favours',
  'Favours',
  'They have asked everybody else. Everybody else said “lovely weather”.',
  `
Residents who like you may ask you for something when you talk to them. \`1\` is yes, \`2\` is no. A marker shows where to go, and your notebook (\`J\`) has the details. You have **${TIME} hours**, and you can do one favour at a time.

${Object.values(FAVOURS)
  .map((f) => '- **' + f.name + '**')
  .join('\n')}

## How each of them goes
A **parcel** goes to a friend or relative of theirs. The marker follows that person through their day. If they are at home or at work upstairs, ring at the door.

**Something from a shop** has to be bought first, from the staff behind the counter. You get the money back, and more. If the shelf is empty, [[supply|deliver]] some yourself or wait for the van.

**Making peace** means bringing a message to somebody they do not speak to. Remember the words: at the door you choose between three sentences, and only one is theirs. Then the grudge is over, for good.

For a **picture**, find the person and photograph them with \`P\`. They must be easy to make out.

## Small advertisements
One advertisement in [[paper|the paper]] is always from somebody who means it. “Answer this one” takes the favour without a conversation.

They like you a good deal better afterwards. If you let them wait too long, a little less.`,
  {
    pic: 'favours',
    facts: Object.values(FAVOURS).map((f) => [f.name, money(f.pay[0]) + ' to ' + money(f.pay[1])]),
    covers: Object.keys(FAVOURS).map((k) => 'favour:' + k),
    see: ['friends', 'neighbours', 'paper', 'camera'],
  },
);
add(
  'people',
  'wardens',
  'Wardens',
  'The police, more or less. They are looking for something human, and they are terribly polite about it.',
  `
You find wardens on patrol, in police cars, at banks, at the prison and wherever something important is. They stand taller than residents, with a peaked cap, a baton and a radio.

## When you are exposed
The nearest wardens come running and a car follows. Every few seconds more arrive, up to fourteen. They shoot, they ram your car, and they look into hiding places near the spot where they last saw you. Stay out of everybody's sight for eight seconds and they lose you.

## When something happens
They hear shots, explosions, fights and breaking glass, and go to look. A warden who finds a colleague on the ground calls for help. If there is a battle in the street, everybody in earshot joins in.

## When they fall
A warden needs two shots to the body, or one to the head. Nobody appears out of thin air to replace them: after a while a [[carrier|troop carrier]] drives up and drops off new ones. Until then the post is empty. That is worth knowing.

Wardens do not enter the embassy's grounds, and they do not follow you into the [[subway]].`,
  {
    pic: 'warden',
    facts: [
      ['Needs', 'Two shots, or one to the head'],
      ['Most in a chase', '14'],
      ['Lose them in', '8 seconds unseen'],
    ],
    see: ['suspicion', 'carrier', 'hiding', 'police-car'],
  },
);
add(
  'people',
  'bob',
  'Bob',
  'A businessman with six legs, two long arms and two short ones. There is one in nearly every office.',
  `
Bobs do the paperwork of the city. They read, sign, stamp and walk up walls of filing cabinets, and nobody has ever asked them what the company makes.

They are residents like any other, so they can see you. They also walk around whatever stands in their way instead of stopping, which is unsettling the first time.

There is a very, very large one. See [[management]].`,
  { pic: 'bob', see: ['b-office', 'management', 'residents'] },
);
add(
  'people',
  'mayor',
  'The mayor',
  'Elected by everybody, unopposed, every year. Signs everything. Even the napkins.',
  `
The mayor works in [[hall|City Hall]] during office hours: at the desk, at the window, in front of the mirror. You can walk up and talk.

## The noon speech
Every day around noon a crowd gathers in front of City Hall. The mayor speaks, and everybody claps at the right moments. So should you: hold \`Q\`. Standing in the crowd with your hands down is an offence.

A shot or an explosion ends the speech at once.

After a war the speech is different. It depends on who won.`,
  {
    pic: 'mayor',
    facts: [
      ['Found at', 'City Hall, 8 to 6'],
      ['Speech', 'Around noon, every day'],
    ],
    covers: ['offence:silent'],
    see: ['hall', 'm-speech', 'governing'],
  },
);
add(
  'people',
  'housekeepers',
  'The Housekeepers',
  'Whatever you break is whole again an hour later. These are the people who do that.',
  `
Leave a damaged block alone for about twenty seconds and a truck sets out. The crew climbs down, one of them points, two of them carry, and the third hammers, because humans did. Pieces fly back into place until the building is as it was.

- They never repair around you. Stay in a building and it stays broken.
- Fewer workers mean slower work.
- Big repairs get wardens as guards.
- They do not come to [[embassy|your hill]]. What you break there, you repair yourself.

Their truck is a good place to [[truck|hide]].`,
  { pic: 'crew', see: ['truck', 'destruction', 'm-truck'] },
);
add(
  'people',
  'vorn',
  'General Vorn',
  'Commander of the alien army. Has never lost a battle, or been in one.',
  `
General Vorn is in the command building of [[base|Camp Cordial]], beside a desk covered in medals. In an officer's uniform you can salute and be told how the war is going. It is going splendidly.

In the [[invasion]] the general defends the last place in person, and takes a good deal of convincing. Then they surrender, and ask for a receipt.`,
  { pic: 'vorn', see: ['base', 'invasion', 'prison', 'wraith'] },
);
add(
  'people',
  'wraith',
  'Iron Wraith',
  'The elite of the alien army. Three metres of it.',
  `
Nobody mentions the Iron Wraith while things are quiet. It turns out once the alarm has gone off, and never for anything small.

- One joins the chase when you are exposed inside [[base|Camp Cordial]].
- In the [[invasion]] one comes with the reinforcements of ${HOMES.map((id) => FRONTS.find((p) => p.id === id).name).join(', ')}.
- ${WRAITH.guards} of them stand beside [[vorn|General Vorn]] at the last place.

It carries no weapon. It draws back its thick arm for ${WRAITH.wind} seconds, and then it strikes whatever is in front of it. Step back or to the side in time, and it hits nothing. It is slower than a warden, so you can also run.

Fists do nothing to it. A shot to the head counts double, a bullet of the sniper rifle counts for one more, and a rocket counts for five.`,
  {
    pic: 'wraith',
    covers: ['foe:wraith'],
    facts: [
      ['Shots it takes', WRAITH.hits],
      ['Reach', WRAITH.reach + ' m'],
      ['A blow takes', WRAITH.claw + ' of 100'],
    ],
    see: ['vorn', 'wardens', 'invasion', 'base'],
  },
);
add(
  'people',
  'team',
  'Your team',
  'Four leaders, and the faceless troopers who follow them.',
  `
${TEAMS.map((t) => '- [[' + t.id + '|' + t.leader + ']], ' + t.what.toLowerCase() + ': ' + t.about).join('\n')}

Troopers wear sealed helmets with a band in the colour of their squad. ${TEAMS.find((t) => t.heavy).short}'s heavies are easy to find: they wear big, rusty machines with bright eyes, and shoulders in the colour of the squad. A lost trooper is replaced. A leader is never killed, only taken to [[prison|prison]], from where you can fetch them.`,
  { see: ['squads', 'basement'] },
);
const WHO = {
  okafor: [
    'Calm, dry, and the first to come through the beam. Okafor has done worse things than this before breakfast.',
    'Pull the odd book in the office of the embassy. Okafor arrives with the first beam.',
  ],
  kowalski: [
    'Enormous, gentle, and fond of the six-legged dogs. Hums inside a rusty suit of armour.',
    "Tiny's beam went wrong and ended in a cell of [[prison|the Guest House]]. Open it.",
  ],
  vex: [
    'Far too happy about explosions. Everybody in the station took Vex for a statue.',
    'Go down to the platform of Subway Square, just south of City Hall, and talk to the statue that breathes.',
  ],
  marlowe: [
    'Takes notes about the aliens in the middle of a battle.',
    'Marlowe queues at the permit office in [[hall|City Hall]], and has since Tuesday, which does not exist.',
  ],
};
for (const t of TEAMS)
  add(
    'people',
    t.id,
    t.leader,
    WHO[t.id][0],
    `
${t.about}

## Where to find ${t.short}
${WHO[t.id][1]}`,
    {
      pic: t.id === 'okafor' ? 'okafor' : t.heavy ? 'heavies' : 'trooper',
      covers: ['team:' + t.id],
      hidden: 'team',
      facts: [
        ['Rank', t.rank],
        ['Squad', t.what],
        ['Soldiers', String(t.size)],
        ['Health', t.hp[0] + ', troopers ' + t.hp[1]],
        ...(t.rocket ? [['Carries', 'Rockets']] : []),
        ...(t.doctor ? [['Helps up', 'Twice as fast']] : []),
      ],
      see: ['squads', 'wounded', 'team'],
    },
  );

// ---------- Undercover ----------
add(
  'cover',
  'suspicion',
  'Suspicion',
  'The eyes at the top right: how close they are to counting your fingers.',
  `
It rises while somebody watches you do something odd, and sinks by itself when nobody does. At the top you are **exposed**, and [[wardens]] come.

## What makes it rise
Some things count for as long as somebody watches:
${Object.values(OFFENCES)
  .filter((o) => o.rate >= 3)
  .sort((a, b) => b.rate - a.rate)
  .slice(0, 9)
  .map((o) => '- ' + o.label)
  .join('\n')}

Others count once, when they happen:
${Object.values(OFFENCES)
  .filter((o) => o.hit)
  .sort((a, b) => b.hit - a.hit)
  .map((o) => '- ' + o.label)
  .join('\n')}

## What makes it sink
- Being out of sight
- Holding \`Q\` near somebody busy
- An answer that fits their [[customs]]
- A shift at one of the [[jobs]], done as badly as everybody else does it

More witnesses make everything count more. Bad weather makes them see less far.`,
  { covers: Object.keys(OFFENCES).map((k) => 'offence:' + k), see: ['wardens', 'outfits', 'customs', 'hiding'] },
);
add(
  'cover',
  'customs',
  'Customs',
  'Eight things every resident knows, and no human does.',
  `
Residents let them slip in conversation, and your notebook keeps them. Later they ask, to see whether you are who you say. Answers are chosen with \`1\` to \`3\`.

The eight of them:
${CUSTOMS.map((c) => '- ' + c.note).join('\n')}

A right answer calms everybody nearby. A wrong one is remembered.`,
  { covers: CUSTOMS.map((c) => 'custom:' + c.id), spoiler: true, see: ['suspicion', 'm-manners', 'm-smalltalk'] },
);
add(
  'cover',
  'mimic',
  'Mimicking',
  'When in doubt, do what they do.',
  `
Stand near somebody who is busy, let go of the walking keys and hold \`Q\`. You copy whatever they are doing, and suspicion sinks quickly.

It works during applause, in queues and in parks. It does not work with a gun in your hand.`,
  { see: ['suspicion', 'mayor'] },
);
add(
  'cover',
  'outfits',
  'Clothes and uniforms',
  'The right coat opens more doors than a charge.',
  `
A uniform excuses things that would otherwise be suspicious. Take one off somebody who lies on the ground, or buy one in a [[b-clothes|clothing store]]. \`T\` changes clothes: do it where nobody looks.

${Object.values(OUTFITS)
  .map(
    (o) =>
      '- **' +
      o.name +
      '**: ' +
      ({
        'Hi-vis vest': 'tools in your hand, buildings after closing, climbing',
        "Medic's coat": 'searching a hospital or clinic, at any hour',
        "Civil servant's suit": 'the records of City Hall, files in offices and banks',
        "Warden's uniform": 'the prison and the army base, but not its command building',
        "Officer's uniform": 'all of the army base',
        'Tourist shirt and sandals': 'people stare a third less',
      }[o.name] || ''),
  )
  .join('\n')}

## Colleagues
Whoever really has that job may come up and ask you something only a colleague would know. A wrong answer, and nobody believes the uniform for a while.

## Papers and envelopes
Forged papers answer one question for you. A thick envelope is for the next warden who catches you, who then has seen nothing.

A gun in your hands is never excused. If you are caught, the wardens keep the uniform, unless the embassy has a tailor.`,
  {
    pic: 'outfits',
    covers: Object.keys(OUTFITS)
      .map((k) => 'outfit:' + k)
      .concat('good:tourist', 'good:suit', 'good:papers', 'good:envelope'),
    facts: [
      ['Suit', price('suit')],
      ['Tourist shirt', price('tourist')],
      ['Forged papers', price('papers')],
      ['Thick envelope', price('envelope')],
    ],
    see: ['gossip', 'b-clothes', 'base', 'prison'],
  },
);
add(
  'cover',
  'gossip',
  'Gossip',
  'What one of them saw, the next one knows.',
  `
A witness remembers what you did and what you wore, and tells whoever they meet. After a while people you have never seen recognise you. At home it takes three hours, among friends and at work until the next day.

They recognise the clothes, not the face. Change them where nobody looks and you are somebody else. Strangers forget it within minutes. Those who heard it from family or friends talk about it for ${LASTS} hours.

The exception is somebody who cannot stand you: see [[friends]].`,
  { see: ['friends', 'outfits', 'suspicion'] },
);
add(
  'cover',
  'listening',
  'Listening',
  'Close your eyes in the subway and you still know you are in the subway.',
  `
What you hear tells you where things are.

- **Left and right.** Steps, voices, shots and car doors come from where they happen.
- **Walls** take the high notes away. Voices in the next room are a mumble. Once you can make out every sound, there is only glass, an open door or nothing between you.
- **Places answer.** A tunnel and a subway station echo for seconds, a museum hall rings, a flat hardly does, and a park not at all.
- **Floors** tell on people. Gravel crunches, wood knocks, carpet swallows nearly everything, and wet pavement splashes. Somebody who runs is louder than somebody who strolls, so a [[wardens|warden]] in a hurry can be heard before they come round the corner.

Shots and explosions far away arrive a moment late, as they should.`,
  { pic: 'subway', covers: [], see: ['wardens', 'hiding'] },
);
add(
  'cover',
  'hiding',
  'Hiding places',
  'Dumpsters, wardrobes, lockers. They smell of nothing at all, because the residents wash their rubbish.',
  `
Press \`E\` at one of them to climb in, and again to get out. Nobody sees you there.

If they saw you climb in, it does not help. In a chase the wardens open the hiding places nearest to where they last saw you, one after another. Pick one round the corner, not the first one.

The back of a [[truck]] and the bed of a pickup work too: lie down with \`C\`.`,
  { see: ['wardens', 'truck', 'roofs'] },
);
add(
  'cover',
  'roofs',
  'Fire escapes and roofs',
  'The quickest way out of a street is up.',
  `
Many flat-roofed buildings have a ladder at the back. Press \`E\`, climb with \`W\`, and run across the roofs. Climbing is an offence if somebody sees it, except in a hi-vis vest.

Wardens never jump. To follow you to the next roof they have to take the lift down and up again.

Jumping down one storey is free. More than that hurts, and an explosion can take a piece out of the ladder.`,
  { covers: ['offence:climb'], see: ['hiding', 'death', 'vaulting'] },
);
add(
  'cover',
  'vaulting',
  'Over walls and up ledges',
  'Wardens go round. You need not.',
  `
Walk at something and press \`Space\`:

- **Up to ${cm(LOW)}** you simply step up.
- **Up to ${cm(HIP)}** you put a hand on it and swing your legs over.
- **Up to ${cm(LEDGE)}** you jump, get your hands on the edge, and pull yourself up or over.

While you **run**, you go over everything of the first two kinds without a key. **In the air** your hands take any ledge they reach, so a jump to the next roof that is a little too short may still end well.

It only works where there is room behind it. Out of breath you are slower, and [[body|strong arms]] are quicker.

To everybody watching it is a jump, and humans jumped. Do it when nobody looks, or when they are after you anyway: a warden has to find a way round.`,
  { pic: 'movement', see: ['roofs', 'wardens', 'movement'] },
);
add(
  'cover',
  'jobs',
  'Undercover jobs',
  'Honest work. The trick is to be as bad at it as everybody else.',
  `
## A shift in the café
Go behind the counter of a [[b-cafe|café]] and press \`E\`. Hold to pour, let go near the line. ${CUPS} cups make a shift. If the barista did not come to work, you get ${HELP === 2 ? 'double' : HELP + ' times the'} pay.

## The number 14 bus
Get on at a bus stop and drive the route: ${STOPS} stops, doors with \`F\`. Being a little late is the custom.

## Deliveries
A board that says DRIVERS WANTED stands beside every bakery, warehouse and factory. Press \`E\` there while they are open. A loaded van waits at the kerb: drive to the shops on the list, stop beside each and unload with \`F\`. What you bring is really on their shelves afterwards, and the people who work there [[friends|like you]] for it.

Work done well enough calms people. Work done **perfectly** pays more and makes them wonder what you are.`,
  {
    pic: 'bus',
    facts: [
      ['A good cup', money(WAGES.cafe.good[0])],
      ['A perfect cup', money(WAGES.cafe.perfect[0])],
      ['A good stop', money(WAGES.bus.good[0])],
      ['A perfect stop', money(WAGES.bus.perfect[0])],
      ['A good delivery', money(WAGES.van.good[0])],
    ],
    covers: ['job:cafe', 'job:bus', 'job:van'],
    see: ['supply', 'money', 'suspicion', 'v-bus'],
  },
);

// ---------- Buildings ----------
const HOUSE = {
  cafe: [
    'People meet here to hold hot bean water.',
    'Baristas draw leaves in the foam and have never seen one do that. Tables on the pavement, cups on every table, and a counter where you can [[jobs|work a shift]].',
  ],
  bakery: [
    'It smells almost right.',
    'Ovens, shelves of bread and a queue from six in the morning. Bread is mostly used for looking at, and for feeding pigeons. The cafés of the quarter get theirs from here: no baker, no bread. See [[supply]].',
  ],
  restaurant: [
    'They order, they wait, they thank the plate.',
    'A dining room in front and a kitchen behind. The chefs taste nothing and season everything.',
  ],
  aquarium: [
    'A tunnel under the sea, columns of jellyfish, and total silence.',
    'Residents love it here. There are no bars or night clubs in this city: they tried one, and found it loud. Walk through the ocean tunnel, or put a hand in the touch pool.',
  ],
  bookshop: [
    'Books, sorted by colour.',
    'Tall shelves, a reading corner and a very comfortable chair. History ends rather suddenly.',
  ],
  records: [
    'Music, for looking at.',
    'Crates of records and headphones. Nobody has told them that the sound comes out of the other side.',
  ],
  grocery: [
    'Everything a human kitchen needs, and nobody knows what for.',
    'Shelves of cans and boxes, fruit in heaps, cold drinks. Most of it can be [[throwing|picked up]].',
  ],
  clothes: [
    'The place for a new you.',
    'Buy a suit, a tourist shirt, [[outfits|forged papers]] or a thick envelope at the counter. The last two are not on display.',
  ],
  weapons: [
    'Humans kept these beside the bed, so somebody has to sell them.',
    'Rifle, sniper rifle, bazooka, ammunition for all of them, and charges. Cash only, open all night, and marked W on the map. See [[weapons]].',
  ],
  flowers: [
    'The most honest shop in the city: they really like flowers.',
    'Buckets of flowers inside and out. The birds approve.',
  ],
  barber: ['Hair is optional. The chair is not.', 'Residents without hair come for the conversation.'],
  laundromat: [
    'They wash clean clothes, and watch.',
    'Rows of machines, open until midnight, and one of the quieter places to wait out a chase.',
  ],
  arcade: ['Flashing cabinets and serious faces.', 'They play to lose, because they read that humans mostly did.'],
  clinic: [
    'For small things: plasters, advice, a warm hand.',
    "A counter, a waiting room and a treatment room. A [[outfits|medic's coat]] works here.",
  ],
  hospital: [
    'There is nobody ill in it. They are practising.',
    'An operating theatre, a body scanner, wards on every floor and X-rays of people with feelers. **First aid cabinets** on the walls heal you completely: press `E`.',
  ],
  gym: [
    'Weights are lifted here, and put back.',
    'Treadmills, benches and mats, from five in the morning. Nobody has become stronger.',
  ],
  office: [
    'Every salary slip says: PRACTICE.',
    'Lobbies with living walls, meeting rooms, phone booths and a desk for everybody. There is something on every screen, and usually [[bob|a Bob]] behind one.',
  ],
  bank: [
    'A vault, two guards, a few cameras, and more money than anybody here has a use for.',
    '## Robbing it\nThe vault is in the back room. Crack the lock with `E` (nine seconds, and stay close), or set a [[charges|charge]]. Damage to the vault rings the alarm, and then everybody comes.\n\nCameras count as witnesses: shoot them out. The guards only see what is in front of them. Each rack holds between $2,000 and $6,000. Bring it home: see [[money]].',
  ],
  hotel: [
    'They come here to sleep in a bed that is not theirs.',
    "A lobby with a fountain and a chandelier, clocks for several cities, and rooms with a bathtub and somebody's suitcase.",
  ],
  apartments: [
    'Lifts, doormats, and somebody humming.',
    'Kitchens, sofas, coats by the door. People really live here: come back in the evening. In a lift, one hums.',
  ],
  house: [
    'A garden, a fireplace, a laid table.',
    'They got nearly everything right. The family pictures show the family looking at the family pictures.',
  ],
  school: [
    'Lesson one: how to hold a pencil. Lesson two: why.',
    'Classrooms with planets, a volcano, and a model of a human with its organs in alphabetical order.',
  ],
  library: [
    'Where they learned it all.',
    'Shelves over several floors, reading desks, a very quiet librarian. One shelf ends in the middle of a sentence.',
  ],
  museum: [
    'Human civilisation, explained with great confidence.',
    `${PICTURES.length} oil paintings, a dinosaur, a whole human living room, and ${RELICS.length} everyday objects with labels that are wrong about all of them. Press \`E\` to read one. One room is closed to the public.`,
  ],
  theatre: ['The curtain goes up at two.', 'Rows of seats and a stage. They applaud the curtain.'],
  police: [
    'The people looking for you.',
    'Cells, a dispatch desk, a case board with a drawing of a human. It has three arms and a tail.',
  ],
  fire: [
    'They waited years for the first fire. Now they are ready, and busy.',
    'A red engine behind the shutters, a pole, and rows of boots. The shutters can be raised with `E`. When something burns, this is where the engine comes from: see [[fires]].',
  ],
  factory: [
    'It makes things that go to the warehouse.',
    'Machines and conveyor belts, loud from six to ten. Clothes, spare parts and ammunition come from here: see [[supply]].',
  ],
  warehouse: [
    'It stores things for the factory.',
    'Racks, crates and a forklift. Dark corners and lockers: a good place to disappear. Its vans fill the shelves of the shops: see [[supply]].',
  ],
  garage: ['They repair cars that work.', 'A car on a lift, a tool wall and another set of shutters.'],
};
for (const k in HOUSE)
  add('buildings', 'b-' + k, USES[k].label, HOUSE[k][0], HOUSE[k][1], {
    pic: 'b-' + k,
    covers: ['use:' + k],
    facts: [
      ['Open', hours(USES[k].open)],
      ...(['house'].includes(k) ? [] : [['Names', USES[k].names.slice(0, 3).map(title).join(', ')]]),
    ],
    see: [
      ...({
        cafe: ['jobs'],
        clothes: ['outfits'],
        weapons: ['weapons'],
        hospital: ['death'],
        bank: ['money', 'charges'],
        office: ['bob', 'm-payroll'],
        library: ['m-shelf'],
        museum: ['m-room'],
        police: ['wardens', 'm-poster'],
      }[k] || []),
      'opening',
    ],
  });
add(
  'buildings',
  'supply',
  'What the shops have',
  'Bread does not grow on shelves. It took them a year to find that out.',
  `
Shops sell real goods, and they run out. You can see it: the shelves empty as the day goes on, and a van fills them again.

${Object.entries(TRADE)
  .filter(([, g]) => g.from)
  .map(([k, g]) => '- **' + USES[k].label + '**: ' + g.what + ' from the ' + g.from)
  .join('\n')}

A quarter without a bakery, warehouse or factory of its own is supplied from outside the city.

## When something is missing
Every shop depends on one person: ${['cafe', 'bakery', 'bookshop', 'weapons', 'warehouse'].map((k) => 'the ' + KEY[k].toLowerCase() + ' (' + USES[k].label.toLowerCase() + ')').join(', ')}. If you knock out the baker, there is no bread, and some hours later the cafés have nothing either. Customers stand at the counter and complain to nobody.

It is the same for you. A shop without anybody at the counter, or with nothing left, sells you nothing.

## The vans
Between ${hours(CALLS).replace(' to ', ' and ')} they drive to whoever runs low. The driver carries the boxes in, twice. Knock them out, or take the van, and the delivery is lost. You can also [[jobs|drive one yourself]].`,
  { pic: 'supply', see: ['jobs', 'neighbours', 'b-bakery', 'b-warehouse', 'b-factory'] },
);
add(
  'buildings',
  'opening',
  'Doors, lifts and opening hours',
  'Every building can be entered. Not every hour is a good one.',
  `
Doors open with \`E\`; the doors of shops slide open by themselves. Glass can be broken, and a big enough hole in a window can be jumped through.

After closing the lights go down and the staff goes home. Being inside then is suspicious, unless your [[outfits|clothes]] explain it.

A lift goes one floor up each time you press \`E\`, and from the roof back to the street.`,
  { covers: ['offence:closed'], see: ['roofs', 'b-apartments'] },
);

// ---------- Places ----------
add(
  'places',
  'districts',
  'The city and its districts',
  'It has no edge. Walk on, and there is more of it.',
  `
The city is built from a number, the city number in the pause menu. The same number always gives the same city. Six kinds of district take turns: brick lofts, glass towers, garden suburbs, industry, market streets and old stone.

Hardly any two blocks are alike. Many streets were never built, and [[strips|something else]] lies there instead, so the straight way is often not the way. Some parks are [[hills]]. River valleys cross the city from west to east.

Some places are the same in every city: [[embassy]], [[plaza]], [[hall]], [[prison]] and [[base]].`,
  { pic: 'city', see: ['strips', 'hills', 'valley', 'subway', 'skyline'] },
);
add(
  'places',
  'strips',
  'Where streets are missing',
  'The plan had a street here. Somebody liked it better this way.',
  `
Where a street was never built, two blocks grow together. No car can pass there, and nobody waits for a green light. In between you may find:

- a **green strip** with a winding path and benches
- a **promenade** with trees, flowers and sometimes a kiosk
- a **market** with stalls under striped cloth. The traders are proud of the fruit and not sure what it does
- a narrow **alley** between tall houses, with lamps on wires
- a **court** for basketball
- a **car park** with bays, where you can find a car that nobody will miss at once
- a **basin** with low fountains, for looking at

They are good places to lose a police car: it has to go round, and you do not. The map shows them in their own colours.`,
  {
    pic: 'strips',
    covers: [
      'strip:green',
      'strip:promenade',
      'strip:market',
      'strip:alley',
      'strip:court',
      'strip:parking',
      'strip:fuel',
      'strip:basin',
    ],
    see: ['districts', 'hills', 'police-car'],
  },
);
add(
  'places',
  'hills',
  'Hills in parks',
  'Humans walk up hills in order to walk down again. This has been copied faithfully.',
  `
About half of the parks are hills, up to five metres high. A gravel path winds round to the top, where there is a pavilion, a flag, a telescope or a ring of stones that nobody remembers putting there.

From the top you see over the roofs of parked trucks, and wardens on the other side do not see you at all: earth hides you, and it stops bullets.`,
  { pic: 'hills', see: ['districts', 'strips', 'hiding'] },
);
add(
  'places',
  'embassy',
  'The embassy',
  'Your headquarters, on a hill south of the city. Officially it represents a country nobody has looked up.',
  `
You start here, and you wake up here when things go wrong. Wardens do not come in: this is foreign soil.

- **The office** has a safe for your [[money]], a mirror for clothes, and one odd book.
- **The weapons room** has a crate that refills your [[charges]] for free.
- **The forecourt** has cars. Take one; there will be another.
- **The pad** behind the house is for [[ship|your ship]].

## Improvements
Bought at the safe:
${GOODS.filter((g) => g.shop === 'embassy')
  .map((g) => '- **' + g.name + '**, ' + money(g.price) + '. ' + g.text)
  .join('\n')}`,
  {
    pic: 'embassy',
    covers: ['use:embassy', ...GOODS.filter((g) => g.shop === 'embassy').map((g) => 'good:' + g.id)],
    see: ['basement', 'money', 'ship'],
  },
);
add(
  'places',
  'basement',
  'The basement',
  'There is one odd book in the office. It is about sunflowers.',
  `
Pull it, and part of the floor goes down into the hill, with you on it.

Below is a chamber with a console and columns of light. The beam brings your [[team|soldiers]] from Earth, one squad for every leader you have found. The war table shows who is missing, what you have done in their [[base]], and has the button that [[invasion|starts the war]].`,
  { pic: 'basement', see: ['squads', 'invasion', 'embassy'] },
);
add(
  'places',
  'plaza',
  'Sunbreak Plaza',
  'The middle of the city, with a statue of a human. It has three arms.',
  `
Benches, pigeons, a fountain and the entrance to [[subway|the subway]] nearby. The residents who still wear their first faces live around here.

[[hall|City Hall]] is on the other side of the street. In the [[invasion]] this is one of the five places to take.`,
  { pic: 'plaza', covers: ['front:plaza'], see: ['hall', 'subway', 'invasion'] },
);
add(
  'places',
  'hall',
  'City Hall',
  'Take a number. You are number 4,000,000,017.',
  `
A tower with a clock that is right, a public hall, a permit office, a council chamber and the office of [[mayor|the mayor]] up the stairs.

- The council sits twice a day. It agrees.
- The records room behind the permit office is private, and guarded.
- At noon there is a speech in front of the building.

After a victory the mayor's desk is yours: see [[governing]].`,
  {
    pic: 'hall',
    covers: ['use:cityhall', 'front:hall', 'offence:records'],
    facts: [
      ['Open', hours(USES.cityhall.open)],
      ['Where', 'Across from the plaza'],
    ],
    see: ['mayor', 'm-permit', 'm-form'],
  },
);
add(
  'places',
  'prison',
  'The Guest House',
  'The prison. The guests are asked every morning how they slept.',
  `
Five blocks west of the plaza, marked P on the map: an outer wall, a yard, a reception, a guard room and rows of cells. Captured [[wounded|soldiers]] end up here.

## Getting them out
- **By force**: blow the wall, open the cells with \`E\`, and run.
- **By paper**: in a warden's uniform, stamp a transfer order at the reception. For a while everybody believes that the prisoners walking behind you belong there.
- **By order**: send a squad from the war table. It can go wrong.`,
  { pic: 'prison', covers: ['use:prison', 'front:prison', 'offence:cells'], see: ['wounded', 'wagon', 'kowalski'] },
);
add(
  'places',
  'base',
  'Camp Cordial',
  'Their army base. They learned about armies from films, and wash the tanks daily.',
  `
Three blocks across the river, north of the plaza: barracks, command and motor pool. A [[outfits|warden's uniform]] gets you through the gate. The command building wants an officer's, which hangs in the barracks.

## What to do there
Everything you steal or spoil makes the [[invasion]] easier. In any order, all in one visit or over many:
${Object.values(PLANS)
  .map((p) => '- **' + p.title + (p.n > 1 ? ' (' + p.n + ')' : '') + '**: ' + p.war[0].toLowerCase() + p.war.slice(1))
  .join('\n')}

The shield core needs a key. It is on a desk. The machines in the yard and beside the core are [[turret|turrets]], and they are asleep. Mostly.`,
  {
    pic: 'base',
    covers: [
      'use:camp',
      'front:motor',
      'front:command',
      'offence:base',
      'offence:command',
      'offence:sabotage',
      ...Object.keys(PLANS).map((k) => 'plan:' + k),
    ],
    see: ['vorn', 'shield', 'turret', 'outfits', 'v-tank'],
  },
);
add(
  'places',
  'turret',
  'Auto turrets',
  'They guard Camp Cordial. They do not greet anybody.',
  `
${TURRETS.length} of them stand in [[base|Camp Cordial]]: behind the gates, and one beside the [[shield|shield core]]. On a quiet day they hang their heads and their lamp is dark. They wake up when you are chased inside the camp, and in the [[invasion]] they stay awake until the place they guard is yours.

## What the lamp says
- **Amber**: it is looking for somebody.
- **Red**: it has found you, and fires in ${TURRET.lock} seconds. Get behind something.
- **Blue**: it is yours.

It turns slowly, and it cannot reach whoever stands right at its foot.

## Getting rid of one
A charge or a rocket is enough, and squads with rockets see to it by themselves. Bullets work too, with patience. The sniper rifle needs a quarter of the shots.

## Turning one round
[[marlowe|Doc Marlowe]]'s engineers can explain to a turret whose side it is on. One of them has to stand beside it for ${TURRET.work} seconds. From then on it shoots at wardens. Do it before the war, and it says nothing until you give the signal.

The Housekeepers repair a turret that was blown up, and then it is theirs again.`,
  {
    pic: 'turret',
    covers: ['foe:turret'],
    facts: [
      ['Bullets it takes', TURRET.hits],
      ['Range', TURRET.range + ' m'],
      ['Blind within', TURRET.blind + ' m'],
      ['A round takes', TURRET.harm + ' of 100'],
    ],
    see: ['base', 'marlowe', 'invasion', 'wraith'],
  },
);
add(
  'places',
  'valley',
  'River valleys',
  'Below the streets: a river, a winding road, a tunnel, and boats.',
  `
Every few blocks a valley cuts across the city. Some streets cross it on bridges, the others end at a railing. A road winds along the bottom and dives through a tunnel, and it is the best road in the city for driving too fast.

At dawn, mist lies in it.`,
  { pic: 'valley', see: ['driving', 'boats', 'weather'] },
);
add(
  'places',
  'subway',
  'The subway',
  'A train every little while, and no wardens at all.',
  `
Look for a square with stairs going down. Trains run under the streets in both directions and stop at every station.

Walk in while the doors are open and stand where you like: the train carries you along. **Your soldiers come with you.** They get on through the same doors, stand around you during the ride, and get off when you do. The doors wait a moment for those who are late.

Wardens do not go down, so the stairs are a way out of a chase. Do not stand on the tracks.`,
  { pic: 'subway', covers: ['vehicle:train'], see: ['plaza', 'squads', 'wardens'] },
);
add(
  'places',
  'skyline',
  'Beyond',
  'Towers on the horizon, and what is above the clouds.',
  `
What you see in the distance is really there. The city goes on in every direction, and the lights in the far windows are lit by the same clock.

Above the clouds something hangs that the residents do not mention. You need [[ship|a ship]] to get there.`,
  { see: ['ship', 'mothership', 'districts'] },
);

// ---------- Transport ----------
add(
  'transport',
  'garage',
  'Garages',
  'They repair cars they have never understood.',
  `
Stop beside a garage with the car you are in and press \`F\`. They are open from ${hours(USES.garage.open).toLowerCase()}, and only take cash. Trucks, buses and anything with a cannon are too big for them.

## Repairs and tuning
Repairs cost what is broken: a tire is cheap, a folded nose is not. A part that has been worked on stays that way for as long as the car lives.
${Object.values(STAGES)
  .map((s) => '- **' + s.name + '**, ' + s.price.length + ' stages from ' + money(s.price[0]) + '. ' + s.text)
  .join('\n')}

## Looks
A new colour costs ${money(PRICE.paint)}. There are ${FINISH.length} finishes, stripes, ${RIMS.length - 1} kinds of wheels, dark windows, and a light under the car, which shows after dark.

**A new colour in the middle of a chase ends it.** Nobody looks for that car any more. They only do it while nobody is watching you.

## Cars you keep
A garage looks after ${SPACES} cars for you, washed and with a full tank, whoever they belonged to before. Open **Cars** on your [[phone]], and the mechanic brings one to the kerb for ${money(PRICE.call)}, also up to the embassy. It arrives with the damage and the paint it had. You cannot lose it. A new world does not take it away.

You can also sell the car you are in. They buy one every ${COMFORT} hours and pay less for damage.`,
  {
    pic: 'garage',
    covers: ['use:garage', ...Object.keys(STAGES).map((k) => 'stage:' + k)],
    see: ['wrecks', 'driving', 'phone'],
  },
);
add(
  'transport',
  'wrecks',
  'Dents and lost parts',
  'A car remembers every wall it has met.',
  `
Whatever hits a car leaves a mark there. Metal folds, paint comes off, and lamps on that corner go out for good. This holds for your car, for traffic, and for cars that were only standing about.

## What comes off
${Object.values(NAMES)
  .map((n) => '- The ' + n + '.')
  .join('\n')}

They fall in the street and stay there for a while. Without the bonnet you can see the engine.

## What it means for you
- A folded nose reaches the engine. It smokes, and gives you down to ${Math.round(engine({ dent: [1, 1, 0, 0, 0, 0] }).speed * 100)}% of the usual speed.
- With both front lamps gone you drive in the dark. So do they.
- A [[garage]] makes it whole again.
- Hard blows also break windows. A side window that is gone does not stop bullets.
- Vans, trucks and buses are made of thicker metal at the front. Their sides are not.

Residents buy their cars dented or not. They believe it is a colour.`,
  { pic: 'dents', covers: Object.keys(LOOSE).map((k) => 'loose:' + k), see: ['driving'] },
);
add(
  'transport',
  'drivers',
  'Other drivers',
  'They passed the test. The test had pictures.',
  `
No two of them drive alike. Most take it easy. Some are in a hurry: they keep close, use the horn early and overtake whenever the other lane is free. Some crawl. And some dream at the lights until somebody behind them reminds them.

- **Indicators** tell you what comes next: turning, pulling in, pulling out. All of them at once means that the car stands there for a while.
- **Parking.** They look for a free place at the kerb, lock up and walk off. Others come back, get in and wait for a gap.
- **In the second row.** Taxis and vans stop in the lane "only for a moment". Everybody else goes round, or honks.
- **A bump.** Now and then somebody drives into the car in front. Both get out, say what has to be said, and drive on. Stand close to hear it.

Drive into somebody yourself and they get out to tell you what they think. If you hit them hard, they stay with what is left of the car, so it is yours if you want it. See [[driving]] and [[wrecks]].`,
  { pic: 'drivers', covers: [], see: ['driving', 'wrecks', 'scenes'] },
);
add(
  'transport',
  'services',
  'Ambulances and tow trucks',
  'They come for people, and for cars. Do not mix them up.',
  `
Whoever is knocked down stays there until somebody fetches them. After a few seconds a resident calls for help, and an ambulance comes with its siren on. Everybody moves over, and it goes through the middle.

Two paramedics kneel down, lift whoever it is onto a stretcher and carry them to the doors. There is room for \`${BEDS}\` in one ambulance. They wake up in [[b-hospital|hospital]] and are back in a day.

If your health is below \`${CARE}\` and you stand beside the paramedics, they patch you up as well. They ask no questions, except the wrong ones.

A car that will not drive any more, or that somebody has left in the road, is fetched by a **tow truck**. The driver hooks it up, the winch pulls it onto the bed, and off it goes. Long vehicles roll along behind. If you want something out of a wreck, be quick.

In a chase and during the [[invasion]] nobody comes.`,
  {
    pic: 'services',
    covers: ['vehicle:ambulance', 'vehicle:tow'],
    facts: [
      ['Ambulance', kmh(HANDLING.ambulance.top)],
      ['Tow truck', kmh(HANDLING.tow.top)],
    ],
    see: ['drivers', 'wrecks', 'death', 'b-hospital'],
  },
);
add(
  'transport',
  'driving',
  'Driving',
  'Walk up to a parked car and press `E`. Nobody locks anything.',
  `
\`W\` and \`S\` drive and brake, \`A\` and \`D\` steer, \`Space\` is the handbrake: the back slides out, and you go round the corner sideways. In the rain everything grips less.

- Cars take damage: windows break, tires burst and pull you to one side, and [[wrecks|metal bends]].
- Hitting people is a serious offence. Slowly, they step aside.
- Under fire, drivers leave their cars and run. Then there is a car for you.
- A car stops bullets better than you do.

## Which car?
A hatchback turns best, a [[police-car|police car]] is fastest, a [[v-truck|truck]] stops for nothing.`,
  { pic: 'v-sedan', see: ['petrol', 'valley', 'police-car', 'v-taxi', 'bikes'] },
);
const CAR = {
  sedan: ['Car', 'What most people drive to a job they invented.', 'Good at everything, best at nothing.'],
  hatch: [
    'Hatchback',
    'Small, light, and round the corner before anybody notices.',
    'The best grip of all the ordinary cars.',
  ],
  suv: ['SUV', 'For a family of four, or a Bob.', 'Heavier than a car, and slower to change its mind.'],
  pickup: [
    'Pickup',
    "You can drive it, or ride in the back of somebody else's.",
    'Climb onto the bed with `E` while it waits at a light, and lie down with `C`. Sitting up there is only mildly suspicious.',
  ],
  van: ['Van', 'Delivers things from the warehouse to the factory.', 'Slow, tall, and it leans.'],
  taxi: ['Taxi', 'It is always free, because nobody knows where to go.', 'Drives like the car it is.'],
  fire: [
    'Fire engine',
    'Red, long, and at last of some use.',
    'You see them behind the shutters of a [[b-fire|fire station]], and with the siren on when there is a [[fires|fire]].',
  ],
};
for (const k in CAR)
  add('transport', 'v-' + k, CAR[k][0], CAR[k][1], CAR[k][2], {
    pic: 'v-' + k,
    covers: ['vehicle:' + k],
    facts: [
      ['Top speed', kmh(HANDLING[k].top)],
      ['Seats', VEHICLES[k].H > 2.2 ? 'Up front' : 'Four'],
      ['Length', VEHICLES[k].L.toFixed(1) + ' m'],
    ],
    see: ['driving'],
  });
add(
  'transport',
  'v-bus',
  'Bus',
  'The number 14. It is late.',
  `
Residents wait for it with great dedication. You can drive it yourself: get in at a bus stop and start a [[jobs|shift]].`,
  {
    pic: 'bus',
    covers: ['vehicle:bus'],
    facts: [
      ['Top speed', kmh(HANDLING.bus.top)],
      ['Length', VEHICLES.bus.L.toFixed(1) + ' m'],
    ],
    see: ['jobs', 'subway'],
  },
);
add(
  'transport',
  'truck',
  'Hiding in a truck',
  'Trucks have doors at the back, and drivers who do not look round.',
  `
When a truck stops at a light, open the back with \`E\` and climb in. Inside, nobody can see you, and it takes you away from wherever you were.

If somebody saw you break in, the truck will be stopped and searched. The first warden opens the door.

The truck of [[housekeepers|the Housekeepers]] is the most interesting one.`,
  {
    pic: 'v-truck',
    covers: ['vehicle:truck', 'offence:breakin', 'offence:ride'],
    see: ['m-truck', 'hiding', 'v-truck'],
  },
);
add(
  'transport',
  'v-truck',
  'Truck',
  'Slow to start, slower to stop.',
  `Other cars get out of the way, one way or the other. The hold is empty: see [[truck]].`,
  {
    pic: 'v-truck',
    facts: [
      ['Top speed', kmh(HANDLING.truck.top)],
      ['Length', VEHICLES.truck.L.toFixed(1) + ' m'],
    ],
    see: ['truck', 'driving'],
  },
);
add(
  'transport',
  'police-car',
  'Police cars',
  'Two wardens, a siren, and the best engine in town.',
  `
They patrol, they answer alarms, and in a chase they try to ram you. If you stop, the crew gets out; if you drive off, they run back to the car.

They follow the roads. Sharp turns, alleys and the [[valley|valley road]] shake them off. While the crew stands around, the car is open.`,
  {
    pic: 'v-police',
    covers: ['vehicle:police'],
    facts: [
      ['Top speed', kmh(HANDLING.police.top)],
      ['Crew', 'Two wardens'],
    ],
    see: ['wardens', 'driving'],
  },
);
add(
  'transport',
  'carrier',
  'Troop carriers',
  'A dark green truck full of fresh wardens, for an empty post.',
  `
When wardens at a bank, a gate or on patrol have been taken out, their post stays empty. About a minute later a carrier leaves with replacements. It drives through the traffic like everybody else, stops at the kerb, and they climb down and walk to their places.

- Shoot at it or burst a tire, and they climb out right there, looking for you.
- Blow it up, and nobody arrives. The next one takes longer.
- In the [[invasion]] the same trucks bring reinforcements to a battle.`,
  {
    pic: 'carrier',
    facts: [
      ['Sets out after', WAIT + ' quiet seconds'],
      ['Seats', String(SEATS)],
    ],
    see: ['wardens', 'invasion', 'destruction'],
  },
);
add(
  'transport',
  'wagon',
  'The armoured wagon',
  'For guests of the Guest House.',
  `
When wardens arrest one of your [[wounded|soldiers]], this truck comes to fetch them and drives to [[prison|the prison]]. It really drives there, so it can be stopped on the way: block it, or shoot the tires. \`E\` at the back frees everybody inside.`,
  { pic: 'v-truck', see: ['wounded', 'prison'] },
);
add(
  'transport',
  'v-tank',
  'Tank',
  'Theirs. Washed daily.',
  `
Three stand in the motor pool of [[base|Camp Cordial]]. Put sugar in the tank before the war and they stay there. You can also simply drive off with one: click fires the gun.

In the [[invasion]] they guard the plaza, command and City Hall. It takes several rockets to stop one, and General Vorn is very attached to them.`,
  {
    pic: 'v-tank',
    covers: ['vehicle:tank'],
    facts: [['Top speed', kmh(HANDLING.tank.top)]],
    see: ['base', 'bazooka', 'invasion'],
  },
);
add(
  'transport',
  'bikes',
  'Bicycles',
  'Quiet, quick, and nobody asks where you are going.',
  `
Take one from a rack with \`E\`. Doing it while somebody looks is an offence, though a small one. \`F\` rings the bell.

Residents ride round their block, always the same way, and wave at nobody.`,
  { pic: 'bikes', covers: ['offence:bike'], see: ['driving', 'valley'] },
);
add(
  'transport',
  'radio',
  'Car radio',
  'They have heard that humans drive to music.',
  `
In a car, press \`R\` for the next station, \`Shift\` and \`R\` for the one before. After the last one comes silence. The car remembers what you like.

${STATIONS.map((s) => '- **' + s.name + ' ' + s.fm + '**, with ' + s.host + '. ' + s.about).join('\n')}

## Good to know
- The stations go on while nobody listens, so you always land in the middle of something.
- Fact Radio reads what is in [[paper|the paper]], and it is in it because it happened. If the wardens are after your car, they say what it looks like. Take another one, or see [[garage|a garage]].
- The songs were written by residents. That explains the words, and that there are none.
- Motorbikes and tanks have no radio. How loud it is depends on Music and radio in the settings.`,
  { pic: 'radio', covers: STATIONS.map((s) => 'station:' + s.id), see: ['driving', 'paper', 'garage'] },
);
add(
  'transport',
  'motorbikes',
  'Motorbikes',
  'Two wheels, one engine, and an opinion about walls.',
  `
They stand at the kerb between the parked cars. Walk up to one and press \`E\`. Doing it while somebody looks is the same small offence as with a [[bikes|bicycle]].

${Object.values(MOTOS)
  .map((m) => '- **' + m.name + '**, up to ' + kmh(m.top) + '.')
  .join('\n')}

The road bike is faster than anything the wardens drive on a straight street. The trail bike likes hills. The scooter is what residents ride round their block.

## Riding
- \`W\` goes, \`S\` brakes, \`Space\` brakes with both wheels at once.
- The faster you are, the wider the curve. In rain, wider still.
- \`Shift\` while you speed up lifts the front wheel. Nobody has found a use for it.
- Ride up a slope at speed and you leave the ground at the top. In the air you cannot steer.
- They fit through gaps, over kerbs and up stairs. Police cars do not.

## Falling off
Below ${kmh(FALL)} a wall only stops you. Above that the motorbike stops and you do not, which costs health, more the faster you were. A car that hits you throws you off as well.`,
  { pic: 'motorbikes', covers: Object.keys(MOTOS).map((k) => 'moto:' + k), see: ['bikes', 'driving', 'death'] },
);
add(
  'transport',
  'boats',
  'Boats',
  'They go up and down the river. Nobody has seen one arrive.',
  `You find them in every [[valley|river valley]]. They leave a wake, and are for looking at.`,
  { see: ['valley'] },
);
add(
  'transport',
  'ship',
  'Your ship',
  'It stands on the pad behind the embassy. The residents think it is a sculpture.',
  `
Press \`E\` below it to beam up. Once you have flown it, \`K\` calls it wherever there is open sky.

- \`W A S D\` fly, \`Space\` and \`C\` up and down, \`Shift\` boosts
- Click fires the cannon, \`R\` a missile
- \`Q\` is the tractor beam: it lifts people and cars. Go high up to drop them

Fighters come if you make trouble. Fly up through the clouds and you will see where from: [[mothership]].`,
  {
    pic: 'ship',
    covers: ['vehicle:ship'],
    facts: [
      ['Speed', kmh(SHIP.ahead)],
      ['Boost', kmh(SHIP.boost)],
    ],
    see: ['mothership', 'embassy'],
  },
);

add(
  'transport',
  'titan',
  'The Titan Bulwark',
  'A white suit of armour with room for one person and no luggage.',
  `
It is yours from the first day, in the story and in free roam. Press \`I\` wherever there is open sky, and it comes down in front of you. \`E\` climbs in, and out again. On a phone or tablet, call it from the pause menu.

- \`W A S D\` walk, \`Shift\` runs. It steps over benches, bins and low walls
- Click strikes where you look. Walls, cars and tanks give way
- \`Space\` leaps. Hold it, and the jets carry you up to a low roof
- Click in the air to come down with both fists: everything around you feels it
- \`Y\` shows it from behind

It is too large for doors, tunnels and [[subway|subway]] stairs. People make way for it, and falls do not hurt it.

## What the residents think
They have never seen one, so they suppose that it is normal. Nobody can see who is inside: running, leaping or being looked for does not matter in there. They do wonder about its size, but that alone never exposes you.

What you do with it counts as always. Whoever sees you hit somebody or break something calls the [[wardens]]. They cannot grab hold of the suit, so they keep their distance and shoot at it. They will not know you by your face afterwards, unless they **see you climb in or out**. Find a quiet corner for that.

## Its plates
While you wear it, the ring around the map shows its plates instead of your health. They mend after ${TITAN.rest} seconds of peace. Once they are gone the suit lets go of you, unhurt, and the next one takes ${TITAN.wait} seconds.

Left alone, it waits for you. Walk far away and it flies home.`,
  {
    pic: 'titan',
    covers: ['vehicle:titan', 'offence:suit', 'offence:board'],
    facts: [
      ['Height', TALL.toFixed(1) + ' m'],
      ['Walking', kmh(TITAN.walk)],
      ['Running', kmh(TITAN.run)],
      ['Bullets it takes', Math.ceil(TITAN.armour / 10)],
      ['Most suspicion by itself', ENOUGH + ' of 100'],
    ],
    see: ['ship', 'suspicion', 'v-tank', 'weapons'],
  },
);

// ---------- Gear ----------
add(
  'gear',
  'scars',
  'Holes, splinters and things that go over',
  'What stays behind when somebody shoots, bumps or brakes too late.',
  `A bullet that hits nobody still hits something. **Stone and plaster** chip, **wood** splinters along the grain, **metal** rings and shows a bright rim, **cloth** loses its stuffing. Explosions leave soot on whatever they could see. Glass is another matter: see [[weapons]].

## Going over
Things fall by their own weight: tall and light ones first. A shot tips a floor lamp, a chair if it hits high, and never a bookshelf. An explosion nearby tips almost everything, and what stood on the shelves goes flying.
- **Running** into chairs, bins and signs knocks them over as well. It is loud, and [[wardens]] come to look.
- **Nobody** is tipped off a chair: while somebody sits on it, it stays.

## By car
What stands on the pavement gives way if you are fast enough:
${Object.entries(STREET)
  .map(([k, s]) => `- ${k}: from ${kmh(s.from)}`)
  .join('\n')}

Heavy things cost speed and dent the bonnet. A **hydrant** spouts for a while. A **street light** goes out.

## Afterwards
Residents like things to stand where they stood. Wait a little, and somebody comes and puts the chair back up, without a word. The holes stay until the Housekeepers have been, or until you have been away.`,
  { pic: 'scars', covers: ['scars'], see: ['weapons', 'throwing', 'driving'] },
);
add(
  'gear',
  'weapons',
  'Weapons and tools',
  'Seven slots, three of them empty until you can afford it.',
  `
- \`1\` **Fists** knock out whoever is close
- \`2\` **Revolver**, with ammunition that never runs out
- \`3\` [[charges|Explosive charges]]
- \`4\` **Repair**, which puts back what you broke
- \`5\` **Rifle**, from a [[b-weapons|weapons store]]. It fires for as long as you hold the button
- \`6\` [[bazooka|Bazooka]], from the same place
- \`7\` [[sniper|Sniper rifle]], also from there

Bullets hurt people and break glass. Only explosions damage buildings. Carrying any of this in the open is an offence, so put it away with \`1\`.

## How they fall
Nobody falls the same way twice. A fist takes the head first, a bullet turns the shoulder, a car takes the legs away, and an explosion takes everything. They fold over kerbs, steps, benches and parked cars, and lie the way they landed. Bobs, with six legs, curl up instead.

You can also use whatever is lying around: see [[throwing]].`,
  {
    pic: 'gear',
    covers: ['good:mg', 'good:rounds', 'offence:tool', 'offence:shot'],
    facts: [
      ['Rifle', price('mg')],
      ['100 rounds', price('rounds')],
      ['Most rounds', String(MAX_ROUNDS)],
    ],
    see: ['sniper', 'throwing', 'charges', 'b-weapons'],
  },
);
add(
  'gear',
  'throwing',
  'Picking things up and throwing them',
  'Cups, bottles, plants, books, monitors, chairs, bins. If it is small, it flies.',
  `
Look at something small and press \`E\` to take it. Hold the mouse button (or \`F\`) to aim: dots show where it will land. The longer you hold, the further it goes. \`E\` puts it down again.

## What it does
- **Glass and pottery shatter.** Bottles, cups, plates, vases, lamps and monitors break where they hit.
- **It hurts.** A bottle to the head knocks a resident out. Wardens have harder heads, so use something heavier.
- **It breaks windows**, and flies on through them.
- **It makes noise.** [[wardens|Wardens]] nearby go to see what that was. Throw a bottle round the corner, then walk past the empty post.

Heavy things do not fly far, but they arrive. Throwing things while people watch makes them wonder.

## What you can take
${Object.keys(KINDS)
  .map((k) => k.toLowerCase())
  .join(', ')
  .replace(/^./, (c) => c.toUpperCase())}.

Bottles and cans stand beside litter bins and benches, neatly, because the residents have seen that humans do that.`,
  {
    pic: 'throwing',
    covers: ['offence:throw', ...Object.keys(KINDS).map((k) => 'thing:' + k)],
    facts: [
      ['Lightest', WEIGHT[0]],
      ['Heaviest', WEIGHT.at(-1)],
    ],
    see: ['wardens', 'suspicion', 'b-grocery'],
  },
);
add(
  'gear',
  'charges',
  'Explosive charges',
  'Put one down, walk away, and do not look back. Or do.',
  `
A charge sticks to whatever is in front of you and goes off after ${FUSE} seconds. It takes out everything within four metres, and three well-placed ones bring down any building.

You carry up to ${MAX_CHARGES}. The crate in the weapons room of [[embassy|the embassy]] refills them for free; a store sells them too.`,
  {
    pic: 'explosion',
    covers: ['good:charge', 'offence:destroy'],
    facts: [
      ['Fuse', FUSE + ' seconds'],
      ['You carry', String(MAX_CHARGES)],
      ['In a store', price('charge')],
    ],
    see: ['destruction', 'b-bank'],
  },
);
add(
  'gear',
  'bazooka',
  'Bazooka',
  'One rocket at a time. Blows a hole in anything.',
  `
The rocket goes exactly where you look. It stops a [[v-tank|tank]], opens a wall and empties a street, and the whole street knows where it came from.`,
  {
    covers: ['good:bazooka', 'good:rockets'],
    facts: [
      ['Price', price('bazooka')],
      ['A rocket', price('rockets')],
      ['You carry', MAX_ROCKETS + ' rockets'],
    ],
    see: ['weapons', 'v-tank'],
  },
);
add(
  'gear',
  'sniper',
  'Sniper rifle',
  'One shot, two streets away. Nobody up there saw a thing.',
  `
Right click or press \`C\` to look through the scope, and again to stop. It brings everything ${SCOPE} times nearer. On a touch screen there is a **Scope** button.

Through the scope the bullet goes exactly where the lines cross. Without it, it goes roughly there. One hit is enough for anybody, [[wardens]] included. Then the bolt has to be worked, which takes more than a second.

It is as loud as it looks, and whoever is near you hears it. Choose your roof, and your way down from it, before you fire.`,
  {
    covers: ['good:sniper', 'good:shells'],
    facts: [
      ['Price', price('sniper')],
      ['5 rounds', price('shells')],
      ['Most rounds', String(MAX_SHELLS)],
    ],
    see: ['weapons', 'wardens'],
  },
);
add(
  'gear',
  'destruction',
  'Breaking buildings',
  'Every wall, floor, pillar and window in the city is a real piece.',
  `
Take away enough of what holds a building up and it comes down, floor by floor. Rubble tumbles, cars are thrown, and dust hangs in the street.

It does not last. [[housekeepers|The Housekeepers]] put everything back. You can do it yourself with the repair tool, or all at once with Restore world.

People talk about it. In their version, it fell down by itself.`,
  { pic: 'explosion', see: ['charges', 'housekeepers'] },
);
add(
  'gear',
  'camera',
  'Camera',
  '`P` takes it out. Click takes the picture, the wheel zooms.',
  `
Pictures are kept in your notebook, with a note about who is in them and what they are doing. Anything you photograph counts as recorded for missions like [[m-watching|People watching]].

A camera is not suspicious. They all have one, and photograph the same bridge.`,
  { see: ['m-watching', 'controls'] },
);

// ---------- Army ----------
add(
  'army',
  'squads',
  'Leading soldiers',
  'They do what you say, and they say what they think of it.',
  `
- \`Z\` follow me
- \`X\` hold here
- \`V\` attack what is in the middle of the view
- \`B\` chooses which squad listens; choose again for all of them

They follow you through doors, up lifts, over bridges and [[subway|onto trains]]. Whoever is left behind catches up. They step out of your line of fire and do not shoot through each other, or through you.

Undercover, walking with soldiers in the open tells everybody what you are.`,
  { pic: 'squad', covers: ['offence:army'], see: ['team', 'command-view', 'wounded'] },
);
add(
  'army',
  'command-view',
  'Command view',
  '`M` lifts you above the city, while time crawls.',
  `
Click a squad to choose it, a place to send it there, an enemy to attack. \`W A S D\` moves the view and the wheel zooms.

Squads can be sent to places far away during the [[invasion]]. What happens there is worked out without you, and they are honest about it on the radio.`,
  { see: ['squads', 'invasion'] },
);
add(
  'army',
  'wounded',
  'Wounded and captured',
  'A soldier who goes down is not dead yet.',
  `
Stand next to them and press \`E\` to help them up. You have about forty seconds. Doc Marlowe's squad does it twice as fast.

If a [[wardens|warden]] gets there first, the soldier is arrested, led away, and driven to [[prison|the prison]] in the [[wagon]]. All three are moments when you can do something about it.

If time runs out a trooper dies and is replaced. A leader gets up again. Explosions kill at once.`,
  { see: ['prison', 'wagon', 'marlowe'] },
);

// ---------- War ----------
add(
  'war',
  'invasion',
  'The invasion',
  'You decide when. Ready or not.',
  `
Give the signal at the war table in [[basement|the basement]]. The mask comes off, and the city knows.

## Five places
${FRONTS.map((p) => '- **' + p.name + '**: ' + p.bonus[0].toLowerCase() + p.bonus.slice(1)).join('\n')}

Beat the defenders and hold the place. In the base, mind the [[turret|turrets]]. Send squads to one while you fight for another. They will come back for what you took, so leave two troopers on guard.

## Winning
The last place is defended by [[vorn|General Vorn]] in person, and squads cannot take it without you.

## Losing
Fallen troopers are replaced from a reserve, and the reserve ends. If nobody is left standing, it is lost, but not for good: you keep your money, your weapons and most of what you stole. A retreat in time keeps everybody who can walk.`,
  { pic: 'invasion', covers: FRONTS.map((p) => 'front:' + p.id), see: ['base', 'shield', 'governing', 'command-view'] },
);
add(
  'war',
  'shield',
  'The shield',
  'The faint shimmer over the city. Residents say it keeps the weather in.',
  `
A tower in [[base|Camp Cordial]] holds it up. While it stands, the beam can only keep a few of your soldiers in the city, and you have to walk to every battle.

Rig its core before the war, with the key from the desk, and it cracks across the whole sky when you give the signal. Then the beam can set you down anywhere.`,
  { see: ['base', 'invasion', 'basement'] },
);
add(
  'war',
  'governing',
  'Governing',
  'You won. Now there is something on your desk.',
  `
The [[mayor|mayor]]'s desk in [[hall|City Hall]] is yours. Every now and then somebody brings a decree: ${DECREES.length} of them, and each has an answer that calms people and one that pays.

- **${STYLES.light.name}**: calmer, ${money(STYLES.light.tax)} for every decree
- **${STYLES.firm.name}**: angrier, ${money(STYLES.firm.tax)} for every decree

If unrest climbs, there are risings to stop. At a hundred they take City Hall back.

The resistance also tries to free [[vorn|General Vorn]], and one of your troopers may not be who the helmet says. Talk to them. Now you are the one counting fingers.`,
  { covers: Object.keys(STYLES).map((k) => 'style:' + k), see: ['mayor', 'hall', 'invasion'] },
);

// ---------- City life ----------
add(
  'city',
  'onlookers',
  'When something happens',
  'Nobody saw it. Everybody has an opinion.',
  `
An accident, an argument between two drivers or an explosion draws a crowd. Everybody who comes has a part, and nobody has to hand them out:

- the first one **calls for help**. The [[services|ambulance]] only sets off once that call is over;
- the second one **kneels down** beside whoever is hurt, and says encouraging things;
- some **film it**. You will find it on [[blink|Blink]];
- the rest stand around, point, and know better.

When the paramedics arrive, they step aside and leave a way free. Drivers who go past slow down to look. After that it takes a few seconds until everybody has remembered an appointment.

A crowd looks at what has happened, and not at you. That is worth knowing, whoever caused it.`,
  {
    pic: 'onlookers',
    covers: Object.keys(EVENTFUL).map((k) => 'crowd:' + k),
    see: ['services', 'scenes', 'suspicion'],
  },
);
add(
  'people',
  'faces',
  'Faces',
  'Eyes follow you, and faces say what their owners think.',
  `Whoever talks to you looks at you. Everybody else glances over now and then: more often the closer you are, and much more often when you have made yourself suspicious. Eyes, head and body turn one after the other.

Faces are worth reading:

- A smile that reaches the eyes: a friend, or somebody who enjoys what they do.
- Narrowed eyes and lowered brows: they do not like you. See [[friends|friends and enemies]].
- One look, half-shut lids and small pupils: they have noticed something about you. See [[suspicion]].
- Raised brows and wide eyes: something has happened behind you.

[[wardens|Wardens]] have been smiling since they were hatched. It means nothing.

When residents speak, their lips go with the words, round for some vowels and wide for others. It does not help you to understand them.`,
  { pic: 'faces' },
);
add(
  'people',
  'builds',
  'Young, old, stout and slim',
  'No two residents are built alike, and some are very small.',
  `Residents come tall and short, slim and stout, broad and narrow. The measurements were taken from a department store catalogue.

## The old
Whoever is retired stoops a little, walks slowly and has lines on their face. Quite a few carry a stick. They have been practising the longest, and are the hardest to fool: they do not have anywhere else to look.

## Children
Children walk at the hand of a parent, skip when they are on their own, and go to school on time. On dry days they play **tag** on the lawns of parks. The one who cheers has just been caught, and has to catch somebody else. Babies travel in prams.

Nobody can hurt a child in this city. They duck, jump aside and are gone before anything happens. If you drive at one, everybody nearby will want to know what you were thinking: see [[suspicion]].`,
  { pic: 'builds', see: ['residents', 'neighbours'] },
);
add(
  'people',
  'talk',
  'Listening in',
  'Residents talk to each other. Some of them know things.',
  `When two residents meet, they stop and talk: about their work, their children, whom they are not speaking to, what is missing in the shops and what stands in the paper. All of it is true. They have not learned small talk that is not.

## What you can pick up
Stay within about ${Math.round(EAR)} metres and in sight until the end, and now and then one of them says something useful:
- what a **bank** looks like from the inside. It goes into Plans on your phone, as if you had seen it yourself: see [[caper]]
- that a **shop** nearby is for sale
- where an **envelope** has been lying that nobody wants. It holds between $${STASH[0]} and $${STASH[1]}
- one of their **customs**, which goes into your notebook
- where somebody in **armour** has been standing for days

## How to stand there
Do not join them. Whoever stands closer than ${CLOSE} metres is noticed after ${PATIENCE} seconds. Looking at your phone (N) or copying somebody (Q) makes you part of the street. Talking to one of them ends the conversation.`,
  { pic: 'talk', covers: Object.keys(TIPS).map((k) => 'tip:' + k), see: ['residents', 'neighbours', 'caper'] },
);
add(
  'cover',
  'inspectors',
  'Inspectors and the sketch',
  'They ask whoever saw you, and draw what they are told.',
  `Do something grave in front of residents, and it does not end when the [[wardens]] lose you. Within the hour an **inspector** with a wide hat walks up to those who saw it.

## The sketch
Every witness remembers one thing: a hat, glasses, hair, the colour of your top. One in eight is wrong. After ${PRINT} things there is a sketch, and it hangs on the lamp posts. Your notebook (J) shows it, and how much you look like it at the moment.
- From **${Math.round(LIKE * 100)}%** people look twice, and [[suspicion]] rises slowly
- From **${Math.round(KNOWN * 100)}%** whoever has studied it knows you, and it rises fast

They describe what you wore **at the time**. So a uniform, a hat, other hair or other clothes make you somebody else: see [[outfits]].

## Getting rid of it
- **Tear it down** with E. Nobody on that block remembers your face afterwards. Do it unseen.
- **Talk to the inspector.** If you do not look like the sketch, tell them something false: it goes into the drawing. If you do, they hold the paper next to your ears. A thick envelope from the embassy closes the case at once.
- **Wait.** A case that brings nothing new is closed after about ${Math.round(GRAVE.attack / COLD)} hours for an attack, and after ${Math.round(GRAVE.destroy / COLD)} for an explosion. Another deed starts it afresh.
- **Friends** say nothing about you.

## Where you like to go
Inspectors also ask where you are often seen, and then stand in front of that door. If they are outside your favourite café, have your coffee somewhere else for a day.`,
  {
    pic: 'sketch',
    covers: [
      'offence:wanted',
      'offence:alike',
      'offence:poster',
      'story:sketch',
      'story:cold',
      'said:sketch',
      'said:cold',
    ],
    see: ['suspicion', 'wardens', 'gossip'],
  },
);
add(
  'people',
  'hands',
  'Hands',
  'They take hold of what they use, and so do you.',
  `Residents put a hand on the door handle, slide it along railings and lift their cups all the way to their mouths. Drivers keep both hands on the wheel, and whoever rides a [[bikes|bicycle]] or a [[motorbikes|motorbike]] holds the grips, also in curves.

Your own hand reaches out when you open a door, press the button of a lift or take a bandage from a cabinet. Press Y and you see the same from behind.

Nobody has ever asked why you use a door handle with only one hand. Residents were told that humans have two for a reason.`,
  { pic: 'hands' },
);
add(
  'transport',
  'transit',
  'Taxis, trams and buses',
  'Going somewhere without driving, and looking out of the window.',
  `
You do not have to drive. In all of these you sit or stand inside, look around freely, and nobody finds you suspicious: sitting quietly in a vehicle is one of the most human things there is. Tickets are paid in **cash**. \`C\` shows the ride from outside, \`E\` asks to be let out.

## Taxis
Look at a free taxi in the street and press \`E\` to raise your hand, or send for one with the Taxi page of your [[phone]]. When it has stopped, get in and tell the driver where to go: to the marker on your map, home, to the [[embassy]] gate, or nowhere in particular. A ride costs ${money(FARE.flag)}, and ${money(1)} more for every ${FARE.metres} metres. If you are in a hurry, close your eyes with \`T\` until you are there.

## Trams
Rails run through the city from west to east, one line between the [[plaza]] and City Hall and others farther north and south. Trams stop at every second block. Wait at the red roof, get on for ${money(FARE.tram)}, and walk about inside while the city goes by. They cannot swerve, so do not leave a car on the rails: it will be moved, and not gently.

## The 14
Stand in any bus shelter for a moment and the bus comes. It costs ${money(FARE.bus)} and stops wherever you ask. You can also [[jobs|drive it yourself]].

Nobody takes you along while the [[wardens]] are after you, and if they notice you during a ride, the driver puts you out.`,
  {
    pic: 'transit',
    covers: ['vehicle:tram', ...['taxi', 'tram', 'bus'].map((k) => 'ride:' + k)],
    see: ['subway', 'drivers', 'phone', 'jobs'],
    facts: [
      ['Taxi', money(FARE.flag) + ' and ' + money(1) + ' per ' + FARE.metres + ' m'],
      ['Tram', money(FARE.tram)],
      ['Bus', money(FARE.bus)],
    ],
  },
);
add(
  'transport',
  'petrol',
  'Petrol and the car wash',
  'Cars are thirsty. Nobody here has asked why.',
  `
A car drinks a little petrol as it goes. The gauge stands under the speed. A full tank lasts for about ${Math.round(RANGE / 1000)} km, so it is an errand for every other day at most.

## Filling up
Petrol stations stand where a street is missing between two blocks, and the map marks them with an **F**. Stop beside a pump and press \`F\`. A litre costs $${PER_LITRE.toFixed(2)}, in cash. Press \`F\` again, or drive off, to stop earlier.

An empty tank does not stop you. The car just rolls on slowly, out of politeness. **Cars** on your [[phone]] has somebody who brings a can for ${money(CAN)}. Buses and motorbikes are looked after by others.

## Mud
Parks, lawns and wet streets leave mud on the car, first on the sills and then everywhere. A dry street hardly does, and heavy use of a [[strips|green strip]] as a road does a great deal.

The car wash at the station costs ${money(WASH)}. Drive in between the walls, stop, press \`F\` and keep your hands off the wheel: soap on the way there, water on the way back. A clean car calms the residents a little. It is the most human thing they know.

## Please do not
A bullet makes a pump leak. A second one makes it leave, together with everything around it. The other pump does not like to be left behind.`,
  {
    pic: 'fuel',
    covers: ['fuel'],
    facts: [
      ['A litre', '$' + PER_LITRE.toFixed(2)],
      ['Tank of a car', TANK.sedan + ' litres'],
      ['Car wash', money(WASH)],
    ],
    see: ['driving', 'garage', 'strips'],
  },
);
add(
  'places',
  'home',
  'A flat of your own',
  'They have read about homes. Yours will be compared.',
  `
Flats stand empty in some apartment buildings. A **blue board** beside the front door says which floor and how much. The Home page of your [[phone]] lists the nearest. You can own one at a time.

## Furnishing
Take the lift: it goes straight up to your floor. Press \`L\` to open the catalogue.

- Choose something, look at the floor and click to put it down. \`R\` turns it, \`C\` brings another colour or picture, \`L\` puts it away again.
- Things stand themselves against a wall when you come close to one. Pictures and shelves hang only on walls, never in front of a window.
- **Move things about** lets you pick up what stands there. \`X\` sells it for half.
- Paint and floor cost ${money(REDO)} each. A wardrobe works like the one in the embassy.

## Guests
Invite somebody you have met from the Home page of the phone, and be at home when they come. They walk round, look at your things, say what they think and ask you a question. Then you get up to five stars.

They have a list. It has a bed on it, a soft bench that looks at the glowing rectangle, a table, a place to wash with a wall round it, pictures of relatives, and one large thing that you bought in January and never use. Five of the same thing are suspicious. So is a bath in the living room.

## What it is good for
- Whoever likes your home likes you, and a very good visit calms the [[suspicion]] at once.
- People talk. With five stars, suspicion rises a quarter more slowly everywhere.
- If nobody opens the door, they remember that as well.

In a new world the flat is gone. You can sell it, with everything in it, under Paint and floor.`,
  {
    pic: 'flat',
    covers: Object.keys(NEEDS).map((k) => 'need:' + k),
    see: ['phone', 'neighbours', 'suspicion', 'money', 'look'],
    facts: [
      ['Pieces to choose from', String(Object.keys(HOME_GOODS).length)],
      ['New paint', money(REDO)],
    ],
  },
);
add(
  'places',
  'body',
  'Food, sleep and fitness',
  'A body that is looked after does a little more.',
  `
You never have to eat, sleep or train. Nobody starves here. It only makes some things easier.

## Food
Sit down at a free table in a café, a restaurant or a bakery with \`E\`, or buy something from a food cart, a vending machine or a pastry case. In [[home]] you can cook for nothing. While you are **fed**, wounds heal faster and you have more breath. Eating calmly at a table also makes you look like one of them.

## Sleep
Lie down in the bed at the [[embassy]], in your own flat, or in a hotel room for ${money(HOTEL)}. At night you sleep until seven, by day for three hours. You wake up healthy and forgotten, and for the rest of the day your hands are steadier. Nobody sleeps during a chase.

## Fitness
Gyms have everything. Press \`E\` beside a machine, and then \`E\` again whenever the bar is in the green, ${SET} times.

- **Stamina**, on a treadmill: you run farther. Running and cycling through the city count a little too.
- **Strength**, with weights: you throw farther and climb faster.
- **Balance**, on a mat: your hands shake less when you aim.

Only ${DAILY} sets of each help in one day. What you have trained stays, in every world. The Body page of your [[phone]] shows how you are doing.

When you run, an arc on the right of the radar shows your breath. Without any left you run a little slower until you have stood or walked for a moment.`,
  {
    pic: 'vigor',
    covers: Object.keys(TRAITS).map((k) => 'trait:' + k),
    see: ['home', 'weapons', 'throwing', 'phone'],
    facts: [
      ['Running at first', Math.round(breath(0, false)) + ' seconds'],
      ['Running, fully trained and fed', Math.round(breath(1, true)) + ' seconds'],
      ['Hotel bed', money(HOTEL)],
    ],
  },
);
const clock = (h) => Math.floor(h) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
add(
  'city',
  'events',
  'What is on',
  'A market, a parade, a run or a match: every day has something.',
  `
The residents have read that humans gathered in large numbers for no clear reason. They have decided to do the same, once a day, on a timetable. The page What's on of your [[phone]] shows today and the days to come, and marks the place.

${Object.values(FEST)
  .map((e) => '## ' + e.name + '\n' + e.say + ' From ' + clock(e.at) + ' to about ' + clock(e.to) + '.')
  .join('\n\n')}

## At the market
Stand at a stall and press \`E\`. What you eat counts as food, a human souvenir calms suspicion, and flowers are for giving away: press \`E\` near somebody. They will not forget it, although they may name the plant.

## In the run
Stand under the arch before the whistle and press \`E\`. ${RUNNERS} others run with you, once round and back. Nobody finds it odd that you are running, which is rare. The first three get a medal and money, and everybody up to the tenth gets a ribbon. Saving your [[body|breath]] at the start helps.

Streets are closed while something is on, and drivers find another way. Standing in a crowd that looks at something else is a good way of not being looked at.`,
  {
    pic: 'parade',
    covers: ['market', 'parade', 'marathon']
      .flatMap((k) => ['story:' + k, 'said:' + k])
      .concat(Object.keys(FEST).map((k) => 'event:' + k)),
    see: ['stadium', 'phone', 'customs', 'listening'],
    facts: [
      ['First in the run', money(medal(1).cash)],
      ['Second', money(medal(2).cash)],
      ['Third', money(medal(3).cash)],
      ['Flowers', money(STALLS.find((s) => s.gift).price)],
    ],
  },
);
add(
  'city',
  'stadium',
  'Sunbreak Field',
  'Football: one ball, fourteen residents, and rules that nobody has read to the end.',
  `
East of the [[plaza]] stands the stadium. On match days ${SIDES[0].name} play ${SIDES[1].name} there, and the seats fill up with people who have come in the right colour. The gates are open, the seats are free, and it is one of the few places where shouting is a [[customs|custom]].

- The match lasts about four minutes, with a pause in the middle, in which everybody stands up because the others do.
- The board shows the score. The players are honest and rather good. The referee is honest.
- During a match the grass belongs to the players. Walking onto it is noticed by the whole stadium at once.
- When nobody is playing, there is often a ball on the grass. Walk into it to push it, run to kick it.`,
  {
    pic: 'stadium',
    covers: ['use:stadium', 'offence:pitch', 'story:match', 'said:match'],
    see: ['events', 'games', 'plaza'],
  },
);
add(
  'city',
  'seasons',
  'Seasons',
  'Summer, autumn, winter, spring, and a plough.',
  `
A year in the city has ${YEAR} days, ${LENGTH} for each season. A new world begins in summer. The residents consider winter a technical fault, and report it every time.

- **Autumn**: the trees turn yellow, orange and red, each in its own time, and then drop everything.
- **Winter**: bare branches, short days, and snow instead of rain. It stays on roofs, cars, lawns and pavements. Traffic wears dark tracks into the streets, the tracks turn to slush, and slush melts.
- **Spring**: blossom first, then pale new leaves.
- **Summer**: as you know it.

## In the snow
Streets are slippery: brake early and steer gently. A yellow truck with a blade and amber lamps clears the lanes, and the streets behind it are easier to drive on. Everybody wears a coat and a woolly hat, and drivers go slowly.

You leave footprints, and so do they. In a blizzard nobody sees far, which is useful. Look down at the snow and press \`E\` to make a snowball, then [[throwing|throw]] it. It hurts nobody. It is still not considered polite.

The snowmen in the parks are built by residents. They have been told that humans look like this.`,
  {
    pic: 'winter',
    covers: ['weather:snow', 'weather:blizzard', 'story:season', 'said:season'],
    see: ['weather', 'driving', 'throwing', 'time'],
    facts: [
      ['A year', YEAR + ' days'],
      ['Each season', LENGTH + ' days'],
      ['Snow lies', 'in winter'],
    ],
  },
);
add(
  'city',
  'changes',
  'A city that changes',
  'Shops close, houses grow, and the posters are never the same twice.',
  `
Nothing here stays as it was. The residents have read that human cities were never finished, and have taken it as an instruction. You notice it best if you come back to a street after a few days.

## Shops
A small shop keeps its lease for ${LEASE} days. For its last days everything must go: red banners hang in the windows. Then the windows are papered over from the inside and a note on the door says what comes next. ${EMPTY} days later there are flags, a new name and other goods. The staff are the same people as before, in new aprons. A shop that is [[business|your own]] never closes.

## Building sites
Offices, factories, warehouses, hotels, gyms, theatres and clothes shops are sometimes pulled down and built again, a little higher.

- First there is a fence, a digger and a heap of earth.
- Then the frame grows by a storey a day, or faster if the house is tall. A tower crane turns above it from 7 in the morning until 6.
- At last the walls close behind scaffolding, and the new house gets its name.

The gate is open and the stairs go all the way up. The view is good and nobody looks for you up there. While the builders are at work, though, only somebody in a [[outfits|hi-vis vest]] belongs on the site.

## Posters
Fences, bus shelters, pillars and boards on roofs show films, warnings from the Mayor, products and what is [[events|on]] tomorrow. They are replaced every few days. They are also the quickest way to learn what the residents believe about you.

The [[paper]] writes about all of it.`,
  {
    pic: 'site',
    covers: [
      'use:site',
      'use:vacant',
      'offence:site',
      ...['closing', 'opening', 'works', 'topping'].flatMap((k) => ['story:' + k, 'said:' + k]),
    ],
    see: ['business', 'supply', 'events', 'paper'],
    facts: [
      ['A lease', LEASE + ' days'],
      ['Empty between two shops', EMPTY + ' days'],
      ['Work begins', '7:00 AM'],
      ['Going in', 'needs a vest while they work'],
    ],
  },
);
add(
  'city',
  'bends',
  'Crooked streets',
  'Hardly a street runs straight, some cut across, and some go round in a circle.',
  `
The residents built this city from photographs of human ones. Many of the photographs were taken at an angle, and they copied that too.

- **Bends.** Avenues lean and curve, and hardly two blocks have the same shape. On a long street you cannot see to its end, and neither can a [[wardens|warden]].
- **Boulevards** cut across a block from corner to corner, with a row of trees in the middle. Five or six streets meet at their ends. Coming out of one, drivers wait until the crossing is clear. People cross at both ends and in the middle.
- **Roundabouts** have no signals. Whoever is already going round goes first. In the middle stands a tree, a clock, a fountain or an obelisk; the residents are not sure what belongs there, so they tried everything.

A boulevard is a good shortcut in a chase, because a [[police-car]] prefers proper corners. Shots and lines of sight follow what you see.`,
  { pic: 'bends', see: ['strips', 'districts', 'police-car'] },
);
add(
  'city',
  'skyway',
  'The Skyway',
  'A road above the road, for residents who are late in a straight line.',
  `
Above some of the streets from west to east runs a highway on pillars: two lanes each way and no traffic lights. The **Sunbreak Skyway** is the first one, just south of the embassy's hill, and there are more far to the north and south. The map shows them in orange.

## Getting up and down
- Every ${EVERY} blocks an avenue has **ramps**. Blue signs at the foot say which one goes east and which west; red ones say no entry.
- Up there, signs over the road name the **next exit**, and so do the words beside the radar.
- Keep to the right to leave. The left lane is for those in a hurry.

## Up there
- People drive at ${kmh(CRUISE[0])} to ${kmh(CRUISE[1])}, more than twice as fast as below, and change lanes to pass.
- On foot it is allowed, but not wise. There is no pavement, and the walls are low enough to fall over.
- In a chase it cuts both ways: wardens below cannot reach you, but police cars will come along the highway.

## Underneath
The ground below the ramps belongs to whoever found a use for it: a yard with food carts and strings of lights, a basketball hoop, a garden, and a corner for cars that nobody has asked about. The pillars have been painted, and it stays dry there when it rains.

The residents have understood that humans build highways to look down on places they do not want to visit.`,
  { pic: 'skyway', covers: ['road:highway'], see: ['districts', 'driving', 'slopes'] },
);
add(
  'city',
  'slopes',
  'Ups and downs',
  'The city was meant to be flat. The ground had other ideas.',
  `
Between the rivers the streets climb and dip. From the top of a rise you see over the roofs of the next blocks; at the bottom somebody can wait for you unseen.

- **Crossings** are level, and the street climbs evenly from one to the next.
- **Houses** stand level, on terraces of their own. Where the street beside a house falls away, a stone base makes up for it, and steps lead up or down to the door.
- **On wheels** you feel it: uphill takes speed away, downhill adds some. That goes for [[driving|cars]], [[bikes|bicycles]] and [[motorbikes]].
- **Beside the rivers**, around the [[subway]] and at the great buildings, the ground is level.

The steepest streets climb about nine metres in a hundred. The residents call this an excellent view and stop halfway to have it.`,
  { pic: 'slopes', see: ['bends', 'districts'] },
);
add(
  'city',
  'weather',
  'Weather',
  'It does what it wants. You cannot change it, and neither can they.',
  `
Clear skies turn to clouds, clouds to rain or a storm, and sometimes fog rolls in from the river. Every change is announced by the sky before it arrives.

- **Rain** makes streets wet: puddles mirror the lights and cars slide. Residents hurry indoors.
- **Storms** bring lightning and thunder. Count the seconds.
- **Fog** hides you. Residents, wardens and cameras see much less far, and so do you.
- **Clear nights** are when [[fold|strange things]] happen.
- In **winter** all of this comes down as snow: see [[seasons]].

Bad weather is good weather for a [[b-bank|bank]].`,
  {
    pic: 'weather',
    covers: Object.keys(WEATHER)
      .filter((k) => !['snow', 'blizzard'].includes(k))
      .map((k) => 'weather:' + k),
    facts: Object.values(WEATHER)
      .map((w) => [w.name, Math.round(w.span[0] / 60) + ' to ' + Math.round(w.span[1] / 60) + ' min'])
      .map(([a, b]) => [a, b.replace('1 to 2', '1 to 2')]),
    see: ['time', 'suspicion', 'driving'],
  },
);
add(
  'city',
  'time',
  'Day and night',
  'A minute passes every second.',
  `
Shops open and close, people go home, lamps and neon signs come on at dusk. The button with the clock skips to the next part of the day.

Mist lies in the streets at dawn. Around six in the evening everything is golden for a while.

- **Morning**: bakeries first, then offices
- **Noon**: [[mayor|the speech]]
- **Afternoon**: between three and six, sometimes, [[management|a visitor]]
- **Night**: few witnesses, closed doors`,
  { see: ['opening', 'weather'] },
);
add(
  'city',
  'fires',
  'Fires',
  'A bakery forgets the bread, or somebody blows up a wall. Then it burns.',
  `
Fires start by themselves now and then, most of all where there is an oven, and often after an [[charges|explosion]]. Flames come out of the windows, smoke rises above the roofs, and the street comes to watch.

## The brigade
A [[v-fire|fire engine]] comes with the siren on. Four firefighters climb out, take their places and spray until it is out. It takes them a minute or two. They thank whoever helps.

## Helping
Press \`E\` at a **hydrant** on the pavement to take the hose. Hold the mouse button and aim at the windows that burn, a little above them from further off. \`E\` at the hydrant puts it back. Your clothes do not matter: anybody holding a hose looks as if they should.

## Somebody inside
Sometimes a resident cannot find the way out. You hear about it in the street. Go in, press \`E\` beside them and lead them to the door. Smoke and heat hurt, so do not stay long. Nobody you save will ever be against you, and their family hears of it.

## Afterwards
Fire never brings down a wall. It breaks windows, leaves soot, and burns what the shop had to sell, so the shelves are [[supply|empty]] until a van comes. The next morning it is in [[paper|the paper]].`,
  { pic: 'fires', see: ['b-fire', 'v-fire', 'friends', 'paper', 'death'] },
);
add(
  'city',
  'scenes',
  'Things that happen in the street',
  'Nobody planned it. Several people are now standing around it.',
  `
Every minute or two something happens near you, and the passers-by get drawn into it. A purple mark on the map shows where. Walk up and press \`E\`.

${Object.values(SCENES)
  .map((S) => '- ' + S.name)
  .join('\n')}

## What you can do
- **Help.** They thank you, often with money, and think better of you. The newspaper may mention it.
- Say what **one of them would say**. It solves nothing, and nobody has ever looked more at home. That calms suspicion the most.
- **Make it worse**, by saying what a human would. They notice.
- **Do nothing.** After a while they settle it among themselves.

## Catching whoever took the bag
Run after them and press \`E\` when you are close. They give it back at once, and are proud of having been chased. There is no need to hit anybody, and those who see it will not understand it either. Then bring the bag to its owner. You could also keep it. They would believe you.

## Showing the way
Look at the radar or at the map of your [[phone]] before you answer. They will go wherever you point.`,
  {
    pic: 'scenes',
    covers: Object.keys(SCENES).map((k) => 'scene:' + k),
    see: ['phone', 'favours', 'residents', 'suspicion'],
  },
);
add(
  'city',
  'caper',
  'Robbing a bank with a plan',
  'Without a plan it is only a very rude visit.',
  `
Open **Plans** on your [[phone]]. Choose a bank that still has its money, look it over, choose a way in and two people to help, and tell everybody to get into position. A vault can always be opened without any of this. It is slower, louder, and pays less.

## Look it over
${Object.values(SIGHTS)
  .map((s) => '- **' + s.name + '.** ' + s.find)
  .join('\n')}

Looking is not forbidden. The bank is open to everybody until its door shuts.

## The way in
${Object.values(WAYS)
  .map((w) => '- **' + w.name + '** (' + w.time + ' seconds). ' + w.text)
  .join('\n')}

## Who comes along
${Object.values(CREW)
  .map(
    (c) => '- **' + c.name + '**, ' + c.role.toLowerCase() + '. ' + c.text + ' Takes ' + Math.round(c.cut * 100) + '%.',
  )
  .join('\n')}

## Out again
The time runs from the moment you touch the vault. Leave with the money, get into a car, and drive to where everybody meets. If the van is there, it is meant for you. Lose the wardens first: nobody waits for somebody with company.

The buyers pay more than the money is worth. Nobody knows why, and nobody asks. There are three stars: one if nobody came after you, one if you were in time, one if the vault is empty. Each makes them pay a little more. Afterwards everybody lies low for ${REST_CAPER} hours.

If you are caught on the way, the others get away without you, and what you carried is gone.`,
  {
    pic: 'heist',
    covers: [...Object.keys(CREW).map((k) => 'crew:' + k), ...Object.keys(WAYS).map((k) => 'way:' + k)],
    see: ['phone', 'money', 'weapons'],
  },
);
add(
  'city',
  'business',
  'Owning a shop',
  'They keep asking who is in charge. It might as well be you.',
  `
Some shops have a red board beside the door: for sale. Press \`E\` at it, or open **Shops** on your [[phone]] to see which ones are near. The safe pays too, so you do not have to walk around with the money.

${Object.entries(TRADES)
  .map(([u, t]) => '- **' + USES[u].label + '**, ' + money(t.price) + '. ' + t.perk)
  .join('\n')}

## A day in business
Every hour while the shop is open and [[neighbours|somebody has come to work]], things are sold and wages paid. What is left waits in the till until you fetch it at the board. If the ${KEY.cafe.toLowerCase()} is in hospital, a café sells nothing that day.

## Something to sell
[[supply|The vans]] no longer come by themselves. **Order** a load on the phone, and it is there ${WAITS} hours later. Or **fetch it yourself** for half: drive a van, a truck or a pickup to the place on your map, stop beside it, press \`F\`, and do the same at your shop.

## Prices and stars
Cheap brings many people and little money, dear the other way round, and people remember it. Empty shelves cost stars. More stars bring more people.

## To spend it on
${Object.values(EXTRAS)
  .map((x) => '- **' + x.name + '**, ' + money(x.price) + '. ' + x.text)
  .join('\n')}

## Good to know
- Now and then the staff have a question for you. If nobody answers by the next morning, they decide themselves, and not well.
- Owners may be inside after closing time.
- A [[fires|fire]] burns the stock, not the shop.
- You can own ${LIMIT} shops. In a new world they are gone.`,
  {
    pic: 'business',
    covers: [...Object.keys(TRADES).map((k) => 'trade:' + k), ...Object.keys(EXTRAS).map((k) => 'extra:' + k)],
    see: ['money', 'supply', 'phone', 'jobs'],
  },
);
add(
  'city',
  'games',
  'Games and sports',
  'They have watched us play for years, and still ask who told us to.',
  `
Four things to do that are of no use at all, which is what makes them so convincing: whoever has played is suspected a little less. **Games** on your [[phone]] shows the nearest of each, the way there, and your records.

## Races
A yellow board at the kerb, with chequers. Stop on the road beside it in a car and press \`F\`; at the board itself, \`E\` tells you what it is about. You start at the back. Drive once round, through every gate, with the city's ordinary traffic in the way. The way is on the small map and in arrows on the road.

${Object.values(EVENTS)
  .map(
    (e) =>
      '- **' +
      e.name +
      '**: ' +
      (e.fee ? money(e.fee) + ' to enter' : 'free') +
      ', ' +
      e.rivals.length +
      ' others, up to ' +
      kmh(e.top) +
      '. The first gets ' +
      money(e.prize[0]) +
      ', the second ' +
      money(e.prize[1]) +
      ', the third ' +
      money(e.prize[2]) +
      '.',
  )
  .join('\n')}

Getting out means giving up, and so does being caught. A car with a better engine and tires from a [[garage]] helps more than nerve. Whoever wins is in the [[paper]].

## Basketball
On any [[strips|court]]. Stand in front of the ring, press \`E\`, and choose. Hold the button and let go in the green part of the meter, facing the ring.

- **One minute**: ${value(1)} points from near, ${value(9)} from ${THREE_FROM} metres and farther, and one more for each after two in a row.
- **${WORD}**: against a resident. If one of you scores, the other has to do the same from the same place, or gets a letter. Whoever has all ${WORD.length} is human, and has lost. There are ${money(STAKE)} for the winner.

## Fishing
From the jetties in the [[valley|river valleys]]. See [[fishing]].

## Arcade machines
In every [[b-arcade|arcade]], for ${money(COIN)} a game. The arrows play.

${Object.values(MACHINES)
  .map((m) => '- **' + m.name + '**. ' + m.how)
  .join('\n')}

Each has a list of the best. The house pays ${money(PURSE)}, once for each machine, to whoever gets past the first name on it.`,
  {
    pic: 'games',
    covers: [
      ...Object.keys(EVENTS).map((k) => 'race:' + k),
      ...Object.keys(MACHINES).map((k) => 'machine:' + k),
      'story:race',
      'said:race',
    ],
    see: ['fishing', 'garage', 'strips', 'b-arcade'],
  },
);
add(
  'city',
  'fishing',
  'Fishing',
  'You sit at the water until something makes a mistake.',
  `
Jetties stand in the [[valley|river valleys]], with rods in a rack and a cool box that buys by weight. \`E\` takes a rod and puts it back.

1. Turn to the water. Hold the button, and let go to cast.
2. Watch the float. When it only nods, wait. When it goes under, hold.
3. Hold to reel, and let go when the line pulls hard: past the green part it snaps soon. Let go for too long, and whatever it was swims off.

More bites in the rain, and at dawn and dusk.

${Object.values(FISH)
  .filter((f) => f.often >= 2)
  .map(
    (f) =>
      '- **' +
      f.name +
      '**' +
      (f.whole ? ', ' + money(f.whole) : ', up to ' + f.kilos[1] + ' kg, ' + money(f.price) + ' a kilo') +
      (f.when ? '. Only ' + { rain: 'in the rain', night: 'at night', dusk: 'at dawn and dusk' }[f.when] : '') +
      '.',
  )
  .join('\n')}

People say that there is something golden in there, and something that is not a fish.`,
  { pic: 'fishing', covers: Object.keys(FISH).map((k) => 'fish:' + k), see: ['games', 'valley', 'phone'] },
);
add(
  'city',
  'phone',
  'Your phone',
  'A small window that everybody looks into, so as not to look at each other.',
  `
Press \`N\` or the button at the top. The city goes on while you hold it, so do not read it in the middle of a road. \`N\` puts it away again.

- **Blink**: what the residents have seen today, with their eyes. See [[blink]].
- **People**: everybody who has ever spoken to you, where they are at this minute, and the way there. Who likes you may have a favour for you on the phone. A friend can tell others how ordinary you are, once a day, and suspicion drops by ${VOUCH}.
- **Map**: drag to move it, click a place, and the phone finds the way along the streets. The way is drawn on the small map as well.
- **Camera**, **Paper** and **Notebook**: the ones you know.`,
  { pic: 'phone', see: ['blink', 'residents', 'paper', 'camera'] },
);
add(
  'city',
  'blink',
  'Blink',
  'Everybody posts. Nobody knows what for. Everybody posts about that, too.',
  `
Residents write down what being human was like today. When something happens, whoever stood there writes about it, and at a chase or an explosion somebody **films** it. If the film is about you, you see yourself as they do.

## Posting
Take a picture with the camera and post it, up to ${DAILY_POSTS} a day. You choose one of three captions. One sounds exactly like them, and calms suspicion. One is harmless. One is what a human would really write: very many look at it, few of them follow you, and some of them wonder.

## Followers
Good pictures with good captions bring followers. The makers of Blink send a present for ${GIFTS.map((g) => g[0]).join(', ')} of them: ${GIFTS.map((g) => '$' + g[1]).join(', ')}.`,
  { pic: 'phone', covers: Object.keys(SAID).map((k) => 'said:' + k), see: ['phone', 'paper'] },
);
add(
  'city',
  'paper',
  'The Daily Sunbreak',
  'All the news they could carry.',
  `
There is a news stand on many corners. Press \`E\` there to read the paper. It is free: they are not sure what the slot is for.

It comes out at **${PRESS}:00** and tells what really happened the day before. That includes whatever you did. If something cannot wait, there is an **extra** about ${Math.round(EXTRA * 60)} minutes later. The board beside the stand shows the headline.

## What they write about
${Object.values(STORIES)
  .map((s) => '- ' + s.name)
  .join('\n')}

On a quiet day it is about raffles, ducks and who does not speak to whom. The names are real, and so are the grudges.

## Photographs
If you were looking when a fire broke out or something exploded, there is a picture on the front page. Nobody knows who their photographer is.

## What it is good for
Somebody with a newspaper looks like somebody with a newspaper: each new edition you read lowers [[suspicion]] a little. The paper also tells you which shop has run out, and one of the small advertisements is a [[favours|favour]] you can take.`,
  {
    pic: 'paper',
    covers: Object.keys(STORIES).map((k) => 'story:' + k),
    see: ['fires', 'favours', 'gossip', 'weather'],
  },
);
add(
  'city',
  'money',
  'Money',
  'Cash is what you carry. The safe is what you keep.',
  `
Wardens who catch you take your cash. What is in the safe at [[embassy|the embassy]] is yours for good, even in a new city.

## How to get some
- Rob a [[b-bank|bank]]: the most, and the most trouble
- Work [[jobs|a shift]]: a little, and it calms people
- [[governing|Govern]] with a firm hand

## What to spend it on
Weapons, [[outfits|clothes and papers]], and improvements of the embassy.`,
  { covers: ['offence:steal', 'offence:vault'], see: ['b-bank', 'embassy', 'jobs'] },
);
add(
  'city',
  'animals',
  'Dogs and pigeons',
  'The dogs have six legs. The pigeons are pigeons, as far as anybody knows.',
  `
Residents walk dogs because humans did. The dogs do not mind.

Pigeons gather in parks and on corners. Run at them and they clatter off, circle, and land again. Residents thank them: they report upward. See [[customs]].`,
  { pic: 'pigeons', see: ['customs', 'residents'] },
);

// ---------- Secrets ----------
add(
  'secrets',
  'endings',
  'The two endings',
  'What the ships will hear.',
  MISSIONS.at(-1)
    .choices.map((c) => '## ' + c.text + '\n' + c.end)
    .join('\n\n') + '\n\nEither way the city goes on, and so do you.',
  { spoiler: true, see: ['m-signal', 'missions'] },
);
add(
  'secrets',
  'management',
  'Upper Management',
  'A Bob. A hundred and ten metres of him.',
  `
Between three and six in the afternoon he sometimes walks through the city, in the middle of the streets, one careful foot after another. He never comes near your hill.

When he stands still, go to one of his feet and press \`E\`. Climb with \`W\`, and hold \`Space\` when he notices you. On his hat, you steer. Click stamps.

After the first ride, \`H\` calls him.`,
  { pic: 'management', spoiler: true, covers: ['vehicle:giant'], see: ['bob', 'time'] },
);
add(
  'secrets',
  'fold',
  'The folded city',
  'On some nights the street in front of you goes up, and over your head.',
  `
Between ten in the evening and three in the morning, away from the embassy, the city is put away: loudspeakers announce it, and the streets curl up until they close over your head. You have to be outdoors and on foot.

While it is folded you weigh next to nothing. Walk on, and you go all the way round; hold \`Space\`, and you float across to the houses above, where down is the other way.

Seven golden birds fly in the middle. Bring them all back and you can fold the city yourself, with \`O\`.`,
  { pic: 'fold', spoiler: true, see: ['time', 'skyline'] },
);
add(
  'secrets',
  'mothership',
  'The mothership',
  'It hangs above the clouds. Everybody knows. Nobody looks up.',
  `
Take [[ship|your ship]] straight up. Shoot the shield emitters around the rim until the hatch opens, fly into the tunnel, mind the gates, and find the reactor.

Then leave. Quickly. The fire is faster than it looks at first.

Your best time is remembered, and so is the ship, which gets a new coat of paint.`,
  { pic: 'mothership', spoiler: true, see: ['ship', 'skyline'] },
);

// Articles that have no picture of their own borrow one.
const BORROW = {
  sniper: 'gear',
  premise: 'residents',
  'first-day': 'plaza',
  controls: 'v-sedan',
  app: 'city',
  death: 'b-hospital',
  missions: 'b-library',
  'm-words': 'residents',
  'm-watching': 'b-cafe',
  'm-manners': 'b-restaurant',
  'm-mimic': 'plaza',
  'm-permit': 'hall',
  'm-speech': 'mayor',
  'm-smalltalk': 'residents',
  'm-truck': 'crew',
  'm-form': 'hall',
  'm-signal': 'city',
  team: 'squad',
  customs: 'residents',
  mimic: 'plaza',
  gossip: 'residents',
  hiding: 'b-warehouse',
  roofs: 'city',
  opening: 'b-hotel',
  districts: 'city',
  skyline: 'city',
  boats: 'valley',
  driving: 'valley',
  wagon: 'v-truck',
  bazooka: 'explosion',
  camera: 'plaza',
  'command-view': 'squad',
  wounded: 'trooper',
  shield: 'base',
  governing: 'hall',
  time: 'city',
  money: 'b-bank',
  endings: 'mothership',
  suspicion: 'warden',
  jobs: 'b-cafe',
};
for (const a of L)
  a.pic =
    BORROW[a.id] || a.pic || (a.id.startsWith('m-') ? 'b-' + MISSIONS.find((m) => 'm-' + m.id === a.id).use : null);
export const ARTICLES = L;
export const byId = Object.fromEntries(L.map((a) => [a.id, a]));
// The articles of a shelf. Those that belong to another article (each mission, each leader) are listed too, but after the rest.
export const onShelf = (id) => L.filter((a) => a.shelf === id);
// Text without its marks, for searching and for the short lines in lists.
export const plain = (s) =>
  s
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, (m, id) => byId[id]?.name || id)
    .replace(/[*`]|^#+ |^- |^\d+\. /gm, '');
// Best matches first: the name counts most, then the lead, then the text.
export function find(q, list = L) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return list
    .map((a) => {
      const n = a.name.toLowerCase(),
        l = plain(a.lead).toLowerCase(),
        b = (a.text ||= plain(a.body).toLowerCase() + ' ' + a.facts.flat().join(' ').toLowerCase());
      let s = 0;
      for (const w of words) {
        const k = n === w ? 12 : n.startsWith(w) ? 9 : n.includes(w) ? 6 : l.includes(w) ? 3 : b.includes(w) ? 1 : 0;
        if (!k) return null;
        s += k;
      }
      return { a, s };
    })
    .filter(Boolean)
    .sort((x, y) => y.s - x.s)
    .map((r) => r.a);
}
// Links in an article: every id that [[…]] or `see` points to.
export const links = (a) => [
  ...new Set([...(a.lead + a.body).matchAll(/\[\[([^\]|]+)/g)].map((m) => m[1]).concat(a.see)),
];
