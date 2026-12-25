// Rendering layer: procedural PBR surfaces, windows with rooms behind them, sky/day cycle, reflections and post-processing.
import { waterMaterial } from '../world/water.js';
import { aquaMaterial } from '../buildings/aquarium.js';
import { hearthMaterial } from '../buildings/hearth.js';
import { artMaterial } from '../buildings/art.js';
import { filmMaterial } from '../buildings/film.js';
import { posterMaterial } from '../world/posters.js';
import { ROAD, PAVE, worn } from '../world/wear.js';
import { bendShaders, bendOwn } from '../story/fold.js';
import { HAZE } from './haze.js';
import { SNOW, snowShaders, snowKinds, twigs } from '../world/snow.js';
import { NightLights } from './nightlights.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { bend } from '../world/lie.js';

// Scanned surfaces store roughness around one half, so that it varies what the material asks for, and cavities in red: one look at the picture for both.
THREE.ShaderChunk.roughnessmap_fragment = THREE.ShaderChunk.roughnessmap_fragment.replace(
  'roughnessFactor *= texelRoughness.g;',
  '#ifdef SCAN\nroughnessFactor=clamp(roughnessFactor*texelRoughness.g*2.,.04,1.);\n#else\nroughnessFactor *= texelRoughness.g;\n#endif',
);
bendShaders();
snowShaders();
THREE.ShaderChunk.aomap_fragment += `
#if defined(SCAN)&&defined(USE_ROUGHNESSMAP)
reflectedLight.indirectDiffuse*=texelRoughness.r;reflectedLight.indirectSpecular*=texelRoughness.r;
#endif
`;

export const U = {
  time: { value: 0 },
  hour: { value: 12 },
  night: { value: 0 },
  day: { value: 1 },
  wet: { value: 0 },
  rain: { value: 0 },
};
const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const R = rng(3294),
  rr = (a, b) => a + (b - a) * R();

// ---------- Surfaces ----------
// Every surface paints a colour canvas and a grey height canvas; the height becomes a normal map.
function surface(renderer, size, strength, paint) {
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return c;
  };
  const cc = mk(),
    hc = mk(),
    c = cc.getContext('2d'),
    h = hc.getContext('2d', { willReadFrequently: true });
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  paint(c, h, size);
  const src = h.getImageData(0, 0, size, size).data,
    nc = mk(),
    n = nc.getContext('2d'),
    out = n.createImageData(size, size),
    at = (x, y) => src[(((y + size) % size) * size + ((x + size) % size)) * 4];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = ((at(x - 1, y) - at(x + 1, y)) / 255) * strength,
        dy = ((at(x, y + 1) - at(x, y - 1)) / 255) * strength,
        l = 1 / Math.hypot(dx, dy, 1),
        i = (y * size + x) * 4;
      out.data[i] = (dx * l * 0.5 + 0.5) * 255;
      out.data[i + 1] = (-dy * l * 0.5 + 0.5) * 255;
      out.data[i + 2] = (l * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  n.putImageData(out, 0, 0);
  const tex = (k, srgb) => {
    const t = new THREE.CanvasTexture(k);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  return { map: tex(cc, true), normalMap: tex(nc, false) };
}
function noise(ctx, n, base, amp) {
  const d = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < d.data.length; i += 4) {
    const q = rr(-amp, amp);
    for (let k = 0; k < 3; k++) d.data[i + k] = base[k] + q;
    d.data[i + 3] = 255;
  }
  ctx.putImageData(d, 0, 0);
}
// Soft blotches wrap around the edges so the texture tiles.
function blotch(ctx, n, count, rmin, rmax, colours) {
  for (let i = 0; i < count; i++) {
    const x = R() * n,
      y = R() * n,
      r = rr(rmin, rmax),
      c = colours[Math.floor(R() * colours.length)];
    for (const ox of [-n, 0, n])
      for (const oy of [-n, 0, n]) {
        if (x + ox + r < 0 || x + ox - r > n || y + oy + r < 0 || y + oy - r > n) continue;
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, c);
        g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)'));
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
  }
}

