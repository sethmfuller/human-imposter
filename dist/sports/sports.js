// What people do for fun: where it can be done, the records, the panel (races, courts, arcade machines), the little display while playing, and the page on the phone.
// Pure: book() (records as they are saved) and reward(). The games themselves are in race.js, hoops.js, angling.js and arcade.js. Sports reaches the running game through E, the engine helpers from game.js.
import { EVENTS, Race, prize, nth, clock } from './race.js';
import { Hoops, WORD, meter } from './hoops.js';
import { Angling, FISH, worth, jettyAt } from './angling.js';
import { MACHINES, COIN, PURSE, W, H, scores, beaten, machine } from './arcade.js';
import { dollars } from '../player/heist.js';
const $ = (id) => document.getElementById(id),
  SAVE = 'human-imposter-sports-v1',
  num = (v, m = 1e7) => (Number.isFinite(v) && v > 0 ? Math.min(m, v) : 0);
export const STAKE = 40,
  BOARD = 2.3;
// Records, repaired if need be.
export function book(o) {
  const b = {
    races: {},
    solo: num(o?.solo, 9999),
    word: { won: num(o?.word?.won), lost: num(o?.word?.lost) },
    fish: {},
    arcade: {},
    purse: [],
  };
  for (const k in EVENTS) {
    const r = o?.races?.[k];
    b.races[k] = { won: num(r?.won), best: num(r?.best, 9999) };
  }
  for (const k in FISH) {
    const f = o?.fish?.[k];
    if (num(f?.n)) b.fish[k] = { n: num(f.n), kilos: num(f.kilos, 99) };
  }
  for (const k in MACHINES) {
    b.arcade[k] = num(o?.arcade?.[k], 1e6);
    if (Array.isArray(o?.purse) && o.purse.includes(k)) b.purse.push(k);
  }
  return b;
}
// What passers-by throw into the hat after a minute at the hoop.
export const reward = (points) => (points < 6 ? 0 : Math.round(points * 1.5));
const el = (q, x, c) => {
  const e = document.createElement(q);
  if (x) e.textContent = x;
  if (c) e.className = c;
  return e;
};
export class Sports {
  constructor(E) {
    this.E = E;
    this.race = new Race(E);
    this.hoops = new Hoops(E);
    this.fishing = new Angling(E);
    this.open = null;
    this.t = 0;
    this.meets = [];
    this.signs = [];
    this.said = '';
    this.game = null;
    this.keys = new Set();
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(SAVE) || 'null');
    } catch {}
    this.book = book(o);
    $('leaveSport').onclick = () => this.show(null);
    $('playQuit').onclick = () => this.stop();
    for (const b of document.querySelectorAll('#sportPad button')) {
      const k = b.dataset.k;
      b.onpointerdown = (e) => {
        e.preventDefault();
        this.keys.add(k);
      };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => this.keys.delete(k);
    }
  }
  save() {
    try {
      localStorage.setItem(SAVE, JSON.stringify(this.book));
    } catch {}
  }
  get foot() {
    return !!(this.hoops.on || this.fishing.on);
  }
  get on() {
    return this.foot || !!this.race.on;
  }
  get played() {
    const b = this.book;
    return !!(
      b.solo ||
      b.word.won ||
      b.word.lost ||
      Object.keys(b.fish).length ||
      Object.values(b.arcade).some((n) => n) ||
      Object.values(b.races).some((r) => r.best)
    );
  }
  get busy() {
    const E = this.E;
    return !!(
      E.chased() ||
      E.atWar ||
      E.jobs.on ||
      E.fold?.on ||
      E.flight?.on ||
      E.giant?.on ||
      E.titan?.on ||
      E.caper?.on
    );
  }
  point() {
    return this.race.point();
  }
  // The next gates, for the maps.
  route() {
    const o = this.race.on;
    if (!o) return null;
    const T = o.T,
      from = ((o.mine % T.long) + T.long) % T.long,
      out = [];
    for (let s = Math.max(0, from); s <= Math.min(T.long, from + 260); s += 6)
      out.push(T.at[Math.min(T.at.length - 1, Math.floor(s / T.step))].slice(0, 2));
    return out.length > 1 ? out : null;
  }
  // Somebody plays like a human. That is noticed, and liked.
  calm(n) {
    const C = this.E.cover;
    if (C.story && !C.cover.exposed) C.cover.value = Math.max(0, C.cover.value - n);
  }
  pay(n) {
    if (n > 0) {
      this.E.heist.wallet.earn(n);
      this.E.heist.saveMoney();
    }
  }
  // ---------- What is near ----------
  look() {
    const E = this.E,
      p = E.player,
      C = E.CELL,
      L = [];
    const X = Math.round(p.x / C),
      Z = Math.round(p.z / C);
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const ch = E.chunks.get(X + i + ',' + (Z + j));
        if (!ch?.detail) continue;
        const m = this.race.near(X + i, Z + j);
        if (!m) continue;
        if (ch.board === undefined) {
          ch.board = null;
          for (const d of [0, 3, -3, 6, -6, 9, -9])
            if (!E.blocked(m.x + d, 0.18, m.z - 7.3, 0.45)) {
              ch.board = { x: m.x + d, z: m.z - 7.3 };
              break;
            }
        }
        L.push({ ...m, board: ch.board });
      }
    this.meets = L.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    if (!this.signs.length && L.some((m) => m.board)) this.signs = [0, 1, 2].map(() => E.business.sign());
    const B = L.filter((m) => m.board);
    this.signs.forEach((o, i) => {
      const m = B[i];
      o.g.visible = !!m && !E.fold?.on;
      if (!m) return;
      o.g.position.set(m.board.x, 0.16, m.board.z);
      o.g.rotation.y = 0;
      if (o.k !== m.kind) {
        o.k = m.kind;
        this.paint(o, m.kind);
      }
    });
  }
  paint(o, k) {
    const g = o.c.getContext('2d'),
      D = EVENTS[k],
      line = (x, y, font, c) => {
        g.fillStyle = c;
        g.font = font;
        g.fillText(x, 96, y, 168);
      };
    g.textAlign = 'center';
    g.fillStyle = '#f4c542';
    g.fillRect(0, 0, 192, 256);
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? '#15181b' : '#f7f4ea';
        g.fillRect(i * 16, j * 16, 16, 16);
        g.fillRect(i * 16, 224 + j * 16, 16, 16);
      }
    line('RACE', 84, '900 48px sans-serif', '#15181b');
    line(D.name, 118, '700 25px sans-serif', '#15181b');
    line(D.fee ? dollars(D.fee) + ' to enter' : 'Free to enter', 152, '20px sans-serif', '#15181b');
    line(dollars(D.prize[0]), 190, '800 34px sans-serif', '#9a2f1f');
    line('for the least late', 212, '17px sans-serif', '#15181b');
    o.t.needsUpdate = true;
  }
  meetHere() {
    const p = this.E.player;
    return this.meets.find((m) => Math.abs(m.x - p.x) < 20 && Math.abs(m.z - p.z) < 7.5) || null;
  }
  cabinet() {
    const E = this.E,
      p = E.player;
    let best = null,
      m = 1.7;
    for (const ch of E.localChunks(p.x, p.z, 1))
      for (const c of [ch, ...(ch.sub || [])])
        for (const q of c.parts || [])
          if (q.name === 'Arcade cabinet' && q.alive && Math.abs(q.y - p.y - 0.9) < 1.3) {
            const dx = q.x - p.x,
              dz = q.z - p.z,
              d = Math.hypot(dx, dz);
            if (d < m && dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw) > d * 0.6) {
              m = d;
              best = q;
            }
          }
    return best;
  }
  here() {
    const E = this.E;
    if (this.on || this.open || E.getVehicle() || E.life.talkTarget()) return null;
    const p = E.player,
      m = this.meets[0];
    if (m?.board && Math.hypot(m.board.x - p.x, m.board.z - p.z) < BOARD && p.y < 1) return { what: 'race', m };
    const j = p.y < -4 && p.y > -9 && this.fishing.near();
    if (j) return { what: 'fish', j };
    const h = this.hoops.near(6.5);
    if (h) return { what: 'court', h };
    if (E.indoors?.()) {
      const c = this.cabinet();
      if (c) return { what: 'arcade', c };
    }
    return null;
  }
  hint() {
    if (this.hoops.on) {
      const o = this.hoops.on;
      return this.hoops.mine && !this.hoops.placed
        ? 'Stand in the ring on the ground'
        : this.hoops.mine
          ? 'Hold, and let go in the green to throw · E · Stop'
          : 'E · Stop playing';
    }
    const f = this.fishing.on;
    if (f)
      return f.step === 'ready'
        ? 'Hold, and let go to cast · E · Put the rod back'
        : f.step === 'bite'
          ? 'Now! Hold to reel'
          : f.step === 'reel'
            ? 'Hold to reel, let go when it pulls'
            : 'Watch the float · E · Put the rod back';
    const n = this.here();
    return !n
      ? null
      : n.what === 'race'
        ? 'E · ' + EVENTS[n.m.kind].name
        : n.what === 'fish'
          ? 'E · Take a rod'
          : n.what === 'court'
            ? 'E · Play basketball'
            : 'E · Play ' + MACHINES[machine(n.c.x, n.c.z)].name + ' · ' + dollars(COIN);
  }
  hintCar() {
    if (this.on || this.busy) return null;
    const v = this.E.getVehicle(),
      m = v && v.type !== 'tank' && !v.wreck && v.y < 1.2 && this.meetHere();
    return m
      ? 'F · ' + EVENTS[m.kind].name + ' · ' + (EVENTS[m.kind].fee ? dollars(EVENTS[m.kind].fee) : 'free')
      : null;
  }
  press() {
    const E = this.E;
    if (!this.hintCar()) return false;
    if (Math.abs(E.getVehicle().speed) > 1.5) {
      E.notify('Stop first. They want to look at your wheels.');
      return true;
    }
    this.show({ what: 'race', m: this.meetHere() });
    return true;
  }
  interact() {
    const E = this.E;
    if (this.foot) {
      this.stop();
      return true;
    }
    const n = this.here();
    if (!n) return false;
    if (this.busy) {
      E.notify('Not now. You would not enjoy it, and that would show.');
      return true;
    }
    if (n.what === 'fish') {
      this.fishing.begin(n.j);
      this.hud();
      return true;
    }
    this.show(n);
    return true;
  }
  // ---------- Playing ----------
  stop(why) {
    const E = this.E,
      f = this.fishing.on,
      r = this.race.on;
    if (!this.on) return;
    if (f) {
      if (f.caught) this.calm(Math.min(20, f.caught * 5));
      if (!why && f.caught) why = f.caught + ' caught, ' + dollars(f.earned) + ' from the cool box.';
    }
    this.race.stop();
    this.hoops.stop();
    this.fishing.stop();
    if (this.fishing.fish) this.fishing.fish.visible = false;
    $('play').classList.add('hidden');
    this.said = '';
    if (why) E.notify(why);
  }
  drop() {
    this.show(null);
    this.stop();
  }
  startRace(m) {
    const E = this.E,
      D = EVENTS[m.kind],
      v = E.getVehicle();
    if (this.busy) return 'Not now.';
    if (!v) return 'You need a car. They are quite strict about that.';
    if (v.type === 'tank') return 'Not in that.';
    if (!E.heist.wallet.spend(D.fee)) return 'That is ' + dollars(D.fee) + ', in cash';
    E.heist.saveMoney();
    if (!this.race.begin(m)) {
      E.heist.wallet.earn(D.fee);
      E.heist.saveMoney();
      return 'The road is closed today. Your money is back.';
    }
    this.show(null);
    this.hud();
    return null;
  }
  ended(r) {
    const E = this.E,
      b = this.book;
    if (r.why) {
      this.stop(r.why);
      return;
    }
    const k = r.kind,
      n = prize(k, r.place),
      R = b.races[k],
      first = r.place === 1;
    this.pay(n);
    const best = !R.best || r.time < R.best;
    if (best) R.best = r.time;
    if (first) R.won++;
    this.save();
    const x = E.player.x,
      z = E.player.z;
    this.stop();
    this.calm(first ? 6 : 14);
    E.sound(n ? 'good' : 'bad');
    E.notify(
      (first ? 'First! ' : 'You are ' + nth(r.place) + '. ' + (r.name ? r.name + ' was less late. ' : '')) +
        (n ? dollars(n) + ' · ' : '') +
        clock(r.time) +
        (best ? ', your best' : ''),
    );
    if (first) E.paper.log('race', { race: EVENTS[k].name, time: clock(r.time) }, x, z);
  }
  update(dt) {
    const E = this.E;
    if ((this.t -= dt) <= 0) {
      this.t = 0.7;
      this.look();
    }
    if (!this.on) return;
    if (E.atWar || E.fold?.on) {
      this.stop('Everybody goes home.');
      return;
    }
    const hold = E.holding();
    if (this.race.on) {
      const r = this.race.update(dt);
      if (r) {
        this.ended(r);
        return;
      }
    }
    if (this.hoops.on) {
      const o = this.hoops.on,
        r = this.hoops.update(dt, hold);
      if (E.chased()) {
        this.stop('Game over. They are after you.');
        return;
      }
      if (r) {
        if (r.why) {
          this.stop(r.why);
          return;
        }
        const b = this.book;
        if ('points' in r) {
          const best = r.points > b.solo,
            n = reward(r.points);
          if (best) b.solo = r.points;
          this.pay(n);
          this.calm(10);
          this.stop(
            r.points +
              ' points' +
              (best ? ', your best' : ', your best is ' + b.solo) +
              (n ? ' · ' + dollars(n) + ' in the hat' : ''),
          );
        } else {
          b.word[r.won ? 'won' : 'lost']++;
          if (r.won) this.pay(STAKE);
          this.calm(r.won ? 8 : 16);
          this.stop(
            r.won
              ? 'You win ' + dollars(STAKE) + '. They are human now, and are trying not to show it.'
              : 'HUMAN. For a moment everybody looked at you. Then they laughed, all at the same time.',
          );
        }
        this.save();
        return;
      }
    }
    if (this.fishing.on) {
      if (E.chased()) {
        this.stop('You drop the rod.');
        return;
      }
      const f = this.fishing.on,
        r = this.fishing.update(dt, hold);
      f.turning = f.step === 'reel' && hold;
      if (r?.why) {
        this.stop(r.why);
        return;
      }
      if (r?.fish) {
        const c = r.fish,
          n = worth(c),
          q = (this.book.fish[c.kind] ||= { n: 0, kilos: 0 }),
          best = c.kilos > q.kilos && q.n > 0;
        q.n++;
        q.kilos = Math.max(q.kilos, c.kilos);
        this.save();
        this.pay(n);
        E.notify(
          FISH[c.kind].name +
            (c.kilos ? ', ' + c.kilos.toFixed(1) + ' kg' + (best ? ', your biggest' : '') : '') +
            ' · ' +
            dollars(n) +
            ' · ' +
            FISH[c.kind].say,
        );
      }
    }
    this.hud();
  }
  draw(dt) {
    this.hoops.draw(dt);
    this.fishing.draw(dt);
  }
  // The little display: a title, a line, and a meter with a green part.
  hud() {
    const box = $('play');
    if (!this.on) {
      box.classList.add('hidden');
      return;
    }
    let title = '',
      line = '',
      zone = null,
      fill = 0,
      warn = false;
    const r = this.race.on,
      h = this.hoops.on,
      f = this.fishing.on;
    if (r) {
      title = r.t < 0 ? String(Math.ceil(-r.t)) : nth(r.place) + ' of ' + (r.rivals.length + 1);
      line =
        r.t < 0
          ? r.D.name + '. Wait for it.'
          : clock(r.t) + ' · gate ' + Math.min(r.gate + 1, r.T.gates.length + 1) + ' of ' + (r.T.gates.length + 1);
    } else if (h) {
      const m = this.hoops.mine && this.hoops.placed;
      if (h.kind === 'solo') {
        title = h.points + (h.points === 1 ? ' point' : ' points');
        line = Math.ceil(h.left) + ' s left' + (h.row >= 2 ? ' · ' + h.row + ' in a row' : '');
      } else {
        const w = h.word;
        title = 'You: ' + w.text('you') + ' · ' + h.p.name.split(' ')[0] + ': ' + w.text('them');
        line = w.over
          ? ''
          : w.turn === 'them'
            ? w.copy
              ? 'They have to copy your throw'
              : 'They choose a place'
            : w.copy
              ? 'Copy it, from the ring on the ground'
              : 'Throw from wherever you like';
      }
      if (m) {
        zone = [h.want - 0.028, h.want + 0.028];
        fill = h.press ? meter(h.hold) : 0;
      }
    } else {
      title =
        f.step === 'reel'
          ? FISH[f.fish.kind].fight > 0.7
            ? 'Something big'
            : 'Something is on the line'
          : f.caught
            ? f.caught + ' caught · ' + dollars(f.earned)
            : 'Fishing';
      line = {
        ready: 'Turn to the water. The longer you hold, the farther it goes.',
        fly: '',
        wait: 'Nothing yet. That is the point of it.',
        bite: 'It is under! Now!',
        reel: f.s ? f.s.line.toFixed(1) + ' m of line' : '',
        show: '',
      }[f.step];
      if (f.step === 'reel') {
        zone = [0.12, 0.82];
        fill = f.s.pull;
        warn = fill > 0.82;
      } else if (f.step === 'ready' && f.press) {
        zone = [0, 1];
        fill = 1 - Math.abs(1 - ((f.hold / 1.1) % 2));
      }
    }
    const k = title + '|' + line;
    if (k !== this.said) {
      this.said = k;
      $('playTitle').textContent = title;
      $('playSay').textContent = line;
    }
    box.classList.remove('hidden');
    box.classList.toggle('racing', !!r);
    const M = $('playMeter');
    M.classList.toggle('hidden', !zone);
    if (zone) {
      M.firstElementChild.style.cssText =
        'left:' + Math.max(0, zone[0] * 100) + '%;width:' + (zone[1] - zone[0]) * 100 + '%';
      $('playFill').style.width = fill * 100 + '%';
      M.classList.toggle('warn', warn);
    }
    $('playQuit').textContent = r ? 'Give up' : 'Stop';
  }
  // ---------- The panel ----------
  show(n) {
    const was = this.open;
    if (!n && !was) return;
    this.open = n;
    if (!n) {
      cancelAnimationFrame(this.frame);
      this.game = null;
      this.keys.clear();
    }
    $('sport').classList.toggle('hidden', !n);
    if (!!n !== !!was) this.E.pauseFor(!!n, 'leaveSport');
    if (n) {
      $('sportNote').textContent = '';
      this.render();
    }
  }
  render() {
    const E = this.E,
      n = this.open,
      L = $('sportList'),
      b = this.book;
    L.replaceChildren();
    $('sportScreen').classList.add('hidden');
    $('sportPad').classList.add('hidden');
    for (const e of document.querySelectorAll('.cash-now')) e.textContent = dollars(E.heist.wallet.cash);
    const row = (name, text, label, go, off) => {
      const li = el('li'),
        a = el('div');
      a.append(el('b', name), el('p', text));
      li.append(a);
      if (label) {
        const q = el('button', label, 'primary');
        q.disabled = !!off;
        q.setAttribute('aria-label', label + ': ' + name);
        q.onclick = () => {
          q.blur();
          const t = go();
          if (t) $('sportNote').textContent = t;
        };
        li.append(q);
      }
      L.append(li);
    };
    if (n.what === 'race') {
      const D = EVENTS[n.m.kind],
        R = b.races[n.m.kind];
      $('sportName').textContent = D.name;
      $('sportAbout').textContent =
        D.text +
        ' Once round the block, or rather round several, through every gate. There are no other rules. They were asked.';
      row(
        'Drive',
        (D.fee ? dollars(D.fee) + ' to enter. ' : 'Free. ') +
          D.prize.map((p, i) => nth(i + 1) + ' ' + dollars(p)).join(', ') +
          '.',
        E.getVehicle() ? 'Start' : null,
        () => this.startRace(n.m),
        false,
      );
      if (!E.getVehicle()) row('You are on foot', 'Come back in a car, stop on the road here and press F.', null);
      row(
        'Your record',
        R.best
          ? clock(R.best) + ' · won ' + R.won + (R.won === 1 ? ' time' : ' times')
          : 'You have not finished this one yet.',
        null,
      );
    } else if (n.what === 'court') {
      $('sportName').textContent = 'The court';
      $('sportAbout').textContent =
        'A ring, three metres up, with no bottom. They have thought about it for years and are nearly sure that it is meant to be like that.';
      const go = (k) => {
        if (!this.hoops.begin(n.h, k)) return 'Nobody is near who has the time.';
        this.show(null);
        this.hud();
        return null;
      };
      row(
        'One minute',
        'As many points as you can. Three from far away, one more for each after two in a row.' +
          (b.solo ? ' Your best: ' + b.solo + '.' : ''),
        'Play',
        () => go('solo'),
      );
      row(
        WORD,
        'Against a resident. If one of you scores, the other has to do it from the same place, or gets a letter. Whoever has the whole word is human, and loses. ' +
          (b.word.won + b.word.lost
            ? 'Won ' + b.word.won + ', lost ' + b.word.lost + '.'
            : dollars(STAKE) + ' for the winner.'),
        'Play',
        () => go('word'),
      );
    } else this.table(n, row);
  }
  table(n, row) {
    const k = machine(n.c.x, n.c.z),
      M = MACHINES[k],
      b = this.book;
    $('sportName').textContent = M.name;
    $('sportAbout').textContent = M.how;
    row(
      'A game',
      b.purse.includes(k)
        ? 'The top of the list is yours.'
        : dollars(PURSE) + ' from the house for whoever gets to the top of the list.',
      dollars(COIN),
      () => this.play(k),
      false,
    );
    scores(k, b.arcade[k]).forEach((s, i) => row(i + 1 + '. ' + s.name, String(s.n), null));
  }
  play(k) {
    const E = this.E;
    if (!E.heist.wallet.spend(COIN)) return 'It takes ' + dollars(COIN) + ', in cash';
    E.heist.saveMoney();
    const g = (this.game = new MACHINES[k].make()),
      c = $('sportScreen'),
      x = c.getContext('2d');
    c.width = W * 2;
    c.height = H * 2;
    c.classList.remove('hidden');
    $('sportPad').classList.remove('hidden');
    $('sportList').replaceChildren();
    $('sportNote').textContent = '';
    this.keys.clear();
    let was = performance.now(),
      n = 0;
    const run = (now) => {
      if (this.game !== g) return;
      const dt = Math.min(0.05, (now - was) / 1000);
      was = now;
      const s = g.score;
      g.step(dt, this.input());
      if (g.score > s) E.sound('click', 0.6);
      x.setTransform(2, 0, 0, 2, 0, 0);
      g.draw(x);
      x.fillStyle = '#fff';
      x.font = '700 14px monospace';
      x.textAlign = 'left';
      x.fillText(String(g.score).padStart(5, '0'), 8, 16);
      if (g.over) {
        this.finish(k, g.score);
        return;
      }
      this.frame = requestAnimationFrame(run);
    };
    this.frame = requestAnimationFrame(run);
    return null;
  }
  finish(k, n) {
    const E = this.E,
      b = this.book,
      best = n > b.arcade[k];
    this.game = null;
    if (best) b.arcade[k] = n;
    let t = n + ' points' + (best ? ', your best.' : '.');
    if (beaten(k, n) && !b.purse.includes(k)) {
      b.purse.push(k);
      this.pay(PURSE);
      t += ' The top of the list! The house pays ' + dollars(PURSE) + '.';
      E.sound('good');
    } else E.sound(best ? 'good' : 'bad');
    this.calm(4);
    this.save();
    if (this.open) {
      this.render();
      $('sportNote').textContent = t;
    }
  }
  input() {
    const k = this.keys,
      h = (...a) => a.some((q) => k.has(q));
    return {
      x: (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA') ? 1 : 0),
      y: (h('ArrowDown', 'KeyS') ? 1 : 0) - (h('ArrowUp', 'KeyW') ? 1 : 0),
      go: h('Space', 'Enter'),
    };
  }
  // Keys while the panel is open. Returns whether they are meant for it.
  key(e, down) {
    if (!down) {
      this.keys.delete(e.code);
      return;
    }
    if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      this.show(null);
      return;
    }
    if (this.game) {
      this.keys.add(e.code);
      if (e.code !== 'Tab') e.preventDefault();
    }
  }
  // ---------- The page on the phone ----------
  places() {
    const E = this.E,
      p = E.player,
      C = E.CELL,
      X = Math.round(p.x / C),
      Z = Math.round(p.z / C),
      near = {};
    const offer = (k, x, z, name) => {
      const d = Math.hypot(x - p.x, z - p.z);
      if (!near[k] || d < near[k].d) near[k] = { x, z, name, d };
    };
    for (let i = -7; i <= 7; i++)
      for (let j = -7; j <= 7; j++) {
        const l = E.layoutAt((X + i) * C, (Z + j) * C),
          ix = X + i,
          iz = Z + j;
        if (l.estate) continue;
        const m = this.race.near(ix, iz);
        if (m) offer(m.kind, m.x, m.z - 3, EVENTS[m.kind].name);
        for (const s in l.sides || {})
          if (l.sides[s].kind === 'court')
            offer(
              'court',
              l.x + (s === 'e' ? 24 : s === 'w' ? -24 : 0),
              l.z + (s === 's' ? 24 : s === 'n' ? -24 : 0),
              'The court',
            );
        for (const b of l.bs || []) if (b.use === 'arcade') offer('arcade', b.x, b.z + b.d / 2 + 1.5, b.name);
        if (l.valley) {
          const q = jettyAt(l);
          if (q) offer('fish', q.x, q.z - q.s * 6, 'The jetty');
        }
      }
    return near;
  }
  screen(B, el, phone) {
    const b = this.book,
      P = this.places(),
      card = (name, text, q) => {
        const c = el('div', '', 'phone-card');
        c.append(el('b', name), el('p', text));
        if (q) {
          const row = el('div', '', 'phone-row'),
            w = el('button', 'Show the way · ' + Math.round(q.d) + ' m');
          w.onclick = () => {
            phone.set(q.x, q.z, q.name);
            phone.go('map');
          };
          row.append(w);
          c.append(row);
        } else c.append(el('p', 'None near here.'));
        B.append(c);
      };
    for (const k in EVENTS) {
      const D = EVENTS[k],
        R = b.races[k];
      card(
        D.name,
        'A race · ' +
          (D.fee ? dollars(D.fee) + ' to enter' : 'free') +
          ' · ' +
          dollars(D.prize[0]) +
          ' for the first' +
          (R.best ? ' · your best ' + clock(R.best) + ', won ' + R.won : ''),
        P[k],
      );
    }
    card(
      'Basketball',
      (b.solo ? 'Your best minute: ' + b.solo + ' points' : 'A minute at the hoop') +
        ' · ' +
        WORD +
        ': won ' +
        b.word.won +
        ', lost ' +
        b.word.lost,
      P.court,
    );
    const F = Object.keys(b.fish),
      n = F.reduce((n, k) => n + b.fish[k].n, 0),
      big = F.reduce((a, k) => (b.fish[k].kilos > (a ? b.fish[a].kilos : 0) ? k : a), null);
    card(
      'Fishing',
      n
        ? n +
            ' caught, ' +
            F.length +
            ' of ' +
            Object.keys(FISH).length +
            ' kinds' +
            (big ? ' · the biggest: ' + FISH[big].name.toLowerCase() + ', ' + b.fish[big].kilos.toFixed(1) + ' kg' : '')
        : 'Jetties stand in the river valleys. The rods are there already.',
      P.fish,
    );
    card(
      'Arcade',
      Object.keys(MACHINES)
        .map((k) => MACHINES[k].name + ': ' + (b.arcade[k] || 'not played'))
        .join(' · '),
      P.arcade,
    );
  }
}
