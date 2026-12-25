// Modelled residents: sculpted, textured meshes that are given a skeleton here and driven by the same joint matrices as the simple bodies.
// Model: one design, shared. Resident: one body in the scene, with its own bones and colours. Crowd: lends bodies to whoever is nearest.
import { kept } from '../core/keep.js';
import { SHAPE, AGE } from './builds.js';
import { mouth } from '../audio/voices.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { U } from '../render/gfx.js';
import { bend as city } from '../world/lie.js';
import { Gait, bend } from './legs.js';
import { J, N } from './poses.js';
import { going, learn, tread } from './onfoot.js';
import { IRON, stride, step, blow } from './wraith.js';
import { tailor, VERTEX, FRAGMENT, FINE, kitOf, PRINTS, gear, gearMaterial } from './wardrobe.js';

const Y = new THREE.Vector3(0, 1, 0),
  X = new THREE.Vector3(1, 0, 0),
  DOWN = new THREE.Vector3(0, -1, 0),
  Z = new THREE.Vector3(0, 0, 1);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

// ---------- The designs ----------
const PARENT = {
  spine_01: 'pelvis',
  spine_02: 'spine_01',
  spine_03: 'spine_02',
  neck: 'spine_03',
  head: 'neck',
  clavicle: 'spine_03',
  sleeve: 'clavicle',
  upperarm: 'clavicle',
  lowerarm: 'upperarm',
  hand: 'lowerarm',
  fingers: 'hand',
  thumb: 'hand',
  thigh: 'pelvis',
  calf: 'thigh',
  foot: 'calf',
  toes: 'foot',
  tips: 'fingers',
  antenna: 'head',
};
// Joint positions were measured on the mesh, in its own units (about 1 tall, soles at y=0, facing +z). Left side only; the right mirrors it.
const LIFT = 0.5008,
  TOURIST = {
    file: 'tourist',
    centre: {
      pelvis: [0, 0.502, -0.028],
      spine_01: [0, 0.54, -0.026],
      spine_02: [0, 0.6, -0.028],
      spine_03: [0, 0.66, -0.032],
      neck: [0, 0.745, -0.04],
      head: [0, 0.822, -0.03],
    },
    side: {
      clavicle: [0.028, 0.705, -0.036],
      sleeve: [0.088, 0.686, -0.04],
      upperarm: [0.088, 0.686, -0.04],
      lowerarm: [0.163, 0.579, -0.06],
      hand: [0.208, 0.501, 0.012],
      fingers: [0.243, 0.44, 0.03],
      thumb: [0.198, 0.461, 0.045],
      thigh: [0.055, 0.481, -0.026],
      calf: [0.073, 0.326, -0.032],
      foot: [0.1, 0.096, -0.055],
      antenna: [0.045, 0.948, 0.02],
    },
    heel: [0.09, 0, -0.1],
    toe: [0.15, 0, 0.098],
    spread: 0.27,
    // Where one part of the body ends and the next begins. `top` gives [neck, head, antenna] weights above the collar.
    fit: {
      collar: 0.748,
      top: (x, ax, y) => [smooth(0.748, 0.785, y), smooth(0.795, 0.84, y), ax > 0.03 ? smooth(0.94, 0.972, y) : 0],
      arm: (ax, y) => smooth(0.11, 0.13, ax),
      thumb: [-0.71, -0.63, 0.31],
      thumbX: [0.206, 0.196],
      thumbY: 0.405,
      fingers: [0.448, 0.428],
      leg: [0.425, 0.505],
      split: (y) => 0.0005 + 0.022 * smooth(0.4, 0.44, y),
      knee: [0.3, 0.352],
      ankle: [0.078, 0.116],
    },
    // Paint, in GLSL. In: colour c, height y, distance from the middle ax, vRest. Out: c recoloured where uTint>0, gSkin, gEye, and `skin` for the eyelids. e is the offset from the eye's centre.
    eye: 'vec2(ax-.0475,y-.8855)',
    lid: 0.0345,
    jaw: [0.8285, 0.8325, 0.792, 0.808],
    face: { lip: 0.829, brow: 0.922, up: 0.35, gain: 1.55, open: 1 },
    paint: `
   gSkin=smoothstep(1.3,2.1,c.g/max(c.r,.004))*step(c.r*1.2,c.b)*smoothstep(.05,.12,c.g);
   gEye=(1.-smoothstep(.0300,.0318,length(e)))*face;
   skin=mix(vec3(.05,.46,.36),uSkin,uTint);
   if(uTint>0.){
    float shirt=step(.495,y)*step(y,.765)*smoothstep(1.7,2.8,rg)*smoothstep(.06,.16,c.r),shorts=step(.355,y)*step(y,.512)*step(ax,.118)*(1.-gSkin)*(1.-smoothstep(1.5,1.9,rg))*smoothstep(.10,.22,c.r)*smoothstep(.05,.12,c.b);
    float ball=step(.93,y)*step(c.b*3.,c.r)*smoothstep(1.5,2.2,rg),stripe=step(.24,y)*step(y,.35)*smoothstep(1.6,2.4,rg)*(1.-gSkin);
    vec3 n=c;n=mix(n,uSkin*min(c.g/.46,1.7),gSkin);n=mix(n,uShirt*min(c.r/.62,1.5),shirt);n=mix(n,uShorts*min(c.r/.60,1.5),shorts);n=mix(n,uBall*min(c.r/.85,1.3),ball);n=mix(n,uBall*min(c.r/.22,1.3)*.8,stripe);c=n;
   }
   // The eyes are painted here, so that they can move.
   { float r=length(e)/.031;vec2 g=vec2(ax-.0475-gz.x,y-.8855-gz.y);float slit=length(g/vec2(.0050*uPupil,.0125));vec3 iris=mix(vec3(.80,.36,.03),uEye,uTint);
     vec3 ball=iris*mix(1.10,.55,smoothstep(.55,1.,r))*(1.+.10*sin(atan(g.y,g.x)*30.)*smoothstep(1.,1.9,slit));c=mix(c,mix(vec3(.006),ball,smoothstep(.86,1.1,slit)),gEye); }`,
  };
// Sara wears a dress. It has no bones: below the belt it follows both legs, blended widely across the middle, so that it swings when she walks and lies over her lap when she sits.
const SARA = {
  file: 'sara',
  centre: {
    pelvis: [0, 0.502, -0.018],
    spine_01: [0, 0.54, -0.012],
    spine_02: [0, 0.6, -0.014],
    spine_03: [0, 0.66, -0.018],
    neck: [0, 0.755, -0.024],
    head: [0, 0.815, -0.006],
  },
  side: {
    clavicle: [0.028, 0.7, -0.03],
    sleeve: [0.086, 0.682, -0.036],
    upperarm: [0.086, 0.682, -0.036],
    lowerarm: [0.152, 0.575, -0.043],
    hand: [0.204, 0.503, 0.034],
    fingers: [0.231, 0.436, 0.084],
    thumb: [0.188, 0.462, 0.055],
    thigh: [0.054, 0.481, -0.018],
    calf: [0.068, 0.312, -0.026],
    foot: [0.092, 0.094, -0.055],
    antenna: [0.043, 0.95, -0.012],
  },
  heel: [0.095, 0, -0.098],
  toe: [0.15, 0, 0.092],
  spread: 0.36,
  fit: {
    collar: 0.735,
    top: (x, ax, y, z) => {
      if (ax > 0.06 && y > 0.797) return [1, 1, ax > 0.093 ? +(y > 0.9565) : smooth(0.945, 0.97, y)];
      const h = smooth(0.785, 0.815, y + z * 0.4);
      return ax > 0.028 && y < 0.797
        ? [0, 0, 0]
        : [
            ax > 0.028 ? 1 : Math.max(h, smooth(0.755, 0.79, y)),
            h,
            ax > 0.026 && !(x < -0.062) ? smooth(0.945, 0.97, y) : 0,
          ];
    },
    arm: (ax, y) => smooth(-0.008, 0.01, ax - 0.085 - (0.57 - y) * 0.35),
    thumb: [-0.8, -0.6, 0],
    thumbX: [0.198, 0.188],
    thumbY: 0.405,
    fingers: [0.446, 0.426],
    leg: [0.4, 0.54],
    split: (y) => (y < 0.356 ? 0.0005 : 0.055),
    knee: [0.286, 0.338],
    ankle: [0.076, 0.114],
  },
  eye: 'vec2(ax-.0485,(y-.8775)*1.55)',
  lid: 0.031,
  jaw: [0.833, 0.837, 0.8, 0.814],
  face: { lip: 0.8345, brow: 0.916, open: 1 },
  // Cloth falls onto the lap: as a thigh lifts, that side of the skirt is pressed flat against it. uLap is how far each thigh is raised, left and right.
  shape: `{ float ax=abs(position.x),lap=mix(uLap.y,uLap.x,smoothstep(-.03,.03,position.x))*(1.-smoothstep(.46,.56,position.y))*step(.352,position.y)*step(ax,.085+(.57-position.y)*.35);transformed.z=mix(transformed.z,-.012+(position.z+.018)*.40,lap)+normal.z*.010*lap; }`,
  paint: `
   // The generated paint has a torn pupil and stray specks between the eyes, so the eyes are painted here instead.
   float gr=c.g/max(c.r,.004),gb=c.g/max(c.b,.004),flower=step(.838,y)*step(vRest.x,-.084+max(y-.878,0.)*1.6)*step(vRest.x,-.060)*step(c.b*1.7,c.r)*step(gr,.52)*step(.12,c.r);
   vec3 base=vec3(.031,.147,.227);cover=1.-flower;
   c=mix(c,base*1.35,face*(1.-smoothstep(.75,1.,length(vec2((vRest.x-.013)/.016,(y-.904)/.019)))));
   // Lining and thighs inside the skirt are dressed too, in case they show when it folds.
   if(y>.364&&y<.550&&ax<.085+(.57-y)*.35)c=mix(c,vec3(.381,.212,.025),max(smoothstep(1.,1.3,c.b/max(c.r,.004)),1.-smoothstep(.04,.08,max(c.r,c.g))));
   gr=c.g/max(c.r,.004);gb=c.g/max(c.b,.004);
   gSkin=smoothstep(1.4,2.2,gr)*smoothstep(.42,.55,gb)*smoothstep(1.5,1.2,gb)*smoothstep(.01,.03,c.b);
   gEye=(1.-smoothstep(.0275,.0295,length(e)))*face*cover;
   skin=mix(base*1.5,uSkin,uTint);
   if(uTint>0.){
    float warm=smoothstep(2.4,4.,c.r/max(c.b,.004)),dress=warm*step(.345,y)*step(y,.80)*(1.-step(.553,y)*step(y,.594)*(1.-smoothstep(.10,.18,c.r)))*smoothstep(.08,.18,c.r);
    float bright=max(flower,warm*max(step(.952,y),step(y,.065)*step(.12,c.r))),sole=step(y,.026)*(1.-bright)*(1.-gSkin);
    vec3 n=c;n=mix(n,uSkin*min(c.g/.19,1.7),gSkin);n=mix(n,uShirt*min(c.r/.42,1.6),dress);n=mix(n,uBall*min(c.r/.50,1.4),bright);n=mix(n,uShorts*min(c.b/.12,1.4),sole);c=n;
   }
   { float r=length(e)/.0295,slit=length(vec2((ax-.0385-gz.x)/(.0052*uPupil),(y-.8780-gz.y)/.0118));vec3 iris=mix(vec3(.75,.36,.03),uEye,uTint);
     vec3 ball=iris*mix(1.15,.45,smoothstep(.45,1.,r))*(1.+.12*sin(atan(y-.878-gz.y,ax-.0385-gz.x)*34.)*smoothstep(1.,1.8,slit));c=mix(c,mix(vec3(.006),ball,smoothstep(.86,1.1,slit)),gEye); }`,
};
// The warden: armoured, armed and grinning. Always drawn in the original colours, so that nobody mistakes one for a neighbour.
const ARMPIT = [
  [0.3, 0.17],
  [0.34, 0.16],
  [0.42, 0.1515],
  [0.46, 0.155],
  [0.5, 0.169],
  [0.52, 0.168],
  [0.56, 0.127],
  [0.6, 0.103],
  [0.63, 0.09],
];
const line = (L, y) => {
  for (let i = 1; i < L.length; i++)
    if (y <= L[i][0]) {
      const [a, p] = L[i - 1],
        [b, q] = L[i];
      return p + (q - p) * clamp((y - a) / (b - a));
    }
  return L[L.length - 1][1];
};
const WARDEN = {
  file: 'warden',
  centre: {
    pelvis: [0, 0.5, -0.022],
    spine_01: [0, 0.54, -0.022],
    spine_02: [0, 0.6, -0.024],
    spine_03: [0, 0.66, -0.028],
    neck: [0, 0.752, -0.022],
    head: [0, 0.795, -0.012],
  },
  side: {
    clavicle: [0.03, 0.712, -0.036],
    sleeve: [0.1, 0.698, -0.04],
    upperarm: [0.1, 0.698, -0.04],
    lowerarm: [0.162, 0.583, -0.05],
    hand: [0.214, 0.5, 0.004],
    fingers: [0.244, 0.428, 0.048],
    thumb: [0.196, 0.47, 0.045],
    thigh: [0.06, 0.475, -0.026],
    calf: [0.08, 0.29, -0.032],
    foot: [0.104, 0.092, -0.056],
    antenna: [0.045, 0.95, 0],
  },
  heel: [0.11, 0, -0.1],
  toe: [0.16, 0, 0.092],
  spread: 0.34,
  shoulder: [0.104, 0.69],
  fit: {
    collar: 0.757,
    top: (x, ax, y, z) => {
      if (y > 0.822) return [1, 1, 0];
      const h = smooth(0.776, 0.8, y + z * 0.4);
      return ax > 0.036 && y < 0.795 ? [0, 0, 0] : [Math.max(h, smooth(0.757, 0.8, y + z * 0.5)), h, 0];
    },
    arm: (ax, y) => smooth(-0.006, 0.008, ax - line(ARMPIT, y)),
    thumb: [-0.75, -0.66, 0],
    thumbX: [0.206, 0.196],
    thumbY: 0.405,
    fingers: [0.434, 0.412],
    leg: [0.4, 0.5],
    split: (y) => 0.0005 + 0.026 * smooth(0.405, 0.44, y),
    knee: [0.262, 0.318],
    ankle: [0.074, 0.114],
  },
  // Separate pieces of mesh by the middle of their bounds: baton, radio and pouches ride on the belt, partly with the leg.
  loose: (c) => {
    const ax = Math.abs(c.x),
      s = c.x < 0 ? '_r' : '_l';
    return c.y > 0.36 && c.y < 0.61 && ax > 0.045 && ax < 0.152 ? { pelvis: 0.65, ['thigh' + s]: 0.35 } : null;
  },
  eye: 'vec2(ax-.0410,(y-.8655-(ax-.041)*.22)*1.42)',
  lid: 0.0215,
  jaw: [0.806, 0.816, 0.775, 0.785],
  face: { lip: 0.807, brow: 0.902 },
  glow: 1.6,
  paint: `
   vec3 base=vec3(.060,.180,.135);
   if(length(vec2((ax-.0380)/.0075,(y-.8965)/.0085))<1.&&face>.5)c=base;
   gSkin=smoothstep(1.35,1.9,c.g/max(c.r,.004))*step(c.b,c.g*1.1)*smoothstep(.02,.05,c.g);
   gEye=(1.-smoothstep(.0178,.0196,length(e)))*face;skin=base;
   c*=mix(1.45,1.,max(gSkin,step(.12,max(c.r,c.g))));
   // The generator left a flat, empty mouth. Two rows of teeth, with the dark behind them.
   { float a=ax/.030,top=.8170+.0125*a*a,low=.7975+.0170*a*a,h=(y-low)/(top-low),k=abs(fract(vRest.x/.0066)-.5)*2.,k2=abs(fract(vRest.x/.0066+.5)-.5)*2.;
     float mouth=step(ax,.0305)*step(.05,vRest.z)*smoothstep(-.06,.04,h)*smoothstep(1.06,.96,h)*step(c.b*1.12,c.r);
     float up=smoothstep(-.05,.05,h-(.36+.62*k)),down=smoothstep(-.05,.05,(.56-.60*k2)-h);
     vec3 ivory=vec3(.62,.53,.33);c=mix(c,mix(vec3(.022,.005,.006),ivory*(.55+.45*smoothstep(0.,.35,min(h,1.-h)+.12)),max(up,down)),mouth); }
   { float r=length(e)/.0196,slit=length(vec2((ax-.0400-gz.x*.6)/(.0032*uPupil),(y-.8660-gz.y*.6)/.0115));vec3 ball=mix(vec3(1.,.62,.05),vec3(.62,.13,.01),smoothstep(.35,1.,r))*(1.+.15*sin(atan(y-.866,ax-.040)*30.));c=mix(c,mix(vec3(.004),ball,smoothstep(.85,1.1,slit)),gEye); }`,
};
// The trooper: hard plates with dark cloth at every joint. Each plate goes with one bone, and only the cloth between them bends, so it has its own weights.
// The mesh is 1.903 units tall (`unit`). There is no face: `antenna` only exists because every skeleton has one, and nothing hangs on it.
const FLANK = [
    [0.38, 0.14],
    [0.45, 0.137],
    [0.5, 0.142],
    [0.54, 0.135],
    [0.6, 0.122],
    [0.66, 0.107],
    [0.7, 0.093],
    [0.74, 0.09],
    [0.78, 0.084],
    [0.82, 0.08],
  ],
  GROIN = [
    [0.455, 0],
    [0.48, 0.025],
    [0.5, 0.036],
    [0.54, 0.045],
  ];
