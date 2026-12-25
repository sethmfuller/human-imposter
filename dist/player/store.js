// Weapons stores: what they sell, for how much, and the panel at the counter.
// GOODS and refusal() are pure and tested in tests/. Store connects them to the running game through E, the engine helpers from game.js.
import { MAX_ROUNDS, MAX_ROCKETS, MAX_SHELLS } from './weapons.js';
import { dollars } from './heist.js';
import { MAX_PAPERS, OUTFITS } from './disguise.js';

// needs: the gun this is for. give(): hands it over. full(): whether the player can carry no more. arms: Arsenal, supply: Supply.
export const GOODS = [
  {
    id: 'mg',
    name: 'Rifle',
    text: 'Fires for as long as you hold the button. Comes with 200 rounds.',
    price: 6000,
    once: (a) => a.mg,
    give(a) {
      a.mg = true;
      a.rounds = 200;
    },
  },
  {
    id: 'rounds',
    name: '100 rounds',
    text: 'For the rifle.',
    price: 500,
    needs: 'mg',
    full: (a) => a.rounds + 100 > MAX_ROUNDS,
    give(a) {
      a.rounds += 100;
    },
  },
  {
    id: 'sniper',
    name: 'Sniper rifle',
    text: 'One shot is enough, two streets away. Right click or C looks through the scope. Comes with 10 rounds.',
    price: 11000,
    once: (a) => a.sniper,
    give(a) {
      a.sniper = true;
      a.shells = 10;
    },
  },
  {
    id: 'shells',
    name: '5 sniper rounds',
    text: 'For the sniper rifle.',
    price: 450,
    needs: 'sniper',
    full: (a) => a.shells + 5 > MAX_SHELLS,
    give(a) {
      a.shells += 5;
    },
  },
  {
    id: 'bazooka',
    name: 'Bazooka',
    text: 'One rocket at a time. Blows a hole in anything. Comes with 3 rockets.',
    price: 15000,
    once: (a) => a.bazooka,
    give(a) {
      a.bazooka = true;
      a.rockets = 3;
    },
  },
  {
    id: 'rockets',
    name: 'Rocket',
    text: 'For the bazooka.',
    price: 1200,
    needs: 'bazooka',
    full: (a) => a.rockets >= MAX_ROCKETS,
    give(a) {
      a.rockets++;
    },
  },
  {
    id: 'charge',
    name: 'Explosive charge',
    text: 'The same kind you restock for free at the embassy.',
    price: 400,
    full: (a, s) => s.full,
    give(a, s) {
      s.left++;
    },
  },
  // Clothing stores. me: Disguise.
  {
    shop: 'clothes',
    id: 'tourist',
    name: OUTFITS.tourist.name,
    text: 'What everybody wears. People stare a third less.',
    price: 400,
    once: (a, s, me) => me.has('tourist'),
    give(a, s, me) {
      me.gain('tourist');
    },
  },
  {
    shop: 'clothes',
    id: 'suit',
    name: OUTFITS.suit.name,
    text: 'For City Hall, offices and banks: nobody minds you in the records, after closing, or going through files.',
    price: 2500,
    once: (a, s, me) => me.has('suit'),
    give(a, s, me) {
      me.gain('suit');
    },
  },
  {
    shop: 'clothes',
    id: 'papers',
    name: 'Forged papers',
    text: 'From under the counter. Show them when somebody asks questions; each set works once.',
    price: 600,
    full: (a, s, me) => me.papers >= MAX_PAPERS,
    give(a, s, me) {
      me.papers++;
    },
  },
  {
    shop: 'clothes',
    id: 'envelope',
    name: 'Thick envelope',
    text: 'The next warden who catches you takes this instead, and has seen nothing.',
    price: 900,
    full: (a, s, me) => me.envelopes >= MAX_PAPERS,
    give(a, s, me) {
      me.envelopes++;
    },
  },
  // Improvements of the embassy, at the safe.
  {
    shop: 'embassy',
    id: 'lawyer',
    name: 'A diplomatic lawyer',
    text: 'When you are caught, you get half of what you carried back.',
    price: 8000,
    once: (a, s, me) => me.up.includes('lawyer'),
    give(a, s, me) {
      me.up.push('lawyer');
    },
  },
  {
    shop: 'embassy',
    id: 'tailor',
    name: 'A tailor',
    text: 'Sews another of any uniform the wardens keep.',
    price: 5000,
    once: (a, s, me) => me.up.includes('tailor'),
    give(a, s, me) {
      me.up.push('tailor');
    },
  },
  {
    shop: 'embassy',
    id: 'scanner',
    name: 'A radio scanner',
    text: 'You hear where they search: out of sight for five seconds is enough to lose them.',
    price: 12000,
    once: (a, s, me) => me.up.includes('scanner'),
    give(a, s, me) {
      me.up.push('scanner');
    },
  },
];
// Why something cannot be bought, in the words shown on its button, or null if it can.
export function refusal(g, arms, supply, cash, me) {
  if (g.once?.(arms, supply, me)) return 'Owned';
  if (g.needs && !arms[g.needs]) return 'Needs the ' + GOODS.find((q) => q.id === g.needs).name.toLowerCase();
  if (g.full?.(arms, supply, me)) return 'You are full';
  return cash < g.price ? 'Not enough cash' : null;
}
export function buy(g, arms, supply, wallet, me) {
  const home = g.shop === 'embassy';
  if (
    refusal(g, arms, supply, wallet.cash + (home ? wallet.safe : 0), me) ||
    !(home ? wallet.settle(g.price) : wallet.spend(g.price))
  )
    return false;
  g.give(arms, supply, me);
  return true;
}