// World-space projection: a 0.2 m brick is a 0.2 m brick on every box, whatever the box is scaled to.
// Scanned surfaces also get lighter and darker over many metres, so that the picture does not seem to repeat.
function worldUV(mat, tile) {
  mat.onBeforeCompile = (s) => {
    if (mat.defines.SCAN !== undefined && mat.map && mat.roughnessMap)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 { vec3 av=textureLod(map,vec2(.5),10.).rgb,b1=textureLod(map,vMapUv.yx*.093+.31,4.).rgb; float k=dot(b1,vec3(.33333))/max(.01,dot(av,vec3(.33333))); diffuseColor.rgb*=clamp(1.+(k-1.)*1.3,.7,1.35); }`,
      );
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
 #ifdef USE_INSTANCING
 { vec3 wq=(instanceMatrix*vec4(position,1.)).xyz; vec3 wn=abs(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
   vec2 wu=wn.y>max(wn.x,wn.z)?wq.xz:(wn.x>wn.z?wq.zy:wq.xy); wu/=${tile.toFixed(3)};
   #ifdef USE_MAP
   vMapUv=wu;
   #endif
   #ifdef USE_NORMALMAP
   vNormalMapUv=wu;
   #endif
   #ifdef USE_ROUGHNESSMAP
   vRoughnessMapUv=wu;
   #endif
 }
 #endif`,
    );
  };
  mat.customProgramCacheKey = () => 'wuv' + tile;
  return mat;
}
// scans: photographed surfaces from scans.js. Whatever is missing there is painted here.
export function makeMaterials(renderer, scans = {}) {
  scans = { ...scans, ashlar: scans.block };
  const std = (o) => new THREE.MeshStandardMaterial(o),
    S = (size, str, p) => surface(renderer, size, str, p);
  const surf = (name, tile, rough, metal, str, size, paint, extra = {}) => {
    const q = scans[name];
    return worldUV(
      q
        ? scanned(std({ roughness: rough, metalness: metal, ...extra }), q)
        : std({ ...S(size, str, paint), roughness: rough, metalness: metal, ...extra }),
      q?.tile ?? tile,
    );
  };
  const m = {};
  m.paint = surf('paint', 3, 0.86, 0, 1.1, 512, (c, h, n) => {
    noise(c, n, [232, 229, 222], 5);
    blotch(c, n, 26, 40, 150, ['rgba(120,110,92,.06)', 'rgba(255,255,255,.10)']);
    noise(h, n, [128, 128, 128], 16);
    blotch(h, n, 240, 2, 7, ['rgba(200,200,200,.35)', 'rgba(70,70,70,.3)']);
  });
  m.plaster = m.paint;
  m.concrete = surf('concrete', 3, 0.9, 0, 1.4, 512, (c, h, n) => {
    noise(c, n, [208, 204, 194], 10);
    blotch(c, n, 46, 14, 120, ['rgba(84,78,66,.10)', 'rgba(255,255,255,.10)']);
    noise(h, n, [128, 128, 128], 20);
    for (let i = 0; i < 260; i++) {
      const x = R() * n,
        y = R() * n,
        r = rr(0.6, 2.2);
      h.fillStyle = 'rgba(20,20,20,.6)';
      h.beginPath();
      h.arc(x, y, r, 0, 7);
      h.fill();
      c.fillStyle = 'rgba(70,66,58,.35)';
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  });
  m.brick = surf('brick', 1.6, 0.9, 0, 2.6, 512, (c, h, n) => {
    c.fillStyle = '#b3ab9b';
    c.fillRect(0, 0, n, n);
    noise(h, n, [70, 70, 70], 10);
    const rows = 20,
      cols = 8,
      bh = n / rows,
      bw = n / cols;
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < cols + 1; i++) {
        const x = i * bw + ((j % 2) * bw) / 2,
          y = j * bh,
          k = rng((((i + cols) % cols) + 1) * 97 + j * 131),
          v = 172 + k() * 62,
          red = k() * 16;
        c.fillStyle = `rgb(${v + red},${v},${v - 6})`;
        c.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        const g = 150 + k() * 50;
        h.fillStyle = `rgb(${g},${g},${g})`;
        h.fillRect(x + 2.5, y + 2.5, bw - 5, bh - 5);
        for (let q = 0; q < 9; q++) {
          c.fillStyle = k() > 0.5 ? 'rgba(50,40,34,.13)' : 'rgba(255,248,235,.12)';
          c.fillRect(x + 3 + k() * (bw - 10), y + 3 + k() * (bh - 8), rr(1, 6), rr(1, 3));
        }
      }
    blotch(c, n, 14, 60, 150, ['rgba(50,40,30,.10)', 'rgba(255,240,220,.08)']);
  });
  m.road = surf('road', 6, 0.93, 0, 1.7, 512, (c, h, n) => {
    noise(c, n, [142, 142, 144], 20);
    noise(h, n, [128, 128, 128], 46);
    blotch(c, n, 30, 20, 130, ['rgba(30,32,36,.12)', 'rgba(200,200,200,.07)', 'rgba(16,16,18,.13)']);
    for (let i = 0; i < 5; i++) {
      let x = R() * n,
        y = R() * n;
      for (const [g, s, w] of [
        [c, 'rgba(24,24,28,.55)', 1.7],
        [h, 'rgba(10,10,10,.8)', 2],
      ]) {
        g.strokeStyle = s;
        g.lineWidth = w;
        g.beginPath();
        const k = rng(i * 77 + 5);
        let a = x,
          b = y;
        g.moveTo(a, b);
        for (let q = 0; q < 9; q++) {
          a += (k() - 0.5) * 46;
          b += k() * 24;
          g.lineTo(a, b);
        }
        g.stroke();
      }
    }
  });
  m.pave = surf('pave', 3, 0.9, 0, 1.8, 512, (c, h, n) => {
    noise(c, n, [200, 196, 186], 10);
    noise(h, n, [150, 150, 150], 14);
    const k = 4,
      s = n / k;
    for (let y = 0; y < k; y++)
      for (let x = 0; x < k; x++) {
        c.fillStyle = R() > 0.5 ? `rgba(255,250,240,${rr(0, 0.14)})` : `rgba(60,52,44,${rr(0, 0.12)})`;
        c.fillRect(x * s, y * s, s, s);
      }
    for (let i = 0; i < k; i++)
      for (const [g, st, w] of [
        [c, 'rgba(82,78,70,.75)', 3],
        [h, '#282828', 5],
      ]) {
        g.strokeStyle = st;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(i * s + 1, 0);
        g.lineTo(i * s + 1, n);
        g.moveTo(0, i * s + 1);
        g.lineTo(n, i * s + 1);
        g.stroke();
      }
    blotch(c, n, 24, 8, 70, ['rgba(54,46,38,.10)']);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = 'rgba(50,48,44,.28)';
      c.beginPath();
      c.ellipse(R() * n, R() * n, rr(1, 4), rr(1, 3), 0, 0, 7);
      c.fill();
    }
  });
  m.grass = surf('grass', 4, 0.97, 0, 2, 512, (c, h, n) => {
    noise(c, n, [134, 150, 98], 22);
    blotch(c, n, 40, 30, 110, ['rgba(70,100,40,.20)', 'rgba(200,190,110,.13)']);
    for (let i = 0; i < 15000; i++) {
      const x = R() * n,
        y = R() * n,
        l = rr(3, 10),
        a = rr(-3, 3),
        v = R();
      c.strokeStyle = v > 0.55 ? 'rgba(214,226,150,.30)' : 'rgba(44,74,30,.34)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + a, y - l);
      c.stroke();
      h.strokeStyle = v > 0.55 ? 'rgba(230,230,230,.4)' : 'rgba(20,20,20,.4)';
      h.beginPath();
      h.moveTo(x, y);
      h.lineTo(x + a, y - l);
      h.stroke();
    }
  });
  const grain = (c, h, n, dark) => {
    noise(c, n, [205, 186, 156], 7);
    for (let i = 0; i < 150; i++) {
      const y = R() * n,
        a = rr(1, 5);
      c.strokeStyle = i % 2 ? `rgba(98,64,34,${dark})` : 'rgba(255,232,190,.15)';
      c.lineWidth = rr(0.6, 2.6);
      h.strokeStyle = 'rgba(60,60,60,.25)';
      for (const g of [c, h]) {
        g.beginPath();
        for (let x = 0; x <= n; x += 16) {
          const q = y + Math.sin((x / n) * Math.PI * 2 + i) * a;
          x ? g.lineTo(x, q) : g.moveTo(x, q);
        }
        g.stroke();
      }
    }
  };
  m.wood = surf('wood', 1.4, 0.62, 0, 0.7, 512, (c, h, n) => grain(c, h, n, 0.17));
  m.planks = surf('planks', 2.4, 0.42, 0, 1, 512, (c, h, n) => {
    grain(c, h, n, 0.17);
    const k = 16,
      s = n / k;
    for (let j = 0; j < k; j++) {
      c.fillStyle = R() > 0.5 ? `rgba(84,50,24,${rr(0.02, 0.22)})` : `rgba(255,234,200,${rr(0.02, 0.14)})`;
      c.fillRect(0, j * s, n, s);
      const q = Math.floor(R() * n);
      for (const [g, st] of [
        [c, 'rgba(48,30,16,.7)'],
        [h, '#181818'],
      ]) {
        g.fillStyle = st;
        g.fillRect(0, j * s, n, 1.6);
        g.fillRect(q, j * s, 1.6, s);
      }
    }
  });
  m.metal = surf('metal', 2, 0.4, 0.62, 0.3, 256, (c, h, n) => {
    noise(c, n, [214, 218, 218], 7);
    for (let j = 0; j < 60; j++) {
      c.fillStyle = `rgba(60,72,76,${rr(0.01, 0.07)})`;
      c.fillRect(0, R() * n, n, 1);
    }
  });
  m.corrugated = surf('corrugated', 1.6, 0.52, 0.45, 3.2, 256, (c, h, n) => {
    noise(c, n, [212, 214, 211], 7);
    for (let x = 0; x < n; x++) {
      const v = Math.sin((x / n) * Math.PI * 2 * 8) * 0.5 + 0.5;
      c.fillStyle = `rgba(40,46,48,${(1 - v) * 0.2})`;
      c.fillRect(x, 0, 1, n);
      h.fillStyle = `rgb(${v * 255},${v * 255},${v * 255})`;
      h.fillRect(x, 0, 1, n);
    }
    blotch(c, n, 10, 20, 70, ['rgba(130,78,40,.14)']);
  });
  m.roof = surf('roof', 1.8, 0.86, 0, 2.6, 512, (c, h, n) => {
    noise(c, n, [190, 184, 176], 12);
    const rows = 12,
      s = n / rows;
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < 11; i++) {
        const w = n / 10,
          x = i * w + ((j % 2) * w) / 2,
          k = rng(((i + 10) % 10) * 31 + j * 57);
        c.fillStyle = `rgba(${k() > 0.5 ? '255,250,240' : '40,34,30'},${k() * 0.24})`;
        c.fillRect(x + 1, j * s + 1, w - 2, s - 2);
      }
    for (let j = 0; j < rows; j++) {
      const g = h.createLinearGradient(0, j * s, 0, j * s + s);
      g.addColorStop(0, '#303030');
      g.addColorStop(1, '#d8d8d8');
      h.fillStyle = g;
      h.fillRect(0, j * s, n, s);
      c.fillStyle = 'rgba(24,20,18,.5)';
      c.fillRect(0, j * s, n, 3);
    }
  });
  m.tiles = surf('tiles', 1.2, 0.2, 0, 1.5, 256, (c, h, n) => {
    c.fillStyle = '#f0f0ea';
    c.fillRect(0, 0, n, n);
    h.fillStyle = '#c0c0c0';
    h.fillRect(0, 0, n, n);
    for (let i = 0; i < 4; i++)
      for (const [g, st, w] of [
        [c, '#b9bab4', 3],
        [h, '#404040', 4],
      ]) {
        g.strokeStyle = st;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(i * 64 + 1, 0);
        g.lineTo(i * 64 + 1, n);
        g.moveTo(0, i * 64 + 1);
        g.lineTo(n, i * 64 + 1);
        g.stroke();
      }
  });
  m.marble = surf('marble', 3, 0.16, 0, 0.2, 512, (c, h, n) => {
    noise(c, n, [234, 231, 225], 4);
    blotch(c, n, 30, 40, 130, ['rgba(130,126,120,.10)', 'rgba(255,255,255,.2)']);
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = 'rgba(104,100,96,.24)';
      c.lineWidth = rr(0.5, 2);
      let x = R() * n,
        y = R() * n;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += rr(-10, 56);
        y += rr(-34, 40);
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });
  m.fabric = surf('fabric', 0.5, 0.96, 0, 1.5, 128, (c, h, n) => {
    noise(c, n, [226, 224, 220], 12);
    for (let i = 0; i < n; i += 4) {
      h.fillStyle = 'rgba(20,20,20,.5)';
      h.fillRect(i, 0, 1.5, n);
      h.fillRect(0, i, n, 1.5);
    }
  });
  m.carpet = surf('carpet', 1, 0.98, 0, 2, 256, (c, h, n) => {
    noise(c, n, [214, 212, 208], 24);
    noise(h, n, [128, 128, 128], 90);
  });
  m.ceiling = std({ roughness: 0.95, emissive: 0xfff3e0, emissiveIntensity: 0.12 });
  m.rubber = std({ roughness: 0.9 });
  m.plain = std({ roughness: 0.6 });
  m.ceramic = std({ roughness: 0.12 });
  m.chrome = std({ roughness: 0.16, metalness: 1 });
  m.carPaint = new THREE.MeshPhysicalMaterial({
    roughness: 0.42,
    metalness: 0.22,
    specularIntensity: 0.25,
    clearcoat: 0.5,
    clearcoatRoughness: 0.05,
  }); // the clear coat mirrors the street; the paint under it must keep its colour;
  m.glow = std({ emissive: 0xffe2b4, emissiveIntensity: 0.8, roughness: 0.5 });
  m.screen = std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.3 });
  tintEmissive(m.screen);
  m.neon = std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.4 });
  tintEmissive(m.neon);
  m.water = new THREE.MeshStandardMaterial({
    roughness: 0.06,
    metalness: 0.1,
    normalMap: S(256, 1.6, (c, h, n) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      blotch(h, n, 120, 8, 44, ['rgba(230,230,230,.35)', 'rgba(30,30,30,.35)']);
    }).normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });
  worldUV(m.water, 2.2);
  m.river = waterMaterial(U, { deep: 0x142a2a, shallow: 0x5d5a40, flow: [0.55, 0] });
  m.creek = waterMaterial(U, { deep: 0x123236, shallow: 0x6d644a, flow: [0, 0.8], rough: 1.25 });
  m.lagoon = waterMaterial(U, { deep: 0x0b484e, shallow: 0x857a58, flow: [0.1, -0.16], rough: 0.75, clear: 1.5 });
  m.aqua = aquaMaterial(U);
  m.hearth = hearthMaterial(U);
  m.art = artMaterial(scans.paintings);
  m.film = filmMaterial(U);
  m.poster = posterMaterial();
  m.posterlit = posterMaterial(true);
  m.lightpool = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { night: U.night },
    vertexShader:
      'varying vec2 v;varying vec3 c;void main(){v=uv-.5;c=vec3(1.);vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\n#ifdef USE_INSTANCING_COLOR\nc=instanceColor;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}',
    fragmentShader:
      'uniform float night;varying vec2 v;varying vec3 c;void main(){float d=max(0.,1.-length(v)*2.);gl_FragColor=vec4(c*d*d*night*.55,1.);}',
  });
  bendOwn(m.lightpool);
  m.leaf = leafMaterial(renderer, false, scans.leaves);
  m.glass = glassMaterial();
  m.window = windowMaterial();
  // The embassy and its hill. ashlar: warm stone blocks; slabs: the same on curved shapes, which bring their own coordinates; salon: windows whose lights are always on;
  // leaflit: the tree under the rotunda, lit from below at night.
  m.ashlar = surf('ashlar', 3, 0.82, 0, 1.5, 512, (c, h, n) => {
    noise(c, n, [222, 206, 180], 9);
    noise(h, n, [150, 150, 150], 16);
    const rows = 4,
      s = n / rows;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < 2; i++) {
        const x = (i * n) / 2 + ((j % 2) * n) / 4;
        c.fillStyle = R() > 0.5 ? `rgba(255,240,214,${rr(0.04, 0.2)})` : `rgba(110,84,56,${rr(0.03, 0.15)})`;
        for (const o of [0, -n]) c.fillRect(x + o, j * s, n / 2, s);
      }
    blotch(c, n, 40, 14, 90, ['rgba(120,88,56,.10)', 'rgba(255,246,228,.12)']);
    for (let i = 0; i < 420; i++) {
      const x = R() * n,
        y = R() * n,
        w = rr(1, 7);
      h.fillStyle = 'rgba(20,20,20,.45)';
      h.fillRect(x, y, w, rr(0.6, 1.8));
      c.fillStyle = 'rgba(96,70,44,.28)';
      c.fillRect(x, y, w, 1.2);
    }
    for (let j = 0; j < rows; j++)
      for (const [g, st, w] of [
        [c, 'rgba(88,66,44,.62)', 2],
        [h, '#202020', 4],
      ]) {
        g.fillStyle = st;
        g.fillRect(0, j * s, n, w);
        for (let i = 0; i < 2; i++) g.fillRect(((i * n) / 2 + ((j % 2) * n) / 4 + n) % n, j * s, w, s);
      }
  });
  m.slabs = std({ map: m.ashlar.map, normalMap: m.ashlar.normalMap, roughness: 0.82, side: THREE.DoubleSide });
  uplit(m.ashlar, true);
  uplit(m.slabs, false);
  m.warm = std({ color: 0xffd9a0, emissive: 0xffa548, emissiveIntensity: 1, roughness: 0.5 });
  m.cosy = m.paint.clone();
  m.cosy.onBeforeCompile = m.paint.onBeforeCompile;
  m.cosy.emissive.set(0xffffff);
  cosy(m.cosy, m.paint.customProgramCacheKey());
  m.rock = surf('rock', 6, 0.95, 0, 3, 512, (c, h, n) => {
    noise(c, n, [164, 155, 147], 16);
    noise(h, n, [120, 120, 120], 40);
    blotch(c, n, 60, 12, 90, ['rgba(64,50,44,.22)', 'rgba(226,206,180,.16)']);
    blotch(h, n, 150, 6, 60, ['rgba(235,235,235,.32)', 'rgba(14,14,14,.36)']);
    for (let i = 0; i < 46; i++) {
      let x = R() * n,
        y = R() * n;
      for (const [g, st, w] of [
        [c, 'rgba(40,30,28,.34)', 1.6],
        [h, 'rgba(0,0,0,.6)', 3],
      ]) {
        g.strokeStyle = st;
        g.lineWidth = w;
        const k = rng(i * 31 + 9);
        let a = x,
          b = y;
        g.beginPath();
        g.moveTo(a, b);
        for (let q = 0; q < 7; q++) {
          a += (k() - 0.5) * 26;
          b += k() * 30;
          g.lineTo(a, b);
        }
        g.stroke();
      }
    }
  });
  // Reflections of the surroundings, see probe.js.
  for (const [k, v] of Object.entries({
    carPaint: 0.85,
    chrome: 1.1,
    metal: 0.9,
    water: 1,
    marble: 0.8,
    ceramic: 0.8,
    tiles: 0.8,
    glass: 1.15,
    window: 1,
  }))
    m[k].userData.probe = v;
  m.bark = scans.bark ? worldUV(scanned(std({ roughness: 0.95 }), scans.bark), scans.bark.tile) : m.concrete;
  outdoors(m, renderer, scans);
  m.ground = groundMaterial(m);
  m.falls = fallsMaterial();
  m.salon = windowMaterial(true);
  m.leaflit = leafMaterial(renderer, true, scans.leaves);
  embassyMaterials(m, std);
  for (const st in FAR) m['far' + st] = farMaterial(st, m.stains);
  snowKinds(m);
  return m;
}
function scanned(m, q) {
  m.map = q.map;
  m.normalMap = q.normalMap;
  m.roughnessMap = q.rough;
  m.defines = { ...m.defines, SCAN: '' };
  return m;
}
// On Low quality scanned surfaces keep only their colour and normals.
const ROUGH = new WeakMap();
export function tune(mats, low) {
  for (const m of Object.values(mats))
    if (m.defines?.SCAN !== undefined) {
      if (!ROUGH.has(m)) ROUGH.set(m, m.roughnessMap);
      m.roughnessMap = low ? null : ROUGH.get(m);
      m.needsUpdate = true;
    }
}
// Rough outlines of the Earth's land, as longitude and latitude.
const EARTH = [
  [
    -168, 66, -156, 71, -128, 70, -110, 68, -95, 69, -82, 68, -80, 63, -94, 59, -88, 56, -80, 52, -78, 56, -77, 62, -66,
    59, -56, 52, -65, 49, -65, 44, -71, 42, -76, 36, -81, 31, -80, 25, -83, 29, -90, 30, -97, 27, -97, 21, -94, 18, -87,
    21, -88, 16, -83, 14, -82, 9, -78, 8, -85, 10, -94, 16, -105, 20, -112, 29, -115, 31, -110, 23, -117, 33, -124, 40,
    -124, 48, -133, 57, -150, 60, -162, 56, -158, 60, -166, 62,
  ],
  [
    -78, 8, -72, 12, -62, 10, -51, 4, -50, 0, -35, -6, -39, -16, -48, -27, -54, -34, -58, -38, -65, -42, -68, -50, -69,
    -54, -74, -51, -74, -42, -71, -30, -70, -18, -76, -14, -81, -5, -78, 2,
  ],
  [-52, 60, -43, 60, -22, 70, -20, 80, -40, 83, -60, 81, -68, 76, -54, 70],
  [
    -17, 15, -16, 23, -6, 36, 10, 37, 20, 32, 33, 31, 37, 20, 43, 12, 51, 12, 40, -3, 40, -15, 35, -24, 28, -33, 18,
    -34, 12, -18, 13, -6, 9, 1, 4, 6, -8, 4,
  ],
  [
    -9, 37, -9, 43, -2, 44, -4, 48, 3, 51, 9, 54, 11, 58, 5, 60, 14, 67, 26, 71, 42, 67, 60, 69, 75, 73, 105, 78, 130,
    73, 160, 70, 180, 68, 178, 63, 163, 59, 157, 51, 155, 60, 140, 58, 135, 54, 140, 47, 130, 42, 129, 35, 125, 39, 118,
    38, 122, 31, 117, 23, 108, 21, 108, 11, 104, 10, 100, 13, 103, 2, 98, 9, 94, 17, 88, 21, 80, 14, 77, 8, 73, 20, 67,
    25, 57, 26, 50, 30, 56, 24, 57, 18, 44, 12, 35, 28, 36, 36, 27, 37, 22, 37, 18, 41, 13, 45, 16, 40, 12, 38, 9, 44,
    3, 42, -2, 37,
  ],
  [114, -22, 122, -17, 130, -12, 136, -12, 141, -11, 146, -19, 153, -26, 150, -37, 140, -38, 131, -31, 116, -35],
  [-6, 50, 1, 51, -2, 56, -5, 58],
  [131, 31, 140, 35, 142, 44, 140, 40],
  [95, 5, 106, -6, 103, -1],
  [109, 1, 117, 6, 117, -3, 111, -3],
  [131, -1, 147, -6, 150, -10, 138, -8],
  [44, -25, 50, -15, 47, -25],
  [-85, 22, -75, 20, -77, 20],
  [-24, 64, -14, 65, -18, 63],
  [173, -35, 178, -38, 167, -46],
  [-170, -78, -60, -74, 20, -70, 100, -66, 170, -72, 180, -85, -180, -85],
];
// The embassy's own signs. emblem: the Earth on a dark disc; lettering: its name, cut out; hologlobe: the Earth in light.
function embassyMaterials(m, std) {
  const cv = (w, h) => {
      const k = document.createElement('canvas');
      k.width = w;
      k.height = h;
      return [k, k.getContext('2d')];
    },
    tex = (k) => {
      const t = new THREE.CanvasTexture(k);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    },
    n = 512,
    [a, c] = cv(n, n),
    R = n * 0.47;
  c.fillStyle = '#2b2723';
  c.beginPath();
  c.arc(n / 2, n / 2, R, 0, 7);
  c.fill();
  const g = c.createRadialGradient(n * 0.38, n * 0.34, n * 0.05, n / 2, n / 2, R);
  g.addColorStop(0, 'rgba(255,220,170,.22)');
  g.addColorStop(1, 'rgba(0,0,0,.35)');
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  const lon0 = (-78 * Math.PI) / 180,
    lat0 = (14 * Math.PI) / 180;
  c.lineJoin = 'round';
  for (const L of EARTH) {
    c.beginPath();
    let any = false;
    const P = [];
    for (let i = 0; i < L.length; i += 2) {
      const e = (i + 2) % L.length,
        k = 6;
      for (let q = 0; q < k; q++) P.push([L[i] + ((L[e] - L[i]) * q) / k, L[i + 1] + ((L[e + 1] - L[i + 1]) * q) / k]);
    }
    for (const [o, t] of P) {
      const x = (o * Math.PI) / 180 - lon0,
        y = (t * Math.PI) / 180,
        z = Math.sin(lat0) * Math.sin(y) + Math.cos(lat0) * Math.cos(y) * Math.cos(x);
      let u = Math.cos(y) * Math.sin(x),
        v = Math.cos(lat0) * Math.sin(y) - Math.sin(lat0) * Math.cos(y) * Math.cos(x);
      if (z < 0) {
        const l = Math.hypot(u, v) || 1;
        u /= l;
        v /= l;
      } else any = true;
      c.lineTo(n / 2 + u * R, n / 2 - v * R);
    }
    if (!any) continue;
    c.closePath();
    c.fillStyle = '#e9d3ac';
    c.fill();
    c.strokeStyle = '#8d6c44';
    c.lineWidth = 2.5;
    c.stroke();
  }
  c.restore();
  m.emblem = std({
    map: tex(a),
    alphaTest: 0.5,
    roughness: 0.5,
    metalness: 0.25,
    emissive: 0xffffff,
    emissiveMap: tex(a),
    emissiveIntensity: 0.22,
  });
  const [b, t] = cv(1024, 432);
  t.fillStyle = '#fff';
  t.textAlign = 'center';
  t.textBaseline = 'middle';
  const serif = '"Trajan Pro",Cinzel,Optima,"Palatino Linotype",Palatino,Georgia,serif';
  t.font = '600 150px ' + serif;
  t.fillText('THE', 512, 110);
  t.font = '600 226px ' + serif;
  t.fillText('EMBASSY', 512, 300, 1010);
  m.lettering = std({
    map: tex(b),
    alphaTest: 0.5,
    roughness: 0.4,
    metalness: 0.2,
    emissive: 0xffdca0,
    emissiveMap: tex(b),
    emissiveIntensity: 0.55,
  });
  m.lettering.onBeforeCompile = m.screen.onBeforeCompile;
  m.lettering.customProgramCacheKey = () => 'letters';
  const [w, d] = cv(1024, 512);
  d.fillStyle = '#04263a';
  d.fillRect(0, 0, 1024, 512);
  d.strokeStyle = 'rgba(90,210,255,.35)';
  for (let i = 0; i < 24; i++) {
    d.beginPath();
    d.moveTo((i * 1024) / 24, 0);
    d.lineTo((i * 1024) / 24, 512);
    d.stroke();
  }
  for (let i = 1; i < 12; i++) {
    d.beginPath();
    d.moveTo(0, (i * 512) / 12);
    d.lineTo(1024, (i * 512) / 12);
    d.stroke();
  }
  d.fillStyle = '#2f9fd0';
  d.strokeStyle = '#c8f6ff';
  d.lineWidth = 2;
  for (const L of EARTH) {
    d.beginPath();
    for (let i = 0; i < L.length; i += 2) d.lineTo(((L[i] + 180) / 360) * 1024, ((90 - L[i + 1]) / 180) * 512);
    d.closePath();
    d.fill();
    d.stroke();
  }
  m.hologlobe = new THREE.MeshBasicMaterial({
    map: tex(w),
    color: 0xa8dcff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
// Lamps at the foot of the embassy's walls and under its roofs, painted into the stone: brightest at the bottom of tall pieces, and on whatever faces down.
function uplit(mat, foot) {
  const was = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (s) => {
    was(s);
    s.uniforms.uN = U.night;
    s.vertexShader =
      'varying vec2 vFoot;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vFoot=vec2(9.,0.);
 #ifdef USE_INSTANCING
 { float sy=length(instanceMatrix[1].xyz); vFoot=vec2((position.y+.5)*sy,${foot ? 'smoothstep(1.2,2.6,sy)' : '0.'}); }
 #endif`,
      );
    s.fragmentShader =
      'varying vec2 vFoot;uniform float uN;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 { float wy=inverseTransformDirection(normal,viewMatrix).y; float side=1.-smoothstep(.3,.7,abs(wy)); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.56,.24)*(.04+uN)*(exp(-vFoot.x*.75)*vFoot.y*side*1.25+smoothstep(.35,.95,-wy)*.42); }`,
      );
  };
  mat.customProgramCacheKey = () => key + 'up' + foot;
}
// Walls and ceilings that glow softly in lamplight after dark.
function cosy(mat, key) {
  const was = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    was(s);
    s.uniforms.uN = U.night;
    s.fragmentShader =
      'uniform float uN;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance=diffuseColor.rgb*vec3(1.,.60,.27)*(.05+uN*.75);',
      );
  };
  mat.customProgramCacheKey = () => key + 'cosy';
}
function tintEmissive(mat) {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#ifdef USE_COLOR\ntotalEmissiveRadiance*=vColor.rgb;\n#endif\n#if defined(USE_INSTANCING_COLOR)&&!defined(USE_COLOR)\ntotalEmissiveRadiance*=vColor.rgb;\n#endif',
    );
  };
  mat.customProgramCacheKey = () => 'tint';
}
function leafMaterial(renderer, lit = false, photo = null) {
  const n = 256,
    cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d');
  for (let i = 0; i < 120; i++) {
    const a = R() * 7,
      d = Math.sqrt(R()) * n * 0.4,
      x = n / 2 + Math.cos(a) * d,
      y = n / 2 + Math.sin(a) * d,
      v = 150 + R() * 105,
      l = rr(11, 20);
    c.save();
    c.translate(x, y);
    c.rotate(R() * 7);
    c.fillStyle = `rgb(${v},${v},${v * 0.86})`;
    c.beginPath();
    c.moveTo(-l, 0);
    c.quadraticCurveTo(0, -l * 0.62, l, 0);
    c.quadraticCurveTo(0, l * 0.62, -l, 0);
    c.fill();
    c.strokeStyle = 'rgba(60,70,40,.35)';
    c.beginPath();
    c.moveTo(-l, 0);
    c.lineTo(l, 0);
    c.stroke();
    c.restore();
  }
  const t = photo || new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85 }),
    year = !lit,
    sprig = year ? { value: twigs() } : null;
  m.userData.leafy = t;
  if (year) m.sprig = sprig.value;
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time;
    if (year) {
      s.uniforms.uTwig = sprig;
      s.uniforms.uLeaf = { value: t };
    }
    s.vertexShader =
      'uniform float uT;varying float vDeep;varying vec4 vTree;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vDeep=1.;vTree=vec4(0.,0.,1.,0.);
 #ifdef USE_INSTANCING
 // Every tree has its own time and its own colour. Pines and hedges, whose crowns stand upright, keep their leaves.
 { vec2 tq=(modelMatrix*instanceMatrix[3]).xz;vTree=vec4(.5+.5*sin(tq.x*.19+tq.y*.27),.5+.5*sin(tq.x*.23-tq.y*.17+1.3),step(abs(instanceMatrix[1].z)+abs(instanceMatrix[1].x),1e-4),fract(tq.x*3.17+tq.y*1.73)); }
 { vDeep=smoothstep(.12,.52,length(position)+position.y*.22); float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9; transformed+=vec3(sin(uT*1.3+ph+position.y*3.),cos(uT*1.7+ph)*.4,cos(uT*1.1+ph+position.x*3.))*.018; }
 #endif`,
      );
    // Leaves are lit from both sides and let some sun through.
    // Inside a crown it is dark.
    s.fragmentShader =
      'varying float vDeep;varying vec4 vTree;' +
      (year ? 'uniform sampler2D uTwig,uLeaf;float twig=0.;' : '') +
      '\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          year
            ? `
  vec4 leafy=texture2D(uLeaf,vMapUv);float own_=1.-vTree.z,turned=own_*smoothstep(vTree.x*.45,vTree.x*.45+.55,snowK[2].x),gone=own_*clamp(snowK[2].y*1.4-vTree.x*.4,0.,1.);
  if(gone>0.){vec2 cell=floor(vMapUv*7.);if(gone>.999||snH(cell+floor(vTree.w*97.))<gone)leafy.a=0.;
   if(leafy.a<.42){vec4 tw=texture2D(uTwig,vMapUv);tw.a*=step(.55,snH(vec2(floor(vTree.w*531.),7.)));tw.a*=1.+1.4*clamp(length(fwidth(vMapUv))*80.-.5,0.,1.);if(tw.a>=.42){leafy=vec4(tw.rgb,1.);twig=1.;}}}
  diffuseColor*=leafy;float lum_=dot(leafy.rgb,vec3(.33));`
            : '#include <map_fragment>',
        )
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' +
            (year
              ? `
  if(twig>.5)diffuseColor.rgb=leafy.rgb*.80;else{
   vec3 warm_=vTree.y<.5?mix(vec3(.95,.62,.10),vec3(.92,.40,.06),vTree.y*2.):mix(vec3(.92,.40,.06),vec3(.62,.10,.05),vTree.y*2.-1.);diffuseColor.rgb=mix(diffuseColor.rgb,warm_*lum_*(.75+.5*vTree.w),turned*.92);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.78,.22)*lum_,own_*snowK[2].w*.6);
   float fl=own_*snowK[2].z*step(.58,vTree.y);if(fl>0.){float bl=smoothstep(.30,.72,.5+.42*sin(vMapUv.x*21.+vTree.w*9.)*sin(vMapUv.y*17.+1.)+fl*.9-.42);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.98,.60,.72),vec3(1.,.90,.92),vTree.w)*(.30+.72*lum_),bl);}
  }`
              : '') +
            'diffuseColor.rgb*=mix(vec3(.26,.30,.24),vec3(.98,.96,.86),vDeep);',
        )
        .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.12,.03)*' +
            'uDay;' +
            (lit
              ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,.92,.42)*(1.-uDay)*.62+diffuseColor.rgb*vec3(.10,.10,.03);'
              : ''),
        )
        .replace('void main() {', 'uniform float uDay;\nvoid main() {');
    s.uniforms.uDay = U.day;
  };
  m.customProgramCacheKey = () => 'leaf' + lit;
  return m;
}
// Clear glass whose reflections stay strong even though the pane itself is nearly invisible.
function glassMaterial() {
  const m = new THREE.MeshStandardMaterial({
    transparent: true,
    opacity: 0.13,
    roughness: 0.04,
    metalness: 0,
    depthWrite: false,
    envMapIntensity: 1.25,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float sp=max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b)); float al=clamp(opacity+sp*.8,0.,.94); gl_FragColor=vec4((totalDiffuse*opacity+totalSpecular)/max(al,.02),al);`,
    );
  };
  m.customProgramCacheKey = () => 'glass';
  return m;
}
const HASH = 'float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\n';
// Interior mapping: each pane ray-casts into its own furnished room, so upstairs windows have real depth.
function windowMaterial(always = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0, envMapIntensity: always ? 0.55 : 1.2 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uN = U.night;
    s.uniforms.uD = U.day;
    s.vertexShader =
      'varying vec3 vIP;varying vec3 vIV;varying vec2 vIS;varying vec3 vIO;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 #ifdef USE_INSTANCING
 { vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vec3 wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vec3 d=wp-cameraPosition;
   vIV=vec3(dot(d,instanceMatrix[0].xyz)/max(sc.x,.0001),dot(d,instanceMatrix[1].xyz)/max(sc.y,.0001),dot(d,instanceMatrix[2].xyz)/max(sc.z,.0001)); vIP=vec3((position.xy+.5)*sc.xy,0.); vIS=sc.xy; vIO=floor(instanceMatrix[3].xyz*2.+.5); }
 #endif`,
      );
    s.fragmentShader =
      'varying vec3 vIP;varying vec3 vIV;varying vec2 vIS;varying vec3 vIO;uniform float uN;uniform float uD;\n' +
      HASH +
      s.fragmentShader
        .replace(
          '#include <emissivemap_fragment>',
          `{
  vec3 io=floor(vIO+.5),rd=normalize(vIV); rd.z=min(rd.z,-.02); float a=h1(vIO),b=h1(io+7.),c=h1(io+13.),e=h1(io+29.);
  float x0=-.35,x1=vIS.x+.35,y0=-.85,y1=vIS.y+.35,D=4.2+a*2.;
  float tx=((rd.x>0.?x1:x0)-vIP.x)/(abs(rd.x)<.0001?.0001:rd.x),ty=((rd.y>0.?y1:y0)-vIP.y)/(abs(rd.y)<.0001?.0001:rd.y),tz=-D/rd.z; float t=min(tx,min(ty,tz)); vec3 q=vIP+rd*t;
  vec3 wall=mix(vec3(.62,.56,.47),mix(vec3(.42,.52,.52),vec3(.70,.62,.55),b),a); vec3 rc;
  if(t==tz){ rc=wall; vec2 w=vec2((q.x-x0)/(x1-x0),(q.y-y0)/(y1-y0)); if(b>.35&&abs(w.x-.3-c*.4)<.13&&abs(w.y-.62)<.12) rc=mix(vec3(.18,.24,.30),vec3(.75,.48,.30),fract(e*7.+w.x*3.)); if(b<.35&&abs(w.x-.3-c*.4)<.14&&w.y<.70) rc=vec3(.26,.18,.12); }
  else if(t==ty){ rc=rd.y>0.?vec3(.74,.73,.69):mix(vec3(.30,.20,.13),vec3(.30,.31,.33),step(.5,c)); if(rd.y>0.&&abs(q.x-(x0+x1)*.5)<.22&&q.z>-3.4&&q.z<-.9) rc=vec3(1.3+uN*2.); }
  else rc=wall*.78;
  float depth=clamp(1.15+q.z*.13,.3,1.);
  // A furniture layer part-way into the room.
  float tf=(-1.5-c*1.3)/rd.z; if(tf<t){ vec3 f=vIP+rd*tf; float u=(f.x-x0)/(x1-x0); float hgt=y0+.75+.25*step(.5,e); if(u>.12+.3*a&&u<.55+.35*a&&f.y<hgt){rc=mix(vec3(.24,.15,.09),mix(vec3(.18,.25,.33),vec3(.42,.20,.16),e),step(.5,b));depth=.75;} if(e>.62&&abs(u-.3-.3*a)<.05&&f.y<hgt+.55){rc=vec3(.05,.07,.09)+vec3(.10,.22,.36)*uN;} if(c>.66&&length(vec2((u-.86)*(x1-x0),f.y-hgt-.35))<.30) rc=vec3(.10,.22,.07); }
  float lit=${always ? '1.' : 'step(.46,h1(io+41.))'}; vec3 lamp=mix(${always ? 'vec3(1.,.60,.26)' : 'vec3(1.,.74,.42)'},vec3(.86,.92,1.),${always ? '0.' : 'step(.72,b)'})*(.55+.6*c);
  vec3 room=rc*depth*${always ? 'vec3(1.,.80,.56)' : '1.'}*(uD*.30+uN*lit*lamp*${always ? '1.7' : '.85'}+.012);
  float bl=${always ? '0.' : 'h1(io+53.)'}; if(bl>.58){ float cut=vIS.y*(1.-(bl-.58)*1.9); if(vIP.y>cut){ float st=.80+.20*smoothstep(.0,.3,fract(vIP.y*14.)); room=vec3(.72,.68,.60)*st*(uD*.42+uN*lit*lamp*.28+.012); } }
  if(e<.3){ float k=min(vIP.x,vIS.x-vIP.x); if(k<vIS.x*.16) room=mix(vec3(.60,.52,.44),vec3(.36,.42,.44),c)*(.75+.25*sin(vIP.x*46.))*(uD*.40+uN*lit*lamp*${always ? '.9' : '.3'}+.012); }
  float fr=pow(1.-clamp(-rd.z,0.,1.),4.); totalEmissiveRadiance+=room*(1.-fr*.85); diffuseColor.rgb=vec3(.012,.016,.018);
 }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n vec3 io=floor(vIO+.5);normal=normalize(normal+vec3(h1(io+3.)-.5+sin(vIP.y*2.1+io.x)*.12,h1(io+5.)-.5+sin(vIP.x*2.7+io.z)*.12,0.)*.05);',
        );
  };
  m.customProgramCacheKey = () => 'window' + always;
  return m;
}
// The hill: grass where it is flat, layered rock where it is steep. Both lie in world space, so the mesh needs no coordinates.
function groundMaterial(m) {
  const g = new THREE.MeshStandardMaterial({ map: m.grass.map, roughness: 0.96 });
  g.onBeforeCompile = (s) => {
    s.uniforms.tRock = { value: m.rock.map };
    s.vertexShader =
      'varying vec3 vW;varying vec3 vUpN;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vUpN=normal;');
    s.fragmentShader =
      'varying vec3 vW;varying vec3 vUpN;uniform sampler2D tRock;\n' +
      HASH +
      `float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(vec3(i,1.)),h1(vec3(i+vec2(1.,0.),1.)),f.x),mix(h1(vec3(i+vec2(0.,1.),1.)),h1(vec3(i+1.,1.)),f.x),f.y);}\n` +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `{
  vec3 n=normalize(vUpN),a=abs(n);float big=n2(vW.xz*.06),mid=n2(vW.xz*.35);
  vec3 grass=texture2D(map,vW.xz/4.).rgb*mix(vec3(.30,.42,.16),vec3(.52,.50,.24),big)*(.75+.5*mid);grass=mix(grass,grass*vec3(1.25,.62,.72),smoothstep(.62,.86,n2(vW.xz*.11+40.))*.6);
  vec3 r1=a.x>a.z?mix(texture2D(tRock,vW.zy/7.).rgb,texture2D(tRock,vW.zy/19.+.3).rgb,.6):mix(texture2D(tRock,vW.xy/7.).rgb,texture2D(tRock,vW.xy/19.+.3).rgb,.6),r2=texture2D(tRock,vW.xz/7.).rgb;vec3 rock=mix(r1,r2,smoothstep(.75,.95,a.y));
  float band=n2(vec2(vW.y*.30+mid*1.8+big*4.,3.+vW.x*.05+vW.z*.05));rock*=mix(vec3(.40,.36,.36),vec3(.72,.64,.56),band);rock=mix(rock,rock*vec3(.6,.75,.42),smoothstep(.55,.8,n2(vW.xz*.2+vW.y*.1))*.5);
  float k=smoothstep(.70,.86,n.y+(mid-.5)*.16);diffuseColor.rgb*=mix(rock,grass,k);}`,
      );
  };
  g.customProgramCacheKey = () => 'ground';
  return g;
}
// Falling water: streaks running down, thinner towards the sides. Give each fall a plane of its own size with uv from 0 to 1.
function fallsMaterial() {
  const m = new THREE.MeshStandardMaterial({
    color: 0xe6f6fa,
    transparent: true,
    roughness: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time;
    s.vertexShader =
      'varying vec2 vF;varying vec2 vS;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvF=uv;vS=position.xz*2.+position.y*0.;',
      );
    s.fragmentShader =
      'varying vec2 vF;varying vec2 vS;uniform float uT;\n' +
      HASH +
      `float n3(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(vec3(i,2.)),h1(vec3(i+vec2(1.,0.),2.)),f.x),mix(h1(vec3(i+vec2(0.,1.),2.)),h1(vec3(i+1.,2.)),f.x),f.y);}\n` +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `{float t=mod(uT,600.);float a=n3(vec2(vF.x*22.,vF.y*3.+t*2.3)),b=n3(vec2(vF.x*55.+9.,vF.y*6.+t*3.4));float w=a*.6+b*.5;diffuseColor.rgb*=.72+w*.5;diffuseColor.a=clamp(.30+w*.85,0.,.95)*smoothstep(0.,.10,vF.x)*smoothstep(1.,.90,vF.x);}`,
      );
  };
  m.customProgramCacheKey = () => 'falls';
  return m;
}
// ---------- The outside of buildings ----------
// Soft noise that tiles, for stains and faded paint. red: wide patches, green: finer ones, blue: narrow ones, stretched into streaks where they are used.
function stainTexture() {
  const n = 256,
    mk = () => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      return c.getContext('2d', { willReadFrequently: true });
    },
    L = [
      [90, 30, 80],
      [420, 8, 34],
      [900, 3, 13],
    ].map(([count, a, b]) => {
      const c = mk();
      c.fillStyle = '#808080';
      c.fillRect(0, 0, n, n);
      blotch(c, n, count, a, b, ['rgba(255,255,255,.30)', 'rgba(0,0,0,.30)']);
      return c.getImageData(0, 0, n, n).data;
    });
  const c = mk(),
    o = c.createImageData(n, n);
  for (let i = 0; i < o.data.length; i += 4) {
    for (let k = 0; k < 3; k++) o.data[i + k] = L[k][i];
    o.data[i + 3] = 255;
  }
  c.putImageData(o, 0, 0);
  const t = new THREE.CanvasTexture(c.canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// What weather does to a wall. p: metres along the wall and above the street. Used by the detailed walls and by the distant ones, so both look alike.
// A storey is 3.4 m, the lowest 4.35 m: rain washes dirt down from the ledge above each.
const WEATHER = `vec3 weather(vec3 c,vec2 p,sampler2D t,float wet,out float rough){
 vec3 a=texture2D(t,p/41.).rgb,b=texture2D(t,p/9.3+.37).rgb;float s=texture2D(t,vec2(p.x/7.,p.y/90.)).b;
 float grey=dot(c,vec3(.3,.59,.11)),under=fract((p.y-4.58)/3.4);
 c*=.80+.40*a.r;c=mix(c,vec3(grey)*vec3(1.08,1.05,.98),clamp((a.g-.42)*1.1,0.,.30));c*=.90+.20*b.g;
 float run=smoothstep(.50,.74,s)*(.30+.70*under*under)*step(1.,p.y);c*=1.-run*.36;
 float soil=smoothstep(1.7,0.,p.y-.2+(b.r-.5)*2.4);c=mix(c,c*vec3(.50,.46,.40),soil*.62);
 rough=(b.g-.5)*.5+run*.12-wet*.28;return c*(1.-wet*.20);}
