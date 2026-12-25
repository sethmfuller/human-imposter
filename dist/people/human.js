// The only human in the city: the player's body, put together from the pieces in assets/you (made by tools/sculpt_human.py).
import * as THREE from '../vendor/three/three.module.min.js';
import { Resident } from './resident.js';
import { SKINS, EYES, DYES, CLOTHS, pieces } from '../player/look.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  C = (h) => new THREE.Color(h),
  clamp = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v)),
  TURN = new THREE.Euler(),
  TWO = new THREE.Quaternion(),
  ACROSS = V(1, 0, 0),
  ALONG = V(0, 0, 1);
// Joints in metres; the same numbers as in the tool. The antennae are only there because every body has them, and nothing hangs on them.
export const HUMAN = {
  file: 'you',
  spread: 0.05,
  heel: [0.112, 0.004, -0.105],
  toe: [0.134, 0.004, 0.16],
  centre: {
    pelvis: [0, 0.955, -0.01],
    spine_01: [0, 1.02, -0.01],
    spine_02: [0, 1.14, -0.012],
    spine_03: [0, 1.26, -0.016],
    neck: [0, 1.47, -0.028],
    head: [0, 1.56, -0.014],
  },
  side: {
    clavicle: [0.03, 1.43, -0.022],
    sleeve: [0.175, 1.405, -0.02],
    upperarm: [0.175, 1.405, -0.02],
    lowerarm: [0.3413, 1.1674, -0.026],
    hand: [0.4876, 0.9586, -0.004],
    fingers: [0.5404, 0.8832, 0.002],
    thumb: [0.506, 0.909, 0.022],
    thigh: [0.092, 0.905, 0],
    calf: [0.104, 0.5, 0.004],
    foot: [0.112, 0.085, -0.028],
    toes: [0.124, 0.02, 0.082],
    tips: [0.5642, 0.8492, 0.004],
    antenna: [0.03, 1.76, 0],
  },
};
const BONES = [
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck',
  'head',
  ...['_l', '_r'].flatMap((s) =>
    ['clavicle', 'sleeve', 'upperarm', 'lowerarm', 'hand', 'fingers', 'thumb', 'thigh', 'calf', 'foot'].map(
      (n) => n + s,
    ),
  ),
];
// Joints that the tool does not know: the ball of the foot, and the middle of the fingers. They take over from the bone before them, along a direction.
const HALF = [
  ['foot', 'toes', [0, 0, 1], 0.014],
  ['fingers', 'tips', [0.5736, -0.8192, 0], 0.007],
];
// share: how much of the weight of bone `from` goes to bone `to` at a point. d: as from readPiece().
export function divide(d, from, to, share) {
  const weight = d.weight.slice();
  for (let i = 0; i < weight.length; i += 4) {
    let at = -1,
      free = 0;
    for (let j = 0; j < 4; j++) {
      if (d.bone[i + j] === from && weight[i + j]) at = j;
      if (weight[i + j] < weight[i + free]) free = j;
    }
    if (at < 0 || weight[i + free]) continue;
    const v = (i / 4) * 3,
      w = Math.round(weight[i + at] * share(d.p[v], d.p[v + 1], d.p[v + 2]));
    if (!w) continue;
    weight[i + at] -= w;
    weight[i + free] = w;
    d.bone[i + free] = to;
  }
  d.weight = weight;
  return d;
}
// Which point belongs to which half: 0 before the joint, 1 behind it. soft: half the width of the crease, in metres.
export const beyond =
  ([x, y, z], [a, b, c], soft) =>
  (X, Y, Z) => {
    const t = Math.min(1, Math.max(0, ((Math.abs(X) - x) * a + (Y - y) * b + (Z - z) * c) / soft / 2 + 0.5));
    return t * t * (3 - 2 * t);
  };
