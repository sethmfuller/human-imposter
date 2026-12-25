// Food, sleep and fitness: a body that is looked after does a little more. It never does less for want of it: nobody starves here.
// MEALS, SNACKS, TRAITS, SET, tidy(), breath(), winded(), steady(), mends(), reach(), swing(), beat(), gain(), effort(), hoursOf() and wakeAt() are pure and tested in tests/.
// Vigor connects them to the running game: tables, machines, beds, the breath bar, the page on the phone.
const KEY = 'human-imposter-body-v1',
  $ = (id) => document.getElementById(id);
// What is served where: words, dollars, hours it lasts.
export const MEALS = {
  cafe: ['Hot bean water and a roll', 9, 4],
  restaurant: ["Today's dish", 22, 9],
  bakery: ['Cake, sitting down', 8, 4],
};
export const SNACKS = {
  'Food cart': ['a sausage in a roll', 6, 4, 'Buy'],
  'Vending machine': ['something in a wrapper', 3, 2, 'Buy'],
  'Pastry case': ['a pastry', 4, 3, 'Buy'],
  Kitchen: ['supper', 0, 9, 'Cook'],
};
// What can be trained, on what (the pose somebody takes there), what it is good for, and what the body says when it has had enough.
export const TRAITS = {
  stamina: {
    name: 'Stamina',
    on: ['run'],
    verb: 'Run',
    good: 'You run farther before you are out of breath.',
    enough: 'Your legs have run nowhere for long enough today.',
  },
  strength: {
    name: 'Strength',
    on: ['lift', 'curl'],
    verb: 'Lift',
    good: 'You throw farther and climb faster.',
    enough: 'Your arms have had enough for today.',
  },
  balance: {
    name: 'Balance',
    on: ['yoga'],
    verb: 'Stretch',
    good: 'Your hands are steadier when you aim.',
    enough: 'You are as calm as anybody can be in one day.',
  },
};
export const SET = 8,
  DAILY = 5,
  HOTEL = 60,
  MOST_FED = 12,
  MOST_REST = 18;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  num = (v, a, b) => clamp(Number.isFinite(v) ? v : a, a, b);
export const traitOf = (act) => Object.keys(TRAITS).find((k) => TRAITS[k].on.includes(act)) || null;
export const tidy = (o) => ({
  stamina: num(o?.stamina, 0, 1),
  strength: num(o?.strength, 0, 1),
  balance: num(o?.balance, 0, 1),
  fed: num(o?.fed, 0, 1e9),
  rest: num(o?.rest, 0, 1e9),
  day: num(o?.day, 0, 1e9),
  done: {
    stamina: num(o?.done?.stamina, 0, 99),
    strength: num(o?.done?.strength, 0, 99),
    balance: num(o?.done?.balance, 0, 99),
  },
});
// Seconds somebody can run at full speed.
export const breath = (stamina, fed) => 30 * (1 + 1.5 * stamina) * (fed ? 1.2 : 1);
// How fast somebody runs who is out of breath, compared with before. Still faster than any walk.
export const winded = (out) => (out ? 0.84 : 1);
// How much the hands sway and shots stray, compared with somebody who did nothing for it. air: 0 out of breath, 1 rested.
export const steady = (balance, rested, air = 1) =>
  (1 - 0.35 * balance) * (rested ? 0.8 : 1) * (1 + 0.5 * (1 - clamp(air, 0, 1)));
