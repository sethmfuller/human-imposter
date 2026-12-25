// What modelled residents wear at work and on their days off.
// Uniforms are cut in the shader: every point of the body knows where it is on the standing figure (vRest), so seams, pockets, buttons and stripes are
// drawn there, sharp at any distance. What sticks out (hats, badges, belts, glasses) is geometry that hangs on a bone.
import * as THREE from '../vendor/three/three.module.min.js';
import { merge, limb, at as M, SPH, CYL, BOX } from '../vehicles/models.js';

// The order is the number in the shader (uKit); 0 is everyday clothes.
export const KITS = [
  '',
  'police',
  'chef',
  'med',
  'doctor',
  'apron',
  'hivis',
  'mech',
  'suit',
  'red',
  'fire',
  'sport',
  'patient',
  'parka',
];
export const kitOf = (n) => Math.max(0, KITS.indexOf(n));
// On days off: the pattern of the shirt (uPrint; 0 keeps the flowers) and something to put on.
export const PRINTS = ['flowers', 'plain', 'stripes', 'check', 'dots', 'pinstripes'];
export const EXTRAS = ['glasses', 'shades', 'cap', 'sunhat', 'beanie', 'phones', 'camera'];
// Always the same for the same person: `seed` is anything from 0 to 100.
export function casual(seed) {
  const a = (seed * 17.31) % 1,
    b = (seed * 5.77) % 1,
    c = (seed * 29.9) % 1;
  return {
    print: a < 0.34 ? 0 : 1 + Math.floor(((a - 0.34) / 0.66) * (PRINTS.length - 1) * 0.9999),
    extra: b < 0.42 ? EXTRAS[Math.floor(c * EXTRAS.length * 0.9999)] : null,
  };
}

