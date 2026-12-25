// What stands on the screen while playing. It shows what matters now and lets the rest fade; holding Tab brings everything back, and with it the wheel of weapons and tools.
// Pure: tidy(), visible(), bearing(), rim(), pick(), sector(), arc(), Feed, roll(), reach(), hint(). Hud draws them.
const KEY = 'human-imposter-hud-v1',
  $ = (id) => document.getElementById(id),
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const MODES = { auto: 'Fades by itself', full: 'Always shown', min: 'Only what matters' };
export const HOLD = { cover: 4, mission: 9, money: 5, place: 5, tools: 2.6, help: 8, health: 4 }; // seconds something stays after it has changed
export const START = { show: 'auto', size: 100, turn: true };
export function tidy(o) {
  const s = { ...START };
  if (o && typeof o === 'object') {
    if (Object.hasOwn(MODES, o.show)) s.show = o.show;
    if (Number.isFinite(o.size)) s.size = clamp(Math.round(o.size / 5) * 5, 80, 130);
    if (typeof o.turn === 'boolean') s.turn = o.turn;
  }
  return s;
}
// Whether a part of the display is shown. since: seconds since it changed; need: it matters now; peek: Tab is held.
export const visible = (show, id, since, need = false, peek = false) =>
  peek || need || show === 'full' || (show === 'auto' && since < HOLD[id]);
// Where something lies, seen by somebody who looks in the direction yaw: 0 ahead, a quarter turn to the right is positive.
export const bearing = (dx, dz, yaw) =>
  Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw));
// A mark that lies beyond the edge of the radar waits on its rim.
export function rim(x, y, R) {
  const d = Math.hypot(x, y);
  return d <= R ? [x, y, false] : [(x / d) * R, (y / d) * R, true];
}
// Which of n fields of a wheel is meant; the first is at the top, and they go round clockwise. -1 in the middle.
export function pick(x, y, n, dead = 34) {
  if (Math.hypot(x, y) < dead || n < 1) return -1;
  const a = Math.atan2(x, -y) / (Math.PI * 2);
  return Math.round(((a + 1) % 1) * n) % n;
}
const on = (r, a) => [r * Math.sin(a), -r * Math.cos(a)].map((v) => +v.toFixed(2));
// The outline of one field of the wheel, and a piece of a circle. Angles go clockwise from the top.
export function sector(i, n, r0, r1, gap = 5) {
  const w = Math.PI / n,
    m = i * 2 * w,
    a = (r, s) => m + s * (w - gap / 2 / r),
    L = w > Math.PI / 2 ? 1 : 0,
    p = (r, s) => on(r, a(r, s)).join(' ');
  return `M${p(r1, -1)}A${r1} ${r1} 0 ${L} 1 ${p(r1, 1)}L${p(r0, 1)}A${r0} ${r0} 0 ${L} 0 ${p(r0, -1)}Z`;
}
export function arc(r, a, b) {
  const L = Math.abs(b - a) > Math.PI ? 1 : 0,
    S = b > a ? 1 : 0;
  return `M${on(r, a).join(' ')}A${r} ${r} 0 ${L} ${S} ${on(r, b).join(' ')}`;
}
// Messages, newest last. The same one twice is counted instead of repeated.
export class Feed {
  constructor(max = 4) {
    this.max = max;
    this.items = [];
    this.n = 0;
  }
  static lasts(text) {
    return clamp(1.9 + text.length * 0.05, 2.8, 6.5);
  }
  add(text) {
    const e = this.items.find((i) => i.text === text);
    if (e) {
      e.times++;
      e.left = Feed.lasts(text);
      return e;
    }
    const i = { id: ++this.n, text, times: 1, left: Feed.lasts(text) };
    this.items.push(i);
    if (this.items.length > this.max) this.items.shift();
    return i;
  }
  tick(dt) {
    const n = this.items.length;
    for (const i of this.items) i.left -= dt;
    this.items = this.items.filter((i) => i.left > 0);
    return this.items.length !== n;
  }
}
// A number that runs up or down to its new value within a second or so.
export function roll(v, to, dt) {
  const d = to - v;
  if (Math.abs(d) < 1) return to;
  const s = Math.max(1, Math.abs(d) * Math.min(1, dt * 7));
  return Math.abs(d) <= s ? to : v + Math.sign(d) * s;
}
// How many metres the radar shows from its middle to its rim: farther ahead when moving fast.
export const reach = (speed) => 95 + clamp((Math.abs(speed) - 4) / 26) * 120;
// "E · Talk to Ada · reading" as a key, what it does, and what else there is to say.
export function hint(text) {
  const m = /^(E|F|Q|L|K|Space) · /.exec(text),
    rest = m ? text.slice(m[0].length) : text,
    k = rest.indexOf(' · ');
  return { key: m?.[1] || '', what: k < 0 ? rest : rest.slice(0, k), more: k < 0 ? '' : rest.slice(k + 3) };
}

