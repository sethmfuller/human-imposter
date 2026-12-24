// The only human in the city: the player's body, put together from the pieces in assets/you (made by tools/sculpt_human.py).
import * as THREE from './three.module.min.js';
import {Resident} from './resident.js';
import {SKINS,EYES,DYES,CLOTHS,pieces} from './look.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);
// Joints in metres; the same numbers as in the tool. The antennae are only there because every body has them, and nothing hangs on them.
export const HUMAN={file:'you',spread:.05,heel:[.112,.004,-.105],toe:[.134,.004,.160],
 centre:{pelvis:[0,.955,-.010],spine_01:[0,1.020,-.010],spine_02:[0,1.140,-.012],spine_03:[0,1.260,-.016],neck:[0,1.470,-.028],head:[0,1.560,-.014]},
 side:{clavicle:[.030,1.430,-.022],sleeve:[.175,1.405,-.020],upperarm:[.175,1.405,-.020],lowerarm:[.3413,1.1674,-.026],hand:[.4876,.9586,-.004],fingers:[.5404,.8832,.002],thumb:[.5060,.9090,.022],thigh:[.092,.905,0],calf:[.104,.500,.004],foot:[.112,.085,-.028],antenna:[.03,1.76,0]}};
const BONES=['pelvis','spine_01','spine_02','spine_03','neck','head',...['_l','_r'].flatMap(s=>['clavicle','sleeve','upperarm','lowerarm','hand','fingers','thumb','thigh','calf','foot'].map(n=>n+s))];
// One file: see write() in the tool. order: where each of its bones is in the skeleton.
export function readPiece(buf,order=null){
 const[id,n,t]=new Uint32Array(buf,0,3);if(id!==0x31554f59)throw new Error('Not a piece of a body');let o=12;const pad=v=>v+(-v&3),q=new Int16Array(buf,o,n*3),p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=q[i]/16000+(i%3===1?.9:0);o+=pad(n*6);
 const normal=new Int8Array(buf,o,n*4);o+=n*4;const bone=new Uint8Array(buf,o,n*4).slice();o+=n*4;const weight=new Uint8Array(buf,o,n*4);o+=n*4;if(order)for(let i=0;i<bone.length;i++)bone[i]=order[bone[i]];return{p,normal,bone,weight,index:n<65536?new Uint16Array(buf,o,t*3):new Uint32Array(buf,o,t*3)}
}
const files=new Map();
function piece(name,order){let f=files.get(name);if(!f)files.set(name,f=fetch(new URL('./assets/you/'+name+'.bin',import.meta.url)).then(r=>{if(!r.ok)throw new Error(name+': '+r.status);return r.arrayBuffer()}).then(b=>{const d=readPiece(b,order),g=new THREE.BufferGeometry(),A=(n,a,k,z)=>g.setAttribute(n,new THREE.BufferAttribute(a,k,z));A('position',d.p,3);A('normal',d.normal,4,true);A('skinIndex',d.bone,4);A('skinWeight',d.weight,4,true);g.setIndex(new THREE.BufferAttribute(d.index,1));return g}).catch(e=>{files.delete(name);throw e}));return f}
const HEAD=`
float hash1(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash1(i),hash1(i+vec3(1,0,0)),f.x),mix(hash1(i+vec3(0,1,0)),hash1(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash1(i+vec3(0,0,1)),hash1(i+vec3(1,0,1)),f.x),mix(hash1(i+vec3(0,1,1)),hash1(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// GLSL per kind of surface. In: q (where on the standing figure, metres), a (|x|), arm (metres along the arm, below zero on the trunk). Out: c, rough, bump (metres), and discard for what lies under cloth.
const PAINT={
 skin:`if(arm>.03&&arm<uCover.x||q.y<.72&&q.y>uCover.y)discard;
  float n=vnoise(q*38.),pore=vnoise(q*900.);c=uA*(.93+.10*n+.04*pore);rough=.52+.10*pore;
  float red=exp(-dot((vec3(a,q.y,q.z)-vec3(.044,1.622,.072))*vec3(30.,38.,30.),(vec3(a,q.y,q.z)-vec3(.044,1.622,.072))*vec3(30.,38.,30.)))*.6+exp(-dot((q-vec3(0.,1.622,.106))*60.,(q-vec3(0.,1.622,.106))*60.))*.6+smoothstep(.066,.080,a)*step(1.60,q.y)*.5;c*=mix(vec3(1.),vec3(1.10,.86,.84),red);
  if(q.z>.04&&q.y>1.5){
   vec2 l=vec2(a/.0235,(q.y-1.5885)/(q.y>1.589?.0062-.0022*exp(-a*a/.00002):.0088));float lip=1.-smoothstep(.72,1.12,length(l));c=mix(c,c*vec3(.98,.68,.66),lip*.8);rough=mix(rough,.36,lip);c*=1.-.45*exp(-pow((q.y-1.5892)/.0011,2.))*(1.-smoothstep(.018,.024,a));
   float ex=(a-.0318)/.0205,arch=1.6810+.0040*(1.-ex*ex)-.0015*ex,brow=smoothstep(.0052-.0016*max(ex,0.),.0022,abs(q.y-arch))*smoothstep(1.08,.86,abs(ex));brow*=.55+.45*smoothstep(.25,.6,vnoise(vec3(q.x*520.+(q.y-arch)*900.*sign(q.x),q.y*90.,3.)));c=mix(c,uB*.8,brow*.86);
   vec3 e=vec3(a-.0318,q.y-1.6590,q.z-.0745);float d=length(e);c*=1.-.28*smoothstep(.0215,.0145,d)*step(e.y,.004);float lash=smoothstep(.0148,.0140,d)*smoothstep(-.0005,.0022,e.y)*smoothstep(.0072,.0050,e.y);c=mix(c,vec3(.02),lash*.85);
   c=mix(c,vec3(.03,.012,.01),smoothstep(.0036,.0022,length(vec2(a-.0066,q.y-1.6135)*vec2(1.,1.3)))*step(.085,q.z)*.8);
  }
  if(uS.x>0.){float jaw=smoothstep(1.632,1.612,q.y+.6*max(.03-q.z,0.)-.0)*smoothstep(1.525,1.545,q.y)*smoothstep(-.005,.02,q.z);jaw*=1.-smoothstep(1.,.8,length(vec2(a/.026,(q.y-1.588)/.0085)));jaw=max(jaw,step(.07,q.z)*smoothstep(.034,.026,a)*smoothstep(1.620,1.612,q.y)*smoothstep(1.594,1.598,q.y));jaw*=1.-smoothstep(.030,.044,a)*smoothstep(1.592,1.606,q.y)*step(.03,q.z);c=mix(c,uB,jaw*uS.x*(.35+.65*smoothstep(.3,.7,vnoise(q*1100.))));}
  if(uS.y>0.){float line=mix(1.650,1.727,smoothstep(.0,.05,q.z));line=mix(line,1.575,smoothstep(-.02,-.07,q.z));c=mix(c,uB,smoothstep(line-.002,line+.006,q.y)*uS.y);}
  if(uS.z>0.&&arm>.500&&arm<.528){float w=smoothstep(.500,.503,arm)*smoothstep(.528,.525,arm);c=mix(c,vec3(.05),w*step(0.,q.x));}`,
 hair:`if(uS.x>0.&&q.y>1.690+.10*max(q.z,0.)-.16*max(-q.z,0.))discard;float s=vnoise(vec3(q.x*420.,q.y*26.,q.z*420.)),w=vnoise(vec3(q.x*110.,q.y*9.,q.z*110.));c=uA*(.55+.55*s+.35*w);rough=.46+.22*s;bump=s*.0006;shine=.30;`,
 cloth:`float px=length(fwidth(q)),near=1.-smoothstep(.0003,.0008,px),weave=sin(q.x*3400.)*sin((q.y+q.z)*3400.);vec3 dye=uA;if(length(q.xz+vec2(0.,.022))<.100&&q.y>(uK==1?1.486:1.472)-.446*(q.z+.022))discard;if(uU>0.&&(arm>0.||a>.090&&q.y<1.44||q.z<.0&&q.y<1.40))discard;float along=arm>0.?arm:-q.y;
  if(uP==1){dye=mix(uA,mix(vec3(.9),uA*.25,step(.35,dot(uA,vec3(.33)))),smoothstep(.45,.55,abs(fract(along*22.)*2.-1.)));}
  if(uP==2){float h=smoothstep(.55,.62,abs(fract(along*16.)*2.-1.)),v=smoothstep(.55,.62,abs(fract((arm>0.?atan(q.z,.05)*.05:q.x)*16.)*2.-1.));dye=uA*mix(1.,.45,h*.5+v*.5);dye=mix(dye,vec3(.85),step(.985,abs(fract(along*16.+.25)*2.-1.))*.5);}
  if(uP==4&&arm<=0.)dye=mix(uA,mix(vec3(.88),uA*.3,step(.35,dot(uA,vec3(.33)))),smoothstep(.052,.048,abs(q.y-1.27)));
  if(uP==5){vec2 g=(arm>0.?vec2(arm,atan(q.z,.05)*.05):q.xy)*26.;g.x+=.5*step(1.,mod(g.y,2.));dye=mix(dye,vec3(.92,.84,.55),smoothstep(.26,.20,length(fract(g)-.5)));}
  c=dye*(.90+.10*vnoise(q*60.)+.07*weave*near);rough=.90;bump=weave*.00012*near;shine=.10;
  if(uP==3&&q.z>0.&&arm<=0.){vec2 k=abs(q.xy-vec2(.075,1.315))-vec2(.040,.046);float e=max(k.x,k.y);c*=1.-.45*smoothstep(.0025,.0,abs(e));}
  if(uK==1){c*=1.-.35*smoothstep(.0016,.0,abs(abs(q.x)-.014))*step(0.,q.z);float b=length(vec2(q.x,fract(q.y*11.5)/11.5-.043));if(q.z>0.&&arm<0.&&q.y<1.46&&b<.0058){c=mix(vec3(.85),uA,.3)*(b<.0045?1.:.6);rough=.3;}}
  if(uK==2){c=dye*(.72+.45*vnoise(q*34.)*vnoise(q*11.));rough=.46+.2*vnoise(q*220.);bump=vnoise(q*260.)*.0005;shine=.05;c*=1.-.4*smoothstep(.0014,.0,abs(q.y-1.335))*step(arm,0.);if(q.z>0.&&a>.028&&a<.075&&arm<0.){float w=abs(a-(.034+.032*smoothstep(.90,1.45,q.y)));if(w<.0045){c=vec3(.55)*(.6+.4*step(.5,fract(q.y*190.)));rough=.3;}}}
  if(uK==3){if(q.z>0.&&arm<0.){float b=min(length(q.xy-vec2(.012,1.105)),length(q.xy-vec2(.012,1.005)));if(b<.0085){c=uA*.45;rough=.25;}vec2 k=abs(q.xy-vec2(.095,1.315))-vec2(.038,.005);if(max(k.x,k.y)<0.)c*=.72;}}
  if(uK==4){float legs=smoothstep(.0014,.0,abs(q.z+.004))*step(.03,a)*step(q.y,.95);c=dye*(.62+.55*vnoise(q*vec3(28.,9.,28.)))*(.86+.14*sin((q.x+q.y+q.z)*2600.)*near);c=mix(c,vec3(.75,.80,.86)*max(max(dye.r,dye.g),dye.b)*2.2,.22*smoothstep(.09,.0,abs(q.y-.60))*step(0.,q.z)*vnoise(q*30.));c*=1.-.45*legs;c=mix(c,vec3(.55,.36,.16),.8*smoothstep(.0009,.0003,abs(abs(q.z+.004)-.0045))*step(.03,a)*step(q.y,.95)*step(.4,fract(q.y*180.))*near);}
  if(uM==1){if(arm<0.05){c=vec3(.95,.38,.05);rough=.7;float b=smoothstep(.028,.024,min(abs(q.y-1.06),abs(q.y-1.20)))+smoothstep(.026,.022,abs(a-.095))*step(1.2,q.y);if(b>.5){c=vec3(.80,.83,.80);shine=.5;}}}
  if(uM==2&&q.z>0.&&arm<0.){vec2 k=abs(q.xy-vec2(.085,1.25))-vec2(.034,.022);if(max(k.x,k.y)<0.){c=vec3(.93);if(q.y>1.262)c=vec3(.12,.45,.62);}}
  if(uM>=4){if(q.z>0.&&arm<0.&&length((q.xy-vec2(.095,1.315))*vec2(1.,.8))<.019){c=uM==5?vec3(.85,.62,.20):vec3(.75,.78,.80);rough=.25;}if(arm<.05&&a>.10&&q.y>1.40){c=uM==5?vec3(.80,.60,.22):vec3(.60,.62,.64);}if(uM==5&&q.z>0.&&arm<0.&&abs(q.x-.098)<.036&&abs(q.y-1.285)<.007)c=q.x<.075?vec3(.6,.1,.1):q.x<.098?vec3(.8,.6,.2):q.x<.12?vec3(.1,.25,.5):vec3(.8);}
  if(uM==5&&uK==4&&abs(a-.155)<.02)c=vec3(.6,.1,.1);
  if(!gl_FrontFacing)c*=.35;`,
 shoes:`float n=vnoise(q*300.);if(uK==1){float sole=smoothstep(.029,.026,q.y);c=mix(uA*(.90+.12*n),vec3(.86,.85,.81),sole);rough=.62;if(q.z>.035&&q.z<.10&&abs(a-.128)<.022&&q.y>.05)c=mix(c,vec3(.88),.5*step(.4,fract(q.z*90.+q.y*50.)));c*=1.-.5*smoothstep(.0012,.0,abs(q.y-.0275));}else{float sole=smoothstep(.032,.029,q.y);c=mix(uA*(.68+.5*n*vnoise(q*24.)),vec3(.05),sole);rough=.42+.25*n;c*=1.-.5*smoothstep(.0014,.0,abs(q.z-.062-(q.y-.05)*.3))*step(q.y,.09);}`};
function surface(kind,u){
 const m=new THREE.MeshStandardMaterial({roughness:.8,side:kind==='cloth'?THREE.DoubleSide:THREE.FrontSide});m.defines.SNOW_BODY='';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vMe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMe=position;');
  s.fragmentShader='varying vec3 vMe;uniform vec3 uA,uB,uS;uniform vec2 uCover;uniform int uP,uK,uM;uniform float uU;float shine=0.,rough=.8,bump=0.;\n'+HEAD+s.fragmentShader.replace('#include <map_fragment>',`{vec3 q=vMe,c=vec3(.5);float a=abs(q.x),arm=(a-.175)*.5736-(q.y-1.405)*.8192;vec2 nn=vec2((a-.175)*.8192+(q.y-1.405)*.5736,q.z);if(q.y<.72||arm<0.||nn.x<-.085-.0*arm||(q.y>1.44&&a<.17))arm=min(arm,-.001);${PAINT[kind]}diffuseColor.rgb=max(c,0.);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(bump),hy=dFdy(bump);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);normal=normalize(abs(d)*normal-sign(d)*(hx*r1+hy*r2)*.8);}`)
   .replace('#include <opaque_fragment>',`{float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=outgoingLight*pow(f,3.)*(${kind==='skin'?'vec3(1.0,.45,.32)*.8':'vec3(shine)*2.'});}