// ---------- Cut and sewn in the shader ----------
const n4 = (v) => v.toFixed(4);
// Where the clothes of a design end: its waist, the top of its shoes, its elbow and wrist, and which points belong to an arm.
export function tailor(T) {
  const [ex, ey] = T.side.lowerarm,
    [hx, hy] = T.side.hand,
    dx = hx - ex,
    dy = hy - ey,
    l = dx * dx + dy * dy,
    fem = T.file === 'sara';
  return {
    fem,
    define: `
const float WAIST=${fem ? '.5660' : '.5520'},SHOE=${fem ? '.0700' : '.0980'},FEM=${fem ? '1.' : '0.'};
float armOf(float ax,float y){return step(.300,y)*${fem ? 'step(.085+(.57-y)*.35,ax)' : 'step(.1150,ax)'};}
float along(float ax,float y){return dot(vec2(ax-${n4(ex)},y-${n4(ey)}),vec2(${n4(dx / l)},${n4(dy / l)}));}
`,
  };
}
export const VERTEX = `
 // Sleeves and trouser legs lie over the skin.
 if(uKit>.5&&position.y>SHOE&&position.y<.78){ float a=armOf(abs(position.x),position.y);transformed+=normal*(uKit>12.5&&position.y>.44?.0125:.0042)*(1.-a*smoothstep(.86,.95,along(abs(position.x),position.y))); }
`;
export const FRAGMENT = `
uniform float uKit,uPrint;uniform vec3 uExtra;float gCloth=0.,gShine=0.;
float aa(float d){return clamp(.5-d/(fwidth(d)+1e-6),0.,1.);}
float rect(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return aa(max(q.x,q.y));}
float edge(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return aa(abs(max(q.x,q.y))-.0009);}
float disc(vec2 p,vec2 c,float r){return aa(length(p-c)-r);}
float band(float v,float c,float h){return aa(abs(v-c)-h);}
float row(float v,float a,float b,float s){return (a+s*floor(clamp((v-a)/s+.5,0.,floor((b-a)/s+.5))));}
vec3 pattern(vec3 b,vec3 q){ // q: metres of cloth, roughly, across the body, up, and through it
 vec2 p=vec2(q.x+q.z*.6,q.y);
 if(uPrint<1.5)return b;
 if(uPrint<2.5)return mix(b,mix(vec3(.80,.78,.72),b,.12),smoothstep(.45,.55,fract(p.y*38.)));
 if(uPrint<3.5){vec2 s=smoothstep(.46,.54,abs(fract(p*30.)-.5)*2.);return mix(b,vec3(.82,.80,.75),(s.x+s.y)*.42);}
 if(uPrint<4.5){vec2 g=p*34.;g.x+=.5*mod(floor(g.y),2.);return mix(b,vec3(.86,.84,.78),1.-smoothstep(.20,.27,length(fract(g)-.5)));}
 return mix(b,mix(b,vec3(.85),.6),1.-smoothstep(.06,.12,abs(fract(p.x*52.)-.5)));}
void dress(inout vec3 c){
 float y=vRest.y,x=vRest.x,ax=abs(x),z=vRest.z;if(y>.795)return;
 float arm=armOf(ax,y),t=along(ax,y),bare=step(.5,gSkin),throat=step(.700,y)*bare*step(ax,.045),front=step(-.02,z)*step(-.35,vRestN.z)*step(ax,.105);
 float drop=clamp((.715-y)/.15,0.,1.3),tie=(1.-FEM)*step(.034,z)*step(.520,y)*step(y,.728)*step(abs(x-.028*drop),.013+.0155*drop);
 vec2 p=vec2(x,y),q=vec2(ax,y);int k=int(uKit+.5);
 if(k==0){ // days off: another shirt or dress instead of the flowers
  if(uPrint<.5)return;
  float belt=FEM>.5?step(.553,y)*step(y,.606):step(y,.585)*step(ax,.050)*step(0.,z),cl=(1.-bare)*(1.-tie)*(1.-belt)*step(FEM>.5?.345:.548,y)*step(y,FEM>.5?.722:.775)*(1.-arm*step(.5,t));
  vec3 b=pattern(uShirt,vRest);float seam=front*(1.-FEM)*band(x,-.004,.0008)*step(.585,y);
  b*=1.-.35*seam;c=mix(c,b,cl);gCloth=max(gCloth,cl);return;}
 float isShort=(k==3||k==5||k==12)?1.:0.;
 float up=max((1.-arm)*step(WAIST,y)*(1.-throat),arm*step(t,k==13?1.3:.93)*(1.-isShort*bare)),leg=(1.-arm)*step(SHOE,y)*step(y,WAIST),shoe=(1.-arm)*step(y,SHOE),scarf=FEM*step(.722,y)*step(ax,.110)*(1.-bare)*(1.-arm*step(.09,ax));
 vec3 top=uShirt,bot=uShorts,ink=vec3(.016,.017,.02),gold=vec3(.62,.36,.07),white=vec3(.80,.79,.76),silver=vec3(.62,.64,.66),neck=top*.8;
 vec3 T=top,B=bot,S=vec3(.022,.017,.014);float cuff=band(t,.90,.035)*arm;
 float placket=band(x,0.,.0007)*front*step(y,.735),btn=disc(p,vec2(0.,row(y,WAIST+.022,.715,.030)),.0036)*front,seamLeg=band(z,-.026,.0008)*step(.5,abs(vRestN.x));
 B*=1.-.4*seamLeg;if(FEM>.5&&y<.362)B=bot*.45;
 if(k==1){ // police
  T*=1.-.45*placket;T=mix(T,silver,btn);float pk=front*rect(q,vec2(.046,.655),vec2(.0175,.0205));T=mix(T,top*1.25,pk);T*=1.-.6*front*max(edge(q,vec2(.046,.655),vec2(.0175,.0205)),band(y,.667,.0008)*step(abs(ax-.046),.0175));T=mix(T,gold,front*disc(q,vec2(.046,.6655),.0026));
  T=mix(T,gold,max(band(t,.70,.022),band(t,.80,.022))*arm);B=mix(B,gold,band(z,-.026,.0045)*step(.55,abs(vRestN.x))*(1.-FEM*step(y,.362)));neck=ink;c=mix(c,ink,tie);}
 else if(k==2){ // chef
  T*=1.-.25*band(x,.040,.0008)*front;T=mix(T,ink,front*disc(q,vec2(.027,row(y,WAIST+.03,.705,.030)),.0042));T=mix(T,vec3(.55,.05,.04),step(.728,y));neck=vec3(.55,.05,.04);
  vec2 g=floor((vRest.xy+vRest.zy*.5)*150.);B=mix(bot,white*.75,mod(g.x+g.y,2.)*.8);
  float ap=step(.415,y)*step(y,WAIST+.012)*max(step(-.02,z),step(.05,ax));B=mix(B,white,ap);B*=1.-.35*ap*(band(ax,.030,.0007)+band(y,.425,.0008));T=mix(T,white*.9,step(y,WAIST+.012));c=mix(c,top,tie);tie=0.;}
 else if(k==3){ // nurse
  float v=(y-.690)*.75;T=mix(T,top*.45,front*band(ax-v,0.,.0035)*step(.690,y));T=mix(T,top*.55,front*edge(p,vec2(.046,.650),vec2(.017,.019)));T=mix(T,vec3(.75,.08,.08),front*max(rect(p,vec2(-.046,.668),vec2(.010,.0028)),rect(p,vec2(-.046,.668),vec2(.0028,.010))));
  B=mix(B,bot*.55,edge(q,vec2(.060,.490),vec2(.022,.026))*step(-.02,z));S=white;neck=top*.45;}
 else if(k==4){ // doctor: a coat over shirt and tie
  float open=front*step(ax,.010+max(y-.600,0.)*.30)*step(.600,y);vec3 sh=vec3(.36,.50,.66);T=mix(top,sh,open);T=mix(T,ink,open*band(ax,.010+max(y-.600,0.)*.30,.0012)*.6);T*=1.-.4*front*band(ax,.026+max(y-.640,0.)*.42,.0009)*step(.640,y);
  T*=1.-.5*front*edge(p,vec2(.050,.652),vec2(.016,.018));T=mix(T,vec3(.05,.12,.55),front*rect(p,vec2(.043,.675),vec2(.0016,.009)));T=mix(T,vec3(.55,.05,.05),front*rect(p,vec2(.049,.675),vec2(.0016,.009)));T=mix(T,white,front*rect(p,vec2(-.048,.662),vec2(.015,.0075)));T=mix(T,vec3(.10,.30,.45),front*rect(p,vec2(-.048,.6665),vec2(.015,.0030)));
  float coat=step(FEM>.5?.362:.405,y);B=mix(B,top,coat);B*=1.-.45*coat*step(-.02,z)*max(band(x,0.,.0012),edge(q,vec2(.064,.488),vec2(.021,.024)));neck=vec3(.30,.05,.06);c=mix(c,vec3(.30,.05,.06),tie);}
 else if(k==5){ // apron
  float bib=step(-.012,z)*step(ax,mix(.082,.046,smoothstep(.630,.690,y)))*step(y,.704),strap=band(ax,.040+(y-.70)*.02,.0055)*step(.700,y)*step(y,.775);
  T=mix(T,uExtra,max(bib,strap));T*=1.-.4*bib*max(band(y,.700,.0009),band(ax,mix(.082,.046,smoothstep(.630,.690,y))-.004,.0007));T=mix(T,white,bib*rect(p,vec2(-.022,.678),vec2(.016,.0065)));T=mix(T,uExtra*.7,band(y,WAIST+.012,.005));
  float sk=step(.400,y)*step(-.012,z)*step(ax,.110);B=mix(B,uExtra,sk);B*=1.-.45*sk*max(edge(p,vec2(0.,.490),vec2(.052,.028)),band(x,0.,.0008)*step(.462,y)*step(y,.518));c=mix(c,uExtra,tie);tie=0.;}
 else if(k==6){ // high visibility
  float vest=1.-arm*step(-.35,t)*step(.095,ax);T=mix(top,uExtra,vest);float s=max(max(band(y,.592,.011),band(y,.650,.011)),band(ax,.047,.0085)*step(.650,y))*vest,r=max(max(band(y,.592,.006),band(y,.650,.006)),band(ax,.047,.0048)*step(.650,y))*vest;
  T=mix(T,vec3(.62,.74,.05),s);T=mix(T,silver,r);gShine=r*up;T*=1.-.5*band(x,0.,.0010)*front;B*=1.-.35*step(0.,z)*edge(q,vec2(.074,.300),vec2(.024,.034));c=mix(c,uExtra,tie);tie=0.;S=vec3(.16,.09,.04);}
 else if(k==7){ // overalls
  T*=1.-.6*band(x,0.,.0014)*front;B*=1.-.6*band(x,0.,.0014)*step(0.,z)*step(.47,y);T=mix(T,white,front*rect(p,vec2(-.046,.668),vec2(.0165,.0075)));T=mix(T,vec3(.55,.05,.04),front*edge(p,vec2(-.046,.668),vec2(.0165,.0075)));T*=1.-.5*front*edge(p,vec2(.046,.655),vec2(.0165,.0190));B*=1.-.5*edge(q,vec2(.078,.380),vec2(.018,.026))*step(-.03,z);
  float oil=smoothstep(.70,.95,sin(x*31.+sin(y*57.)*1.7)*sin(y*37.+z*60.+sin(x*71.)*1.3)*.5+.5);T=mix(T,ink,oil*.30);B=mix(B,ink,oil*.35);}
 else if(k==8){ // suit
  float w=max(y-.592,0.)*.40,open=front*step(ax,w);T=mix(top,white,open);float lap=front*step(w,ax)*step(ax,w+.020*smoothstep(.592,.640,y))*step(.592,y);T=mix(T,top*1.7+.006,lap);T*=1.-.6*front*band(ax,w+.020*smoothstep(.592,.640,y),.0008);T=mix(T,ink,front*disc(p,vec2(0.,.583),.0042));T=mix(T,white,front*rect(p,vec2(.052,.672),vec2(.010,.0032)));
  float tail=step(FEM>.5?.520:.478,y);B=mix(B,top,tail);B*=1.-.5*tail*step(0.,z)*max(aa(ax-max(.500-y,0.)*.9-.001),edge(q,vec2(.062,.525),vec2(.018,.004)));neck=uBall;c=mix(c,uBall*.8,tie);T=mix(T,white,step(.86,t)*arm);}
 else if(k==9){ // hotels and theatres
  T=mix(T,gold,front*disc(q,vec2(mix(.016,.036,smoothstep(.57,.70,y)),row(y,WAIST+.022,.705,.024)),.0042));T=mix(T,gold,max(band(t,.84,.020)*arm,band(y,WAIST+.006,.003)));T=mix(T,gold,step(.728,y)*band(y,.745,.004));B=mix(B,gold,band(z,-.026,.004)*step(.55,abs(vRestN.x)));neck=gold;c=mix(c,top,tie);tie=0.;}
 else if(k==10){ // fire station
  vec3 lime=vec3(.62,.70,.05);float r=max(band(y,.600,.010)*(1.-arm),max(band(y,.668,.010)*(1.-arm),band(t,.72,.10)*arm)),s=max(band(y,.600,.004)*(1.-arm),max(band(y,.668,.004)*(1.-arm),band(t,.72,.04)*arm));T=mix(T,lime,r);T=mix(T,silver,s);float g=band(y,.190,.012);B=mix(B,lime,g);B=mix(B,silver,band(y,.190,.005));gShine=max(s*up,band(y,.190,.005)*leg);T=mix(T,silver*.6,front*rect(q,vec2(.0,row(y,.580,.700,.030)),vec2(.010,.004)));c=mix(c,top,tie);tie=0.;S=vec3(.02);}
 else if(k==11){ // track suit
  float d=dot(vec2(ax,y)-vec2(.10,.67),normalize(vec2(.81,.58)));T=mix(T,white,arm*step(t,.86)*max(band(d,.028,.0032),band(d,.038,.0022)));T*=1.-.5*band(x,0.,.0012)*front;T=mix(T,ink,band(y,.690,.006)*(1.-arm));B=mix(B,white,step(.5,abs(vRestN.x))*max(band(z,-.032,.0035),band(z,-.018,.0035)));S=white;c=mix(c,top,tie);tie=0.;}
 else if(k==12){ // hospital gown
  vec2 g=vRest.xy*46.;g.x+=.5*mod(floor(g.y),2.);float o=1.-smoothstep(.14,.20,length(fract(g)-.5));T=mix(T,top*.45,o);B=mix(B,bot*.45,o);S=vec3(.45,.60,.66);c=mix(c,top,tie);tie=0.;}
 else{ // a padded coat for the winter, sewn across every few centimetres
  float tail=step(.455,y);vec3 quilt=top*(.78+.34*pow(abs(sin(y*72.)),.55));T=quilt;B=mix(bot,quilt,tail);float zip=band(x,0.,.0016)*step(0.,z)*step(.455,y);T=mix(T,ink,zip);B=mix(B,ink,zip);
  float pk=step(-.01,z)*edge(q,vec2(.062,.520),vec2(.020,.022));B*=1.-.55*pk*tail;T*=1.-.5*max(band(t,.86,.010)*arm,band(y,WAIST+.012,.0022));T=mix(T,uExtra,arm*step(.93,t));neck=uExtra;S=vec3(.075,.048,.030);c=mix(c,uExtra,tie);tie=0.;}
 T=mix(T,neck,scarf);T*=1.-.35*arm*band(t,.86,.006)*(1.-isShort);
 // The belt.
 float belt=band(y,WAIST+(FEM>.5?.016:.010),.0085)*(1.-arm)*((k==1||k==6||k==7||k==8||k==10)?1.:0.);T=mix(T,ink,belt);B=mix(B,ink,belt);T=mix(T,silver,belt*edge(p,vec2(0.,WAIST+(FEM>.5?.016:.010)),vec2(.010,.0062))*step(0.,z));
 float keep=1.-tie;c=mix(c,T,up*keep);c=mix(c,B,leg*keep);c=mix(c,S,shoe);
 float cover=max(max(up,leg),shoe);gSkin*=1.-cover;gCloth=max(up,leg);
}
`;
// Threads, wrinkles and pores: too fine for the texture, so they are only felt by the light. For the most detailed mesh.
export const FINE = `
 { vec3 r=vRest*vec3(1.,1.,1.);float w=max(length(dFdx(r)),length(dFdy(r))),wide=gSkin>.5?640.:1150.,fade=1.-smoothstep(.10,.34,w*wide/6.2832);
   if(fade>0.&&gEye<.5){ float h;if(gSkin>.5)h=(sin(r.x*640.+sin(r.y*410.)*2.)*sin(r.y*610.+sin(r.z*380.)*2.)*sin(r.z*570.+1.3))*.00016;else h=(sin((r.x+r.z*.7)*1150.)*sin(r.y*1150.))*.00009;
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1);h*=fade*1.8;
     normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*R1+dFdy(h)*R2)); } }
`;

