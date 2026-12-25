// The Iron Wraith: the elite of the alien army, three metres tall and without a gun. It only turns out once the alarm has gone off, and two of them guard General Vorn.
// Pure and tested in tests/: harm(), reaches(), escort(). Elite connects them to the running game through E.
import { DESIGNS } from '../people/resident.js';
import { campAt } from '../buildings/base.js';

export const WRAITH = {
  name: 'Iron Wraith',
  scale: 1.6, // three metres
  hits: 10, // what it takes before it falls
  speed: 5.2, // slower than a warden (6.3 to 7): it can be outrun
  reach: 2.7,
  wind: 0.7, // seconds the arm goes back, long enough to step away
  rest: 1.5,
  claw: 34, // what a blow takes off the player, or off a soldier
  guards: 2, // beside General Vorn
};
// Places that have one, besides wherever the general is. It comes with their reinforcements.
export const HOMES = ['command', 'motor', 'hall'];
// What a blow counts for. Bullets scratch it, a head shot hurts, rockets and cars hurt most; fists do nothing.
export const harm = (force, how) =>
  how === 'head' ? 2 : how === 'car' ? 3 : force > 2.4 ? 5 : how === 'shot' || force > 1.2 ? 1 : 0;
// Whether a blow lands: near enough, on the same floor, and in front of it.
export function reaches(w, t, slack = 0) {
  const dx = t.x - w.x,
    dz = t.z - w.z,
    d = Math.hypot(dx, dz);
  if (d > WRAITH.reach + slack || Math.abs((t.y || 0) - w.y) > 1.8) return false;
  return d < 0.6 || (Math.sin(w.yaw) * dx + Math.cos(w.yaw) * dz) / d > 0.35;
}
// How many come with the reinforcements of a place.
export const escort = (id) => (HOMES.includes(id) ? 1 : 0);

export class Elite {
  constructor(E) {
    this.E = E;
    this.look = DESIGNS.findIndex((d) => d.wraith);
  }
  // Without its model nobody turns out: a warden's body is no substitute.
  get ready() {
    return this.look >= 0 && !!this.E.life.crowd.models[this.look];
  }
  // Makes a warden who has just been put into the world one of them.
  enlist(w) {
    return Object.assign(w, {
      name: WRAITH.name,
      wraith: true,
      tough: WRAITH.hits,
      look: this.look,
      plain: true,
      scale: WRAITH.scale,
      wide: 1,
      speed: WRAITH.speed,
      huntSpeed: WRAITH.speed,
      aim: 0,
      swing: 0,
      reload: 0,
    });
  }
  // The alarm has gone off: one comes from out of sight. Returns it, or null.
  call() {
    if (!this.ready) return null;
    const w = this.E.life.spawnWarden(true);
    return w && this.enlist(w);
  }
  inBase() {
    const pl = this.E.player,
      at = (v) => Math.floor(v / this.E.CELL + 0.5);
    return !!campAt(at(pl.x), at(pl.z));
  }
  // A chase inside Camp Cordial brings one, and never a second while it stands. Returns a list for the wardens of the chase.
  alarm() {
    const E = this.E;
    if (!this.inBase() || E.life.people.some((p) => p.wraith && !p.dead && p.state !== 'down')) return [];
    const w = this.call();
    return w ? [w] : [];
  }
  // Called by Life.down(). True as long as it only hurts.
  withstand(p, force, how) {
    const E = this.E,
      n = harm(force, how);
    p.tough -= n;
    p.shots = 0;
    p.alert = true;
    if (p.tough <= 0) return false;
    if (n > 1) {
      p.stun = 0.5;
      p.swing = 0;
    }
    E.puff(p.x, p.y + 2, p.z, 0.25, n ? 2 : 1);
    return true;
  }
  update(dt) {
    const E = this.E;
    // The model is fetched before the alarm can go off: in the base, and once there is a war.
    if (E.atWar || this.inBase()) E.life.crowd.also('wraith');
    for (const w of E.life.people) {
      if (!w.wraith || w.state !== 'hunt' || w.dead) continue;
      if (w.stun > 0) {
        w.aim = w.swing = 0;
        continue;
      }
      w.reload -= dt;
      // On guard, or with the player hidden, only a soldier in front of it counts.
      const blind = (w.post && !w.alert) || E.rides.hidden(w.x, w.y + 2, w.z),
        t = w.foe || (blind ? null : E.player);
      if (w.swing > 0) {
        // `aim` makes Life.hunt() stand still and face them.
        w.aim = w.swing -= dt;
        if (w.swing > 0) continue;
        w.aim = w.swing = 0;
        w.reload = WRAITH.rest;
        if (t && reaches(w, t, 0.3)) this.claw(w, t);
      } else if (t && w.reload <= 0 && reaches(w, t)) w.aim = w.swing = WRAITH.wind;
    }
  }
  claw(w, t) {
    const E = this.E;
    E.sound('punch', 1.4 * E.nearness(w.x, w.z), [w.x, w.z]);
    if (t === w.foe) E.squad.hurt(t, WRAITH.claw, w.x, w.z);
    else {
      const d = Math.hypot(t.x - w.x, t.z - w.z) || 1;
      if (!E.getVehicle() && !E.rides.on) E.knock(((t.x - w.x) / d) * 5, ((t.z - w.z) / d) * 5);
      E.pursuit.hurt(WRAITH.claw * (E.getVehicle() ? 0.4 : 1), 'claw', [w.x, w.z]);
    }
  }
}