// One file: see write() in the tool. order: where each of its bones is in the skeleton.
export function readPiece(buf, order = null) {
  const [id, n, t] = new Uint32Array(buf, 0, 3);
  if (id !== 0x31554f59) throw new Error('Not a piece of a body');
  let o = 12;
  const pad = (v) => v + (-v & 3),
    q = new Int16Array(buf, o, n * 3),
    p = new Float32Array(n * 3);
  for (let i = 0; i < p.length; i++) p[i] = q[i] / 16000 + (i % 3 === 1 ? 0.9 : 0);
  o += pad(n * 6);
  const normal = new Int8Array(buf, o, n * 4);
  o += n * 4;
  const bone = new Uint8Array(buf, o, n * 4).slice();
  o += n * 4;
  const weight = new Uint8Array(buf, o, n * 4);
  o += n * 4;
  if (order) for (let i = 0; i < bone.length; i++) bone[i] = order[bone[i]];
  return {
    p,
    normal,
    bone,
    weight,
    index: n < 65536 ? new Uint16Array(buf, o, t * 3) : new Uint32Array(buf, o, t * 3),
  };
}
const files = new Map();
function piece(name, order, joint) {
  let f = files.get(name);
  if (!f)
    files.set(
      name,
      (f = fetch(new URL('../assets/you/' + name + '.bin', import.meta.url))
        .then((r) => {
          if (!r.ok) throw new Error(name + ': ' + r.status);
          return r.arrayBuffer();
        })
        .then((b) => {
          const d = readPiece(b, order);
          for (const [from, to, way, soft] of HALF)
            for (const k of ['_l', '_r']) divide(d, joint(from + k), joint(to + k), beyond(HUMAN.side[to], way, soft));
          const g = new THREE.BufferGeometry(),
            A = (n, a, k, z) => g.setAttribute(n, new THREE.BufferAttribute(a, k, z));
          A('position', d.p, 3);
          {
            const N = new THREE.InterleavedBuffer(d.normal, 4);
            g.setAttribute('normal', new THREE.InterleavedBufferAttribute(N, 3, 0, true));
            g.setAttribute('aOpen', new THREE.InterleavedBufferAttribute(N, 1, 3, true));
          }
          A('skinIndex', d.bone, 4);
          A('skinWeight', d.weight, 4, true);
          g.setIndex(new THREE.BufferAttribute(d.index, 1));
          return g;
        })
        .catch((e) => {
          files.delete(name);
          throw e;
        })),
    );
  return f;
}
const HEAD = `
vec3 along=vec3(0.,1.,0.);
float hash1(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash1(i),hash1(i+vec3(1,0,0)),f.x),mix(hash1(i+vec3(0,1,0)),hash1(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash1(i+vec3(0,0,1)),hash1(i+vec3(1,0,1)),f.x),mix(hash1(i+vec3(0,1,1)),hash1(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// GLSL per kind of surface. In: q (where on the standing figure, metres), a (|x|), arm (metres along the arm, below zero on the trunk). Out: c, rough, bump (metres), and discard for what lies under cloth.
const FACE = { mouth: 1.593 }; // as in the tool
const PAINT = {
  skin: `if(arm>.03&&arm<uCover.x||q.y<.72&&q.y>uCover.y)discard;
  float n=vnoise(q*34.),m=vnoise(q*150.+7.),fine=1.-smoothstep(.00025,.0009,length(fwidth(q))),pore=vnoise(q*1150.),grain=vnoise(q*vec3(520.,640.,520.)+3.);vec3 p=vec3(a,q.y,q.z);
  c=uA*(.95+.07*n+.05*m);rough=.50+.10*m;bump=((pore-.5)*.00005+(grain-.5)*.00007)*fine;c*=1.+.05*(pore-.5)*fine;
  #define spot(at,r) exp(-dot((p-at)/r,(p-at)/r))
  // Blood close below the skin on cheeks, nose and ears; paler round the eyes and on the brow.
  float red=.42*spot(vec3(.041,1.624,.070),vec3(.022,.018,.030))+.75*spot(vec3(0.,1.627,.108),vec3(.014,.012,.012))+.6*smoothstep(.066,.078,a)*step(1.59,q.y)*step(q.y,1.675)*smoothstep(.030,.012,q.z)*step(-.06,q.z)+.18*spot(vec3(0.,1.562,.085),vec3(.02,.012,.02));if(arm>.545)red+=.35*smoothstep(.62,.68,arm)+.12;
  c*=mix(vec3(1.),vec3(1.10,.80,.76),red*(.75+.5*m));c*=mix(vec3(1.),vec3(1.03,1.0,.92),spot(vec3(0.,1.72,.08),vec3(.05,.022,.04)));rough-=.10*spot(vec3(0.,1.655,.095),vec3(.016,.06,.03));
  c*=mix(vec3(1.),vec3(.88,.80,.84),.7*spot(vec3(.029,1.6485,.080),vec3(.016,.0050,.012)));c*=1.-.16*smoothstep(.74,.90,vnoise(q*430.+31.))*smoothstep(1.60,1.625,q.y)*smoothstep(1.665,1.640,q.y)*step(.05,q.z)*fine;
  if(q.z>.04&&q.y>1.5){
   float y=q.y-${FACE.mouth.toFixed(4)}-.0011*smoothstep(0.,.010,a)+.0010*smoothstep(.012,.024,a),t=a/.0262,hi=(.0076-.0022*exp(-a*a/.000012))*(1.-t*t*.9),lo=.0100*(1.-t*t),lip=smoothstep(1.12,.80,y>0.?y/max(hi,1e-4):-y/max(lo,1e-4))*smoothstep(1.03,.93,t);
   vec3 rose=c*vec3(.93,.60,.59)*(y>0.?.90:1.);c=mix(c,rose,lip*.85);rough=mix(rough,.34+.12*grain,lip);bump+=lip*sin(q.x*2600.+3.*sin(q.y*700.))*.00004*fine;c*=1.-.72*exp(-y*y/6e-7)*smoothstep(.0258,.0215,a);
   // The eyebrows: short hairs that lie outwards.
   float ex=(a-.0305)/.0200,arch=1.6812+.0042*(1.-ex*ex)*step(-1.2,ex)-.0016*ex,wide=.0046-.0022*max(ex,0.),hairs=smoothstep(.34,.62,vnoise(vec3((a-(q.y-arch)*.8)*1500.,(q.y-arch)*150.+a*90.,5.))),brow=smoothstep(wide,wide*.35,abs(q.y-arch))*smoothstep(1.08,.80,ex)*smoothstep(-1.08,-.75,ex);c=mix(c,uB*.75,brow*mix(.62,.25+.75*hairs,fine));bump+=brow*hairs*.00012*fine;
   // The edge of the lids is moist and a little red; the lashes darken the upper one.
   vec3 e=vec3(a-.0318,q.y-1.6590,q.z-.0745);float d=length(e),u=(e.x)/.0143,v=(e.y-u*.00001)/.0143,top=.37*(1.-pow(abs(u+.10),2.6)),low=-.385*(1.-pow(abs(u-.06),2.3)),rim=smoothstep(.0160,.0150,d)*step(0.,e.z)*step(abs(u),1.08);
   c=mix(c,c*vec3(1.,.70,.66),rim*smoothstep(.16,.02,low-v)*step(v,0.)*.8);float lash=rim*smoothstep(.105,.045,abs(v-top-.015))*step(-.02,v)*smoothstep(-1.05,-.6,u);c=mix(c,mix(vec3(.018),uB*.3,.3),lash*.9);
  }
  if(uS.x>0.){float jaw=smoothstep(1.640,1.612,q.y+.6*max(.03-q.z,0.))*smoothstep(1.520,1.548,q.y)*smoothstep(-.012,.02,q.z);jaw*=1.-smoothstep(1.05,.85,length(vec2(a/.0275,(q.y-1.5925)/.0105)));jaw=max(jaw,step(.07,q.z)*smoothstep(.034,.026,a)*smoothstep(1.619,1.612,q.y)*smoothstep(1.599,1.604,q.y));jaw*=1.-smoothstep(.030,.044,a)*smoothstep(1.596,1.610,q.y)*step(.03,q.z);float dot1=smoothstep(.50,.72,vnoise(q*1300.));c=mix(c,uB*.8+c*.12,jaw*uS.x*mix(.42,.18+.72*dot1,fine));}
  if(uS.y>0.){float line=mix(1.650,1.733,smoothstep(.0,.05,q.z));line=mix(line,1.570,smoothstep(-.02,-.07,q.z));c=mix(c,uB*.8,smoothstep(line-.004,line+.010,q.y+.006*(vnoise(vec3(q.x*700.,q.y*60.,q.z*700.))-.5))*uS.y);}
  if(arm>.655){c=mix(c,c*vec3(1.10,.92,.90),.5);}c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.86);`,
  // Strands: ha runs across them, hv along them, both in metres. uH: which layer this is, from 0 (on the head) to 1 (the tips).
  hair: `if(uS.x>0.&&q.y>1.690+.10*max(q.z,0.)-.16*max(-q.z,0.))discard;vec3 h=q-vec3(0.,1.70,-.020);float ha,hv,wide=.0011;
  if(uK==1&&q.z>-.120){ha=atan(h.x,h.y-.017)*.075;hv=h.z;}else if(uK==1){ha=atan(h.x,q.z+.145)*.03;hv=q.y;}
  else if(uK==2){vec3 k=q*vec3(1.,1.,1.);ha=.0075*(sin(k.x*330.+sin(k.y*210.)*1.6)+sin(k.y*330.+sin(k.z*210.)*1.6)+sin(k.z*330.+sin(k.x*210.)*1.6));hv=(k.x+k.y*.7+k.z)*.6;}
  else if(uK==3){ha=q.x*.9+q.z*.5;hv=q.y;}
  else if(uK==4){ha=atan(h.x,h.z)*.088+length(h.xz)*.9*smoothstep(1.70,1.66,q.y);hv=length(h.xz)-q.y;}
  else{vec3 pole=normalize(vec3(.12,.93,-.36)),e1=normalize(cross(pole,vec3(1.,0.,0.))),e2=cross(pole,e1);ha=atan(dot(h,e2),dot(h,e1))*.080;hv=acos(clamp(dot(normalize(h),pole),-1.,1.))*.09;}
  ha+=.0011*sin(hv*70.+ha*45.)+.0006*sin(hv*170.+ha*30.+2.);
  float px=length(vec2(dFdx(hv),dFdy(hv)))+length(vec2(dFdx(ha),dFdy(ha)))*.5,near=1.-smoothstep(wide*.45,wide*1.5,px),cell=ha/wide,id=floor(cell),r1=hash1(vec3(id,1.,2.)),r2=hash1(vec3(id,5.,floor(hv*28.+r1*7.))),mid=abs(fract(cell)-.5)*2.,lock=vnoise(vec3(ha*210.,hv*16.,1.)),tall=(.45+.55*r2)*(.55+.75*lock);
  float edge=clamp(vOpen,0.,1.),grow=edge*1.5-.10+.42*(mix(.5,r1,near)-.5)+.35*(lock-.5);
  if(uH<=0.){if(grow<.16+.30*mix(.5,mid,near))discard;}else{if(grow<.30+uH*.5)discard;if(near>.02?uH>tall*mix(.62,1.,near)||mid>mix(1.,1.-uH*.85,near):uH>.45)discard;}
  float strand=mix(.5,.55*r1+.45*(1.-mid),near);c=uA*(.42+.42*strand+.34*lock)*mix(.50,1.12,uK==3?.7+.3*uH:clamp(uH*1.1+.25,0.,1.));c=mix(c,c*vec3(1.25,1.05,.85),.35*r1*near);rough=.78;fa=ha;`,
  cloth: `vec3 fold=vec3(0.);float px=length(fwidth(q));vec3 dye=uA;if(uU>0.&&(arm>0.||a>.090&&q.y<1.44||q.z<.0&&q.y<1.40))discard;float run=arm>0.?arm:-q.y;
  // The photographed cloth, once from the front and once from the side.
  {vec2 A=vec2(arm>0.?nn.x:q.x,-run)*uT.x,B=vec2(q.z,-run)*uT.x;vec3 n=abs(vWay);float s=smoothstep(.35,.65,n.z/max(n.z+(arm>0.?length(n.xy):n.x),.001));weft=mix(texture2D(uCloth,B).rgb,texture2D(uCloth,A).rgb,s)-.5;fu=mix(B,A,step(.5,s));}
  if(uP==1){dye=mix(uA,mix(vec3(.9),uA*.25,step(.35,dot(uA,vec3(.33)))),smoothstep(.45,.55,abs(fract(run*22.)*2.-1.)));}
  if(uP==2){float h=smoothstep(.55,.62,abs(fract(run*16.)*2.-1.)),v=smoothstep(.55,.62,abs(fract((arm>0.?atan(q.z,.05)*.05:q.x)*16.)*2.-1.));dye=uA*mix(1.,.45,h*.5+v*.5);dye=mix(dye,vec3(.85),step(.985,abs(fract(run*16.+.25)*2.-1.))*.5);}
  if(uP==4&&arm<=0.)dye=mix(uA,mix(vec3(.88),uA*.3,step(.35,dot(uA,vec3(.33)))),smoothstep(.052,.048,abs(q.y-1.27)));
  if(uP==5){vec2 g=(arm>0.?vec2(arm,atan(q.z,.05)*.05):q.xy)*26.;g.x+=.5*step(1.,mod(g.y,2.));dye=mix(dye,vec3(.92,.84,.55),smoothstep(.26,.20,length(fract(g)-.5)));}
  c=dye*(.94+.08*vnoise(q*40.))*(1.+2.*weft.b*uT.z);rough=.92;shine=.10;relief=uT.y;
  if(uK==0||uK==5){float hem=min(abs(q.y-(uK==5?.930:.905)),uK==5?1.:abs(arm-.145));c*=1.-.22*smoothstep(.0011,.0003,hem)*step(.35,fract((q.x+q.z+q.y)*260.));if(uK==5){float rib=max(step(arm>0.?.480:9.,arm),arm>0.?0.:max(step(q.y,.929),0.));float w=sin((arm>0.?atan(q.z+.03,nn.x)*.045:abs(vWay.z)>.6?q.x:q.z)*1500.);c*=1.-.16*rib*smoothstep(-.2,.9,w)*(1.-smoothstep(.0008,.002,px));if(q.z>.02&&arm<0.){float cord=smoothstep(.0034,.0024,abs(a-.030-.004*sin(q.y*30.)))*step(1.245,q.y)*step(q.y,1.405-.45*(q.z-.09));c=mix(c,vec3(.80,.78,.72),cord);}}}
  if(uK==6){vec2 k=abs(vec2(q.z-.004,q.y-.655))-vec2(.056,.072);float out1=step(.105,a),e=max(k.x,k.y),flap=smoothstep(.0022,.0,abs(q.y-.697))*step(k.x,.004);c*=.86+.22*vnoise(q*vec3(24.,10.,24.));c*=1.-out1*(.40*smoothstep(.0035,.0,abs(e))+.38*flap);c*=1.-.35*smoothstep(.0014,.0,abs(q.z+.004))*step(.03,a)*max(step(.728,q.y),step(q.y,.583));}
  if(uP==3&&q.z>0.&&arm<=0.){vec2 k=abs(q.xy-vec2(.075,1.315))-vec2(.040,.046);float e=max(k.x,k.y);c*=1.-.45*smoothstep(.0025,.0,abs(e));}
  if(uK==1){c*=1.-.35*smoothstep(.0016,.0,abs(abs(q.x)-.014))*step(0.,q.z);float b=length(vec2(q.x,fract(q.y*11.5)/11.5-.043));if(q.z>0.&&arm<0.&&q.y<1.46&&b<.0058){c=mix(vec3(.85),uA,.3)*(b<.0045?1.:.6);rough=.3;}}
  if(uK==2){c=dye*(.80+.40*vnoise(q*34.)*vnoise(q*11.))*(1.+2.*weft.b*uT.z);rough=.44+.16*vnoise(q*60.);shine=.05;c*=1.-.4*smoothstep(.0014,.0,abs(q.y-1.335))*step(arm,0.);if(q.z>0.&&a>.028&&a<.075&&arm<0.){float w=abs(a-(.034+.032*smoothstep(.90,1.45,q.y)));if(w<.0045){c=vec3(.55)*(.6+.4*step(.5,fract(q.y*190.)));rough=.3;}}}
  if(uK==3){if(q.z>0.&&arm<0.){float b=min(length(q.xy-vec2(.012,1.105)),length(q.xy-vec2(.012,1.005)));if(b<.0085){c=uA*.45;rough=.25;}vec2 k=abs(q.xy-vec2(.095,1.315))-vec2(.038,.005);if(max(k.x,k.y)<0.)c*=.72;}}
  if(uK==4){float legs=smoothstep(.0014,.0,abs(q.z+.004))*step(.03,a)*step(q.y,.95);float worn=smoothstep(.13,.02,abs(q.y-.70))*smoothstep(.0,.07,q.z)+.5*smoothstep(.09,.0,abs(q.y-.50))*step(0.,q.z);c=dye*(.72+.42*vnoise(q*vec3(28.,9.,28.)))*(1.+2.*weft.b*uT.z);c+=max(weft.b,0.)*vec3(.16,.18,.20)*uT.z;float near=1.-smoothstep(.0003,.0008,px);c=mix(c,vec3(.75,.80,.86)*max(max(dye.r,dye.g),dye.b)*2.0,.30*worn*(.4+.6*vnoise(q*30.)));c*=1.-.45*legs;c=mix(c,vec3(.55,.36,.16),.8*smoothstep(.0009,.0003,abs(abs(q.z+.004)-.0045))*step(.03,a)*step(q.y,.95)*step(.4,fract(q.y*180.))*near);}
  if(uM==1){if(arm<0.05){c=vec3(.95,.38,.05);rough=.7;float b=smoothstep(.028,.024,min(abs(q.y-1.06),abs(q.y-1.20)))+smoothstep(.026,.022,abs(a-.095))*step(1.2,q.y);if(b>.5){c=vec3(.80,.83,.80);shine=.5;}}}
  if(uM==2&&q.z>0.&&arm<0.){vec2 k=abs(q.xy-vec2(.085,1.25))-vec2(.034,.022);if(max(k.x,k.y)<0.){c=vec3(.93);if(q.y>1.262)c=vec3(.12,.45,.62);}}
  if(uM>=4){if(q.z>0.&&arm<0.&&length((q.xy-vec2(.095,1.315))*vec2(1.,.8))<.019){c=uM==5?vec3(.85,.62,.20):vec3(.75,.78,.80);rough=.25;}if(arm<.05&&a>.10&&q.y>1.40){c=uM==5?vec3(.80,.60,.22):vec3(.60,.62,.64);}if(uM==5&&q.z>0.&&arm<0.&&abs(q.x-.098)<.036&&abs(q.y-1.285)<.007)c=q.x<.075?vec3(.6,.1,.1):q.x<.098?vec3(.8,.6,.2):q.x<.12?vec3(.1,.25,.5):vec3(.8);}
  if(uM==5&&uK==4&&abs(a-.155)<.02)c=vec3(.6,.1,.1);
  if(!gl_FrontFacing)c*=.35;`,
  shoes: `float n=vnoise(q*300.);if(uK==1){float sole=smoothstep(.029,.026,q.y);c=mix(uA*(.90+.12*n),vec3(.86,.85,.81),sole);rough=.62;if(q.z>.035&&q.z<.10&&abs(a-.128)<.022&&q.y>.05)c=mix(c,vec3(.88),.5*step(.4,fract(q.z*90.+q.y*50.)));c*=1.-.5*smoothstep(.0012,.0,abs(q.y-.0275));}else{float sole=smoothstep(.032,.029,q.y);c=mix(uA*(.68+.5*n*vnoise(q*24.)),vec3(.05),sole);rough=.42+.25*n;c*=1.-.5*smoothstep(.0014,.0,abs(q.z-.062-(q.y-.05)*.3))*step(q.y,.09);}`,
};
// Photographs of cloth (tools/pack_surfaces.py): relief, and light and dark. How many fit into a metre, how strong the relief is, and how strong the light and dark.
export const CLOTH = {
    jersey: [11, 0.55, 0.8],
    sweat: [6, 0.6, 0.8],
    weave: [9, 0.6, 0.8],
    denim: [9, 0.8, 1],
    wool: [8, 0.7, 1],
    leather: [4, 0.9, 0.7],
  },
  plain = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
plain.needsUpdate = true;
const rolls = new Map();
export function roll(name) {
  let t = rolls.get(name);
  if (!t)
    rolls.set(
      name,
      (t = new THREE.TextureLoader()
        .loadAsync(new URL('../assets/you/cloth-' + name + '.webp', import.meta.url).href)
        .then((t) => {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = 8;
          return t;
        })
        .catch(() => plain)),
    );
  return t;
}
export const WOVEN = {
  tee: 'jersey',
  hoodie: 'sweat',
  shirt: 'weave',
  jacket: 'leather',
  blazer: 'wool',
  jeans: 'denim',
  slacks: 'wool',
  shorts: 'weave',
  cargo: 'weave',
};
const EYE = new THREE.Vector3(),
  HERE = new THREE.Vector3();
const LAYERS = 7,
  COMB = { pony: 1, bun: 1, curls: 2, beard: 3, bob: 4, long: 4 };
const SOFT = {
  skin: 'vec3 soft=clamp((dot(geometryNormal,directLight.direction)+vec3(.30,.11,.06))/(1.+vec3(.30,.11,.06)),0.,1.);reflectedLight.directDiffuse+=soft*directLight.color*BRDF_Lambert(material.diffuseColor);',
};
function surface(kind, u) {
  const m = new THREE.MeshStandardMaterial({
    roughness: 0.8,
    side: kind === 'cloth' ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.defines.SNOW_BODY = '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'attribute float aOpen;varying vec3 vMe,vWay;varying float vOpen;uniform float uH;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvMe=position;vWay=normal;vOpen=aOpen;${kind === 'hair' ? 'transformed+=normal*uH*.0062*smoothstep(0.,.7,aOpen);' : ''}`,
      );
    s.fragmentShader =
      'varying vec3 vMe,vWay;varying float vOpen;uniform float uH;uniform vec3 uT;uniform sampler2D uCloth;uniform vec3 uA,uB,uS;uniform vec2 uCover;uniform int uP,uK,uM;uniform float uU;float shine=0.,rough=.8,bump=0.,relief=0.,fa=0.;vec3 weft=vec3(0.);vec2 fu=vec2(0.);\n' +
      HEAD +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `{vec3 q=vMe,c=vec3(.5);float a=abs(q.x),arm=(a-.175)*.5736-(q.y-1.405)*.8192;vec2 nn=vec2((a-.175)*.8192+(q.y-1.405)*.5736,q.z);if(q.y<.72||arm<0.||nn.x<-.085-.0*arm||(q.y>1.44&&a<.17))arm=min(arm,-.001);${PAINT[kind]}diffuseColor.rgb=max(c,0.);}`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;')
        .replace(
          '#include <lights_physical_pars_fragment>',
          THREE.ShaderChunk.lights_physical_pars_fragment.replace(
            'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
            SOFT[kind] || 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
          ),
        )
        .replace(
          '#include <aomap_fragment>',
          `{float o=${kind === 'hair' ? '1.' : 'clamp(vOpen,0.,1.)'};vec3 lit=${kind === 'skin' ? 'pow(vec3(o),vec3(.75,1.1,1.2))' : 'vec3(o)'};reflectedLight.indirectDiffuse*=lit;reflectedLight.indirectSpecular*=o*o;reflectedLight.directDiffuse*=mix(vec3(1.),lit,.55);reflectedLight.directSpecular*=mix(1.,o,.7);}`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(bump),hy=dFdy(bump);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);normal=normalize(abs(d)*normal-sign(d)*(hx*r1+hy*r2)*.8);${
            kind === 'cloth'
              ? `
 if(relief>0.){vec2 ux=dFdx(fu),uy=dFdy(fu);vec3 t=r1*ux.x+r2*uy.x,b=r1*ux.y+r2*uy.y;float k=inversesqrt(max(max(dot(t,t),dot(b,b)),1e-20))*sign(d);normal=normalize(normal+(t*weft.r+b*weft.g)*k*relief*2.);}`
              : ''
          }${
            kind === 'hair'
              ? `
 {float ax=dFdx(fa),ay=dFdy(fa);vec3 g=(r1*ax+r2*ay)*sign(d);along=normalize(cross(normal,g)+vec3(1e-6));}`
              : ''
          }}`,
        )
        .replace(
          '#include <opaque_fragment>',
          `{float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=outgoingLight*pow(f,3.)*(${kind === 'skin' ? 'vec3(1.0,.45,.32)*.35' : 'vec3(shine)*2.'});${
            kind === 'hair'
              ? `
#if NUM_DIR_LIGHTS>0
 vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,Hh=normalize(L+V);float w=vnoise(vec3(fa*900.,vMe.y*40.,3.))-.5,s1=dot(normalize(along+normal*(.10+.16*w)),Hh),s2=dot(normalize(along-normal*(.12-.20*w)),Hh);vec3 lit=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.004));outgoingLight+=lit*(vec3(.055)*pow(max(1.-s1*s1,0.),60.)+diffuseColor.rgb*.9*pow(max(1.-s2*s2,0.),18.));
#endif
`
              : ''
          }}
