// Blink, where the residents show each other what they have seen. Most of it is about being human. Some of it is about the player.
// Pure: SAID (what witnesses post, per kind of news), DAILY (what fills the rest), handle(), feed(), liked(), CAPTIONS, captions(), reach(), won(), GIFTS. The phone (phone.js) shows it.

export const EVERY = 0.35,
  OLD = 26,
  SHOWN = 40; // hours between two everyday posts; hours until a post is forgotten; how many are listed
// text: {place}, {n}, {who} and {line} are filled in. talk: what others write below it.
export const SAID = {
  won: {
    w: 20,
    text: [
      'New people in charge. They asked me what I need. I said a stapler. I have a stapler now.',
      'The war is over and I still have the same chair. Best outcome.',
    ],
    talk: ['Do we clap?', 'I have clapped.', 'Who do I give my form to now?'],
  },
  match: {
    w: 6,
    text: [
      '{Result}! I shouted a word. I think it was the right word.',
      '{Result} at Sunbreak Field. I have a scarf now. I did not have one this morning.',
    ],
    talk: ['Which one was the ball?', 'I sat behind somebody tall. It sounded good.', 'Did they give the ball back?'],
  },
  parade: {
    w: 6,
    text: [
      'There is a KETTLE driving past {place}. I repeat. A kettle.',
      'A very big human floated past {place}. It smiled the whole time. I have so many questions.',
    ],
    talk: [
      'Do they really get that big?',
      'I walked behind them for an hour. I live on the other side of town now.',
      'The drum went through me. I liked it.',
    ],
  },
  marathon: {
    w: 5,
    text: [
      '{N} people ran past {place}. I looked behind them. NOTHING.',
      'I handed a runner some water and they threw it over their own head. Rude, but fast.',
    ],
    talk: [
      'What were they late for?',
      'They came back? All of them?',
      'My cousin took the subway and won. They were not pleased.',
    ],
  },
  closing: {
    w: 3,
    text: [
      'They have closed at {place}. I pressed my face against the paper in the window. The paper won.',
      'Everything must go, said the sign at {place}. And then everything went.',
    ],
    talk: [
      'Another shop has shut. I am trying not to take it personally.',
      'They put paper in the windows. It is quite a good read.',
    ],
  },
  opening: {
    w: 4,
    text: [
      '{place} is new! I was the first in, and the first to be asked to wait outside until nine.',
      'Been to {place}. It smells of paint and hope.',
    ],
    talk: [
      'There is a new shop. I have already decided to be a regular.',
      'The new place is lovely. I cannot say what they sell.',
    ],
  },
  works: {
    w: 3,
    text: ['They are building at our corner. I have waved at the crane. It turned away.'],
    talk: [
      'A floor a day, they say. I do one floor a day too, but only by stairs.',
      'I miss the old house. I do not remember it, but I miss it.',
    ],
  },
  topping: {
    w: 4,
    text: ['{place} is finished! {n} floors. I counted twice, once in each direction.'],
    talk: ['The crane has gone. I did not get to say goodbye.'],
  },
  season: {
    w: 5,
    text: [
      'A new season! I have changed my curtains, my coat and my opinion about soup.',
      'A new season already. Where does the year go? I am really asking. Is there a place?',
    ],
    talk: [
      'The trees did it without being told.',
      'I like this one. It has the best sounds.',
      'My neighbour says last year was better. We have had only one.',
    ],
  },
  market: {
    w: 4,
    text: [
      'Market near {place}! I bought bread that has holes in it ON PURPOSE.',
      'You can touch the fruit at the market near {place}. Then they look at you and you have to buy it.',
    ],
    talk: [
      'Is the curly bread broken?',
      'I got a human souvenir. It has a handle. That is all I know.',
      'I went for one apple and I have a cheese.',
    ],
  },
  race: {
    w: 6,
    text: [
      '{Race}, {time}! I stood at a gate and was wind for a moment.',
      'Several cars passed me very quickly and then passed me again. I think they were lost.',
    ],
    talk: [
      'Where did they have to be?',
      'I would have taken the subway.',
      'They all came back. That is the main thing.',
    ],
  },
  owner: {
    w: 6,
    text: [
      '{Place} has a new owner. I went in to have a look at them, and came out with a bag.',
      'My shop, {place}, is somebody else’s shop now. I still go there. That is loyalty.',
    ],
    talk: [
      'Do they know about the door?',
      'I hope they keep the smell.',
      'Is it for sale again tomorrow? I would like to be next.',
    ],
  },
  war: {
    w: 18,
    text: [
      'Soldiers in my street. One of them said excuse me. I am excusing them until further notice.',
      'There is a war on. I have put out an extra chair.',
    ],
    talk: [
      'Is it on all day?',
      'They count to ten on their hands and stop. Suspicious.',
      'I am staying in. I was already in.',
    ],
  },
  fire: {
    w: 10,
    text: [
      '{Place} is warmer than usual. Everybody is standing outside to look at it.',
      'Fire at {place}!! I have brought marshmallows. I was told that this is what they are for.',
      '{Place} is making its own clouds.',
    ],
    talk: [
      'Is it meant to do that?',
      'Beautiful. Is there a second one?',
      'My aunt works there. She says it is the good kind of smoke. There is no good kind.',
      'Somebody should pour something on it.',
    ],
  },
  blast: {
    w: 9,
    text: [
      'Loud noise near {place}. I have dropped my soup in solidarity.',
      'Part of {place} went past me just now. It was in a hurry.',
      'Did anybody else hear {place}?',
    ],
    talk: [
      'I heard it with both ears.',
      'It is in the street now. The wall. All of it.',
      'Can I keep a brick?',
      'The Housekeepers will be so cross.',
    ],
  },
  robbery: {
    w: 9,
    text: [
      'Somebody has taken the money from {place}. All of it. They did not even fill in the slip.',
      'I was in the queue at {place}. The queue is gone. So is what we queued for.',
    ],
    talk: [
      'Is that not what a bank is for?',
      'They had very calm shoes.',
      'I would have asked for a receipt.',
      'I keep mine in a boot. In THE boot. I should not have written that.',
    ],
  },
  giant: {
    w: 8,
    text: [
      'He is so TALL. He waved. I waved. My hat is gone.',
      'Upper Management walked over my house. I am honoured. I am also under a table.',
    ],
    talk: ['Is this about my report?', 'He has six very clean shoes.', 'I stood up straight for an hour.'],
  },
  sketch: {
    w: 7,
    text: [
      'There is a drawing on every lamp post near {place}. I have practised the expression.',
      'They asked me what I saw. I said “a person”. They wrote it down!',
    ],
    talk: ['Is it you?', 'I hope not. I have plans.', 'The antennas are not right.'],
  },
  cold: {
    w: 4,
    text: [
      'They are taking down the drawings. The lamp posts look so empty now.',
      'Case closed! Nobody did it, then. What a relief.',
    ],
    talk: ['May I keep mine?', 'I had just learned the face.'],
  },
  chase: {
    w: 7,
    text: [
      'Somebody ran past {place}, and eight wardens ran past after them. I think they are training for something.',
      'Running!! At {place}!! On a weekday!!',
      'A person was in a hurry near {place}. I have reported the hurry.',
    ],
    talk: [
      'Where were they going?',
      'Away, I think.',
      'I saw them too. Medium. With a face.',
      'I would also run if eight people ran at me.',
    ],
  },
  death: {
    w: 6,
    text: [
      '{Who} was hit by a car. We are standing here with flowers. Nobody knows what the flowers do, but it helps.',
    ],
    talk: [
      'I am bringing soup.',
      'They always held the door for me. Even when I was far away.',
      'I did not know that we could.',
    ],
  },
  speech: {
    w: 4,
    text: [
      'The mayor said: “{line}” I clapped until it hurt, as instructed.',
      '“{line}” I have had this printed on a cushion.',
    ],
    talk: ['I cried. Out of one eye, but still.', 'What does it mean?', 'Do not ask what it means.'],
  },
  mended: {
    w: 4,
    text: [
      'There was a hole here. Now there is a wall here. I miss the hole.',
      'The Housekeepers have put back {n} pieces. They would not tell me of what.',
    ],
    talk: ['What hole?', 'Correct answer.', 'They missed a bit. Never mind. They did not.'],
  },
  street: {
    w: 5,
    text: [
      'Somebody HELPED somebody near {place}. I looked it up. It is allowed.',
      'A thing went wrong near {place} and then it went right again. I was there for both.',
    ],
    talk: [
      'Did they fill in a form?',
      'I am helping my neighbour right now. They have asked me to stop.',
      'With which hand?',
    ],
  },
  hurt: {
    w: 4,
    text: [
      'Somebody hit somebody near {place}. With the end of an arm!',
      'Visiting my colleague in hospital. I have brought one grape.',
    ],
    talk: ['With an ARM?', 'Is that what the knuckles are for?', 'One grape is plenty.'],
  },
};
// What fills the rest of the day. {shop} is where the writer works.
export const DAILY = [
    'Went to {shop}. Bought a thing. Said the words. Nobody noticed. Ten out of ten.',
    'Practised laughing in the mirror. The mirror did very well.',
    'Day 412 of having knees. They bend in ONE direction. One.',
    'My colleague said “how are you” and then WALKED ON. I had prepared nine pages.',
    'Ate lunch at noon. With the front of my head, as usual.',
    'I have bought a sofa. I have not yet found out how it is started.',
    'Rain again. It still comes from above. I check every time.',
    'Somebody left {shop} without buying anything. We are all being very brave about it.',
    'I said “it’s been a day” and the whole lift agreed with me. What a feeling.',
    'New shoes. That makes four. I may be overdoing it.',
    'Is it normal to have a favourite spoon? Asking for me.',
    'The pigeon by {shop} looked at me. I looked at the pigeon. We have an understanding.',
    'I tried yoga. I am now a table. Please send somebody.',
    'Reminder that you blink with BOTH.',
    'My neighbour waved. I waved. They waved. It is getting dark.',
    'Told a joke at {shop}. Explained it afterwards. Then I explained the explanation. Huge success.',
    'Working at {shop} today. I am standing behind the counter. This is the correct side, I have asked.',
    'Found out what the small pocket in trousers is for. It is for wondering about.',
    'I slept for eight hours in a row and nobody gave me a certificate.',
    'Bread is just warm beige. I love it.',
    'Tip: if somebody is sad, stand next to them and say “there”. Then say it again.',
    'I have joined a club for people who like walking. We meet on chairs.',
    'Unpopular opinion: stairs are only a slow lift.',
    'The moon is out. Do not worry, it is supposed to be.',
    'Got a haircut. All of them, in fact.',
  ],
  REPLIES = [
    'So human of you.',
    'I also have this.',
    'Saved for later. It is now later.',
    'With both hands!',
    'Where did you get that face? It suits you.',
    'I laughed at the right place, I think.',
    'Is there a class for this?',
    'This is me on Tuesdays.',
    'You make it look easy.',
    'Teach me.',
    'First.',
    'I was second.',
    'My cousin does this with only one leg.',
    'Very weekday. I like it.',
  ];
