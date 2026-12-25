// The player's own look: body, face, hair and clothes. The tables and the class Look are pure; Wardrobe is the panel and where to find it.
import { dollars } from './heist.js';
const $ = (id) => document.getElementById(id),
  KEY = 'human-imposter-look-v1';
export const BUILDS = [['Broad'], ['Narrow']];
export const SKINS = [
  ['Porcelain', 0xe8bfa4],
  ['Fair', 0xd9a585],
  ['Sand', 0xc58f6c],
  ['Olive', 0xb07d55],
  ['Bronze', 0x966240],
  ['Brown', 0x74482e],
  ['Dark brown', 0x563322],
  ['Deep', 0x3c241a],
];
export const EYES = [
  ['Brown', 0x4a2c16],
  ['Hazel', 0x6e5426],
  ['Green', 0x47653a],
  ['Blue', 0x3f6a8c],
  ['Grey', 0x6d7a80],
  ['Almost black', 0x20140e],
];
export const DYES = [
  ['Black', 0x14100e],
  ['Dark brown', 0x2c1a10],
  ['Brown', 0x4a2d1a],
  ['Copper', 0x7e3a1a],
  ['Dark blond', 0x7d5c34],
  ['Blond', 0xb08c50],
  ['Grey', 0x7d7c7a],
  ['White', 0xcfccc6],
  ['Blue', 0x24457e],
  ['Green', 0x2f6a48],
];
// Only add at the end of a list: saves hold the key, or the place in the list for colours.
export const HAIR = {
  none: ['None', 10],
  buzz: ['Buzz cut', 15],
  short: ['Short', 20],
  side: ['Side parting', 25],
  curls: ['Curls', 35],
  bob: ['Bob', 30],
  long: ['Long', 30],
  pony: ['Ponytail', 25],
  bun: ['Bun', 25],
};
export const BEARDS = { none: ['Clean', 5], stubble: ['Stubble', 10], beard: ['Full beard', 20] };
export const CLOTHS = [
  ['White', 0xe9e6de],
  ['Cream', 0xd8cbb0],
  ['Sand', 0xa98f68],
  ['Rust', 0x9c4a2a],
  ['Red', 0x9a2626],
  ['Plum', 0x5b2b4a],
  ['Navy', 0x1f2c47],
  ['Sky', 0x7fa3c2],
  ['Teal', 0x276a6c],
  ['Moss', 0x4e5e3a],
  ['Grey', 0x6d7276],
  ['Charcoal', 0x2a2d30],
  ['Black', 0x131415],
  ['Olive', 0x55523a],
  ['Leather brown', 0x64402a],
];
export const PRINTS = [
  ['Plain', 0],
  ['Stripes', 10],
  ['Checks', 15],
  ['A chest pocket', 5],
  ['One broad band', 10],
  ['Dots', 15],
];
export const TOPS = {
  tee: ['T-shirt', 25],
  hoodie: ['Hoodie', 60],
  shirt: ['Shirt', 45],
  jacket: ['Jacket', 140],
  blazer: ['Blazer', 220],
};
export const LEGS = {
  jeans: ['Jeans', 50],
  slacks: ['Trousers', 70],
  shorts: ['Shorts', 35],
  cargo: ['Cargo trousers', 60],
};
export const SHOES = { sneakers: ['Sneakers', 60], boots: ['Boots', 90] };
export const HATS = { none: ['None', 0], cap: ['Cap', 30], beanie: ['Beanie', 25], sunhat: ['Sun hat', 40] };
export const GLASSES = {
  none: ['None', 0],
  round: ['Round glasses', 40],
  square: ['Square glasses', 40],
  sun: ['Sunglasses', 55],
};
export const BRACE = { none: ['None', 0], watch: ['Watch', 120], scarf: ['Scarf', 35], chain: ['Chain', 160] };
const WORN = { top: TOPS, legs: LEGS, shoes: SHOES, hat: HATS, glasses: GLASSES, extra: BRACE };
// What the embassy gives to everybody who arrives.
export const FREE = [
  'top:tee',
  'top:hoodie',
  'legs:jeans',
  'legs:shorts',
  'legs:cargo',
  'shoes:sneakers',
  'shoes:boots',
  'hat:none',
  'hat:cap',
  'glasses:none',
  'extra:none',
  'extra:watch',
];
// Whoever has never chosen anything: a bearded man in a white T-shirt, cargo trousers and boots.
export const START = {
  build: 0,
  skin: 2,
  eyes: 0,
  hair: 'short',
  dye: 2,
  beard: 'beard',
  top: 'tee',
  topC: 0,
  print: 0,
  legs: 'cargo',
  legsC: 13,
  shoes: 'boots',
  shoesC: 14,
  hat: 'none',
  hatC: 6,
  glasses: 'none',
  extra: 'watch',
  extraC: 4,
};
const NUM = {
    build: BUILDS,
    skin: SKINS,
    eyes: EYES,
    dye: DYES,
    topC: CLOTHS,
    print: PRINTS,
    legsC: CLOTHS,
    shoesC: CLOTHS,
    hatC: CLOTHS,
    extraC: CLOTHS,
  },
  KIND = { hair: HAIR, beard: BEARDS, ...WORN };