`;
// Only the outer face of a wall is weathered: facade() turns every piece so that its own +z looks at the street.
// cells: bricks or blocks, [width, height] in metres, each with a tone of its own, so that the texture never seems to repeat. flat: the inner face is plain plaster.
function outer(
  base,
  tile,
  stains,
  { cells = null, relief = 1, flat = false, rough = 0.88, metal = 0, maps = base } = {},
) {
  const scan = base.defines?.SCAN !== undefined;
  const m = worldUV(
      new THREE.MeshStandardMaterial({
        map: maps.map,
        normalMap: maps.normalMap,
        roughnessMap: maps.roughnessMap || null,
        normalScale: new THREE.Vector2(relief, relief),
        roughness: rough,
        metalness: metal,
      }),
      tile,
    ),
    was = m.onBeforeCompile;
  if (scan) {
    m.defines = { ...m.defines, SCAN: '' };
    cells = null;
  }
  m.onBeforeCompile = (s) => {
    was(s);
    s.uniforms.uStain = { value: stains };
    s.uniforms.uWet = U.wet;
    s.vertexShader =
      'varying vec4 vWall;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vWall=vec4(0.);
 #ifdef USE_INSTANCING
 { vec3 q=(instanceMatrix*vec4(position,1.)).xyz,o=abs(mat3(instanceMatrix)*vec3(0.,0.,1.)); vWall=vec4(o.x>o.z?q.z:q.x,q.y,step(.5,normal.z),0.); ${flat ? 'if(normal.z<.5){vMapUv*=0.;vNormalMapUv*=0.;\n#ifdef USE_ROUGHNESSMAP\nvRoughnessMapUv*=0.;\n#endif\n}' : ''} }
 #endif`,
      );
    s.fragmentShader =
      'varying vec4 vWall;uniform sampler2D uStain;uniform float uWet;\n' +
      HASH +
      WEATHER +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
  float wr=0.;if(vWall.z>.5){${cells ? `vec2 bk=vWall.xy/vec2(${cells[0].toFixed(3)},${cells[1].toFixed(3)});float fine=1.-smoothstep(.25,.8,max(fwidth(bk.x),fwidth(bk.y)));bk.x-=.5*mod(floor(bk.y),2.);float hb=h1(vec3(floor(bk),5.));diffuseColor.rgb*=1.+fine*(mix(.72,1.20,hb)-1.);if(hb>.93)diffuseColor.rgb*=1.-fine*.22;` : ''}
   diffuseColor.rgb=weather(diffuseColor.rgb,vWall.xy,uStain,uWet,wr);}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+wr,.22,1.);',
        );
  };
  const key = 'outer' + tile + (cells || '') + flat + scan;
  m.customProgramCacheKey = () => key;
  return m;
}
// Streets and pavements in the rain: puddles lie where the ground is a little lower, and mirror more than the wet stone between them.
// How much a spot mirrors goes into the alpha of the picture as a negative number, where Post.render() finds it. Opaque surfaces do not use alpha otherwise.
// wear: 'road' or 'pave', what the years have done to it.
function soaked(m, stains, puddles, wear) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    was(s);
    s.uniforms.uStain = { value: stains };
    s.uniforms.uWet = U.wet;
    s.vertexShader =
      'varying vec4 vSoak;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vSoak=vec4(0.);
 #ifdef USE_INSTANCING
 vSoak=vec4((instanceMatrix*vec4(position,1.)).xyz,step(.5,normal.y));vSoak.w*=step(-.5,vSoak.y);
 #endif`,
      );
    s.fragmentShader =
      'varying vec4 vSoak;uniform sampler2D uStain;uniform float uWet;\n' +
      (wear === 'road' ? ROAD : PAVE) +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
  float worn=0.;if(vSoak.w>.5)worn=${wear}Wear(vSoak.xz,diffuseColor.rgb,uStain);
  float wetS=uWet*vSoak.w,pool=0.;if(wetS>.001){float low=texture2D(uStain,vSoak.xz/37.).r*.55+texture2D(uStain,vSoak.zx/11.+.3).g*.45;pool=smoothstep(${puddles},${puddles}+.07,low+(wetS-1.)*.16)*wetS;diffuseColor.rgb*=1.-pool*.45;}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(max(.2,roughnessFactor-worn),.06,pool);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          'vec3 flatN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,flatN,max(pool,wetS*.45)));',
        )
        .replace(
          '#include <opaque_fragment>',
          '#include <opaque_fragment>\nif(wetS>.001&&snowA<.5)gl_FragColor.a=-4.*wetS*mix(.55,1.,pool);',
        );
  };
  m.customProgramCacheKey = () => 'soaked' + puddles + m.userData.tile;
}
function outdoors(m, renderer, scans) {
  const t = (m.stains = stainTexture());
  m.road.userData.tile = scans.road?.tile ?? 6;
  m.pave.userData.tile = scans.pave?.tile ?? 3;
  soaked(m.road, t, '.52', 'road');
  soaked(m.pave, t, '.56', 'pave');
  m.marking = worn(new THREE.MeshStandardMaterial({ roughness: 0.7 }), t);
  // Dressed stone in courses of 40 cm.
  const T = (n, t) => scans[n]?.tile ?? t,
    scan = (n) => scans[n] && scanned(new THREE.MeshStandardMaterial(), scans[n]);
  const block =
    scan('block') ||
    surface(renderer, 512, 1.7, (c, h, n) => {
      noise(c, n, [222, 216, 204], 8);
      noise(h, n, [160, 160, 160], 14);
      blotch(c, n, 60, 8, 60, ['rgba(120,108,90,.10)', 'rgba(255,252,244,.14)']);
      for (let i = 0; i < 300; i++) {
        const x = R() * n,
          y = R() * n;
        h.fillStyle = 'rgba(30,30,30,.4)';
        h.fillRect(x, y, rr(1, 4), rr(0.6, 1.6));
      }
      const s = n / 4;
      for (let j = 0; j < 4; j++)
        for (const [g, st, w] of [
          [c, 'rgba(74,68,58,.62)', 3],
          [h, '#242424', 6],
        ]) {
          g.fillStyle = st;
          g.fillRect(0, j * s, n, w);
          for (let i = 0; i < 2; i++) g.fillRect((i * n) / 2 + ((j % 2) * n) / 4, j * s, w, s);
        }
    });
  const pebbles =
    scan('gravel') ||
    surface(renderer, 256, 2.4, (c, h, n) => {
      noise(c, n, [150, 146, 138], 20);
      noise(h, n, [110, 110, 110], 20);
      for (let i = 0; i < 1500; i++) {
        const x = R() * n,
          y = R() * n,
          r = rr(1, 3.4),
          v = rr(96, 214);
        c.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
        h.fillStyle = `rgba(255,255,255,${rr(0.3, 0.8)})`;
        h.beginPath();
        h.arc(x, y, r * 0.8, 0, 7);
        h.fill();
      }
    });
  m.stucco = outer(m.paint, T('paint', 3), t, { relief: 1.5 });
  m.brickwall = outer(m.brick, T('brick', 1.6), t, { cells: [0.2, 0.08], relief: 1.15 });
  m.limestone = outer(block, T('block', 1.6), t, { cells: [0.8, 0.4], flat: true, rough: 0.8 });
  m.cladding = outer(m.corrugated, T('corrugated', 1.6), t, { rough: 0.55, metal: 0.35 });
  m.ledge = outer(m.concrete, T('concrete', 3), t, { rough: 0.86 });
  m.gravel = scans.gravel
    ? worldUV(pebbles, T('gravel'))
    : worldUV(new THREE.MeshStandardMaterial({ ...pebbles, roughness: 0.97 }), 1.7);
}
// Distant buildings. They have the storeys, the window sizes and the frames that facade() in facade.js would give them, so nothing changes shape when the player comes near.
// win and low: width, height and middle of a window upstairs and on the ground floor (a negative width is taken off the segment). wall: average colour of the detailed wall.
const FAR = {
  stone: {
    win: [1.35, 2.15, 1.925],
    low: [-0.44, 2.75, 1.92],
    frame: 0x3c474b,
    wall: [0.74, 0.7, 0.62],
    seg: 3.5,
    hood: 1,
  },
  loft: {
    win: [1.75, 2.05, 1.875],
    low: [-0.44, 2.75, 1.92],
    frame: 0x24292b,
    wall: [0.6, 0.555, 0.5],
    seg: 3.5,
    hood: 1,
  },
  color: {
    win: [1.45, 1.85, 1.775],
    low: [-0.44, 2.75, 1.92],
    frame: 0xf1ede2,
    wall: [0.8, 0.78, 0.73],
    seg: 3.5,
    hood: 0.4,
  },
  garden: {
    win: [1.55, 1.5, 1.6],
    low: [1.9, 1.65, 1.75],
    frame: 0xf1ede2,
    wall: [0.8, 0.78, 0.73],
    seg: 3.5,
    hood: 0,
  },
  industrial: {
    win: [2.7, 1.45, 1.575],
    low: [-0.44, 1.5, 2.55],
    frame: 0x24292b,
    wall: [0.62, 0.63, 0.61],
    seg: 3.5,
    hood: 0,
    ribs: 1,
  },
  glass: {
    win: [-0.12, 2.78, 1.88],
    low: [-0.44, 2.75, 1.92],
    frame: 0x2c3a42,
    wall: [0.8, 0.82, 0.82],
    seg: 3.1,
    hood: 0,
  },
};
function farMaterial(style, stains) {
  const S = FAR[style],
    f = C(S.frame),
    v = (a) => `vec${a.length}(${a.map((x) => x.toFixed(4)).join()})`,
    m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uN = U.night;
    s.uniforms.uWet = U.wet;
    s.uniforms.uStain = { value: stains };
    s.vertexShader =
      'varying vec4 vF;varying vec2 vG;varying vec3 vIO;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vF=vec4(0.);vG=vec2(0.);vIO=vec3(0.);
 #ifdef USE_INSTANCING
 { vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),q=(instanceMatrix*vec4(position,1.)).xyz,an=abs(normal); float ww=an.x>.5?sc.z:sc.x,n=max(3.,floor(ww/${S.seg.toFixed(2)}+.5));
  float foot=instanceMatrix[3].y-sc.y*.5; vF=vec4(((an.x>.5?position.z:position.x)+.5)*n,(position.y+.5)*sc.y+(foot>1.?.95:0.),ww/n,step(foot,1.)); vG=vec2(an.x>.5?q.z:q.x,1.-step(.5,an.y)); vIO=floor(instanceMatrix[3].xyz)+floor(normal*3.); }
 #endif`,
      );
    s.fragmentShader =
      'varying vec4 vF;varying vec2 vG;varying vec3 vIO;uniform float uN;uniform float uWet;uniform sampler2D uStain;\n' +
      HASH +
      WEATHER +
      `
 float inside(vec2 p,vec2 half_,vec2 w){vec2 d=smoothstep(-w,w,half_-abs(p));return d.x*d.y;}\n` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  float g=0.,wr=0.,cell=0.;if(vG.y>.5){
   float up=step(4.35,vF.y),st=vF.w>.5?(up>.5?1.+floor((vF.y-4.35)/3.4):0.):1.+floor((vF.y-.95)/3.4),y=st>.5?mod(vF.y-(vF.w>.5?4.35:.95),3.4):vF.y;
   vec3 o=st>.5?${v(S.win)}:${v(S.low)};float ww=o.x<0.?vF.z+o.x:min(o.x,vF.z-.7);vec2 p=vec2((fract(vF.x)-.5)*vF.z,y-o.z),h=vec2(ww,o.y)*.5,w=vec2(fwidth(vF.x)*vF.z,fwidth(vF.y))*.6+.004;w=min(w,vec2(.5));
   diffuseColor.rgb*=${v(S.wall)};${S.ribs ? 'diffuseColor.rgb*=1.+.16*sin(vG.x*31.4)*(1.-smoothstep(.02,.10,w.x));' : ''}
   diffuseColor.rgb=weather(diffuseColor.rgb,vec2(vG.x,vF.y+.13),uStain,uWet,wr);
   ${S.hood ? `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35,${S.hood.toFixed(1)}*step(.5,st)*inside(p-vec2(0.,h.y+.12),vec2(h.x+.15,.11),w));` : ''}
   diffuseColor.rgb*=1.-.45*inside(p-vec2(0.,-h.y-.14),vec2(h.x+.1,.06),w);
   float open=inside(p,h,w),pane=inside(p,h-.085,w);pane*=1.-(1.-smoothstep(.02,.03+w.x,abs(p.x)))*${style === 'glass' ? '.8' : 'step(1.5,h.x*2.)*.8'};${style === 'glass' ? '' : 'pane*=1.-(1.-smoothstep(.02,.03+w.y,abs(p.y-(st>.5?.12:h.y*.54))))*.8;'}
   vec3 io=floor(vIO+.5);cell=h1(vec3(floor(vF.x),st,io.x+io.z*3.)+io);vec3 inner=mix(vec3(.10,.115,.125),vec3(.38,.37,.34),cell)${style === 'glass' ? '*.85' : ''};if(cell>.62&&st>.5&&p.y>h.y*(1.6-cell*1.7))inner=vec3(.56,.53,.47);
   inner*=1.-.5*smoothstep(h.y-.4,h.y,p.y);diffuseColor.rgb=mix(diffuseColor.rgb,${v([f.r, f.g, f.b])},open);diffuseColor.rgb=mix(diffuseColor.rgb,inner,pane);g=pane;
  }else diffuseColor.rgb=vec3(.27,.26,.25);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=mix(clamp(roughness+wr,.3,1.),.07+cell*.12,g);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=normalize(normal+g*.07*vec3(cell-.5,fract(cell*7.)-.5,0.));',
        )
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance+=g*step(.54,cell)*uN*mix(vec3(1.,.70,.36),vec3(.80,.90,1.),step(.86,cell))*(.12+cell*cell*.55);',
        );
  };
  m.customProgramCacheKey = () => 'far' + style;
  return m;
}