// What the player writes under a picture of their own. ok 1: just the right kind of odd. 0: fine. -1: too well observed.
export const CAPTIONS = [
  [1, 'I was here, and so was this.'],
  [1, 'Look at it. I looked at it for eleven minutes.'],
  [1, 'Seen with my own two eyes, which I have.'],
  [1, 'Outside. Very large. No complaints.'],
  [1, 'This happened in front of my face.'],
  [1, 'Weather, a street, and me behind the camera. Hello.'],
  [0, 'Nice day.'],
  [0, 'City life.'],
  [0, 'Out for a walk.'],
  [0, 'No filter.'],
  [0, 'Downtown.'],
  [-1, 'Light like this reminds me of my childhood.'],
  [-1, 'Missing home a little today.'],
  [-1, 'Funny how small you feel sometimes.'],
  [-1, 'Has anybody else noticed that everyone here blinks at once?'],
  [-1, 'Five more minutes and I would have needed a sandwich and a good cry.'],
];
export const PRAISE = [
    'WITH BOTH EYES. Inspiring.',
    'I have shown this to my supervisor.',
    'You are so good at being outside.',
    'I looked at it for twelve minutes. I win.',
    'Framed it. I had a frame.',
    'This is the most Tuesday thing I have ever seen.',
  ],
  MILD = ['Yes, that is a picture.', 'Good.', 'I also have a street.', 'Noted.'],
  DOUBT = [
    'Are you well?',
    'That is a very specific feeling. Where did you get it?',
    'I have read this three times and now I am looking out of the window.',
    'What is a childhood? Asking for everybody.',
    'A warden would like this. I have shown it to one.',
  ];