// Anything that is not in the tables becomes what everybody starts with.
export function tidy(o) {
  const l = { ...START };
  for (const k in NUM) if (Number.isInteger(o?.[k]) && NUM[k][o[k]]) l[k] = o[k];
  for (const k in KIND) if (typeof o?.[k] === 'string' && Object.hasOwn(KIND[k], o[k])) l[k] = o[k];
  return l;
}
// What a disguise puts over it. The face stays the same, which nobody has noticed yet.
export const DRESSED = {
  vest: {
    top: 'tee',
    topC: 11,
    print: 0,
    mark: 1,
    legs: 'slacks',
    legsC: 11,
    shoes: 'boots',
    shoesC: 2,
    hat: 'helmet',
    extra: 'none',
  },
  coat: {
    top: 'blazer',
    topC: 0,
    print: 0,
    mark: 2,
    legs: 'slacks',
    legsC: 7,
    shoes: 'sneakers',
    shoesC: 0,
    hat: 'none',
    extra: 'none',
  },
  suit: {
    top: 'blazer',
    topC: 11,
    print: 0,
    mark: 3,
    legs: 'slacks',
    legsC: 11,
    shoes: 'boots',
    shoesC: 12,
    hat: 'none',
    extra: 'none',
  },
  warden: {
    top: 'jacket',
    topC: 6,
    print: 0,
    mark: 4,
    legs: 'slacks',
    legsC: 12,
    shoes: 'boots',
    shoesC: 12,
    hat: 'peak',
    hatC: 6,
    extra: 'none',
  },
  officer: {
    top: 'blazer',
    topC: 9,
    print: 0,
    mark: 5,
    legs: 'slacks',
    legsC: 9,
    shoes: 'boots',
    shoesC: 12,
    hat: 'peak',
    hatC: 9,
    extra: 'none',
  },
  tourist: {
    top: 'shirt',
    topC: 8,
    print: 5,
    mark: 0,
    legs: 'shorts',
    legsC: 2,
    shoes: 'sneakers',
    shoesC: 2,
    hat: 'sunhat',
    hatC: 1,
    extra: 'none',
  },
};
export const dressed = (look, worn) => (worn && DRESSED[worn] ? { ...look, ...DRESSED[worn] } : look);
// Which pieces of the body (dist/assets/you) somebody with this look is made of.
export function pieces(l) {
  const b = l.build ? '-b' : '-a',
    p = [
      ['head' + b, 'skin'],
      ['hands' + b, 'skin'],
      ['limbs' + b, 'skin'],
    ];
  if (HAIR[l.hair] && l.hair !== 'none') p.push([l.hair, 'hair']);
  if (l.beard === 'beard') p.push(['beard', 'hair']);
  p.push([l.top + b, 'top']);
  if (l.top === 'jacket') p.push(['tee' + b, 'under']);
  if (l.top === 'blazer') p.push(['shirt' + b, 'under']);
  p.push([(l.legs === 'slacks' ? 'jeans' : l.legs) + b, 'legs'], [l.shoes, 'shoes']);
  return p;
}
export class Look {
  constructor(o) {
    this.now = tidy(o?.now);
    this.own = new Set(FREE);
    for (const q of Array.isArray(o?.own) ? o.own : []) {
      const [k, v] = String(q).split(':');
      if (WORN[k] && Object.hasOwn(WORN[k], v)) this.own.add(k + ':' + v);
    }
    for (const k in WORN) if (!this.has(k, this.now[k])) this.now[k] = START[k];
  }
  has(k, v) {
    return !WORN[k] || this.own.has(k + ':' + v);
  }
  // What a choice costs here. where: 'home' (the wardrobe), 'clothes' or 'barber'. null: not to be had here.
  price(k, v, where) {
    if (where === 'home') return this.has(k, v) ? 0 : null;
    if (where === 'barber') return k === 'hair' || k === 'beard' ? KIND[k][v][1] : k === 'dye' ? 25 : null;
    if (k === 'print') return PRINTS[v][1];
    return WORN[k] ? (this.has(k, v) ? 0 : WORN[k][v][1]) : /C$/.test(k) ? 0 : null;
  }
  set(k, v) {
    if (NUM[k] ? !NUM[k][v] : !KIND[k] || !Object.hasOwn(KIND[k], v)) return false;
    this.now[k] = v;
    if (WORN[k]) this.own.add(k + ':' + v);
    return true;
  }
  pack() {
    return { now: this.now, own: [...this.own].filter((q) => !FREE.includes(q)) };
  }
}
const PLACE = {
  home: ['Your wardrobe', 'E · Your wardrobe', ['face', 'hair', 'top', 'legs', 'more']],
  clothes: ['Fitting room', 'E · Try something on', ['top', 'legs', 'more']],
  barber: ['The chair', 'E · Have your hair done', ['hair']],
};
const TAB = { face: 'You', hair: 'Hair', top: 'Top', legs: 'Legs', more: 'Extras' },
  CLOSE = { face: 1, hair: 1, more: 0.6 };
