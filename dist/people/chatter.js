// What residents say about themselves, each other and the player. Pure: says(), about(), refuse(), OPINION.
// They are aliens who practise being people: polite, a little off, and never rude.
import { hobby, WHY } from './census.js';
const pick = (a, r) => a[Math.floor(r() * a.length)];
const JOB = {
  Barista: ['I make the hot bean water at {shop}. I have burnt myself in all the right places.'],
  Baker: ['I bake at {shop}. I get up before the sun, to show it how.'],
  Chef: ['I cook at {shop}. Everything is hot, so everything is right.'],
  Teacher: ['I teach at {shop}. I am one page ahead of them.'],
  Nurse: ['I work at {shop}. I ask how they feel, and write down a number.'],
  Analyst: ['I have a desk at {shop}. I move numbers to where they are happier.'],
  Mechanic: ['I work at {shop}. There is always one screw left over. I keep them.'],
  'Warehouse worker': ['I carry boxes at {shop}. They come from one side and leave on the other. It is a cycle.'],
  Machinist: ['I run a machine at {shop}. It runs me as well.'],
};
const FLAT = ['I live in {over}, on floor {floor}. All the doors look the same. I have met several families.'],
  HOME = [
    'I live above {over}, on floor {floor}. The stairs are the best part.',
    'My home is over {over}. When it rains I can hear it. That is included.',
  ],
  HOUSE = [
    'We have a house with a garden, on {block}. We cut the grass, and it comes back.',
    'I live in the house called {over}. It has a door on the front, so people know where to stop.',
  ];
const KIN = {
  worker: [
    '{name} and I share a kitchen. We take turns not finding things.',
    '{name} is family. They work as a {role}, at {shop}. I wave when I pass.',
  ],
  child: [
    '{name} is our youngest. They were given homework. They ate it, as is traditional.',
    'Our {first} asked me why the sky is up. I am still looking for the form.',
  ],
  retired: ['{name} lives with us and has stopped working. They are very good at it.'],
  parent: ['{name} keeps the house running. I do not know where it is going.'],
};
const FRIEND = [
  'Do you know {name}? We are friends. We sat next to each other for a year, and then we said so.',
  "{name} is my friend. We borrow each other's umbrellas and do not give them back.",
];
const FOE = [
    'I do not speak to {name}. They know why. They {why}.',
    'If you see {name}, tell them I am not looking for them. They {why}.',
  ],
  FOE2 = ['{name} is cross with me. I have forgotten what I did, and I would do it again.'];
const HURT = [
    'Have you heard? {name} is in hospital. Somebody hit them. We have made soup. It is for the outside, I think.',
    '{name} did not come home. They are lying at the hospital, and practising being visited.',
  ],
  DEAD = [
    'There is one chair too many at our table. We leave it where {name} left it.',
    'We miss {name}. Nobody told us that this part of being people is real.',
  ];
const LACK = [
    'There are no {what} at {shop}. The shelf is just a shelf now.',
    '{shop} has run out of {what}. I bought the sign instead.',
  ],
  GONE = ['Nobody is at the counter of {shop}. {name} did not come in. I waited. It was a good queue.'];
const WARM = [
  'You again! Good. I had saved a sentence for you.',
  'I told my family about you. They would like to see your hands some time.',
  'I kept you a place in the queue. There is no queue, but I kept it.',
];
const FRIENDLY = [
  'If anybody asks, you were with me. We were looking at a tree.',
  'I have seen how you hold a cup. I shall not tell anybody. It is lovely.',
  'A warden asked me about you. I said you are very ordinary. I said it four times.',
];
const COLD = ['I am a little busy being elsewhere.', 'Oh. It is you. I shall look at this wall now.'],
  ENEMY = [
    'No. I know what you did. I have nothing to say to you, and I am saying it.',
    'Please stand further away. In another street, if you have one.',
  ],
  BECAUSE = ['You hurt {name}. I set the table for them every evening.'];
const NEWBIE = ['I am new here. I have the job of somebody who is gone. Their cup is still on the shelf.'];
const OUT = {
  way: ['I am on my way to {shop}. If I arrive on time, they will wonder.'],
  back: ['I am going home. The day is over. I checked.'],
  visit: ['I am visiting {name}. They do not know yet.'],
  lunch: ['This is my lunch. I have one hour to be hungry in.'],
  ward: ['I had a fall. Somebody else did it. The nurse says I am healing in the usual direction.'],
};
const a = (s) => s.replace(/\ba ([AEIOU])/g, 'an $1'),
  fill = (s, o) => a(s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '')); // never leaves a gap in braces