// How fast wounds close.
export const mends = (fed, rested) => 1 + (fed ? 0.6 : 0) + (rested ? 0.25 : 0);
// Throwing and climbing.
export const reach = (strength) => 1 + 0.25 * strength;
// One repetition: where the weight is (0 to 1), n of them done; every one a little quicker.
export const swing = (t, n = 0) => 0.5 - 0.5 * Math.cos(t * (1.9 + n * 0.09));
// How good a press was: 1 at the top, 0 where it counts for nothing.
export const beat = (x) => (x >= 0.8 ? 1 : x >= 0.55 ? 0.5 : 0);
// What a set is worth. Beginners learn fastest, and after a few sets a day nothing more goes in.
export const gain = (level, quality, done) => (done >= DAILY ? 0 : 0.03 * quality * (1 - 0.75 * level));
// Running about is training too, but only up to the middle.
export const effort = (level, metres) => (level >= 0.5 ? 0 : metres * 1.2e-5);
export const hoursOf = (until, now) => Math.max(0, until - now);
// How long somebody sleeps who lies down at hour h: until seven, or three hours by day.
export const wakeAt = (h) => (h >= 19 || h < 4.5 ? (((7 - h) % 24) + 24) % 24 : 3);
export const DREAMS = [
  'You dream of a queue. It moves.',
  'You dream that everybody has five fingers.',
  'You dream of a door that opens when you want it to.',
  'You dream that somebody asks how you are and waits for the answer.',
  'You dream of rain that falls upwards. Nobody mentions it.',
  'You dream that you are a teaspoon. It is restful.',
];
const nice = (h) => {
    const m = Math.floor(h * 60 + 0.01) % 1440,
      a = Math.floor(m / 60);
    return (a % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (a < 12 ? ' AM' : ' PM');
  },
  dollars = (n) => '$' + n.toLocaleString('en-US');
const el = (t, text, c) => {
  const e = document.createElement(t);
  if (text) e.textContent = text;
  if (c) e.className = c;
  return e;
};

export class Vigor {
  constructor(E) {
    this.E = E;
    this.air = 1;
    this.out = false;
    this.on = null;
    this.t = 0;
    this.saveT = 0;
    this.shown = '';
    this.low = 0;
    this.load();
    $('trainStop').onclick = () => this.stop();
    $('trainDo').onclick = () => this.press();
  }
  load() {
    try {
      this.me = tidy(JSON.parse(localStorage.getItem(KEY)));
    } catch {
      this.me = tidy();
    }
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.me));
    } catch {}
  }
  reset() {
    this.drop();
    this.me.fed = this.me.rest = 0;
    this.me.day = 0;
    this.air = 1;
    this.out = false;
    this.save();
  }
  get now() {
    return this.E.town.now;
  }
  get fed() {
    return this.me.fed > this.now;
  }
  get rested() {
    return this.me.rest > this.now;
  }
  get busy() {
    return !!this.on;
  }
  // What the player's figure does, for the view from behind.
  get act() {
    const o = this.on;
    return o?.kind === 'eat' ? 'eat' : o?.kind === 'train' ? o.s.act : null;
  }
  // ---------- What is near ----------
  find() {
    const E = this.E,
      p = E.player,
      L = E.life;
    if (!p.grounded || E.getVehicle() || E.bikes.on || E.toss?.held) return null;
    let best = null,
      d0 = 1.5;
    const near = (d, o) => {
      if (d < d0) {
        d0 = d;
        best = o;
      }
    };
    for (const ch of E.localChunks()) {
      for (const s of ch.spots || []) this.spot(s, near);
      for (const b of ch.buildings || [])
        if (Math.abs(b.x - p.x) < b.w / 2 + 1 && Math.abs(b.z - p.z) < b.d / 2 + 1)
          for (const r of b.rooms || [])
            if (r?.spots && Math.abs((b.floors?.[r.f] ?? 0) - p.y) < 1.5) for (const s of r.spots) this.spot(s, near);
      for (const q of ch.parts) {
        const S = SNACKS[q.name],
          bed = q.name === 'Bed' || q.id?.includes('/quarters.bed#');
        if ((!S && !bed) || !q.alive || q.occupied || Math.abs(q.y - q.h / 2 - p.y) > 1) continue;
        const d = Math.hypot(Math.max(0, Math.abs(p.x - q.x) - q.w / 2), Math.max(0, Math.abs(p.z - q.z) - q.d / 2));
        if (d > 1.1) continue;
        const mine = q.b && E.flat.mine(q.b, q.level);
        if (bed) {
          const own = mine || q.id.startsWith('0,7:');
          if (own || q.b?.use === 'hotel') near(d + 0.2, { what: 'bed', p: q, own });
          continue;
        }
        if (q.name === 'Kitchen') {
          if (mine) near(d + 0.2, { what: 'snack', S, p: q });
          continue;
        }
        if (
          (q.name === 'Food cart' &&
            !L.people.some((o) => o.staff && o.state === 'act' && Math.hypot(o.x - q.x, o.z - q.z) < 2.4)) ||
          (q.name === 'Pastry case' && !E.isOpen(q.b?.use))
        )
          continue;
        near(d + 0.35, { what: 'snack', S, p: q });
      }
    }
    return best;
  }
  spot(s, near) {
    if (s.used || s.staff || (s.p && !s.p.alive)) return;
    const E = this.E,
      p = E.player,
      k = traitOf(s.act),
      meal = (s.act === 'eat' || s.act === 'drink') && s.b && MEALS[s.b.use];
    if ((!k && !meal) || Math.abs(s.y - p.y) > 1 || (s.b && !E.isOpen(s.b.use))) return;
    const d = Math.min(Math.hypot(s.x - p.x, s.z - p.z), Math.hypot(s.ax - p.x, s.az - p.z));
    if (d < 1.35) near(d, k ? { what: 'train', k, s } : { what: 'eat', S: meal, s });
  }
  hint() {
    const o = this.on;
    if (o) return o.kind === 'train' ? 'E at the top · walk away to stop' : o.kind === 'eat' ? 'E · Get up' : null;
    const n = this.at;
    if (!n) return null;
    if (n.what === 'train') return 'E · ' + TRAITS[n.k].verb + ' (' + TRAITS[n.k].name.toLowerCase() + ')';
    if (n.what === 'eat') return 'E · Sit down · ' + n.S[0] + ' · ' + dollars(n.S[1]);
    if (n.what === 'bed')
      return (
        'E · Sleep until ' + nice(this.E.life.hour + wakeAt(this.E.life.hour)) + (n.own ? '' : ' · ' + dollars(HOTEL))
      );
    return 'E · ' + n.S[3] + ' ' + n.S[0] + (n.S[1] ? ' · ' + dollars(n.S[1]) : '');
  }
  interact() {
    if (this.on) return this.press();
    const n = (this.at = this.find());
    if (!n) return false;
    const E = this.E;
    if (E.chased()) {
      if (n.what === 'train' || n.what === 'snack') return false;
      E.notify(n.what === 'bed' ? 'Nobody can sleep with that much shouting.' : 'There is no time to sit down.');
      return true;
    }
    if (n.what === 'train') return this.train(n);
    if (n.what === 'eat') return this.sit(n);
    if (n.what === 'bed') return this.lie(n);
    return this.snack(n);
  }
  pay(n) {
    const E = this.E;
    if (n && !E.heist.wallet.spend(n)) {
      E.notify('That is ' + dollars(n) + ', in cash');
      return false;
    }
    if (n) E.heist.saveMoney();
    return true;
  }
  // Is there anything left on the shelf? What the player eats is gone.
  stock(b) {
    const T = this.E.town,
      s = b && T.shop(b);
    if (s && T.ledger.stock(s) < 1) {
      this.E.notify('Sold out. They wait for a delivery, like everybody.');
      return false;
    }
    if (s) T.sold(b);
    return true;
  }
  feed(h) {
    const now = this.now;
    this.me.fed = Math.min(now + MOST_FED, Math.max(now, this.me.fed) + h);
    this.air = 1;
    this.save();
  }
  snack(n) {
    const E = this.E,
      q = n.p;
    if ((q.name === 'Pastry case' && !this.stock(q.b)) || !this.pay(n.S[1])) return true;
    E.reachFor({ x: q.x, y: q.y + 0.1, z: q.z, d: 0 }, 0.8);
    E.sound('cutlery', 0.5);
    this.feed(n.S[2]);
    E.notify(
      (n.S[1] ? 'You eat ' + n.S[0] + ', but not the paper' : 'You cook, and eat it as well') +
        ' · wounds heal faster until ' +
        nice(this.me.fed % 24),
    );
    return true;
  }
  // ---------- Sitting, lifting ----------
  hold(kind, s, more) {
    const E = this.E,
      p = E.player;
    s.used = this;
    this.on = { kind, s, t: 0, back: [p.x, p.y, p.z], free: false, ...more };
    Object.assign(p, {
      x: s.x,
      z: s.z,
      y: s.y,
      vy: 0,
      mx: 0,
      mz: 0,
      yaw: s.yaw + Math.PI,
      pitch: kind === 'eat' ? -0.42 : -0.05,
    });
    this.at = null;
    E.outside.turned = s.yaw;
  }
  sit(n) {
    if (!this.stock(n.s.b) || !this.pay(n.S[1])) return true;
    this.hold('eat', n.s, { S: n.S, len: 9, bite: 0 });
    this.E.sound('step', 0.6);
    return true;
  }
  train(n) {
    const E = this.E,
      T = TRAITS[n.k];
    if (this.me.done[n.k] >= DAILY) {
      E.notify(T.enough);
      return true;
    }
    this.hold('train', n.s, { k: n.k, n: 0, sum: 0, say: 'Press E when the bar is in the green' });
    $('train').classList.remove('hidden');
    this.hud(true);
    return true;
  }
  press() {
    const o = this.on,
      E = this.E;
    if (!o) return false;
    if (o.kind === 'sleep') return true;
    if (o.kind === 'eat') {
      this.stop();
      return true;
    }
    if (o.t < 0.25) return true;
    const q = beat(swing(o.t, o.n));
    o.sum += q;
    o.n++;
    o.t = 0;
    o.say = q === 1 ? 'Good' : q ? 'Nearly' : 'That was the wrong moment';
    E.sound(o.k === 'balance' ? 'cutlery' : q ? 'safeBolt' : 'step', q ? 0.35 : 0.7);
    if (o.n >= SET) this.finish();
    this.hud(true);
    return true;
  }
  finish() {
    const o = this.on,
      E = this.E,
      T = TRAITS[o.k],
      m = this.me,
      q = o.sum / SET,
      g = gain(m[o.k], q, m.done[o.k]);
    const was = Math.floor(m[o.k] * 20);
    m[o.k] = Math.min(1, m[o.k] + g);
    m.done[o.k]++;
    this.save();
    this.stop();
    if (!E.chased() && E.cover.story) E.cover.cover.value = Math.max(0, E.cover.cover.value - 4 * q);
    E.sound(q > 0.4 ? 'good' : 'bad');
    E.notify(
      q < 0.3
        ? 'You were mostly in the way of the ' + (o.k === 'balance' ? 'mat' : 'machine')
        : Math.floor(m[o.k] * 20) > was
          ? T.name + ' ' + Math.floor(m[o.k] * 20) + ' of 20. ' + T.good
          : 'A set done. ' +
            (DAILY - m.done[o.k] > 0 ? DAILY - m.done[o.k] + ' more today would still help.' : T.enough),
    );
  }
  stop() {
    const o = this.on;
    if (!o) return;
    const p = this.E.player;
    o.s && (o.s.used = null);
    this.on = null;
    $('train').classList.add('hidden');
    $('sleep').classList.remove('on');
    if (o.back) Object.assign(p, { x: o.back[0], y: o.back[1] + 0.01, z: o.back[2] });
  }
  // The player is taken somewhere else: nobody puts them back.
  drop() {
    if (this.on) this.on.back = null;
    this.stop();
    this.at = null;
    this.low = 0;
  }
  // Called by move() while busy: whoever walks, gets up.
  moved(on) {
    const o = this.on;
    if (!on) o.free = true;
    else if (o.free && o.kind !== 'sleep') this.stop();
  }
  // ---------- Sleep ----------
  lie(n) {
    const E = this.E;
    if (
      E.atWar ||
      E.jobs.on ||
      E.caper.on ||
      E.sports.on ||
      (E.fire.list.length && E.fire.list.some((f) => f.b === E.insideBuilding()))
    ) {
      E.notify('Not now. There is too much going on to close both eyes.');
      return true;
    }
    if (!n.own && !this.pay(HOTEL)) return true;
    const h = wakeAt(E.life.hour);
    this.on = { kind: 'sleep', t: 0, h, from: E.life.hour, left: h, free: false };
    $('dream').textContent = DREAMS[Math.floor(Math.random() * DREAMS.length)];
    $('sleep').classList.add('on');
    E.phone.open(false);
    return true;
  }
  // The night passes behind closed eyes: the clock in quarters of an hour, so that shops, papers and weather keep up.
  night(dt) {
    const o = this.on,
      E = this.E;
    o.t += dt;
    if (o.t > 1.4 && o.left > 0) {
      const s = Math.min(o.left, (o.h * dt) / 3.2);
      o.left -= s;
      E.passTime(s);
    }
    $('dreamClock').textContent = nice(E.life.hour);
    if (o.left <= 0 && !o.woke) {
      o.woke = true;
      o.t = 9;
      const now = this.now;
      this.me.rest = now + Math.min(MOST_REST, o.h * 2.4);
      this.save();
      E.pursuit.health.fill();
      E.pursuit.render();
      this.air = 1;
      this.out = false;
      if (E.cover.story) E.cover.cover.value = 0;
      E.wake();
      $('sleep').classList.remove('on');
    }
    if (o.woke && o.t > 9.6) {
      this.stop();
      E.notify('Rested until ' + nice(this.me.rest % 24) + ' · steadier hands, faster healing');
    }
  }
  // ---------- Every frame ----------
  // How fast the player runs just now, and what it takes. Called by move().
  run(running, dt) {
    if (running && !this.E.fold?.light) {
      this.air = Math.max(0, this.air - dt / breath(this.me.stamina, this.fed));
      if (this.air <= 0) this.out = true;
    }
    return running ? winded(this.out) : 1;
  }
  update(dt) {
    const E = this.E,
      m = this.me,
      p = E.player,
      o = this.on;
    const moving = Math.hypot(p.x - (this.x ?? p.x), p.z - (this.z ?? p.z));
    this.x = p.x;
    this.z = p.z;
    const day = E.town.day || 0;
    if (m.day !== day) {
      m.day = day;
      m.done = { stamina: 0, strength: 0, balance: 0 };
    }
    if (!E.running()) {
      this.air = Math.min(1, this.air + dt / 9);
      if (this.air > 0.3) this.out = false;
    } else if (moving < 2 && E.onFoot()) m.stamina = Math.min(1, m.stamina + effort(m.stamina, moving));
    if (E.bikes.on && !E.bikes.on.kind && moving < 2)
      m.stamina = Math.min(1, m.stamina + effort(m.stamina, moving * 0.6));
    E.pursuit.health.boost = mends(this.fed, this.rested);
    E.weapons.steady = steady(m.balance, this.rested, this.air);
    if ((this.t -= dt) <= 0) {
      this.t = 0.2;
      this.at = o || E.getVehicle() ? null : this.find();
      if ((this.saveT += 0.2) > 20) {
        this.saveT = 0;
        this.save();
      }
    }
    const low =
      o?.kind === 'eat'
        ? -0.42
        : o?.kind === 'train' && o.s.act === 'yoga'
          ? -0.5
          : o?.kind === 'train' && o.s.act === 'lift'
            ? -0.55
            : 0;
    this.low += (low - this.low) * Math.min(1, dt * 6);
    if (o?.kind === 'sleep') this.night(dt);
    else if (o) {
      o.t += dt;
      if ((o.s.p && !o.s.p.alive) || (E.chased() && !o.scared)) {
        o.scared = true;
        this.stop();
      } else if (o.kind === 'eat') {
        if ((o.bite -= dt) <= 0) {
          o.bite = 1.5 + Math.random() * 0.6;
          E.sound('cutlery', 0.5);
        }
        if (!E.weapons.calm) p.pitch = -0.42 - 0.05 * Math.max(0, Math.sin(o.t * 2.4));
        if (o.t >= o.len) {
          this.feed(o.S[2]);
          if (E.cover.story) E.cover.cover.value = Math.max(0, E.cover.cover.value - 8);
          this.stop();
          E.notify('That was food · wounds heal faster until ' + nice(m.fed % 24));
        }
      } else if (o.t > 7) {
        o.n++;
        o.t = 0;
        o.say = 'Now would have been good';
        if (o.n >= SET) this.finish();
      }
    }
    this.hud();
  }
  hud(now) {
    const o = this.on;
    if (o?.kind === 'train') {
      $('trainFill').style.width = (swing(o.t, o.n) * 100).toFixed(1) + '%';
      if (now) {
        $('trainTitle').textContent = TRAITS[o.k].name + ' · ' + o.n + ' of ' + SET;
        $('trainSay').textContent = o.say;
      }
    }
    const a = this.air < 0.985,
      k = (a ? Math.round(this.air * 100) : -1) + '|' + this.out + '|' + this.fed + '|' + this.rested;
    if (k === this.shown) return;
    this.shown = k;
    $('breath').classList.toggle('on', a);
    $('breath').classList.toggle('out', this.out);
    $('breath').style.setProperty('--v', Math.round(this.air * 100));
    $('fedMark').classList.toggle('hidden', !this.fed);
    $('restMark').classList.toggle('hidden', !this.rested);
  }
  // ---------- The page on the phone ----------
  screen(B) {
    const m = this.me,
      now = this.now,
      c = el('div', '', 'phone-card');
    c.append(
      el('b', 'How you are'),
      el(
        'p',
        this.fed
          ? 'Fed for another ' +
              Math.ceil(hoursOf(m.fed, now)) +
              ' hours: wounds heal faster, and you have more breath.'
          : 'You could eat. You do not have to: it only makes you heal faster and run longer.',
      ),
      el(
        'p',
        this.rested
          ? 'Rested for another ' + Math.ceil(hoursOf(m.rest, now)) + ' hours: steady hands.'
          : 'A night in a bed gives you steadier hands and a clear face. There is one at the embassy.',
      ),
    );
    B.append(c);
    for (const [k, T] of Object.entries(TRAITS)) {
      const d = el('div', '', 'phone-card'),
        b = el('div', '', 'bar'),
        i = el('i');
      i.style.width = (m[k] * 100).toFixed(0) + '%';
      b.append(i);
      d.append(
        el('b', T.name + ' · ' + Math.floor(m[k] * 20) + ' of 20'),
        b,
        el(
          'p',
          T.good + ' ' + (m.done[k] >= DAILY ? 'Enough for today.' : DAILY - m.done[k] + ' more sets help today.'),
        ),
      );
      B.append(d);
    }
    B.append(
      el(
        'p',
        'Gyms have machines for all three. Running and cycling through the city count a little as well.',
        'phone-note',
      ),
    );
  }
}