const HOME = 'Everything here is yours. More hangs in clothing stores, and barbers do the rest.';
export class Wardrobe {
  constructor(E) {
    this.E = E;
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.look = new Look(o);
    this.open = false;
    this.where = 'home';
    this.tab = 'face';
    this.at = null;
    this.t = 0;
    this.seen = !!o;
    this.turn = 0;
    $('leaveLooks').onclick = () => this.show(false);
    $('looksTurn').oninput = () => (this.turn = +$('looksTurn').value);
    this.dress();
  }
  save() {
    this.seen = true;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.look.pack()));
    } catch {}
  }
  // What the body should look like now, disguise included.
  dress() {
    const l = dressed(this.look.now, this.open ? null : this.E.cover?.me.worn);
    this.E.you?.wear(l);
    this.E.arms?.wear(l);
    this.shownAs = this.E.cover?.me.worn;
    return l;
  }
  // The wardrobe, clothes rail or chair within reach.
  near() {
    const E = this.E,
      p = E.player,
      now = performance.now();
    if (now - this.t < 150) return this.at;
    this.t = now;
    this.at = null;
    if (p.y < -3) return null;
    let best = 1.5;
    for (const ch of E.localChunks(p.x, p.z, 0))
      for (const a of ch.parts) {
        const w =
          a.name === 'Wardrobe' && (a.id.includes('embassy/') || a.id.includes(':own'))
            ? 'home'
            : a.name === 'Clothes rail' || a.name === 'Mannequin'
              ? a.b?.use === 'clothes'
                ? 'clothes'
                : null
              : a.name === 'Salon chair'
                ? 'barber'
                : null;
        if (!w || !a.alive || Math.abs(a.y - a.h / 2 - p.y) > 1.2) continue;
        const d = Math.hypot(Math.max(0, Math.abs(a.x - p.x) - a.w / 2), Math.max(0, Math.abs(a.z - p.z) - a.d / 2));
        if (d < best) {
          best = d;
          this.at = { where: w, p: a };
        }
      }
    return this.at;
  }
  hint() {
    const n = this.near();
    return n ? PLACE[n.where][1] : null;
  }
  interact() {
    const n = this.near();
    if (!n) return false;
    const E = this.E;
    if (n.where !== 'home') {
      const no = n.p.b && E.town.closed(n.p.b);
      if (no) {
        E.notify(no);
        return true;
      }
      if (E.chased()) {
        E.notify('Not now. They are after you.');
        return true;
      }
    }
    this.where = n.where;
    this.b = n.p.b;
    this.show(true);
    return true;
  }
  show(on) {
    if (on === this.open) return;
    this.open = on;
    $('looks').classList.toggle('hidden', !on);
    if (on) {
      this.tab = PLACE[this.where][2][0];
      this.turn = 0;
      $('looksTurn').value = 0;
      $('looksName').textContent = this.where === 'home' || !this.b ? PLACE[this.where][0] : this.b.name;
      $('looksNote').textContent = this.where === 'home' ? HOME : '';
      this.render();
    } else this.save();
    this.E.pauseFor(on, 'leaveLooks');
    this.dress();
    this.E.outside.mirror(on, CLOSE[this.tab] || 0);
  }
  pick(k, v) {
    const E = this.E,
      n = this.look.price(k, v, this.where),
      W = E.heist.wallet;
    if (n === null) return;
    if (n && !W.spend(n)) {
      $('looksNote').textContent = 'That is ' + dollars(n) + '. They only take cash.';
      E.sound('bad');
      return;
    }
    this.look.set(k, v);
    if (n) {
      E.heist.saveMoney();
      if (this.b) E.town.sold(this.b);
    }
    E.sound(n ? 'good' : 'click');
    $('looksNote').textContent = n
      ? this.where === 'barber'
        ? 'They sweep up the rest and keep it. You do not ask.'
        : 'Yours. It also hangs in your wardrobe at the embassy.' + (E.business?.refund('clothes', n) || '')
      : '';
    this.save();
    this.dress();
    this.render();
  }
  render() {
    const L = $('looksList'),
      l = this.look.now,
      had = document.activeElement?.dataset?.id,
      el = (q, x, c) => {
        const e = document.createElement(q);
        if (x) e.textContent = x;
        if (c) e.className = c;
        return e;
      };
    L.replaceChildren();
    document.querySelectorAll('.cash-now').forEach((e) => (e.textContent = dollars(this.E.heist.wallet.cash)));
    $('looksTabs').replaceChildren(
      ...PLACE[this.where][2].map((t) => {
        const b = el('button', TAB[t]);
        b.setAttribute('aria-pressed', String(t === this.tab));
        b.onclick = () => {
          this.tab = t;
          this.E.outside.mirror(true, CLOSE[t] || 0);
          this.render();
        };
        return b;
      }),
    );
    const picks = (name, k, list, swatch) => {
        const box = el('div', '', 'picks-row');
        for (const [v, q] of list) {
          const n = this.look.price(k, v, this.where);
          if (n === null) continue;
          const b = el('button', swatch ? '' : q[0], swatch ? 'swatch' : 'pick');
          if (swatch) b.style.background = '#' + q[1].toString(16).padStart(6, '0');
          b.title = q[0] + (n ? ' · ' + dollars(n) : '');
          b.setAttribute('aria-label', b.title);
          b.setAttribute('aria-pressed', String(l[k] === v));
          b.dataset.id = k + v;
          if (!swatch && n && l[k] !== v) b.append(el('small', dollars(n)));
          b.onclick = () => {
            if (l[k] !== v) this.pick(k, v);
          };
          box.append(b);
        }
        if (!box.children.length) return;
        const li = el('li', '', 'picks');
        li.append(el('b', name), box);
        L.append(li);
      },
      K = (o) => Object.entries(o),
      N = (a) => a.map((q, i) => [i, q]);
    if (this.tab === 'face') {
      picks('Build', 'build', N(BUILDS));
      picks('Skin', 'skin', N(SKINS), true);
      picks('Eyes', 'eyes', N(EYES), true);
      picks('Glasses', 'glasses', K(GLASSES));
    }
    if (this.tab === 'hair') {
      picks('Hair', 'hair', K(HAIR));
      picks('Beard', 'beard', K(BEARDS));
      picks('Colour' + (this.where === 'barber' ? ' · ' + dollars(25) : ''), 'dye', N(DYES), true);
      if (!L.children.length) L.append(el('li', 'A barber does this. They hold the scissors by the right end by now.'));
    }
    if (this.tab === 'top') {
      picks('Top', 'top', K(TOPS));
      picks('Colour', 'topC', N(CLOTHS), true);
      picks('Pattern', 'print', N(PRINTS));
    }
    if (this.tab === 'legs') {
      picks('Legs', 'legs', K(LEGS));
      picks('Colour', 'legsC', N(CLOTHS), true);
      picks('Shoes', 'shoes', K(SHOES));
      picks('Colour of the shoes', 'shoesC', N(CLOTHS), true);
    }
    if (this.tab === 'more') {
      picks('Hat', 'hat', K(HATS));
      if (l.hat !== 'none') picks('Colour of the hat', 'hatC', N(CLOTHS), true);
      if (this.where !== 'home') picks('Glasses', 'glasses', K(GLASSES));
      picks('Something else', 'extra', K(BRACE));
      if (l.extra === 'scarf') picks('Colour of the scarf', 'extraC', N(CLOTHS), true);
    }
    if (had) L.querySelector(`[data-id="${CSS.escape(had)}"]`)?.focus();
  }
  update() {
    if (this.E.cover && this.shownAs !== this.E.cover.me.worn && !this.open) this.dress();
  }
}