// ---------- Sky and time of day ----------
const C = (h) => new THREE.Color(h);
//        hour  zenith    horizon   fog       sun      sunI hemi env  exposure night
const KEYS = [
  [0, 0x070d1f, 0x1b2740, 0x141c2c, 0x9db4e6, 0.55, 0.3, 0.55, 1.25, 1],
  [4.8, 0x0a1228, 0x26304a, 0x1a2336, 0x9db4e6, 0.5, 0.3, 0.55, 1.25, 1],
  [6, 0x3b5a8c, 0xf0a878, 0x9a8a90, 0xffa468, 1.4, 0.4, 0.8, 1.12, 0.5],
  [7.5, 0x3f7fbe, 0xf2d3ae, 0xc6c0b6, 0xffcf9c, 3.1, 0.5, 0.95, 1.0, 0],
  [10, 0x2f78c2, 0xc4dcea, 0xbccbd2, 0xfff0d8, 4.1, 0.55, 1, 0.94, 0],
  [15, 0x2f78c2, 0xc6dbe4, 0xbfcaca, 0xffeccd, 4.0, 0.55, 1, 0.95, 0],
  [17.6, 0x426fae, 0xf6c690, 0xc7ac96, 0xffbe80, 3.3, 0.48, 0.95, 1.02, 0],
  [19, 0x3a4680, 0xff8d54, 0x9c7470, 0xff8648, 1.7, 0.4, 0.8, 1.12, 0.45],
  [20.2, 0x121b3c, 0x59466a, 0x342f48, 0x9db4e6, 0.35, 0.32, 0.6, 1.22, 0.95],
  [24, 0x070d1f, 0x1b2740, 0x141c2c, 0x9db4e6, 0.55, 0.3, 0.55, 1.25, 1],
].map((k) => ({
  h: k[0],
  zen: C(k[1]),
  hor: C(k[2]),
  fog: C(k[3]),
  sun: C(k[4]),
  sunI: k[5],
  hemi: k[6],
  env: k[7],
  exp: k[8],
  night: k[9],
}));
const SKY_V =
  'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_F = `varying vec3 vP;uniform float time,rain,night,estate,city,eye,fury,flash;uniform vec3 haze;uniform sampler2D clouds;uniform vec3 zen,hor,sunDir,sunCol,ground;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*3.);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
