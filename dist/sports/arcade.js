// The machines in the arcades, and what is played on them. Everything here is pure except draw(): no DOM, no Three.js. A game is stepped with {x, y} (the way pressed) and {go} (the button), and tells its score and whether it is over.
export const W = 240,
  H = 280;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SKINS = ['#e8b48c', '#c98d63', '#8f5b3c', '#f0c8a4'],
  SHIRTS = ['#ff5ad0', '#66f0ff', '#ffd23a', '#8cff5a', '#ff8a4a', '#b08aff'];
// ---------- PLEASE QUEUE: everybody you meet stands behind you. ----------
export class Queue {
  constructor(r = Math.random) {
    this.r = r;
    this.w = 15;
    this.h = 15;
    this.body = [
      [7, 8],
      [7, 9],
      [7, 10],
    ];
    this.dir = [0, -1];
    this.next = [];
    this.t = 0;
    this.score = 0;
    this.over = false;
    this.place();
  }
  place() {
    let q,
      n = 0;
    do q = [Math.floor(this.r() * this.w), Math.floor(this.r() * this.h)];
    while (this.body.some((b) => b[0] === q[0] && b[1] === q[1]) && ++n < 900);
    this.food = q;
    this.who = Math.floor(this.r() * 24);
  }
  get pace() {
    return Math.max(0.085, 0.19 - this.score * 0.0008);
  }
  turn(x, y) {
    if (!x && !y) return;
    const last = this.next.at(-1) || this.dir,
      d = x ? [Math.sign(x), 0] : [0, Math.sign(y)];
    if ((d[0] === last[0] && d[1] === last[1]) || (d[0] === -last[0] && d[1] === -last[1]) || this.next.length > 1)
      return;
    this.next.push(d);
  }
  step(dt, { x = 0, y = 0 } = {}) {
    if (this.over) return;
    this.turn(x, y);
    this.t += dt;
    while (this.t >= this.pace && !this.over) {
      this.t -= this.pace;
      if (this.next.length) this.dir = this.next.shift();
      const h = [this.body[0][0] + this.dir[0], this.body[0][1] + this.dir[1]],
        eat = h[0] === this.food[0] && h[1] === this.food[1];
      if (
        h[0] < 0 ||
        h[1] < 0 ||
        h[0] >= this.w ||
        h[1] >= this.h ||
        this.body.slice(0, eat ? undefined : -1).some((b) => b[0] === h[0] && b[1] === h[1])
      ) {
        this.over = true;
        return;
      }
      this.body.unshift(h);
      if (eat) {
        this.score += 10;
        this.place();
      } else this.body.pop();
    }
  }
  draw(g) {
    const s = 16;
    g.fillStyle = '#10142a';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1a2040';
    for (let i = 0; i < this.w; i++)
      for (let j = 0; j < this.h; j++) if ((i + j) % 2) g.fillRect(i * s, 34 + j * s, s, s);
    const man = (x, y, k, head) => {
      const X = x * s + 8,
        Y = 34 + y * s;
      g.fillStyle = SHIRTS[k % 6];
      g.fillRect(X - 5, Y + 8, 10, 7);
      g.fillStyle = SKINS[k % 4];
      g.beginPath();
      g.arc(X, Y + 5, 4, 0, 7);
      g.fill();
      if (head) {
        g.fillStyle = '#fff';
        g.fillRect(X - 7, Y + 9, 2, 5);
        g.fillRect(X + 5, Y + 9, 2, 5);
      }
    };
    man(...this.food, this.who);
    for (let i = this.body.length - 1; i >= 0; i--) man(...this.body[i], i ? i * 7 + 3 : 1, !i);
  }
}
// ---------- MIND THE CARS: get to the other side. ----------
export class Crossing {
  constructor(r = Math.random) {
    this.r = r;
    this.cols = 12;
    this.rows = 13;
    this.lives = 3;
    this.level = 1;
    this.score = 0;
    this.over = false;
    this.held = false;
    this.lanes();
    this.home();
  }
  home() {
    this.x = 5;
    this.y = 12;
    this.top = 12;
    this.hurt = 0;
    this.left = 30;
  }
  lanes() {
    this.road = [];
    for (let y = 1; y < 12; y++) {
      if (y === 6) continue;
      const d = y % 2 ? 1 : -1,
        n = 2 + Math.floor(this.r() * 2),
        long = this.r() < 0.3 ? 2.2 : 1.3,
        v = (1.3 + this.r() * 1.7) * (1 + this.level * 0.13) * d,
        at = [];
      for (let i = 0; i < n; i++) at.push(i * (17 / n) + this.r() * 1.6);
      this.road.push({ y, v, long, at, c: Math.floor(this.r() * 6) });
    }
  }
  step(dt, { x = 0, y = 0 } = {}) {
    if (this.over) return;
    for (const l of this.road)
      for (let i = 0; i < l.at.length; i++) {
        l.at[i] += l.v * dt;
        if (l.v > 0 && l.at[i] > 14.5) l.at[i] -= 17;
        else if (l.v < 0 && l.at[i] < -2.5) l.at[i] += 17;
      }
    if (this.hurt > 0) {
      if ((this.hurt -= dt) <= 0) {
        if (--this.lives <= 0) {
          this.over = true;
          return;
        }
        this.home();
      }
      return;
    }
    const go = x || y;
    if (go && !this.held) {
      if (y) this.y = clamp(this.y + Math.sign(y), 0, 12);
      else this.x = clamp(this.x + Math.sign(x), 0, this.cols - 1);
      if (this.y < this.top) {
        this.top = this.y;
        this.score += 10;
      }
    }
    this.held = !!go;
    const l = this.road.find((l) => l.y === this.y);
    if ((l && l.at.some((a) => Math.abs(a - this.x) < l.long / 2 + 0.28)) || (this.left -= dt) <= 0) {
      this.hurt = 0.9;
      return;
    }
    if (this.y === 0) {
      this.score += 50 + Math.floor(this.left) * 2;
      this.level++;
      this.lanes();
      this.home();
    }
  }
  draw(g) {
    const s = 20,
      Y = (y) => 16 + y * 20;
    g.fillStyle = '#17191f';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#2f7a4a';
    for (const y of [0, 6, 12]) g.fillRect(0, Y(y), W, s);
    g.fillStyle = '#3a3f4a';
    for (let y = 2; y < 12; y++)
      if (y !== 6 && y !== 7) for (let x = 0; x < 12; x += 2) g.fillRect(x * s + 4, Y(y) - 1, 12, 2);
    for (const l of this.road)
      for (const a of l.at) {
        const w = l.long * s,
          x = a * s + 10 - w / 2,
          y = Y(l.y) + 3;
        g.fillStyle = SHIRTS[l.c];
        g.fillRect(x, y, w, 14);
        g.fillStyle = '#10131a';
        g.fillRect(x + w * 0.25, y + 2, w * 0.5, 10);
        g.fillStyle = '#fff6c8';
        g.fillRect(l.v > 0 ? x + w - 3 : x, y + 1, 3, 3);
        g.fillRect(l.v > 0 ? x + w - 3 : x, y + 10, 3, 3);
      }
    const X = this.x * s + 10,
      P = Y(this.y) + 10;
    if (this.hurt > 0) {
      g.fillStyle = '#ffd23a';
      g.font = '700 13px monospace';
      g.textAlign = 'center';
      g.fillText('EXCUSE ME!', clamp(X, 44, W - 44), P + 4);
    } else {
      g.fillStyle = '#ff5ad0';
      g.fillRect(X - 5, P - 1, 10, 9);
      g.fillStyle = SKINS[0];
      g.beginPath();
      g.arc(X, P - 4, 5, 0, 7);
      g.fill();
      g.fillStyle = '#4a2f1c';
      g.fillRect(X - 5, P - 9, 10, 3);
    }
    g.fillStyle = '#66f0ff';
    g.fillRect(0, H - 3, W * Math.max(0, this.left / 30), 3);
    g.fillStyle = '#ff5ad0';
    for (let i = 0; i < this.lives; i++) g.fillRect(W - 12 - i * 11, 4, 8, 8);
  }
}
// ---------- OFFICE HOURS: switch off all the windows with a ball. ----------
export class Windows {
  constructor(r = Math.random) {
    this.r = r;
    this.x = W / 2;
    this.lives = 3;
    this.level = 1;
    this.score = 0;
    this.over = false;
    this.wall();
    this.serve();
  }
  wall() {
    this.bricks = [];
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 8; i++) this.bricks.push({ x: 8 + i * 28, y: 40 + j * 16, on: this.r() < 0.75 ? 1 : 2 });
  }
  serve() {
    this.ball = { x: this.x, y: 236, vx: 0, vy: 0, held: true };
  }
  get speed() {
    return 150 + this.level * 14 + Math.min(70, this.score * 0.05);
  }
  step(dt, { x = 0, go = false } = {}) {
    if (this.over) return;
    this.x = clamp(this.x + Math.sign(x) * 230 * dt, 24, W - 24);
    const b = this.ball;
    if (b.held) {
      b.x = this.x;
      b.wait = (b.wait || 0) + dt;
      if ((go && b.wait > 0.15) || b.wait > 3) {
        b.held = false;
        const a = (this.r() - 0.5) * 0.9;
        b.vx = Math.sin(a) * this.speed;
        b.vy = -Math.cos(a) * this.speed;
      }
      return;
    }
    for (let n = Math.ceil(dt * 240), h = dt / n; n > 0; n--) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      if (b.x < 4) {
        b.x = 4;
        b.vx = Math.abs(b.vx);
      }
      if (b.x > W - 4) {
        b.x = W - 4;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < 22) {
        b.y = 22;
        b.vy = Math.abs(b.vy);
      }
      if (b.vy > 0 && b.y > 240 && b.y < 248 && Math.abs(b.x - this.x) < 26) {
        const a = ((b.x - this.x) / 26) * 1.05;
        b.vx = Math.sin(a) * this.speed;
        b.vy = -Math.cos(a) * this.speed;
        b.y = 240;
      }
      for (const q of this.bricks)
        if (q.on && b.x > q.x - 4 && b.x < q.x + 28 && b.y > q.y - 4 && b.y < q.y + 16) {
          const dx = Math.min(b.x - q.x + 4, q.x + 28 - b.x),
            dy = Math.min(b.y - q.y + 4, q.y + 16 - b.y);
          if (dx < dy) b.vx = Math.abs(b.vx) * (b.x < q.x + 12 ? -1 : 1);
          else b.vy = Math.abs(b.vy) * (b.y < q.y + 6 ? -1 : 1);
          if (--q.on === 0) this.score += 10;
          break;
        }
      if (b.y > H + 6) {
        if (--this.lives <= 0) {
          this.over = true;
          return;
        }
        this.serve();
        return;
      }
      if (!this.bricks.some((q) => q.on)) {
        this.score += 100;
        this.level++;
        this.wall();
        this.serve();
        return;
      }
    }
  }
  draw(g) {
    g.fillStyle = '#0e1830';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#26324f';
    g.fillRect(3, 33, W - 6, 104);
    for (const q of this.bricks) {
      g.fillStyle = q.on === 2 ? '#fff2b0' : q.on ? '#ffb84a' : '#141d36';
      g.fillRect(q.x, q.y, 24, 12);
      if (q.on) {
        g.fillStyle = '#0e183055';
        g.fillRect(q.x + 11, q.y, 2, 12);
      }
    }
    g.fillStyle = '#66f0ff';
    g.fillRect(this.x - 24, 244, 48, 6);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(this.ball.x, this.ball.y, 4, 0, 7);
    g.fill();
    g.fillStyle = '#ff5ad0';
    for (let i = 0; i < this.lives; i++) g.fillRect(W - 12 - i * 11, 6, 8, 8);
  }
}
// price: dollars a game. table: what the regulars have scored; the first of them is to be beaten.
export const MACHINES = {
  queue: {
    name: 'PLEASE QUEUE',
    make: Queue,
    how: 'Arrows. Everybody you meet stands behind you. Do not walk into the queue.',
    table: [
      ['PENNY LOAFERS', 410],
      ['H. UMAN', 300],
      ['MAX WAITING', 210],
      ['REAL PERSON', 120],
      ['BOB', 40],
    ],
  },
  crossing: {
    name: 'MIND THE CARS',
    make: Crossing,
    how: 'Arrows, one step each. Reach the grass on the other side before the time is up.',
    table: [
      ['RHODA CROSSING', 980],
      ['H. UMAN', 720],
      ['DASH OVERLY', 480],
      ['REAL PERSON', 260],
      ['BOB', 30],
    ],
  },
  windows: {
    name: 'OFFICE HOURS',
    make: Windows,
    how: 'Left and right, Space to begin. Switch off every light, then everybody may go home.',
    table: [
      ['CARLA FENDER', 1450],
      ['H. UMAN', 1000],
      ['WANDA LATELY', 640],
      ['REAL PERSON', 330],
      ['BOB', 70],
    ],
  },
};
export const COIN = 1,
  PURSE = 150;
// The list with the player in it, best first.
export const scores = (kind, best = 0) => {
  const L = MACHINES[kind].table.map(([name, n]) => ({ name, n }));
  if (best > 0) L.push({ name: 'YOU', n: best, you: true });
  return L.sort((a, b) => b.n - a.n || (a.you ? 1 : -1)).slice(0, 6);
};
export const beaten = (kind, n) => n > MACHINES[kind].table[0][1];
// Which game a cabinet has, from where it stands.
export const machine = (x, z) =>
  Object.keys(MACHINES)[(((Math.round(x * 2) * 7 + Math.round(z * 2) * 13) % 3) + 3) % 3];
