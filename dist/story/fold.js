// The city is put away for the night: twelve rows of blocks curl up along their streets until they close into a tube, with the player inside.
// Pure: bent(), refold(), polar(), place(), nightly(), record(). bendShaders() teaches every material to follow; Fold runs the evening.
// Nothing moves in the world itself: collision, people and streaming stay flat. Only the drawing is bent, seen from the block the player is on.
import * as THREE from '../vendor/three/three.module.min.js';
import { lieShaders, lieOwn } from '../world/lie.js';
export const CELL = 54,
  SIDES = 12,
  TURN = (Math.PI * 2) / SIDES,
  AXIS = CELL / 2 / Math.tan(TURN / 2),
  REACH = 11,
  CRANES = 7,
  LIGHT = 6.5,
  LIFT = 24; // AXIS: metres from the street to the middle of the tube
const H = CELL / 2,
  KEY = 'human-imposter-fold-v1',
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Where the row of blocks d rows to the east of the player's stands, if every street is folded by a: how far it is turned, and where its middle is.
export function bent(d, a) {
  const s = Math.sign(d);
  let x = 0,
    y = 0;
  for (let i = 0; i < Math.abs(d); i++) {
    x += s * H * (Math.cos(i * a) + Math.cos((i + 1) * a));
    y += H * (Math.sin(i * a) + Math.sin((i + 1) * a));
  }
  return { turn: d * a, x, y };
}
// In the closed tube: from u metres east of the middle of a row and y above it, to the row that is d rows further.
export function across(u, y, d) {
  const c = Math.cos(d * TURN),
    s = Math.sin(d * TURN),
    v = y - AXIS;
  return [c * u + s * v, AXIS - s * u + c * v];
}
// The row whose street is right below somebody in the air: [rows to the east, u, y]. slack keeps it from changing back and forth.
export function refold(u, y, slack = 0) {
  let best = [0, u, y];
  for (let d = -SIDES / 2 + 1; d <= SIDES / 2; d++) {
    if (!d) continue;
    const [a, b] = across(u, y, d);
    if (b < best[2] - (best[0] ? 0 : slack)) best = [d, a, b];
  }
  return best;
}
// Angle round the tube and distance from its middle, and back. Row 0 is straight down.
export const polar = (row, u, y) => ({ a: wrap(row * TURN + Math.atan2(u, AXIS - y)), r: Math.hypot(u, AXIS - y) });
export function place(a, r) {
  a = wrap(a);
  let row = Math.round(a / TURN);
  const b = a - row * TURN;
  if (row >= SIDES / 2) row -= SIDES;
  return { row, u: r * Math.sin(b), y: AXIS - r * Math.cos(b) };
}
export const nightly = (h) => h >= 22 || h < 3;
export const record = (o) => ({ own: !!o?.own, seen: !!o?.seen });

// Shared by all materials. For every row from -REACH to REACH: cosine, sine, x, y. Last: whether it is on, and the player's row.
const ROWS = new Float32Array((REACH * 2 + 2) * 4),
  LAST = (REACH * 2 + 1) * 4;
const PARS = `
#ifndef FOLD_PARS
#define FOLD_PARS
uniform vec4 foldRows[${REACH * 2 + 2}];
vec4 folded(vec4 w,float x){vec4 f=foldRows[int(clamp(floor((x+${H}.)/${CELL}.)-foldRows[${REACH * 2 + 1}].y,-${REACH}.,${REACH}.))+${REACH}];return vec4(f.x*w.x-f.y*w.y+f.z,f.y*w.x+f.x*w.y+f.w,w.z,w.w);}
#endif
`;
// Pieces turn as a whole, by where they stand. What is one big mesh turns point by point. Whatever the player holds stays in their hands, and shadows are still thrown on the flat city.
const bend = (p, out) => `if(foldRows[${REACH * 2 + 1}].x>.5&&projectionMatrix[2][3]<-.5){
 vec4 fw=modelMatrix*${p},fo=modelMatrix*vec4(0.,0.,0.,1.);bool own=abs(fo.x)+abs(fo.z)<.01;
#ifdef USE_INSTANCING
 fo=modelMatrix*vec4(instanceMatrix[3].xyz,1.);own=false;
#endif
 if(distance(fo.xyz,cameraPosition)>1.7)fw=folded(fw,own?fw.x:fo.x);${out}=viewMatrix*fw;
}else ${out}=viewMatrix*lay(modelMatrix*${p});`;
export function bendShaders() {
  lieShaders();
  const C = THREE.ShaderChunk;
  C.logdepthbuf_pars_vertex += PARS;
  C.project_vertex = C.project_vertex.replace(
    'mvPosition = modelViewMatrix * mvPosition;',
    bend('mvPosition', 'mvPosition'),
  );
  for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms) s.uniforms.foldRows = { value: ROWS };
}
// For materials with a shader of their own that is written for flat ground.
export const bendOwn = (m) => {
  lieOwn(m);
  m.uniforms.foldRows = { value: ROWS };
  m.vertexShader = m.vertexShader
    .replace('#endif\n', '#endif\n' + PARS)
    .replace(
      'gl_Position=projectionMatrix*viewMatrix*lay(modelMatrix*p);',
      'vec4 e;' + bend('p', 'e') + 'gl_Position=projectionMatrix*e;',
    );
};