// Weights of everything below the collar. y is the height on the trooper's figure, which Okafor's is measured against.
function plates(p, y, add) {
  const s = p.x < 0 ? '_r' : '_l',
    ax = Math.abs(p.x),
    z = p.z;
  const arm = y > 0.37 ? smooth(-0.007, 0.007 + 0.012 * smooth(0.68, 0.74, y), ax - line(FLANK, y)) : 0,
    body = 1 - arm;
  if (arm > 0) {
    const e = 1 - smooth(0.614, 0.646, y - (ax - 0.152) * 0.35),
      w = 1 - smooth(0.484, 0.496, y - (ax - 0.196) * 0.3),
      t = w * (1 - smooth(0.176, 0.186, ax)) * (1 - smooth(0.462, 0.476, y)),
      f = (w - t) * (1 - smooth(0.422, 0.44, y)),
      pad = smooth(0.712, 0.734, y);
    add('sleeve' + s, arm * (1 - e) * pad);
    add('upperarm' + s, arm * (1 - e) * (1 - pad));
    add('lowerarm' + s, arm * e * (1 - w));
    add('thumb' + s, arm * e * t);
    add('fingers' + s, arm * e * f);
    add('hand' + s, arm * e * (w - t - f));
  }
  if (body <= 0) return;
  const pouch = ax > 0.108 && y < 0.535,
    leg = y < 0.455 ? 1 : pouch ? 1 : (1 - smooth(0.5, 0.542, y)) * smooth(0, 0.018, ax - line(GROIN, y));
  if (leg > 0) {
    const cap = y > 0.258 && y < 0.352 && z > 0.008,
      k = cap ? 0.5 : 1 - smooth(0.302, 0.344, y),
      a = 1 - smooth(0.094, 0.11, y),
      l = body * leg;
    add('thigh' + s, l * (1 - k));
    add('calf' + s, l * k * (1 - a));
    add('foot' + s, l * k * a);
  }
  const t = body * (1 - leg),
    a = smooth(0.59, 0.606, y),
    c = smooth(0.64, 0.658, y + 0.03 * smooth(0.05, 0.1, ax)),
    b = smooth(0.075, 0.1, ax) * smooth(0.7, 0.74, y) * 0.6;
  add('pelvis', t * (1 - a));
  add('spine_01', t * a * (1 - c));
  add('spine_03', t * a * c * (1 - b));
  add('clavicle' + s, t * a * c * b);
}
const TROOPER = {
  file: 'trooper',
  later: true,
  rifle: true,
  unit: 1 / 1.90306,
  lift: 0.50003,
  centre: {
    pelvis: [0, 0.5, -0.02],
    spine_01: [0, 0.602, -0.015],
    spine_02: [0, 0.63, -0.015],
    spine_03: [0, 0.655, -0.015],
    neck: [0, 0.8, -0.018],
    head: [0, 0.834, -0.015],
  },
  side: {
    clavicle: [0.04, 0.76, -0.02],
    sleeve: [0.108, 0.765, -0.022],
    upperarm: [0.108, 0.765, -0.022],
    lowerarm: [0.152, 0.63, -0.026],
    hand: [0.196, 0.49, 0.008],
    fingers: [0.206, 0.43, 0.014],
    thumb: [0.176, 0.456, 0.022],
    thigh: [0.062, 0.478, -0.024],
    calf: [0.08, 0.325, -0.02],
    foot: [0.1, 0.102, -0.044],
    antenna: [0.09, 0.9, 0],
  },
  heel: [0.105, 0, -0.074],
  toe: [0.125, 0, 0.094],
  spread: 0,
  eye: 'vec2(1.)',
  lid: 0,
  glow: 1.1,
  skin: (p, add) => {
    const ax = Math.abs(p.x),
      y = p.y,
      z = p.z,
      r = Math.hypot(ax, z + 0.018);
    if (y > 0.776 && ax < 0.115 && (r < 0.056 || y > 0.822)) {
      const h = smooth(0.824, 0.836, y + (z > 0.025 ? 0.014 : 0)),
        n = (1 - h) * (r < 0.046 ? smooth(0.798, 0.818, y) : 0);
      add('head', h);
      add('neck', n);
      add('spine_03', 1 - h - n);
      return;
    }
    plates(p, y, add);
  },
  paint: `
   gEye=step(.05,vRest.z)*step(ax,.062)*smoothstep(.872,.878,y)*smoothstep(.918,.912,y)*smoothstep(1.25,1.7,c.b/max(c.r,.004))*smoothstep(.10,.22,c.b);skin=c;
   // Shoulders and a band round the helmet in the colour of the squad.
   {float plate=step(.095,ax)*smoothstep(.735,.745,y)*smoothstep(.10,.30,c.g),band=smoothstep(.925,.928,y)*smoothstep(.945,.942,y)*smoothstep(.10,.30,c.g);c=mix(c,uShirt*c.g*1.1,max(plate,band)*.9);}`,
};
// Sergeant Okafor: the same armour, a little higher above the hips because the head is smaller, with a face and a coat that is open in front and split behind.
const onTrooper = (y) => y - 0.021 * smooth(0.42, 0.48, y) - 0.008 * smooth(0.7, 0.76, y);
const OKAFOR = {
  file: 'okafor',
  later: true,
  rifle: true,
  colours: true,
  unit: 1 / 1.90064,
  lift: 0.50062,
  centre: {
    pelvis: [0, 0.51, -0.02],
    spine_01: [0, 0.622, -0.015],
    spine_02: [0, 0.65, -0.015],
    spine_03: [0, 0.676, -0.015],
    neck: [0, 0.835, -0.02],
    head: [0, 0.868, -0.012],
  },
  side: {
    clavicle: [0.04, 0.79, -0.02],
    sleeve: [0.108, 0.794, -0.022],
    upperarm: [0.108, 0.794, -0.022],
    lowerarm: [0.152, 0.651, -0.03],
    hand: [0.196, 0.511, 0.004],
    fingers: [0.206, 0.451, 0.012],
    thumb: [0.176, 0.477, 0.02],
    thigh: [0.062, 0.486, -0.024],
    calf: [0.08, 0.327, -0.02],
    foot: [0.1, 0.102, -0.044],
    antenna: [0.05, 0.96, 0],
  },
  heel: [0.105, 0, -0.078],
  toe: [0.125, 0, 0.104],
  spread: 0,
  skin: (p, add) => {
    const s = p.x < 0 ? '_r' : '_l',
      ax = Math.abs(p.x),
      y = p.y,
      z = p.z,
      r = Math.hypot(ax, z + 0.018);
    if (y > 0.805 && ax < 0.075) {
      const h = smooth(-0.006, 0.006, y - 0.874 + z * 0.2),
        n = (1 - h) * (r < 0.045 ? smooth(0.828, 0.848, y) : 0);
      add('head', h);
      add('neck', n);
      add('spine_03', 1 - h - n);
      return;
    }
    // The coat hangs from the belt around the legs. Each half goes with its own leg, and its hem gives way to the calf.
    const out = Math.hypot((ax - 0.062) / 0.045, (z + 0.01) / 0.047);
    if (
      y > 0.27 &&
      y < 0.545 &&
      ax < (y > 0.385 ? line(FLANK, onTrooper(y)) : 0.17) &&
      out > 1.14 &&
      !(z > 0.012 && ax < 0.106) &&
      !(y > 0.47 && ax < 0.045 && z > 0)
    ) {
      const l = 0.94 * smooth(0.545, 0.43, y),
        k = l * 0.45 * smooth(0.36, 0.29, y) * smooth(-0.03, -0.07, z);
      add('pelvis', 1 - l);
      add('thigh' + s, l - k);
      add('calf' + s, k);
      return;
    }
    plates(p, onTrooper(y), add);
  },
  eye: 'vec2(ax-.0275,(y-.9265)*1.7)',
  lid: 0.0105,
  jaw: [0.8835, 0.8875, 0.858, 0.868],
  paint: `
   gSkin=step(.862,y)*smoothstep(1.35,1.8,c.r/max(c.b,.004))*smoothstep(.10,.20,c.r);gEye=0.;skin=vec3(.42,.21,.13);`,
};
// The Rustbound Sentinel, worn by the heavies: a stocky machine with short legs, a wide chest and fists that are already closed.
// Its plates are thicker than the trooper's and sit elsewhere, so it has its own weights, measured on slices through the mesh.
const SIDES = [
    [0.3, 0.202],
    [0.34, 0.191],
    [0.36, 0.1835],
    [0.38, 0.185],
    [0.42, 0.181],
    [0.5, 0.175],
    [0.54, 0.16],
    [0.56, 0.154],
    [0.6, 0.149],
    [0.625, 0.143],
    [0.65, 0.15],
    [0.78, 0.151],
  ],
  CROTCH = [
    [0.355, 0.016],
    [0.4, 0.05],
    [0.43, 0.07],
  ];
const SENTINEL = {
  file: 'sentinel',
  later: true,
  rifle: true,
  colours: true,
  unit: 1 / 1.90419,
  lift: 0.501,
  centre: {
    pelvis: [0, 0.44, -0.01],
    spine_01: [0, 0.5, -0.01],
    spine_02: [0, 0.515, -0.01],
    spine_03: [0, 0.53, -0.01],
    neck: [0, 0.725, -0.01],
    head: [0, 0.755, -0.01],
  },
  side: {
    clavicle: [0.06, 0.69, -0.03],
    sleeve: [0.19, 0.69, -0.03],
    upperarm: [0.19, 0.69, -0.03],
    lowerarm: [0.235, 0.535, -0.03],
    hand: [0.262, 0.412, 0.005],
    fingers: [0.258, 0.345, 0.035],
    thumb: [0.22, 0.39, 0.06],
    thigh: [0.095, 0.415, -0.01],
    calf: [0.125, 0.272, -0.015],
    foot: [0.135, 0.118, -0.025],
    antenna: [0.084, 0.93, -0.095],
  },
  heel: [0.145, 0, -0.125],
  toe: [0.145, 0, 0.145],
  spread: 0,
  // How the rifle is held: from the wrist to the inside of the fist, from the right shoulder to the grip when it is raised (metres), and how far apart the hands are.
  hold: { palm: [0.05, -0.15, 0.05], at: [0.1, -0.12, 0.42], fore: 0.3 },
  eye: 'vec2(1.)',
  lid: 0,
  glow: 1.1,
  skin: (p, add) => {
    const s = p.x < 0 ? '_r' : '_l',
      ax = Math.abs(p.x),
      { y, z } = p;
    // The jaw hangs in front of the collar, so the head ends lower there.
    const chin = 0.768 - 0.034 * smooth(0, 0.06, z);
    if (ax < 0.15 && y > chin - 0.02 && (ax < 0.1 || y > 0.768)) {
      const h = smooth(chin - 0.005, chin + 0.003, y),
        a = p.x > 0.07 && z < -0.07 ? smooth(0.925, 0.945, y) : 0,
        n = (1 - h) * (ax < 0.07 ? 0.5 : 0);
      add('head', h * (1 - a));
      add('antenna' + s, h * a);
      add('neck', n);
      add('spine_03', 1 - h - n);
      return;
    }
    const arm = y > 0.295 ? smooth(-0.006, 0.006 + 0.012 * smooth(0.63, 0.66, y), ax - line(SIDES, y)) : 0,
      body = 1 - arm;
    if (arm > 0) {
      const e = 1 - smooth(0.517, 0.546, y - (ax - 0.18) * 0.22 - 0.03 * smooth(0.278, 0.286, ax)),
        w = 1 - smooth(0.403, 0.413, y - z * 0.3),
        pad = smooth(0.632, 0.644, y - Math.max(0, ax - 0.2) * 0.26);
      add('sleeve' + s, arm * (1 - e) * pad);
      add('upperarm' + s, arm * (1 - e) * (1 - pad));
      add('lowerarm' + s, arm * e * (1 - w));
      add('hand' + s, arm * e * w);
    }
    if (body <= 0) return;
    const leg = y < 0.355 ? 1 : (1 - smooth(0.392, 0.425, y)) * smooth(0, 0.016, ax - line(CROTCH, y));
    if (leg > 0) {
      const cap = y > 0.186 && y < 0.288 && z > 0.044 && ax > 0.078,
        k = cap ? 0.6 : 1 - smooth(0.256, 0.284, y),
        a = 1 - smooth(0.114, 0.13, y),
        l = body * leg;
      add('thigh' + s, l * (1 - k));
      add('calf' + s, l * k * (1 - a));
      add('foot' + s, l * k * a);
    }
    const t = body * (1 - leg),
      a = smooth(0.49, 0.505, y),
      c = smooth(0.52, 0.538, y);
    add('pelvis', t * (1 - a));
    add('spine_01', t * a * (1 - c));
    add('spine_03', t * a * c);
  },
  paint: `
   gEye=step(.05,vRest.z)*step(ax,.10)*smoothstep(.798,.803,y)*smoothstep(.850,.845,y)*smoothstep(1.12,1.4,c.b/max(c.r,.004))*smoothstep(.15,.40,c.b);skin=c;
   // The upper half of the shoulders and the crest of the helmet in the colour of the squad. Rust stays rust.
   {float white=smoothstep(.10,.30,c.g)*(1.-smoothstep(1.5,2.2,rg)),plate=step(.150,ax)*smoothstep(.698,.702,y)*step(y,.775),crest=step(ax,.046)*smoothstep(.905,.909,y);c=mix(c,uShirt*c.g*1.1,max(plate,crest)*white*.9);}`,
};
// Bob: a businessman with six legs and two long arms that hang almost to the ground, plus two small forearms at the waistcoat.
// His legs are numbered from front to back. tools/repair_bob.py gave the rear pair its own thighs, as separate pieces of mesh.
const LEGS = [
  {
    hip: [0.06, 0.17, 0],
    knee: [0.203, 0.312, 0.195],
    foot: [0.325, 0.155, 0.305],
    sole: [0.352, 0, 0.34],
    home: [0.3, 0.285],
    group: 0,
  },
  {
    hip: [0.12, 0.195, -0.055],
    knee: [0.29, 0.385, -0.165],
    foot: [0.43, 0.158, -0.222],
    sole: [0.446, 0, -0.236],
    home: [0.4, -0.06],
    group: 1,
  },
  {
    hip: [0.06, 0.17, -0.085],
    knee: [0.203, 0.312, -0.28],
    foot: [0.325, 0.155, -0.39],
    sole: [0.352, 0, -0.425],
    home: [0.29, -0.37],
    group: 0,
  },
];
const REAR = 2,
  seg = (p, ax, a, b) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      u = ax - a[0],
      v = p.y - a[1],
      w = p.z - a[2],
      t = (u * x + v * y + w * z) / (x * x + y * y + z * z),
      k = clamp(t);
    return [t, Math.hypot(u - x * k, v - y * k, w - z * k)];
  };
