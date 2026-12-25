// What the player pretends to be: outfits, forged papers, envelopes for wardens, improvements of the embassy; and what residents remember.
// Pure: OUTFITS, excused(), Disguise, gossip(). Infiltration applies them, store.js sells some of them.
// excuses: offences nobody minds while it is worn; uses: only in these buildings. asks: who may ask what the player does here. from: whose uniform it is.
export const OUTFITS = {
  vest: {
    name: 'Hi-vis vest',
    excuses: ['tool', 'closed', 'climb', 'site'],
    asks: ['Foreman', 'Shift manager'],
    from: ['Repair crew', 'Builder', 'Foreman', 'Warehouse worker', 'Assembler', 'Machinist'],
    quiz: [
      {
        ask: 'I do not know you. Which crew are you with?',
        options: ['The one that was never here.', 'The one with the explosives.', 'I work alone.'],
      },
      {
        ask: 'And what happened to this wall?',
        options: ['It fell down by itself.', 'I happened to it.', 'What wall?'],
      },
      {
        ask: 'Why does the third one of us hammer?',
        options: ['Because humans did.', 'To fix things.', 'They lost a bet.'],
      },
    ],
  },
  coat: {
    name: "Medic's coat",
    excuses: ['closed', 'search'],
    uses: ['hospital', 'clinic'],
    asks: ['Doctor', 'Ward nurse'],
    from: ['Nurse', 'Ward nurse', 'Doctor', 'Pharmacist'],
    quiz: [
      {
        ask: 'Colleague! What is wrong with the patient in bed two?',
        options: ['Nothing. They are practising.', 'Everything.', 'I would have to look inside.'],
      },
      { ask: 'What do we tell them all?', options: ['It will be all right.', 'It is over.', 'Next!'] },
    ],
  },
  suit: {
    name: "Civil servant's suit",
    excuses: ['records', 'closed', 'search'],
    uses: ['cityhall', 'office', 'bank'],
    asks: ['Council member', 'Archivist', 'Editor', 'Loan officer'],
    from: ['Civil servant', 'Council member', 'Archivist', 'Loan officer'],
    quiz: [
      {
        ask: 'Remind me: how does one request form nine?',
        options: ['With form nine.', 'By asking nicely.', 'One does not. It is only a number.'],
      },
      {
        ask: 'You were at the last meeting? What did we decide?',
        options: ['To agree. With everything.', 'I was asleep.', 'To arrest somebody.'],
      },
    ],
  },
  warden: {
    name: "Warden's uniform",
    excuses: ['cells', 'base', 'closed', 'search'],
    asks: ['Registrar'],
    from: ['Warden'],
    quiz: [
      {
        ask: 'You are new. What do we say to the guests every morning?',
        options: ['Good morning. You are still here.', 'Run.', 'How did you sleep, criminal?'],
      },
      {
        ask: 'And if one of them asks for a lawyer?',
        options: ['We ask what a lawyer is.', 'We call one.', 'We let them go.'],
      },
    ],
  },
  officer: {
    name: "Officer's uniform",
    excuses: ['cells', 'base', 'command', 'closed', 'search'],
    asks: ['General', 'Registrar'],
    from: [],
    quiz: [
      { ask: 'Report! How is the war?', options: ['Splendid. Nobody has come.', 'What war?', 'We are losing.'] },
      { ask: 'What does this medal mean?', options: ['That there was one left.', 'Bravery.', 'Nothing, I stole it.'] },
    ],
  },
  tourist: { name: 'Tourist shirt and sandals', excuses: [], calm: 0.7, asks: [], from: [] },
};
export const PAPERS = 'Show your papers.',
  MAX_PAPERS = 3;
// Which offences still count. armed: a gun is in the player's hands, which no uniform explains.
export function excused(list, worn, use, armed = false) {
  const o = OUTFITS[worn];
  if (!o) return list;
  return list.filter((k) => !o.excuses.includes(k) || (o.uses && !o.uses.includes(use)) || (k === 'tool' && armed));
}
export class Disguise {
  constructor(o) {
    const n = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, MAX_PAPERS) : 0),
      l = (v) => (Array.isArray(v) ? v : []);
    this.own = [...new Set(l(o?.own))].filter((k) => Object.hasOwn(OUTFITS, k));
    this.worn = this.own.includes(o?.worn) ? o.worn : null;
    this.papers = n(o?.papers);
    this.envelopes = n(o?.envelopes);
    this.up = l(o?.up).filter((k) => ['lawyer', 'tailor', 'scanner'].includes(k));
    this.blown = 0;
  }
  has(k) {
    return this.own.includes(k);
  }
  gain(k) {
    if (!this.has(k)) this.own.push(k);
  }
  // What people take the player for: null while the uniform fools nobody.
  get as() {
    return this.blown > 0 ? null : this.worn;
  }
  // Own clothes, then everything there is to wear, and back again.
  next() {
    const l = [null, ...this.own];
    this.worn = l[(l.indexOf(this.worn) + 1) % l.length];
    this.blown = 0;
    return this.worn;
  }
  // Wardens keep the uniform somebody is caught in, unless the embassy has a tailor. What was bought for a holiday they leave.
  caught() {
    const w = this.worn;
    this.blown = 0;
    if (!w || w === 'tourist') return null;
    this.worn = null;
    if (this.up.includes('tailor')) return null;
    this.own = this.own.filter((k) => k !== w);
    return w;
  }
}
// ---------- What residents remember ----------
// Whoever saw something has p.knows: {what, worn, until}. They tell whoever stands next to them. Returns how many heard it now.
export const REMEMBER = 300,
  TELL = 3,
  DEEDS = {
    throw: 'teaches cups to fly',
    shot: 'fires a pistol at breakfast',
    attack: 'hits people',
    vault: 'opens banks from the side',
    steal: "collects other people's money",
    destroy: 'unbuilds buildings',
    runover: 'drives where the people are',
    breakin: 'lives in a truck',
    bike: 'borrows bicycles for ever',
    strip: 'collects uniforms',
    change: 'changes clothes in the street',
    wrong: 'gives the wrong answers',
  };
export function gossip(people, t, chance, r = Math.random) {
  let n = 0;
  for (const p of people) if (p.knows && p.knows.until < t) p.knows = null;
  const know = people.filter((p) => p.knows);
  for (const p of know) {
    if (r() >= chance) continue;
    const q = people.find(
      (q) =>
        q !== p &&
        !q.knows &&
        !q.warden &&
        q.act !== 'sleep' &&
        q.state !== 'down' &&
        Math.abs(q.y - p.y) < 1 &&
        Math.hypot(q.x - p.x, q.z - p.z) < TELL,
    );
    if (q) {
      q.knows = { ...p.knows };
      n++;
    }
  }
  return n;
}
export const rumour = (k, same) =>
  same
    ? `Oh! You. The one who ${DEEDS[k.what]}. I was not staring. I have simply stopped blinking.`
    : `Have you heard? Somebody here ${DEEDS[k.what]}. They wore ${k.worn ? 'a ' + OUTFITS[k.worn].name.toLowerCase() : 'something else'}. So it cannot have been you.`;