export const OPINION = { WARM, FRIENDLY, COLD, ENEMY };
const over = (p) => p.where?.name || 'the corner';
// Somebody in the words of another: for the notebook.
export function about(p) {
  const job =
    p.kind === 'child'
      ? p.work
        ? 'goes to ' + p.shop
        : 'too young for school'
      : p.kind === 'retired'
        ? 'retired'
        : p.kind === 'parent'
          ? 'at home with the children'
          : p.role + ' at ' + p.shop;
  return (
    job +
    (p.home
      ? p.where.use === 'house'
        ? ', has a house on block ' + p.home.k
        : p.where.use === 'apartments'
          ? ', lives in ' + over(p)
          : ', lives above ' + over(p)
      : '')
  );
}
// c: {mood, why: what the player did and to whom ('attack:id'), find(id), out(id): 'hurt', 'dead' or null, doing: {what, who}, lack: {shop, what} or {shop, name}}. Returns a line, or null when small talk will do.
export function says(p, c, r = Math.random) {
  const who = (q) => ({ name: q.name, first: q.first, role: (q.role || '').toLowerCase(), shop: q.shop }),
    me = { shop: p.shop, over: over(p), floor: p.home?.f, block: p.home?.k };
  if (c.mood === 'enemy') {
    const v = c.why?.split(':')[1],
      q = v && c.find(v);
    return q && r() < 0.7 ? fill(pick(BECAUSE, r), who(q)) : pick(ENEMY, r);
  }
  if (c.mood === 'cold' && r() < 0.6) return pick(COLD, r);
  const kin = p.kin.map(c.find).filter(Boolean),
    pals = p.friends.map(c.find).filter(Boolean),
    lost = [...kin, ...pals].find((q) => c.out(q.id));
  if (lost && r() < 0.75) return fill(pick(c.out(lost.id) === 'dead' ? DEAD : HURT, r), who(lost));
  if (c.doing?.what === 'ward') return pick(OUT.ward, r);
  if (p.fresh && p.role && r() < 0.4) return pick(NEWBIE, r);
  if (c.lack && r() < 0.5) return c.lack.name ? fill(pick(GONE, r), c.lack) : fill(pick(LACK, r), c.lack);
  if (c.mood === 'friend' && r() < 0.45) return pick(FRIENDLY, r);
  if (c.mood === 'warm' && r() < 0.35) return pick(WARM, r);
  const L = [];
  if (OUT[c.doing?.what] && !(c.doing.what === 'visit' && !c.find(c.doing.who)))
    L.push(() => fill(pick(OUT[c.doing.what], r), { ...me, ...(c.doing.who ? who(c.find(c.doing.who)) : {}) }));
  if (p.role && p.kind === 'worker')
    L.push(() =>
      fill(pick(JOB[p.role] || ['I am a {role} at {shop}. It is on my badge, in case I forget.'], r), {
        ...me,
        role: p.role.toLowerCase(),
      }),
    );
  if (p.home && p.where)
    L.push(() => fill(pick(p.where.use === 'house' ? HOUSE : p.where.use === 'apartments' ? FLAT : HOME, r), me));
  if (kin.length)
    L.push(() => {
      const q = pick(kin, r);
      return fill(pick(KIN[q.kind], r), who(q));
    });
  if (pals.length) L.push(() => fill(pick(FRIEND, r), who(pick(pals, r))));
  const f = p.foe && c.find(p.foe.id);
  if (f) L.push(() => fill(pick(p.foe.why ? FOE : FOE2, r), { ...who(f), why: p.foe.why }));
  L.push(() => 'In my free time I enjoy ' + hobby(p) + '. One has to enjoy something. It is on the list.');
  return p.kind === 'child' && r() < 0.6 ? null : pick(L, r)();
}
// Every sentence there is, for the test that nobody says anything they should not.
export const ALL = [
  JOB,
  FLAT,
  HOME,
  HOUSE,
  KIN,
  FRIEND,
  FOE,
  FOE2,
  HURT,
  DEAD,
  LACK,
  GONE,
  WARM,
  FRIENDLY,
  COLD,
  ENEMY,
  BECAUSE,
  NEWBIE,
  OUT,
  WHY,
];
