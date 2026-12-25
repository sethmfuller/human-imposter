// The player's cars: what a workshop can do to one, and the cars it keeps for them.
// PAINT, FINISH, RIMS, STRIPES, GLOW, STAGES, able(), bill(), tuned(), worth() and packCar() are pure and tested in tests/. finery() draws paint work and wheels in the shader; Garage is the workshop, its panel, and the page on the phone.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from './models.js';
import { dollars } from '../player/heist.js';
import { fresh } from './dents.js';

export const PAINT = [
  ['Mostly red', 0xb0302a],
  ['Sunrise', 0xe07a2c],
  ['Taxi, but private', 0xe4b52e],
  ['Garden', 0x3f7a3c],
  ['Shallow water', 0x2f9a94],
  ['Sky at noon', 0x3f7fc4],
  ['Sky at ten', 0x1d2f55],
  ['Aubergine', 0x5a2f6a],
  ['Rose', 0xd4798f],
  ['Sand', 0xcbb48a],
  ['Milk', 0xe9e7df],
  ['Rain cloud', 0x7d868b],
  ['Night', 0x15181b],
];
export const FINISH = [
  ['Glossy', 0],
  ['Matte', 250],
  ['Like a mirror', 900],
];
export const RIMS = [
  ['As it came', 0],
  ['Five spokes', 350],
  ['Fine mesh', 500],
  ['Flat discs', 300],
  ['Ten thin spokes', 600],
  ['Three wide arms', 450],
];
export const METALS = [
  ['Silver', 0xc4c9cc],
  ['Black', 0x1b1d1f],
  ['Gold', 0xd0a040],
  ['White', 0xeceae2],
  ['Copper', 0xb0683a],
];
export const STRIPES = [
  ['None', 0],
  ['Two over the top', 300],
  ['One, off the middle', 300],
  ['Along the sides', 300],
];
export const GLOW = [
  ['None', 0],
  ['Turquoise', 0x20e0d0],
  ['Violet', 0x9040ff],
  ['Amber', 0xffa020],
  ['Pink', 0xff4fa0],
];
// Each stage is bought after the one before it. text: what it does, in the words of the mechanic.
export const STAGES = {
  engine: {
    name: 'Engine',
    price: [1500, 4000, 9000],
    top: 0.07,
    pull: 0.13,
    text: 'More speed. We took out the part that says no.',
  },
  tires: { name: 'Tires', price: [800, 2200], grip: 0.09, text: 'They hold on in curves. Black, as is the custom.' },
  brakes: { name: 'Brakes', price: [700, 1800], brake: 0.16, text: 'For people who change their mind.' },
  frame: { name: 'Frame', price: [1600, 3800], tough: 0.28, text: 'Bends less when it meets something.' },
};
export const PRICE = { paint: 400, rims: 0, glow: 700, tint: 250, stripes: 0, call: 120 },
  SPACES = 4;
const FAULT = { flat: 60, window: 80, dent: 420, part: 130, hole: 15 },
  VALUE = { sedan: 900, hatch: 750, suv: 1300, pickup: 1100, van: 850, taxi: 600, police: 1500 };
export const COMFORT = 6;
const NEAR = 8.5,
  bits = (v) => {
    let n = 0;
    for (; v; v &= v - 1) n++;
    return n;
  },
  $ = (id) => document.getElementById(id);

// Which cars they work on: not trucks, buses, or anything with a cannon.
export const able = (type) => type in VALUE;
export const plain = () => ({
  finish: 0,
  rims: 0,
  metal: 0,
  stripes: 0,
  tone: 10,
  glow: 0,
  tint: 0,
  engine: 0,
  tires: 0,
  brakes: 0,
  frame: 0,
});
// What it costs to make a car whole again.
export const bill = (H) =>
  H
    ? Math.round(
        bits(H.flat || 0) * FAULT.flat +
          bits(H.gone || 0) * FAULT.window +
          (H.dent || []).reduce((a, b) => a + b, 0) * FAULT.dent +
          bits(H.off || 0) * FAULT.part +
          (H.holes?.length || 0) * FAULT.hole,
      )
    : 0;
