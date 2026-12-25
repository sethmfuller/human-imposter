// The Daily Sunbreak: a newspaper about what really happened in the city. It comes out at six in the morning, and as an extra when something cannot wait.
// Pure: STORIES, SMALL, ADS, merge(), edition(), lines(). Paper collects what happens, takes the photograph on the front page and shows the sheet.
import * as THREE from '../vendor/three/three.module.min.js';
import { WEATHER } from '../world/storm.js';
import { GOODS } from '../people/trade.js';

// ---------- Rules (pure) ----------
export const PRESS = 6,
  EXTRA = 0.7,
  NEWS = 7,
  KEEP = 72; // the hour it comes out; hours an extra needs; how big a story must be for one; hours events are remembered
// w: how big a story is. head and text: {place}, {n}, {who}, {role}, {line} are filled in. said: what somebody who was there says.
export const STORIES = {
  closing: {
    w: 4,
    name: 'Shops that close',
    head: ['{Place} Shuts Its Door', 'Farewell To {Place}'],
    text: [
      '{Place} has sold its last thing and closed. The windows are papered over from the inside, which is how a shop says that it would like to be alone.',
    ],
    said: ['I went there every day. I never bought anything. Do you think it was that?'],
  },
  opening: {
    w: 5,
    name: 'Shops that open',
    head: ['{Place} Opens', 'New On Our Streets: {Place}'],
    text: [
      '{Place} has opened its door for the first time. The staff are the same as before, in other aprons, and say that they have always wanted to do this.',
    ],
    said: ['It was something else last week. Nobody else seems worried.'],
  },
  works: {
    w: 5,
    name: 'Building sites',
    head: ['A Hole Where {Place} Will Be', 'They Have Taken The House Away'],
    text: [
      'Where a perfectly good house stood there is now a fence, a digger and a sign. The new one will have {n} floors. The old one is said to have been full.',
    ],
    said: ['I like the crane. It is the only one here with good posture.'],
  },
  topping: {
    w: 6,
    name: 'New buildings',
    head: ['{Place} Is Finished', '{n} Floors, And A Roof On Top'],
    text: [
      'The scaffolding has come down and {place} stands, {n} floors high. Everybody involved agrees that it was easier upwards than expected.',
    ],
    said: ['From the top you can see where the other one used to be.'],
  },
  won: {
    w: 20,
    name: 'The city changes hands',
    head: ['Under New Management', 'The City Has Been Won. By Whom, We Will Ask Tomorrow'],
    text: [
      'The war is over. Those who won it are asked to form a queue at City Hall. This newspaper has always supported whoever is reading it.',
    ],
    said: ['I have practised surrendering for years. It went very well.'],
  },
  war: {
    w: 18,
    name: 'The invasion',
    head: ['It Appears We Are At War', 'Soldiers In The Streets, Please Mind The Gap'],
    text: [
      'Persons in armour have come down in a beam of light. They have the wrong number of fingers. Residents are advised to continue as normal, or as near as they can manage.',
    ],
    said: ['They looked human. I mean that as a compliment, and as a complaint.'],
  },
  fire: {
    w: 9,
    name: 'Fires',
    head: ['Flames At {Place}', '{Place} Unexpectedly Warm', 'Fire! At {Place}, Too'],
    text: [
      'A fire broke out at {place}. Onlookers agreed that it was bright, and that it was in the wrong place. The brigade, who have trained for this since they arrived, were seen to smile.',
    ],
    said: ['It was like the picture in the book, but it moved.', 'I have always wondered what the hydrants are for.'],
  },
  blast: {
    w: 8,
    name: 'Explosions',
    head: ['Loud Noise Near {Place}', 'Part Of {Place} No Longer Attached'],
    text: [
      'An explosion near {place} was heard by everybody, and seen by those who had not yet run. The cause is unknown. The effect is lying in the street.',
    ],
    said: ['First it was there, and then it was everywhere. I found that generous.'],
  },
  robbery: {
    w: 8,
    name: 'Bank robberies',
    head: ['{Place} Has Less Money Than Yesterday', 'Withdrawal At {Place} Without Any Form'],
    text: [
      'Somebody has taken money out of the vault of {place}. The staff first believed that this is what a bank is for. It was the missing signature that worried them.',
    ],
    said: ['They did not even take a number.'],
  },
  match: {
    w: 6,
    name: 'Football',
    head: ['{Result} At Sunbreak Field', 'The Ball Was Kicked. {Result}'],
    text: [
      'The match at Sunbreak Field ended {result}. {Who} had more goals than the others. Several hundred residents clapped at the right moments, and a few at the wrong ones, which has been noted.',
      'Fourteen residents and one ball met at Sunbreak Field. It ended {result}. When it was over the ball was taken away, so nobody knows why they wanted it.',
    ],
    said: [
      'I stood up when they stood up. I believe I am a fan.',
      'The one in green may use their hands. Nobody would tell me what they did to deserve it.',
    ],
  },
  parade: {
    w: 5,
    name: 'Parades',
    head: ['Band Walks Past {Place}, Does Not Stop', 'Large Balloon Seen, Meant No Harm'],
    text: [
      'A parade went past {place}. There was a band, a kettle the size of a van, and a human eight metres tall, filled with air. Children waved. When asked what was being celebrated, the band played louder.',
    ],
    said: [
      'I waved at the kettle. The kettle did not wave back, but it was busy.',
      'We walked along the whole street and then it was over. That is also how I would describe my career.',
    ],
  },
  marathon: {
    w: 5,
    name: 'The Long Run',
    head: ['{N} Residents Run, Nobody Behind Them', 'They Ran And Came Back'],
    text: [
      '{N} residents ran through the city and returned to where they had begun. Nobody had been chasing them. The organisers call this a success. The first got a medal, which is a plate that is too small to eat from.',
    ],
    said: [
      'My legs asked me to stop. I told them it was a custom.',
      'I was twenty-third! There are so many numbers before that. I beat all those after it.',
    ],
  },
  season: {
    w: 4,
    name: 'The seasons',
    head: ['{Name} Arrives, As Planned', 'It Is {Name} Now'],
    text: [
      '{Name} has begun. {text} Residents are asked to say how quickly the year goes, and to shake their heads a little.',
    ],
    said: ['I was only just getting used to the last one.'],
  },
  market: {
    w: 3,
    name: 'Street markets',
    head: ['Bread Sold Outdoors Near {Place}', 'Street Closed So That People Can Stand In It'],
    text: [
      'A market was held near {place}. There was fruit, there was soup, and there were human objects of uncertain purpose. By the afternoon most of it had changed hands, which is the idea.',
    ],
    said: ['I bought a thing. The trader did not know what it does either. We were very happy.'],
  },
  race: {
    w: 5,
    name: 'Races',
    head: ['Somebody Was Least Late', '{Race}: A Winner, And Some Others'],
    text: [
      '{Race} was won in {time}. The winner arrived where everybody had started, only sooner. The others are said to be proud and a little out of breath, although they were sitting.',
      'In {time} once round, and back to where it began. Asked why they had not simply stayed there, the drivers fell silent.',
    ],
    said: [
      'They overtook me and waved. I have waved back ever since.',
      'I was second. It is like first, with a better view.',
    ],
  },
  owner: {
    w: 5,
    name: 'A shop changes hands',
    head: ['{Place} Has A New Owner', 'Somebody Buys {Place}, Pays With Money'],
    text: [
      '{Place} has been sold. The new owner is said to have looked at the shelves, nodded, and asked what it earns. Experts call this convincing.',
      '{Place} is under new management. The staff have been told that nothing will change, and are preparing for that.',
    ],
    said: [
      'They shook my hand. Up and down, as in the drawing.',
      'I have worked there for years. I am told that I still do.',
    ],
  },
  giant: {
    w: 7,
    name: 'Upper Management',
    head: ['Upper Management Inspects The City', 'Large Shoes Seen Downtown'],
    text: [
      'Upper Management has walked through the city to see how we are doing. We are doing well. Please move your car.',
    ],
    said: ['He stepped over my house. I have never felt so considered.'],
  },
  sketch: {
    w: 7,
    name: 'The sketch',
    head: ['Have You Seen This Person?', 'Inspectors Draw A Face, Mostly'],
    text: [
      'Inspectors have asked witnesses near {place} and put together a drawing. It has a head, and several things on the head. Whoever looks like it is asked to look like it at the nearest post for wardens.',
    ],
    said: [
      'I said the nose was in the middle. They were very interested.',
      'It looks like my uncle. My uncle was with me. We are both surprised.',
    ],
  },
  cold: {
    w: 4,
    name: 'A case is closed',
    head: ['Inspectors Give Up, Sharpen Pencils', 'Unknown Person Remains Unknown'],
    text: [
      'The inspectors have closed their case. The person in the drawing has not been found, or was found and not recognised. The drawing will be shown in the museum, among the birds.',
    ],
    said: ['I shall miss that face. It hung outside my window.'],
  },
  chase: {
    w: 6,
    name: 'Chases',
    head: ['Wardens Run Through The City', 'Suspicious Person Runs, Which Is Suspicious'],
    text: [
      'Wardens followed a person with an ordinary number of heads through the streets. The person is described as medium, with eyes.',
    ],
    said: ['They ran past me. I ran too, to be polite.'],
  },
  death: {
    w: 5,
    name: 'Deaths',
    head: ['{Who} Has Stopped'],
    text: [
      '{Who}, {role}, was hit by a car, and did not get up afterwards. Those who practise being people were reminded that it includes this. The family has asked for soup.',
    ],
    said: ['We had tickets for Thursday.'],
  },
  speech: {
    w: 3,
    name: 'Speeches of the mayor',
    head: ['Mayor Speaks, Crowd Claps In Time', 'Mayor: “{line}”'],
    text: [
      'At noon the mayor addressed the city from the steps. “{line}” The crowd clapped for exactly as long as the instructions say.',
    ],
    said: ['I understood the part where we clap.'],
  },
  mended: {
    w: 3,
    name: 'Repairs',
    head: ['It Never Happened, Say Housekeepers'],
    text: [
      'The Housekeepers have put back {n} pieces of the city. We asked what had been broken. They asked what we meant. We thank them for this interview.',
    ],
    said: ['The wall is back. I had begun to like the view.'],
  },
  street: {
    w: 3,
    name: 'Small things in the street',
    head: ['Resident Helped, Reasons Unclear', 'Something Went Right Near {Place}'],
    text: ['{line}'],
    said: [
      'They did not want anything for it. I have reported that as well.',
      'I would have helped, but I was busy watching.',
    ],
  },
  hurt: {
    w: 2,
    name: 'People in hospital',
    head: ['{N} In Hospital, Being Brave About It'],
    text: [
      '{N} of us had to be taken to hospital after being hit by somebody. Visiting hours are from the first grape to the last.',
    ],
    said: ['They asked where it hurts. I had not known that I can choose.'],
  },
};
// How a story ends, by what is known about it.
const TAIL = {
  burnt: 'Nobody could put it out, so it stopped when there was nothing left that it liked.',
  out: 'The fire was put out with water, which turned out to be the right kind.',
  helped:
    'An unknown person took a hose from a hydrant and held it the right way round. The brigade would like to thank them, and to know where they learned that.',
  saved:
    'The same person, or a similar one, led {saved} out of the building. “They came IN,” said {saved}. “On purpose.”',
  hurt: '{hurt} was carried out and is in hospital, where the smoke is being removed.',
  lost: 'The person was lost in a crowd, or was one.',
  caught: 'The person was caught, counted, and taken home.',
  many: 'It happened {n} times. After the third, nobody looked up.',
};
// What fills the paper when nothing happens. {a}, {b}: residents. {ra}, {rb}: what they do. {sa}: where they work. {why}: what somebody did to somebody.
export const SMALL = [
  ['Raffle Won By {a}', '{a}, {ra} at {sa}, has won the raffle again. The prize was a ticket for the next raffle.'],
  [
    'Neighbours No Longer Speaking',
    '{a} is not speaking to {b}, who {why}. This newspaper has spoken to both, and is now also not spoken to.',
  ],
  ['Duck Seen', 'A duck was seen in the park by {a}. The duck declined to comment. More on page two, if there is one.'],
  [
    'Opinion: Hands, And Where To Put Them',
    '“Pockets,” writes {a}, {ra}. “Everybody has them and nobody says why.” We have received nine letters, all of them blank, all of them signed.',
  ],
  [
    '{sa} Queue Longest Yet',
    'Eleven people stood in line at {sa} on Tuesday. {a} said the shop had been closed at the time, and that this was not the point.',
  ],
  ['Lost And Found', 'Found: one umbrella, open. Lost: the way it closes. Ask for {a} at {sa}.'],
  ['How To Sneeze', '{a}, {ra}, will show interested residents how to sneeze this Thursday. Bring a face.'],
  [
    'Birthday',
    '{b} is one year older than last year. “I did it without help,” says {b}. {a} brought a cake and stood beside it.',
  ],
  ['Tree Grows', 'The tree outside {sa} has grown. {a} measured it against {b}, who has not.'],
  [
    'Correction',
    'Yesterday we wrote that {a} has two left feet. {a} has asked us to print that it is one of each. We regret the detail.',
  ],
  [
    'Clouds, A Review',
    '{a} has looked at the clouds and gives them three stars out of five. “Too much alike,” says {a}, “but well hung.”',
  ],
  [
    'Handshake Lasts Eleven Minutes',
    '{a} and {b} met at {sa} and shook hands. Neither knew who stops. A warden settled it.',
  ],
];
export const ADS = [
  'FOR SALE: ladder, one step fewer. Would suit a shorter wall.',
  'TO LET: room with window. View may vary.',
  'LESSONS in small talk. First sentence free.',
  'WANTED: chair. Must be able to sit.',
  'SWAP: goat for lawnmower. Again.',
  'FOUND: a left glove. Would like to meet a right one.',
  'BUTTONS bought, sold, admired.',
  'MISSING: Tuesday. Last seen after Monday.',
  'WATCHES repaired while you wait. You will know how long.',
  'TRUMPET for sale. Neighbours ask that somebody buy it.',
  'HATS. We cannot say more.',
  'CHOIR seeks person who knows when to stop.',
  'SOUP. Ask for the soup.',
  'PIANO, black and white. Will exchange for one in colour.',
];
export const SKY = {
  dry: 'The sun will be up there, doing it for all of us. Hats are optional and encouraged.',
  cloudy: 'The clouds are thinking about it. Carry an umbrella so that they see we are ready.',
  shower: 'Water, from above, in pieces. Walk quickly and say “lovely weather for ducks”.',
  storm: 'The sky will make remarks. Do not answer.',
  snow: 'White pieces of cold will come down and lie about. Do not tidy them. Make a round person of them instead.',
  blizzard: 'The sky will throw everything it has. Stay near a wall you know.',
  fog: 'It will be difficult to see. If you cannot read this, that is why.',
};
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  NUM = ['Nobody', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const stream = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (a, r) => a[Math.floor(r() * a.length)],
  cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s),
  calm = (s) =>
    s && s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s&-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : s,
  /* signs shout, newspapers do not */ extra = (o, e) => {
    for (const k of ['race', 'time', 'result']) if (e[k]) Object.assign(o, { [k]: e[k], [cap(k)]: cap(e[k]) });
    return o;
  },
  fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? o[k.toLowerCase()] ?? '');