// Along one leg: thigh, shin and foot, blended around the knee and the ankle.
const legWeights = (p, i, s, add, k = 1) => {
  const L = LEGS[i],
    ax = Math.abs(p.x),
    n = i + 1,
    [t, d] = seg(p, ax, L.hip, L.knee),
    [u, e] = seg(p, ax, L.knee, L.foot),
    [v, f] = seg(p, ax, L.foot, L.sole);
  if ((f < e && f < d) || (v > 0.12 && p.y < 0.13)) {
    const a = smooth(-0.1, 0.12, v);
    add('foot' + n + s, k * a);
    add('shin' + n + s, k * (1 - a));
    return;
  }
  const kn = d < e ? 0.5 * smooth(0.88, 1, t) : 0.5 + 0.5 * smooth(0, 0.12, u),
    an = smooth(0.9, 1.06, u) * 0.5;
  add('thigh' + n + s, k * (1 - kn));
  add('shin' + n + s, k * kn * (1 - an));
  add('foot' + n + s, k * kn * an);
};
const BOB = {
  file: 'bob',
  six: true,
  colours: true,
  lift: 0.3512,
  size: 2.1,
  parent: {
    upperarm: 'spine_03',
    claw: 'spine_01',
    nip: 'claw',
    antenna: 'head',
    tendril: 'head',
    plume: 'spine_03',
    ...Object.fromEntries(
      [1, 2, 3].flatMap((n) => [
        ['thigh' + n, 'pelvis'],
        ['shin' + n, 'thigh' + n],
        ['foot' + n, 'shin' + n],
      ]),
    ),
  },
  centre: {
    pelvis: [0, 0.2, -0.03],
    spine_01: [0, 0.265, -0.02],
    spine_02: [0, 0.335, 0.005],
    spine_03: [0, 0.41, 0.045],
    neck: [0, 0.48, 0.135],
    head: [0, 0.495, 0.205],
  },
  side: {
    upperarm: [0.122, 0.45, 0.08],
    lowerarm: [0.243, 0.325, -0.012],
    hand: [0.276, 0.15, -0.004],
    fingers: [0.285, 0.105, -0.002],
    claw: [0.08, 0.258, 0.115],
    nip: [0.064, 0.268, 0.183],
    antenna: [0.095, 0.52, 0.245],
    tendril: [0.04, 0.45, 0.32],
    plume: [0.045, 0.505, -0.005],
    ...Object.fromEntries(
      LEGS.flatMap((l, i) => [
        ['thigh' + (i + 1), l.hip],
        ['shin' + (i + 1), l.knee],
        ['foot' + (i + 1), l.foot],
      ]),
    ),
  },
  loose: (c) =>
    c.z < -0.2 && Math.abs(c.x) > 0.15 && c.y < 0.25
      ? (p, add) => legWeights(p, REAR, p.x < 0 ? '_r' : '_l', add)
      : null,
  skin(p, add) {
    const s = p.x < 0 ? '_r' : '_l',
      ax = Math.abs(p.x),
      { y, z } = p,
      S = BOB.side;
    // The small forearms hang in front of the front thighs, so they are told apart first.
    if (
      ax < 0.092 &&
      z > 0.112 &&
      y < 0.3 &&
      y > 0.09 &&
      (y > 0.235 + (z - 0.12) * 0.35 || (z > 0.17 && ax < 0.076 && seg(p, ax, LEGS[0].hip, LEGS[0].knee)[1] > 0.05))
    ) {
      const w = smooth(0.17, 0.192, z),
        k = smooth(0.11, 0.13, z);
      add('spine_01', 1 - k);
      add('claw' + s, k * (1 - w));
      add('nip' + s, k * w);
      return;
    }
    // Limbs: whichever is nearest, measured in its own thickness.
    let best = 1,
      pick = null;
    const near = (d, r, f) => {
      if (d / r < best) {
        best = d / r;
        pick = f;
      }
    };
    if (y < 0.43)
      for (const i of [0, 1]) {
        const L = LEGS[i],
          [t, d] = seg(p, ax, L.hip, L.knee),
          [, e] = seg(p, ax, L.knee, L.foot),
          [, f] = seg(p, ax, L.foot, L.sole);
        if (t > (i ? 0.05 : 0.12)) near(d, 0.066, 'leg' + i);
        near(e, 0.052, 'leg' + i);
        near(f, y < 0.05 ? 0.085 : 0.05, 'leg' + i);
      }
    const [a, da] = seg(p, ax, S.upperarm, S.lowerarm),
      [b, db] = seg(p, ax, S.lowerarm, S.hand),
      [c, dc] = seg(p, ax, S.hand, [0.305, 0.012, 0]);
    if (ax > 0.095) {
      near(da, 0.07, 'arm');
      near(db, 0.056, 'arm');
    }
    if (y < 0.18 && ax > 0.22) near(dc, 0.058, 'arm');
    if (pick === 'arm') {
      const k = smooth(0.098, 0.132, ax + (y - 0.45) * 0.12);
      add('spine_03', 1 - k);
      if (y < 0.165) {
        const h = smooth(0.166, 0.138, y),
          f = smooth(0.118, 0.092, y);
        add('lowerarm' + s, k * (1 - h));
        add('hand' + s, k * h * (1 - f));
        add('fingers' + s, k * h * f);
      } else {
        const e = da < db ? 0.5 * smooth(0.8, 1, a) : 0.5 + 0.5 * smooth(0, 0.2, b);
        add('upperarm' + s, k * (1 - e));
        add('lowerarm' + s, k * e);
      }
      return;
    }
    if (pick) {
      const i = +pick[3],
        t = seg(p, ax, LEGS[i].hip, LEGS[i].knee)[0],
        k = t > 0.6 ? 1 : i ? smooth(0.05, 0.3, t) : smooth(0.12, 0.42, t);
      add('pelvis', 1 - k);
      legWeights(p, i, s, add, k);
      return;
    }
    if (ax > 0.01 && y > 0.44 && z < 0.055 && y > 0.365 + 1.54 * (z + 0.1) + 0.022 * (z > 0)) {
      const k = smooth(0.045, -0.045, z);
      add('spine_03', 1 - k);
      add('plume' + s, k);
      return;
    }
    const f = z - 0.14 + (y - 0.485) * 0.45;
    if (y > 0.335 && f > 0 && (z > 0.2 || y > 0.42)) {
      const n = smooth(0, 0.035, f),
        h = smooth(0.035, 0.08, f),
        e = smooth(0.095, 0.165, ax) * smooth(0.465, 0.485, y),
        m = ax < 0.12 ? smooth(0.452, 0.415, y) * smooth(0.255, 0.29, z) : 0;
      add('spine_03', 1 - n);
      add('neck', n * (1 - h));
      add('head', n * h * (1 - e) * (1 - m));
      add('antenna' + s, n * h * e);
      add('tendril' + s, n * h * (1 - e) * m);
      return;
    }
    const s1 = smooth(0.225, 0.275, y),
      s2 = smooth(0.295, 0.345, y),
      s3 = smooth(0.365, 0.425, y);
    add('pelvis', 1 - s1);
    add('spine_01', s1 * (1 - s2));
    add('spine_02', s2 * (1 - s3));
    add('spine_03', s3);
  },
  eye: 'vec2(0.)',
  lid: 0,
  shape:
    '{ float j=smoothstep(.27,.32,position.z)*(1.-smoothstep(.435,.470,position.y));transformed.y-=j*uTalk*.010; }',
  paint: `
   float head=smoothstep(0.,.04,vRest.z-.14+(y-.485)*.45)*step(.335,y),eyes=1.-smoothstep(.0385,.0415,length(vec3(ax-.0555,y-.489,vRest.z-.300)));
   float flesh=max(head,smoothstep(1.12,1.35,rg)*smoothstep(.05,.10,c.r)),wool=(1.-flesh)*(1.-smoothstep(.22,.40,c.g));
   gEye=eyes*(1.-smoothstep(.06,.14,c.g));gSkin=flesh*(1.-gEye);skin=c;
   c*=mix(1.,2.5,wool);c=mix(c,c*uShirt,wool*uTint);c=mix(c,c*mix(vec3(1.),uSkin,.5),gSkin*uTint);
   // Compound eyes: the facets shimmer as he turns.
   { float n=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);c+=gEye*(.5+.5*cos(6.28*(n*1.3+vec3(0.,.33,.67))))*vec3(.10,.07,.09)*smoothstep(.1,.8,n); }`,
};
// The mayor: top hat, chain of office and four arms. The sculpture stands a little beside the middle, because of the cane; `aside` puts the body there.
// The two upper arms are different (one leans on the cane, one holds a scroll), so they are listed with the middle. The lower two stay clasped over the waistcoat: they belong to the trunk.
const TORSO_R = [
    [0.33, 0.222],
    [0.45, 0.206],
    [0.5, 0.192],
    [0.55, 0.178],
    [0.62, 0.168],
    [0.69, 0.15],
  ],
  TORSO_L = [
    [0.4, 0.195],
    [0.45, 0.186],
    [0.5, 0.176],
    [0.55, 0.168],
    [0.62, 0.158],
    [0.69, 0.143],
  ];
const OFFICIAL = {
  file: 'mayor',
  mayor: true,
  colours: true,
  lift: 0.5002,
  aside: -0.032,
  size: 1.92,
  parent: {
    braid: 'head',
    shoulder_c: 'spine_03',
    elbow_c: 'shoulder_c',
    wrist_c: 'elbow_c',
    cane: 'wrist_c',
    shoulder_s: 'spine_03',
    elbow_s: 'shoulder_s',
    wrist_s: 'elbow_s',
  },
  centre: {
    pelvis: [0, 0.32, -0.03],
    spine_01: [0, 0.38, -0.03],
    spine_02: [0, 0.47, -0.03],
    spine_03: [0, 0.56, -0.03],
    neck: [0, 0.7, 0.0],
    head: [0, 0.745, 0.02],
    braid: [0.004, 0.805, -0.08],
    shoulder_c: [-0.172, 0.64, -0.045],
    elbow_c: [-0.262, 0.52, -0.06],
    wrist_c: [-0.312, 0.44, 0.045],
    cane: [-0.312, 0.37, 0.088],
    shoulder_s: [0.168, 0.64, -0.045],
    elbow_s: [0.272, 0.525, -0.05],
    wrist_s: [0.225, 0.468, 0.1],
  },
  side: {
    thigh: [0.085, 0.3, -0.03],
    calf: [0.09, 0.185, -0.035],
    foot: [0.1, 0.07, -0.062],
    antenna: [0.122, 0.822, -0.01],
  },
  heel: [0.11, 0, -0.11],
  toe: [0.13, 0, 0.1],
  skin(p, add) {
    const { x, y, z } = p,
      ax = Math.abs(x),
      s = x < 0 ? '_r' : '_l',
      C = OFFICIAL.centre,
      near = (a, b) => seg(p, x, a, b);
    // The cane with the key that hangs from it, and the scroll.
    if (x < -0.225 && y < 0.352) {
      add('cane', 1);
      return;
    }
    if (
      x > 0.09 &&
      near([0.106, 0.515, 0.192], [0.27, 0.358, 0.045])[1] <
        (z > 0.165 ? 0.062 : x > 0.2 && y > 0.335 && z > -0.02 ? 0.056 : 0.034)
    ) {
      add('wrist_s', 1);
      return;
    }
    const arm = (k, a, b, c) => {
      const [t, d] = near(C[a], C[b]),
        [u, e] = near(C[b], C[c]),
        el = d < e ? 0.5 * smooth(0.7, 1, t) : 0.5 + 0.5 * smooth(0, 0.3, u),
        w = smooth(0.8, 1.1, u);
      add('spine_03', 1 - k);
      add(a, k * (1 - el));
      add(b, k * el * (1 - w));
      add(c, k * el * w);
    };
    if (x > 0 && y > 0.412 && y < 0.52 && z > 0.095 && Math.hypot(x - 0.185, y - 0.455, z - 0.14) < 0.075) {
      add('wrist_s', 1);
      return;
    }
    const out =
      x < 0
        ? y > 0.33
          ? smooth(-0.01, 0.012, ax - line(TORSO_R, y))
          : 0
        : y > 0.408
          ? smooth(-0.01, 0.012, ax - line(TORSO_L, y))
          : 0;
    if (out > 0 && y < 0.7) {
      x < 0 ? arm(out, 'shoulder_c', 'elbow_c', 'wrist_c') : arm(out, 'shoulder_s', 'elbow_s', 'wrist_s');
      return;
    }
    // The braid hangs outside the collar; the head sits in it at a slant.
    if (z < -0.075 && y > 0.69 && ax < 0.09 && z < -0.1 - (0.79 - y) * 0.42) {
      const k = smooth(-0.08, -0.115, z);
      add('head', 1 - k);
      add('braid', k);
      return;
    }
    const f = y - 0.672 - (0.09 - z) * 0.85;
    if (f > 0 && y > 0.63) {
      const h = smooth(0, 0.03, f),
        e = y > 0.795 && y < 0.85 && z < 0.03 ? smooth(0.116, 0.138, ax) : 0;
      add('spine_03', 1 - h);
      add('neck', h * (1 - smooth(0.02, 0.05, f)));
      add('head', h * smooth(0.02, 0.05, f) * (1 - e));
      add('antenna' + s, h * smooth(0.02, 0.05, f) * e);
      return;
    }
    // Trousers and shoes; the coat around them hangs from the hips.
    if (y < 0.33) {
      const S = OFFICIAL.side,
        a = y > S.calf[1] ? [S.thigh, S.calf] : [S.calf, S.foot],
        t = (y - a[0][1]) / (a[1][1] - a[0][1]),
        cx = a[0][0] + (a[1][0] - a[0][0]) * t,
        cz = a[0][2] + (a[1][2] - a[0][2]) * t;
      const leg =
          y < 0.116
            ? 1
            : (1 -
                smooth(0.95, 1.1, Math.hypot((ax - cx) / (0.05 + 0.17 * clamp(y - 0.15, 0, 0.15)), (z - cz) / 0.083))) *
              smooth(0.325, 0.25, y),
        k = smooth(0.215, 0.155, y),
        n = smooth(0.1, 0.065, y);
      add('pelvis', 1 - leg);
      add('thigh' + s, leg * (1 - k));
      add('calf' + s, leg * k * (1 - n));
      add('foot' + s, leg * k * n);
      return;
    }
    const a = smooth(0.3, 0.36, y),
      b = smooth(0.44, 0.5, y),
      c = smooth(0.53, 0.6, y);
    add('pelvis', 1 - a);
    add('spine_01', a * (1 - b));
    add('spine_02', b * (1 - c));
    add('spine_03', c);
  },
  eye: 'vec2(abs(vRest.x+.0085)-.0615,(y-.8255)*1.40)',
  lid: 0.0262,
  shape:
    '{ float j=(1.-smoothstep(.748,.757,position.y))*smoothstep(-.005,.030,position.y-.672-(.090-position.z)*.85)*smoothstep(.02,.09,position.z);transformed.y-=j*uTalk*.0095; }',
  paint: `
   gSkin=smoothstep(1.12,1.45,c.g/max(c.r,.004))*step(c.b,c.g)*smoothstep(.02,.05,c.g);
   gEye=(1.-smoothstep(.0225,.0245,length(e)))*face*step(.10,vRest.z)*(1.-gSkin);skin=vec3(.060,.205,.115);
#ifdef USE_COLOR
   // The lighter meshes have too few points for the eyes, so they are painted here.
   { float r=length(e*vec2(1.,1.25))/.0215,k=(1.-smoothstep(.9,1.05,r))*face*step(.10,vRest.z);c=mix(c,mix(vec3(.006),mix(vec3(.80,.36,.03),vec3(.34,.30,.22),smoothstep(.62,.74,r)),smoothstep(.26,.34,r)),k);gEye=k; }
#endif`,
};
export const DESIGNS = [TOURIST, SARA, WARDEN, BOB, OFFICIAL, TROOPER, OKAFOR, SENTINEL, IRON],
  MAYOR = 4,
  SOLDIER = 5,
  SERGEANT = 6,
  HEAVY = 7;