// How a car drives with everything that was done to it. h: an entry of HANDLING.
export function tuned(h, t) {
  if (!t) return h;
  const S = STAGES;
  return {
    ...h,
    top: h.top * (1 + S.engine.top * t.engine),
    pull: h.pull * (1 + S.engine.pull * t.engine),
    grip: h.grip * (1 + S.tires.grip * t.tires),
    brake: 1 + S.brakes.brake * t.brakes,
  };
}
// How hard a blow of n metres a second still feels.
export const tough = (n, t) => (t ? n * (1 - (STAGES.frame.tough * t.frame) / 2) : n);
// What they pay for a car: less for damage, and only a part of what was put into it.
export function worth(type, H, t) {
  if (!able(type)) return 0;
  let v = VALUE[type];
  if (t) for (const k in STAGES) for (let i = 0; i < t[k]; i++) v += STAGES[k].price[i] * 0.35;
  return Math.max(80, Math.round((v - bill(H) * 0.8) / 10) * 10);
}
// A car as it is kept: only plain numbers, and nothing that was not there.
export function packCar(o) {
  const int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : 0),
    t = o?.tune || {},
    P = plain();
  if (!o || !able(o.type)) return null;
  const top = {
    finish: FINISH.length - 1,
    rims: RIMS.length - 1,
    metal: METALS.length - 1,
    stripes: STRIPES.length - 1,
    tone: PAINT.length - 1,
    glow: GLOW.length - 1,
    tint: 1,
  };
  for (const k in P) {
    const m = top[k] ?? STAGES[k].price.length;
    if (Number.isInteger(t[k]) && t[k] >= 0 && t[k] <= m) P[k] = t[k];
  }
  const H = o.harm,
    D =
      Array.isArray(H?.dent) && H.dent.length === 6 && H.dent.every((v) => v >= 0 && v <= 1)
        ? H.dent.map((v) => +v.toFixed(3))
        : [0, 0, 0, 0, 0, 0];
  return {
    id: int(o.id, 1, 1e9) || 1,
    type: o.type,
    color: int(o.color, 0, 0xffffff),
    tune: P,
    harm: H ? { gone: int(H.gone, 0, 65535), flat: int(H.flat, 0, 15), off: int(H.off, 0, 63), dent: D } : null,
  };
}

// ---------- Looks ----------
// The uniforms of one car, and what a set of choices puts into them.
export const looks = () => ({
  uStripe: { value: new THREE.Vector4(0, 0, 0, 0) },
  uFinish: { value: 0 },
  uRim: { value: new THREE.Vector4(0, 0, 0, 0) },
  uTint: { value: 0 },
});
const C = new THREE.Color();
export function wear(u, t) {
  const T = t || plain();
  C.set(PAINT[T.tone][1]);
  u.uStripe.value.set(C.r, C.g, C.b, T.stripes);
  u.uFinish.value = T.finish;
  C.set(METALS[T.metal][1]);
  u.uRim.value.set(C.r, C.g, C.b, T.rims);
  u.uTint.value = T.tint ? 0.82 : 0;
}
// Goes on after dented(), whose place on the car (vCar) it uses.
export function finery(m, kind, u) {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    Object.assign(s.uniforms, u);
    if (kind === 'paint')
      s.fragmentShader =
        'uniform vec4 uStripe;uniform float uFinish;\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
if(uStripe.w>.5){vec3 q=vCar;float ax=abs(q.x),w=fwidth(q.x)+.002,h=fwidth(q.y)+.002,on=0.;
 if(uStripe.w<1.5)on=smoothstep(.10-w,.10,ax)*(1.-smoothstep(.30,.30+w,ax));else if(uStripe.w<2.5)on=max(smoothstep(.22-w,.22,q.x)*(1.-smoothstep(.50,.50+w,q.x)),smoothstep(.55-w,.55,q.x)*(1.-smoothstep(.585,.585+w,q.x)));
 else on=step(.5,abs(vPaintN.x))*max(smoothstep(.60-h,.60,q.y)*(1.-smoothstep(.70,.70+h,q.y)),smoothstep(.55-h,.55,q.y)*(1.-smoothstep(.572,.572+h,q.y)));
 diffuseColor.rgb=mix(diffuseColor.rgb,uStripe.rgb,on);}`,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            '#include <metalnessmap_fragment>\nif(uFinish>1.5){metalnessFactor=.92;roughnessFactor=mix(.16,roughnessFactor,step(.6,roughnessFactor));}else if(uFinish>.5){metalnessFactor=.05;roughnessFactor=.86;}',
          )
          .replace(
            '#include <lights_physical_fragment>',
            '#include <lights_physical_fragment>\nif(uFinish>.5)material.clearcoat*=uFinish>1.5?.6:0.;',
          );
    else {
      s.vertexShader =
        'varying vec3 vHub;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvHub=wheel?vec3((position.yz-hub.yz)/uWheel.z,1.):vec3(0.);',
        );
      s.fragmentShader =
        'varying vec3 vHub;uniform vec4 uRim;\n' +
        s.fragmentShader.replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
if(uRim.w>.5&&vHub.z>.99){float q=length(vHub.xy),a=atan(vHub.y,vHub.x),on=0.,e=fwidth(q)+.004;
 if(q<.74){if(uRim.w<1.5)on=smoothstep(.55,.62,cos(a*5.)+q*.35);else if(uRim.w<2.5)on=step(.35,abs(sin(a*9.+q*9.)))*step(.35,abs(sin(a*9.-q*9.)))<.5?1.:0.;else if(uRim.w<3.5)on=1.-.35*step(.9,cos(a*8.))*step(.42,q)*step(q,.52);else if(uRim.w<4.5)on=smoothstep(.72,.80,cos(a*10.));else on=smoothstep(.25,.33,cos(a*3.)-q*.25);
  on=max(on,max(smoothstep(.63-e,.63,q),1.-smoothstep(.15,.15+e,q)));diffuseColor.rgb=mix(vec3(.012),uRim.rgb*(.82+.18*smoothstep(.0,.5,q)),on);metalnessFactor=mix(.1,.55,on);roughnessFactor=mix(.9,.30,on);}
 else diffuseColor.rgb=vec3(.014,.014,.015);}`,
        );
    }
  };
  m.customProgramCacheKey = () => key + '|finery';
  return m;
}

