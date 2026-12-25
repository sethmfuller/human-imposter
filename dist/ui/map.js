// The map: streets, parks and houses from above, and what moves on it.
import { lie } from '../world/lie.js';
import { BLOCK as EMBASSY } from '../buildings/embassy.js';
import { DRIVE, EDGE, heightAt } from '../world/estate.js';
import {
  LINE_COLOR,
  PORTAL,
  along,
  bridge,
  inTunnel,
  ringAt,
  riverV,
  roadV,
  stationBlock,
  subwayLine,
} from '../world/ground.js';
import { SIDES } from '../world/plan.js';
import { HALF as BROAD, MEDIAN } from '../world/avenue.js';
import { CORNER } from '../world/stadium.js';
import { PLACES } from '../invasion/leaders.js';
import { TEAMS } from '../invasion/teams.js';
import { $, CELL, E, HALF, LOT, chunkKey, chunks, coord, player, visited } from '../core/basics.js';
import { state } from '../core/state.js';
import { PATH as RAMP_PATH, freeLine, rampOf } from '../world/freeway.js';
import { layout } from '../world/layout.js';
import { clockText } from '../world/daytime.js';
import { aim } from './hints.js';

let mc = null;
let MS = 240;
let scale = 1;
let names = null; // names: collects letters instead of drawing them, for the radar, which turns
// The embassy's grounds on the map: land, the house, and then the driveway over both.
function drawGrounds(l, px, pz) {
  const x0 = Math.max(l.x - HALF, EMBASSY.ix * CELL - EDGE),
    x1 = Math.min(l.x + HALF, EMBASSY.ix * CELL + EDGE),
    z0 = Math.max(l.z - HALF, EMBASSY.iz * CELL - EDGE),
    z1 = Math.min(l.z + HALF, EMBASSY.iz * CELL + EDGE);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const a = x0 + ((x1 - x0) * i) / 4,
        b = z0 + ((z1 - z0) * j) / 4,
        h = heightAt(a + (x1 - x0) / 8, b + (z1 - z0) / 8);
      mc.fillStyle = h < -10 ? '#6fa3a8' : h < -1 ? '#5d7a52' : h < 13 ? '#6f9459' : h < 25 ? '#86a867' : '#8a7d70';
      mc.fillRect(px(a), pz(b), ((x1 - x0) * scale) / 4 + 0.6, ((z1 - z0) * scale) / 4 + 0.6);
    }
}
// What lies between two blocks without a street, and a park that is a hill: lighter towards the top.
const BETWEEN = {
  stadium: '#7fa955',
  green: '#7ca76e',
  fuel: '#5b6f6c',
  promenade: '#c9b894',
  market: '#d0a878',
  alley: '#8c9386',
  court: '#b98a68',
  parking: '#5b6f6c',
  basin: '#8fc0c8',
};
function drawBetween(l, px, pz) {
  const base = mc.fillStyle,
    D = HALF - LOT / 2 + 0.6;
  for (const s in l.sides) {
    const [a, b] = SIDES[s],
      x = l.x + a * (LOT / 2 + D / 2 - 0.3),
      z = l.z + b * (LOT / 2 + D / 2 - 0.3);
    mc.fillStyle = BETWEEN[l.sides[s].kind];
    const w = a ? D : LOT,
      d = a ? LOT : D;
    mc.fillRect(px(x - w / 2), pz(z - d / 2), w * scale, d * scale);
  }
  for (const i of [0, -1])
    for (const j of [0, -1])
      if (l.inner(i, j)) {
        mc.fillStyle = BETWEEN.promenade;
        mc.fillRect(px(l.x + (i ? -HALF : LOT / 2 - 0.3)), pz(l.z + (j ? -HALF : LOT / 2 - 0.3)), D * scale, D * scale);
      }
  mc.fillStyle = base;
}
function drawHill(l, px, pz) {
  for (const [k, c] of [
    [1, '#7ca76e'],
    [0.62, '#8db97c'],
    [0.34, '#a3c98e'],
    [0.14, '#bcd9a2'],
  ]) {
    mc.fillStyle = c;
    if (k === 1) mc.fillRect(px(l.x - LOT / 2), pz(l.z - LOT / 2), LOT * scale, LOT * scale);
    else {
      mc.beginPath();
      mc.arc(px(l.x + l.hill.x), pz(l.z + l.hill.z), k * 22 * scale, 0, 7);
      mc.fill();
    }
  }
}
function drawDrive(pt) {
  mc.strokeStyle = '#e8c78c';
  mc.lineWidth = 3;
  mc.lineJoin = 'round';
  mc.beginPath();
  for (const q of DRIVE) mc.lineTo(...pt(EMBASSY.ix * CELL + q.x, EMBASSY.iz * CELL + q.z));
  mc.stroke();
  const b = layout(EMBASSY.ix, EMBASSY.iz).bs[0];
  mc.fillStyle = '#f3e3c4';
  mc.beginPath();
  for (const [i, k] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    mc.lineTo(...pt(b.x + (i * b.w) / 2, b.z + (k * b.d) / 2));
  mc.fill();
  mc.fillStyle = '#5a8fc0';
  mc.beginPath();
  mc.arc(...pt(b.x + 2.3, b.z), 4, 0, 7);
  mc.fill();
}
// A river valley on the map: meadow, river, the winding road (dashed where it is in the tunnel) and the street bridges.
function drawValley(l, px, pz) {
  const V = l.valley,
    x0 = l.x - HALF,
    z0 = l.z - HALF,
    line = (f, w, c, dash) => {
      mc.strokeStyle = c;
      mc.lineWidth = w;
      mc.setLineDash(dash || []);
      mc.beginPath();
      for (let x = x0 - 1; x <= x0 + CELL + 1; x += 5) mc.lineTo(px(x), pz(V.z + f(along(V, x))));
      mc.stroke();
      mc.setLineDash([]);
    };
  mc.save();
  mc.beginPath();
  mc.rect(px(x0), pz(z0), CELL * scale + 0.6, CELL * scale + 0.6);
  mc.clip();
  mc.fillStyle = '#6f9459';
  mc.fillRect(px(x0), pz(V.z - 48), CELL * scale + 1, 96 * scale);
  line(riverV, 24 * scale, '#6fa9b8');
  const hill = Math.abs(along(V, l.x)) < PORTAL + 20;
  line(roadV, 10 * scale, '#33413f', hill ? [5, 4] : null);
  line(roadV, 7 * scale, '#c9c0a6', hill ? [5, 4] : null);
  mc.restore();
  for (const s of [-1, 1])
    if (bridge(V, s > 0 ? l.ix : l.ix - 1)) {
      mc.fillStyle = '#e8ddc2';
      mc.fillRect(px(l.x + s * HALF) - (s > 0 ? 8 * scale : 0), pz(z0), 8 * scale, CELL * scale);
    }
}
// Subway lines and their stations.
function drawLines(pt, cx, cz, R = 4) {
  for (let k = cz - R; k <= cz + R; k++) {
    if (!subwayLine(k)) continue;
    const c = '#' + LINE_COLOR(k).toString(16),
      z = (k + 0.5) * CELL;
    mc.strokeStyle = c;
    mc.lineWidth = 2.5;
    mc.setLineDash([6, 4]);
    mc.beginPath();
    for (let i = cx - R; i <= cx + R + 1; i++) mc.lineTo(...pt((i - 0.5) * CELL, z));
    mc.stroke();
    mc.setLineDash([]);
    for (let i = cx - R; i <= cx + R; i++)
      if (stationBlock(i, k)) {
        const [x, y] = pt(i * CELL, k * CELL);
        mc.fillStyle = c;
        mc.fillRect(x - 9, y - 9, 18, 18);
        mc.font = '900 14px sans-serif';
        mc.textAlign = 'center';
        mc.textBaseline = 'middle';
        mc.fillStyle = '#fff';
        mc.fillText('M', x, y + 1);
      }
  }
}
// The city round a place, as the canvas in `mc` shows it: r blocks each way.
function cityMap(ox, oz, r) {
  mc.fillStyle = '#405753';
  mc.fillRect(0, 0, MS, MS);
  const px = (x) => (x - ox) * scale + MS / 2,
    pz = (z) => (z - oz) * scale + MS / 2,
    cx = coord(ox),
    cz = coord(oz),
    here = lie.shift(ox, oz),
    pt = (x, z) => {
      const [a, b] = lie.shift(x, z);
      return [px(x + a - here[0]), pz(z + b - here[1])];
    };
  for (let a = cx - r; a <= cx + r; a++)
    for (let b = cz - r; b <= cz + r; b++) {
      let l = layout(a, b),
        k = chunkKey(a, b);
      // Every block leans as it does in the city.
      const X = px(a * CELL),
        Z = pz(b * CELL),
        h = CELL / 2 - 0.01,
        [A, B, C, D] = [
          [-h, -h],
          [h, -h],
          [-h, h],
          [h, h],
        ].map(([u, v]) => pt(a * CELL + u, b * CELL + v)),
        g = (n) => [
          (B[n] + D[n] - A[n] - C[n]) / 4 / h / scale,
          (C[n] + D[n] - A[n] - B[n]) / 4 / h / scale,
          (A[n] + B[n] + C[n] + D[n]) / 4,
        ],
        [ux, vx, tx] = g(0),
        [uz, vz, tz] = g(1);
      mc.setTransform(ux, uz, vx, vz, tx - ux * X - vx * Z, tz - uz * X - vz * Z);
      if (l.estate) {
        drawGrounds(l, px, pz);
        continue;
      }
      if (l.valley) {
        drawValley(l, px, pz);
        continue;
      }
      mc.fillStyle = visited.has(k) ? '#a5a994' : '#778b81';
      mc.fillRect(px(l.x - LOT / 2), pz(l.z - LOT / 2), LOT * scale, LOT * scale);
      if (l.sides) drawBetween(l, px, pz);
      if (l.hill) drawHill(l, px, pz);
      else if (l.cut) {
        const h = LOT / 2,
          k = l.cut,
          X = px(l.x),
          Z = pz(l.z),
          q = h * scale,
          line = (w, c) => {
            mc.strokeStyle = c;
            mc.lineWidth = w * scale;
            mc.beginPath();
            mc.moveTo(X - q * 1.03, Z - k * q * 1.03);
            mc.lineTo(X + q * 1.03, Z + k * q * 1.03);
            mc.stroke();
          };
        mc.save();
        mc.beginPath();
        mc.rect(X - q - 0.5, Z - q - 0.5, q * 2 + 1, q * 2 + 1);
        mc.clip();
        mc.fillStyle = '#7ca76e';
        mc.fillRect(X - q, Z - q, q * 2, q * 2);
        line(BROAD * 2, '#405753');
        line(MEDIAN * 2, '#7ca76e');
        mc.restore();
      } else if (l.park) {
        mc.fillStyle = '#7ca76e';
        mc.fillRect(px(l.x - LOT / 2), pz(l.z - LOT / 2), LOT * scale, LOT * scale);
        mc.fillStyle = '#a3cdd1';
        mc.beginPath();
        mc.arc(px(l.x), pz(l.z), 4, 0, Math.PI * 2);
        mc.fill();
      } else if (l.stadium) {
        const k = l.ix === CORNER.x ? -1 : 1,
          q = l.iz === CORNER.z ? -1 : 1,
          X = l.x - (k * CELL) / 2,
          Z = l.z - (q * CELL) / 2,
          R = (c, w, d) => {
            mc.fillStyle = c;
            mc.fillRect(px(Math.min(X, X + k * w)), pz(Math.min(Z, Z + q * d)), w * scale + 0.5, d * scale + 0.5);
          };
        R('#dcd6c6', 43, 36.6);
        R('#7f98a8', 39, 33);
        R('#6fa04a', 29, 21);
      } else
        for (const bb of l.bs) {
          mc.fillStyle = '#' + bb.color.toString(16).padStart(6, '0');
          mc.fillRect(px(bb.x - bb.w / 2), pz(bb.z - bb.d / 2), bb.w * scale, bb.d * scale);
          const mark = {
            bank: ['$', '#ffe27a', '#12261c'],
            weapons: ['W', '#ffa27a', '#33120c'],
            cityhall: ['★', '#ffe9b0', '#4a2f12'],
            prison: ['P', '#9fdcff', '#12283a'],
            camp: ['!', '#d3c6ff', '#2a1a4a'],
          }[bb.use];
          if (mark && names) names.push({ x: bb.x, z: bb.z, text: mark[0], c: mark[1], e: mark[2] });
          else if (mark) {
            mc.font = '900 19px sans-serif';
            mc.textAlign = 'center';
            mc.textBaseline = 'middle';
            mc.lineWidth = 4;
            mc.strokeStyle = mark[2];
            mc.strokeText(mark[0], px(bb.x), pz(bb.z));
            mc.fillStyle = mark[1];
            mc.fillText(mark[0], px(bb.x), pz(bb.z));
          }
        }
    }
  mc.setTransform(1, 0, 0, 1, 0, 0);
  for (let a = cx - r; a <= cx + r; a++)
    for (let b = cz - r; b <= cz + r; b++) {
      const l = layout(a, b);
      for (const s of ['e', 's'])
        if (l.sides?.[s]?.kind === 'fuel') {
          const X = l.x + (s === 'e' ? CELL / 2 : 0),
            Z = l.z + (s === 's' ? CELL / 2 : 0);
          if (names) {
            names.push({ x: X, z: Z, text: 'F', c: '#ffca5a', e: '#2a1d08', disc: true });
            continue;
          }
          const [x, y] = pt(X, Z),
            k = Math.max(6, 2.2 * scale);
          mc.fillStyle = '#ffca5a';
          mc.strokeStyle = '#2a1d08';
          mc.lineWidth = 2;
          mc.beginPath();
          mc.arc(x, y, k, 0, 7);
          mc.fill();
          mc.stroke();
          mc.fillStyle = '#2a1d08';
          mc.font = '900 ' + Math.round(k * 1.35) + 'px sans-serif';
          mc.textAlign = 'center';
          mc.textBaseline = 'middle';
          mc.fillText('F', x, y + 0.5);
        }
    }
  // The highway lies over everything.
  for (let b = cz - r; b <= cz + r; b++)
    if (freeLine(b)) {
      const z = (b + 0.5) * CELL,
        way = (w, c) => {
          mc.lineWidth = Math.max(w === 1 ? 3.4 : 2, (w === 1 ? 13 : 9.5) * scale);
          mc.strokeStyle = c;
          mc.beginPath();
          for (let a = (cx - r - 0.5) * CELL, i = 0; a <= (cx + r + 0.5) * CELL; a += 13.5, i++)
            mc[i ? 'lineTo' : 'moveTo'](...pt(a, z));
          mc.stroke();
          for (let a = cx - r; a <= cx + r; a++)
            for (const k of [b, b + 1]) {
              const R = rampOf(a, k);
              if (!R) continue;
              mc.lineWidth = Math.max(w === 1 ? 2.4 : 1.4, (w === 1 ? 5.4 : 3.6) * scale);
              mc.beginPath();
              RAMP_PATH.forEach((q, i) => {
                if (i % 6 === 0 || i === RAMP_PATH.length - 1)
                  mc[i ? 'lineTo' : 'moveTo'](...pt(R.x + R.sx * q[0], R.z + R.sz * q[1]));
              });
              mc.stroke();
            }
        };
      way(1, '#3d2f1e');
      way(0, '#f0b45a');
    }
  for (let a = cx - r; a <= cx + r; a++)
    for (let b = cz - r; b <= cz + r; b++)
      if (ringAt(a + 1, b + 1)) {
        mc.fillStyle = '#7ca76e';
        mc.beginPath();
        mc.arc(...pt(a * CELL + HALF, b * CELL + HALF), 2.9 * scale, 0, 7);
        mc.fill();
      }
  if (Math.abs(oz - EMBASSY.iz * CELL) < EDGE + CELL * r) drawDrive(pt);
  drawLines(pt, cx, cz, r + 1);
  const way = E.sports?.route() || E.phone?.path,
    m = E.phone?.mark;
  if (way?.length > 1) {
    mc.lineJoin = mc.lineCap = 'round';
    for (const [w, c] of [
      [7, '#10202a'],
      [4, '#ffcf5a'],
    ]) {
      mc.strokeStyle = c;
      mc.lineWidth = (names ? w * 1.5 : (w * MS) / 480) + 1.2;
      mc.beginPath();
      way.forEach(([x, z], i) => {
        const [a, b] = way[i - 1] || [x, z],
          n = Math.ceil(Math.hypot(x - a, z - b) / CELL) || 1;
        for (let k = 1; k <= n; k++) mc.lineTo(...pt(a + ((x - a) * k) / n, b + ((z - b) * k) / n));
      });
      mc.stroke();
    }
  }
  if (m && !names) {
    mc.fillStyle = '#ff6a4a';
    mc.strokeStyle = '#10202a';
    mc.lineWidth = 2;
    mc.beginPath();
    mc.arc(...pt(m.x, m.z), MS / 42, 0, 7);
    mc.fill();
    mc.stroke();
  }
  return [pt, cx, cz];
}
// The same, for the radar: letters are returned, not drawn, because it turns.
export function paintMap(canvas, s) {
  const was = [mc, MS, scale];
  mc = canvas.getContext('2d');
  MS = canvas.width;
  scale = s;
  names = [];
  cityMap(player.x, player.z, Math.ceil(MS / s / CELL / 2));
  const out = names;
  names = null;
  [mc, MS, scale] = was;
  return out;
}
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// What moves or matters on the radar. rim: it waits on the edge when it is farther away.
export function blips() {
  const L = [];
  for (const c of state.life.cars)
    L.push({
      x: c.x,
      z: c.z,
      r: c.unit ? (c.siren ? 4 : 2.4) : c.works ? 3.4 : 1.8,
      c: c.enemy
        ? '#ff4a38'
        : c.wagon || c.carrier
          ? '#9fdcff'
          : c.works
            ? '#ff9a2a'
            : !c.unit
              ? '#f4f1e4'
              : c.siren && Math.floor(state.life.t * 2) % 2
                ? '#ff4a38'
                : '#5a8cff',
    });
  for (const p of state.life.people)
    if (p.state === 'down') continue;
    else if (p.soldier)
      L.push({ x: p.x, z: p.z, r: p.leader ? 4.5 : 3.4, c: hex(TEAMS[p.team || 0].color), e: '#0d2430' });
    else if (p.y < 1) {
      const hunts = p.warden && !p.leaving && !p.guard;
      L.push({
        x: p.x,
        z: p.z,
        r: hunts ? 3.6 : 1.1,
        c: hunts ? '#ff4a38' : '#a8f07a',
        e: hunts ? '#2a0b08' : undefined,
      });
    }
  {
    const q = state.happen.mark;
    if (q) L.push({ x: q.x, z: q.z, rim: true, text: '!', c: '#c78bff' });
  }
  {
    const q = E.fest?.mark();
    if (q) L.push({ x: q.x, z: q.z, rim: true, text: q.icon, c: '#ff9ac2' });
  }
  for (const t of state.leaders.signals()) {
    const [a, b] = PLACES[t.id].mark;
    L.push({
      x: a * CELL,
      z: b * CELL,
      rim: true,
      pulse: 5 + 3 * Math.abs(Math.sin(state.life.t * 2)),
      c: hex(t.color),
    });
  }
  {
    const m = state.pocket.mark;
    if (m) L.push({ x: m.x, z: m.z, rim: true, text: '●', c: '#ff6a4a' });
  }
  {
    const t = (state.cover.story || state.battle.on || state.sports.race.on) && aim();
    if (t) L.push({ x: t.x, z: t.z, rim: true, c: '#ffd38c' });
  }
  return L;
}
export function mapUpdate() {
  const ox = player.x,
    oz = player.z,
    cx = coord(ox),
    cz = coord(oz);
  let l = state.currentChunk || layout(cx, cz),
    b = chunks
      .get(chunkKey(cx, cz))
      ?.buildings.find((b) => Math.abs(b.x - ox) < b.w / 2 && Math.abs(b.z - oz) < b.d / 2);
  const under = state.subway.place() || state.basement.place3() || state.freeway.place(),
    dug = l.valley && player.y < -3;
  $('district').textContent = (
    under ? under.name : b ? b.name : l.park || l.station || l.valley ? l.landmark : l.theme.name
  ).toUpperCase();
  $('place').textContent = under
    ? under.line
    : dug
      ? inTunnel(player.x, player.y, player.z)
        ? 'River Road Tunnel'
        : 'Riverside'
      : b
        ? b.purpose
        : l.theme.name;
  $('timeBtn').textContent = clockText();
  $('folk').textContent = state.life.people.length;
}
// The same map, larger, on the phone.
export function bigMap(canvas, x, z, s) {
  const was = [mc, MS, scale];
  mc = canvas.getContext('2d');
  MS = canvas.width;
  scale = s;
  const [pt] = cityMap(x, z, Math.min(14, Math.ceil(MS / s / CELL / 2) + 1)),
    t = aim();
  if (t && t.name !== E.phone.mark?.name) {
    mc.save();
    mc.translate(...pt(t.x, t.z));
    mc.rotate(Math.PI / 4);
    mc.fillStyle = '#ffd38c';
    mc.strokeStyle = '#192b30';
    mc.lineWidth = 3;
    mc.fillRect(-9, -9, 18, 18);
    mc.strokeRect(-9, -9, 18, 18);
    mc.restore();
  }
  mc.save();
  mc.translate(...pt(player.x, player.z));
  mc.rotate(-player.yaw - lie.turn(player.x, player.z, -Math.sin(player.yaw), -Math.cos(player.yaw)));
  mc.fillStyle = '#fff';
  mc.strokeStyle = '#192b30';
  mc.lineWidth = 3;
  mc.beginPath();
  mc.moveTo(0, -15);
  mc.lineTo(11, 12);
  mc.lineTo(0, 6);
  mc.lineTo(-11, 12);
  mc.closePath();
  mc.fill();
  mc.stroke();
  mc.restore();
  [mc, MS, scale] = was;
}