// Feet that bend at the ball. The Sentinel's are one piece of iron, and the others have legs of another kind.
for (const { side: L, toe, heel } of [TOURIST, SARA, WARDEN, TROOPER, OKAFOR]) {
  const z = L.foot[2] + 0.6 * (toe[2] - L.foot[2]);
  L.toes = [L.foot[0] + (toe[0] - heel[0]) * 0.6, 0.024, z];
}
DESIGNS.forEach((T, i) => learn(i, T));
const V = (a) => new THREE.Vector3(...a);
// Which bones move a point of the surface, as {bone:weight}. Regions blend across each joint so that it bends softly.
function influence(M, p, add) {
  const s = p.x < 0 ? '_r' : '_l',
    ax = Math.abs(p.x),
    y = p.y,
    J = M.side,
    q = influence.q,
    along = (a, b, c, r) => {
      // 0 before joint b, 1 after it, across a band of half-width r
      const d = influence.d.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
      return smooth(-r, r, q.set(ax - b[0], y - b[1], p.z - b[2]).dot(d));
    };
  if (y > M.fit.collar) {
    // The shirt collar ends here; above it are only the neck and head.
    const [n, h, a] = M.fit.top(p.x, ax, y, p.z);
    add('spine_03', 1 - n);
    add('neck', n * (1 - h));
    add('head', n * h * (1 - a));
    add('antenna' + s, n * h * a);
    return;
  }
  const high = smooth(0.6, 0.625, y),
    [sx, sy] = M.shoulder || [0.09, 0.6633],
    reach = (ax - sx) * 0.963 + (y - sy) * 0.275,
    K = M.fit,
    arm = y < 0.3 ? 0 : (1 - high) * K.arm(ax, y) + high * smooth(-0.03, 0.01, reach);
  if (arm > 0) {
    const e = along(J.upperarm, J.lowerarm, J.hand, 0.022),
      w = along(J.lowerarm, J.hand, J.fingers, 0.014),
      tip =
        y < K.thumbY
          ? 0
          : smooth(0, 0.02, q.set(ax - J.thumb[0], y - J.thumb[1], p.z - J.thumb[2]).dot(influence.d.set(...K.thumb))) *
            smooth(...K.thumbX, ax) *
            w,
      f = (1 - tip) * w * smooth(...K.fingers, y);
    const u = 1 - high * (1 - smooth(0.0, 0.04, reach));
    add('sleeve' + s, arm * (1 - e) * (1 - u));
    add('upperarm' + s, arm * (1 - e) * u);
    add('lowerarm' + s, arm * e * (1 - w));
    add('thumb' + s, arm * e * tip);
    add('fingers' + s, arm * e * f);
    add('hand' + s, arm * e * Math.max(0, w - tip - f));
  }
  const body = 1 - arm;
  if (body <= 0) return;
  const leg = body * (1 - smooth(...K.leg, y)),
    mid = K.split(y),
    left = smooth(-mid, mid, p.x),
    k = 1 - smooth(...K.knee, y),
    a = 1 - smooth(...K.ankle, y);
  for (const [t, w] of [
    ['_l', left * leg],
    ['_r', (1 - left) * leg],
  ]) {
    add('thigh' + t, w * (1 - k));
    add('calf' + t, w * k * (1 - a));
    add('foot' + t, w * k * a);
  }
  const t = body - leg,
    c = t * smooth(0.03, 0.085, ax) * smooth(0.64, 0.69, y) * 0.7,
    r = t - c,
    s1 = smooth(0.51, 0.55, y),
    s2 = smooth(0.57, 0.61, y),
    s3 = smooth(0.63, 0.67, y);
  add('clavicle' + s, c);
  add('pelvis', r * (1 - s1));
  add('spine_01', r * s1 * (1 - s2));
  add('spine_02', r * s2 * (1 - s3));
  add('spine_03', r * s3);
}
influence.q = new THREE.Vector3();
influence.d = new THREE.Vector3();

// Finds the separate pieces of a mesh and asks the design which of them move as one: a list of weights (or a function that adds them) or null for each point.
function pieces(pts, links, rule) {
  const out = new Array(pts.length).fill(null),
    seen = new Uint8Array(pts.length),
    box = new THREE.Box3(),
    c = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) {
    if (seen[i]) continue;
    const L = [i];
    seen[i] = 1;
    for (let k = 0; k < L.length; k++)
      for (const j of links[L[k]])
        if (!seen[j]) {
          seen[j] = 1;
          L.push(j);
        }
    if (L.length > pts.length / 5) continue;
    box.makeEmpty();
    for (const j of L) box.expandByPoint(pts[j]);
    const w = rule(box.getCenter(c));
    if (w) for (const j of L) out[j] = w;
  }
  return out;
}

// Texture seams split the surface; weights are worked out on the joined-up surface and relaxed along it, so seams never open.
// Gives the weights of four bones for each point, and after them which bones those are.
// budget: milliseconds of work before the game gets a turn. Whatever loads while somebody plays needs one.
async function skinWeights(g, M, index, passes, budget = Infinity) {
  let since = performance.now();
  const rest = async () => {
      if (performance.now() - since > budget) {
        await new Promise((r) => setTimeout(r, 4));
        since = performance.now();
      }
    },
    each = async (L, f) => {
      for (let i = 0; i < L.length; i++) {
        f(L[i], i);
        if (!(i & 63)) await rest();
      }
    };
  const p = g.attributes.position,
    by = new Map(),
    id = new Uint32Array(p.count),
    pts = [];
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4);
    let j = by.get(k);
    if (j === undefined) {
      j = pts.length;
      by.set(k, j);
      pts.push(new THREE.Vector3().fromBufferAttribute(p, i));
    }
    id[i] = j;
  }
  const N = Object.keys(index).length,
    links = pts.map(() => new Set()),
    t = g.index.array;
  for (let i = 0; i < t.length; i += 3)
    for (let k = 0; k < 3; k++) {
      links[id[t[i + k]]].add(id[t[i + ((k + 1) % 3)]]);
      links[id[t[i + k]]].add(id[t[i + ((k + 2) % 3)]]);
      if (i % 768 === 0) await rest();
    }
  const loose = M.loose && pieces(pts, links, M.loose);
  let W = new Float32Array(pts.length * N);
  await each(pts, (v, i) => {
    const l = loose?.[i],
      o = l && typeof l !== 'function' ? { ...l } : {},
      put = (n, w) => {
        if (w > 0) o[n] = (o[n] || 0) + w;
      },
      // What moves with the foot, before and behind the ball.
      add = !M.side.toes
        ? put
        : (n, w) => {
            const t = n.startsWith('foot') ? smooth(-0.014, 0.014, v.z - M.side.toes[2]) : 0;
            put(n, w * (1 - t));
            if (t) put('toes' + n.slice(4), w * t);
          };
    if (typeof l === 'function') l(v, add);
    else if (!l) M.skin ? M.skin(v, add) : influence(M, v, add);
    for (const n in o) W[i * N + index[n]] = o[n];
  });
  for (let r = 0; r < passes; r++) {
    const B = W.slice();
    await each(links, (L, i) => {
      if (L.size)
        for (let b = 0; b < N; b++) {
          let s = 0;
          for (const j of L) s += W[j * N + b];
          B[i * N + b] = W[i * N + b] * 0.5 + (s / L.size) * 0.5;
        }
    });
    W = B;
  }
  const out = new ArrayBuffer(p.count * 24),
    sw = new Float32Array(out, 0, p.count * 4),
    si = new Uint16Array(out, p.count * 16, p.count * 4),
    ord = Array.from({ length: N }, (_, b) => b);
  const best = [];
  await each(pts, (_, i) => {
    const L = ord
        .map((b) => [W[i * N + b], b])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 4),
      s = L.reduce((a, l) => a + l[0], 0) || 1;
    best.push(L.map(([w, b]) => [w / s, b]));
  });
  for (let i = 0; i < p.count; i++)
    best[id[i]].forEach(([w, b], k) => {
      si[i * 4 + k] = b;
      sw[i * 4 + k] = w;
    });
  return out;
}

// ---------- Surface ----------
// The painted texture, plus what a texture cannot do: other colours, wet eyes, eyelids, a jaw, light through skin and a soft edge of sky light.
// The lighter meshes have no texture coordinates. `photo` holds the full model seen from the front and from the back, and is projected onto them.
const HALF_W = 0.28,
  TALL = 1.0016;
// Designs with `colours` have them in the lighter meshes instead, as square roots, one for each point.
// Moves the skin of a face: uFace is smile, roundness of the lips, height of the brows, and worry (or, below zero, a frown).
// up: how much a mouth needs to look neutral, because it was sculpted sulking; gain: how far it moves.
const features = ({
  lip,
  brow,
  up = 0,
  gain = 1,
}) => `{ float S=uFace.x*${gain.toFixed(2)}+${up.toFixed(2)},ax=abs(position.x),sd=sign(position.x),on=smoothstep(.0,.05,position.z),m=on*smoothstep(.030,.004,abs(position.y-${lip.toFixed(4)})),corner=smoothstep(.012,.040,ax)*smoothstep(.090,.055,ax);
  transformed.y+=m*S*(corner*.0105-(1.-corner)*.0025);transformed.x+=sd*m*corner*(S*.004-uFace.y*.013);transformed.z+=m*(1.-smoothstep(0.,.035,ax))*uFace.y*.007;
  float b=on*smoothstep(${(brow - 0.02).toFixed(4)},${(brow - 0.006).toFixed(4)},position.y)*smoothstep(${(brow + 0.03).toFixed(4)},${(brow + 0.014).toFixed(4)},position.y)*smoothstep(.115,.095,ax),inner=smoothstep(.066,.018,ax);
  transformed.y+=b*(uFace.z*.0075+uFace.w*(inner*.0125-.0040)); }`;
export function surface(M, src, u, photo) {
  const jaw = M.jaw?.map((v) => v.toFixed(4)),
    R = M.lid.toFixed(4),
    points = !!M.colours && !src,
    W = M === TOURIST || M === SARA ? tailor(M) : null;
  const m = new THREE.MeshStandardMaterial(
    photo || points
      ? { roughness: 0.75, metalness: 0, side: THREE.DoubleSide, vertexColors: points }
      : { map: src.map, roughnessMap: src.roughnessMap, roughness: 1, metalness: 0 },
  );
  m.defines.SNOW_BODY = '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uDay: U.day });
    if (photo) s.uniforms.uPhoto = { value: photo };
    s.vertexShader =
      'varying vec3 vRest,vRestN;uniform float uTalk;uniform vec2 uLap;uniform vec4 uFace,uBuild;\n' +
      (W ? 'uniform float uKit;' + W.define : '') +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vRest=position;vRestN=normal;${M.face ? features(M.face) : ''}${jaw ? `{ float j=(1.-smoothstep(${jaw[0]},${jaw[1]},position.y))*smoothstep(${jaw[2]},${jaw[3]},position.y)*smoothstep(.0,.05,position.z);transformed.y-=j*uTalk*.0085; }` : ''}${W ? VERTEX + SHAPE : ''}${M.shape || ''}`,
      );
    s.fragmentShader =
      'varying vec3 vRest,vRestN;uniform float uDay,uLid,uTint,uPupil,uTalk,uAge;uniform vec4 uFace;uniform vec2 uGaze;uniform vec3 uLids;uniform vec3 uSkin,uShirt,uShorts,uBall,uEye;float gEye=0.,gSkin=0.;\n' +
      (W ? W.define + FRAGMENT : '') +
      (photo ? 'uniform sampler2D uPhoto;\n' : '') +
      s.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace(
          '#include <map_fragment>',
          (points
            ? 'diffuseColor.rgb=vColor.rgb*vColor.rgb;'
            : photo
              ? `{ float h=vRest.y/${TALL},x=vRest.x/${(HALF_W * 4).toFixed(2)};diffuseColor.rgb=mix(texture2D(uPhoto,vec2(.75-x,h)).rgb,texture2D(uPhoto,vec2(.25+x,h)).rgb,smoothstep(-.12,.12,vRestN.z)); }`
              : '#include <map_fragment>') +
            `
 { vec3 c=diffuseColor.rgb;float y=vRest.y,ax=abs(vRest.x),rg=c.r/max(c.g,.01);vec2 e=${M.eye};vec2 gz=vec2(uGaze.x*sign(vRest.x),uGaze.y);float face=step(.03,vRest.z),cover=1.;vec3 skin;${M.paint}${W ? '\n   if(uTint>0.)dress(c);' : ''}
${M.face?.open ? `{ float w=.030-uFace.y*.010,o=smoothstep(.10,.35,uTalk)*step(.04,vRest.z)*smoothstep(w,w-.006,ax),h=(y-${jaw[0]})/${(M.jaw[1] - M.jaw[0]).toFixed(4)};o*=smoothstep(-.25,.10,h)*smoothstep(1.25,.95,h);c=mix(c,mix(vec3(.16,.030,.035),vec3(.012,.004,.006),smoothstep(.15,.55,h)),o);gSkin*=1.-o*.6; }` : ''}
   ${W ? AGE(M.face.lip, M.face.brow, R) : ''}
   float shut=max(uLid,uLids.x),lid=step(length(e),${R})*face*cover*max(step(${R}*(1.045-2.09*shut)+e.x*uLids.z*(1.-uLid),e.y)*step(.02,shut),step(e.y,-${R}*(1.045-2.09*uLids.y))*step(.02,uLids.y));
   diffuseColor.rgb=mix(c,skin*(.65+.2*smoothstep(-.03,.03,e.y)),lid);gEye*=1.-lid;gSkin=max(gSkin,lid); }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 roughnessFactor=mix(mix(${W ? 'mix(clamp(roughnessFactor,.35,1.),.88,gCloth)' : 'clamp(roughnessFactor,.35,1.)'},.46,gSkin*.7),.06,gEye);`,
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (src ? FINE : ''))
        .replace(
          '#include <opaque_fragment>',
          `{ float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float sky=.4+.6*clamp(dot(normal,up)*.5+.5,0.,1.);
   outgoingLight+=diffuseColor.rgb*gSkin*f*f*.20*(.15+.85*uDay);
   outgoingLight+=(diffuseColor.rgb*.8+vec3(.08,.11,.15))*pow(f,3.5)*.42*sky*(.2+.8*uDay);${W ? ' roughness_=0.;outgoingLight+=diffuseColor.rgb*gShine*(.10+.5*(1.-uDay));'.replace(' roughness_=0.;', ' ') : ''}${M.glow ? ` outgoingLight+=diffuseColor.rgb*gEye*${M.glow.toFixed(2)};` : ''} }
 #include <opaque_fragment>`,
        );
  };
  m.customProgramCacheKey = () => 'resident-' + M.file + !!src;
  return m;
}
// Photograph the full model from both sides. Slightly swollen copies go behind it, so that the colours run past the outline.
function photograph(R, g, map) {
  const t = new THREE.WebGLRenderTarget(1152, 1024, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    }),
    cam = new THREE.OrthographicCamera(-HALF_W, HALF_W, TALL / 2, -TALL / 2, 0.1, 4),
    mat = new THREE.MeshBasicMaterial({ map }),
    old = R.getRenderTarget(),
    auto = R.autoClear,
    shadow = R.shadowMap.needsUpdate;
  t.texture.anisotropy = 4;
  R.autoClear = false;
  R.shadowMap.needsUpdate = false;
  R.setRenderTarget(t);
  R.clear();
  for (const d of [0.016, 0.008, 0.003, 0]) {
    const q = new THREE.BufferGeometry(),
      p = g.attributes.position.clone(),
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++)
      p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
    q.setAttribute('position', p);
    q.setAttribute('uv', g.attributes.uv);
    q.setIndex(g.index);
    const mesh = new THREE.Mesh(q, mat),
      scene = new THREE.Scene();
    mesh.frustumCulled = false;
    scene.add(mesh);
    R.clearDepth();
    for (const k of [1, -1]) {
      cam.position.set(0, TALL / 2, k * 2);
      cam.lookAt(0, TALL / 2, 0);
      cam.updateMatrixWorld();
      t.viewport.set(k > 0 ? 0 : 576, 0, 576, 1024);
      R.setRenderTarget(t);
      R.render(scene, cam);
    }
    q.dispose();
  }
  t.viewport.set(0, 0, 1152, 1024);
  R.setRenderTarget(old);
  R.autoClear = auto;
  R.shadowMap.needsUpdate = shadow;
  mat.dispose();
  return t.texture;
}

// ---------- A design ----------
// Where the mouth is, from the joint of the head: the foremost place on the middle line at the height of the jaw.
function lips(P, T) {
  let z = -1;
  if (!T.jaw) return [0, 0.1];
  const [a, b] = [T.jaw[2], T.jaw[1]];
  for (let i = 0; i < P.count; i++)
    if (Math.abs(P.getX(i)) < 0.015 && P.getY(i) > a && P.getY(i) < b) z = Math.max(z, P.getZ(i));
  return [(a + b) / 2 - T.centre.head[1] - 0.012, z - T.centre.head[2] + 0.022];
}
export class Model {
  constructor(table) {
    this.table = table;
    this.index = {};
    this.names = [];
    const T = table;
    for (const n in T.centre) this.name(n);
    for (const s of ['_l', '_r']) for (const n in T.side) this.name(n + s);
  }
  name(n) {
    this.index[n] = this.names.length;
    this.names.push(n);
  }
  async load(renderer) {
    this.levels = await this.meshes(['', '-mid', '-far'], [5, 2, 1], this.table.later ? 6 : Infinity, (m) => {
      this.source = m;
      if (m.map) m.map.anisotropy = 8;
    });
    this.lips = lips(this.levels[0].attributes.position, this.table);
    if (!this.table.colours) this.photo = city.still(() => photograph(renderer, this.levels[0], this.source.map));
    return this;
  }
  // The files with these endings, each standing on the ground and with its bones. passes: how often the weights are smoothed.
  async meshes(ends, passes, budget, first) {
    const { GLTFLoader } = await import('../vendor/three/addons/loaders/GLTFLoader.js'),
      L = new GLTFLoader(),
      files = await Promise.all(
        ends.map((v) => L.loadAsync(new URL('../assets/' + this.table.file + v + '.glb', import.meta.url).href)),
      ),
      out = [];
    for (const [i, f] of files.entries()) {
      let mesh;
      f.scene.updateMatrixWorld(true);
      f.scene.traverse((o) => {
        if (o.isMesh) mesh = o;
      });
      const g = mesh.geometry;
      g.applyMatrix4(mesh.matrixWorld);
      if (this.table.unit) g.scale(this.table.unit, this.table.unit, this.table.unit);
      g.translate(this.table.aside || 0, this.table.lift ?? LIFT, 0);
      // Which bone moves which point takes a second or two for everybody together, so it is kept until the mesh or a module here changes.
      const file = 'assets/' + this.table.file + ends[i] + '.glb',
        n = g.attributes.position.count * 4;
      const b = await kept(
        this.table.file + ends[i],
        (p) => p === file || /^people\/.*\.js$/.test(p),
        n * 6,
        () => skinWeights(g, this.table, this.index, passes[i], budget),
      );
      g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(b, 0, n), 4));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(b, n * 4, n), 4));
      out.push(g);
      if (!i) first?.(mesh.material);
      await new Promise((r) => setTimeout(r));
    }
    return out;
  }
  // Two lighter meshes yet, for people far away and in the stands (throng.js).
  async lighten() {
    return (this.light = await this.meshes(['-crowd', '-stand'], [1, 0], Infinity));
  }
}