// Events of one kind become one story, a little bigger every time. The latest one tells it; fires and robberies are told one by one.
export function merge(events) {
  const by = new Map();
  for (const e of events) {
    if (!STORIES[e.kind]) continue;
    const k = ['fire', 'robbery', 'death'].includes(e.kind) ? e.kind + (e.place || e.who) : e.kind,
      o = by.get(k);
    if (!o) by.set(k, { ...e, n: e.n || 1, score: STORIES[e.kind].w });
    else {
      const n = o.n + (e.n || 1),
        pic = e.pic || o.pic,
        say = e.say || o.say;
      by.set(k, { ...o, ...e, n, pic, say, score: Math.min(STORIES[e.kind].w + 6, o.score + 1) });
    }
  }
  for (const o of by.values()) if (o.saved || o.helped) o.score += 2;
  return [...by.values()].sort((a, b) => b.score - a.score || b.t - a.t);
}
export function tell(e, r) {
  const S = STORIES[e.kind],
    o = {
      place: calm(e.place) || 'a building',
      Place: cap(calm(e.place) || 'A building'),
      n: e.n,
      N: NUM[e.n] || e.n,
      who: e.who || 'Somebody',
      Who: e.who || 'Somebody',
      role: (e.role || 'resident').toLowerCase(),
      line: e.line || 'It is noon.',
      saved: e.saved,
      hurt: e.hurt,
    };
  extra(o, e);
  const t = [fill(pick(S.text, r), o)];
  if (e.how && TAIL[e.how]) t.push(fill(TAIL[e.how], o));
  if (e.helped) t.push(TAIL.helped);
  if (e.saved) t.push(fill(TAIL.saved, o));
  if (e.hurt) t.push(fill(TAIL.hurt, o));
  if (e.kind === 'blast' && e.n > 2) t.push(fill(TAIL.many, o));
  return {
    kind: e.kind,
    title: fill(pick(S.head, r), o),
    text: t.join(' '),
    said: e.say ? { line: pick(S.said, r), who: e.say } : null,
    pic: e.pic || null,
  };
}
// The day a paper belongs to, counted from the first morning. Before six it is still yesterday's.
export const issue = (now) => Math.floor((now - PRESS) / 24);
// events: [{kind, t, …}]. c: {now, seed, people: [{name, role, shop, foe}], lack: {shop, what} or null, sky: the kind of weather}. The same input always gives the same paper.
export function edition(events, c) {
  const no = issue(c.now),
    from = no * 24 + PRESS,
    today = merge(events.filter((e) => e.t >= from && c.now >= e.t + EXTRA)),
    extra = today.length > 0 && today[0].score >= NEWS,
    past = merge(events.filter((e) => e.t < from && e.t >= from - 24)),
    real = extra ? [...today, ...past.filter((e) => !today.some((q) => q.kind === e.kind))] : past;
  const r = stream((c.seed | 0) * 31 + no * 977 + (extra ? today.length * 13 + 1 : 0)),
    P = c.people || [],
    any = () => pick(P, r) || { name: 'A resident', role: 'Resident', shop: 'the corner' },
    stories = real.slice(0, 6).map((e) => tell(e, r)),
    deck = SMALL.slice();
  if (c.lack)
    stories.push({
      kind: 'short',
      title: 'No ' + cap(c.lack.what) + ' At ' + calm(c.lack.shop),
      text:
        calm(c.lack.shop) +
        ' has run out of ' +
        c.lack.what +
        '. The shelf is still open during the usual hours. A van is said to be on its way, or to have been.',
      said: null,
      pic: null,
    });
  while (stories.length < 6 && deck.length) {
    const [h, t] = deck.splice(Math.floor(r() * deck.length), 1)[0],
      a = any(),
      f = t.includes('{why}') ? P.filter((p) => p.foe) : null,
      q = f?.length ? pick(f, r) : a,
      b = f?.length ? { name: q.foe.name } : P.filter((p) => p !== q)[Math.floor(r() * (P.length - 1))] || any();
    if (t.includes('{why}') && !f?.length) continue;
    const o = {
      a: q.name,
      b: b.name,
      ra: (q.role || 'resident').toLowerCase(),
      sa: calm(q.shop) || 'the corner shop',
      why: q.foe?.why,
    };
    stories.push({ kind: 'small', title: fill(h, o), text: fill(t, o), said: null, pic: null });
  }
  const ads = [],
    L = ADS.slice();
  while (ads.length < 4) ads.push(L.splice(Math.floor(r() * L.length), 1)[0]);
  return {
    no,
    extra,
    date: DAYS[((no % 7) + 7) % 7] + ', as far as we know',
    key: no + (extra ? 'x' + today.length + today[0].kind : ''),
    stories,
    sky: SKY[c.sky] ? { kind: c.sky, text: SKY[c.sky] } : null,
    ads,
    true: real.length > 0,
  };
}
// Breaks a headline into lines of at most n letters.
export function lines(s, n) {
  const out = [''];
  for (const w of s.split(' ')) {
    const l = out[out.length - 1];
    if (l && l.length + w.length + 1 > n) out.push(w);
    else out[out.length - 1] = l ? l + ' ' + w : w;
  }
  return out;
}