#include <opaque_fragment>`,
        );
  };
  m.customProgramCacheKey = () => 'human-' + kind;
  return m;
}
// Light goes a little way through skin, red the farthest, so it fades slowly into the shade. Only the diffuse light: highlights blow up where the plain light is zero.
const eyeMaterial = (u) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.08 });
  m.defines.NOSNOW = '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'varying vec3 vMe;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMe=normalize(position);');
    s.fragmentShader =
      'varying vec3 vMe;uniform vec3 uE;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `{float r=length(vMe.xy)*step(0.,vMe.z)+2.*step(vMe.z,0.),t=atan(vMe.y,vMe.x);vec3 c=mix(vec3(.86,.83,.80),vec3(.72,.42,.38),smoothstep(.55,1.,r)*.5);float iris=smoothstep(.475,.455,r);vec3 i=uE*(1.1+.7*sin(t*23.+sin(t*7.)*2.)*smoothstep(.15,.4,r)*.5+.5*smoothstep(.40,.22,r));i*=1.-.75*smoothstep(.38,.46,r);c=mix(c,i,iris);c*=1.-.97*smoothstep(.20,.18,r);c*=1.-.55*smoothstep(.15,.62,vMe.y);diffuseColor.rgb=c;}`,
      );
  };
  m.customProgramCacheKey = () => 'human-eye';
  return m;
};
// ---------- Hats, glasses and the rest, in the same metres as the body ----------
const lathe = (pts, n = 40) =>
  new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );
