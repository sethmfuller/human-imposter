// The player's phone (N): Blink, people they know, a map with a way to anywhere, the camera, the newspaper and the notebook. The game goes on while it is in the hand.
// Pure: trace() (the way along the streets), bearing(), Diary (what the player has posted). Phone is the screen, Clips are short films by whoever happened to look.
import * as THREE from '../vendor/three/three.module.min.js';
import { feed, captions, ago, handle, won, GIFTS, SAID } from './feed.js';
import { route } from '../people/pursuit.js';
import { MOODS } from '../people/bonds.js';
import { offer, words, FAVOURS } from '../people/favours.js';
import { WEATHER } from '../world/storm.js';
import { bend } from '../world/lie.js';

// ---------- Rules (pure) ----------
// The way along the streets, as corners [x, z]. It goes round whatever was never built.
export function trace(x, z, tx, tz, C, street, most = 40) {
  const out = [[x, z]],
    far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.6,
    add = (p) => {
      if (far(p, out[out.length - 1])) out.push(p);
    };
  for (let n = 0; n < most; n++) {
    const R = route(x, z, tx, tz, C, street);
    if (!R || !Number.isFinite(R.to)) break;
    const l = (R.line + 0.5) * C;
    if (R.axis === 'z') {
      add([l, z]);
      x = l;
      z = R.to;
    } else {
      add([x, l]);
      z = l;
      x = R.to;
    }
    add([x, z]);
    if (R.last) break;
  }
  add([tx, tz]);
  return out;
}
export const bearing = (dx, dz) =>
  ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][
    Math.round(((Math.atan2(dx, -dz) / Math.PI) * 4 + 8) % 8) % 8
  ];
export const DAILY_POSTS = 3,
  VOUCH = 25;
// What the player has posted, who looks, and what it brought. Saved with the world.
export class Diary {
  constructor(o) {
    this.mine = (Array.isArray(o?.mine) ? o.mine : [])
      .filter(
        (m) => m && typeof m.text === 'string' && Number.isFinite(m.t) && /^data:image\/jpeg;base64,/.test(m.src || ''),
      )
      .slice(-6);
    this.base = Number.isFinite(o?.fans) ? Math.max(0, o.fans) : 0;
    this.gifts = Number.isInteger(o?.gifts) ? o.gifts : 0;
    this.seen = Number.isFinite(o?.seen) ? o.seen : 0;
    this.vouched = o?.vouched && typeof o.vouched === 'object' ? o.vouched : {};
  }
  pack() {
    return { mine: this.mine, fans: this.base, gifts: this.gifts, seen: this.seen, vouched: this.vouched };
  }
  // Followers come in the hours after a picture, not at once.
  fans(now) {
    return Math.round(this.base + this.mine.reduce((n, m) => n + m.won * Math.min(1, Math.max(0, now - m.t) / 6), 0));
  }
  today(now) {
    return this.mine.filter((m) => now - m.t < 24).length;
  }
  post(src, stars, c, now) {
    if (this.today(now) >= DAILY_POSTS) return null;
    const m = { src, stars, ok: c.ok, text: c.text, t: now, fans: this.fans(now) };
    m.won = won(m);
    this.mine.push(m);
    while (this.mine.length > 6) this.base += this.mine.shift().won;
    return m;
  }
  // A present from the makers of Blink, once per step.
  gift(now) {
    const g = GIFTS[this.gifts];
    if (!g || this.fans(now) < g[0]) return null;
    this.gifts++;
    return g;
  }
}

// ---------- Films ----------
const W = 168,
  H = 224,
  FRAMES = 12,
  PACE = 0.22,
  KEEP = 4,
  FILMED = new Set(['fire', 'blast', 'robbery', 'hurt', 'death', 'giant', 'speech']);