const REACH = 1.7,
  SLOT = { mg: 5, bazooka: 6, sniper: 7 },
  $ = (id) => document.getElementById(id);
export class Store {
  constructor(E) {
    this.E = E;
    this.rows = GOODS.map((g) => {
      const row = document.createElement('li'),
        about = document.createElement('div'),
        name = document.createElement('b'),
        text = document.createElement('p'),
        b = document.createElement('button');
      name.textContent = g.name;
      text.textContent = g.text;
      b.className = 'primary';
      b.onclick = () => this.buy(g);
      about.append(name, text);
      row.append(about, b);
      $(g.shop === 'embassy' ? 'upgrades' : 'goods').append(row);
      return { g, b, row };
    });
  }
  // The counter within reach, or null. purposes.js sets b.till.
  till() {
    const pl = this.E.player;
    for (const ch of this.E.localChunks())
      for (const b of ch.buildings) {
        const p = b.till;
        if (
          p?.alive &&
          (b.use === 'weapons' || b.use === 'clothes') &&
          Math.abs(pl.y - (p.y - p.h / 2)) < 1.2 &&
          Math.hypot(Math.max(0, Math.abs(pl.x - p.x) - p.w / 2), Math.max(0, Math.abs(pl.z - p.z) - p.d / 2)) < REACH
        )
          return b;
      }
    return null;
  }
  hint() {
    const b = this.till();
    return b ? (b.use === 'clothes' ? 'E · Buy a disguise' : 'E · Buy weapons') : null;
  }
  interact() {
    const b = this.till();
    if (!b) return false;
    const no = this.E.town.closed(b);
    if (no) {
      this.E.notify(no);
      return true;
    }
    $('storeName').textContent = b.name;
    this.shop = b.use;
    this.b = b;
    this.render();
    this.E.showStore(true);
    return true;
  }
  buy(g) {
    const E = this.E,
      W = E.weapons,
      wallet = E.heist.wallet;
    if (!buy(g, W.arms, W.supply, wallet, E.cover.me)) return;
    if (g.shop !== 'embassy' && this.b) E.town.sold(this.b);
    E.heist.saveMoney();
    E.cover.saveMe();
    W.saveArms();
    W.changed();
    E.sound(SLOT[g.id] ? 'load' : 'good');
    if (SLOT[g.id]) E.selectTool(SLOT[g.id]);
    $(g.shop === 'embassy' ? 'safeNote' : 'storeNote').textContent = OUTFITS[g.id]
      ? g.name + ' bought. Press T to put it on, where nobody sees you.'
      : SLOT[g.id]
        ? g.name + ' bought. It is on key ' + SLOT[g.id] + '.'
        : g.name + ' bought.';
    this.render();
    // A button that has just been switched off would drop the keyboard focus.
    if (!document.activeElement || document.activeElement === document.body || document.activeElement.disabled)
      $(g.shop === 'embassy' ? 'closeSafe' : 'closeStore').focus();
  }
  render() {
    const W = this.E.weapons,
      { cash, safe } = this.E.heist.wallet;
    const me = this.E.cover.me;
    for (const { g, b, row } of this.rows) {
      row.hidden = g.shop !== 'embassy' && (g.shop || 'weapons') !== this.shop;
      const no = refusal(g, W.arms, W.supply, cash + (g.shop === 'embassy' ? safe : 0), me);
      b.disabled = !!no;
      b.textContent = no && no !== 'Not enough cash' ? no : dollars(g.price);
      b.setAttribute('aria-label', g.name + ', ' + dollars(g.price) + (no ? ', ' + no.toLowerCase() : ''));
    }
    $('storeAmmoName').textContent = this.shop === 'clothes' ? 'In your pocket' : 'Ammunition';
    $('storeAmmo').textContent =
      this.shop === 'clothes'
        ? me.papers +
          (me.papers === 1 ? ' set of papers' : ' sets of papers') +
          ' · ' +
          me.envelopes +
          (me.envelopes === 1 ? ' envelope' : ' envelopes')
        : [
            W.arms.mg && W.arms.rounds + ' rounds',
            W.arms.bazooka && W.arms.rockets + (W.arms.rockets === 1 ? ' rocket' : ' rockets'),
            W.arms.sniper && W.arms.shells + (W.arms.shells === 1 ? ' sniper round' : ' sniper rounds'),
            W.supply.left + (W.supply.left === 1 ? ' charge' : ' charges'),
          ]
            .filter(Boolean)
            .join(' · ');
    $('storeHelp').textContent = safe
      ? 'Stores only take cash. Your safe holds ' + dollars(safe) + ': take some out at the embassy.'
      : 'Stores only take cash. Banks keep plenty of it.';
  }
}
