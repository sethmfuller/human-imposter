// A bank robbery with a plan: look the bank over, choose a way in and two people to help, get in, get out, and meet afterwards.
// Pure: SIGHTS (what to look at), WAYS, CREW, ready(), minutes(), settle() and stars(). Caper plays it; the phone shows the plan. The bank itself is in heist.js.
export const SIGHTS = {
  cameras: {
    name: 'The cameras',
    find: 'Look at two of the cameras under the ceiling.',
    said: 'Three cameras. One of them watches a plant.',
  },
  guards: {
    name: 'The guards',
    find: 'Look at a warden on guard in the hall.',
    said: 'The guards stand very straight. They believe whoever stands straighter.',
  },
  vault: {
    name: 'The vault door',
    find: 'Look at the steel door from close by.',
    said: 'An old lock with a large wheel. Whoever built it liked wheels.',
  },
  back: {
    name: 'The wall behind',
    find: 'Go round to the back of the bank and look at the wall.',
    said: 'One layer of wall, then steel. On the other side of it: money.',
  },
};
// time: seconds until somebody notices. worth: what the buyers pay for each dollar taken. loop: the cameras show yesterday. trust: everybody in the bank believes it.
export const WAYS = {
  quiet: {
    name: 'Quietly',
    needs: ['cameras', 'vault'],
    time: 80,
    worth: 1.6,
    loop: true,
    text: 'The cameras show yesterday while you work on the lock. Go after closing time, when only the guards are there, and stay out of their sight.',
  },
  uniform: {
    name: 'As the inspectors',
    needs: ['cameras', 'guards'],
    time: 70,
    worth: 1.8,
    loop: true,
    trust: true,
    text: 'You have come to count the money. Everybody in the bank believes it, as long as nobody sees a weapon and it does not take too long.',
  },
  loud: {
    name: 'Through the wall',
    needs: ['back'],
    time: 40,
    worth: 1.4,
    text: 'A charge at the back opens the wall and the vault behind it. Everybody hears that. You have until the wardens arrive.',
  },
};
export const CREW = {
  quill: {
    name: 'Quill',
    role: 'The driver',
    cut: 0.1,
    text: 'Waits outside with a van, and sends the wardens the wrong way for a while.',
    hello: 'I have the van. I have also learned which one is the brake.',
  },
  pim: {
    name: 'Pim',
    role: 'Cameras and wires',
    cut: 0.12,
    text: 'Makes the cameras show yesterday, whatever the plan, and wins you more time.',
    hello: 'I have asked the cameras nicely. They will look at Tuesday again.',
  },
  oda: {
    name: 'Oda',
    role: 'Locks',
    cut: 0.12,
    text: 'Has the vault open in three seconds.',
    hello: 'A lock is only a door that is shy.',
  },
  brumm: {
    name: 'Brumm',
    role: 'Carries things',
    cut: 0.15,
    text: 'Has a second bag, and takes what you leave.',
    hello: 'I have two arms and two bags. I was surprised as well.',
  },
  sela: {
    name: 'Sela',
    role: 'Talks',
    cut: 0.1,
    text: 'Asks the guards about their day. They have waited years for that.',
    hello: 'I shall ask them how they are. Nobody ever does. It takes hours.',
  },
};
export const SIZE = 2,
  EXTRA = { time: 25, worth: 0.5, crack: 3, scouted: 6, grace: 18 },
  STAR = 0.08,
  REST = 24;
// What the plan still lacks, in one line, or null.
export function ready(plan) {
  const W = WAYS[plan.way];
  if (!plan.target) return 'Choose a bank first.';
  if (!W) return 'Choose a way in.';
  const m = W.needs.find((k) => !plan.seen.includes(k));
  if (m) return SIGHTS[m].find;
  return plan.crew.length < SIZE ? 'Choose ' + (plan.crew.length ? 'one more person.' : 'two people.') : null;
}
export const minutes = (plan) => WAYS[plan.way].time + (plan.crew.includes('pim') ? EXTRA.time : 0);
// loot: what was taken from the racks and is already in the player's pocket. Returns what everybody gets in the end.
export function settle(loot, plan, n = 0) {
  const gross = Math.round(loot * (WAYS[plan.way].worth + (plan.crew.includes('brumm') ? EXTRA.worth : 0) + n * STAR)),
    shares = plan.crew.map((k) => [k, Math.round(gross * CREW[k].cut)]);
  return { gross, shares, mine: gross - shares.reduce((s, [, v]) => s + v, 0) };
}
// Three stars: nobody came after you, in time, and nothing left behind.
export const stars = (o) => (o.seen ? 0 : 1) + (o.late ? 0 : 1) + (o.left ? 0 : 1);