export class Clips {
  constructor(E) {
    this.E = E;
    this.list = new Map();
    this.on = null;
    this.n = 0;
    this.rest = 0;
    this.cam = new THREE.PerspectiveCamera(44, W / H, 0.12, 420);
    this.look = new THREE.Vector3();
  }
  clear() {
    this.list.clear();
    this.on = null;
  }
  // Somebody near who can see it and has a hand free.
  witness(x, y, z) {
    const E = this.E,
      L = E.life.people
        .filter(
          (p) =>
            !p.warden &&
            !p.soldier &&
            !p.dead &&
            !p.brigade &&
            !p.still &&
            p.state !== 'down' &&
            p.act !== 'sleep' &&
            Math.abs(p.y - y) < 9,
        )
        .map((p) => ({ p, d: Math.hypot(p.x - x, p.z - z) }))
        .filter((o) => o.d > 3.5 && o.d < 34)
        .sort((a, b) => Math.abs(a.d - 9) - Math.abs(b.d - 9))
        .slice(0, 14);
    return L.find(({ p }) => E.clear(p.x, p.y + 1.5 * p.scale, p.z, x, y + 1.2, z))?.p || null;
  }
  // Starts a film of the player, or of a place. Returns its number, or null when nobody looked.
  film(x = null, y, z) {
    const E = this.E,
      pl = E.player,
      me = x === null || Math.hypot(pl.x - x, pl.z - z) < 16;
    if (this.on || this.rest > 0 || E.lowQuality() || pl.y < -3 || E.fold?.on) return null;
    if (me) {
      x = pl.x;
      y = pl.y;
      z = pl.z;
    }
    const p = this.witness(x, y, z);
    if (!p) return null;
    this.on = { id: ++this.n, p, me, x, y, z, t: 0, next: 0, frames: [], due: false, sway: Math.random() * 6 };
    this.list.set(this.n, this.on);
    while (this.list.size > KEEP) this.list.delete(this.list.keys().next().value);
    return this.n;
  }
  // Whether the next picture shows the player on foot.
  sees() {
    const o = this.on,
      E = this.E;
    return (
      !!o?.due && o.me && !E.getVehicle() && !E.bikes.on && !E.rides.on && !E.hide.on && !E.flight?.on && !E.giant?.on
    );
  }
  update(dt) {
    this.rest -= dt;
    const o = this.on;
    if (!o) return;
    o.t += dt;
    if (o.p.dead || o.p.state === 'down' || o.t > 8 || o.frames.length + (o.wait || 0) >= FRAMES) {
      this.on = null;
      this.rest = 6;
      return;
    }
    if ((o.next -= dt) <= 0) {
      o.next = PACE;
      o.due = true;
    }
  }
  // Just before the picture for the player is drawn. figure(yes) shows or hides the player's body.
  shoot(figure) {
    const o = this.on;
    if (!o?.due) return;
    o.due = false;
    const E = this.E,
      r = E.renderer,
      p = o.p,
      c = this.cam,
      pl = E.player,
      s = Math.sin(o.t * 2.3 + o.sway) * 0.05;
    if (o.me) this.look.set(pl.x, pl.y + (E.getVehicle() ? 0.7 : 1.05), pl.z);
    else this.look.set(o.x, o.y + 1.5, o.z);
    c.position.set(p.x, p.y + 1.52 * p.scale, p.z);
    {
      const dx = this.look.x - p.x,
        dz = this.look.z - p.z,
        l = Math.hypot(dx, dz) || 1;
      c.position.x += (dx / l) * 0.42;
      c.position.z += (dz / l) * 0.42;
    }
    this.look.x += s;
    this.look.y += s * 0.6;
    c.lookAt(this.look);
    c.rotateZ(s * 0.5);
    c.updateMatrixWorld();
    this.rt ||= new THREE.WebGLRenderTarget(W, H, {
      type: THREE.UnsignedByteType,
      colorSpace: THREE.LinearSRGBColorSpace,
    });
    const was = r.getRenderTarget(),
      sh = r.shadowMap.needsUpdate,
      tone = r.toneMapping;
    figure(true);
    r.shadowMap.needsUpdate = false;
    const hide = E.camera.children.map((k) => [k, k.visible]);
    for (const [k] of hide) k.visible = false;
    try {
      r.setRenderTarget(this.rt);
      r.clear();
      bend.enter(E.scene, c);
      r.render(E.scene, c);
    } finally {
      bend.leave();
      for (const [k, v] of hide) k.visible = v;
      figure(false);
      r.setRenderTarget(was);
      r.shadowMap.needsUpdate = sh;
      r.toneMapping = tone;
    }
    o.wait = (o.wait || 0) + 1;
    const buf = new Uint8Array(W * H * 4);
    r.readRenderTargetPixelsAsync(this.rt, 0, 0, W, H, buf).then(
      () => {
        o.wait--;
        o.frames.push(this.develop(buf));
      },
      () => {
        o.wait = 0;
        this.on = null;
      },
    );
  }
  // From light to a picture like that of a small lens.
  develop(b) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d'),
      I = g.createImageData(W, H),
      d = I.data;
    let sum = 0;
    for (let i = 0; i < b.length; i += 64) sum += b[i] + b[i + 1] + b[i + 2];
    const k = Math.min(4.5, Math.max(1.05, (96 * 3) / (sum / (b.length / 64) + 12))) / 255,
      T = (this.table ||= Uint8ClampedArray.from({ length: 1025 }, (_, i) => {
        const v = (i / 1024) * 2;
        return 255 * Math.pow((v * (1 + v / 2.4)) / (1 + v), 1 / 2.2);
      }));
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const s = ((H - 1 - y) * W + x) * 4,
          t = (y * W + x) * 4;
        for (let j = 0; j < 3; j++) d[t + j] = T[Math.min(1024, (b[s + j] * k * 512) | 0)];
        d[t + 3] = 255;
      }
    g.putImageData(I, 0, 0);
    return c;
  }
  get(id) {
    const o = this.list.get(id);
    return o?.frames.length > 2 ? o : null;
  }
}