// ---------- The resident ----------
const UP_CLOSE = 8,
  NEARBY = 22;
// The mouth follows what is being said (voices.js).
const jaw = (p, t) => (p.voice ? 1.25 * mouth(p.voice.u, t - p.voice.t0) : 0);
// Where elbows point: down, a little out and back.
const NATURAL = { _l: [0.45, -1, -0.35], _r: [-0.45, -1, -0.35] };
export class Resident {
  constructor(scene, model) {
    this.scene = scene;
    this.model = model;
    this.D = new Map();
    this.G = { L: new THREE.Matrix4(), R: new THREE.Matrix4() };
    this.grip = 0;
    this.clock = 0;
    this.level = -1;
    const c = () => ({ value: new THREE.Color(1, 1, 1) });
    this.u = {
      uTalk: { value: 0 },
      uLap: { value: new THREE.Vector2() },
      uLid: { value: 0 },
      uFace: { value: new THREE.Vector4() },
      uGaze: { value: new THREE.Vector2() },
      uLids: { value: new THREE.Vector3() },
      uPupil: { value: 1 },
      uBuild: { value: new THREE.Vector4() },
      uAge: { value: 0 },
      uTint: { value: 1 },
      uKit: { value: 0 },
      uPrint: { value: 0 },
      uExtra: c(),
      uSkin: c(),
      uShirt: c(),
      uShorts: c(),
      uBall: c(),
      uEye: c(),
    };
    this.id = new THREE.Quaternion();
    this.q = new THREE.Quaternion();
    this.q2 = new THREE.Quaternion();
    this.yawI = new THREE.Quaternion();
    this.m = new THREE.Matrix4();
    this.root = new THREE.Matrix4();
    this.v = new THREE.Vector3();
    this.w = new THREE.Vector3();
    for (const n of ['p1', 'p2', 'd1', 'd2', 'there']) this[n] = new THREE.Vector3();
    this.turn = new THREE.Quaternion();
    this.now = new THREE.Quaternion();
    this.PALM = [0.012, -0.085, 0.012];
    this.poles = NATURAL;
    this.sway = { a: 0, b: 0, va: 0, vb: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), on: false };
    this.build(model);
  }
  build(model) {
    const M = model.table,
      B = (this.B = {}),
      list = (this.bones = []),
      group = (this.group = new THREE.Group()),
      PAR = M.parent ? { ...PARENT, ...M.parent } : PARENT;
    const bone = (n, pos, par) => {
      const o = new THREE.Bone(),
        b = (B[n] = { o, pos: V(pos), parent: par ? B[par] : null, goal: null, now: new THREE.Quaternion() });
      o.name = n;
      list.push(b);
      o.position.copy(b.pos);
      if (b.parent) {
        o.position.sub(b.parent.pos);
        b.parent.o.add(o);
      }
    };
    for (const n in M.centre) bone(n, M.centre[n], PAR[n]);
    for (const [s, k] of [
      ['_l', 1],
      ['_r', -1],
    ])
      for (const n in M.side) {
        const [x, y, z] = M.side[n],
          par = PAR[n];
        bone(n + s, [x * k, y, z], M.centre[par] ? par : par + s);
      }
    this.joints(M, B);
    group.add(B.pelvis.o);
    group.updateMatrixWorld(true);
    this.flesh(model, list);
    group.visible = false;
    this.scene.add(group);
  }
  // The surface over the bones. The player's body (human.js) has another.
  flesh(model, list) {
    const M = model.table,
      group = this.group,
      bones = new THREE.Skeleton(list.map((b) => b.o)),
      full = surface(M, model.source, this.u),
      light = surface(M, null, this.u, model.photo);
    this.bodies = model.levels.map((g, i) => {
      const q = new THREE.SkinnedMesh(g, i ? light : full);
      q.bind(bones, new THREE.Matrix4());
      q.frustumCulled = false;
      q.receiveShadow = true;
      q.visible = false;
      group.add(q);
      return q;
    });
  }
  joints(M, B) {
    // The turn that takes each limb from the way it was sculpted to straight down, which is how the game's poses start.
    for (const [a, b] of [
      ['upperarm', 'lowerarm'],
      ['lowerarm', 'hand'],
      ['hand', 'fingers'],
      ['thigh', 'calf'],
      ['calf', 'foot'],
    ])
      for (const s of ['_l', '_r'])
        B[a + s].down = new THREE.Quaternion().setFromUnitVectors(
          B[b + s].pos
            .clone()
            .sub(B[a + s].pos)
            .normalize(),
          DOWN,
        );
    this.hip = B.thigh_l.pos.clone().add(B.thigh_r.pos).multiplyScalar(0.5);
    this.size = 0.902 / this.hip.y;
    this.hipLocal = this.hip.clone().sub(B.pelvis.pos);
    this.soles = this.under(M, B);
  }
  // Where each foot touches the ground: at the heel, the ball and the tip of the toes, each as seen from the bone it hangs on.
  under(M, B) {
    return [
      ['_l', 1],
      ['_r', -1],
    ].map(([s, k]) => {
      const foot = B['foot' + s],
        toes = B['toes' + s],
        at = ([x, y, z], b) => ({ b: b.o, v: V([x * k, y, z]).sub(b.pos) }),
        T = M.side.toes;
      return { s, pts: [at(M.heel, foot), ...(toes ? [at([T[0], 0, T[2]], foot)] : []), at(M.toe, toes || foot)] };
    });
  }
  // A new wearer: their colours, and a head and antennae of their own size.
  wear(p) {
    this.p = p;
    const u = this.u;
    u.uTint.value = p.original ? 0 : 1;
    u.uSkin.value.copy(p.skin);
    u.uShirt.value.copy(p.top);
    u.uShorts.value.copy(p.bottom);
    u.uBall.value.copy(p.hair);
    u.uEye.value.copy(p.eye);
    const a = p.original ? 0.5 : (p.seed * 7.13) % 1,
      b = p.original ? 0.5 : (p.seed * 3.77) % 1;
    this.B.head.o.scale.setScalar(p.kid ? 1.22 : 0.9 + a * 0.22);
    for (const s of ['_l', '_r']) this.B['antenna' + s].o.scale.setScalar(0.75 + b * 0.5);
    if (this.worn) for (const o of this.worn) o.removeFromParent();
    this.worn = [];
    if (this.model.table === TOURIST || this.model.table === SARA) {
      const o = p.original,
        kit = o ? '' : p.kit || '';
      u.uKit.value = kitOf(kit);
      u.uPrint.value = o || kit ? 0 : p.print || 0;
      u.uExtra.value.copy(p.wrap || p.over || p.hair);
      for (const [bone, g] of gear(
        p.inspector ? 'sunhat' : kit || (o ? null : p.extra),
        p.wrap || p.over || p.hair,
        this.model.table,
      )) {
        const q = new THREE.Mesh(g, gearMaterial);
        q.frustumCulled = false;
        q.receiveShadow = true;
        this.B[bone].o.add(q);
        this.worn.push(q);
      }
    }
    {
      const b = p.original ? null : p.build;
      u.uBuild.value.set(b?.belly || 0, b?.chest || 0, b?.hips || 0, b?.limbs || 0);
      u.uAge.value = b?.age || 0;
    }
    this.wide = 1 + (p.wide - 1) * 0.6;
    this.level = -1;
    this.sway.on = false;
    this.grip = 0;
  }
  // Levels overlap a little, so nobody flickers between two of them at the border.
  detail(d, allowFull) {
    const k = this.level,
      a = UP_CLOSE * (k === 0 ? 1.12 : 1),
      b = NEARBY * (k >= 0 && k < 2 ? 1.1 : 1),
      n = d < a && allowFull ? 0 : d < b ? 1 : 2;
    if (n !== k) {
      this.level = n;
      this.bodies.forEach((q, i) => (q.visible = i === n));
    }
  }
  // Joint matrices arrive in world space, exactly as the simple body uses them.
  take(name, m, extra) {
    let q = this.D.get(name);
    if (!q) this.D.set(name, (q = new THREE.Quaternion()));
    this.m.extractRotation(m);
    q.setFromRotationMatrix(this.m).premultiply(this.yawI);
    if (extra) q.multiply(extra);
    return q;
  }
  begin(p) {
    this.yawI.setFromAxisAngle(Y, -p.yaw);
  }
  trunk(root, T, H) {
    this.take('pelvis', root);
    this.take('chest', T);
    this.take('head', H);
    this.root.copy(root);
  }
  // Big hands and a loose shirt need arms that hang a little wider than the simple body's.
  limbs(k, A, F, Q, h, n, foot, bent = 0) {
    const wide = this.model.table.spread;
    const s = k > 0 ? '_l' : '_r';
    this.take('upperarm' + s, A, this.q2.setFromAxisAngle(Z, k * wide));
    this.take('lowerarm' + s, F, this.q2.setFromAxisAngle(Z, k * (wide ? 0.1 : 0)));
    this.take('hand' + s, Q);
    this.take('thigh' + s, h, this.q2.setFromAxisAngle(Z, k * 0.06));
    this.take('calf' + s, n, this.q2.setFromAxisAngle(Z, k * 0.03));
    const f = this.take('foot' + s, foot, this.q2.setFromAxisAngle(Y, k * 0.12)),
      toes = this.B['toes' + s];
    if (toes)
      if (bent) (toes.goal = toes.kept ||= new THREE.Quaternion()).copy(f).multiply(this.q2.setFromAxisAngle(X, -bent));
      else toes.goal = null;
    (k > 0 ? this.G.L : this.G.R).copy(Q);
  }
  goal(n, q) {
    const b = this.B[n];
    b.goal ||= new THREE.Quaternion();
    b.goal.copy(q);
    if (b.down) b.goal.multiply(b.down);
  }
  pose() {
    for (const b of this.bones) {
      const par = b.parent;
      b.now.copy(b.goal || (par ? par.now : this.id));
      b.o.quaternion.copy(par ? this.q.copy(par.now).invert() : this.id).multiply(b.now);
    }
    this.group.updateMatrixWorld(true);
  }
  lowest(f) {
    let y = 1e9;
    for (const { b, v } of f.pts) {
      const e = b.matrixWorld.elements;
      y = Math.min(y, e[1] * v.x + e[5] * v.y + e[9] * v.z + e[13]);
    }
    return y;
  }
  // From the wrist to what the hand holds, for a hand turned by q (as in the poses), in the wearer's own directions.
  palm(s, q, out) {
    const [x, y, z] = this.PALM;
    return out.set(s === '_l' ? -x : x, y, z).applyQuaternion(q);
  }
  // Bends one arm so that its hand holds `at` (in the world). The hand keeps its place on the forearm.
  bendTo(s, at, curl) {
    const B = this.B,
      S = this.S,
      up = B['upperarm' + s],
      lo = B['lowerarm' + s],
      ha = B['hand' + s],
      from = this.p1.setFromMatrixPosition(up.o.matrixWorld).sub(this.group.position).applyQuaternion(this.yawI),
      to = this.p2,
      hand = this.now.copy(this.D.get('hand' + s)),
      a = up.pos.distanceTo(lo.pos) * S,
      b = lo.pos.distanceTo(ha.pos) * S;
    for (let i = 0; i < 3; i++) {
      to.copy(at)
        .sub(this.group.position)
        .applyQuaternion(this.yawI)
        .sub(this.palm(s, hand, this.w));
      const P = from.toArray(),
        Q = to.toArray(),
        K = bend(P, Q, a, b, (this.poles || ELBOW)[s], [0, 0, 0]);
      this.d1.set(K[0] - P[0], K[1] - P[1], K[2] - P[2]).normalize();
      this.d2.set(Q[0] - K[0], Q[1] - K[1], Q[2] - K[2]).normalize();
      for (const [n, d] of [
        ['upperarm', this.d1],
        ['lowerarm', this.d2],
      ]) {
        const q = this.D.get(n + s);
        this.turn.setFromUnitVectors(this.v.copy(DOWN).applyQuaternion(q), d);
        this.goal(n + s, this.q.copy(q).premultiply(this.turn));
      }
      hand.copy(this.D.get('hand' + s)).premultiply(this.turn);
    }
    this.goal('hand' + s, hand);
    for (const n of ['fingers', 'thumb'])
      B[n + s].goal
        .copy(B['hand' + s].goal)
        .multiply(
          this.q.setFromAxisAngle(Z, (s === '_l' ? 1 : -1) * (n === 'thumb' ? 0.35 : -0.75) * (curl ?? this.grip)),
        );
    B['sleeve' + s].goal.slerpQuaternions(B['clavicle' + s].goal, up.goal, 0.5);
  }
  // Hands that touch something (reach.js): each arm is bent from where the pose has it to the place, as far as it is on its way.
  hold(touch, p) {
    const B = this.B,
      g = this.group;
    let bent = false;
    for (const i of [0, 1]) {
      const h = touch[i],
        s = i ? '_r' : '_l';
      if (h.k <= 0 && !h.level) continue;
      const at = this.there
        .setFromMatrixPosition(B['hand' + s].o.matrixWorld)
        .add(this.palm(s, this.D.get('hand' + s), this.w).applyQuaternion(g.quaternion));
      let low = false;
      if (h.level && at.y < h.level + 0.02) {
        at.y = h.level + 0.02;
        low = true;
      }
      if (h.mouth) {
        const [y0, y1] = this.model.lips;
        this.v.set(-0.014, y0, y1).applyMatrix4(B.head.o.matrixWorld);
        at.lerp(this.v, h.k);
      } else if (h.k > 0) {
        this.v.set(h.x, h.y, h.z);
        at.lerp(this.v, h.k);
      } else if (!low) continue;
      this.bendTo(s, at, h.k > 0 ? h.curl * h.k : undefined);
      const D = this.D.get('hand' + s);
      D.copy(this.now);
      this.q.copy(g.quaternion).multiply(D);
      const G = i ? this.G.R : this.G.L,
        k = p.scale;
      G.compose(this.v.setFromMatrixPosition(G), this.q, this.w.setScalar(k));
      bent = true;
    }
    if (bent) this.pose();
  }
  // What the face shows (faces.js).
  express(f) {
    const u = this.u;
    if (!f) {
      u.uFace.value.set(0, 0, 0, 0);
      u.uGaze.value.set(0, 0);
      u.uLids.value.set(0, 0, 0);
      u.uPupil.value = 1;
      return;
    }
    u.uFace.value.set(f.smile, f.round, f.brow, f.worry);
    u.uGaze.value.set(f.x * 0.0165, f.y * 0.022);
    u.uLids.value.set(f.lid, f.low, Math.max(0, -f.worry) * 0.55);
    u.uPupil.value = f.pupil;
  }
  // What the antennae feel: how the head was thrown about since the last frame.
  whip(dt) {
    const B = this.B,
      w = this.sway;
    const hp = this.v.setFromMatrixPosition(B.head.o.matrixWorld);
    if (dt > 0) {
      if (!w.on || hp.distanceTo(w.p) > 1) {
        w.on = true;
        w.v.set(0, 0, 0);
        w.a = w.b = w.va = w.vb = 0;
      } else {
        const nv = this.w.subVectors(hp, w.p).divideScalar(dt).applyQuaternion(this.yawI),
          ax = nv.x - w.v.x,
          ay = nv.y - w.v.y,
          az = nv.z - w.v.z;
        w.va += (-w.a * 190 - w.va * 7) * dt - clamp(az * 0.9 + ay * 0.8, -2, 2);
        w.vb += (-w.b * 190 - w.vb * 7) * dt + clamp(ax * 0.9, -2, 2);
        w.a = clamp(w.a + w.va * dt, -0.55, 0.55);
        w.b = clamp(w.b + w.vb * dt, -0.55, 0.55);
        w.v.copy(nv);
      }
      w.p.copy(hp);
    }
  }
  // Puts the soles on the ground, or on whatever is under each of them.
  stand(p, { S, feet, seated, airborne }) {
    const B = this.B,
      D = this.D,
      q = this.q2,
      po = B.pelvis.o.position;
    const low = this.soles.map((f, i) => this.lowest(f) - p.y - (feet && !seated ? feet[i] : 0));
    // These legs have other proportions than the simple body's. Sitting: slide the feet forward until they rest on the floor. Otherwise: stand on it.
    if (seated) {
      let moved = false;
      this.soles.forEach((f, i) => {
        if (low[i] >= 0) return;
        const n = 'calf' + f.s,
          L = B['foot' + f.s].pos.distanceTo(B[n].pos) * S,
          d = this.v.copy(DOWN).applyQuaternion(D.get(n)),
          now = Math.acos(clamp(-d.y, -1, 1)),
          want = Math.acos(clamp(-d.y + low[i] / L, -1, 1));
        this.goal(n, q.setFromAxisAngle(X, -(want - now) * (d.z < -0.02 ? -1 : 1)).multiply(D.get(n)));
        moved = true;
      });
      if (moved) this.pose();
    } else {
      const m = Math.min(...low),
        fix = m < 0 ? -m : airborne ? 0 : -Math.min(m, 0.07);
      if (Math.abs(fix) > 0.0005) {
        po.y += fix / S;
        this.group.updateMatrixWorld(true);
      }
    }
  }
  finish(
    p,
    t,
    { grip = false, seated = false, lying = false, airborne = false, feet = null, touch = null, face = null } = {},
  ) {
    const B = this.B,
      D = this.D,
      u = this.u,
      g = this.group,
      S = this.size * p.scale,
      SW = S * this.wide,
      dt = clamp(t - this.clock, 0, 0.05);
    this.clock = t;
    const blink = (t + p.seed) % 4.3;
    u.uLid.value = p.act === 'sleep' || p.act === 'down' ? 1 : blink < 0.17 ? Math.sin((blink / 0.17) * Math.PI) : 0;
    u.uTalk.value = jaw(p, t);
    this.express(face);
    g.position.set(p.x, p.y, p.z);
    g.quaternion.setFromAxisAngle(Y, p.yaw);
    g.scale.set(SW, S, SW);
    const pel = D.get('pelvis'),
      chest = D.get('chest'),
      head = D.get('head'),
      q = this.q2;
    this.goal('pelvis', pel);
    for (const [n, k] of [
      ['spine_01', 0.35],
      ['spine_02', 0.7],
      ['spine_03', 1],
    ])
      this.goal(n, q.slerpQuaternions(pel, chest, k));
    this.goal('neck', q.slerpQuaternions(chest, head, 0.5));
    this.goal('head', head);
    this.grip += (Number(grip) - this.grip) * Math.min(1, dt * 9); // 1 closes the hand around a prop, 2 all the way around a pistol
    for (const k of [1, -1]) {
      const s = k > 0 ? '_l' : '_r',
        lift = clamp((this.v.copy(DOWN).applyQuaternion(D.get('upperarm' + s)).y + 1) / 2);
      // Shoulders rise with a raised arm.
      this.goal('clavicle' + s, q.setFromAxisAngle(Z, k * lift * 0.4).premultiply(chest));
      for (const n of ['upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot']) this.goal(n + s, D.get(n + s));
      // Halfway between chest and arm, so that a raised arm does not crumple the shirt.
      const half = B['sleeve' + s];
      (half.goal ||= new THREE.Quaternion()).slerpQuaternions(B['clavicle' + s].goal, B['upperarm' + s].goal, 0.5);
      const c = k < 0 || p.soldier || p.fist ? this.grip : 0,
        h = B['hand' + s].goal;
      B['fingers' + s].goal = (B['fingers' + s].goal || new THREE.Quaternion())
        .copy(h)
        .multiply(q.setFromAxisAngle(Z, -k * c * 0.75));
      B['thumb' + s].goal = (B['thumb' + s].goal || new THREE.Quaternion())
        .copy(h)
        .multiply(q.setFromAxisAngle(Z, k * c * 0.35));
    }
    // Antennae are springs: they lag behind when the head moves, and never quite stop.
    const w = this.sway,
      B2 = 1.6;
    for (const [s, k] of [
      ['_l', 1],
      ['_r', -1],
    ])
      B['antenna' + s].goal = (B['antenna' + s].goal || new THREE.Quaternion())
        .copy(head)
        .multiply(q.setFromAxisAngle(X, w.a + Math.sin(t * B2 + k) * 0.035))
        .multiply(q.setFromAxisAngle(Z, w.b + Math.sin(t * 1.1 + k * 2) * 0.03));
    for (const [s, c] of [
      ['_l', 'x'],
      ['_r', 'y'],
    ])
      u.uLap.value[c] = smooth(
        0.45,
        1.35,
        Math.acos(
          clamp(
            this.v
              .copy(DOWN)
              .applyQuaternion(D.get('thigh' + s))
              .dot(this.w.copy(DOWN).applyQuaternion(pel)),
            -1,
            1,
          ),
        ),
      );
    // Hip joints go where the simple body has them.
    const e = this.root.elements,
      po = B.pelvis.o.position;
    po.copy(
      this.v
        .set(e[12] - e[4] * 0.02 - p.x, e[13] - e[5] * 0.02 - p.y, e[14] - e[6] * 0.02 - p.z)
        .applyQuaternion(this.yawI)
        .divide(this.w.set(SW, S, SW)),
    ).sub(this.w.copy(this.hipLocal).applyQuaternion(pel));
    g.visible = true;
    this.pose();
    if (!lying) this.stand(p, { S, feet, seated, airborne });
    this.S = S;
    if (touch && !lying) this.hold(touch, p);
    this.whip(dt);
    // Things are held in the palm, which is further from the wrist than on the simple body.
    for (const [k, n, i] of [
      ['L', 'hand_l', -1],
      ['R', 'hand_r', 1],
    ]) {
      this.v
        .set(i * 0.035, -0.075, -0.025)
        .applyQuaternion(this.q.copy(g.quaternion).multiply(D.get(n)))
        .add(this.w.setFromMatrixPosition(B[n].o.matrixWorld));
      this.G[k].setPosition(this.v);
    }
  }
}