const KEY = 'human-imposter-caper-v1',
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  hyp = Math.hypot;
const $ = (id) => document.getElementById(id);
export class Caper {
  constructor(E) {
    this.E = E;
    this.begin();
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    if (o && o.seed === E.seed()) {
      const p = o.plan || {};
      if (p.target && typeof p.target.key === 'string' && Number.isFinite(p.target.x) && Number.isFinite(p.target.z))
        this.plan.target = p.target;
      this.plan.seen = (Array.isArray(p.seen) ? p.seen : []).filter((k) => SIGHTS[k]);
      this.plan.way = WAYS[p.way] ? p.way : null;
      this.plan.crew = (Array.isArray(p.crew) ? p.crew : []).filter((k) => CREW[k]).slice(0, SIZE);
      this.done = Number.isInteger(o.done) ? o.done : 0;
      this.best = Number.isFinite(o.best) ? o.best : 0;
      this.cool = Number.isFinite(o.cool) ? o.cool : 0;
    }
  }
  begin() {
    this.plan = { target: null, seen: [], way: null, crew: [] };
    this.on = null;
    this.done = 0;
    this.best = 0;
    this.cool = 0;
    this.gaze = {};
    this.slow = 0;
  }
  reset() {
    this.abandon();
    this.begin();
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }
  save() {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ seed: this.E.seed(), plan: this.plan, done: this.done, best: this.best, cool: this.cool }),
      );
    } catch {}
  }
  // ---------- The plan ----------
  // The nearest banks nobody has robbed yet.
  banks() {
    const E = this.E,
      C = E.CELL,
      pl = E.player,
      cx = Math.round(pl.x / C),
      cz = Math.round(pl.z / C),
      out = [];
    for (let i = cx - 9; i <= cx + 9; i++)
      for (let j = cz - 9; j <= cz + 9; j++) {
        const l = E.layoutAt(i * C, j * C);
        if (l.estate || l.valley) continue;
        for (const b of l.bs || []) {
          if (b.use !== 'bank') continue;
          const key = i + ',' + j + ':' + b.i,
            r = E.heist.vaults.get(key);
          if (r && (r.open || r.taken.size)) continue;
          out.push({ key, ix: i, iz: j, i: b.i, name: b.name, x: b.x, z: b.z, d: hyp(b.x - pl.x, b.z - pl.z) });
        }
      }
    return out.sort((a, b) => a.d - b.d).slice(0, 4);
  }
  choose(t) {
    this.plan.target = { key: t.key, ix: t.ix, iz: t.iz, i: t.i, name: t.name, x: t.x, z: t.z };
    this.plan.seen = [];
    this.plan.way = null;
    this.plan.crew = [];
    this.gaze = {};
    this.save();
  }
  get V() {
    const t = this.plan.target;
    if (!t) return null;
    for (const V of this.E.heist.banks()) if (V.key === t.key) return V;
    return null;
  }
  get wait() {
    return this.cool - this.E.town.now;
  }
  // Everybody gets into position.
  call() {
    const E = this.E,
      t = this.plan.target,
      pl = E.player;
    if (ready(this.plan) || this.on || E.atWar) return false;
    if (E.cover.story && E.cover.cover.exposed) {
      E.notify('Not with the wardens behind you');
      return false;
    }
    this.on = {
      phase: 'set',
      t: 0,
      loot: 0,
      racks: 0,
      left: minutes(this.plan),
      people: [],
      van: null,
      seen: false,
      late: false,
    };
    E.phone.set(t.x, t.z + 8, t.name);
    E.sound('note');
    const k = pick(this.plan.crew);
    E.speak({ name: CREW[k].name, what: 'On the phone', line: CREW[k].hello }, 5.5);
    if (hyp(t.x - pl.x, t.z - pl.z) > 60) E.notify('They will be at ' + t.name + ' when you are');
    return true;
  }
  // They come round the corner once the player is near.
  assemble() {
    const E = this.E,
      o = this.on,
      t = this.plan.target,
      ch = E.chunks.get(t.ix + ',' + t.iz),
      b = ch?.detail && ch.buildings.find((b) => b.i === t.i);
    if (!b || hyp(t.x - E.player.x, t.z - E.player.z) > 62) return;
    o.came = true;
    o.ch = ch;
    const d = b.doors.find((q) => q.side === 's') || { x: b.x, z: b.z + b.d / 2 };
    o.door = d;
    if (this.plan.crew.includes('quill')) {
      const at = E.jobs.kerb(ch, d);
      if (at) {
        o.van = E.physics.idle('van', 0x3b4a55, { x: at.x, y: 0, z: at.z, yaw: at.yaw }, { carColor: 0x3b4a55 });
        o.van.age = -900;
        E.life.cars.push(o.van);
      }
    }
    this.plan.crew.forEach((k, i) => {
      const L = E.life,
        pl = E.player;
      let q = null;
      for (let n = 0; n < 50 && !q; n++) {
        const s = Math.random() * 36 - 18,
          k = Math.random() < 0.5 ? 19.6 : -19.6,
          w = Math.random() < 0.5,
          x = ch.l.x + (w ? s : k),
          z = ch.l.z + (w ? k : s);
        if (
          hyp(x - pl.x, z - pl.z) > 11 &&
          !(L.inView({ x, y: 0.16, z }) && E.clear(x, 1.4, z, pl.x, pl.y + 1.6, pl.z)) &&
          !E.blocked(x, 0.18, z, 0.3)
        )
          q = { x, z };
      }
      if (!q) return;
      const p = L.person({ six: k === 'brumm' ? 1 : 0, formal: this.plan.way === 'uniform' });
      Object.assign(p, {
        x: q.x,
        y: 0.16,
        z: q.z,
        ch,
        name: CREW[k].name,
        caper: k,
        scene: this,
        lost: 0,
        speed: 1.9,
        state: 'think',
        place: { x: d.x - 2.2 - i * 1.2, z: d.z + 1.9, yaw: Math.PI, act: k === 'pim' ? 'phone' : 'idle' },
      });
      o.people.push(p);
    });
  }
  // Life asks what its people do next.
  think(p) {
    const L = this.E.life,
      q = p.place;
    if (!this.on || !q) {
      p.scene = p.place = null;
      p.state = 'think';
      return;
    }
    if (hyp(q.x - p.x, q.z - p.z) > 0.6 && p.lost < 5) {
      p.lost++;
      L.go(p, q.x, q.z, 'scene');
      return;
    }
    p.state = 'act';
    p.act = q.act;
    p.want = q.yaw;
    p.until = 1e9;
  }
  send(p, x, z, yaw, act) {
    Object.assign(p, { lost: 0, place: { x, z, yaw, act }, path: null, state: 'think', talk: 0, fear: 0 });
  }
  member(k) {
    return this.on?.people.find((p) => p.caper === k && !p.dead && p.state !== 'down') || null;
  }
  // ---------- What the bank notices ----------
  get working() {
    return this.on?.phase === 'in' && this.on.left > 0;
  }
  loops(V) {
    return (
      this.working && V.key === this.plan.target.key && (!!WAYS[this.plan.way].loop || this.plan.crew.includes('pim'))
    );
  }
  // Whether somebody sees nothing wrong in what the player does.
  blind(p) {
    if (!this.on || p.caper) return !!p.caper;
    const V = this.V,
      t = this.plan.target;
    if (!V || (p.room?.b !== V.b && !(p.guard && hyp(p.x - t.x, p.z - t.z) < 16))) return false;
    if (!['set', 'in'].includes(this.on.phase) || (this.on.phase === 'in' && !this.working)) return false;
    return this.trusted() || (!!p.guard && !!this.member('sela') && this.on.phase === 'in');
  }
  trusted() {
    return !!WAYS[this.plan.way]?.trust && !this.armed();
  }
  armed() {
    return [2, 3, 5, 6, 7].includes(this.E.toolNow());
  }
  // Seconds the lock takes.
  lock(V, usual) {
    if (V.key !== this.plan.target?.key) return usual;
    return this.on && this.plan.crew.includes('oda')
      ? EXTRA.crack
      : this.plan.seen.includes('vault')
        ? EXTRA.scouted
        : usual;
  }
  covered(V) {
    return this.loops(V) && (this.trusted() || !this.E.cover.watch);
  }
  // Seconds between the alarm and the wardens.
  grace(usual) {
    return this.on
      ? usual +
          (this.plan.crew.includes('quill') ? EXTRA.grace : 0) +
          (this.plan.way === 'loud' ? minutes(this.plan) - usual : 0)
      : usual;
  }
  start() {
    const o = this.on,
      E = this.E;
    if (o?.phase !== 'set') return;
    o.phase = 'in';
    o.t = 0;
    if (!o.came) this.assemble();
    E.notify('It has begun · ' + Math.round(o.left) + ' seconds');
    E.sound('note');
    const V = this.V;
    if (!V) return;
    const at = (u, w) => [V.b.x + u, V.b.z + w];
    for (const p of o.people) {
      const k = p.caper;
      if (k === 'sela') {
        const g = E.life.people.find((q) => q.guard && q.room?.b === V.b && q.state !== 'down');
        if (g) {
          const a = g.yaw,
            x = g.x + Math.sin(a) * 1.3,
            z = g.z + Math.cos(a) * 1.3;
          this.send(p, x, z, a + Math.PI, 'gesture');
          continue;
        }
      }
      if (k === 'oda') this.send(p, ...at(V.u0 - 1.3, V.v + 1.1), Math.PI, 'look');
      else if (k === 'brumm') this.send(p, ...at(V.u0 + 1.3, V.v + 1.2), Math.PI, 'idle');
    }
  }
  took(L, V) {
    const o = this.on;
    if (!o || V.key !== this.plan.target.key) return;
    if (o.phase === 'set') this.start();
    o.loot += L.amount;
    o.racks++;
    if (V.loot.every((q) => q.taken || !q.p.alive) && o.left > 0)
      this.E.notify('That is all of it. Now walk out as if it were nothing.');
  }
  // ---------- E ----------
  spot() {
    const o = this.on,
      V = this.V,
      pl = this.E.player;
    if (o?.phase !== 'set' || this.plan.way !== 'loud' || !V || this.E.getVehicle()) return null;
    const u = pl.x - V.b.x,
      w = V.b.z - V.b.d / 2 - pl.z;
    return Math.abs(u) < V.b.w / 2 && w > 0 && w < 3 && Math.abs(pl.y - 0.2) < 1
      ? { x: pl.x, z: V.b.z - V.b.d / 2 - 0.25 }
      : null;
  }
  hint() {
    return this.spot() ? 'E · Set the charge at the wall' : null;
  }
  interact() {
    const s = this.spot(),
      E = this.E;
    if (!s) return false;
    this.on.fuse = 4;
    this.on.at = s;
    E.sound('set');
    E.notify('Four seconds. Step back!');
    return true;
  }
  // ---------- The way out ----------
  meeting() {
    const E = this.E,
      C = E.CELL,
      t = this.plan.target;
    let best = null,
      d = 1e9;
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const l = E.layoutAt((t.ix + i) * C, (t.iz + j) * C);
        if (l.estate || l.valley) continue;
        for (const b of l.bs || [])
          if (['garage', 'warehouse', 'factory'].includes(b.use)) {
            const q = hyp(b.x - t.x, b.z - t.z);
            if (q > 170 && Math.abs(q - 300) < d) {
              d = Math.abs(q - 300);
              best = { x: b.x, z: b.z + b.d / 2 + 3, name: b.name };
            }
          }
      }
    return best || { x: t.x, z: t.z + C * 4, name: 'the corner' };
  }
  leave() {
    const o = this.on,
      E = this.E;
    o.phase = 'away';
    o.meet = this.meeting();
    E.phone.set(o.meet.x, o.meet.z, o.meet.name);
    E.notify('Out! Everybody meets at ' + o.meet.name);
    const d = o.van && E.life.cars.includes(o.van) ? o.van : null;
    for (const p of o.people)
      if (!p.dead && p.state !== 'down')
        this.send(
          p,
          (d?.x ?? o.door.x) + (d ? Math.sign(o.ch.l.x - d.x) * 1.6 * (Math.abs(o.ch.l.x - d.x) > 21 ? 1 : 0) : 3),
          (d?.z ?? o.door.z) + (d ? Math.sign(o.ch.l.z - d.z) * 1.6 * (Math.abs(o.ch.l.z - d.z) > 21 ? 1 : 0) : 2),
          0,
          'idle',
        );
  }
  finish() {
    const o = this.on,
      E = this.E,
      V = this.V,
      n = stars({ seen: o.seen, late: o.late, left: o.racks < o.all }),
      S = settle(o.loot, this.plan, n);
    E.heist.wallet.earn(S.mine - o.loot);
    E.heist.saveMoney();
    this.done++;
    this.best = Math.max(this.best, S.mine);
    const k = this.plan.crew[0];
    E.speak(
      {
        name: CREW[k].name,
        what: '★'.repeat(n) + '☆'.repeat(3 - n),
        line:
          'The buyers gave $' +
          S.gross.toLocaleString('en-US') +
          '. ' +
          S.shares.map(([k, v]) => CREW[k].name + ' takes $' + v.toLocaleString('en-US')).join(', ') +
          '. The rest is yours: $' +
          S.mine.toLocaleString('en-US') +
          '.',
      },
      9,
    );
    E.sound('applause');
    E.notify('The job is done · $' + S.mine.toLocaleString('en-US'));
    this.last = { stars: n, mine: S.mine };
    this.end();
    this.cool = E.town.now + REST;
    this.save();
  }
  // Everything that is still about goes its own way.
  end() {
    const o = this.on,
      E = this.E;
    this.on = null;
    if (o)
      for (const p of o.people) {
        if (p.dead) continue;
        p.scene = p.place = null;
        p.caper = null;
        delete p.want;
        if (p.state !== 'down') {
          p.state = 'think';
          p.path = null;
        }
      }
    if (o?.van) o.van.age = 0;
    if (E.phone?.mark) E.phone.mark = E.phone.path = null;
    if (o) this.render();
    this.plan = { target: null, seen: [], way: null, crew: [] };
    this.save();
  }
  // Caught, dead, or carried off some other way.
  abandon() {
    const o = this.on;
    if (!o) return;
    const begun = o.phase !== 'set',
      plan = this.plan;
    this.end();
    if (!begun) this.plan = plan;
    else {
      this.cool = this.E.town.now + REST / 2;
      this.E.notify('The others got away without you');
    }
    this.save();
  }
  // ---------- Frame ----------
  look(dt) {
    const E = this.E,
      V = this.V,
      pl = E.player,
      P = this.plan;
    if (!V || this.on || P.seen.length === 4 || E.getVehicle()) return;
    const c = E.camera,
      fx = -Math.sin(pl.yaw) * Math.cos(pl.pitch),
      fy = Math.sin(pl.pitch),
      fz = -Math.cos(pl.yaw) * Math.cos(pl.pitch),
      ex = pl.x,
      ey = pl.y + 1.6,
      ez = pl.z;
    const sees = (x, y, z, far, cos = 0.965) => {
      const dx = x - ex,
        dy = y - ey,
        dz = z - ez,
        d = hyp(dx, dy, dz);
      return (
        d < far &&
        (dx * fx + dy * fy + dz * fz) / d > cos &&
        E.clear(ex, ey, ez, ex + dx * 0.93, ey + dy * 0.93, ez + dz * 0.93)
      );
    };
    const inside = E.insideBuilding() === V.b,
      g = this.gaze,
      note = (k) => {
        if (P.seen.includes(k)) return;
        P.seen.push(k);
        this.save();
        E.sound('note');
        E.notify('Noted · ' + SIGHTS[k].name + ' · ' + SIGHTS[k].said);
      };
    const stare = (k, yes, then) => {
      g[k] = yes ? (g[k] || 0) + dt : 0;
      if (g[k] > 0.9) {
        g[k] = -1e9;
        then();
      }
    };
    if (inside) {
      V.cams.forEach((c, i) =>
        stare('c' + i, sees(c.x, c.y, c.z, 13), () => {
          this.cams = (this.cams || 0) + 1;
          if (this.cams >= 2) note('cameras');
          else E.notify('One camera. There are more.');
        }),
      );
      stare(
        'g',
        E.life.people.some((p) => p.guard && p.room?.b === V.b && p.state !== 'down' && sees(p.x, p.y + 1.3, p.z, 9)),
        () => note('guards'),
      );
      stare('v', sees(V.door.x, V.door.y, V.door.z + 0.2, 6, 0.93), () => note('vault'));
    } else
      stare(
        'b',
        pl.z < V.b.z - V.b.d / 2 && V.b.z - V.b.d / 2 - pl.z < 9 && Math.abs(pl.x - V.b.x) < V.b.w / 2 + 1 && fz > 0.75,
        () => note('back'),
      );
  }
  update(dt) {
    const E = this.E,
      o = this.on,
      pl = E.player;
    this.look(dt);
    if (!o) return;
    if ((this.beat = (this.beat || 0) - dt) <= 0) {
      this.beat = 0.2;
      this.render();
    }
    o.t += dt;
    const X = E.cover.story && E.cover.cover.exposed,
      V = this.V;
    if (E.atWar) {
      this.abandon();
      return;
    }
    if (!o.came && (this.slow -= dt) <= 0) {
      this.slow = 0.5;
      this.assemble();
    }
    if (o.fuse && (o.fuse -= dt) <= 0) {
      o.fuse = 0;
      const b = V?.b;
      if (b) {
        this.start();
        E.weapons.detonate(E.camera.position.clone().set(o.at.x, 1.3, o.at.z), 5, 'The wall is open');
      }
    }
    if (V) o.all = V.loot.length;
    if (o.phase === 'set') {
      if (o.t > 600) {
        this.abandon();
        return;
      }
      if ((E.heist.crack && E.heist.crack.V === V) || (V && E.heist.at(V)?.inside)) this.start();
    } else if (o.phase === 'in') {
      if (X) o.seen = true;
      const was = o.left;
      o.left -= dt;
      if (was > 0 && o.left <= 0 && V && this.plan.way !== 'loud') {
        o.late = true;
        if (E.insideBuilding() === V.b || o.loot === 0) {
          E.heist.ring(V);
        }
      }
      if (o.left > 0 && Math.ceil(was / 10) !== Math.ceil(o.left / 10) && o.left < 31)
        E.notify(Math.round(o.left) + ' seconds left');
      const t = this.plan.target,
        out = E.insideBuilding() !== V?.b && hyp(pl.x - t.x, pl.z - t.z) > 9;
      if (out && o.loot > 0) this.leave();
      else if (o.left < -60 && out) {
        this.abandon();
        return;
      }
    } else if (o.phase === 'away') {
      if (X) o.seen = true;
      const c = E.getVehicle();
      if (c)
        for (const p of o.people.slice())
          if (!p.dead && p.state !== 'down' && hyp(p.x - c.x, p.z - c.z) < 9 && Math.abs(c.speed) < 4) {
            E.life.remove(p);
            o.aboard = (o.aboard || 0) + 1;
            E.sound('carClose');
          }
      if (hyp(pl.x - o.meet.x, pl.z - o.meet.z) < 14 && pl.y < 2) {
        if (X) {
          if (!(o.told > o.t)) {
            o.told = o.t + 6;
            E.notify('Not with the wardens behind you. Lose them first.');
          }
        } else this.finish();
      } else if (!E.phone.mark && (this.slow -= dt) <= 0) {
        this.slow = 3;
        E.phone.set(o.meet.x, o.meet.z, o.meet.name);
      }
    }
  }
  render() {
    const o = this.on;
    if (this.E.jobs.on) return;
    $('job').classList.toggle('hidden', !o);
    $('jobQuit').classList.toggle('hidden', !!o);
    if (o) {
      $('jobAct').classList.add('hidden');
      $('jobCup').classList.add('hidden');
      $('jobTitle').textContent = this.plan.target.name + (o.loot ? ' · $' + o.loot.toLocaleString('en-US') : '');
      $('jobSay').textContent = this.note();
    } else $('jobAct').classList.remove('hidden');
  }
  // One line for the display while it runs.
  note() {
    const o = this.on;
    return !o
      ? null
      : o.phase === 'set'
        ? this.plan.way === 'loud'
          ? 'Set the charge behind ' + this.plan.target.name
          : 'Go into ' + this.plan.target.name + ' and to the vault'
        : o.phase === 'in'
          ? o.left > 0
            ? 'Take the money · ' + Math.ceil(o.left) + ' s'
            : 'Get out!'
          : 'Meet the others at ' + o.meet.name;
  }
  // ---------- On the phone ----------
  screen(B, el, phone) {
    const P = this.plan,
      again = () => phone.render(),
      card = (t, s, on, f) => {
        const b = el('button', '', 'phone-card' + (on ? ' on' : ''));
        b.append(el('b', t), el('p', s));
        if (f)
          b.onclick = () => {
            f();
            this.E.sound('click');
            again();
          };
        else b.disabled = true;
        B.append(b);
        return b;
      },
      say = (t) => B.append(el('p', t, 'phone-note'));
    if (this.on) {
      card('Now', this.note(), true);
      const b = el('button', 'Call it off', 'phone-wide');
      b.onclick = () => {
        this.on.phase === 'set' ? this.abandon() : this.E.notify('It is too late for that');
        again();
      };
      B.append(b);
      return;
    }
    if (this.last) {
      say(
        'Last time: ' +
          '★'.repeat(this.last.stars) +
          '☆'.repeat(3 - this.last.stars) +
          ' · $' +
          this.last.mine.toLocaleString('en-US'),
      );
    }
    if (this.wait > 0) {
      say('Everybody is lying low. Try again in ' + Math.ceil(this.wait) + ' hours.');
      return;
    }
    if (!P.target) {
      say('Which bank? They have money, and no idea what it is for.');
      const L = this.banks();
      for (const t of L)
        card(t.name, Math.round(t.d) + ' m away', false, () => {
          this.choose(t);
          phone.set(t.x, t.z + 8, t.name);
        });
      if (!L.length) say('No bank near here has anything left.');
      return;
    }
    card(P.target.name, 'Show the way', true, () => phone.set(P.target.x, P.target.z + 8, P.target.name));
    say('1 · Look it over');
    for (const k in SIGHTS) {
      const s = P.seen.includes(k);
      card((s ? '✓ ' : '') + SIGHTS[k].name, s ? SIGHTS[k].said : SIGHTS[k].find, s);
    }
    say('2 · The way in');
    for (const k in WAYS) {
      const W = WAYS[k],
        m = W.needs.filter((n) => !P.seen.includes(n));
      card(
        W.name,
        m.length ? 'First look at: ' + m.map((n) => SIGHTS[n].name.toLowerCase()).join(', ') + '.' : W.text,
        P.way === k,
        m.length
          ? null
          : () => {
              P.way = k;
              this.save();
            },
      );
    }
    say('3 · Who comes along (two)');
    for (const k in CREW) {
      const C = CREW[k],
        on = P.crew.includes(k);
      card(C.name + ' · ' + C.role, C.text + ' Takes ' + Math.round(C.cut * 100) + '%.', on, () => {
        if (on) P.crew = P.crew.filter((q) => q !== k);
        else P.crew = [...P.crew, k].slice(-SIZE);
        this.save();
      });
    }
    const no = ready(P),
      b = el('button', no || 'Everybody into position', 'phone-wide go');
    b.disabled = !!no;
    b.onclick = () => {
      if (this.call()) phone.shut();
    };
    B.append(b);
    const f = el('button', 'Another bank', 'phone-wide');
    f.onclick = () => {
      P.target = null;
      this.save();
      again();
    };
    B.append(f);
  }
}