const SAID = [
  'A reminder: if you can see your own house above you, wave. It is polite.',
  'Lost hats are collected at the middle of the city.',
  'Folding saves space, keeps the streets fresh, and prevents creases in the residents.',
  'Please do not feed the paper birds. They are paper.',
  'Humans, if there were any, would find this alarming. We find it tidy.',
];
const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  Z = new THREE.Vector3(0, 0, 1),
  BALL = new THREE.Sphere(),
  SEEN = new THREE.Frustum(),
  M = new THREE.Matrix4();
export class Fold {
  constructor(E) {
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.log = record(o);
    this.E = E;
    this.state = 'off';
    this.k = 0;
    this.t = 0;
    this.home = 0;
    this.row = 0;
    this.tilt = 0;
    this.spin = 0;
    this.soft = 0;
    this.rest = 20;
    this.birds = null;
    this.loose = [];
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.log));
    } catch {}
  }
  get on() {
    return this.state !== 'off';
  }
  get closed() {
    return this.state === 'on';
  }
  get angle() {
    return this.k * this.k * (3 - 2 * this.k) * TURN;
  }
  // Light as paper, and still so until the feet touch the ground again.
  get light() {
    return this.k > 0.3 || this.soft > 0;
  }
  get aloft() {
    return this.closed && this.E.player.y > 45;
  }
  at(x) {
    return Math.round(x / CELL);
  }
  // Which rows of blocks belong to the tube.
  rows(cx, cz) {
    const L = [];
    for (let i = 0; i < SIDES; i++)
      for (let j = -3; j <= 3; j++) {
        const ix = this.home - SIDES / 2 + i,
          d = Math.abs(ix - cx),
          n = Math.min(d, SIDES - d);
        L.push({ ix, iz: cz + j, detail: n <= 1 && Math.abs(j) <= 1, d: Math.hypot(n, j) });
      }
    return L;
  }
  say(line, s = 7) {
    this.E.caption({ name: 'City Services', what: 'Loudspeaker', line }, s);
  }
  refuse() {
    const E = this.E,
      p = E.player,
      z = this.at(p.z);
    if (z > 1 && z < 14) return 'The city cannot be folded this close to the embassy';
    if (
      E.giant.on ||
      E.titan.on ||
      E.flight.on ||
      E.flight.calling ||
      E.rides.on ||
      E.hide.on ||
      E.climb.on ||
      E.jobs.on ||
      E.command.on ||
      E.photos.on ||
      p.y < -0.6 ||
      p.y > AXIS * 0.6 ||
      E.basement.inside() ||
      E.insideBuilding()
    )
      return 'Only outdoors, with both feet on the street';
    if ((E.cover.story && E.cover.cover.exposed) || E.atWar || E.war.phase === 'war')
      return 'Not now. The city needs its streets';
    return null;
  }
  start() {
    const E = this.E;
    this.state = 'load';
    this.t = 0;
    this.k = 0;
    this.home = this.row = this.at(E.player.x);
    this.caught = 0;
    this.line = 0;
    this.mist = E.scene.fog.density;
    E.restream();
    this.say(
      'Good evening. The city will now be folded for the night. Please stay on your street and hold on to your hat.',
      9,
    );
    E.sound('good');
  }
  toggle() {
    if (!this.log.own) return;
    if (this.on) {
      if (this.state !== 'open') this.finish();
      return;
    }
    const no = this.refuse();
    if (no) this.E.notify(no);
    else this.start();
  }
  finish(line = 'The city will now be unfolded. Mind your heads. All of them.') {
    if (!this.on || this.state === 'open') return;
    this.state = 'open';
    this.say(line);
  }
  // At once: the player is taken elsewhere.
  drop() {
    if (!this.on) return;
    const E = this.E;
    this.state = 'off';
    this.k = 0;
    this.tilt = this.spin = 0;
    this.soft = 0;
    this.rest = 60;
    ROWS[LAST] = 0;
    E.scene.fog.density = this.mist;
    for (const m of this.loose) m.frustumCulled = true;
    this.loose = [];
    if (this.birds) for (const b of this.birds) b.g.visible = false;
    E.sky(0);
    E.restream();
  }
  // The player's weight. Returns the new vertical speed.
  // Past the middle, up is where they came from: floating works again once the key has been let go.
  fall(v, dt, up) {
    if (!up) this.over = false;
    if (up && !this.over && this.k > 0.3) v += (LIFT + LIGHT) * dt;
    return clamp(v - LIGHT * dt, -11, 13);
  }
  update(dt) {
    const E = this.E,
      p = E.player;
    if (this.state === 'off') {
      if (this.soft > 0) {
        this.soft -= dt;
        if (p.grounded) this.soft = 0;
      }
      this.rest -= dt;
      if (!this.log.own && this.rest <= 0) {
        this.rest = 1;
        if (nightly(E.hour()) && !E.cover.question && !E.getVehicle() && !E.bikes.on && !this.refuse()) this.start();
      }
      return;
    }
    this.t += dt;
    const gone = E.rides.on || E.hide.on || E.flight.on || p.y < -2.5 || (this.at(p.z) > 2 && this.at(p.z) < 13);
    if (gone && this.state === 'load') {
      this.drop();
      return;
    }
    if (gone && this.state !== 'open') this.finish();
    if (this.state === 'load' && ((this.t > 4 && E.pending() < 2) || this.t > 40)) {
      this.state = 'close';
      this.t = 0;
      this.wake();
    } else if (this.state === 'close') {
      this.k = Math.min(1, this.k + dt / 20);
      this.rumble(dt);
      if (this.k === 1) {
        this.state = 'on';
        this.t = 0;
        E.sound('load');
        E.jolt(0.5);
        E.notify('You weigh next to nothing · Hold ' + (E.thumbs() ? 'Jump' : 'Space') + ' to float');
        this.say(
          this.log.own
            ? 'The city is folded. Good night.'
            : 'The city is folded. Good night. Seven golden birds have escaped. Whoever brings them back may keep the crease.',
          9,
        );
      }
    } else if (this.state === 'on') {
      if (this.t > 38 * (this.line + 1) && this.line < SAID.length) this.say(SAID[this.line++]);
      if (!this.log.own && this.t > 300) {
        this.rest = 1200;
        this.finish('It is morning somewhere. The city will now be unfolded. The birds will be back tomorrow night.');
      }
    } else if (this.state === 'open') {
      this.k = Math.max(0, this.k - dt / (gone ? 4 : 14));
      this.rumble(dt);
      if (this.k === 0) {
        const soft = !p.grounded && !E.getVehicle() ? 30 : 0,
          r = this.log.own ? 60 : this.rest;
        this.drop();
        this.soft = soft;
        this.rest = Math.max(r, 600);
        this.log.seen = true;
        this.save();
        return;
      }
    }
    this.step();
    const f = E.weapons.calm ? 0 : Math.exp(-3.2 * dt);
    this.tilt *= f;
    this.spin *= f;
    this.fly(dt);
  }
  rumble(dt) {
    this.shake = (this.shake || 0) - dt;
    if (this.shake <= 0) {
      this.shake = 0.5;
      this.E.jolt(0.1);
      this.E.flight.zap(46 + 30 * this.k, 34, 0.7, 0.05, 'sawtooth');
    }
  }
  // Follows the player from one row to the next, on foot, in the air, and round the whole tube.
  step() {
    const E = this.E,
      p = E.player,
      v = E.getVehicle(),
      row = this.at(p.x),
      shift = (dx) => {
        p.x += dx;
        if (v) v.x += dx;
        E.camera.position.x += dx;
      };
    if (row !== this.row) {
      this.tilt -= (row - this.row) * this.angle;
      this.row = row;
    }
    if (this.closed && !v && !p.grounded && p.y > 3) {
      const eye = E.EYE,
        [d, u, y] = refold(p.x - row * CELL, p.y + eye, Math.min(3, p.y * 0.1));
      if (d) {
        // The view stays as it is, and comes upright by itself.
        const a = -d * TURN,
          c = Math.cos(a),
          s = Math.sin(a),
          turn = (q) => q.set(c * q.x - s * q.y, s * q.x + c * q.y, q.z),
          e = new THREE.Euler(p.pitch, p.yaw, this.spin, 'YXZ');
        Q.setFromEuler(e);
        const look = turn(V.set(0, 0, -1).applyQuaternion(Q)),
          up = turn(W.set(0, 1, 0).applyQuaternion(Q));
        p.pitch = clamp(Math.asin(clamp(look.y, -1, 1)), -1.35, 1.35);
        p.yaw = Math.atan2(-look.x, -look.z);
        Q.setFromEuler(e.set(p.pitch, p.yaw, 0, 'YXZ')).invert();
        up.applyQuaternion(Q);
        this.spin = Math.atan2(-up.x, up.y);
        const mx = p.mx || 0,
          vy = p.vy || 0;
        p.mx = c * mx - s * vy;
        p.vy = s * mx + c * vy;
        p.y = y - eye;
        const x = (row + d) * CELL + u;
        shift(x - p.x);
        if (Math.abs(d) > 2) this.over = true;
        this.row = this.at(p.x);
      }
    }
    if (this.k === 1) {
      const lo = this.home - SIDES / 2;
      if (this.row < lo || this.row >= lo + SIDES) {
        const n = this.row < lo ? SIDES : -SIDES;
        shift(n * CELL);
        this.row += n;
      }
    }
  }
  // ---------- The birds ----------
  wake() {
    if (this.log.own) return;
    const E = this.E;
    if (!this.birds) {
      const tri = (...v) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
          g.computeVertexNormals();
          return g;
        },
        mat = new THREE.MeshStandardMaterial({
          color: 0xffc65a,
          emissive: 0xff9a1e,
          emissiveIntensity: 1.5,
          roughness: 0.6,
          side: THREE.DoubleSide,
          flatShading: true,
        });
      const body = tri(
          0,
          -0.35,
          0,
          -0.22,
          0.1,
          -0.5,
          0,
          0.18,
          0.5,
          0,
          -0.35,
          0,
          0,
          0.18,
          0.5,
          0.22,
          0.1,
          -0.5,
          -0.22,
          0.1,
          -0.5,
          0.22,
          0.1,
          -0.5,
          0,
          0.18,
          0.5,
          0,
          -0.1,
          -0.4,
          -0.07,
          0.1,
          -0.5,
          0,
          1,
          -1.05,
          0,
          -0.1,
          -0.4,
          0.07,
          0.1,
          -0.5,
          0,
          1,
          -1.05,
          0,
          1,
          -1.05,
          -0.05,
          0.92,
          -1,
          0,
          0.72,
          -1.45,
          0,
          0.0,
          0.35,
          -0.08,
          0.15,
          0.4,
          0,
          0.95,
          1.35,
          0,
          0.0,
          0.35,
          0.08,
          0.15,
          0.4,
          0,
          0.95,
          1.35,
        ),
        wing = (k) =>
          tri(0, 0.1, -0.45, k * 1.9, 0.25, 0.2, 0, 0.1, 0.5, 0, 0.1, -0.45, k * 1.2, 0.32, -0.42, k * 1.9, 0.25, 0.2);
      this.birds = Array.from({ length: CRANES }, () => {
        const g = new THREE.Group(),
          L = [body, wing(1), wing(-1)].map((q) => {
            const m = new THREE.Mesh(q, mat);
            m.frustumCulled = false;
            g.add(m);
            return m;
          });
        g.scale.setScalar(1.9);
        g.visible = false;
        E.scene.add(g);
        return { g, L };
      });
      E.prepare(this.birds[0].g);
    }
    const z = E.player.z;
    this.birds.forEach((b, i) =>
      Object.assign(b, {
        a: (i * Math.PI * 2) / CRANES + 0.5,
        h: [20, 32, 46, 60, 38, 26, 74][i],
        v: (i % 2 ? -1 : 1) * (0.02 + 0.006 * i),
        z: z + [-22, 30, -8, 16, -34, 8, 24][i],
        z0: z,
        gone: false,
      }),
    );
  }
  fly(dt) {
    if (!this.birds || this.log.own) return;
    const E = this.E,
      p = E.player,
      me = polar(this.row - this.home, p.x - this.row * CELL, p.y + 1),
      t = this.t;
    this.birds.forEach((b, i) => {
      b.g.visible = !b.gone && this.closed;
      if (!b.g.visible) return;
      b.a = wrap(b.a + b.v * dt);
      const r = AXIS - b.h + Math.sin(t * 0.5 + i) * 3,
        z = b.z + Math.sin(t * 0.16 + i * 2) * 9,
        q = place(b.a, r),
        flap = Math.sin(t * 5 + i) * 0.55;
      b.g.position.set((this.home + q.row) * CELL + q.u, q.y, z);
      b.g.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2;
      b.L[1].rotation.z = flap;
      b.L[2].rotation.z = -flap;
      const d = Math.hypot(
        r * Math.sin(b.a) - me.r * Math.sin(me.a),
        r * Math.cos(b.a) - me.r * Math.cos(me.a),
        z - p.z,
      );
      if (d < 5) {
        b.gone = true;
        b.g.visible = false;
        this.caught++;
        E.sound('good');
        E.flight.zap(500 + this.caught * 90, 900 + this.caught * 160, 0.5, 0.06, 'sine');
        if (this.caught === CRANES) {
          this.log.own = true;
          this.save();
          E.notify(
            'The crease is yours · ' + (E.thumbs() ? 'The pause menu' : 'O') + ' folds the city whenever you like',
          );
          this.say('All seven are back. Keep the crease. Fold responsibly.', 9);
        } else E.notify('Golden bird ' + this.caught + ' of ' + CRANES);
      }
    });
  }
  // ---------- Drawing ----------
  // Right before the picture is made, and undone right after it.
  apply() {
    if (!this.on) return;
    const E = this.E,
      p = E.player,
      C = E.camera,
      a = this.angle,
      X = this.row * CELL,
      f = (this.f ||= []);
    for (let d = -REACH; d <= REACH; d++) {
      const q = bent(d, a),
        c = Math.cos(q.turn),
        s = Math.sin(q.turn),
        x = X + d * CELL;
      ROWS.set([c, s, X + q.x - c * x, q.y - s * x], (d + REACH) * 4);
    }
    ROWS[LAST] = 1;
    ROWS[LAST + 1] = this.row;
    this.raw = [C.position.clone(), C.quaternion.clone()];
    if (Math.abs(this.tilt) > 0.0005) {
      Q.setFromAxisAngle(Z, this.tilt);
      V.set(p.x, p.y, p.z);
      C.position.sub(V).applyQuaternion(Q).add(V);
      C.quaternion.premultiply(Q);
    }
    if (Math.abs(this.spin) > 0.0005) C.quaternion.multiply(Q.setFromAxisAngle(Z, this.spin));
    C.updateMatrixWorld();
    E.scene.fog.density = this.mist * (1 - 0.45 * this.k);
    E.sky((this.home - this.row) * a);
    // The engine would leave out blocks by where they stand in the flat city.
    const look = (this.n = (this.n || 0) + 1) % 20 === 1;
    SEEN.setFromProjectionMatrix(M.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
    for (const ch of E.chunks.values()) {
      if (look || !ch.folded) {
        ch.folded = true;
        ch.group.traverse((m) => {
          if (m.isMesh && m.frustumCulled) {
            m.frustumCulled = false;
            this.loose.push(m);
          }
        });
      }
      const d = clamp(ch.ix - this.row, -REACH, REACH),
        i = (d + REACH) * 4,
        x = ch.ix * CELL,
        y = 22;
      BALL.center.set(
        ROWS[i] * x - ROWS[i + 1] * y + ROWS[i + 2],
        ROWS[i + 1] * x + ROWS[i] * y + ROWS[i + 3],
        ch.iz * CELL,
      );
      BALL.radius = 60;
      if (!SEEN.intersectsSphere(BALL)) ch.group.visible = false;
    }
  }
  undo() {
    if (!this.raw) return;
    const C = this.E.camera;
    C.position.copy(this.raw[0]);
    C.quaternion.copy(this.raw[1]);
    C.updateMatrixWorld();
    this.raw = null;
  }
}