// ---------- In the running game ----------
const KEY = 'human-imposter-paper-v1',
  $ = (id) => document.getElementById(id),
  PICS = 3,
  V = new THREE.Vector3(),
  D = new THREE.Vector3();
export class Paper {
  constructor(E) {
    this.E = E;
    this.slow = 0;
    this.due = null;
    this.wait = 0;
    this.boards = [];
    this.shown = '';
    this.read = null;
    this.heard = null;
    this.begin();
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o?.seed === E.seed() && Array.isArray(o.events)) {
        this.events = o.events.filter((e) => e && STORIES[e.kind] && Number.isFinite(e.t));
        this.read = typeof o.read === 'string' ? o.read : null;
      }
    } catch {}
  }
  begin() {
    this.events = [];
    this.read = null;
    this.shown = '';
  }
  reset() {
    this.begin();
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }
  save() {
    for (let k = 0; k < 4; k++)
      try {
        localStorage.setItem(KEY, JSON.stringify({ seed: this.E.seed(), events: this.events, read: this.read }));
        return;
      } catch {
        const e = this.events.find((e) => e.pic);
        if (e) e.pic = null;
        else return;
      }
  }
  get now() {
    return this.E.town.now;
  }
  // ---------- What happens ----------
  // x, z: where. A name for the place, and somebody from there to say something, are found here.
  log(kind, o = {}, x = this.E.player.x, z = this.E.player.z) {
    const E = this.E,
      ch = E.chunkAt(x, z),
      t = this.now,
      e = { kind, t, ...o };
    if (!e.place && ch?.buildings) {
      let d = 30;
      for (const b of ch.buildings) {
        const q = Math.hypot(Math.max(0, Math.abs(b.x - x) - b.w / 2), Math.max(0, Math.abs(b.z - z) - b.d / 2));
        if (q < d) {
          d = q;
          e.place = b.use === 'house' ? 'a house' : b.use === 'apartments' ? 'the flats' : b.name;
        }
      }
      e.place ||= ch.l.landmark;
    }
    if (!e.say && ch && !ch.l.estate && !ch.l.valley) {
      const L = E.town.of(ch).people.filter((p) => p.kind !== 'child' && !E.town.out(p.id));
      if (L.length) e.say = L[Math.floor(Math.random() * L.length)].name;
    }
    this.events.push(e);
    this.events = this.events.filter((q) => t - q.t < KEEP).slice(-60);
    const P = this.events.filter((q) => q.pic);
    for (const q of P.slice(0, -PICS)) q.pic = null;
    E.phone?.news(e, x, z);
    this.save();
    return e;
  }
  // A photograph of a place, as soon as the player looks at it. give(src) gets the picture.
  snap(x, y, z, give, wait = 0) {
    if (!this.due) this.due = { x, y, z, give, left: 3 + wait, wait };
  }
  // Right after a frame has been drawn.
  drawn(canvas) {
    const d = this.due;
    if (!d || d.wait > 0) return;
    const c = this.E.camera;
    V.set(d.x, d.y, d.z).sub(c.position);
    const l = V.length();
    if (l < 5 || l > 75 || V.dot(c.getWorldDirection(D)) < l * 0.88) return;
    const w = 480,
      h = 300,
      k = Math.max(w / canvas.width, h / canvas.height),
      q = document.createElement('canvas');
    q.width = w;
    q.height = h;
    q.getContext('2d').drawImage(
      canvas,
      (w - canvas.width * k) / 2,
      (h - canvas.height * k) / 2,
      canvas.width * k,
      canvas.height * k,
    );
    const src = q.toDataURL('image/jpeg', 0.62);
    if (src.length > 6000) {
      this.due = null;
      d.give(src);
    } /* an empty frame is a few hundred bytes: try the next one */
  }
  // ---------- The paper ----------
  sheet() {
    const E = this.E,
      ix = Math.round(E.player.x / E.CELL),
      iz = Math.round(E.player.z / E.CELL),
      Q = E.town.census.of(ix, Math.min(iz, 2)),
      no = issue(this.now),
      k = no + '/' + (Q.people[0]?.id || '');
    if (this.pool?.k !== k) {
      const P = Q.people.filter((p) => p.kind === 'worker' && p.shop && !E.town.out(p.id));
      this.pool = {
        k,
        people: P.filter((_, i) => i % Math.max(1, Math.floor(P.length / 60)) === 0).map((p) => {
          const f = p.foe?.why && Q.at.get(p.foe.id);
          return { name: p.name, role: p.role, shop: p.shop, foe: f ? { name: f.name, why: p.foe.why } : null };
        }),
      };
      const s = E.town
        .shopsOf(Q)
        .find((s) => s.use !== 'warehouse' && s.use !== 'factory' && E.town.ledger.stock(s) < 1);
      this.pool.lack = s ? { shop: s.name, what: GOODS[s.use].what } : null;
    }
    return edition(this.events, {
      now: this.now,
      seed: E.seed(),
      people: this.pool.people,
      lack: this.pool.lack,
      sky: E.forecast.kind,
    });
  }
  stand() {
    const E = this.E,
      pl = E.player;
    if (E.getVehicle() || pl.y > 1.4 || E.life.talkTarget()) return null;
    for (const ch of E.localChunks())
      for (const p of ch.parts)
        if (
          p.name === 'News stand' &&
          p.alive &&
          Math.hypot(p.x - pl.x, p.z - pl.z) < 1.9 &&
          (p.x - pl.x) * -Math.sin(pl.yaw) + (p.z - pl.z) * -Math.cos(pl.yaw) > 0.3
        )
          return p;
    return null;
  }
  hint() {
    return this.stand() ? 'E · Read The Daily Sunbreak' : null;
  }
  interact() {
    if (!this.stand()) return false;
    this.E.showPaper(true);
    return true;
  }
  // The sheet itself.
  render() {
    const E = this.E,
      P = this.sheet(),
      el = (t, x, c) => {
        const e = document.createElement(t);
        if (x) e.textContent = x;
        if (c) e.className = c;
        return e;
      },
      B = $('paperBody'),
      [top, ...rest] = P.stories,
      A = E.favours?.ad?.();
    B.replaceChildren();
    const head = el('header', '', 'mast');
    head.append(
      el('small', P.extra ? 'EXTRA! EXTRA!' : 'No. ' + (P.no + 2)),
      el('h2', 'The Daily Sunbreak'),
      el('small', P.date),
    );
    head.children[1].id = 'paperName';
    B.append(head, el('p', 'All the news we could carry · One coin, or a button of similar size', 'motto'));
    const story = (s, big) => {
      const a = el('article', '', big ? 'top' : '');
      a.append(el(big ? 'h1' : 'h3', s.title));
      if (big && s.pic) {
        const f = el('figure'),
          i = el('img');
        i.src = s.pic;
        i.alt = 'Photograph: ' + s.title;
        f.append(i, el('figcaption', 'Our photographer was standing nearby, as always.'));
        a.append(f);
      } else if (big) a.append(this.drawing(P));
      a.append(el('p', s.text, 'body'));
      if (s.said) a.append(el('blockquote', '“' + s.said.line + '” ' + s.said.who));
      return a;
    };
    const cols = el('div', '', 'cols');
    for (const s of rest) cols.append(story(s));
    if (P.sky) {
      const w = el('article', '', 'box');
      w.append(el('h3', 'The weather: ' + WEATHER[P.sky.kind].name.toLowerCase()), el('p', P.sky.text));
      cols.append(w);
    }
    const ads = el('article', '', 'box ads');
    ads.append(el('h3', 'Small advertisements'));
    if (A) {
      const p = el('p', A.text, 'wanted'),
        b = el('button', 'Answer this one');
      b.onclick = () => {
        E.showPaper(false);
        A.take();
      };
      p.append(b);
      ads.append(p);
    }
    for (const a of P.ads) ads.append(el('p', a));
    cols.append(ads);
    B.append(
      story(top, true),
      cols,
      el('p', "Printed at night, when nobody can see how. Tomorrow's paper will be here tomorrow.", 'motto'),
    );
    $('paper').querySelector('.sheet').scrollTop = 0;
    if (this.read !== P.key) {
      this.read = P.key;
      this.save();
      const c = E.cover;
      if (c.story && !c.cover.exposed) c.cover.value = Math.max(0, c.cover.value - 12);
    }
    return P;
  }
  // On a day without a photograph the front page has a drawing: the skyline, by somebody who has heard of it.
  drawing(P) {
    const f = document.createElement('figure'),
      c = document.createElement('canvas'),
      g = c.getContext('2d'),
      r = stream((P.no * 71 + this.E.seed()) | 0),
      w = (c.width = 720),
      h = (c.height = 300);
    g.fillStyle = '#e4dac3';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2a2620';
    g.fillStyle = '#2a2620';
    g.lineWidth = 2;
    for (let y = 14; y < 150; y += 7) {
      g.globalAlpha = 0.35 - 0.0018 * y;
      g.beginPath();
      g.moveTo(0, y + r() * 2);
      for (let x = 0; x <= w; x += 40) g.lineTo(x, y + r() * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.beginPath();
    g.arc(120 + r() * 480, 62, 26, 0, 7);
    g.fillStyle = '#efe6d2';
    g.fill();
    g.stroke();
    for (let x = -10; x < w;) {
      const b = 34 + r() * 62,
        t = 70 + r() * 150,
        y = h - t;
      g.fillStyle = '#d9ceb4';
      g.fillRect(x, y, b, t);
      g.strokeRect(x, y, b, t);
      g.globalAlpha = 0.6;
      for (let k = x + b * 0.62; k < x + b; k += 4) {
        g.beginPath();
        g.moveTo(k, y);
        g.lineTo(k, h);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#2a2620';
      for (let i = x + 7; i < x + b * 0.6 - 6; i += 12)
        for (let j = y + 10; j < h - 24; j += 17) if (r() < 0.8) g.fillRect(i, j, 6, 9);
      x += b + r() * 6;
    }
    g.fillStyle = '#2a2620';
    g.fillRect(0, h - 8, w, 8);
    f.append(c);
    const q = document.createElement('figcaption');
    q.textContent = 'The city, drawn from memory by a reader.';
    f.append(q);
    return f;
  }
  // What somebody says about it, if there is something to say.
  gossip(p) {
    const P = this.sheet();
    if (!P.true || this.heard === p.who?.id + P.key || Math.random() > 0.18) return null;
    this.heard = p.who?.id + P.key;
    const s = P.stories[0];
    return [
      'Have you read it? “' + s.title + '”. I read it twice, to be sure that it had happened.',
      '“' + s.title + '”, it says here. I was there. I had not noticed until I read it.',
      'I only take the paper for the weather. And then: “' + s.title + '”.',
    ][Math.floor(Math.random() * 3)];
  }
  // ---------- Frame ----------
  // A board with the headline beside the stands near the player.
  poster(P) {
    const c = this.canvas,
      g = c.getContext('2d');
    g.fillStyle = '#f1e9d6';
    g.fillRect(0, 0, 256, 352);
    g.fillStyle = P.extra ? '#a3221a' : '#1d1b18';
    g.fillRect(0, 0, 256, 58);
    g.fillStyle = '#f6f0e0';
    g.textAlign = 'center';
    g.font = '700 ' + (P.extra ? 38 : 21) + 'px Georgia,serif';
    g.fillText(P.extra ? 'EXTRA!' : 'The Daily Sunbreak', 128, P.extra ? 43 : 37);
    g.fillStyle = '#1d1b18';
    const s = P.stories[0].title.toUpperCase(),
      n = s.length > 44 ? 13 : 11,
      L = lines(s, n).slice(0, 7),
      k = Math.min(37, Math.floor((270 / L.length) * 0.82));
    L.forEach((l, i) => {
      let q = k;
      do g.font = '900 ' + q-- + 'px Georgia,serif';
      while (g.measureText(l).width > 236);
      g.fillText(l, 128, 96 + (i + 0.35) * Math.min(46, 262 / L.length));
    });
    this.tex.needsUpdate = true;
  }
  place() {
    const E = this.E,
      pl = E.player,
      near = [];
    for (const ch of E.chunks.values())
      if (ch.detail && ch.parts) {
        if (ch.news === undefined) {
          const p = ch.parts.find((p) => p.name === 'News stand');
          ch.news = p
            ? {
                p,
                x: [1.35, -1.35].map((k) => p.x + k).find((x) => !E.blocked(x, 0.18, p.z + 0.1, 0.36)),
                z: p.z + 0.1,
              }
            : null;
        }
        if (ch.news?.x !== undefined && ch.news.p.alive) near.push(ch.news);
      }
    near.sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z));
    if (!this.canvas) {
      const c = (this.canvas = document.createElement('canvas'));
      c.width = 256;
      c.height = 352;
      this.tex = new THREE.CanvasTexture(c);
      this.tex.colorSpace = THREE.SRGBColorSpace;
      this.tex.anisotropy = 4;
      const face = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.85 }),
        wood = new THREE.MeshStandardMaterial({ color: 0x2c3a38, roughness: 0.8 }),
        geo = new THREE.BoxGeometry(0.62, 0.86, 0.03);
      this.boards = Array.from({ length: 5 }, () => {
        const o = new THREE.Group();
        for (const k of [1, -1]) {
          const m = new THREE.Mesh(geo, [wood, wood, wood, wood, k > 0 ? face : wood, k > 0 ? wood : face]);
          m.position.set(0, 0.43, k * 0.13);
          m.rotation.x = -k * 0.28;
          m.castShadow = m.receiveShadow = true;
          o.add(m);
        }
        o.visible = false;
        E.scene.add(o);
        return o;
      });
    }
    this.boards.forEach((o, i) => {
      const s = near[i];
      o.visible = !!s;
      if (s) o.position.set(s.x, 0.16, s.z);
    });
    const P = this.sheet();
    if (P.key !== this.shown) {
      const first = !this.shown;
      this.shown = P.key;
      this.poster(P);
      if (!first && P.true && P.extra) E.notify('Extra! Extra! “' + P.stories[0].title + '” · At every news stand');
    }
    this.close = near[0] && Math.hypot(near[0].x - pl.x, near[0].z - pl.z) < 9;
  }
  update(dt) {
    const d = this.due;
    if (d) {
      if (d.wait > 0) d.wait -= dt;
      else if ((d.left -= dt) < 0) this.due = null;
    }
    if ((this.slow -= dt) > 0) return;
    this.slow = 1;
    this.place();
    for (const f of this.E.fire.list)
      if (!f.pic && f.blaze.heat > 0.4 && !this.due) {
        const w = f.wins[0];
        this.snap(w.x, w.y + 1, w.z, (s) => {
          f.pic = s;
        });
      }
  }
}