// ---------- What sticks out ----------
// Measured on the standing figure, like the joints in resident.js: 1 is the height of a body, faces look to +z. The skull reaches y=.95 and is .083 wide each way.
const S = (x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0) => ({ g: SPH, m: M(x, y, z, a, b, c, rx, ry, rz), c: col }),
  C = (x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0) => ({ g: CYL, m: M(x, y, z, a, b, c, rx, ry, rz), c: col }),
  B = (x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0) => ({ g: BOX, m: M(x, y, z, a, b, c, rx, ry, rz), c: col });
const dome = (rows, c, seg = 28) => ({ g: limb(rows, seg), c }),
  ring = (x, y, z, r, w, c, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) => ({
    g: new THREE.TorusGeometry(r, w, 8, 28, arc),
    m: M(x, y, z, 1, 1, 1, rx, ry, rz),
    c,
  });
// A visor or brim: part of a flat ring round the head, drooping towards its edge.
function brim(y, rx, rz, cz, out, a0, a1, c, droop = 0.012, thick = 0.0035) {
  const n = 26,
    p = [],
    idx = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n,
      e = Math.sin((Math.PI * i) / n),
      o = a1 - a0 > 6 ? out : out * Math.pow(Math.max(0, e), 0.55),
      s = Math.sin(a),
      q = Math.cos(a);
    for (const [k, h] of [
      [0, 0],
      [o, -droop * (o / out)],
      [o, -droop * (o / out) - thick],
      [0, -thick],
    ])
      p.push((rx + k) * s, y + h, cz + (rz + k) * q);
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j,
        b = i * 4 + ((j + 1) % 4);
      idx.push(a, a + 4, b, b, a + 4, b + 4);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.setIndex(idx);
  const f = g.toNonIndexed();
  f.computeVertexNormals();
  return { g: f, c };
}
const FRONT = [-1.15, 1.15],
  ALL = [0, Math.PI * 2],
  Z0 = 0.012;