// ---------- In the hand ----------
const KEY = 'human-imposter-phone-v1',
  $ = (id) => document.getElementById(id),
  el = (t, x, c) => {
    const e = document.createElement(t);
    if (x !== undefined && x !== null) e.textContent = x;
    if (c) e.className = c;
    return e;
  };
const APPS = [
  ['blink', 'Blink', '👁'],
  ['people', 'People', '☎'],
  ['map', 'Map', '⌖'],
  ['camera', 'Camera', '◉'],
  ['paper', 'Paper', '▤'],
  ['notes', 'Notebook', '✎'],
  ['plan', 'Plans', '✦'],
  ['cars', 'Cars', '⛟'],
  ['firms', 'Shops', '⌂'],
  ['flat', 'Home', '⌧'],
  ['taxi', 'Taxi', '⛍'],
  ['fest', "What's on", '⚑'],
  ['body', 'Body', '♥'],
  ['games', 'Games', '◍'],
];
export class Phone {
  constructor(E) {
    this.E = E;
    this.on = false;
    this.app = 'home';
    this.clips = new Clips(E);
    this.mark = null;
    this.path = null;
    this.slow = 0;
    this.beat = 0;
    this.held = null;
    this.ran = false;
    this.zoom = 1;
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.me = new Diary(o?.seed === E.seed() ? o : null);
  }
  reset() {
    this.open(false);
    this.me = new Diary();
    this.mark = this.path = null;
    this.clips.clear();
    this.held = null;
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }
  save() {
    for (;;)
      try {
        localStorage.setItem(KEY, JSON.stringify({ seed: this.E.seed(), ...this.me.pack() }));
        return;
      } catch {
        if (!this.me.mine.length) return;
        this.me.base += this.me.mine.shift().won;
      }
  }
  get now() {
    return this.E.town.now;
  }
  // ---------- What is on Blink ----------
  people() {
    const E = this.E,
      Q = E.town.census.of(Math.round(E.player.x / E.CELL), Math.min(2, Math.round(E.player.z / E.CELL)));
    if (this.pool?.Q !== Q) {
      const L = Q.people.filter((p) => p.kind !== 'child');
      this.pool = {
        Q,
        L: L.filter((_, i) => i % Math.max(1, Math.floor(L.length / 70)) === 0).map((p) => ({
          id: p.id,
          name: p.name,
          shop: p.shop,
        })),
      };
    }
    return this.pool.L;
  }
  posts() {
    return feed(this.E.paper.events, this.me.mine, { now: this.now, seed: this.E.seed(), people: this.people() });
  }
  news(e, x, z) {
    if (!SAID[e.kind]) return;
    if (e.kind === 'chase' && this.held) {
      e.clip = this.held;
      this.held = null;
    } else if (FILMED.has(e.kind)) {
      const id = this.clips.film(x, this.E.player.y, z);
      if (id) e.clip = id;
    }
  }
  fresh() {
    return this.posts().filter((p) => p.t > this.me.seen && p.kind !== 'daily');
  }
  // ---------- Opening, keys ----------
  open(on, app = 'home') {
    const E = this.E;
    if (on && E.cover.question) return;
    if (on) {
      this.opened = true;
      this.app = app;
      this.draft = null;
      E.sound('click');
    }
    if (this.on === on) {
      if (on) this.render();
      return;
    }
    this.on = on;
    $('phone').classList.toggle('hidden', !on);
    document.body.classList.toggle('phoning', on);
    if (on) {
      document.exitPointerLock?.();
      this.render();
    } else {
      this.clipsOn = [];
      this.save();
      $('phone').contains(document.activeElement) && document.activeElement.blur();
    }
  }
  // Closed by the player, who goes on looking about.
  shut() {
    this.open(false);
    this.E.lock();
  }
  go(app) {
    this.app = app;
    this.draft = null;
    this.render();
    this.E.sound('click');
  }
  back() {
    if (this.draft) {
      this.draft = null;
      this.render();
    } else if (this.app !== 'home') this.go('home');
    else this.shut();
  }
  // True when the key was for the phone.
  key(code) {
    if (code === 'Escape' || code === 'Backspace') {
      this.back();
      return true;
    }
    if (code === 'KeyN') {
      this.shut();
      return true;
    }
    if (/^Arrow/.test(code) || code === 'Enter') {
      const L = [...$('phone').querySelectorAll('.phone-body button')];
      if (!L.length) return true;
      let i = L.indexOf(document.activeElement);
      if (code === 'Enter') {
        if (i >= 0) L[i].click();
        return true;
      }
      const step = this.app === 'home' && (code === 'ArrowUp' || code === 'ArrowDown') ? 3 : 1;
      i =
        i < 0
          ? 0
          : Math.max(0, Math.min(L.length - 1, i + (code === 'ArrowUp' || code === 'ArrowLeft' ? -step : step)));
      L[i].focus();
      L[i].scrollIntoView({ block: 'nearest' });
      return true;
    }
    return false;
  }
  // ---------- Screens ----------
  render() {
    const B = $('phoneBody'),
      top = B.scrollTop,
      same = this.was === this.app + (this.draft ? '+' : '');
    this.was = this.app + (this.draft ? '+' : '');
    this.clipsOn = [];
    B.replaceChildren();
    B.className = 'phone-body ' + this.app;
    $('phoneBack').classList.toggle('hidden', this.app === 'home');
    $('phoneTitle').textContent = this.app === 'home' ? '' : APPS.find((a) => a[0] === this.app)?.[1] || '';
    this['show_' + this.app](B);
    B.scrollTop = same ? top : 0;
    this.clock();
  }
  clock() {
    const h = this.E.life.hour,
      m = Math.floor((h % 1) * 60);
    $('phoneTime').textContent =
      Math.floor(((h + 11) % 12) + 1) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
  }
  show_home(B) {
    const E = this.E,
      w = el('div', '', 'phone-day');
    w.append(el('b', $('phoneTime').textContent || ''), el('span', WEATHER[E.forecast.kind].name));
    this.big = w.firstChild;
    const n = this.fresh().length;
    B.append(w);
    const g = el('div', '', 'phone-apps');
    for (const [id, name, icon] of APPS) {
      const b = el('button', '', 'app ' + id);
      b.append(el('i', icon), el('span', name));
      if (id === 'blink' && n) b.append(el('em', n));
      b.onclick = () =>
        id === 'camera'
          ? (this.open(false), E.photos.open(true))
          : id === 'paper'
            ? (this.open(false), E.showPaper(true))
            : id === 'notes'
              ? (this.open(false), E.showNotes())
              : this.go(id);
      g.append(b);
    }
    B.append(g);
    if (this.mark) {
      const b = el('button', 'Forget the way to ' + this.mark.name, 'phone-wide');
      b.onclick = () => {
        this.mark = this.path = null;
        this.render();
      };
      B.append(b);
    }
  }
  show_blink(B) {
    const now = this.now,
      L = this.posts(),
      fans = this.me.fans(now),
      old = this.me.seen;
    this.me.seen = now;
    this.badge();
    const head = el('div', '', 'blink-top');
    head.append(el('span', fans + (fans === 1 ? ' follower' : ' followers')));
    const add = el('button', 'Post a picture');
    add.onclick = () => {
      this.draft = {};
      this.render();
    };
    head.append(add);
    if (this.draft) {
      this.show_draft(B);
      return;
    }
    B.append(head);
    for (const p of L) {
      const a = el('article', '', p.mine ? 'mine' : ''),
        h = el('header'),
        f = el('i', p.name[0]);
      f.style.background =
        'hsl(' + ([...p.name].reduce((n, c) => (n * 7 + c.charCodeAt(0)) | 0, 3) % 360) + ' 34% 42%)';
      const who = el('span');
      who.append(el('b', p.name), el('small', (p.mine ? '' : handle(p.name) + ' · ') + ago(now - p.t)));
      h.append(f, who);
      if (p.t > old && p.kind !== 'daily') h.append(el('em', 'New'));
      a.append(h, el('p', p.text));
      const clip = p.clip && this.clips.get(p.clip);
      if (clip) {
        const c = el('canvas', '', 'clip');
        c.width = W;
        c.height = H;
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', 'A short film of what happened');
        c.getContext('2d').drawImage(clip.frames[0], 0, 0);
        a.append(c);
        this.clipsOn.push({ c, clip, i: 0 });
      } else if (p.pic) {
        const i = el('img');
        i.src = p.pic;
        i.alt = 'Picture: ' + p.text;
        a.append(i);
      }
      a.append(el('small', '👁 ' + p.likes + ' looked with both eyes', 'likes'));
      for (const t of p.talk) {
        const q = el('p', '', 'talk');
        q.append(el('b', t.name + ' '), document.createTextNode(t.text));
        a.append(q);
      }
      B.append(a);
    }
  }
  show_draft(B) {
    const E = this.E,
      D = this.draft,
      now = this.now,
      L = E.photos.list.filter((p) => !this.me.mine.some((m) => m.from === p.when + p.caption)).slice(0, 6);
    if (this.me.today(now) >= DAILY_POSTS) {
      B.append(
        el('p', DAILY_POSTS + ' pictures a day are enough. Blink says so, and Blink never sleeps.', 'phone-note'),
      );
      return;
    }
    if (!D.photo) {
      if (!L.length) {
        B.append(el('p', 'You have no pictures yet. Take one with the camera, and come back.', 'phone-note'));
        return;
      }
      B.append(el('p', 'Which one?', 'phone-note'));
      const g = el('div', '', 'phone-pics');
      for (const p of L) {
        const b = el('button'),
          i = el('img');
        i.src = p.src;
        i.alt = p.caption;
        b.append(i, el('span', '★'.repeat(p.stars)));
        b.onclick = () => {
          D.photo = p;
          D.options = captions(Math.floor(now * 60));
          this.render();
        };
        g.append(b);
      }
      B.append(g);
      return;
    }
    const i = el('img', '', 'phone-pick');
    i.src = D.photo.src;
    i.alt = D.photo.caption;
    B.append(i, el('p', 'What would one of them write?', 'phone-note'));
    for (const c of D.options) {
      const b = el('button', c.text, 'phone-wide');
      b.onclick = () => this.post(D.photo, c);
      B.append(b);
    }
  }
  post(photo, c) {
    const i = new Image();
    i.onload = () => {
      const k = Math.min(1, 320 / i.width),
        q = document.createElement('canvas');
      q.width = i.width * k;
      q.height = i.height * k;
      q.getContext('2d').drawImage(i, 0, 0, q.width, q.height);
      const m = this.me.post(q.toDataURL('image/jpeg', 0.7), photo.stars, c, this.now);
      if (!m) return;
      m.from = photo.when + photo.caption;
      this.save();
      this.draft = null;
      const C = this.E.cover,
        V = C.cover;
      if (C.story && !V.exposed) {
        if (c.ok > 0) V.value = Math.max(0, V.value - 15);
        else if (c.ok < 0) V.value = Math.min(88, V.value + 18);
      }
      this.E.sound(c.ok < 0 ? 'bad' : 'good');
      if (this.on) this.render();
      this.E.notify(
        c.ok > 0
          ? 'Posted. It sounds just like them.'
          : c.ok < 0
            ? 'Posted. That sounded a little too real.'
            : 'Posted. Nobody will object to it.',
      );
    };
    i.src = photo.src;
  }
  show_people(B) {
    const E = this.E,
      T = E.town,
      F = E.favours;
    if (F.on) {
      const b = el('button', '', 'phone-card');
      b.append(el('b', 'A favour'), el('p', F.note()));
      b.onclick = () => {
        this.mark = null;
        this.go('map');
      };
      B.append(b);
    }
    const L = [...T.bonds.list]
      .filter(([id, b]) => b.met > 0 && T.out(id) !== 'dead' && T.find(id))
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 14);
    if (!L.length) {
      B.append(el('p', 'Nobody yet. Talk to residents: whoever has spoken to you once is in here.', 'phone-note'));
      return;
    }
    for (const [id] of L) {
      const w = T.find(id),
        m = T.bonds.mood(id),
        a = el('div', '', 'phone-card'),
        out = T.out(id),
        at = out ? null : T.plan(w),
        row = el('div', '', 'phone-row');
      a.append(
        el('b', w.name),
        el(
          'p',
          (w.role ? w.role + ' · ' : '') +
            MOODS[m] +
            ' · ' +
            (out
              ? 'in hospital'
              : {
                  work: 'at work',
                  sleep: 'asleep',
                  home: 'at home',
                  way: 'on the way to work',
                  back: 'on the way home',
                  out: 'out and about',
                }[at?.what] || 'somewhere'),
        ),
      );
      const go = el('button', 'Show the way');
      go.onclick = () => {
        const p = F.where(id);
        if (p) {
          this.set(p.x, p.z, w.first);
          this.go('map');
        }
      };
      row.append(go);
      if ((m === 'warm' || m === 'friend') && !out && at?.what !== 'sleep') {
        if (!F.on && F.rest <= 0 && !E.atWar && F.asked[id] !== T.day) {
          const b = el('button', 'Can I help?');
          b.onclick = () => this.ask(w);
          row.append(b);
        }
        if (m === 'friend' && E.cover.story && !E.cover.cover.exposed && this.me.vouched[id] !== T.day) {
          const b = el('button', 'Say something nice about me');
          b.onclick = () => {
            this.me.vouched[id] = T.day;
            const V = E.cover.cover;
            V.value = Math.max(0, V.value - VOUCH);
            this.save();
            E.caption(
              {
                name: w.name,
                what: 'On the phone',
                line: 'I have told nine people that you are ordinary. They were impressed by how ordinary.',
              },
              5,
            );
            E.sound('good');
            this.render();
          };
          row.append(b);
        }
      }
      a.append(row);
      B.append(a);
    }
  }
  ask(w) {
    const E = this.E,
      F = E.favours,
      o = offer(w, F.context(w), this.now);
    F.asked[w.id] = E.town.day;
    if (!o) {
      F.save();
      E.caption(
        { name: w.name, what: 'On the phone', line: 'At the moment I have everything twice. Ask me tomorrow.' },
        5,
      );
      this.render();
      return;
    }
    E.caption({ name: w.name, what: 'On the phone', line: words(FAVOURS[o.kind].ask[0], o, F.c) }, 9);
    F.take(o);
    this.render();
  }
  show_cars(B) {
    this.E.garage.screen(B, el, this);
  }
  show_games(B) {
    this.E.sports.screen(B, el, this);
  }
  show_firms(B) {
    this.E.business.screen(B, el, this);
  }
  show_fest(B) {
    this.E.fest.screen(B);
  }
  show_taxi(B) {
    this.E.transit.screen(B);
  }
  show_body(B) {
    this.E.vigor.screen(B);
  }
  show_flat(B) {
    this.E.flat.screen(B, el, this);
  }
  show_plan(B) {
    this.E.caper.screen(B, el, this);
  }
  // ---------- The map ----------
  set(x, z, name) {
    this.mark = { x, z, name };
    this.path = null;
    this.slow = 0;
    this.E.sound('click');
  }
  show_map(B) {
    const E = this.E,
      c = el('canvas', '', 'phone-map');
    c.width = c.height = 560;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'Map of the city. Click to choose where to go.');
    B.append(c);
    this.map = c;
    this.at ||= null;
    this.at = { x: E.player.x, z: E.player.z };
    const row = el('div', '', 'phone-row');
    for (const [t, f] of [
      ['Nearer', () => (this.zoom = Math.min(2, this.zoom * 1.5))],
      ['Farther', () => (this.zoom = Math.max(0.45, this.zoom / 1.5))],
    ]) {
      const b = el('button', t);
      b.onclick = () => {
        f();
        this.draw();
      };
      row.append(b);
    }
    if (this.mark) {
      const b = el('button', 'Forget it');
      b.onclick = () => {
        this.mark = this.path = null;
        this.render();
      };
      row.append(b);
    }
    B.append(
      row,
      el(
        'p',
        this.mark
          ? 'To ' + this.mark.name + ': ' + Math.round(this.long()) + ' m by street.'
          : 'Click a place, and the phone finds the way.',
        'phone-note',
      ),
    );
    let drag = null;
    c.onpointerdown = (e) => {
      drag = { x: e.clientX, y: e.clientY, at: { ...this.at }, far: 0 };
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (!drag) return;
      const k = 1 / ((this.scale * c.clientWidth) / c.width),
        dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.far = Math.max(drag.far, Math.hypot(dx, dy));
      if (drag.far > 6) {
        this.at = { x: drag.at.x - dx * k, z: drag.at.z - dy * k };
        this.draw();
      }
    };
    c.onpointerup = (e) => {
      if (!drag) return;
      const far = drag.far;
      drag = null;
      if (far > 6) return;
      const q = c.getBoundingClientRect(),
        k = c.width / q.width / this.scale,
        x = this.at.x + (e.clientX - q.left - q.width / 2) * k,
        z = this.at.z + (e.clientY - q.top - q.height / 2) * k;
      this.choose(x, z);
    };
    this.draw();
  }
  choose(x, z) {
    const E = this.E,
      l = E.layoutAt(x, z),
      b = l.bs?.find((b) => Math.abs(b.x - x) < b.w / 2 + 1 && Math.abs(b.z - z) < b.d / 2 + 1);
    if (b) this.set(b.x, b.z + b.d / 2 + 1.5, b.name);
    else this.set(x, z, l.landmark || l.theme?.name || 'that corner');
    this.trace();
    this.render();
  }
  get scale() {
    return 0.95 * this.zoom;
  }
  draw() {
    if (!this.map?.isConnected) return;
    this.E.drawMap(this.map, this.at.x, this.at.z, this.scale, this.path, this.mark);
  }
  trace() {
    const pl = this.E.player,
      m = this.mark;
    this.path = m ? trace(pl.x, pl.z, m.x, m.z, this.E.CELL, this.E.street) : null;
  }
  long() {
    if (!this.path) this.trace();
    let n = 0;
    for (let i = 1; i < this.path.length; i++)
      n += Math.hypot(this.path[i][0] - this.path[i - 1][0], this.path[i][1] - this.path[i - 1][1]);
    return n;
  }
  point() {
    const m = this.mark;
    return m ? { x: m.x, y: this.E.groundAt(m.x, m.z, 99) + 2.2, z: m.z, name: m.name } : null;
  }
  // ---------- Frame ----------
  badge() {
    const n = this.on && this.app === 'blink' ? 0 : this.fresh().length,
      b = $('phoneBadge');
    b.textContent = n > 9 ? '9+' : n;
    b.classList.toggle('hidden', !n);
  }
  update(dt) {
    const E = this.E;
    this.clips.update(dt);
    const run = E.cover.story && E.cover.cover.exposed;
    if (run && !this.ran) this.wait = 1.6;
    this.ran = run;
    if (this.wait > 0 && (this.wait -= dt) <= 0 && run) this.held = this.clips.film() || this.held;
    if ((this.slow -= dt) <= 0) {
      this.slow = 1.2;
      const m = this.mark,
        pl = E.player;
      if (m) {
        if (Math.hypot(m.x - pl.x, m.z - pl.z) < 9) {
          E.notify('You are there · ' + m.name);
          this.mark = this.path = null;
          if (this.on) this.render();
        } else this.trace();
      }
      const g = this.me.gift(this.now);
      if (g) {
        E.heist.wallet.earn(g[1]);
        E.heist.saveMoney();
        this.save();
        E.notify(g[0] + ' followers · Blink sends you $' + g[1] + ' and a sticker');
      }
      this.badge();
      if (this.on) {
        this.clock();
        if (this.app === 'home' && this.big) this.big.textContent = $('phoneTime').textContent;
        if (this.app === 'map') this.draw();
      }
    }
    if (this.on && this.clipsOn?.length && !E.weapons.calm && (this.beat -= dt) <= 0) {
      this.beat = PACE;
      for (const o of this.clipsOn) {
        o.i = (o.i + 1) % o.clip.frames.length;
        o.c.getContext('2d').drawImage(o.clip.frames[o.i], 0, 0);
      }
    }
  }
}