#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'human-'+kind;return m}
const eyeMaterial=u=>{const m=new THREE.MeshStandardMaterial({roughness:.08});m.defines.NOSNOW='';m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vMe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMe=normalize(position);');s.fragmentShader='varying vec3 vMe;uniform vec3 uE;\n'+s.fragmentShader.replace('#include <map_fragment>',`{float r=length(vMe.xy)*step(0.,vMe.z)+2.*step(vMe.z,0.),t=atan(vMe.y,vMe.x);vec3 c=mix(vec3(.86,.83,.80),vec3(.72,.42,.38),smoothstep(.55,1.,r)*.5);float iris=smoothstep(.475,.455,r);vec3 i=uE*(1.1+.7*sin(t*23.+sin(t*7.)*2.)*smoothstep(.15,.4,r)*.5+.5*smoothstep(.40,.22,r));i*=1.-.75*smoothstep(.38,.46,r);c=mix(c,i,iris);c*=1.-.97*smoothstep(.20,.18,r);c*=1.-.55*smoothstep(.15,.62,vMe.y);diffuseColor.rgb=c;}`)};m.customProgramCacheKey=()=>'human-eye';return m};
// ---------- Hats, glasses and the rest, in the same metres as the body ----------
const lathe=(pts,n=40)=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),n);
// What shows under an open jacket.
const below=l=>l.mark===3?0xe6ebf2:l.mark===4?0x20242a:0xe4e1d8;
// A band round the neck, open in front, folded over and down to two points.
function shirtCollar(b){const g=new THREE.PlaneGeometry(1,1,64,5),p=g.attributes.position,R=[.0715,.0690,.0700,.0760,.0850,.0930],H=[-.012,.022,.030,.031,.014,-.008];for(let i=0;i<p.count;i++){const j=Math.round((.5-p.getY(i))*5),u=p.getX(i)*2,open=j<2?.10:.16+.05*(j-2),a=u*(Math.PI-open),front=Math.max(0,(Math.abs(u)-.72)/.28),x=Math.sin(a)*R[j]*b,z=-Math.cos(a)*R[j]*b;p.setXYZ(i,x,1.470+H[j]-(j===5?.024*front*front:0)-.446*z*(j>3?1+front*.35:1),z-.022)}g.computeVertexNormals();return g}
export function wearables(l){
 const out=[],top=CLOTHS[l.topC]?.[1]??0x4e5e3a,under=below(l),add=(bone,g,c,rough=.85,metal=0,o={})=>out.push({bone,g,m:{color:c,roughness:rough,metalness:metal,side:THREE.DoubleSide,...o}}),hc=CLOTHS[l.hatC]?.[1]??0x1f2c47,oval=(g,x=1,z=1.18,y=0,dz=-.010,tilt=0)=>{g.scale(x,1,z);if(tilt)g.rotateX(tilt);return g.translate(0,y,dz)},dome=(r,h,p=.5)=>Array.from({length:15},(_,i)=>{const a=i/14*Math.PI/2;return[r*Math.cos(a)**p+1e-4,h*Math.sin(a)]});
 const brim=(w,len,drop)=>{const g=new THREE.RingGeometry(.80,1,40,8,Math.PI,Math.PI),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=-p.getY(i),r=(Math.hypot(x,y)-.8)/.2,a=Math.atan2(y,x),s=Math.sin(a);p.setXYZ(i,Math.cos(a)*(w+r*.004),-r*drop*s-.022*Math.cos(a)**2*r,s*(.098+r*len*s))}g.computeVertexNormals();return g};
 if(l.hat==='cap'){add('head',oval(lathe(dome(.0905,.088,.55)),1,1.17,1.712,-.010,-.05),hc);add('head',brim(.086,.085,.010).translate(0,1.716,-.004),hc);add('head',new THREE.SphereGeometry(.006,10,8).translate(0,1.800,-.014),hc)}
 if(l.hat==='beanie'){add('head',oval(lathe([...dome(.094,.118,.62)].reverse()),1,1.17,1.705,-.012,-.10),hc,.95);add('head',oval(lathe([[.0925,0],[.098,.004],[.099,.030],[.0945,.038]]),1,1.17,1.690,-.012,-.10),hc,.95)}
 if(l.hat==='sunhat'){add('head',oval(lathe([...dome(.0935,.095,.45)]),1,1.16,1.716,-.010,-.04),hc,.95);add('head',oval(lathe([[.092,.004],[.130,-.002],[.185,-.016],[.186,-.020]]),1,1.06,1.720,-.008,-.04),hc,.95);add('head',oval(lathe([[.0945,.002],[.0950,.024]]),1,1.16,1.718,-.010,-.04),0x3a2a20)}
 if(l.hat==='helmet'){add('head',oval(lathe(dome(.106,.105,.6)),1,1.16,1.708,-.010,-.04),0xf0b41e,.35);add('head',oval(lathe([[.104,.002],[.122,-.004],[.123,-.008]]),1,1.19,1.710,.0,-.04),0xf0b41e,.35);add('head',new THREE.BoxGeometry(.022,.012,.20).translate(0,1.812,-.010),0xf0b41e,.35)}
 if(l.hat==='peak'){add('head',oval(lathe([[.0920,0],[.0935,.034],[.118,.062],[.112,.074],[.0,.078]]),1,1.15,1.708,-.010,-.08),hc,.8);add('head',oval(lathe([[.0935,.004],[.0948,.030]]),1,1.15,1.708,-.010,-.08),0x101214,.4);add('head',brim(.089,.048,.026).translate(0,1.714,.004),0x0c0d0f,.18);add('head',new THREE.SphereGeometry(.012,14,10).scale(1,1.1,.4).translate(0,1.758,.118),l.mark===5?0xd8a63a:0xc4c8cc,.25,.9)}
 if(l.glasses!=='none'){const dark=l.glasses==='sun',r=l.glasses==='round',c=dark?0x15161a:r?0xa8843c:0x1c1c20,met=r?.9:.1,sh=(w,h,k)=>{const s=new THREE.Shape(),n=40;for(let i=0;i<=n;i++){const a=i/n*2*Math.PI,x=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**k*w,y=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**k*h;i?s.lineTo(x,y):s.moveTo(x,y)}return s},w=r?.0215:.0250,h=r?.0205:dark?.0195:.0165,k=r?1:.55;
  for(const s of[1,-1]){const f=sh(w,h,k);f.holes.push(sh(w-.0026,h-.0026,k));add('head',new THREE.ExtrudeGeometry(f,{depth:.003,bevelEnabled:false,curveSegments:1}).rotateY(s*.10).translate(s*.0335,1.6580,.0935),c,.3,met);add('head',new THREE.ShapeGeometry(sh(w-.002,h-.002,k)).rotateY(s*.10).translate(s*.0335,1.6580,.0950),dark?0x090a0c:0x9fb4c0,.15,.0,{transparent:true,opacity:dark?.88:.05,depthWrite:dark});add('head',new THREE.BoxGeometry(.0026,.004,.098).rotateY(-s*.14).translate(s*.0705,1.6620,.045),c,.3,met)}add('head',new THREE.BoxGeometry(.018,.003,.003).translate(0,1.6640,.0965),c,.3,met)}
 // The seam round the neck.
 if(l.top!=='shirt'){const b=l.build?.9:1,T=(r,t,y,tilt,z,c)=>add('spine_03',new THREE.TorusGeometry(r*b,t,12,56).scale(1,1.02,1.3).rotateX(-Math.PI/2+tilt).translate(0,y,z),c,.95);if(l.top==='hoodie')T(.076,.0115,1.470,.42,-.022,top);else if(l.top!=='blazer')T(.073,.0075,1.471,.42,-.022,l.top==='jacket'?under:top)}
 if(l.top==='shirt'||l.top==='blazer')add('spine_03',shirtCollar(l.build?.9:1),l.top==='shirt'?top:under,.9);
 if(l.extra==='watch'){const p=V(.4704,.9830,-.006);const q=new THREE.CylinderGeometry(.019,.019,.009,24).rotateX(Math.PI/2).rotateY(Math.PI/2).rotateZ(.61).translate(p.x+.0245,p.y+.0172,p.z);add('lowerarm_l',q,0xc8ccd0,.2,.95);add('lowerarm_l',new THREE.TorusGeometry(.0285,.0055,10,28).scale(1,1,1.7).rotateX(Math.PI/2).rotateZ(.61).translate(p.x,p.y,p.z),0x2a1c14,.6)}
 if(l.extra==='chain')add('spine_03',new THREE.TorusGeometry(.082,.0026,8,60).scale(1,1.12,1).rotateX(-1.02).translate(0,1.424,.026),0xd8b04a,.2,1);
 if(l.extra==='scarf'){const sc=CLOTHS[l.extraC]?.[1]??0x9a2626;for(const[r,y,t]of[[.070,1.485,.026],[.078,1.462,.027]])add('neck',new THREE.TorusGeometry(r,t,14,44).scale(1,1.02,.95).rotateX(-1.22).translate(0,y,-.008),sc,.98);add('spine_03',new THREE.CapsuleGeometry(.030,.20,6,14).scale(1.05,1,.42).rotateZ(.06).rotateX(-.05).translate(.050,1.335,.118),sc,.98)}
 return out
}
export class Human extends Resident{
 constructor(E){super(E.scene,{table:HUMAN,levels:[],free:[]});this.E=E;this.look=null;this.ready=false;this.token=0;this.meshes=[];this.things=[]}
 // The skeleton is like everybody's; the pieces are hung on it by wear().
 flesh(model,list){
  const B=this.B;this.skeleton=new THREE.Skeleton(list.map(b=>b.o));this.order=BONES.map(n=>list.findIndex(b=>b.o.name===n));
  const c=h=>({value:C(h)});this.k={skin:c(0xffffff),hair:c(0),top:c(0),under:c(0xe9e6de),legs:c(0),shoes:c(0),eye:c(0)};const mk=(kind,a,o={})=>{const u={uA:this.k[a],uB:this.k.hair,uS:{value:V(0,0,0)},uCover:{value:new THREE.Vector2(0,9)},uP:{value:0},uK:{value:0},uM:{value:0},uU:{value:0},...o},m=surface(kind,u);m.u=u;return m};
  this.mats={skin:mk('skin','skin'),hair:mk('hair','hair'),top:mk('cloth','top'),under:mk('cloth','under',{uU:{value:1}}),legs:mk('cloth','legs'),shoes:mk('shoes','shoes')};
  // Eyes and lids turn on the head's bone.
  const h=B.head,at=(g,x,y,z)=>{g.position.set(x-h.pos.x,y-h.pos.y,z-h.pos.z);h.o.add(g);return g},em=eyeMaterial({uE:this.k.eye}),ball=new THREE.SphereGeometry(.0129,32,24),lid=new THREE.SphereGeometry(.01355,28,12,0,Math.PI,0,Math.PI*.52);this.lidMat=new THREE.MeshStandardMaterial({roughness:.6});this.lidMat.defines.NOSNOW='';this.eyes=[1,-1].map(s=>at(new THREE.Mesh(ball,em),s*.0318,1.659,.0745));this.lids=[1,-1].map(s=>at(new THREE.Mesh(lid,this.lidMat),s*.0318,1.659,.0745));this.gaze=0;this.glance=0
 }
 // Puts on a look (look.js). The old one stays until every piece of the new one is here.
 async wear(l){
  const mine=++this.token;l={...l};const want=pieces(l);let got;try{got=await Promise.all(want.map(async([n,m])=>[await piece(n,this.order),m]))}catch(e){console.warn('A piece of the player is missing.',e);return false}if(mine!==this.token)return false;
  this.look=l;for(const q of this.meshes)q.removeFromParent();for(const o of this.things){o.removeFromParent();o.geometry.dispose();o.material.dispose()}this.things.length=0;const k=this.k,M=this.mats,set=(t,h)=>k[t].value.set(h);
  set('skin',SKINS[l.skin][1]);set('hair',DYES[l.dye][1]);set('eye',EYES[l.eyes][1]);set('top',CLOTHS[l.topC][1]);set('legs',CLOTHS[l.legsC][1]);set('shoes',CLOTHS[l.shoesC][1]);k.under.value.set(below(l));this.lidMat.color.set(SKINS[l.skin][1]).multiplyScalar(.80);
  const long=l.top!=='tee',cap=l.hat!=='none';M.skin.u.uS.value.set(l.beard==='stubble'?.55:l.beard==='beard'?.9:0,l.hair==='none'?0:.9,0);M.skin.u.uCover.value.set(long?.505:.135,l.legs==='shorts'?.560:.105);M.hair.u.uS.value.set(cap?1:0,0,0);
  M.top.u.uP.value=l.print||0;M.top.u.uK.value={shirt:1,jacket:2,blazer:3}[l.top]||0;M.top.u.uM.value=l.mark||0;M.under.u.uK.value=l.top==='blazer'?1:0;M.legs.u.uK.value=l.legs==='jeans'?4:0;M.legs.u.uM.value=0;M.shoes.u.uK.value=l.shoes==='sneakers'?1:2;
  this.meshes=got.map(([g,m])=>{const q=new THREE.SkinnedMesh(g,M[m]);q.bind(this.skeleton,new THREE.Matrix4());q.frustumCulled=false;q.receiveShadow=true;q.castShadow=!!this.casts;this.group.add(q);return q});
  for(const{bone,g,m}of wearables(l)){const b=this.B[bone],q=new THREE.Mesh(g,new THREE.MeshStandardMaterial(m));q.material.defines.SNOW_BODY='';q.position.copy(b.pos).negate();q.receiveShadow=true;q.castShadow=!!this.casts;b.o.add(q);this.things.push(q)}
  if(!this.ready){this.ready=true;await this.E.prepare?.(this.group)}return true
 }
 shade(on){if(on===this.casts)return;this.casts=on;for(const q of[...this.meshes,...this.things])q.castShadow=on}
 begin(p){this.wide=1;super.begin(p)}
 finish(p,t,o){
  super.finish(p,t,o);const blink=this.u.uLid.value,G=this.glance+=((Math.sin(t*.7)*Math.sin(t*.31+1)>.35?Math.sign(Math.sin(t*.23))*.22:0)-this.glance)*.2;for(const e of this.eyes)e.rotation.set(0,G,0);for(const l of this.lids){l.rotation.x=-1.02+blink*1.32;l.visible=blink>.04}
 }
}