export const GIFTS = [
  [25, 60],
  [100, 200],
  [400, 600],
  [1500, 1500],
]; // followers, and what the makers of Blink send for it in dollars

const mix = (...v) => {
    let h = 2166136261;
    for (const x of v) {
      h = Math.imul(h ^ (x | 0), 16777619);
      h ^= h >>> 13;
      h = Math.imul(h, 1540483477);
    }
    return h >>> 0;
  },
  stream = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  text = (s) => {
    let h = 7;
    for (const c of String(s)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    return h;
  };
const pick = (a, r) => a[Math.floor(r() * a.length) % a.length],
  cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ''),
  TAILS = [
    'has_hands',
    '2legs',
    'real',
    'outdoors',
    'definitely',
    'with_teeth',
    'at_home',
    'blinks',
    'no1',
    'walks',
    'is_fine',
    'of_earth',
  ];
export const handle = (name) => {
  const h = mix(text(name), 5);
  return (
    '@' +
    String(name)
      .split(' ')[0]
      .toLowerCase()
      .replace(/[^a-z]/g, '') +
    '_' +
    TAILS[h % TAILS.length]
  );
};
// How many like a post after so many hours: quickly at first, then hardly any more.
export const liked = (w, age, k = 1) => (age <= 0 ? 0 : Math.round(w * 17 * k * (1 - Math.exp(-age / 2.5))));
function below(L, n, t, now, P, r, who) {
  const deck = L.slice(),
    out = [];
  let at = t;
  while (out.length < n && deck.length) {
    at += 0.04 + r() * 0.7;
    const x = deck.splice(Math.floor(r() * deck.length), 1)[0],
      p = pick(P, r);
    if (!p || p.name === who) continue;
    if (at <= now) out.push({ name: p.name, id: p.id, text: x, t: at });
  }
  return out;
}
// events: as the newspaper keeps them ([{kind, t, place, …}]). mine: pictures the player has posted. c: {now, seed, people: [{id, name, shop}]}. The same input always gives the same posts, newest first.
export function feed(events, mine, c) {
  const out = [],
    P = c.people?.length ? c.people : [{ id: null, name: 'A Resident', shop: 'the corner' }],
    now = c.now;
  for (const e of events) {
    const S = SAID[e.kind];
    if (!S || now - e.t > OLD) continue;
    const r = stream(mix(c.seed, text(e.kind), e.t * 997)),
      n = 1 + (S.w > 6 ? 1 : 0) + (e.clip ? 1 : 0),
      deck = S.text.slice(),
      o = {
        place: e.place || 'the corner',
        Place: cap(e.place || 'The corner'),
        who: e.who || 'Somebody',
        Who: e.who || 'Somebody',
        n: e.n || 'some',
        line: e.line || 'It is noon.',
      };
    for (const k of ['race', 'time', 'result']) if (e[k]) Object.assign(o, { [k]: e[k], [cap(k)]: cap(e[k]) });
    for (let i = 0; i < n && deck.length; i++) {
      const t = e.t + 0.03 + i * (0.12 + r() * 0.5),
        p = i === 0 && e.say ? { name: e.say, id: null } : pick(P, r),
        x = deck.splice(Math.floor(r() * deck.length), 1)[0];
      if (t > now) continue;
      out.push({
        key: e.kind + Math.round(e.t * 1000) + '/' + i,
        kind: e.kind,
        name: p.name,
        id: p.id,
        t,
        text: fill(x, o),
        clip: i === 0 ? e.clip || null : null,
        pic: i === 0 ? e.pic || null : null,
        likes: liked(S.w, now - t, 0.6 + r() * 0.8),
        talk: below(S.talk, 2 + (S.w > 7 ? 1 : 0), t, now, P, r, p.name),
      });
    }
  }
  for (let k = Math.floor(now / EVERY), i = 0; i < 34 && k >= 0; k--, i++) {
    const r = stream(mix(c.seed, k, 41)),
      t = (k + r() * 0.9) * EVERY,
      h = ((t % 24) + 24) % 24;
    if (t > now || (h > 0.5 && h < 6 && r() < 0.8)) continue;
    const p = pick(P, r);
    out.push({
      key: 'day' + k,
      kind: 'daily',
      name: p.name,
      id: p.id,
      t,
      text: fill(DAILY[mix(c.seed, k, 3) % DAILY.length], { shop: p.shop || 'the shop' }),
      likes: liked(1, now - t, 0.3 + r() * 1.4),
      talk: below(REPLIES, r() < 0.6 ? 1 : 2, t, now, P, r, p.name),
    });
  }
  for (const m of mine) {
    if (now - m.t > OLD * 3) continue;
    const r = stream(mix(c.seed, m.t * 997, 9)),
      L = m.ok > 0 ? PRAISE : m.ok < 0 ? DOUBT : MILD;
    out.push({
      key: 'me' + m.t,
      kind: 'mine',
      mine: true,
      name: 'You',
      id: null,
      t: m.t,
      text: m.text,
      pic: m.src,
      likes: liked(reach(m), now - m.t, 1),
      talk: below(L, m.ok ? 3 : 2, m.t, now, P, r, ''),
    });
  }
  return out.sort((a, b) => b.t - a.t).slice(0, SHOWN);
}
// How far a picture of the player's gets: by its stars, its caption, and who already looks.
export const reach = (m) =>
  (0.3 + (m.stars || 0) * 0.55 + (m.ok > 0 ? 1.2 : m.ok < 0 ? 1.6 : 0)) * (1 + Math.sqrt(m.fans || 0) / 6);
// New followers it brings, all in all. What sounds too real is looked at by many and followed by few.
export const won = (m) => Math.round(reach(m) * (m.ok > 0 ? 9 : m.ok < 0 ? 1.5 : 4));
// Three captions to choose from: one of each kind, in any order.
export function captions(n) {
  const r = stream(mix(n, 77)),
    L = [1, 0, -1].map((k) =>
      pick(
        CAPTIONS.filter((c) => c[0] === k),
        r,
      ),
    );
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  return L.map(([ok, text]) => ({ ok, text }));
}
export const ago = (h) =>
  h < 1 / 60
    ? 'now'
    : h < 1
      ? Math.max(1, Math.round(h * 60)) + ' min'
      : h < 24
        ? Math.round(h) + ' h'
        : Math.round(h / 24) + ' d';