// ---------- The trooper ----------
// The poses say roughly where the hands are. The rifle is laid from the right hand, level and at the shoulder when it is raised, and both arms are then bent to it.
const HOLD = { palm: [0.035, -0.15, -0.015], at: [0.05, 0.015, 0.3], fore: 0.27 };
const ELBOW = { _l: [0.35, -1, 0], _r: [-0.75, -0.75, -0.15] };
export class Trooper extends Resident {
  constructor(...a) {
    super(...a);
    this.raised = 0;
    this.held = this.model.table.hold || HOLD;
    this.PALM = this.held.palm;
    this.poles = null;
    this.gun = new THREE.Vector3();
    this.barrel = new THREE.Vector3();
    this.fore = new THREE.Vector3();
  }
  wear(p) {
    super.wear(p);
    this.raised = 0;
  }
  finish(p, t, o) {
    const dt = clamp(t - this.clock, 0, 0.05);
    super.finish(p, t, o);
    if (p.state === 'down' || p.unarmed) return;
    const S = (this.S = this.size * p.scale),
      B = this.B,
      f = this.barrel,
      g = this.gun,
      w = (this.raised += ((p.act === 'ready' ? 1 : 0) - this.raised) * Math.min(1, dt * 9)),
      wrist = (s, out) =>
        out
          .setFromMatrixPosition(B['hand' + s].o.matrixWorld)
          .add(this.palm(s, this.D.get('hand' + s), this.w).applyQuaternion(this.group.quaternion));
    wrist('_r', g);
    wrist('_l', f);
    f.sub(g).normalize();
    const ahead = this.v.set(0, 0, 1).applyQuaternion(this.group.quaternion);
    f.lerp(ahead, w).normalize();
    this.d1
      .set(...this.held.at)
      .applyQuaternion(this.group.quaternion)
      .add(this.d2.setFromMatrixPosition(B.upperarm_r.o.matrixWorld));
    g.lerp(this.d1, w);
    if (w > 0.01) this.bendTo('_r', g);
    this.bendTo('_l', this.fore.copy(g).addScaledVector(f, this.held.fore));
    this.pose();
  }
}

// ---------- Six legs ----------
// The trunk follows the same poses as everybody else's. The feet are planted on the ground and step by themselves (legs.js),
// and the hands go wherever the simple body has them; when they have nothing to do they hang, and swing a little.
const RAISE = 0.05,
  NORTH = new THREE.Vector3(),
  frameA = new THREE.Matrix4(),
  frameB = new THREE.Matrix4();