// What shows under an open jacket.
export const below = (l) => (l.mark === 3 ? 0xe6ebf2 : l.mark === 4 ? 0x20242a : 0xe4e1d8);
// A band round the neck, open in front, folded over and down to two points.
export function wearables(l) {
  const out = [],
    top = CLOTHS[l.topC]?.[1] ?? 0x4e5e3a,
    under = below(l),
    add = (bone, g, c, rough = 0.85, metal = 0, o = {}) =>
      out.push({ bone, g, m: { color: c, roughness: rough, metalness: metal, side: THREE.DoubleSide, ...o } }),
    hc = CLOTHS[l.hatC]?.[1] ?? 0x1f2c47,
    oval = (g, x = 1, z = 1.18, y = 0, dz = -0.01, tilt = 0) => {
      g.scale(x, 1, z);
      if (tilt) g.rotateX(tilt);
      return g.translate(0, y, dz);
    },
    dome = (r, h, p = 0.5) =>
      Array.from({ length: 15 }, (_, i) => {
        const a = ((i / 14) * Math.PI) / 2;
        return [r * Math.cos(a) ** p + 1e-4, h * Math.sin(a)];
      });
  const brim = (w, len, drop) => {
    const g = new THREE.RingGeometry(0.8, 1, 40, 8, Math.PI, Math.PI),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = -p.getY(i),
        r = (Math.hypot(x, y) - 0.8) / 0.2,
        a = Math.atan2(y, x),
        s = Math.sin(a);
      p.setXYZ(
        i,
        Math.cos(a) * (w + r * 0.004),
        -r * drop * s - 0.022 * Math.cos(a) ** 2 * r,
        s * (0.098 + r * len * s),
      );
    }
    g.computeVertexNormals();
    return g;
  };
  if (l.hat === 'cap') {
    add('head', oval(lathe(dome(0.0905, 0.088, 0.55)), 1, 1.17, 1.712, -0.01, -0.05), hc);
    add('head', brim(0.086, 0.085, 0.01).translate(0, 1.716, -0.004), hc);
    add('head', new THREE.SphereGeometry(0.006, 10, 8).translate(0, 1.8, -0.014), hc);
  }
  if (l.hat === 'beanie') {
    add('head', oval(lathe([...dome(0.094, 0.118, 0.62)].reverse()), 1, 1.17, 1.705, -0.012, -0.1), hc, 0.95);
    add(
      'head',
      oval(
        lathe([
          [0.0925, 0],
          [0.098, 0.004],
          [0.099, 0.03],
          [0.0945, 0.038],
        ]),
        1,
        1.17,
        1.69,
        -0.012,
        -0.1,
      ),
      hc,
      0.95,
    );
  }
  if (l.hat === 'sunhat') {
    add('head', oval(lathe([...dome(0.0935, 0.095, 0.45)]), 1, 1.16, 1.716, -0.01, -0.04), hc, 0.95);
    add(
      'head',
      oval(
        lathe([
          [0.092, 0.004],
          [0.13, -0.002],
          [0.185, -0.016],
          [0.186, -0.02],
        ]),
        1,
        1.06,
        1.72,
        -0.008,
        -0.04,
      ),
      hc,
      0.95,
    );
    add(
      'head',
      oval(
        lathe([
          [0.0945, 0.002],
          [0.095, 0.024],
        ]),
        1,
        1.16,
        1.718,
        -0.01,
        -0.04,
      ),
      0x3a2a20,
    );
  }
  if (l.hat === 'helmet') {
    add('head', oval(lathe(dome(0.106, 0.105, 0.6)), 1, 1.16, 1.708, -0.01, -0.04), 0xf0b41e, 0.35);
    add(
      'head',
      oval(
        lathe([
          [0.104, 0.002],
          [0.122, -0.004],
          [0.123, -0.008],
        ]),
        1,
        1.19,
        1.71,
        0.0,
        -0.04,
      ),
      0xf0b41e,
      0.35,
    );
    add('head', new THREE.BoxGeometry(0.022, 0.012, 0.2).translate(0, 1.812, -0.01), 0xf0b41e, 0.35);
  }
  if (l.hat === 'peak') {
    add(
      'head',
      oval(
        lathe([
          [0.092, 0],
          [0.0935, 0.034],
          [0.118, 0.062],
          [0.112, 0.074],
          [0.0, 0.078],
        ]),
        1,
        1.15,
        1.708,
        -0.01,
        -0.08,
      ),
      hc,
      0.8,
    );
    add(
      'head',
      oval(
        lathe([
          [0.0935, 0.004],
          [0.0948, 0.03],
        ]),
        1,
        1.15,
        1.708,
        -0.01,
        -0.08,
      ),
      0x101214,
      0.4,
    );
    add('head', brim(0.089, 0.048, 0.026).translate(0, 1.714, 0.004), 0x0c0d0f, 0.18);
    add(
      'head',
      new THREE.SphereGeometry(0.012, 14, 10).scale(1, 1.1, 0.4).translate(0, 1.758, 0.118),
      l.mark === 5 ? 0xd8a63a : 0xc4c8cc,
      0.25,
      0.9,
    );
  }
  if (l.glasses !== 'none') {
    const dark = l.glasses === 'sun',
      r = l.glasses === 'round',
      c = dark ? 0x15161a : r ? 0xa8843c : 0x1c1c20,
      met = r ? 0.9 : 0.1,
      sh = (w, h, k) => {
        const s = new THREE.Shape(),
          n = 40;
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * 2 * Math.PI,
            x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** k * w,
            y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** k * h;
          i ? s.lineTo(x, y) : s.moveTo(x, y);
        }
        return s;
      },
      w = r ? 0.0215 : 0.025,
      h = r ? 0.0205 : dark ? 0.0195 : 0.0165,
      k = r ? 1 : 0.55;
    for (const s of [1, -1]) {
      const f = sh(w, h, k);
      f.holes.push(sh(w - 0.0026, h - 0.0026, k));
      add(
        'head',
        new THREE.ExtrudeGeometry(f, { depth: 0.003, bevelEnabled: false, curveSegments: 1 })
          .rotateY(s * 0.1)
          .translate(s * 0.0335, 1.658, 0.0935),
        c,
        0.3,
        met,
      );
      add(
        'head',
        new THREE.ShapeGeometry(sh(w - 0.002, h - 0.002, k)).rotateY(s * 0.1).translate(s * 0.0335, 1.658, 0.095),
        dark ? 0x090a0c : 0x9fb4c0,
        0.15,
        0.0,
        { transparent: true, opacity: dark ? 0.88 : 0.05, depthWrite: dark },
      );
      add(
        'head',
        new THREE.BoxGeometry(0.0026, 0.004, 0.098).rotateY(-s * 0.14).translate(s * 0.0705, 1.662, 0.045),
        c,
        0.3,
        met,
      );
    }
    add('head', new THREE.BoxGeometry(0.018, 0.003, 0.003).translate(0, 1.664, 0.0965), c, 0.3, met);
  }
  // The seam round the neck.
  if (l.top !== 'shirt') {
    const b = l.build ? 0.9 : 1,
      T = (r, t, y, tilt, z, c) =>
        add(
          'spine_03',
          new THREE.TorusGeometry(r * b, t, 12, 56)
            .scale(1, 1.02, 1.3)
            .rotateX(-Math.PI / 2 + tilt)
            .translate(0, y, z),
          c,
          0.95,
        );
  }

  if (l.extra === 'watch') {
    const p = V(0.4704, 0.983, -0.006);
    const q = new THREE.CylinderGeometry(0.019, 0.019, 0.009, 24)
      .rotateX(Math.PI / 2)
      .rotateY(Math.PI / 2)
      .rotateZ(0.61)
      .translate(p.x + 0.0245, p.y + 0.0172, p.z);
    add('lowerarm_l', q, 0xc8ccd0, 0.2, 0.95);
    add(
      'lowerarm_l',
      new THREE.TorusGeometry(0.0285, 0.0055, 10, 28)
        .scale(1, 1, 1.7)
        .rotateX(Math.PI / 2)
        .rotateZ(0.61)
        .translate(p.x, p.y, p.z),
      0x2a1c14,
      0.6,
    );
  }
  if (l.extra === 'chain')
    add(
      'spine_03',
      new THREE.TorusGeometry(0.082, 0.0026, 8, 60).scale(1, 1.12, 1).rotateX(-1.02).translate(0, 1.424, 0.026),
      0xd8b04a,
      0.2,
      1,
    );
  if (l.extra === 'scarf') {
    const sc = CLOTHS[l.extraC]?.[1] ?? 0x9a2626;
    for (const [r, y, t] of [
      [0.07, 1.485, 0.026],
      [0.078, 1.462, 0.027],
    ])
      add(
        'neck',
        new THREE.TorusGeometry(r, t, 14, 44).scale(1, 1.02, 0.95).rotateX(-1.22).translate(0, y, -0.008),
        sc,
        0.98,
      );
    add(
      'spine_03',
      new THREE.CapsuleGeometry(0.03, 0.2, 6, 14)
        .scale(1.05, 1, 0.42)
        .rotateZ(0.06)
        .rotateX(-0.05)
        .translate(0.05, 1.335, 0.118),
      sc,
      0.98,
    );
  }
  return out;
}
export class Human extends Resident {
  constructor(E) {
    super(E.scene, { table: HUMAN, levels: [], free: [] });
    this.E = E;
    this.look = null;
    this.ready = false;
    this.token = 0;
    this.meshes = [];
    this.things = [];
  }
  // The skeleton is like everybody's; the pieces are hung on it by wear().
  flesh(model, list) {
    const B = this.B;
    this.skeleton = new THREE.Skeleton(list.map((b) => b.o));
    this.order = BONES.map((n) => list.findIndex((b) => b.o.name === n));
    const c = (h) => ({ value: C(h) });
    this.k = { skin: c(0xffffff), hair: c(0), top: c(0), under: c(0xe9e6de), legs: c(0), shoes: c(0), eye: c(0) };
    const mk = (kind, a, o = {}) => {
      const u = {
          uA: this.k[a],
          uB: this.k.hair,
          uS: { value: V(0, 0, 0) },
          uCover: { value: new THREE.Vector2(0, 9) },
          uP: { value: 0 },
          uK: { value: 0 },
          uM: { value: 0 },
          uU: { value: 0 },
          uH: { value: 0 },
          uT: { value: V(8, 1, 1) },
          uCloth: { value: plain },
          ...o,
        },
        m = surface(kind, u);
      m.u = u;
      return m;
    };
    this.mats = {
      skin: mk('skin', 'skin'),
      hair: mk('hair', 'hair'),
      top: mk('cloth', 'top'),
      under: mk('cloth', 'under', { uU: { value: 1 } }),
      legs: mk('cloth', 'legs'),
      shoes: mk('shoes', 'shoes'),
    };
    // Hair is drawn in layers, each a little farther out and with fewer strands.
    const layers = (k) =>
      Array.from({ length: LAYERS }, (_, i) =>
        mk('hair', 'hair', { uH: { value: i / (LAYERS - 1) }, uS: this.mats.hair.u.uS, uK: k }),
      );
    this.combs = { hair: { value: 0 }, beard: { value: 3 } };
    this.layers = { hair: layers(this.combs.hair), beard: layers(this.combs.beard) };
    // Eyes and lids turn on the head's bone.
    const h = B.head,
      at = (g, x, y, z) => {
        g.position.set(x - h.pos.x, y - h.pos.y, z - h.pos.z);
        h.o.add(g);
        return g;
      },
      em = eyeMaterial({ uE: this.k.eye }),
      ball = new THREE.SphereGeometry(0.0129, 32, 24),
      lid = new THREE.SphereGeometry(0.01355, 28, 12, 0, Math.PI, 0, Math.PI * 0.52);
    this.lidMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    this.lidMat.defines.NOSNOW = '';
    this.eyes = [1, -1].map((s) => at(new THREE.Mesh(ball, em), s * 0.0318, 1.659, 0.0745));
    this.lids = [1, -1].map((s) => at(new THREE.Mesh(lid, this.lidMat), s * 0.0318, 1.659, 0.0745));
    this.gaze = 0;
    this.glance = 0;
  }
  // Puts on a look (look.js). The old one stays until every piece of the new one is here.
  async wear(l) {
    const mine = ++this.token;
    l = { ...l };
    const want = pieces(l);
    const cloths = [
      l.mark === 1 ? 'weave' : WOVEN[l.top],
      l.top === 'blazer' ? 'weave' : 'jersey',
      WOVEN[l.legs] || 'weave',
    ];
    let got, rolled;
    try {
      rolled = await Promise.all(cloths.map(roll));
      got = await Promise.all(
        want.map(async ([n, m]) => [
          await piece(n, this.order, (j) => this.bones.findIndex((b) => b.o.name === j)),
          m,
          n,
        ]),
      );
    } catch (e) {
      console.warn('A piece of the player is missing.', e);
      return false;
    }
    if (mine !== this.token) return false;
    this.look = l;
    for (const q of this.meshes) q.removeFromParent();
    for (const o of this.things) {
      o.removeFromParent();
      o.geometry.dispose();
      o.material.dispose();
    }
    this.things.length = 0;
    const k = this.k,
      M = this.mats,
      set = (t, h) => k[t].value.set(h);
    set('skin', SKINS[l.skin][1]);
    set('hair', DYES[l.dye][1]);
    set('eye', EYES[l.eyes][1]);
    set('top', CLOTHS[l.topC][1]);
    set('legs', CLOTHS[l.legsC][1]);
    set('shoes', CLOTHS[l.shoesC][1]);
    k.under.value.set(below(l));
    this.lidMat.color.set(SKINS[l.skin][1]).multiplyScalar(0.8);
    const long = l.top !== 'tee',
      cap = l.hat !== 'none';
    M.skin.u.uS.value.set(l.beard === 'stubble' ? 0.55 : l.beard === 'beard' ? 0.9 : 0, l.hair === 'none' ? 0 : 0.9, 0);
    M.skin.u.uCover.value.set(long ? 0.505 : 0.135, { shorts: 0.56, cargo: 0.125 }[l.legs] || 0.105);
    M.hair.u.uS.value.set(cap ? 1 : 0, 0, 0);
    M.top.u.uP.value = l.print || 0;
    M.top.u.uK.value = { shirt: 1, jacket: 2, blazer: 3, hoodie: 5 }[l.top] || 0;
    ['top', 'under', 'legs'].forEach((k, i) => {
      const u = M[k].u;
      u.uCloth.value = rolled[i];
      u.uT.value.set(...CLOTH[cloths[i]]);
    });
    this.combs.hair.value = COMB[l.hair] || 0;
    M.under.u.uK.value = 0;
    M.top.u.uM.value = l.mark || 0;
    M.under.u.uK.value = l.top === 'blazer' ? 1 : 0;
    M.legs.u.uK.value = { jeans: 4, cargo: 6 }[l.legs] || 0;
    M.legs.u.uM.value = 0;
    M.shoes.u.uK.value = l.shoes === 'sneakers' ? 1 : 2;
    this.meshes = got
      .flatMap(([g, m, n]) =>
        m === 'hair' ? this.layers[n === 'beard' ? 'beard' : 'hair'].map((q, i) => [g, q, i]) : [[g, M[m], 0]],
      )
      .map(([g, m, i]) => {
        const q = new THREE.SkinnedMesh(g, m);
        q.userData.layer = i;
        if (m === M.skin)
          q.onBeforeRender = (r, s, cam) => {
            EYE.setFromMatrixPosition(cam.matrixWorld);
            this.away =
              EYE.distanceTo(HERE.setFromMatrixPosition((this.B.head?.o || this.group).matrixWorld)) *
              cam.projectionMatrix.elements[5] ** -1;
          };
        q.bind(this.skeleton, new THREE.Matrix4());
        q.frustumCulled = false;
        q.receiveShadow = true;
        q.castShadow = !!this.casts && !i;
        this.group.add(q);
        return q;
      });
    for (const { bone, g, m } of wearables(l)) {
      const b = this.B[bone],
        q = new THREE.Mesh(g, new THREE.MeshStandardMaterial(m));
      q.material.defines.SNOW_BODY = '';
      q.position.copy(b.pos).negate();
      q.receiveShadow = true;
      q.castShadow = !!this.casts;
      b.o.add(q);
      this.things.push(q);
    }
    if (!this.ready) {
      this.ready = true;
      await this.E.prepare?.(this.group);
    }
    return true;
  }
  shade(on) {
    if (on === this.casts) return;
    this.casts = on;
    for (const q of [...this.meshes, ...this.things]) q.castShadow = on && !q.userData.layer;
  }
  begin(p) {
    this.wide = 1;
    super.begin(p);
  }
  // On foot the hips have a life of their own (gait.js), and the spine lies between them and the chest.
  finish(p, t, o) {
    const m = p.motion;
    if (m) {
      const h = m.pelvis;
      this.D.get('pelvis').multiply(this.q.setFromEuler(TURN.set(h.tilt, h.yaw, h.list, 'YXZ')));
    }
    // From some way off the upper layers of hair show nothing.
    for (const m of this.meshes) if (m.userData.layer > 2) m.visible = !(this.away > 3);
    super.finish(p, t, o);
    const blink = this.u.uLid.value,
      G = (this.glance +=
        ((Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1) > 0.35 ? Math.sign(Math.sin(t * 0.23)) * 0.22 : 0) - this.glance) *
        0.2);
    for (const e of this.eyes) e.rotation.set(0, G, 0);
    for (const l of this.lids) {
      l.rotation.x = -1.02 + blink * 1.32;
      l.visible = blink > 0.04;
    }
  }
  // The hips go where the stride has them, and each leg is bent so that its foot is where it belongs.
  stand(p, o) {
    const B = this.B,
      D = this.D,
      m = p.motion;
    for (const [i, s] of ['_l', '_r'].entries()) {
      const k = i ? -1 : 1,
        held = !i && !p.fist ? 0 : this.grip,
        curl = Math.max(held, m ? m.curl : 0.3),
        hand = D.get('hand' + s),
        flex = this.q.setFromEuler(
          TURN.set(m ? m.wrist[i] * (1 - Math.min(1, held)) : 0, 0, held ? 0 : -k * 0.1, 'XYZ'),
        ),
        h = B['hand' + s];
      if (m) {
        // Shoulders swing with the arms.
        const c = B['clavicle' + s];
        c.goal
          .copy(D.get('chest'))
          .multiply(TWO.setFromEuler(TURN.set(0, -k * m.shoulder[i], k * (m.shrug + this.raised(s) * 0.4), 'YXZ')));
        B['sleeve' + s].goal.slerpQuaternions(c.goal, B['upperarm' + s].goal, 0.5);
      }
      this.goal('hand' + s, TWO.copy(hand).multiply(flex));
      const bend = (n, by, a) =>
        (B[n + s].goal ||= new THREE.Quaternion()).copy(by).multiply(TWO.setFromAxisAngle(ALONG, k * a));
      bend('fingers', h.goal, -curl * 0.72);
      bend('tips', B['fingers' + s].goal, -curl * 0.85);
      bend('thumb', h.goal, curl * 0.32);
    }
    if (!m) {
      this.pose();
      for (const s of ['_l', '_r']) if (B['toes' + s].goal) B['toes' + s].goal = null;
      super.stand(p, o);
      return;
    }
    const S = o.S,
      P = m.pelvis,
      po = B.pelvis.o.position,
      pel = D.get('pelvis'),
      c = Math.cos(p.sway || 0),
      n = Math.sin(p.sway || 0),
      y = (0.905 + P.y) / S;
    // Leaning into a corner turns everything about the soles.
    po.set((P.x / S) * c - y * n, y * c + (P.x / S) * n, P.z / S).sub(this.v.copy(this.hipLocal).applyQuaternion(pel));
    const a = B.calf_l.pos.distanceTo(B.thigh_l.pos),
      b = B.foot_l.pos.distanceTo(B.calf_l.pos),
      hips = [];
    let deep = 0;
    for (const [i, s] of ['_l', '_r'].entries()) {
      const f = m.feet[i],
        h = B['thigh' + s].pos.clone().sub(B.pelvis.pos).applyQuaternion(pel).add(po),
        x = f.x / S - h.x,
        z = f.z / S - h.z,
        flat = Math.hypot(x, z),
        most = (a + b) * 0.9985;
      hips.push(h);
      // Too far for the leg: the hips come down a little.
      if (f.down && flat < most) deep = Math.max(deep, h.y - f.y / S - Math.sqrt(most * most - flat * flat));
    }
    deep = Math.min(deep, 0.12);
    po.y -= deep;
    for (const [i, s] of ['_l', '_r'].entries()) {
      const f = m.feet[i],
        h = hips[i],
        to = this.d1.set(f.x / S - h.x, f.y / S - h.y + deep, f.z / S - h.z),
        d = Math.min((a + b) * 0.9995, Math.max(0.12, to.length())),
        // Knees point where the feet point, or between them and the hips.
        out = (f.yaw + P.yaw) / 2 + (i ? -0.04 : 0.04);
      to.normalize();
      const side = this.d2.set(Math.sin(out), 0, Math.cos(out)).cross(to).normalize(),
        open = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d))),
        knee = this.p1.copy(to).applyQuaternion(this.q.setFromAxisAngle(side, -open)),
        shin = this.p2.copy(to).multiplyScalar(d).addScaledVector(knee, -a).normalize();
      for (const [n, w] of [
        ['thigh', knee],
        ['calf', shin],
      ]) {
        const up = this.v.copy(w).negate(),
          q = D.get(n + s);
        q.setFromRotationMatrix(this.m.makeBasis(side, up, this.w.crossVectors(side, up)));
        this.goal(n + s, q);
      }
      const q = D.get('foot' + s).setFromEuler(TURN.set(f.a, f.yaw, 0, 'YXZ'));
      this.goal('foot' + s, q);
      (B['toes' + s].goal ||= new THREE.Quaternion()).copy(q).multiply(this.q.setFromAxisAngle(ACROSS, -f.toe));
    }
    this.pose();
  }
  // A hand that takes hold of something closes to the fingertips.
  bendTo(s, at, curl) {
    super.bendTo(s, at, curl);
    const k = s === '_l' ? 1 : -1;
    (this.B['tips' + s].goal ||= new THREE.Quaternion())
      .copy(this.B['fingers' + s].goal)
      .multiply(TWO.setFromAxisAngle(ALONG, -k * 0.85 * Math.max(0.15, curl ?? this.grip)));
  }
  raised(s) {
    return clamp((this.v.set(0, -1, 0).applyQuaternion(this.D.get('upperarm' + s)).y + 1) / 2, 0, 1);
  }
}