// ---------- The workshop ----------
const KEY = 'human-imposter-cars-v1',
  SAY = [
    'It was like this when it was new. We think.',
    'We have never seen a car this whole.',
    'The old parts were tired. We let them go.',
  ];
export class Garage {
  constructor(E) {
    this.E = E;
    this.cars = [];
    this.open = false;
    this.tab = 'look';
    this.sold = -99;
    this.turn = 0;
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(o))
        for (const c of o.slice(0, SPACES)) {
          const q = packCar(c);
          if (q && !this.cars.some((p) => p.id === q.id)) this.cars.push(q);
        }
    } catch {}
    $('leaveShop').onclick = () => this.show(false);
    for (const b of $('shopTabs').children)
      b.onclick = () => {
        this.tab = b.dataset.tab;
        this.render();
      };
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.cars));
    } catch {}
  }
  tune(v) {
    return (v.tune ||= plain());
  }
  // The workshop the player's car stands at.
  near() {
    const E = this.E,
      v = E.getVehicle();
    if (!v || Math.abs(v.speed) > 2 || v.wreck || v.y > 1) return null;
    for (const ch of E.localChunks())
      for (const b of ch.buildings)
        if (b.use === 'garage' && Math.abs(v.x - b.x) < b.w / 2 + NEAR && Math.abs(v.z - b.z) < b.d / 2 + NEAR)
          return b;
    return null;
  }
  hint() {
    const b = this.near();
    return b && !this.E.jobs.on
      ? 'F · ' +
          b.name
            .split(' ')
            .map((w) => w[0] + w.slice(1).toLowerCase())
            .join(' ') +
          ' · repairs, paint, tuning'
      : null;
  }
  press() {
    const E = this.E,
      b = this.near(),
      v = E.getVehicle();
    if (!b || E.jobs.on) return false;
    if (!able(v.type)) {
      E.notify('They walk round it twice and shake their heads. Nothing this big.');
      return true;
    }
    if (!E.isOpen('garage')) {
      E.notify('The workshop is closed. A sign says: gone home to be a family.');
      return true;
    }
    if (E.chased() && E.cover.watch) {
      E.notify('Not while they are looking at you. Get out of sight first.');
      return true;
    }
    v.speed = v.side = 0;
    this.b = b;
    this.show(true);
    return true;
  }
  show(on) {
    this.open = on;
    $('shop').classList.toggle('hidden', !on);
    this.E.pauseFor(on, 'leaveShop');
    this.aside(on);
    if (on) {
      $('shopName').textContent = this.b.name;
      $('shopNote').textContent = this.E.chased() ? 'A new colour, and nobody will know this car.' : '';
      this.turn = 0.6;
      this.render();
    } else this.keep();
  }
  // Moves the picture to the left of the panel, where there is room for both.
  aside(on) {
    const c = this.E.camera;
    if (on && innerWidth > 900) c.setViewOffset(innerWidth, innerHeight, innerWidth * 0.17, 0, innerWidth, innerHeight);
    else c.clearViewOffset();
  }
  // The car turns slowly while the panel is open.
  animate(dt) {
    if (!this.open) return;
    const d = this.E.driving;
    if (!this.E.weapons.calm) this.turn += dt * 0.22;
    d.turned = ((this.turn + Math.PI) % (2 * Math.PI)) - Math.PI;
    d.tilt = 0.12;
    d.idle = 0;
  }
  get v() {
    return this.E.getVehicle();
  }
  pay(n, done, why) {
    const E = this.E,
      W = E.heist.wallet;
    if (n > 0 && !W.spend(n)) {
      $('shopNote').textContent = 'That is ' + dollars(n) + '. They only take cash.';
      E.sound('bad');
      return false;
    }
    done();
    E.heist.saveMoney();
    E.sound(n ? 'good' : 'click');
    $('shopNote').textContent = why + (E.business?.refund('garage', n) || '');
    this.dress(this.v);
    this.keep();
    this.render();
    return true;
  }
  // Puts paint work, wheels and light on the model of a car.
  dress(v) {
    if (!v?.model) return;
    const t = v.tune,
      U = v.model.userData;
    if (U.looks) wear(U.looks, t);
    U.paint?.color.set(v.color);
    const c = GLOW[t?.glow || 0][1];
    if (c && !U.under) {
      const m = this.E.mats.lightpool.clone();
      m.uniforms.night = this.E.mats.lightpool.uniforms.night;
      const q = (U.under = new THREE.InstancedMesh(this.E.geo.plane, m, 1)),
        s = VEHICLES[v.type];
      q.setMatrixAt(0, new THREE.Matrix4());
      q.setColorAt(0, C.set(c));
      q.position.y = 0.05;
      q.scale.set(s.W * 2.1, 1, s.L * 1.5);
      q.renderOrder = 2;
      q.frustumCulled = false;
      v.model.add(q);
    }
    if (U.under) {
      U.under.visible = !!c;
      if (c) {
        U.under.setColorAt(0, C.set(c));
        U.under.instanceColor.needsUpdate = true;
      }
    }
  }
  // A new colour in the middle of a chase: nobody looks for this car any more.
  shake() {
    const E = this.E;
    if (!E.chased()) return '';
    E.loseThem();
    return ' Nobody is looking for this car any more.';
  }
  // ---------- Cars that are kept ----------
  mine(v) {
    return v?.own ? this.cars.find((c) => c.id === v.own) : null;
  }
  // Remembers a kept car as it is now.
  keep() {
    const v = this.v || this.E.getParked(),
      c = this.mine(v);
    if (c) {
      Object.assign(c, packCar({ ...v, id: c.id }));
      this.save();
    }
  }
  store() {
    const v = this.v,
      E = this.E;
    if (this.mine(v) || this.cars.length >= SPACES) return;
    let id = 1;
    while (this.cars.some((c) => c.id === id)) id++;
    v.own = id;
    this.cars.push(packCar({ ...v, id }));
    this.save();
    E.sound('good');
    $('shopNote').textContent =
      'It is yours now. Wherever you leave it, somebody brings it back. Send for it on your phone, under Cars.';
    this.render();
  }
  sell() {
    const v = this.v,
      E = this.E,
      n = worth(v.type, v.harm, v.tune);
    if (this.rest > 0) return;
    const own = this.mine(v);
    if (own) {
      this.cars = this.cars.filter((c) => c !== own);
      this.save();
    }
    E.heist.wallet.earn(n);
    E.heist.saveMoney();
    this.sold = E.town.now;
    this.show(false);
    E.leaveCar();
    E.dropParked();
    E.sound('good');
    E.notify('Sold for ' + dollars(n) + '. They did not ask, and you did not say.');
  }
  get rest() {
    return this.sold + COMFORT - this.E.town.now;
  }
  // The mechanic brings a kept car to the nearest kerb.
  call(c) {
    const E = this.E,
      pl = E.player;
    if (this.v) return 'You are sitting in a car';
    const p = E.getParked();
    if (p?.own === c.id && Math.hypot(p.x - pl.x, p.z - pl.z) < 60) return 'It stands close by';
    if (E.chased()) return 'Not while they are after you';
    if (E.deepOrHigh()) return 'Nobody can bring a car here';
    const ch = E.chunkAt(pl.x, pl.z);
    let at = null;
    if (ch?.l.estate) {
      const g = E.court();
      if (!E.wedged({ type: c.type, ...g })) at = g;
    } else if (ch) {
      for (const q of [ch, ...E.localChunks()]) {
        if (q.l.estate || q.l.valley) continue;
        at = E.jobs.kerb(q, pl);
        if (at) {
          at = { ...at, y: 0 };
          break;
        }
      }
    }
    if (!at) return 'There is no free kerb here';
    if (!E.heist.wallet.settle(PRICE.call)) return 'That costs ' + dollars(PRICE.call);
    E.heist.saveMoney();
    const v = E.placeCar({
      ...at,
      type: c.type,
      color: c.color,
      tune: { ...c.tune },
      own: c.id,
      harm: c.harm ? { ...fresh(), ...c.harm, dent: c.harm.dent.slice(), holes: [] } : null,
    });
    this.dress(v);
    E.sound('carClose', E.nearness(v.x, v.z), [v.x, v.z]);
    E.phone.set(v.x, v.z, 'Your car');
    return null;
  }
  title(c) {
    return (
      (PAINT.find((p) => p[1] === c.color)?.[0] || 'As it came') +
      ' · ' +
      ({
        sedan: 'Saloon',
        hatch: 'Hatchback',
        suv: 'Family car',
        pickup: 'Pickup',
        van: 'Van',
        taxi: 'Former taxi',
        police: 'Former police car',
      }[c.type] || c.type)
    );
  }
  screen(B, el, phone) {
    B.append(
      el(
        'p',
        this.cars.length
          ? 'The mechanic brings one to the kerb for ' +
              dollars(PRICE.call) +
              '. Whatever happened to it, it finds its way back.'
          : 'No cars yet. Drive one to a garage and ask them to keep it.',
        'phone-note',
      ),
    );
    {
      const b = el('div', '', 'phone-card'),
        row = el('div', '', 'phone-row'),
        go = el('button', 'Send for it');
      b.append(el('b', 'A can of petrol'), el('p', 'For ' + dollars(40) + ', to wherever you got stuck.'));
      go.onclick = () => {
        const no = this.E.upkeep.can();
        this.E.notify(no || 'Somebody on a bicycle has filled it up a little and left. They did not say a word.');
        if (no) this.E.sound('bad');
      };
      row.append(go);
      b.append(row);
      B.append(b);
    }
    for (const c of this.cars) {
      const b = el('div', '', 'phone-card'),
        n = bill(c.harm),
        row = el('div', '', 'phone-row'),
        go = el('button', 'Bring it here');
      b.append(
        el('b', this.title(c)),
        el(
          'p',
          (n ? 'Needs work: ' + dollars(n) : 'In good health') + (c.tune.engine ? ' · engine ' + c.tune.engine : ''),
        ),
      );
      go.onclick = () => {
        const no = this.call(c);
        if (no) {
          this.E.notify(no);
          this.E.sound('bad');
        } else {
          phone.shut();
          this.E.notify('It stands at the kerb. The keys are in it, as in all of them.');
        }
      };
      row.append(go);
      b.append(row);
      B.append(b);
    }
  }
  // ---------- The panel ----------
  render() {
    const v = this.v;
    if (!v) return;
    const t = this.tune(v),
      L = $('shopList'),
      el = (q, x, c) => {
        const e = document.createElement(q);
        if (x) e.textContent = x;
        if (c) e.className = c;
        return e;
      };
    const had = document.activeElement?.dataset?.id;
    L.replaceChildren();
    for (const b of $('shopTabs').children) b.setAttribute('aria-pressed', String(b.dataset.tab === this.tab));
    const row = (name, text, price, label, go, off) => {
      const li = el('li'),
        a = el('div'),
        b = el('button', label ?? dollars(price), 'primary');
      a.append(el('b', name), el('p', text));
      b.disabled = !!off;
      b.onclick = go;
      b.dataset.id = name;
      b.setAttribute('aria-label', name + ', ' + (label ?? dollars(price)));
      li.append(a, b);
      L.append(li);
    };
    // A row of choices. swatch: they are colours.
    const picks = (name, list, now, cost, go, swatch) => {
      const li = el('li', '', 'picks'),
        box = el('div', '', 'picks-row');
      li.append(el('b', name));
      list.forEach((q, i) => {
        const n = cost(q, i),
          b = el('button', swatch ? '' : q[0], swatch ? 'swatch' : 'pick');
        if (swatch) b.style.background = '#' + q[1].toString(16).padStart(6, '0');
        b.title = q[0] + (n ? ' · ' + dollars(n) : '');
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', String(i === now));
        b.dataset.id = name + i;
        if (!swatch && n && i !== now) b.append(el('small', dollars(n)));
        b.onclick = () => {
          if (i !== now) this.pay(n, () => go(i, q), q[0] + '.');
        };
        box.append(b);
      });
      li.append(box);
      L.append(li);
    };
    if (this.tab === 'look') {
      picks(
        'Colour · ' + dollars(PRICE.paint),
        PAINT,
        PAINT.findIndex((p) => p[1] === v.color),
        () => PRICE.paint,
        (i, q) => {
          v.color = q[1];
          const s = this.shake();
          if (s) setTimeout(() => ($('shopNote').textContent = q[0] + '.' + s));
        },
        true,
      );
      picks(
        'Finish',
        FINISH,
        t.finish,
        (q) => q[1],
        (i) => (t.finish = i),
      );
      picks(
        'Stripes',
        STRIPES,
        t.stripes,
        (q) => q[1],
        (i) => (t.stripes = i),
      );
      if (t.stripes)
        picks(
          'Colour of the stripes',
          PAINT,
          t.tone,
          () => 0,
          (i) => (t.tone = i),
          true,
        );
      picks(
        'Wheels',
        RIMS,
        t.rims,
        (q) => q[1],
        (i) => (t.rims = i),
      );
      if (t.rims)
        picks(
          'Colour of the wheels',
          METALS,
          t.metal,
          () => 0,
          (i) => (t.metal = i),
          true,
        );
      picks(
        'Light under the car',
        GLOW,
        t.glow,
        (q, i) => (i ? PRICE.glow : 0),
        (i) => (t.glow = i),
      );
      picks(
        'Windows',
        [['Clear'], ['Dark']],
        t.tint,
        (q, i) => (i ? PRICE.tint : 0),
        (i) => (t.tint = i),
      );
    } else if (this.tab === 'work') {
      const n = bill(v.harm),
        faults = this.E.bodywork.faults(v);
      row(
        'Repair everything',
        n ? faults.join(', ') + '.' : 'Nothing is wrong with it. They are a little disappointed.',
        n,
        n ? undefined : 'Whole',
        () => this.pay(n, () => this.E.bodywork.mend(v), SAY[Math.floor(Math.random() * SAY.length)]),
        !n,
      );
      for (const k in STAGES) {
        const S = STAGES[k],
          i = t[k],
          full = i >= S.price.length;
        row(
          S.name + ' · ' + (i ? 'stage ' + i + ' of ' + S.price.length : 'as it came'),
          S.text,
          full ? 0 : S.price[i],
          full ? 'All done' : undefined,
          () => this.pay(S.price[i], () => t[k]++, S.name + ': stage ' + (i + 1) + '.'),
          full,
        );
      }
    } else {
      const own = this.mine(v),
        full = this.cars.length >= SPACES;
      row(
        own ? 'This car is yours' : 'Keep this car',
        own
          ? 'Send for it on your phone, under Cars.'
          : 'They look after it, and bring it wherever you are. ' +
              this.cars.length +
              ' of ' +
              SPACES +
              ' places are taken.',
        0,
        own ? 'Yours' : full ? 'No room' : 'Keep it',
        () => this.store(),
        own || full,
      );
      row(
        'Sell this car',
        this.rest > 0
          ? 'They have just bought one. Come back in ' + Math.ceil(this.rest) + ' hours.'
          : 'No questions. Damage lowers the price.',
        worth(v.type, v.harm, t),
        undefined,
        () => this.sell(),
        this.rest > 0,
      );
      for (const c of this.cars)
        if (c !== own)
          row(this.title(c), 'Kept for you.', 0, 'Give it up', () => {
            this.cars = this.cars.filter((q) => q !== c);
            const p = this.E.getParked();
            if (p?.own === c.id) p.own = 0;
            this.save();
            this.render();
          });
    }
    if (had) L.querySelector(`[data-id="${CSS.escape(had)}"]`)?.focus();
  }
}