export class Hexapod extends Resident {
  joints(M, B) {
    this.size = M.size;
    this.gait = new Gait(
      [1, -1].flatMap((k) =>
        LEGS.map((l) => ({ x: l.home[0] * k, z: l.home[1], group: k > 0 ? l.group : 1 - l.group })),
      ),
    );
    this.high = null;
    this.busy = [0, 0];
    this.curl = 0;
    this.sit = 0;
    this.spread = 1;
    this.at = new THREE.Vector3();
    this.pole = new THREE.Vector3();
    this.headAt = new THREE.Vector3();
    this.palms = [new THREE.Vector3(), new THREE.Vector3()];
    this.level3 = new THREE.Quaternion();
    const chain = (a, b, c) => {
      const u = b.clone().sub(a),
        v = c.clone().sub(b);
      return { a: u.length(), b: v.length(), u, v, n: new THREE.Vector3().crossVectors(u, v).normalize() };
    };
    this.legs = [
      ['_l', 1],
      ['_r', -1],
    ].flatMap(([s, k]) =>
      LEGS.map((l, i) => {
        const n = i + 1,
          j = chain(B['thigh' + n + s].pos, B['shin' + n + s].pos, B['foot' + n + s].pos),
          sole = V([l.sole[0] * k, 0, l.sole[2]]);
        return {
          ...j,
          k,
          i,
          names: ['thigh' + n + s, 'shin' + n + s, 'foot' + n + s],
          up: B['foot' + n + s].pos.clone().sub(sole),
          way: Math.atan2(sole.x - B['thigh' + n + s].pos.x, sole.z - B['thigh' + n + s].pos.z),
        };
      }),
    );
    this.arms = [
      ['_l', 1],
      ['_r', -1],
    ].map(([s, k]) => ({
      ...chain(B['upperarm' + s].pos, B['lowerarm' + s].pos, B['hand' + s].pos),
      k,
      s,
      hang: B['hand' + s].pos.clone().sub(B['upperarm' + s].pos),
    }));
    for (const s of ['_l', '_r'])
      B['hand' + s].down = new THREE.Quaternion().setFromUnitVectors(
        B['fingers' + s].pos
          .clone()
          .sub(B['hand' + s].pos)
          .normalize(),
        DOWN,
      );
  }
  wear(p) {
    super.wear(p);
    this.wide = 1;
    this.gait.on = false;
    this.high = null;
    this.busy = [0, 0];
    this.curl = 0;
    this.sit = 0;
  }
  trunk(root, T, H) {
    super.trunk(root, T, H);
    this.headAt.setFromMatrixPosition(H);
  }
  limbs(k, A, F, Q) {
    this.take('hand' + (k > 0 ? '_l' : '_r'), Q);
    const G = k > 0 ? this.G.L : this.G.R;
    G.copy(Q);
    this.palms[k > 0 ? 0 : 1].setFromMatrixPosition(Q);
  }
  // From the world to the body's own space: metres to mesh units, facing +z.
  inside(v, p) {
    v.x -= p.x;
    v.y -= p.y;
    v.z -= p.z;
    return v.applyQuaternion(this.yawI).divideScalar(this.S);
  }
  // Where a joint is, given how the bones above it are turned.
  joint(b, out) {
    if (!b.parent) return out.copy(b.o.position);
    const L = [];
    for (let q = b; q.parent; q = q.parent) L.push(q);
    out.copy(L[L.length - 1].parent.o.position);
    for (let i = L.length - 1; i >= 0; i--)
      out.add(this.w.copy(L[i].pos).sub(L[i].parent.pos).applyQuaternion(L[i].parent.goal));
    return out;
  }
  // Turn a bone so that it points along `dir`, keeping the plane in which its limb bends.
  aim(name, rest, restN, dir, n) {
    const z = this.v;
    const f = (m, d, q) => {
      const x = this.q2x.copy(d).normalize(),
        y = z.crossVectors(q, x).normalize();
      return m.makeBasis(x, y, NORTH.crossVectors(x, y));
    };
    f(frameA, rest, restN).transpose();
    f(frameB, dir, n).multiply(frameA);
    const b = this.B[name];
    (b.goal ||= new THREE.Quaternion()).setFromRotationMatrix(frameB);
  }
  limb(L, names, from, to) {
    const P = [from.x, from.y, from.z],
      Q = [to.x, to.y, to.z],
      K = bend(P, Q, L.a, L.b, [this.pole.x, this.pole.y, this.pole.z], [0, 0, 0]),
      u = this.la.set(K[0] - P[0], K[1] - P[1], K[2] - P[2]),
      v = this.lb.set(Q[0] - K[0], Q[1] - K[1], Q[2] - K[2]),
      n = this.ln.crossVectors(u, v);
    if (n.lengthSq() < 1e-9) n.copy(L.n);
    this.aim(names[0], L.u, L.n, u, n);
    this.aim(names[1], L.v, L.n, v, n);
  }
  finish(p, t, { grip = false, seated = false, cur, moving = false, umbrella = false, ground, wall } = {}) {
    const B = this.B,
      D = this.D,
      u = this.u,
      g = this.group,
      S = (this.S = this.size * p.scale),
      gap = t - this.clock,
      dt = clamp(gap, 0, 0.05),
      q = this.q2;
    this.clock = t;
    if (gap > 0.5) {
      this.gait.on = false;
      this.high = null;
    }
    this.q2x ||= new THREE.Vector3();
    this.la ||= new THREE.Vector3();
    this.lb ||= new THREE.Vector3();
    this.ln ||= new THREE.Vector3();
    u.uLid.value = 0;
    u.uTalk.value = jaw(p, t);
    g.position.set(p.x, p.y, p.z);
    g.quaternion.setFromAxisAngle(Y, p.yaw);
    g.scale.setScalar(S);
    // Knocked over backwards he lies on his back with his legs curled up; forwards, he goes flat. He sleeps on his belly.
    const out = p.state === 'down',
      bed = p.act === 'sleep' && !out,
      back = out && p.fall > 0,
      flat = out && !back,
      lie = cur[J.lie],
      up = bed ? p.spot?.h || 0.5 : 0,
      ease = (k) => Math.min(1, dt * k);
    const pel = D.get('pelvis'),
      chest = D.get('chest'),
      head = D.get('head');
    if (bed || flat) {
      pel.identity();
      chest.identity();
      head.setFromAxisAngle(X, 0.45 * lie);
    }
    // At a table he sits up, or his head would be in the monitor.
    this.sit += ((seated ? 1 : 0) - this.sit) * ease(5);
    if (this.sit > 0.001) chest.multiply(q.setFromAxisAngle(X, -0.42 * this.sit));
    this.curl += ((back ? 1 : 0) - this.curl) * ease(6);
    const e = this.root.elements,
      breath = Math.sin(t * 1.3 + p.seed) * 0.003,
      stand = 0.922 * p.scale,
      want = bed
        ? up / S + 0.085
        : flat
          ? 0.08
          : back
            ? 0.115
            : seated
              ? (e[13] - p.y - 0.085) / S + 0.068
              : B.pelvis.pos.y + RAISE + ((e[13] - p.y - stand) / S) * 0.45 + breath;
    this.high = this.high === null ? want : this.high + (want - this.high) * ease(back ? 9 : 7);
    // The body hangs between the legs: it sinks a little when three of them are off the ground, over to the side that carries, and leans into setting off and stopping.
    {
      const F = this.gait.feet,
        r = (this.ride ||= { x: 0, y: 0, roll: 0, pitch: 0, v: 0, gain: 0 }),
        on = this.gait.on && !out && !bed && !seated,
        half = F.length / 2,
        v = on ? Math.hypot(this.gait.vx, this.gait.vz) : 0;
      let l = 0,
        side = 0,
        front = 0;
      if (on)
        F.forEach((f, i) => {
          const h = f.lift / S;
          l += h;
          side += i < half ? h : -h;
          front += h * Math.sign(this.gait.homes[i].z + 0.02);
        });
      if (dt > 0) r.gain += (clamp((v - r.v) / dt, -5, 5) - r.gain) * ease(5);
      r.v = v;
      const to = ease(11);
      r.x += (clamp(-side * 0.32, -0.02, 0.02) - r.x) * to;
      r.y += (-l * 0.14 - r.y) * to;
      r.roll += (clamp(-side * 1.1, -0.06, 0.06) - r.roll) * to;
      r.pitch += (clamp(front * 0.7, -0.045, 0.045) + v * 0.022 + r.gain * 0.014 - r.pitch) * to;
      pel.multiply(q.setFromEuler((this.euler ||= new THREE.Euler()).set(r.pitch, 0, r.roll)));
      chest.multiply(q.setFromEuler(this.euler.set(r.pitch * 0.6, r.roll * 0.9, -r.roll * 0.4)));
    }
    const po = B.pelvis.o.position
      .set(e[12] - p.x, 0, e[14] - p.z)
      .applyQuaternion(this.yawI)
      .divideScalar(S);
    if (!back) po.multiplyScalar(0);
    po.y = this.high;
    if (!back) {
      po.z += B.pelvis.pos.z;
      po.x += this.ride.x;
      po.y += this.ride.y;
    }
    this.goal('pelvis', pel);
    for (const [n, k] of [
      ['spine_01', 0.35],
      ['spine_02', 0.7],
      ['spine_03', 1],
    ])
      this.goal(n, q.slerpQuaternions(pel, chest, k));
    // His head already leans forward and hangs with feelers, so he nods less than the others.
    const nod = this.level3.slerpQuaternions(chest, head, 0.7);
    this.goal('neck', q.slerpQuaternions(chest, nod, 0.5));
    this.goal('head', nod);
    // ---- Legs
    const spread = bed ? 0.62 : flat ? 1.12 : seated ? 0.74 : 0.94;
    this.spread += (spread - this.spread) * ease(5);
    const floor =
      seated || out || !ground
        ? () => p.y
        : bed
          ? () => p.y + up
          : (x, z) => {
              const h = ground(x, z);
              return Math.abs(h - p.y) < 0.3 ? h : p.y;
            };
    this.gait.update(dt || 1e-4, p, {
      size: S,
      spread: this.spread * S,
      ground: floor,
      wall: seated || out || bed ? null : wall,
    });
    this.legs.forEach((L, i) => {
      const f = this.gait.feet[i],
        n = L.names,
        foot = this.at.set(f.x, f.y, f.z);
      if (flat || bed) foot.y = p.y + up;
      this.inside(foot, p);
      const hip = this.joint(B[n[0]], this.pole.clone()),
        turn = Math.atan2(foot.x - hip.x, foot.z - hip.z) - L.way,
        way = Math.atan2(Math.sin(turn), Math.cos(turn)),
        b = B[n[2]],
        toe = (b.goal ||= new THREE.Quaternion()).setFromAxisAngle(Y, clamp(way, -1.1, 1.1));
      if (f.lift > 0)
        toe.multiply(
          q.setFromAxisAngle(this.w.set(Math.cos(L.way), 0, -Math.sin(L.way)), Math.min(0.6, (f.lift / S) * 7)),
        );
      foot.add(this.w.copy(L.up).applyQuaternion(toe));
      this.pole.set(L.k * 0.55 * Math.abs(Math.sin(L.way + way)) + 0, 1.25, 0.35 * Math.cos(L.way + way));
      if (!L.i && this.sit > 0.01) this.pole.lerp(this.w.set(L.k * 1.2, -0.12, -0.25), this.sit); // the front knees go under the table
      if (this.curl > 0.01) {
        const c = this.curl,
          twitch = Math.sin(t * 9 + i * 2) * 0.012 * Math.max(0, p.until - this.clock - 11);
        foot.lerp(
          this.w
            .set(L.k * (0.075 + 0.02 * L.i), 0.215 + twitch - 0.035 * L.i, 0.225 - 0.05 * L.i)
            .sub(B.pelvis.pos)
            .applyQuaternion(pel)
            .add(po),
          c,
        );
        this.pole.lerp(this.w.set(L.k * 1.2, 0.35 - 0.55 * L.i, 0.5).applyQuaternion(pel), c);
      }
      this.limb(L, n, hip, foot);
      if (this.curl > 0.01) toe.slerp(B[n[1]].goal, this.curl);
    });
    // ---- Arms
    this.grip += ((grip ? 1 : 0) - this.grip) * ease(9);
    for (const [i, A] of this.arms.entries()) {
      const s = A.s,
        k = A.k,
        P = cur[i ? J.RP : J.LP],
        E = cur[i ? J.RE : J.LE],
        use = out || bed ? 0 : moving && !(umbrella && i) ? 0 : smooth(0.42, 0.85, Math.abs(P) + E * 0.75);
      this.busy[i] += (use - this.busy[i]) * ease(6);
      const w = this.busy[i];
      const from = this.joint(B['upperarm' + s], new THREE.Vector3()),
        to = this.at.copy(A.hang);
      to.z += Math.sin(clamp(P, -1, 1)) * 0.2;
      to.y += Math.abs(P) * 0.02;
      to.x += k * (out ? 0.06 : 0) + Math.sin(t * 0.9 + p.seed + k) * 0.003;
      if (back) to.applyQuaternion(pel);
      else if (bed || flat) {
        to.set(k * 0.17, -0.3, 0.2);
      }
      to.add(from);
      if (!back) to.y = Math.max(to.y, up / S + (flat || bed ? 0.03 : 0.15));
      if (w > 0.001) {
        // Towards the head, what is held follows his own head, which is lower and further forward than the simple one.
        const h = this.palms[i],
          near = smooth(-0.5, -0.12, h.y - this.headAt.y),
          aim = h.clone();
        if (near > 0) {
          const own = this.joint(B.head, new THREE.Vector3())
            .add(this.w.set(0, -0.045, 0.165).applyQuaternion(nod))
            .multiplyScalar(S)
            .applyQuaternion(g.quaternion)
            .add(g.position);
          aim.addScaledVector(own.sub(this.headAt), near);
        }
        aim.sub(this.w.set(0, -0.07 * S, 0).applyQuaternion(this.q.copy(g.quaternion).multiply(D.get('hand' + s)))); // his fingers are longer
        to.lerp(this.inside(aim, p), w);
      }
      this.pole.set(k * 0.9, 0.15, -0.75).applyQuaternion(chest);
      this.limb(A, ['upperarm' + s, 'lowerarm' + s], from, to);
      const hb = B['hand' + s];
      (hb.goal ||= new THREE.Quaternion()).copy(chest);
      if (w > 0.001) hb.goal.slerp(q.copy(D.get('hand' + s)).multiply(hb.down), w);
      (B['fingers' + s].goal ||= new THREE.Quaternion())
        .copy(hb.goal)
        .multiply(q.setFromAxisAngle(Z, -k * (i ? this.grip : 0) * 0.9))
        .multiply(q.setFromAxisAngle(X, -0.1 - 0.06 * Math.sin(t * 1.1 + k) - (out ? 0.5 : 0)));
    }
    // ---- What never quite keeps still: the small forearms, the fins, the feelers and the plumes on his back
    const w = this.sway,
      talk = p.talk > 0 ? 1 : 0.25,
      set = (n, b, x, y, z) => {
        const o = B[n];
        (o.goal ||= new THREE.Quaternion()).copy(b).multiply(q.setFromAxisAngle(X, x));
        if (y) o.goal.multiply(q.setFromAxisAngle(Y, y));
        if (z) o.goal.multiply(q.setFromAxisAngle(Z, z));
      };
    for (const [s, k] of [
      ['_l', 1],
      ['_r', -1],
    ]) {
      const a = out ? 0 : 1;
      set(
        'claw' + s,
        B.spine_01.goal,
        a * (Math.sin(t * 1.7 + k) * 0.1 - 0.1 * talk),
        a * k * Math.sin(t * 1.1 + k * 2) * 0.1,
      );
      set(
        'nip' + s,
        B['claw' + s].goal,
        a * (Math.sin(t * 2.9 + k * 1.5) * 0.16 * (1 + talk)),
        0,
        a * k * Math.sin(t * 2.1 + k) * 0.1,
      );
      set(
        'antenna' + s,
        nod,
        w.a * 0.8 + Math.sin(t * 1.6 + k) * 0.04,
        0,
        w.b * 0.8 + k * Math.sin(t * 0.9 + p.seed) * 0.06,
      );
      set('tendril' + s, nod, w.a * 1.1 + Math.sin(t * 1.9 + k * 0.7) * 0.1, 0, w.b + Math.sin(t * 1.3 + k * 2) * 0.08);
      set(
        'plume' + s,
        chest,
        -w.a * 0.9 + Math.sin(t * 1.2 + k * 0.6) * 0.07,
        k * Math.sin(t * 0.8 + k) * 0.08,
        w.b * 0.5,
      );
    }
    g.visible = true;
    this.pose();
    this.whip(dt);
    for (const [k, n] of [
      ['L', 'hand_l'],
      ['R', 'hand_r'],
    ]) {
      this.v
        .set(0, -0.055 * S, 0)
        .applyQuaternion(this.q.copy(g.quaternion).multiply(D.get(n)))
        .add(this.w.setFromMatrixPosition(B[n].o.matrixWorld));
      this.G[k].setPosition(this.v);
    }
  }
}

// ---------- The mayor ----------
// Keeps the bearing of the sculpture: upright, one hand on the cane, the lower pair clasped. The legs take short, slow steps as far as the body has moved,
// the cane is set down with every second one, and the hand with the scroll underlines what is being said.
export class Mayor extends Hexapod {
  joints(M, B) {
    this.size = M.size;
    this.hip = B.thigh_l.pos.clone().add(B.thigh_r.pos).multiplyScalar(0.5);
    this.hipLocal = this.hip.clone().sub(B.pelvis.pos);
    this.at = new THREE.Vector3();
    this.pole = new THREE.Vector3();
    this.soles = this.under(M, B);
    const arm = (a, b, c) => {
      const u = B[b].pos.clone().sub(B[a].pos),
        v = B[c].pos.clone().sub(B[b].pos),
        r = u.clone().add(v);
      return {
        names: [a, b],
        a: u.length(),
        b: v.length(),
        u,
        v,
        n: new THREE.Vector3().crossVectors(u, v).normalize(),
        pole: u
          .clone()
          .addScaledVector(r, -u.dot(r) / r.lengthSq())
          .normalize(),
        rest: B[c].pos.clone(),
      };
    };
    this.caneArm = arm('shoulder_c', 'elbow_c', 'wrist_c');
    this.scrollArm = arm('shoulder_s', 'elbow_s', 'wrist_s');
  }
  wear(p) {
    Resident.prototype.wear.call(this, p);
    this.wide = 1;
    this.walk = null;
    this.pace = 0;
    this.speech = 0;
    this.px = p.x;
    this.pz = p.z;
  }
  trunk(root, T, H) {
    Resident.prototype.trunk.call(this, root, T, H);
  }
  limbs(k, A, F, Q) {
    (k > 0 ? this.G.L : this.G.R).copy(Q);
  }
  finish(p, t, { lying = false } = {}) {
    const B = this.B,
      D = this.D,
      u = this.u,
      g = this.group,
      S = (this.S = this.size * p.scale),
      dt = clamp(t - this.clock, 0, 0.05),
      q = this.q2,
      E = (this.euler ||= new THREE.Euler());
    this.clock = t;
    this.q2x ||= new THREE.Vector3();
    this.la ||= new THREE.Vector3();
    this.lb ||= new THREE.Vector3();
    this.ln ||= new THREE.Vector3();
    const out = p.state === 'down',
      talking = (p.talk > 0 || p.speaking) && !out,
      blink = (t + p.seed) % 4.3,
      ease = (k) => Math.min(1, dt * k),
      set = (n, x, y = 0, z = 0, base) => {
        const b = B[n];
        (b.goal ||= new THREE.Quaternion()).setFromEuler(E.set(x, y, z));
        if (base) b.goal.premultiply(base);
      };
    u.uLid.value = out ? 1 : blink < 0.2 ? Math.sin((blink / 0.2) * Math.PI) : 0;
    u.uTalk.value = talking ? jaw(p, t) : 0;
    g.position.set(p.x, p.y, p.z);
    g.quaternion.setFromAxisAngle(Y, p.yaw);
    g.scale.setScalar(S);
    const far = Math.hypot(p.x - this.px, p.z - this.pz);
    this.px = p.x;
    this.pz = p.z;
    const v = dt > 0 && far < 0.5 ? far / dt : 0;
    // The legs have the strides of onfoot.js, and go by the way the body has really gone.
    const W = (this.walk ||= { ...p, ph: 0, tread: 0, cur: new Float32Array(N) }),
      c = W.cur;
    W.v = v;
    W.scale = p.scale;
    tread(W, dt);
    going(c, W);
    this.pace += (clamp(v / 0.35) - this.pace) * ease(6);
    this.speech += ((talking ? 1 : 0) - this.speech) * ease(4);
    const w = out ? 0 : this.pace,
      a = W.ph,
      sin = Math.sin(a),
      cos = Math.cos(a),
      say = this.speech,
      breath = Math.sin(t * 1.25 + p.seed);
    // ---- Trunk and head
    const root = out ? D.get('pelvis') : this.id,
      look = out || w > 0.3 ? 0 : Math.sin(t * 0.31 + p.seed) * 0.22 * (1 - say);
    // The weight goes over the leg that stands, and the coat, the shoulders and at last the head come after it.
    const list = c[J.list] * w,
      yaw = c[J.yaw] * w;
    set('pelvis', 0.02 * w, yaw, list, root);
    set('spine_01', 0.01 * w, yaw * 0.4, list * 0.2, root);
    set('spine_02', breath * 0.008, -yaw * 0.3, -list * 0.45, root);
    set(
      'spine_03',
      breath * 0.014 - 0.02 * say,
      -yaw * 0.8 + Math.sin(t * 0.9) * 0.05 * say + look * 0.25,
      -list * 0.7,
      root,
    );
    set('neck', 0.02 * Math.sin(t * 2.3) * say, look * 0.6, -list * 0.3, root);
    set(
      'head',
      (0.05 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 3.7)) * say - 0.02 + Math.cos(2 * a - 0.6) * 0.012 * w,
      look + Math.sin(t * 0.9) * 0.1 * say,
      Math.sin(a - 0.5) * 0.025 * w + 0.05 * Math.sin(t * 1.4) * say,
      root,
    );
    // ---- Legs
    for (const [s, k, P] of [
      ['_l', 1, J.lP],
      ['_r', -1, J.rP],
    ]) {
      const side = c[P + 1] * k * w;
      set('thigh' + s, -c[P] * w, 0, side, root);
      set('calf' + s, (c[P + 2] - c[P]) * w, 0, side, root);
      set('foot' + s, c[k > 0 ? J.lF : J.rF] * w, 0, 0, root);
    }
    const po = B.pelvis.o.position;
    for (const n of ['shoulder_c', 'elbow_c', 'wrist_c', 'cane', 'shoulder_s', 'elbow_s', 'wrist_s'])
      if (out) B[n].goal = null;
    if (out) {
      const e = this.root.elements;
      po.set(e[12] - p.x, e[13] - p.y, e[14] - p.z)
        .applyQuaternion(this.yawI)
        .divideScalar(S);
      const up = this.v.set(0, 1, 0).applyQuaternion(root).y;
      po.y = Math.max(po.y, 0.195 * (1 - Math.abs(up)));
    } else {
      po.copy(B.pelvis.pos);
      po.x += (c[J.shift] * w * 0.3) / 0.902;
      g.visible = true;
      this.pose();
      po.y -= Math.min(...this.soles.map((f) => this.lowest(f) - p.y)) / S;
      // ---- Arms: where the wrists go, in the body's own space
      const from = this.joint(B.shoulder_c, (this.from ||= new THREE.Vector3())),
        tap = Math.max(0, cos) * w,
        to = this.at.copy(this.caneArm.rest);
      to.z += -sin * 0.055 * w;
      to.y += tap * 0.03;
      this.pole.copy(this.caneArm.pole);
      this.limb(this.caneArm, this.caneArm.names, from, to);
      set('wrist_c', tap * 0.06);
      set('cane', -tap * 0.1 + sin * 0.05 * w);
      const beat = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 3.7) * 0.5;
      this.joint(B.shoulder_s, from);
      to.copy(this.scrollArm.rest);
      to.x += say * (0.035 + beat * 0.012);
      to.y += breath * 0.002 + say * (0.06 + beat * 0.03);
      to.z += say * (0.04 + Math.sin(t * 1.9) * 0.015) + sin * 0.012 * w;
      this.pole.copy(this.scrollArm.pole);
      this.limb(this.scrollArm, this.scrollArm.names, from, to);
      set('wrist_s', -say * (0.25 + beat * 0.16), say * 0.15, -say * 0.2);
    }
    // ---- The braid and the ears
    const y = this.sway,
      twitch = Math.max(0, Math.sin(t * 0.83 + p.seed) * 8 - 7.2);
    set('braid', clamp(-y.a * 0.5, -0.05, 0.3) + Math.sin(t * 1.1) * 0.015, 0, y.b * 0.5, B.head.goal);
    for (const [s, k] of [
      ['_l', 1],
      ['_r', -1],
    ])
      set(
        'antenna' + s,
        0,
        k * (0.05 * Math.sin(t * 0.7 + k) - twitch * (k > 0 ? 0.5 : 0.2)),
        k * (y.a * 0.2),
        B.head.goal,
      );
    g.visible = true;
    this.pose();
    this.whip(dt);
  }
}

