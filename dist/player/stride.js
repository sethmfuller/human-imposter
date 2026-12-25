// Moving on foot: getting up to speed, forgiving jumps, and the eyes of somebody with knees. Nothing here needs Three.js or the page.
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
// One direction of the walking speed, on its way to what the player asks for. In the air there is little to push against.
export const glide = (v, want, grounded, dt) => {
  const n = v + (want - v) * ease(grounded ? (want ? 12 : 16) : 2.6, dt);
  return Math.abs(n - want) < 0.02 ? want : n;
};
export const LATE = 0.11,
  EARLY = 0.13;
// Jumping still works just after the edge, and when the key comes just before landing.
export class Leap {
  constructor() {
    this.air = 9;
    this.asked = 9;
  }
  ask() {
    this.asked = 0;
  }
  // Returns true when the player takes off now.
  tick(grounded, dt) {
    if (this.asked <= EARLY && (grounded || this.air <= LATE)) {
      this.asked = this.air = 9;
      return true;
    }
    this.air = grounded ? 0 : this.air + dt;
    this.asked += dt;
    return false;
  }
}
// Where the eyes are, compared to standing still: smooth over kerbs and stairs, down for a moment after a landing, leaning into a sidestep.
export class Eyes {
  constructor() {
    this.y = null;
    this.lift = 0;
    this.dip = 0;
    this.sink = 0;
    this.tilt = 0;
    this.wide = 0;
  }
  land(speed) {
    if (speed > 3) this.sink = -Math.min(1.9, speed * 0.17);
  }
  // y: height of the feet. side: -1 to 1. Returns how far the eyes are above (or below) their usual height.
  tick(y, grounded, side, run, dt) {
    if (this.y !== null && dt) {
      const d = y - this.y;
      if (grounded && Math.abs(d) > 0.03 && Math.abs(d) < 0.5)
        this.lift = Math.max(-0.45, Math.min(0.45, this.lift - d));
    }
    this.y = y;
    if (!dt) return this.lift + this.dip;
    this.lift *= 1 - ease(13, dt);
    for (let t = dt; t > 0; t -= 0.01) {
      const h = Math.min(t, 0.01);
      this.sink += (-this.dip * 190 - this.sink * 21) * h;
      this.dip += this.sink * h;
    }
    this.tilt += (-side * 0.011 - this.tilt) * ease(7, dt);
    this.wide += ((run ? 1 : 0) - this.wide) * ease(5, dt);
    return this.lift + this.dip;
  }
  reset() {
    this.y = null;
    this.lift = this.dip = this.sink = this.tilt = this.wide = 0;
  }
}
