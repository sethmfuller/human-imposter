// Hiding places: dumpsters, wardrobes and lockers. During a chase the wardens look into the ones close to where they last saw the player.
// Pure: rounds() (who looks where). Hide does it.
export const PLACES = ['Dumpster', 'Wardrobe', 'Lockers'],
  FAR = 16; // how far from there they still look, in metres
// The nearest places first, one for each warden; looked: those that have been searched.
export function rounds(places, wardens, at, looked = new Set()) {
  const l = places
    .filter((p) => !looked.has(p))
    .map((p) => ({ p, d: Math.hypot(p.x - at.x, p.z - at.z) }))
    .filter((o) => o.d < FAR)
    .sort((a, b) => a.d - b.d);
  return wardens.map((w, i) => l[i]?.p || null);
}
const REACH = 1.9,
  PEEK = 1.6;
export class Hide {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.seen = false;
    this.t = 0;
    this.last = null;
    this.looked = new Set();
  }
  places() {
    const pl = this.E.player,
      l = [];
    for (const ch of this.E.localChunks())
      for (const p of ch.parts)
        if (p.alive && !p.occupied && PLACES.includes(p.name) && Math.abs(p.y - p.h / 2 - pl.y) < 1.4) l.push(p);
    return l;
  }
  near() {
    const pl = this.E.player;
    let b = null,
      m = REACH;
    for (const p of this.places()) {
      const d = Math.hypot(Math.max(0, Math.abs(pl.x - p.x) - p.w / 2), Math.max(0, Math.abs(pl.z - p.z) - p.d / 2)),
        fx = -Math.sin(pl.yaw),
        fz = -Math.cos(pl.yaw),
        l = Math.hypot(p.x - pl.x, p.z - pl.z) || 1;
      if (d < m && ((p.x - pl.x) * fx + (p.z - pl.z) * fz) / l > 0.5) {
        m = d;
        b = p;
      }
    }
    return b;
  }
  hint() {
    const p = this.near();
    return p ? 'E · Hide in the ' + p.name.toLowerCase() : null;
  }
  interact() {
    if (this.on) {
      this.leave();
      return true;
    }
    const p = this.near();
    if (!p) return false;
    const E = this.E,
      C = E.cover;
    C.perceive?.();
    this.on = p;
    this.seen = C.story && C.cover.exposed && C.watch > 0;
    this.t = 0;
    this.looked.clear();
    this.last = C.last && C.cover.exposed ? { ...C.last } : { x: E.player.x, y: E.player.y, z: E.player.z };
    document.body.classList.add('hiding');
    E.sound('doorClose');
    E.notify(
      this.seen
        ? 'They saw you climb in!'
        : p.name === 'Dumpster'
          ? 'It smells of nothing at all. They wash their rubbish. E to get out'
          : 'You are hidden. E to get out',
    );
    return true;
  }
  leave() {
    if (!this.on) return;
    this.on = null;
    this.seen = false;
    for (const w of this.E.cover.wardens) w.check = null;
    document.body.classList.remove('hiding');
    this.E.sound('doorOpen');
  }
  // Where to put the eyes: just under the lid, looking out.
  eye() {
    const p = this.on;
    return p && [p.x, p.y + p.h / 2 - 0.18, p.z];
  }
  // Life.hunt() asks where a warden goes.
  target(w) {
    return !this.on ? null : this.seen ? this.on : w?.check || this.last;
  }
  update(dt) {
    const p = this.on,
      E = this.E,
      C = E.cover;
    if (!p) return;
    if (!p.alive || p.occupied) {
      this.leave();
      return;
    }
    if (!C.story || !C.cover.exposed) {
      this.seen = false;
      for (const w of C.wardens) w.check = null;
      return;
    }
    this.t += dt;
    const W = C.wardens.filter((w) => w.state === 'hunt');
    if (this.seen) {
      if (W.some((w) => this.at(w, p))) this.found('They pulled you out');
      return;
    }
    if (this.t < 1.5) return;
    const free = W.filter((w) => !w.check),
      busy = new Set(W.map((w) => w.check).filter(Boolean));
    if (free.length)
      rounds(
        this.places().filter((q) => !busy.has(q)),
        free,
        this.last,
        this.looked,
      ).forEach((q, i) => {
        free[i].check = q;
        free[i].peek = 0;
      });
    for (const w of W)
      if (w.check && this.at(w, w.check) && (w.peek += dt) > PEEK) {
        const q = w.check;
        w.check = null;
        this.looked.add(q);
        E.sound('doorOpen', E.nearness(q.x, q.z), [q.x, q.z]);
        if (q === p) {
          this.found('They looked inside');
          return;
        }
      }
  }
  at(w, p) {
    return Math.hypot(Math.max(0, Math.abs(w.x - p.x) - p.w / 2), Math.max(0, Math.abs(w.z - p.z) - p.d / 2)) < 1.15;
  }
  found(why) {
    this.E.notify(why + '! Run!');
    this.leave();
  }
}