// ---------- The Iron Wraith ----------
// Nothing of the usual poses fits it, so they are only asked where it looks. The feet follow the way the body has really gone (wraith.js),
// each leg bends in three pieces, and the hands hang from the shoulders until one of them strikes.
export class Wraith extends Hexapod {
  joints(M, B) {
    this.size = M.size;
    this.at = new THREE.Vector3();
    this.pole = new THREE.Vector3();
    this.from = new THREE.Vector3();
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    for (const n of ['q2x', 'la', 'lb', 'ln']) this[n] = new THREE.Vector3();
    const chain = (a, b, c) => {
      const u = B[b].pos.clone().sub(B[a].pos),
        v = B[c].pos.clone().sub(B[b].pos);
      return {
        names: [a, b],
        a: u.length(),
        b: v.length(),
        u,
        v,
        n: new THREE.Vector3().crossVectors(u, v).normalize(),
      };
    };
    this.sides = [
      ['_l', 1],
      ['_r', -1],
    ].map(([s, k]) => ({
      s,
      k,
      leg: chain('hip' + s, 'knee' + s, 'hock' + s),
      arm: chain('shoulder' + s, 'elbow' + s, 'wrist' + s),
      shank: B['foot' + s].pos.clone().sub(B['hock' + s].pos),
      foot: B['foot' + s].pos.clone(),
      hang: B['wrist' + s].pos.clone().sub(B['shoulder' + s].pos),
      h: 0,
    }));
  }
  wear(p) {
    Resident.prototype.wear.call(this, p);
    this.wide = 1;
    this.phase = p.seed || 0;
    this.v2 = this.v1 = this.gain = this.spin = 0;
    this.yaw = p.yaw;
    this.up = 0;
    this.down = 0;
    this.out = 0;
    this.hurt = 0;
    this.px = p.x;
    this.pz = p.z;
    for (const q of this.sides) q.h = 0;
  }
  trunk(root, T, H) {
    Resident.prototype.trunk.call(this, root, T, H);
  }
  limbs(k, A, F, Q) {
    (k > 0 ? this.G.L : this.G.R).copy(Q);
  }
  finish(p, t, { ground } = {}) {
    const B = this.B,
      g = this.group,
      S = (this.S = this.size * p.scale),
      dt = clamp(t - this.clock, 0, 0.05),
      E = this.euler,
      ease = (k) => Math.min(1, dt * k),
      set = (n, x, y = 0, z = 0, base) => {
        const b = B[n];
        (b.goal ||= new THREE.Quaternion()).setFromEuler(E.set(x, y, z));
        if (base) b.goal.premultiply(base);
      };
    this.clock = t;
    this.u.uLid.value = this.u.uTalk.value = 0;
    g.position.set(p.x, p.y, p.z);
    g.quaternion.setFromAxisAngle(Y, p.yaw);
    g.scale.setScalar(S);
    // ---- What it is doing
    const dead = p.state === 'down',
      dx = p.x - this.px,
      dz = p.z - this.pz,
      far = Math.hypot(dx, dz);
    this.px = p.x;
    this.pz = p.z;
    const went = far < 1 ? far : 0,
      back = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) < -0.001 ? -1 : 1;
    if (dt > 0) this.v2 += ((dead ? 0 : went / dt) - this.v2) * ease(8);
    // How it gathers way and stops, and how fast it turns: a body as heavy as this leans into both.
    if (dt > 0) {
      const spin = Math.atan2(Math.sin(p.yaw - this.yaw), Math.cos(p.yaw - this.yaw)) / dt;
      this.gain += (clamp((this.v2 - this.v1) / dt, -8, 8) - this.gain) * ease(6);
      this.spin += (clamp(spin, -4, 4) - this.spin) * ease(6);
      this.v1 = this.v2;
      this.yaw = p.yaw;
    }
    const v = this.v2,
      W = stride(v),
      walk = smooth(0.03, 0.4, v),
      run = clamp((v - 1) / 4.2);
    if (!dead) this.phase = (this.phase + (went / W.length) * back + 1) % 1;
    const winding = p.swing > 0;
    if (winding) {
      this.up = Math.min(1, this.up + dt * 2.2);
      this.down = 0;
    } else if (this.up > 0) {
      // Let go: it strikes, and comes back to rest. Whoever was hurt meanwhile only lowers it.
      if (this.down < 1 && !(p.stun > 0) && !dead) this.down = Math.min(1, this.down + dt * 4.5);
      else this.up = Math.max(0, this.up - dt * 2.4);
    } else this.down = 0;
    this.out += ((dead ? 1 : 0) - this.out) * ease(dead ? 4.5 : 9);
    this.hurt += ((p.stun > 0 && !dead ? 1 : 0) - this.hurt) * ease(12);
    const up = smooth(0, 1, this.up),
      hit = blow(1, smooth(0, 1, this.down)),
      out = this.out,
      onBack = p.fall > 0,
      a = this.phase * Math.PI * 2,
      breath = Math.sin(t * 1.1 + p.seed * 9),
      live = 1 - out;
    // ---- Trunk: it leans into its run, and rolls heavily from one leg to the other
    const lean =
        live * (0.05 + 0.3 * run + 0.05 * walk + this.gain * 0.018 + up * hit.lean - this.hurt * 0.3) +
        out * (onBack ? -1.38 : 1.3),
      // Every step comes down with its whole weight, harder on the side of the thick arm, and goes up through the body: hips, then shoulders, then head.
      thud = (late) => Math.cos(2 * a - late) * (0.8 - 0.35 * Math.cos(a - late)) * walk * live,
      rock = (late) => Math.sin(a - late) * walk * live,
      corner = clamp(-v * this.spin * 0.035, -0.2, 0.2) * live,
      // Standing, it moves its weight from one leg to the other now and then.
      rest = Math.sin(t * 0.37 + p.seed * 3) * (1 - walk) * live * (1 - up),
      twist = live * (Math.cos(a - 0.35) * (0.13 + 0.07 * run) * walk + up * hit.twist);
    set(
      'pelvis',
      lean * (0.55 + 0.45 * out) + thud(0.2) * 0.02,
      live * -Math.cos(a) * (0.1 + 0.08 * run) * walk - up * hit.twist * 0.35,
      -rock(0) * 0.06 + rest * 0.035 + corner * 0.5,
    );
    set(
      'spine_01',
      lean * (0.8 + 0.2 * out) + breath * 0.012 + thud(0.6) * 0.03,
      twist * 0.4,
      rock(0.3) * 0.03 - rest * 0.02 + corner * 0.8,
    );
    set('spine_03', lean + breath * 0.028 * live + thud(1) * 0.045, twist, rock(0.5) * 0.09 - rest * 0.05 + corner);
    // The head stays level, and turns to whatever is being looked at.
    const D = this.D.get('head'),
      look = D ? clamp(E.setFromQuaternion(D).y, -0.4, 0.4) : 0;
    const idle = (1 - walk) * live * (1 - up);
    set(
      'head',
      live * (lean * 0.4 + Math.sin(t * 0.7 + p.seed * 5) * 0.04 * (1 - walk)) - thud(1.5) * 0.03 + out * lean,
      look * live +
        idle * Math.sin(t * 0.43 + p.seed * 7) * 0.28 +
        twist * 0.15 +
        clamp(this.spin * 0.14, -0.4, 0.4) * live,
      idle * Math.sin(t * 0.31) * 0.08 + rock(0.9) * 0.03 + corner * 0.4,
    );
    B.neck.goal = (B.neck.goal || new THREE.Quaternion()).slerpQuaternions(B.spine_03.goal, B.head.goal, 0.5);
    // ---- Hips: low enough for the legs to reach, lowest when a foot has just come down
    const po = B.pelvis.o.position.copy(B.pelvis.pos);
    po.y +=
      live *
      (-0.045 - 0.07 * run - up * 0.05 - (0.03 + 0.03 * run) * thud(0.5) + breath * 0.005 - Math.abs(rest) * 0.012);
    po.x += rock(0) * 0.05 + rest * 0.06;
    po.y += (0.33 - po.y) * out;
    // ---- Legs
    for (const L of this.sides) {
      const u = (this.phase + (L.k > 0 ? 0 : 0.5)) % 1,
        f = step(u, W),
        foot = this.at.copy(L.foot);
      foot.x *= 1 - 0.28 * run;
      foot.z += ((f.z * walk) / S) * live;
      if (up > 0) foot.z += L.k * 0.14 * up * live;
      const tip = f.tip * walk * live;
      // Round the toes: the heel comes up first.
      const by = L.foot.y,
        bz = -0.24;
      foot.y += by * (Math.cos(tip) - 1) - bz * Math.sin(tip) + (f.y * walk * live) / S;
      foot.z += by * Math.sin(tip) + bz * (Math.cos(tip) - 1);
      let h = 0;
      if (ground && !dead) {
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw),
          y = ground(p.x + (foot.x * c + foot.z * s) * S, p.z + (foot.z * c - foot.x * s) * S) - p.y;
        if (Math.abs(y) < 0.45) h = y;
      }
      L.h += (h - L.h) * ease(14);
      foot.y += L.h / S;
      if (out > 0) foot.lerp(this.w.set(L.k * 0.4, 0.17, onBack ? 0.62 : -0.72), out);
      const flat = out * (onBack ? -0.5 : 1.2),
        hop = f.y > 0 ? Math.sin(((u - W.duty) / (1 - W.duty)) * Math.PI) * walk * live : 0;
      set('foot' + L.s, tip + flat, L.k * 0.04);
      set('hock' + L.s, tip * 0.8 + hop * 0.45 + run * 0.12 * live + out * (onBack ? -0.9 : 0.9));
      const hip = this.joint(B['hip' + L.s], this.from),
        hock = foot.sub(this.w.copy(L.shank).applyQuaternion(B['hock' + L.s].goal));
      this.pole.set(L.k * 0.25, 0.15, 1);
      this.limb(L.leg, L.leg.names, hip, hock);
    }
    // ---- Arms: they hang and swing against the legs, the thick one less
    for (const L of this.sides) {
      const thick = L.k < 0,
        from = this.joint(B['shoulder' + L.s], this.from),
        to = this.at.copy(L.hang),
        // Long arms come late, the thick one later still.
        swing = -L.k * Math.cos(a - (thick ? 0.65 : 0.4)) * walk * live * (thick ? 0.24 : 0.3) * (0.7 + 0.9 * run);
      to.z += swing + 0.1 * run + 0.05 * (1 - walk);
      to.y += Math.max(0, swing) * 0.45 + 0.05 * run + breath * 0.008 - thud(1.3) * 0.02;
      to.x -= L.k * (0.06 * run - Math.abs(swing) * 0.08);
      if (thick && up > 0) to.lerp(this.w.set(...hit.at), up);
      else if (up > 0) to.z -= 0.2 * up * (this.down > 0 ? 1 : -0.6);
      if (this.hurt > 0.01) to.lerp(this.w.set(L.k * 0.3, -0.35, 0.45), this.hurt * 0.7);
      to.add(from);
      if (out > 0) to.lerp(this.w.set(L.k * 0.95, 0.12, onBack ? -0.35 : 0.5), out);
      to.y = Math.max(to.y, 0.1);
      this.pole.set(L.k * 0.8, 0.1, -0.7);
      this.limb(L.arm, L.arm.names, from, to);
      const open = thick ? up * (this.down > 0 ? 0.5 : -0.7) : 0;
      set('wrist' + L.s, -0.12 * run * live + open * 0.4, 0, 0, B['elbow' + L.s].goal);
      set('claw' + L.s, open + Math.sin(t * 1.3 + L.k) * 0.07 * live, 0, 0, B['wrist' + L.s].goal);
    }
    for (const s of ['_l', '_r']) B['antenna' + s].goal = null;
    g.visible = true;
    this.pose();
    for (const [k, s] of [
      ['L', '_l'],
      ['R', '_r'],
    ])
      this.G[k].setPosition(this.v.setFromMatrixPosition(B['wrist' + s].o.matrixWorld));
  }
}

// ---------- The crowd ----------
const kind = (t) => (t.wraith ? Wraith : t.six ? Hexapod : t.mayor ? Mayor : t.rifle ? Trooper : Resident);
export class Crowd {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.models = [];
    this.loaded = false;
    this.used = new Map();
    this.failed = false;
    this.asked = new Set();
    this.near = 40;
    this.max = 36;
    this.full = 4;
    this.casts = false;
  }
  get ready() {
    return this.loaded;
  }
  // A design that fails to load leaves a gap in `models`; its wearers keep the simple body.
  load() {
    return (this.first = this.bring(false));
  }
  async bring(later) {
    for (const [i, t] of DESIGNS.entries())
      if ((t.later || false) === later)
        try {
          const m = await new Model(t).load(this.renderer);
          m.free = [];
          if (this.prepare) {
            const r = new (kind(t))(this.scene, m);
            await this.prepare(r.group);
            m.free.push(r);
          }
          this.models[i] = m;
          this.throng?.add(i, m, this.prepare).catch((e) => console.warn('Everybody far away has a simple body.', e));
        } catch (e) {
          if (!t.wraith) this.failed = true;
          console.warn('Modelled residents unavailable; using the simple bodies instead.', e);
        }
    this.loaded = this.models.some((m) => m);
  }
  // The soldiers' models only come once the player has found the basement. `waiting` is true until they are here, or have failed.
  fetch() {
    if (this.waiting === undefined) {
      this.waiting = true;
      (this.first || Promise.resolve()).then(() => this.bring(true)).finally(() => (this.waiting = false));
    }
  }
  // A design by itself, once somebody may need it (elite.js).
  also(later) {
    if (this.asked.has(later)) return;
    this.asked.add(later);
    (this.first || Promise.resolve()).then(() => this.bring(later));
  }
  castShadows(on) {
    this.casts = on;
  }
  // Whoever is left over, or farther away, is drawn by throng.js.
  // The simple body has two legs, so anybody with six (p.six) is always lent one, right after the wardens.
  // `list` holds {p,d} for everybody in view. The nearest get a body; the rest are drawn simply.
  lend(list) {
    if (!this.ready) return;
    const near = list
        .filter((o) => o.p.plain && this.models[o.p.look] && (o.d < this.near || o.p.six || o.p.wraith))
        .sort(
          (a, b) =>
            !!b.p.soldier - !!a.p.soldier ||
            !!b.p.warden - !!a.p.warden ||
            !!(b.p.six || b.p.mayor) - !!(a.p.six || a.p.mayor) ||
            a.d - b.d,
        )
        .slice(0, this.max),
      keep = new Set(near.map((o) => o.p));
    for (const [p, r] of this.used)
      if (!keep.has(p)) {
        r.group.visible = false;
        this.used.delete(p);
        r.model.free.push(r);
      }
    near.forEach(({ p, d }, i) => {
      let r = this.used.get(p);
      if (!r) {
        const m = this.models[p.look];
        r = m.free.pop();
        if (!r) {
          r = new (kind(m.table))(this.scene, m);
        }
        r.wear(p);
        this.used.set(p, r);
      }
      r.detail(d, i < this.full);
      for (const q of r.bodies) q.castShadow = this.casts;
      if (r.worn)
        for (const q of r.worn) {
          q.castShadow = this.casts;
          q.visible = d < 34;
        }
    });
  }
  of(p) {
    return p.you ? (this.you?.ready ? this.you : null) : this.used.get(p) || null;
  }
}