const DIAL = [-2.36, 2.36],
  R = 100,
  EYE = { good: '#a8f07a', bad: '#ff5a44' },
  dollars = (n) => '$' + Math.round(n).toLocaleString('en-US');
export class Hud {
  constructor(E) {
    this.E = E;
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY));
    } catch {}
    this.set = tidy(o);
    this.feed = new Feed(matchMedia('(pointer:coarse)').matches ? 2 : 4);
    this.t = 0;
    this.at = {};
    this.was = {};
    this.peek = false;
    this.wheel = null;
    this.hits = [];
    this.metres = 95;
    this.base = null;
    this.frame = 0;
    this.cash = null;
    this.mark = 0;
    this.said = '';
    this.game = $('game');
    this.map = $('map');
    this.marks = $('marks').getContext('2d');
    this.ring = $('threat').getContext('2d');
    $('healthFill').setAttribute('d', arc(96, -2.75, -0.4));
    $('healthGhost').setAttribute('d', arc(96, -2.75, -0.4));
    $('healthBack').setAttribute('d', arc(96, -2.75, -0.4));
    for (const id of ['breathFill', 'breathBack']) $(id).setAttribute('d', arc(96, 2.75, 0.4));
    for (const id of ['dialBack', 'dialFill']) $(id).setAttribute('d', arc(84, ...DIAL));
    $('dialRed').setAttribute('d', arc(84, 1.75, DIAL[1]));
    // The hint under the middle of the view reads like text to everybody else.
    const h = $('targetHint'),
      me = this;
    this.hint = {
      get textContent() {
        return me.said;
      },
      set textContent(t) {
        if (t === me.said) return;
        me.said = t;
        const q = hint(t),
          el = (k, x, c) => {
            const e = document.createElement(k);
            e.textContent = x;
            if (c) e.className = c;
            return e;
          };
        h.replaceChildren(
          ...(q.key ? [el('kbd', q.key), el('i', ' · ')] : []),
          el('b', q.what),
          ...(q.more ? [el('i', ' · '), el('small', q.more)] : []),
        );
      },
      classList: h.classList,
    };
    $('wheel').addEventListener('pointerdown', (e) => {
      const b = $('wheelFace').getBoundingClientRect(),
        k = b.width / 2 / 210,
        x = (e.clientX - b.left - b.width / 2) / k,
        y = (e.clientY - b.top - b.height / 2) / k;
      e.preventDefault();
      if (!this.wheel) return;
      const i = pick(x, y, this.wheel.list.length, 60);
      this.wheel.i = Math.hypot(x, y) < 215 ? i : -1;
      this.close(this.wheel.i >= 0);
    });
    this.settings();
  }
  // ---------- Settings ----------
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.set));
    } catch {}
    this.dress();
  }
  dress() {
    this.game.style.setProperty('--hs', this.set.size / 100);
    this.game.dataset.hud = this.set.show;
  }
  settings() {
    const s = this.set,
      show = $('hudShow'),
      size = $('hudSize'),
      turn = $('hudTurn'),
      say = () => ($('hudSizeNow').textContent = s.size + '%');
    show.replaceChildren(...Object.entries(MODES).map(([k, t]) => new Option(t, k)));
    show.value = s.show;
    size.value = s.size;
    turn.value = s.turn ? 'turn' : 'north';
    say();
    show.onchange = () => {
      s.show = show.value;
      this.save();
    };
    size.oninput = () => {
      s.size = +size.value;
      say();
      this.save();
    };
    turn.onchange = () => {
      s.turn = turn.value === 'turn';
      this.save();
    };
    this.dress();
  }
  // ---------- What others tell it ----------
  note(text) {
    this.feed.add(text);
    this.lines();
  }
  lines() {
    const box = $('notice');
    box.replaceChildren(
      ...this.feed.items.map((i) => {
        const e = document.createElement('p');
        e.dataset.id = i.id;
        e.textContent = i.text;
        if (i.times > 1) {
          const n = document.createElement('b');
          n.textContent = ' ×' + i.times;
          e.append(n);
        }
        if (i.seen) e.className = 'old';
        i.seen = true;
        return e;
      }),
    );
    box.classList.toggle('show', this.feed.items.length > 0);
  }
  // Large words in the upper middle. kind: 'good', 'bad' or nothing.
  banner(title, sub = '', kind = '') {
    const b = $('banner');
    $('bannerTitle').textContent = title;
    $('bannerSub').textContent = sub;
    b.className = 'banner ' + kind;
    void b.offsetWidth;
    b.classList.add('show');
    this.big = 3.6;
  }
  // Something hurt the player from there.
  struck(x, z) {
    this.hits = this.hits.filter((h) => Math.hypot(h.x - x, h.z - z) > 2);
    this.hits.push({ x, z, t: 1.3 });
    if (this.hits.length > 6) this.hits.shift();
  }
  // The player's shot has met somebody.
  hit(out = false) {
    const r = $('reticle');
    r.classList.remove('met', 'out');
    void r.offsetWidth;
    r.classList.add('met');
    if (out) r.classList.add('out');
    this.mark = 0.35;
  }
  touch(id) {
    this.at[id] = this.t;
  }
  // ---------- The wheel ----------
  tools() {
    return [...document.querySelectorAll('#hotbar .tool:not(.hidden)')];
  }
  // Tab goes down: everything is shown, and on foot the wheel opens as well.
  hold() {
    this.peek = true;
    if (!this.E.canArm()) return;
    this.open();
  }
  let() {
    this.peek = false;
    if (this.wheel) this.close(true);
  }
  open() {
    if (this.wheel) return;
    this.wheeled = true;
    const list = this.tools(),
      n = list.length,
      face = $('wheelFace'),
      now = list.findIndex((b) => +b.dataset.tool === this.E.toolNow());
    this.wheel = { list, x: 0, y: 0, i: now };
    $('wheelArt').innerHTML = list.map((b, i) => `<path d="${sector(i, n, 92, 205)}"/>`).join('');
    for (const e of face.querySelectorAll('.pick')) e.remove();
    list.forEach((b, i) => {
      const e = document.createElement('div'),
        [x, y] = on(149, (i / n) * Math.PI * 2);
      e.className = 'pick';
      e.style.cssText = `left:${210 + x}px;top:${210 + y}px`;
      e.append(
        ...[...b.children]
          .filter((c) => !c.classList.contains('key'))
          .map((c) => {
            const d = c.cloneNode(true);
            d.removeAttribute('id');
            return d;
          }),
      );
      face.append(e);
    });
    $('wheel').classList.remove('hidden');
    this.turn();
  }
  steer(dx, dy) {
    const w = this.wheel;
    w.x += dx;
    w.y += dy;
    const l = Math.hypot(w.x, w.y);
    if (l > 110) {
      w.x *= 110 / l;
      w.y *= 110 / l;
    }
    const i = pick(w.x, w.y, w.list.length);
    if (i >= 0 && i !== w.i) {
      w.i = i;
      this.turn();
    }
  }
  spin(step) {
    const w = this.wheel;
    w.i = (w.i + step + w.list.length) % w.list.length;
    w.x = w.y = 0;
    this.turn();
  }
  turn() {
    const w = this.wheel,
      b = w.list[w.i];
    $('wheelArt')
      .querySelectorAll('path')
      .forEach((p, i) => p.classList.toggle('on', i === w.i));
    $('wheelFace')
      .querySelectorAll('.pick')
      .forEach((p, i) => p.classList.toggle('on', i === w.i));
    $('wheelName').textContent = b ? b.lastElementChild.textContent : '';
    $('wheelSay').textContent = b ? b.title : '';
  }
  close(take = false) {
    const w = this.wheel;
    if (!w) return;
    this.wheel = null;
    $('wheel').classList.add('hidden');
    const b = w.list[w.i];
    if (take && b && +b.dataset.tool !== this.E.toolNow()) this.E.selectTool(+b.dataset.tool);
  }
  // The mouse wheel goes to the next one without opening anything.
  next(step) {
    if (this.wheel) return this.spin(step);
    if (!this.E.canArm()) return;
    const l = this.tools(),
      i = l.findIndex((b) => +b.dataset.tool === this.E.toolNow());
    this.E.selectTool(+l[(i + step + l.length) % l.length].dataset.tool);
  }
  drop() {
    this.peek = false;
    this.close();
  }
  // ---------- Each frame ----------
  // real: seconds, also while time crawls. playing: neither paused nor on the title page.
  update(real, playing) {
    const dt = Math.min(real, 0.2);
    if (!playing) {
      if (this.wheel || this.peek) this.drop();
      return;
    }
    this.t += dt;
    this.frame++;
    if (this.feed.tick(dt)) this.lines();
    if (this.big > 0 && (this.big -= dt) <= 0) $('banner').classList.remove('show');
    if (this.mark > 0 && (this.mark -= dt) <= 0) $('reticle').classList.remove('met', 'out');
    this.state(dt);
    this.radar(dt);
    this.threats(dt);
  }
  // Notes what has changed, and shows or hides the parts.
  changed(id, v) {
    if (this.was[id] !== v) {
      const first = !(id in this.was);
      this.was[id] = v;
      if (!first || id === 'mission' || id === 'place') this.touch(id);
    }
  }
  show(el, id, need) {
    const on = visible(this.set.show, id, this.t - (this.at[id] ?? -1e9), need, this.peek);
    if (el.dataset.on !== String(on)) el.dataset.on = on;
  }
  state(dt) {
    const E = this.E,
      I = E.cover,
      c = I.cover,
      W = E.heist.wallet,
      tool = E.toolNow(),
      h = E.pursuit.health.value,
      v = E.getVehicle(),
      b = E.bikes.on;
    this.changed('cover', Math.ceil(c.value / 10) + '|' + c.exposed + '|' + I.me.worn + '|' + E.war.phase);
    this.show($('cover'), 'cover', c.exposed || c.value >= 1 || !!I.mimicking || (I.watch > 0 && !!c.why));
    this.changed('mission', $('missionTitle').textContent + $('missionGoal').textContent);
    this.show($('mission'), 'mission', !!I.search);
    this.changed('place', $('district').textContent);
    this.show($('where'), 'place', false);
    $('place').hidden = $('place').textContent.toUpperCase() === $('district').textContent;
    this.changed('tools', tool + '|' + this.tools().length);
    this.show($('hotbar'), 'tools', false);
    $('hotbar').classList.toggle('idle', tool === 1);
    if ($('reticle').dataset.tool !== String(tool)) $('reticle').dataset.tool = tool;
    this.changed('health', Math.ceil(h));
    this.show($('health'), 'health', h < 100);
    const own = !!(v || b);
    this.changed('help', own);
    $('vehicleHelp').classList.toggle('hidden', !own);
    this.show($('vehicleHelp'), 'help', false);
    // Money runs to its new amount, and says by how much it changed.
    if (this.cash === null) this.cash = this.last = W.cash;
    if (W.cash !== this.last || W.safe !== this.safe) {
      const d = W.cash - this.last;
      if (this.safe !== undefined) this.touch('money');
      if (d) {
        const e = $('cashDelta');
        e.textContent = (d > 0 ? '+' : '−') + dollars(Math.abs(d));
        e.className = 'delta ' + (d > 0 ? 'up' : 'down');
        void e.offsetWidth;
        e.classList.add('show');
      }
      this.last = W.cash;
      this.safe = W.safe;
    }
    if (this.cash !== W.cash || !$('cash').textContent) {
      this.cash = roll(this.cash, W.cash, dt);
      $('cash').textContent = dollars(this.cash);
    }
    this.show($('purse'), 'money', false);
    if (v || b) {
      const s = Math.abs(v ? v.speed : b.v),
        top = v ? E.topSpeed(v) : b.kind ? 48 : 12,
        k = clamp(s / top / 1.04);
      $('dialFill').style.setProperty('--v', (k * 100).toFixed(1));
      const g = v ? E.gear(v) : 0,
        t = v && v.speed < -0.3 ? 'R' : g ? String(g) : '';
      if ($('gear').textContent !== t) $('gear').textContent = t;
    }
  }
  // ---------- The radar ----------
  // The city is painted now and then, a little larger than what is seen, and turned and moved in between. What moves is drawn over it.
  radar(dt) {
    const E = this.E,
      pl = E.player,
      v = E.getVehicle(),
      speed = v ? v.speed : E.bikes.on ? E.bikes.on.v : E.rides.on ? E.rides.speed : 0,
      cv = this.map,
      want = reach(speed);
    this.metres += (want - this.metres) * Math.min(1, dt * 1.2);
    const K = 1.36,
      css = R / this.metres,
      [ax, az] = E.shiftAt(pl.x, pl.z),
      X = pl.x + ax,
      Z = pl.z + az;
    let b = this.base;
    if (
      !b ||
      this.frame - b.frame > 70 ||
      Math.hypot(X - b.X, Z - b.Z) * b.css > R * 0.3 ||
      Math.abs(css / b.css - 1) > 0.09
    ) {
      const s = (css * cv.width) / (2 * R * K);
      b = this.base = { X, Z, css, frame: this.frame, names: E.paintMap(cv, s) };
    }
    const a = E.heading(),
      turn = this.set.turn ? a : 0,
      q = css / b.css;
    cv.style.transform = `rotate(${turn}rad) scale(${q}) translate(${(b.X - X) * b.css}px,${(b.Z - Z) * b.css}px)`;
    if (this.frame % 2) return;
    const c = this.marks,
      D = 232,
      k = c.canvas.width / D,
      cos = Math.cos(turn),
      sin = Math.sin(turn);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, D, D);
    c.translate(D / 2, D / 2);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const to = (x, z) => {
      const [u, w] = E.shiftAt(x, z),
        p = (x + u - X) * css,
        r = (z + w - Z) * css;
      return [p * cos - r * sin, p * sin + r * cos];
    };
    c.save();
    c.beginPath();
    c.arc(0, 0, R - 9, 0, 7);
    c.clip();
    for (const m of b.names) {
      const [x, y] = to(m.x, m.z);
      if (Math.hypot(x, y) > R) continue;
      if (m.disc) {
        c.fillStyle = m.c;
        c.strokeStyle = m.e;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x, y, 7, 0, 7);
        c.fill();
        c.stroke();
        c.fillStyle = m.e;
        c.font = '900 9px sans-serif';
        c.fillText(m.text, x, y + 0.5);
      } else {
        c.font = '900 15px sans-serif';
        c.lineWidth = 3.5;
        c.strokeStyle = m.e;
        c.strokeText(m.text, x, y);
        c.fillStyle = m.c;
        c.fillText(m.text, x, y);
      }
    }
    // What somebody looking ahead can see.
    c.save();
    if (!this.set.turn) c.rotate(-a);
    const g = c.createLinearGradient(0, 0, 0, -52);
    g.addColorStop(0, 'rgba(255,236,190,.5)');
    g.addColorStop(1, 'rgba(255,236,190,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-30, -52);
    c.lineTo(30, -52);
    c.closePath();
    c.fill();
    c.restore();
    const L = E.blips();
    for (const m of L)
      if (!m.rim) {
        const [x, y] = to(m.x, m.z);
        if (Math.hypot(x, y) > R) continue;
        c.fillStyle = m.c;
        if (m.e) {
          c.strokeStyle = m.e;
          c.lineWidth = 1.4;
          c.beginPath();
          c.arc(x, y, m.r, 0, 7);
          c.fill();
          c.stroke();
        } else c.fillRect(x - m.r, y - m.r, m.r * 2, m.r * 2);
      }
    c.restore();
    for (const m of L)
      if (m.rim) {
        const [x, y, off] = rim(...to(m.x, m.z), R - 13);
        c.save();
        c.translate(x, y);
        if (off) c.scale(0.86, 0.86);
        c.fillStyle = m.c;
        c.strokeStyle = '#101b1f';
        c.lineWidth = 2;
        if (m.pulse !== undefined) {
          c.strokeStyle = m.c;
          c.lineWidth = 2.4;
          for (const r of [m.pulse, m.pulse + 4]) {
            c.beginPath();
            c.arc(0, 0, r, 0, 7);
            c.stroke();
          }
        } else if (m.text) {
          c.beginPath();
          c.arc(0, 0, 8, 0, 7);
          c.fill();
          c.stroke();
          c.fillStyle = '#101b1f';
          c.font = '800 10px sans-serif';
          c.fillText(m.text, 0, 0.5);
        } else {
          c.rotate(Math.PI / 4);
          c.fillRect(-5.5, -5.5, 11, 11);
          c.strokeRect(-5.5, -5.5, 11, 11);
        }
        c.restore();
      }
    // North, and the player.
    {
      const x = Math.sin(turn) * (R + 1),
        y = -Math.cos(turn) * (R + 1);
      c.fillStyle = '#16262b';
      c.beginPath();
      c.arc(x, y, 9.5, 0, 7);
      c.fill();
      c.fillStyle = '#fff';
      c.font = '800 11px Inter,sans-serif';
      c.fillText('N', x, y + 0.5);
    }
    c.save();
    if (!this.set.turn) c.rotate(-a);
    c.fillStyle = '#fff';
    c.strokeStyle = '#101b1f';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -9.5);
    c.lineTo(7, 7);
    c.lineTo(0, 3.4);
    c.lineTo(-7, 7);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
  }
  // ---------- Around the middle of the view ----------
  // Arcs that point at whoever looks while it matters, at wardens who aim, and at where a blow came from.
  threats(dt) {
    const E = this.E,
      I = E.cover,
      c = I.cover,
      g = this.ring,
      D = 420,
      cv = g.canvas,
      pl = E.player,
      yaw = pl.yaw,
      list = [];
    for (const h of this.hits) h.t -= dt;
    this.hits = this.hits.filter((h) => h.t > 0);
    if (I.story && E.war.phase === 'quiet' && !E.flying() && (c.exposed || (c.why && I.watch > 0) || c.value > 25))
      for (const p of I.eyes || [])
        if (p.state !== 'down')
          list.push([
            bearing(p.x - pl.x, p.z - pl.z, yaw),
            c.exposed || c.value > 70 ? EYE.bad : c.value > 35 ? '#ffab54' : '#ffe79a',
            0.3 + 0.5 * clamp(c.value / 70),
            0.11,
            c.exposed ? 4 : 3,
          ]);
    if (E.pursuit.chasing)
      for (const p of E.life.people)
        if (p.warden && p.aim > 0 && p.state === 'hunt')
          list.push([bearing(p.x - pl.x, p.z - pl.z, yaw), EYE.bad, 0.95, 0.06, 8]);
    for (const h of this.hits)
      list.push([bearing(h.x - pl.x, h.z - pl.z, yaw), '#ff3a26', Math.min(1, h.t * 1.2), 0.26, 11]);
    if (!list.length) {
      if (this.drawn) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        this.drawn = false;
      }
      return;
    }
    this.drawn = true;
    const k = cv.width / D;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, D, D);
    g.translate(D / 2, D / 2);
    g.lineCap = 'butt';
    for (const [a, col, al, w, t] of list) {
      g.globalAlpha = al;
      g.strokeStyle = '#0a1214';
      g.lineWidth = t + 3;
      g.beginPath();
      g.arc(0, 0, 150 + t / 2, a - Math.PI / 2 - w - 0.01, a - Math.PI / 2 + w + 0.01);
      g.stroke();
      g.strokeStyle = col;
      g.lineWidth = t;
      g.beginPath();
      g.arc(0, 0, 150 + t / 2, a - Math.PI / 2 - w, a - Math.PI / 2 + w);
      g.stroke();
      if (t < 5) {
        const [x, y] = on(163, a);
        g.fillStyle = col;
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.beginPath();
        g.moveTo(0, -7);
        g.lineTo(6, 2);
        g.lineTo(-6, 2);
        g.closePath();
        g.fill();
        g.restore();
      }
    }
    g.globalAlpha = 1;
  }
}