void main(){vec3 d=normalize(vP);float h=max(0.,d.y);float g=dot(zen,vec3(.33)),g2=dot(hor,vec3(.33));vec3 z=mix(zen,vec3(g*.9),rain*.75),o=mix(hor,vec3(g2*.55),rain*.8);vec3 c=mix(o,z,pow(h,.45));float s=max(0.,dot(d,sunDir));
c+=sunCol*(pow(s,6.)*.10+pow(s,60.)*.30)*(1.-rain*.85); c+=sunCol*smoothstep(.9996,.9998,s)*mix(14.,3.,night)*(1.-rain);
// Seen from the embassy's hill only: two moons over the valley.
if(estate>.01){vec3 md=normalize(vec3(-.50,.27,.86)),rt=normalize(cross(md,vec3(0.,1.,0.))),up=cross(rt,md);vec2 q=vec2(dot(d,rt),dot(d,up))/.165;float f=step(0.,dot(d,md))*estate*(1.-rain);
for(int i=0;i<2;i++){vec2 e=i==0?q:(q-vec2(-.60,.32))/.19;float l=length(e);if(l<1.){vec3 n=vec3(e,sqrt(1.-l*l));vec3 L=normalize(vec3(dot(sunDir,rt),dot(sunDir,up)+.35,.75));float cr=fbm(e*(i==0?2.6:1.6)+vec2(4.+float(i)*7.,1.));vec3 mc=mix(vec3(.62,.54,.66),vec3(.98,.90,.92),cr)*(.35+.75*max(0.,dot(n,L)));mc*=mix(1.,.45,night);c=mix(c,mix(o*.5+mc*.62,mc,.45),f*smoothstep(1.,.965,l)*(i==0?smoothstep(-.02,.30,h)*.80:.9));}}}
float cl;
#ifdef PHOTO
// Photographed clouds, lit for this hour: where the picture is bright they get sunlight, where it is dark the colour of the sky.
{float el=asin(clamp(d.y,0.,1.))/1.5708;vec2 q=texture2D(clouds,vec2(atan(d.z,d.x)/6.2832+time*.00035,el)).rg;float day=1.-night;
cl=q.r*smoothstep(0.,.05,h)*(1.-rain);vec3 dark=mix(z,o,.45)*mix(.75,.62,day)+sunCol*.05,lit_=sunCol*mix(.10,.98,day)+o*.28;
vec3 cc=mix(dark,lit_,smoothstep(.18,.95,q.g))*(1.+.55*pow(s,8.)*day);c=mix(c,cc,cl*.96);
if(rain>.01){vec2 p=d.xz/(h+.22)*1.1+vec2(time*.010,time*.004);float n=fbm(p),n2=fbm(p*2.3+n);c=mix(c,vec3(g2*.5)*vec3(.94,.97,1.)*(.62+.75*mix(n,n2,.45))*(1.-fury*.62*smoothstep(.25,.75,n2+.12))+vec3(.75,.82,1.)*flash*(.25+1.1*n*n2),rain*smoothstep(0.,.12,h)*.92);cl=max(cl,rain);}}
#else
vec2 p=d.xz/(h+.16)*1.5+vec2(time*.006,time*.002);float n=fbm(p),n2=fbm(p+sunDir.xz*.22);float cov=mix(.50,.30,rain);cl=smoothstep(cov,cov+.24,n)*smoothstep(.0,.16,h);float li=clamp(.62+(n-n2)*2.6,.15,1.25);vec3 cc=(sunCol*.55*(1.-night*.8)+o*.55)*li;cc=mix(cc,vec3(g2*.45),rain*.9);c=mix(c,cc,cl*.88);
#endif
if(night>.3){vec2 sp=d.xz/(h+.3)*130.;float st=hash(floor(sp));c+=vec3(.75,.85,1.)*step(.9965,st)*(1.-cl)*night*.8*smoothstep(.05,.3,h)*(1.-smoothstep(.1,.45,length(fract(sp)-.5)));}
// Far ranges to the west, south and east. The north is the city.
if(estate>.01){float az=atan(d.x,d.z),land=smoothstep(2.35,1.6,abs(az))*estate;for(int i=0;i<3;i++){float k=float(i),x=az*(5.+k*3.)+k*17.;float r=(.150-k*.034)*(.35+.9*fbm(vec2(x,k)))+.09*pow(noise(vec2(x*2.7+3.,k)),5.);vec3 mc=mix(o,mix(vec3(.30,.20,.34),vec3(.16,.13,.17),k*.5)*(dot(o,vec3(.45))+.03),.42+k*.17);c=mix(c,mc,land*smoothstep(r+.002,r-.002,d.y));}}
if(d.y<0.)c=mix(mix(o,ground,smoothstep(0.,-.10,d.y)),mix(o,vec3(.16,.13,.17)*(dot(o,vec3(.45))+.03),.76),estate*smoothstep(2.35,1.6,abs(atan(d.x,d.z))));
// The rest of the city: rows of towers behind the last blocks, each paler than the one in front, and haze that takes the place of the edge of the world.
if(city>.01){float az=atan(d.x,-d.z),west=estate*smoothstep(1.35,2.1,abs(az)),k=city*(1.-west),y=d.y+eye;vec3 hz=haze*(1.+.25*night);
c=mix(c,hz,k*smoothstep(.13,-.01,y)*mix(.75,1.,rain));
for(int i=0;i<3;i++){float f=float(i),n=88.-f*22.,x=az*n/6.2832*3.+f*17.3,id=floor(x),u=fract(x),r=hash(vec2(id,f+3.)),mass=noise(vec2(az*2.2+f*5.,f*3.+1.));
float tall=(.018+.055*mass*mass*(.35+r)+.03*step(.88,r)*mass)*(1.-f*-.14),wide=.36+.16*hash(vec2(id,f+9.)),e=fwidth(d.y)+.0006,stepd=step(.6,r)*step(wide*.6,abs(u-.5))*tall*.22;
float in_=smoothstep(wide+.02,wide-.02,abs(u-.5))*smoothstep(tall-stepd+e,tall-stepd-e,y);in_=max(in_,smoothstep(.012+e,.012-e,y));in_*=smoothstep(-.012,.012,y);
vec3 wall=mix(hz*.62,hz,.42+(2.-f)*.17)+sunCol*.03*(1.-night);
vec2 w=vec2(u*7.,y*330.),wi=floor(w);float lit=step(.70,hash(wi+id*7.+f*31.))*step(.2,fract(w.x))*step(.35,fract(w.y));wall+=vec3(1.,.72,.40)*lit*night*(.10+.10*f)*step(.012,y);
c=mix(c,wall,in_*k*(1.-rain*.8));}
c=mix(c,hz,k*smoothstep(.006,-.012,y));}
gl_FragColor=vec4(c,1.);}`;
export class Atmosphere {
  constructor(renderer, scene, scans = {}) {
    this.scene = scene;
    this.renderer = renderer;
    this.state = {};
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      defines: scans.clouds ? { PHOTO: '' } : {},
      uniforms: {
        haze: { value: C(0) },
        city: { value: 1 },
        eye: { value: 0 },
        clouds: { value: scans.clouds || null },
        time: U.time,
        rain: { value: 0 },
        fury: { value: 0 },
        flash: { value: 0 },
        estate: { value: 0 },
        night: U.night,
        zen: { value: C(0) },
        hor: { value: C(0) },
        sunDir: { value: new THREE.Vector3(0, 1, 0) },
        sunCol: { value: C(0xffffff) },
        ground: { value: C(0x565450) },
      },
      vertexShader: SKY_V,
      fragmentShader: SKY_F,
    });
    const g = new THREE.SphereGeometry(390, 32, 20);
    this.sky = new THREE.Mesh(g, this.mat);
    this.sky.renderOrder = -100;
    this.sky.userData.eye = true;
    this.sky.frustumCulled = false;
    scene.add(this.sky);
    this.envScene = new THREE.Scene();
    this.envScene.add(new THREE.Mesh(g, this.mat));
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.lastEnv = -99;
    this.rain = 0;
    this.low = 0;
    this.white = 0; // low: how low the sun stands in winter; white: snow in the air, both 0 to 1
  }
  // Blend the two nearest keyframes, then aim the sun (or the moon after dusk).
  // raining: how far the clouds have closed, 0 to 1; fury: a thunderstorm, 0 to 1; flash: lightning; foggy: how thick the fog is, 0 to 1.
  // estate: how much of the embassy's hill the player is in, 0 to 1. The air is clearer there.
  update(hour, raining, lights, indoors = 0, estate = 0, fury = 0, flash = 0, foggy = 0) {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
    const a = KEYS[i],
      b = KEYS[i + 1],
      t = (hour - a.h) / (b.h - a.h),
      mix = (x, y) => x + (y - x) * t,
      u = this.mat.uniforms,
      W = raining,
      s = this.state;
    u.zen.value.lerpColors(a.zen, b.zen, t);
    u.hor.value.lerpColors(a.hor, b.hor, t);
    u.sunCol.value.lerpColors(a.sun, b.sun, t);
    u.rain.value = W;
    u.fury.value = fury;
    u.flash.value = flash;
    const night = mix(a.night, b.night);
    U.night.value = Math.max(night, W * 0.22);
    U.day.value = 1 - night * 0.97;
    U.wet.value = W;
    U.rain.value = W;
    u.city.value = 1;
    u.ground.value.set(0x5a5852).multiplyScalar(0.06 + 0.9 * U.day.value * (1 - W * 0.4));
    const up = hour > 5.6 && hour < 19.7,
      an = ((hour - 5.6) / 14.1) * Math.PI;
    if (up)
      u.sunDir.value.set(Math.cos(an), Math.max(0.05, Math.sin(an) * 0.92 * (1 - 0.42 * this.low)), 0.46).normalize();
    else u.sunDir.value.set(-0.42, 0.72, 0.5).normalize();
    this.scene.fog.color.lerpColors(a.fog, b.fog, t);
    if (W)
      this.scene.fog.color
        .lerp(C(0x6f7a80).multiplyScalar(0.12 + U.day.value * 0.8), 0.75 * W)
        .multiplyScalar(1 - 0.35 * fury);
    if (this.white) this.scene.fog.color.lerp(C(0xb4bfca).multiplyScalar(0.06 + U.day.value * 0.92), 0.7 * this.white);
    const clear = 0.004 - 0.0015 * estate;
    this.scene.fog.density = clear + (0.0088 + 0.003 * fury - clear) * W + foggy * 0.019 * (1 - 0.4 * estate);
    u.estate.value = estate;
    u.haze.value.copy(this.scene.fog.color);
    lights.sun.color.copy(u.sunCol.value);
    lights.sun.intensity = mix(a.sunI, b.sunI) * (1 - 0.78 * W);
    lights.hemi.intensity =
      (mix(a.hemi, b.hemi) + 0.35 + night * 0.35) * (1 - 0.05 * W) * (1 - 0.3 * fury) + flash * 2.2;
    lights.hemi.color
      .copy(u.zen.value)
      .lerp(C(0xffffff), 0.72)
      .lerp(C(0xfff0dc), indoors * 0.85);
    lights.hemi.intensity *= 1 + indoors * (0.9 + night * 0.5);
    this.scene.environmentIntensity =
      mix(a.env, b.env) * 0.8 * (1 - indoors * 0.55) * (1 - 0.25 * fury) + flash * 0.8 * (1 - indoors * 0.6);
    s.exposure = mix(a.exp, b.exp) * (1.22 + 0.08 * W) * (1 - night * 0.38);
    s.night = night;
    if (
      !flash &&
      (Math.abs(hour - this.lastEnv) > 0.3 ||
        Math.abs(W - this.rain) > 0.24 ||
        (W !== this.rain && (W === 0 || W === 1)))
    ) {
      this.lastEnv = hour;
      this.rain = W;
      const old = this.rt;
      this.rt = this.pmrem.fromScene(this.envScene, 0.01, 0.1, 800);
      this.scene.environment = this.rt.texture;
      old?.dispose();
    }
    return s;
  }
}

// ---------- Post-processing ----------
const FS_V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.q = new THREE.Mesh(tri);
    this.q.frustumCulled = false;
    this.scene.add(this.q);
    const mk = (f, u, o = {}) =>
      new THREE.ShaderMaterial({
        vertexShader: FS_V,
        fragmentShader: f,
        uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])),
        depthTest: false,
        depthWrite: false,
        ...o,
      });
    this.ao = mk(
      `varying vec2 vUv;uniform sampler2D tD;uniform mat4 iP,P;uniform vec2 px;
  vec3 vp(vec2 u){u=(floor(u/px+.25)+.5)*px;float z=texture2D(tD,u).r;vec4 p=iP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
  void main(){vec3 p=vp(vUv);if(p.z<-130.){gl_FragColor=vec4(1.);return;}
  vec3 a=vp(vUv+vec2(px.x,0.))-p,b=p-vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y))-p,d=p-vp(vUv-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  vec2 tp=mod(floor(gl_FragCoord.xy),4.);float rot=fract((tp.x*5.+tp.y*7.+mod(tp.x*tp.y,3.)*2.)/16.)*6.2832,occ=0.;
  // Every other sample looks further: small gaps under things, and the gloom at the foot of walls.
  for(int i=0;i<16;i++){bool wide=i%2==1;float R=wide?2.6:.6;float sr=min(R*P[1][1]*.5/-p.z,wide?.22:.10),fi=(float(i)+.5)/16.;float an=rot+float(i)*2.39996;vec2 o=vec2(cos(an)*P[0][0]/P[1][1],sin(an))*sr*sqrt(fi);vec2 su=vUv+o;if(su.x<0.||su.y<0.||su.x>1.||su.y>1.)continue;vec3 v=vp(su)-p;float l=length(v);occ+=max(0.,dot(n,v)/max(l,.001)-.10)*smoothstep(R*1.8,R*.3,l);}
  float ao=clamp(1.-occ/16.*2.7,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(50.,120.,-p.z)),-p.z,0.,1.);}`,
      { tD: null, iP: new THREE.Matrix4(), P: new THREE.Matrix4(), px: new THREE.Vector2() },
    );
    this.blur = mk(
      `varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,vUv);float s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec4 q=texture2D(t,vUv+(vec2(x,y)+.5)*px);float k=exp(-abs(q.g-c.g)*4./max(.4,c.g*.08));s+=q.r*k;w+=k;}gl_FragColor=vec4(w>.01?s/w:c.r,c.g,0.,1.);}`,
      { t: null, px: new THREE.Vector2() },
    );
    this.down = mk(
      `varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 s=texture2D(t,vUv).rgb*4.;s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;s/=8.;if(first>.5){s=min(s,vec3(12.));float l=max(s.r,max(s.g,s.b));s*=smoothstep(.9,2.2,l);}gl_FragColor=vec4(s,1.);}`,
      { t: null, px: new THREE.Vector2(), first: 0 },
    );
    this.up = mk(
      `varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,vUv+px*vec2(1.,1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv-px).rgb;gl_FragColor=vec4(s*.25,1.);}`,
      { t: null, px: new THREE.Vector2() },
      { blending: THREE.AdditiveBlending, transparent: true },
    );
    this.final = mk(
      `varying vec2 vUv;uniform sampler2D t,tA,tB,tM,tS,tL,tH;uniform float lit;uniform vec3 ray;uniform vec2 mp,px;uniform float exposure,useAO,bloom,time,wet,rush;${HAZE}
  // AgX: like film, bright colours fade to white instead of turning into flat paint. Then a little contrast and colour back (the 'look').
  vec3 agx(vec3 v){v*=exposure*1.72;v=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956)*v;v=mat3(.856627,.137319,.111898,.0951212,.761242,.0767994,.0482516,.101439,.811302)*v;
  v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;
  v=pow(max(v,0.),vec3(1.42));float lm=dot(v,vec3(.2126,.7152,.0722));v=max(vec3(0.),mix(vec3(lm),v,mix(.72,1.24,smoothstep(.02,.30,lm))));
  v=mat3(1.1271006,-.1413298,-.1413298,-.1106066,1.1578237,-.1106066,-.0164939,-.0164939,1.2519364)*v;v=pow(max(v,0.),vec3(2.2));return clamp(mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187)*v,0.,1.);}
  void main(){vec3 c=texture2D(t,vUv).rgb;
  // A touch of sharpness, less where the picture already has hard edges.
  if(useAO>.5&&rush<.01){vec3 n=texture2D(t,vUv+vec2(0.,px.y)).rgb,s=texture2D(t,vUv-vec2(0.,px.y)).rgb,e=texture2D(t,vUv+vec2(px.x,0.)).rgb,w=texture2D(t,vUv-vec2(px.x,0.)).rgb,lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c*4.-n-s-e-w)*.16,lo*.92,hi*1.08);}
  // Speed: the edges of the picture stream outwards, the road ahead stays sharp.
  if(rush>.01){vec2 o=vUv-vec2(.5,.46);float e=smoothstep(.16,.62,length(o))*rush;if(e>.002){vec3 a=c;for(int i=1;i<7;i++)a+=texture2D(t,vUv-o*e*.045*float(i)/6.).rgb;c=a/7.;}}
  // Lamps after dark. What shines by itself does not get any brighter.
  if(lit>.01){vec3 L=texture2D(tL,vUv).rgb;c*=1.+L*(1.-smoothstep(.5,1.6,max(c.r,max(c.g,c.b))));}
  if(useAO>.5){float ao=texture2D(tA,vUv).r;float lum=dot(c,vec3(.3,.6,.1));ao=mix(ao,1.,smoothstep(1.4,4.,lum));vec3 al=clamp(c/(max(c.r,max(c.g,c.b))+.02),0.,1.);c*=mix(mix(vec3(.07,.075,.09),al*.35,.5),vec3(1.),ao);}if(wet>.01){vec4 m=texture2D(tM,vUv)*.3+(texture2D(tM,vUv+vec2(0.,mp.y))+texture2D(tM,vUv-vec2(0.,mp.y)))*.2+(texture2D(tM,vUv+vec2(0.,mp.y*2.5))+texture2D(tM,vUv-vec2(0.,mp.y*2.5)))*.15;m*=clamp(-texture2D(t,vUv).a*8.,0.,1.);c=c*(1.-m.a)+m.rgb;}
  if(haze_.x+haze_.y>.01)c=airy(c,vUv,time);
  if(lit>.01)c+=(texture2D(tH,vUv+px*vec2(3.,1.)).rgb+texture2D(tH,vUv+px*vec2(-1.,3.)).rgb+texture2D(tH,vUv+px*vec2(-3.,-1.)).rgb+texture2D(tH,vUv+px*vec2(1.,-3.)).rgb)*.25;
  c+=texture2D(tB,vUv).rgb*bloom;if(ray.r+ray.g+ray.b>.001)c+=texture2D(tS,vUv).rgb*ray;c=agx(c);
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.96);vec2 q=vUv-.5;c*=1.-dot(q,q)*.34;c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(vUv+fract(time*.731),vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
      {
        t: null,
        tA: null,
        tB: null,
        tM: null,
        tS: null,
        tL: null,
        tH: null,
        lit: 0,
        ray: new THREE.Vector3(),
        mp: new THREE.Vector2(),
        px: new THREE.Vector2(),
        wet: 0,
        rush: 0,
        exposure: 1,
        useAO: 1,
        bloom: 0.14,
        time: 0,
        tD: null,
        hP: new THREE.Matrix4(),
        hV: new THREE.Matrix3(),
        hEye: new THREE.Vector3(),
        hSun: new THREE.Vector3(),
        hLight: new THREE.Vector3(),
        hAir: new THREE.Vector3(),
        haze_: new THREE.Vector2(),
      },
    );
    // Wet streets mirror what is on the screen: from every wet spot a ray is followed over the depth picture. The ground is level, so its normal is known.
    this.mirror = mk(
      `varying vec2 vUv;uniform sampler2D t,tD;uniform mat4 iP,P,iV;uniform vec3 up;uniform vec2 px;uniform float time,rain;
  float n1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*3.);}
  vec3 vp(vec2 u){vec4 p=iP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}
  // Rings where drops fall, one in every square of 40 cm.
  vec2 drops(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float r=n1(i),a=fract(time*(.9+r*.5)+r*7.),l=length(f),w=smoothstep(.10,0.,abs(l-a*.45))*(1.-a);return f/max(l,.02)*w;}
  void main(){float wa=texture2D(t,vUv).a,sea=step(wa,-6.),w=mix(clamp(-wa*.25,0.,1.),clamp(-wa*.25-2.,0.,1.),sea);if(w<.02){gl_FragColor=vec4(0.);return;}
  vec3 p=vp(vUv);float far=-p.z;if(far>mix(95.,240.,sea)){gl_FragColor=vec4(0.);return;}vec3 v=normalize(p),q=(iV*vec4(p,1.)).xyz;
  vec2 bend=(vec2(sin(q.x*3.1+time*1.3)+sin(q.z*5.3-time),cos(q.z*3.7+time*1.1)+cos(q.x*4.9+time*.8))*.0022+drops(q.xz*2.5)*.09*rain+drops(q.xz*2.1+4.7)*.07*rain)*smoothstep(40.,4.,far);
  // Waves on rivers and pools: longer and higher than in a puddle, so that what they mirror sways.
  if(sea>.5)bend=bend*2.+(vec2(sin(q.x*.9+q.z*.5+time*1.1)+.7*sin(q.x*2.3-q.z*1.7-time*1.7),sin(q.z*1.1-q.x*.4+time*.9)+.7*sin(q.z*2.7+q.x*1.3+time*1.9)))*.011*smoothstep(170.,10.,far);
  vec3 n=normalize(up+mat3(transpose(mat3(iV)))*vec3(bend.x,0.,bend.y)),d=reflect(v,n);float cosv=max(0.,-dot(v,up)),fresnel=mix(.12+.88*pow(1.-cosv,2.4),.05+.95*pow(1.-cosv,4.5),sea);
  float jit=n1(gl_FragCoord.xy+floor(time*0.)),s=.25+far*.012,k=s*(.4+jit*.6),was=0.;vec2 hit=vec2(-1.);
  for(int i=0;i<26;i++){vec3 r=p+d*k;if(r.z>-.1)break;vec4 c=P*vec4(r,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;float z=vp(u).z,gap=z-r.z;
   if(gap>.02&&gap<.5+(k-was)*1.4&&texture2D(tD,u).r<.99999){float a=was,b=k;for(int j=0;j<5;j++){float m=(a+b)*.5;vec4 e=P*vec4(p+d*m,1.);vec2 g=e.xy/e.w*.5+.5;if(vp(g).z>(p+d*m).z){b=m;hit=g;}else a=m;}if(hit.x<0.)hit=u;break;}
   was=k;s*=1.2;k+=s;}
  if(hit.x<0.){gl_FragColor=vec4(0.);return;}vec4 c=texture2D(t,hit);vec2 e=smoothstep(vec2(0.),vec2(.08),hit)*smoothstep(vec2(1.),vec2(.92),hit);float a=w*fresnel*e.x*e.y*smoothstep(mix(95.,240.,sea),mix(60.,170.,sea),far)*step(-.5,c.a);gl_FragColor=vec4(min(c.rgb,vec3(7.))*a,a);}`,
      {
        t: null,
        tD: null,
        iP: new THREE.Matrix4(),
        P: new THREE.Matrix4(),
        iV: new THREE.Matrix4(),
        up: new THREE.Vector3(),
        px: new THREE.Vector2(),
        time: 0,
        rain: 0,
      },
    );
    // Light that streams past buildings and trees: the bright sky around the sun, smeared away from it.
    this.shafts = mk(
      `varying vec2 vUv;uniform sampler2D t,tD;uniform vec2 sun;uniform float wide;void main(){vec2 st=(sun-vUv)/20.*.85,u=vUv+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 s=vec3(0.);float k=1.;
  for(int i=0;i<20;i++){if(u.x>=0.&&u.y>=0.&&u.x<=1.&&u.y<=1.){vec2 d=(u-sun)*vec2(wide,1.);float g=exp(-dot(d,d)*7.);if(texture2D(tD,u).r>.99999)s+=min(texture2D(t,u).rgb,vec3(3.))*g*k;}k*=.955;u+=st;}gl_FragColor=vec4(s/20.,1.);}`,
      { t: null, tD: null, sun: new THREE.Vector2(), wide: 1 },
    );
    this.quality = 'auto';
    this.levels = [];
    this.lights = new NightLights();
  }
  setSize() {
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()),
      w = s.x,
      h = s.y,
      low = this.quality === 'low';
    if (this.w === w && this.h === h && this.low === low) return;
    this.w = w;
    this.h = h;
    this.low = low;
    this.main?.dispose();
    this.m?.dispose();
    this.s?.dispose();
    this.a?.dispose();
    this.b?.dispose();
    this.levels.forEach((l) => l.dispose());
    const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false };
    this.main = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: low ? 0 : 4,
      depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType),
    });
    const aw = Math.ceil(w / 2),
      ah = Math.ceil(h / 2);
    this.a = new THREE.WebGLRenderTarget(aw, ah, o);
    this.b = new THREE.WebGLRenderTarget(aw, ah, o);
    this.m = new THREE.WebGLRenderTarget(low ? 2 : aw, low ? 2 : ah, o);
    this.s = new THREE.WebGLRenderTarget(low ? 2 : Math.ceil(w / 4), low ? 2 : Math.ceil(h / 4), o);
    this.levels = [];
    for (let i = 1; i <= 5; i++)
      this.levels.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), o));
  }
  pass(m, target) {
    this.q.material = m;
    this.r.setRenderTarget(target);
    this.r.render(this.scene, this.cam);
  }
  // fx: wet (0 to 1) and rain for the streets, water (whether a river or pool may be in view), sun (direction), light (its colour) and shafts (0 to 1), rush (0 to 1, how much speed blurs the edges), lights (from choose()) and lit (how strong they are), haze ([mist, glow], see haze.js) and air (the colour of the fog).
  render(scene, camera, exposure, time, fx = {}) {
    bend.enter(scene, camera);
    try {
      this.picture(scene, camera, exposure, time, fx);
    } finally {
      bend.leave();
    }
  }
  picture(scene, camera, exposure, time, fx) {
    this.setSize();
    const r = this.r;
    r.setRenderTarget(this.main);
    r.render(scene, camera);
    const auto = r.shadowMap.needsUpdate;
    const ac = r.autoClear;
    r.autoClear = false;
    const f = this.final.uniforms;
    f.useAO.value = this.low ? 0 : 1;
    if (!this.low) {
      const u = this.ao.uniforms;
      u.tD.value = this.main.depthTexture;
      u.P.value.copy(camera.projectionMatrix);
      u.iP.value.copy(camera.projectionMatrixInverse);
      u.px.value.set(1 / this.w, 1 / this.h);
      this.pass(this.ao, this.a);
      this.blur.uniforms.t.value = this.a.texture;
      this.blur.uniforms.px.value.set(1 / this.a.width, 1 / this.a.height);
      this.pass(this.blur, this.b);
      f.tA.value = this.b.texture;
    }
    f.lit.value =
      !this.low &&
      this.lights.render(r, this.main.depthTexture, camera, this.w, this.h, fx.lights || [], fx.lit || 0, fx.wet || 0)
        ? 1
        : 0;
    f.tL.value = this.lights.tL?.texture || null;
    f.tH.value = this.lights.tH?.texture || null;
    const wet = this.low ? 0 : Math.max(fx.wet || 0, fx.water ? 1 : 0);
    f.wet.value = wet;
    f.rush.value = this.low ? 0 : fx.rush || 0;
    if (wet > 0.01) {
      const u = this.mirror.uniforms;
      u.t.value = this.main.texture;
      u.tD.value = this.main.depthTexture;
      u.P.value.copy(camera.projectionMatrix);
      u.iP.value.copy(camera.projectionMatrixInverse);
      u.iV.value.copy(camera.matrixWorld);
      u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      u.time.value = time % 600;
      u.rain.value = fx.rain ? 1 : 0;
      this.pass(this.mirror, this.m);
      f.tM.value = this.m.texture;
      f.mp.value.set(1 / this.m.width, 1 / this.m.height);
    }
    // Only while the sun is in front, fading out as it leaves the picture.
    let ray = 0;
    if (!this.low && fx.shafts > 0.02) {
      const v = (this.v ||= new THREE.Vector3());
      v.copy(fx.sun).transformDirection(camera.matrixWorldInverse);
      if (v.z < -0.05) {
        const x = (-v.x / v.z) * camera.projectionMatrix.elements[0],
          y = (-v.y / v.z) * camera.projectionMatrix.elements[5],
          m = Math.max(Math.abs(x), Math.abs(y));
        ray = fx.shafts * Math.max(0, Math.min(1, (1.9 - m) / 0.9));
        if (ray > 0.01) {
          const u = this.shafts.uniforms;
          u.t.value = this.main.texture;
          u.tD.value = this.main.depthTexture;
          u.sun.value.set(x * 0.5 + 0.5, y * 0.5 + 0.5);
          u.wide.value = this.w / this.h;
          this.pass(this.shafts, this.s);
          f.tS.value = this.s.texture;
        } else ray = 0;
      }
    }
    f.ray.value.set(ray, ray, ray);
    if (ray) f.ray.value.multiply(this.v.set(fx.light.r, fx.light.g, fx.light.b)).multiplyScalar(0.42);
    let src = this.main;
    this.levels.forEach((l, i) => {
      const u = this.down.uniforms;
      u.t.value = src.texture;
      u.px.value.set(1 / src.width, 1 / src.height);
      u.first.value = i ? 0 : 1;
      this.pass(this.down, l);
      src = l;
    });
    for (let i = this.levels.length - 1; i > 0; i--) {
      const u = this.up.uniforms;
      u.t.value = this.levels[i].texture;
      u.px.value.set(0.75 / this.levels[i].width, 0.75 / this.levels[i].height);
      this.pass(this.up, this.levels[i - 1]);
    }
    f.px.value.set(1 / this.w, 1 / this.h);
    f.t.value = this.main.texture;
    f.tB.value = this.levels[0].texture;
    f.exposure.value = exposure;
    f.time.value = time % 3600;
    const z = fx.haze;
    f.haze_.value.set(z?.[0] || 0, z?.[1] || 0);
    if (z) {
      f.tD.value = this.main.depthTexture;
      f.hP.value.copy(camera.projectionMatrixInverse);
      f.hV.value.setFromMatrix4(camera.matrixWorld);
      f.hEye.value.setFromMatrixPosition(camera.matrixWorld);
      f.hSun.value.copy(fx.sun);
      f.hLight.value.set(fx.light.r, fx.light.g, fx.light.b);
      f.hAir.value.set(fx.air.r, fx.air.g, fx.air.b);
    }
    this.pass(this.final, null);
    r.autoClear = ac;
    r.shadowMap.needsUpdate = auto;
  }
}