const HATS = {
  police: () => [
    dome(
      [
        [0.924, 0.085, 0.09, Z0],
        [0.95, 0.086, 0.091, Z0],
      ],
      0x0c1120,
    ),
    dome(
      [
        [0.95, 0.086, 0.091, Z0],
        [0.962, 0.108, 0.112, Z0 + 0.004],
        [0.974, 0.112, 0.116, Z0 + 0.004],
        [0.986, 0.085, 0.09, Z0],
        [0.989, 0.02, 0.02, Z0],
      ],
      0x16203a,
    ),
    brim(0.93, 0.084, 0.089, Z0, 0.04, ...FRONT, 0x07080b, 0.02),
    ring(0, 0.934, Z0, 0.0885, 0.0022, 0xc79a35, Math.PI / 2),
    S(0, 0.965, 0.123, 0.024, 0.028, 0.008, 0xe0b444),
    S(0, 0.965, 0.127, 0.01, 0.012, 0.006, 0xf4f2ea),
  ],
  chef: () => [
    dome(
      [
        [0.924, 0.084, 0.089, Z0],
        [0.985, 0.086, 0.09, Z0],
      ],
      0xf6f5f0,
    ),
    ...Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      return S(Math.sin(a) * 0.062, 1.012, Z0 + Math.cos(a) * 0.064, 0.075, 0.066, 0.075, 0xfaf9f5);
    }),
    S(0, 1.03, Z0, 0.13, 0.06, 0.13, 0xfaf9f5),
  ],
  med: () => [
    dome(
      [
        [0.922, 0.085, 0.09, Z0],
        [0.95, 0.084, 0.089, Z0 - 0.004],
        [0.972, 0.066, 0.07, Z0 - 0.008],
        [0.982, 0.02, 0.02, Z0 - 0.008],
      ],
      0x3f8f94,
    ),
    dome(
      [
        [0.922, 0.0865, 0.0915, Z0],
        [0.932, 0.0865, 0.0915, Z0],
      ],
      0x2c6a70,
    ),
  ],
  doctor: () => [
    ring(0, 0.934, Z0, 0.088, 0.0045, 0x23262a, Math.PI / 2),
    C(0, 0.95, 0.108, 0.046, 0.006, 0.046, 0xe9edf0, Math.PI / 2 - 0.25),
    C(0, 0.95, 0.1115, 0.01, 0.004, 0.01, 0x15171a, Math.PI / 2 - 0.25),
  ],
  apron: (c) => [
    dome(
      [
        [0.924, 0.085, 0.09, Z0],
        [0.945, 0.086, 0.091, Z0],
        [0.966, 0.074, 0.078, Z0 - 0.002],
        [0.978, 0.044, 0.046, Z0 - 0.004],
        [0.981, 0.01, 0.01, Z0 - 0.004],
      ],
      c,
    ),
    brim(0.93, 0.084, 0.089, Z0, 0.048, ...FRONT, c, 0.016),
    S(0, 0.981, Z0 - 0.004, 0.012, 0.008, 0.012, 0xf0ead8),
  ],
  hivis: () => [
    dome(
      [
        [0.924, 0.09, 0.096, Z0],
        [0.95, 0.09, 0.096, Z0],
        [0.975, 0.074, 0.08, Z0],
        [0.991, 0.042, 0.046, Z0],
        [0.996, 0.01, 0.01, Z0],
      ],
      0xf0bc14,
    ),
    brim(0.928, 0.089, 0.095, Z0, 0.016, ...ALL, 0xf0bc14, 0.006),
    brim(0.929, 0.089, 0.095, Z0, 0.03, ...FRONT, 0xf0bc14, 0.01),
    ...[-1, 0, 1].map((k) => ({
      g: new THREE.TorusGeometry(0.078, 0.006, 6, 20, Math.PI),
      m: M(k * 0.022, 0.92, Z0, 1, 1 - Math.abs(k) * 0.05, 1.14, 0, Math.PI / 2),
      c: 0xf0bc14,
    })),
    B(0, 0.948, 0.108, 0.028, 0.018, 0.004, 0xf4f2ea, -0.2),
  ],
  mech: () => [
    dome(
      [
        [0.924, 0.085, 0.09, Z0],
        [0.945, 0.086, 0.091, Z0],
        [0.966, 0.074, 0.078, Z0 - 0.002],
        [0.978, 0.044, 0.046, Z0 - 0.004],
        [0.981, 0.01, 0.01, Z0 - 0.004],
      ],
      0x26405c,
    ),
    brim(0.93, 0.084, 0.089, Z0, 0.052, Math.PI - 1.15, Math.PI + 1.15, 0x1b2f45, 0.014),
    B(0, 0.945, 0.103, 0.04, 0.018, 0.003, 0xd8552a, -0.12),
  ],
  red: () => [
    dome(
      [
        [0.932, 0.074, 0.078, Z0],
        [0.975, 0.07, 0.074, Z0],
        [0.979, 0.05, 0.05, Z0],
      ],
      0x8c1f2a,
    ),
    ring(0, 0.938, Z0, 0.0765, 0.003, 0xd9ac3f, Math.PI / 2),
    ring(0, 0.972, Z0, 0.0722, 0.0025, 0xd9ac3f, Math.PI / 2),
    S(0, 0.984, Z0, 0.014, 0.014, 0.014, 0xd9ac3f),
  ],
  fire: () => [
    dome(
      [
        [0.924, 0.09, 0.096, Z0],
        [0.95, 0.088, 0.094, Z0],
        [0.978, 0.066, 0.074, Z0],
        [0.994, 0.03, 0.036, Z0],
        [0.997, 0.01, 0.01, Z0],
      ],
      0x9c1c16,
    ),
    brim(0.93, 0.089, 0.095, Z0, 0.022, ...ALL, 0x9c1c16, 0.01),
    brim(0.929, 0.089, 0.095, Z0, 0.055, Math.PI - 1.3, Math.PI + 1.3, 0x9c1c16, 0.026),
    {
      g: new THREE.TorusGeometry(0.082, 0.008, 6, 20, Math.PI),
      m: M(0, 0.918, Z0, 1, 1, 1.12, 0, Math.PI / 2),
      c: 0x7d140f,
    },
    B(0, 0.968, 0.106, 0.04, 0.048, 0.004, 0xe0b444, -0.28),
    B(0, 0.968, 0.1085, 0.026, 0.006, 0.004, 0x7d140f, -0.28),
    B(0, 0.968, 0.1085, 0.006, 0.03, 0.004, 0x7d140f, -0.28),
  ],
  sport: () => [
    dome(
      [
        [0.916, 0.0865, 0.0935, Z0],
        [0.92, 0.0885, 0.0955, Z0],
        [0.936, 0.0885, 0.0955, Z0],
        [0.94, 0.0865, 0.0935, Z0],
      ],
      0xf4f3ee,
    ),
    dome(
      [
        [0.925, 0.089, 0.096, Z0],
        [0.931, 0.089, 0.096, Z0],
      ],
      0xd8432f,
    ),
  ],
  cap: (c) => [
    dome(
      [
        [0.924, 0.085, 0.09, Z0],
        [0.945, 0.086, 0.091, Z0],
        [0.966, 0.074, 0.078, Z0 - 0.002],
        [0.978, 0.044, 0.046, Z0 - 0.004],
        [0.981, 0.01, 0.01, Z0 - 0.004],
      ],
      c,
    ),
    brim(0.93, 0.084, 0.089, Z0, 0.052, ...FRONT, c, 0.016),
    S(0, 0.981, Z0 - 0.004, 0.012, 0.008, 0.012, 0xf0ead8),
    S(0, 0.95, 0.102, 0.03, 0.02, 0.006, 0xf0ead8),
  ],
  sunhat: (c) => [
    dome(
      [
        [0.926, 0.085, 0.09, Z0],
        [0.965, 0.076, 0.081, Z0],
        [0.984, 0.058, 0.062, Z0],
        [0.988, 0.02, 0.02, Z0],
      ],
      0xdcc48a,
    ),
    dome(
      [
        [0.929, 0.0862, 0.0912, Z0],
        [0.944, 0.083, 0.088, Z0],
      ],
      c,
    ),
    brim(0.93, 0.084, 0.089, Z0, 0.07, ...ALL, 0xdcc48a, 0.018),
  ],
  beanie: (c) => [
    dome(
      [
        [0.915, 0.087, 0.093, Z0],
        [0.92, 0.091, 0.097, Z0],
        [0.938, 0.091, 0.097, Z0],
        [0.942, 0.087, 0.093, Z0],
      ],
      c,
    ),
    dome(
      [
        [0.938, 0.086, 0.092, Z0],
        [0.962, 0.078, 0.083, Z0],
        [0.982, 0.05, 0.054, Z0],
        [0.99, 0.01, 0.01, Z0],
      ],
      c,
    ),
    S(0, 1.0, Z0, 0.04, 0.036, 0.04, 0xf0ead8),
  ],
  parka: (c) => [...HATS.beanie(c), ...[-1, 1].map((k) => S(k * 0.082, 0.905, Z0, 0.03, 0.05, 0.052, c))],
  phones: (c) => [
    { g: new THREE.TorusGeometry(0.094, 0.0055, 8, 28, Math.PI), m: M(0, 0.868, -0.012, 1, 1.0, 1), c: 0x1d2024 },
    ...[-1, 1].flatMap((k) => [
      C(k * 0.093, 0.868, -0.012, 0.052, 0.022, 0.052, 0x1d2024, 0, 0, Math.PI / 2),
      C(k * 0.106, 0.868, -0.012, 0.04, 0.006, 0.04, c, 0, 0, Math.PI / 2),
    ]),
  ],
  glasses: (c, f) => [
    ...[-1, 1].flatMap((k) => [
      ring(k * 0.0475, f ? 0.878 : 0.8855, 0.104, 0.0335, 0.0032, 0x17191c, 0, k * 0.3),
      B(k * 0.0855, 0.888, 0.04, 0.0035, 0.005, 0.1, 0x17191c, 0, -k * 0.06),
    ]),
    B(0, f ? 0.882 : 0.89, 0.111, 0.026, 0.0045, 0.004, 0x17191c),
  ],
  shades: (c, f) => [
    ...[-1, 1].flatMap((k) => [
      C(k * 0.0475, f ? 0.878 : 0.8855, 0.106, 0.072, 0.006, 0.066, 0x07090c, Math.PI / 2, 0, -k * 0.3),
      B(k * 0.0855, 0.888, 0.04, 0.0035, 0.006, 0.1, 0x07090c, 0, -k * 0.06),
    ]),
    B(0, f ? 0.888 : 0.896, 0.112, 0.03, 0.006, 0.004, 0x07090c),
  ],
};
const CHEST = {
  // on spine_03; the shirt is at about z=.05 there
  parka: (c) => [
    { g: new THREE.TorusGeometry(0.05, 0.017, 10, 26), m: M(0, 0.742, -0.004, 1.05, 1, 1.0, Math.PI / 2 + 0.16), c },
    { g: new THREE.TorusGeometry(0.052, 0.013, 10, 26), m: M(0, 0.726, 0.006, 1.08, 1, 1.05, Math.PI / 2 + 0.22), c },
    B(0.026, 0.672, 0.066, 0.032, 0.105, 0.014, c, -0.1, 0, 0.1),
    B(0.026, 0.624, 0.072, 0.032, 0.01, 0.015, 0xe8e2d6, -0.1, 0, 0.1),
  ],
  police: () => [
    S(-0.046, 0.688, 0.052, 0.02, 0.024, 0.008, 0xe0b444),
    S(-0.046, 0.688, 0.056, 0.009, 0.011, 0.005, 0xf4f2ea),
    B(0.046, 0.69, 0.052, 0.026, 0.007, 0.004, 0xe0b444),
    B(0.066, 0.716, 0.032, 0.016, 0.034, 0.014, 0x101216),
    C(0.071, 0.74, 0.03, 0.004, 0.03, 0.004, 0x101216),
    ...[-1, 1].map((k) => B(k * 0.088, 0.728, -0.026, 0.034, 0.005, 0.026, 0x0c1120, 0, 0, -k * 0.55)),
  ],
  doctor: () => [
    {
      g: new THREE.TorusGeometry(0.046, 0.0034, 8, 28, Math.PI * 1.12),
      m: M(0, 0.706, 0.034, 0.92, 1.35, 1, -0.3, 0, Math.PI * 0.94),
      c: 0x15171b,
    },
    C(0.03, 0.628, 0.06, 0.026, 0.007, 0.026, 0xd2d7da, Math.PI / 2),
    C(0.03, 0.628, 0.064, 0.018, 0.004, 0.018, 0x15171b, Math.PI / 2),
  ],
  med: () => [
    C(0.046, 0.668, 0.054, 0.018, 0.004, 0.018, 0xe9edf0, Math.PI / 2),
    B(0.046, 0.682, 0.053, 0.006, 0.014, 0.003, 0xb9bec2),
  ],
  hivis: () => [
    B(0.06, 0.69, 0.05, 0.018, 0.036, 0.014, 0x15171b),
    C(0.066, 0.716, 0.05, 0.004, 0.03, 0.004, 0x15171b),
  ],
  fire: () => [
    B(-0.056, 0.69, 0.052, 0.02, 0.034, 0.016, 0x15171b),
    C(-0.05, 0.714, 0.052, 0.004, 0.026, 0.004, 0x15171b),
  ],
  sport: () => [
    {
      g: new THREE.TorusGeometry(0.04, 0.0018, 6, 24, Math.PI * 1.1),
      m: M(0, 0.71, 0.036, 0.9, 1.6, 1, -0.3, 0, Math.PI * 0.95),
      c: 0xd8432f,
    },
    S(0, 0.642, 0.064, 0.018, 0.014, 0.014, 0xd9dcde),
  ],
  camera: () => [
    {
      g: new THREE.TorusGeometry(0.044, 0.0026, 6, 24, Math.PI * 1.1),
      m: M(0, 0.704, 0.036, 0.95, 1.7, 1, -0.3, 0, Math.PI * 0.95),
      c: 0x3a2418,
    },
    B(0, 0.622, 0.074, 0.062, 0.04, 0.026, 0x17191b),
    C(0, 0.62, 0.094, 0.034, 0.022, 0.034, 0x2a2d30, Math.PI / 2),
    C(0, 0.62, 0.106, 0.024, 0.004, 0.024, 0x4a6a88, Math.PI / 2),
    B(0.018, 0.646, 0.074, 0.014, 0.008, 0.014, 0xc4c8ca),
  ],
};
const HIPS = {
  // on the pelvis
  police: () => [
    B(-0.092, 0.54, 0.0, 0.022, 0.036, 0.026, 0x0b0c0f),
    B(0.094, 0.545, -0.004, 0.018, 0.028, 0.03, 0x0b0c0f),
    B(0.07, 0.545, 0.036, 0.024, 0.022, 0.014, 0x0b0c0f, 0, 0.6),
    C(0.1, 0.52, -0.03, 0.01, 0.07, 0.01, 0x0b0c0f),
  ],
  hivis: () => [
    B(-0.094, 0.532, -0.006, 0.026, 0.046, 0.04, 0x6a4526),
    C(-0.098, 0.566, -0.006, 0.008, 0.04, 0.008, 0xd8432f),
    C(-0.092, 0.562, 0.008, 0.006, 0.036, 0.006, 0xc4c8ca),
    B(0.094, 0.534, 0.0, 0.022, 0.04, 0.034, 0x6a4526),
    B(0.098, 0.52, 0.004, 0.01, 0.08, 0.01, 0x8a6240),
    B(0.098, 0.562, 0.004, 0.012, 0.014, 0.038, 0x3a3e41),
  ],
  mech: () => [
    B(0.094, 0.532, -0.006, 0.024, 0.044, 0.036, 0x3a2a1c),
    C(0.098, 0.565, -0.01, 0.007, 0.044, 0.007, 0xc4c8ca),
    C(0.093, 0.565, 0.006, 0.007, 0.04, 0.007, 0xd8a52a),
    B(-0.09, 0.52, -0.03, 0.03, 0.07, 0.006, 0xc9c2ae, 0, 0.5),
  ],
  fire: () => [
    B(-0.094, 0.536, -0.004, 0.024, 0.04, 0.03, 0x2a2d30),
    C(0.096, 0.545, -0.01, 0.03, 0.012, 0.03, 0xc4c8ca, 0, 0, Math.PI / 2),
  ],
};
const cache = new Map(),
  hex = (c) => '#' + c.getHexString();
// [bone, geometry] pairs for a kit or an extra, measured from the bone's joint `pos(bone)`. They are shared by everybody who wears the same.
export function gear(what, colour, T) {
  if (!what) return [];
  const f = T.file === 'sara',
    dyed = ['cap', 'sunhat', 'beanie', 'phones', 'apron', 'parka'].includes(what),
    key = what + f + (dyed ? hex(colour) : '');
  let L = cache.get(key);
  if (!L) {
    L = [];
    const c = dyed ? colour.getHex() : 0;
    for (const [bone, table] of [
      ['head', HATS],
      ['spine_03', CHEST],
      ['pelvis', HIPS],
    ])
      if (table[what]) {
        const g = merge(table[what](c, f)),
          [x, y, z] = T.centre[bone],
          o = T.fit.chest || 0;
        g.translate(-x, -y, -z + (bone === 'spine_03' ? o : 0));
        L.push([bone, g]);
      }
    cache.set(key, L);
  }
  return L;
}
export const gearMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.52,
  metalness: 0.08,
  side: THREE.DoubleSide,
});
