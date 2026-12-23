// The hospital: beds with curtains and monitors, an operating theatre, a body scanner, X-rays of people with feelers, and first aid for the player.
// equip() runs after the floor plan, like curate() in museum.js: its pieces come last on their floor and have random numbers of their own.
// What screens and posters show is worked out per pixel (`film`). beat(), show() and shown() are pure and tested in tests/; the shader repeats beat().
import * as THREE from './three.module.min.js';
import {tiny} from './upholstery.js';
import {placer} from './museum.js';

// ---------- Pictures ----------
// The line on a heart monitor over one round of two hearts, which beat one after the other. t from 0 to 1.
const bump=(t,c,w,h)=>h*Math.exp(-(((t-c)/w)**2));
export const beat=t=>{t-=Math.floor(t);return bump(t,.10,.025,.10)+bump(t,.17,.012,-.14)+bump(t,.20,.012,1)+bump(t,.235,.012,-.25)+bump(t,.36,.040,.18)+bump(t,.55,.012,-.08)+bump(t,.575,.012,.60)+bump(t,.605,.012,-.15)+bump(t,.72,.040,.12)};
// What a film can show, by name, packed with a number (0 to 1) that varies it into the colour of its pane.
export const FILMS=['heart','skull','hand','chest','slices','letters','body'];
export const show=(name,vary=0)=>Math.round((FILMS.indexOf(name)+.5)/FILMS.length*255)<<16|Math.round(Math.min(1,Math.max(0,vary))*255)<<8;
export const shown=c=>FILMS[Math.floor((c>>16&255)/255*FILMS.length)];

const FILM=`
float fH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float fN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fH(i),fH(i+vec2(1.,0.)),f.x),mix(fH(i+vec2(0.,1.)),fH(i+1.),f.x),f.y);}
float fB(float t,float c,float w,float h){t=(t-c)/w;return h*exp(-t*t);}
float fE(float t){t=fract(t);return fB(t,.10,.025,.10)+fB(t,.17,.012,-.14)+fB(t,.20,.012,1.)+fB(t,.235,.012,-.25)+fB(t,.36,.040,.18)+fB(t,.55,.012,-.08)+fB(t,.575,.012,.60)+fB(t,.605,.012,-.15)+fB(t,.72,.040,.12);}
float fD(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
// Bones are brighter along their edges, and thicker at both ends.
float fO(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);r*=.72+.55*pow(abs(h*2.-1.),3.);float e=fD(p,a,b)/r;return (1.-smoothstep(.86,1.06,e))*(.50+.45*e*e);}
float fR(vec2 p,vec2 c,vec2 r){return length((p-c)/r)-1.;}
vec3 xray(float i,vec2 p){i+=fN(p*60.)*.012;return mix(vec3(.012,.022,.035),vec3(.80,.93,1.),clamp(i,0.,1.));}
// p from -.5 to .5 upwards and as far as the pane is wide to both sides; s its size in metres, w varies it, t in seconds.
vec3 film(float k,vec2 p,vec2 s,float w,float t){
 float a=s.x/s.y*.5;
 if(k<.5){ // heart monitor: a gap wanders across, and the lines are drawn anew behind it
  vec3 c=vec3(.004,.012,.014);vec2 g=abs(fract(p*10.)-.5);c+=vec3(.0,.035,.03)*smoothstep(.46,.5,max(g.x,g.y));float x=p.x+a,W=a*1.42,run=t*.16+w*3.,now=mod(run,W),age=mod(now-x,W),px=fwidth(p.y)*1.2;
  if(x<W){float fade=smoothstep(W,W*.80,age)*(.35+.65*exp(-age*2.)),u=(run-age)/.62;
   float y0=fE(u)*.22+.20,y1=sin((run-age)*21.)*.05-.12,y2=(abs(fract((run-age)*1.6)-.5)-.25)*.18-.34;
   #define TR(l) (1.-smoothstep(.002,.010+px+abs(dFdx(l))*.8,abs(p.y-l)))
   c+=fade*(vec3(.15,1.3,.45)*TR(y0)+vec3(.2,.8,1.4)*TR(y1)+vec3(1.3,1.05,.2)*TR(y2));}
  else{vec2 q=vec2((x-W-.03)/(a*2.-W-.06),p.y+.5)*vec2(1.,3.);float r=floor(q.y);q.y=fract(q.y);vec3 col=r>1.5?vec3(.15,1.1,.4):r>.5?vec3(.2,.7,1.2):vec3(1.1,.9,.2);vec2 d=vec2(fract(q.x*2.),q.y);float n=floor(fH(vec2(floor(q.x*2.)+r*3.,floor(w*31.)+floor(t*.12+r*.3)))*10.),on=0.;
   if(q.x>0.&&q.x<1.){vec2 e=(d-vec2(.5,.45))/vec2(.32,.27);bool A=n!=1.&&n!=4.,B=n!=5.&&n!=6.,C=n!=2.,D=A&&n!=7.,E=n==0.||n==2.||n==6.||n==8.,F=n!=1.&&n!=2.&&n!=3.&&n!=7.,G=n!=0.&&n!=1.&&n!=7.;float th=.17;
    #define SG(o,u,v) if(o&&fD(e,u,v)<th)on=1.
    SG(A,vec2(-.6,1.),vec2(.6,1.));SG(B,vec2(.8,.85),vec2(.8,.12));SG(C,vec2(.8,-.12),vec2(.8,-.85));SG(D,vec2(-.6,-1.),vec2(.6,-1.));SG(E,vec2(-.8,-.12),vec2(-.8,-.85));SG(F,vec2(-.8,.85),vec2(-.8,.12));SG(G,vec2(-.6,0.),vec2(.6,0.));}c+=col*on*.8;}
  return c*1.3;}
 if(k<1.5){vec2 q=vec2(abs(p.x),p.y);float h=fR(p,vec2(0.,.02),vec2(.23,.25)),i=.10*(1.-smoothstep(.0,.30,h));i+=(1.-smoothstep(-.02,.02,h))*(.28+.42*smoothstep(-.35,-.02,h)+.10*fN(p*14.+w*9.));
  i+=(1.-smoothstep(-.02,.03,fR(q,vec2(0.,-.17),vec2(.15,.17))))*.24;i-=(1.-smoothstep(-.25,.08,fR(q,vec2(.105,.03),vec2(.075,.090))))*.42;i-=(1.-smoothstep(-.2,.1,fR(q,vec2(0.,-.10),vec2(.022,.035))))*.3;
  if(abs(p.y+.225)<.030&&q.x<.095)i+=.30*smoothstep(.5,.30,abs(fract(p.x*38.)-.5))*step(.004,abs(p.y+.225));for(int j=0;j<4;j++){float f=float(j);i=max(i,fO(p,vec2(0.,-.345-f*.045),vec2(0.,-.370-f*.045),.036));}
  for(int j=0;j<5;j++){float f=float(j)/5.,g=f+.17;i=max(i,fO(q,vec2(.075+.13*f*f,.245+.20*f),vec2(.075+.13*g*g,.245+.20*g),.011));}i=max(i,1.-smoothstep(.85,1.1,length(q-vec2(.215,.455))/.024));return xray(i,p);}
 if(k<2.5){float i=0.;p.x*=w>.5?-1.:1.;for(int j=0;j<4;j++){float f=float(j),an=(f-1.35)*.24+(j==0?-.42:0.),l=j==0?.70:1.-abs(f-2.)*.10;vec2 d=vec2(sin(an),cos(an)),b=vec2((f-1.5)*.060,-.20);if(j==0)b.y-=.05;
   i=max(i,.13*(1.-smoothstep(.030,.052,fD(p,b,b+d*.60*l))));float z=.02;for(int m=0;m<4;m++){float L=(m==0?.215:m==1?.150:m==2?.105:.065)*l;i=max(i,fO(p,b+d*z,b+d*(z+L-.014),.024-float(m)*.0035));z+=L;}}
  i=max(i,.13*(1.-smoothstep(-.1,.3,fR(p,vec2(0.,-.17),vec2(.125,.13)))));for(int j=0;j<6;j++){float f=float(j);i=max(i,(1.-smoothstep(.8,1.05,length(p-vec2((mod(f,3.)-1.)*.047,-.235-.045*floor(f/3.)))/.026))*.62);}
  i=max(i,fO(p,vec2(-.035,-.315),vec2(-.045,-.56),.036));i=max(i,fO(p,vec2(.040,-.315),vec2(.045,-.56),.028));return xray(i,p);}
 if(k<3.5){vec2 q=vec2(abs(p.x),p.y);float i=.09*(1.-smoothstep(.30,.42,q.x));for(int j=0;j<13;j++){float f=float(j)/13.;i=max(i,.80*(1.-smoothstep(.8,1.05,length((p-vec2(0.,.46-f))/vec2(.034,.027)))));}
  for(int j=0;j<8;j++){float f=float(j),y=.36-f*.082,wd=.21+.085*sin((f+1.)*.42),e=q.x/wd,cy=y+.030*sqrt(max(0.,1.-e*e))-.085*e*e;float d=abs(p.y-cy)/.0125;i=max(i,(1.-smoothstep(.8,1.1,d))*step(e,1.)*(.42+.25*d*d)*smoothstep(1.02,.94,e));}
  i=max(i,fO(q,vec2(.03,.37),vec2(.27,.42),.015));i=max(i,fO(q,vec2(.29,.40),vec2(.37,.12),.026));i+=.20*(1.-smoothstep(-.4,.15,fR(p,vec2(-.075,.10),vec2(.085,.10))))+.20*(1.-smoothstep(-.4,.15,fR(p,vec2(.085,-.02),vec2(.075,.09))));i=max(i,.42*(1.-smoothstep(-.1,.15,fR(q,vec2(.13,-.44),vec2(.13,.075)))));return xray(i,p);}
 if(k<4.5){ // slices through a head, one after the other
  vec2 g=vec2(4.,max(1.,floor(4.*s.y/s.x+.5))),u=vec2(p.x/a*.5+.5,p.y+.5)*g,c=floor(u);u=fract(u)-.5;float n=(c.x+(g.y-1.-c.y)*g.x+.5)/(g.x*g.y),R=.20+.22*sin(n*3.14159);vec2 e=u/vec2(R*.86,R);float r=length(e),br=fN(e*5.+n*19.)*.6+fN(e*11.-n*7.)*.4;
  float i=(1.-smoothstep(.97,1.03,r))*(.75*smoothstep(.86,.93,r)+(1.-smoothstep(.82,.88,r))*(.22+.55*smoothstep(.42,.60,br)));i-=(1.-smoothstep(.02,.07,abs(abs(e.x)-.10)-.03*sin(n*6.)))*step(r,.5)*.35;float pick=step(abs(n*g.x*g.y-.5-floor(mod(t*.5,g.x*g.y))),.1);
  vec3 col=mix(vec3(.004,.008,.012),vec3(.85,.92,1.),max(i,0.));return col*(.8+.5*pick)+vec3(.1,.7,.8)*pick*step(.47,max(abs(u.x),abs(u.y)));}
 if(k<5.5){ // only one letter, turned about; the residents copied half of the chart
  vec3 c=vec3(.93,.92,.88);float y=.40-p.y,z=.20,n=1.;for(int j=0;j<6;j++){if(y<z*1.0)break;y-=z*1.28;z*=.70;n+=1.;}if(y>0.&&y<z&&n<6.5){float x=p.x/(z*1.45)+(mod(n,2.)<.5?.5:0.),i=floor(x+.5);x=(fract(x+.5)-.5)*1.45+.5;if(abs(i-(mod(n,2.)<.5?.5:0.))<=(n-1.)*.5+.01&&x>0.&&x<1.){vec2 e=vec2(x,y/z);float o=floor(fH(vec2(i+9.,n+w*17.))*4.);if(n<1.5)o=0.;if(o>.5)e=e.yx;if(o>1.5)e.x=1.-e.x;if(o>2.5)e.y=1.-e.y;e*=5.;if(e.x<1.||mod(floor(e.y),2.)<.5)c=vec3(.05);}}
  return c*.42;}
 // The inside of a resident, as they like to imagine it.
 vec3 c=vec3(.90,.86,.74);vec2 q=vec2(abs(p.x),p.y);float px=.004,b=min(min(fR(p,vec2(0.,.30),vec2(.105,.12))*.11,fD(q,vec2(.0,.08),vec2(.06,-.10))-.085),min(fD(q,vec2(.12,.13),vec2(.21,-.12))-.026,fD(q,vec2(.065,-.12),vec2(.085,-.44))-.036));b=min(b,fD(q,vec2(0.,.16),vec2(0.,.24))-.030);b=min(b,min(fD(q,vec2(.05,.39),vec2(.09,.46))-.006,length(q-vec2(.092,.465))-.013));
 c=mix(c,vec3(.55,.70,.50),1.-smoothstep(-px,px,b));c=mix(c,vec3(.20,.30,.22),1.-smoothstep(.002,.002+px,abs(b)));
 #define OR(ctr,rr,cl) {float d=fR(p,ctr,rr)*min((rr).x,(rr).y);c=mix(c,cl,1.-smoothstep(-px,px,d));c=mix(c,cl*.45,1.-smoothstep(.001,.001+px,abs(d)));}
 OR(vec2(0.,.335),vec2(.070,.055),vec3(.86,.62,.66)) OR(vec2(-.045,.10),vec2(.030,.034),vec3(.76,.16,.16)) OR(vec2(.050,.06),vec2(.028,.032),vec3(.76,.16,.16)) OR(vec2(0.,.0),vec2(.055,.026),vec3(.88,.70,.30)) OR(vec2(0.,-.06),vec2(.062,.028),vec3(.46,.40,.66)) OR(vec2(0.,-.115),vec2(.045,.020),vec3(.90,.55,.35))
 for(int j=0;j<6;j++){float f=float(j),sd=mod(f,2.)<.5?1.:-1.,y=.33-f*.09;vec2 o=vec2(p.x*sd,p.y);c=mix(c,vec3(.25),(1.-smoothstep(.0008,.0032,abs(o.y-y)))*step(.05,o.x)*step(o.x,.25));if(o.x>.26&&o.x<.26+.07+.03*fH(vec2(f,2.))&&abs(fract((o.y-y)*70.+.5)-.5)<.26&&abs(o.y-y)<.018)c=vec3(.35);}
 return c*.42;
}
`;
// Goes on the geometry `pane` (faces +z). It writes no alpha of its own.
export function filmMaterial(U){
 const m=new THREE.MeshStandardMaterial({roughness:.35,metalness:0,envMapIntensity:.35});
 m.onBeforeCompile=s=>{s.uniforms.fT0=U.time;
  s.vertexShader='varying vec4 fV;varying vec2 fW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 fV=vec4(0.,0.,1.,1.);fW=vec2(0.);
 #if defined(USE_INSTANCING)&&defined(USE_INSTANCING_COLOR)
 {vec2 z=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)),k=pow(clamp(instanceColor.rg,0.,1.),vec2(1./2.2));fV=vec4(position.x*z.x/z.y,position.y,z);fW=vec2(floor(k.r*${FILMS.length}.),k.g);}
 #endif`);
  s.fragmentShader='varying vec4 fV;varying vec2 fW;uniform float fT0;\n'+FILM+s.fragmentShader.replace('#include <emissivemap_fragment>','{totalEmissiveRadiance+=film(fW.x+.01,fV.xy,fV.zw,fW.y,mod(fT0,5000.));diffuseColor.rgb=vec3(.03);}')};
 m.customProgramCacheKey=()=>'film';return m
}

// ---------- Furniture ----------
const WHITE=0xeef2f2,STEEL=0xb9c1c4,DARK=0x2a2f33,GREEN=0x4f9088,BLUE=0x9cc6cf;
export const clinicGeometry=()=>({x_bore:new THREE.LatheGeometry([[.44,-.5],[.88,-.5],[.97,-.44],[1,-.30],[1,.30],[.97,.44],[.88,.5],[.44,.5],[.38,.42],[.36,.25],[.36,-.25],[.38,-.42],[.44,-.5]].map(p=>new THREE.Vector2(...p)),56).rotateX(Math.PI/2).scale(.5,.5,1)});
const wheel=(I,x,z,r=.05)=>I.g('cyl',x,r,z,r*2,.035,r*2,DARK,'plain',0,0,Math.PI/2);
// A curtain, pulled together at one end, on a rail that hangs at y.
const drape=(I,x,z0,z1,y,c,open)=>{const n=Math.round(Math.abs(z1-z0)/(open?.055:.085)),e=open?z0+(z1-z0)*.42:z1;for(let i=0;i<=n;i++)I.g('cyl',x+(i%2?.030:-.030),y/2+.12,z0+(e-z0)*i/n,.080,y-.26,.110,c,'fabric')};
const screenOn=(I,x,y,z,w,h,k,v,rx=0)=>{I.b(x,y,z-.022,w+.05,h+.05,.045,DARK,'plain',rx);I.g('pane',x,y,z+.004,w,h,1,show(k,v),'film',rx)};
export function hospitalBed(I){
 const q=tiny(I.at??1),c=[0x9fd0d6,0xb2dcc4,0xc4cdea,0xdcecee][Math.floor(q()*4)],x=-.2;
 // Frame on wheels, a mattress with the head end raised, rails.
 I.b(x,.34,0,.78,.07,1.94,STEEL,'metal');for(const a of[-.36,.36])for(const z of[-.86,.86]){I.b(x+a,.20,z,.05,.28,.05,STEEL,'metal');wheel(I,x+a,z,.055)}
 I.b(x,.47,.30,.90,.17,1.36,0xf6f8f8,'fabric');I.b(x,.59,-.62,.90,.16,.74,0xf6f8f8,'fabric',.42);I.g('f_pillow',x,.76,-.70,.60,.36,.17,0xffffff,'fabric',-1.12);I.b(x,.565,.42,.95,.10,1.12,c,'fabric');I.b(x,.605,-.10,.96,.07,.24,0xffffff,'fabric');
 I.g('f_block',x,.68,-1.05,.94,.62,.05,WHITE,'plain');I.g('f_block',x,.55,1.04,.94,.44,.05,WHITE,'plain');I.b(x,.58,1.07,.26,.30,.015,0x8a6240,'wood');I.b(x,.57,1.08,.22,.25,.006,0xf8f7f0,'plain');
 for(const s of[-1,1]){I.g('cyl',x+s*.47,.74,-.12,.024,.70,.024,STEEL,'chrome',Math.PI/2);for(const z of[-.45,-.12,.21])I.g('cyl',x+s*.47,.60,z,.018,.28,.018,STEEL,'chrome')}
 // Drip and monitor on one stand.
 I.g('cyl',.60,.95,-.86,.026,1.86,.026,STEEL,'chrome');for(let i=0;i<4;i++){const a=i*1.571+.4;I.b(.60+Math.cos(a)*.13,.05,-.86+Math.sin(a)*.13,.28,.03,.03,STEEL,'metal',0,-a)}screenOn(I,.60,1.30,-.80,.40,.29,'heart',q());
 I.g('cyl',.60,1.86,-.86,.30,.012,.012,STEEL,'chrome');I.g('ball',.72,1.70,-.86,.11,.21,.045,[0xdfeef0,0xe8d9a0,0xb84a44][Math.floor(q()*3)],'ceramic');I.g('cyl',.70,1.32,-.84,.007,.56,.007,0xdfeef0,'plain',0,0,.05);
 // A locker with a glass of water, and a curtain round one side.
 I.b(-.78,.36,-.86,.13,.66,.36,WHITE,'plain');const y=2.06;I.g('cyl',-.83,y,0,.024,2.16,.024,STEEL,'chrome',Math.PI/2);for(const z of[-1.07,1.07])I.g('cyl',-.83,y/2,z,.026,y,.026,STEEL,'chrome');drape(I,-.83,-1.02,1.0,y,c,q()<.6);
 I.spot('sleep',-.2,.02,0,{h:.64,front:0,side:1.1,role:'Patient'});I.spot('nurse',.66,.1,3,{front:0,staff:1,role:'Nurse'})
}
const aid=(I,y,z)=>{I.b(0,y,z,.30,.10,.02,0x3f9a62,'plain');I.b(0,y,z,.10,.30,.02,0x3f9a62,'plain')};
export const CLINIC_ITEMS={
 sterile:['Theatre floor',5.4,.02,5.0,I=>{I.b(0,.006,0,5.4,.010,5.0,0x4f8a80,'plain');I.b(0,.010,0,5.2,.010,4.8,0x7fb5aa,'tiles')},{ghost:1}],
 optable:['Operating table',2.9,2.2,2.5,(I,r,o)=>{const H=o.h||3;I.g('f_disc',0,.05,0,.70,.10,.70,STEEL,'metal');I.g('cyl',0,.42,0,.22,.70,.22,STEEL,'chrome');I.b(0,.80,0,.62,.08,2.0,DARK,'plain');I.b(0,.88,.12,.60,.10,1.6,0x2f6f68,'fabric');I.b(0,.90,-.80,.40,.10,.30,0x2f6f68,'fabric');I.b(0,.95,.30,.76,.05,1.3,GREEN,'carpet');for(const s of[-1,1])I.b(s*.38,.78,.30,.02,.32,1.3,GREEN,'carpet');
   // Two lamps on arms from the ceiling.
   for(const[x,z,y,R]of[[-.40,-.10,1.98,.72],[.50,.42,2.10,.54]]){I.g('cyl',x*.3,(H+y+.32)/2,z*.3,.07,H-y-.32,.07,WHITE,'metal');const l=Math.hypot(x,z)*.7;I.b(x*.65,y+.32,z*.65,l+.08,.06,.07,WHITE,'metal',0,-Math.atan2(z,x));I.g('cyl',x,y+.18,z,.045,.30,.045,WHITE,'metal');I.g('f_disc',x,y+.04,z,R,.11,R,WHITE,'ceramic');for(let i=0;i<7;i++){const a=i*1.047,q=i<6?R*.30:0;I.g('f_disc',x+Math.cos(a)*q,y-.018,z+Math.sin(a)*q,R*.24,.02,R*.24,0xf4fbff,'glow')}I.g('cyl',x,y-.07,z,.03,.10,.03,STEEL,'chrome')}
   // Instruments and the machine that keeps the patient asleep.
   I.b(1.05,.86,.30,.46,.03,.72,STEEL,'chrome');for(const a of[-1,1])for(const b of[-1,1]){I.g('cyl',1.05+a*.20,.46,.30+b*.32,.022,.78,.022,STEEL,'chrome');wheel(I,1.05+a*.20,.30+b*.32,.035)}I.b(1.05,.885,.30,.40,.012,.64,GREEN,'carpet');for(let i=0;i<8;i++)I.b(1.05,.898,.04+i*.074,.20+.05*(i%3),.012,.014,0xe6eaec,'chrome');I.g('f_bowl',1.05,.93,.60,.13,.06,.13,STEEL,'chrome');
   I.b(-1.02,.62,-.80,.56,1.10,.50,WHITE,'plain');I.b(-1.02,1.19,-.72,.60,.04,.62,STEEL,'metal');for(const k of[-1,1]){I.g('cyl',-1.02+k*.16,.40,-.50,.12,.52,.12,k<0?0x3f9a62:0x3f6fa0,'ceramic');wheel(I,-1.02+k*.20,-.80)}for(let i=0;i<3;i++)I.g('cyl',-1.16+i*.14,.98,-.545,.06,.02,.06,DARK,'plain',Math.PI/2);screenOn(I,-1.02,1.50,-.76,.56,.40,'heart',.37);I.g('cyl',-1.02,1.26,-.82,.05,.16,.05,STEEL,'chrome');I.g('cyl',-.62,1.06,-.80,.03,.62,.03,0x9fc6d0,'plain',0,0,1.32);
   I.tag(['Operating Table','For repairs. Humans did this without knowing how many hearts to expect.']);I.spot('nurse',.62,-.15,3,{front:0,staff:1,role:'Doctor'});I.spot('nurse',-.62,.35,1,{front:0,staff:1,role:'Nurse'});I.spot('sleep',0,.05,0,{h:.95,front:0,side:.9,role:'Patient'})},{}],
 theatreglass:['Theatre window',3.6,2.4,.10,I=>{I.b(0,.40,0,3.6,.80,.08,0xdfe9e8,'plain');I.b(0,.83,0,3.64,.05,.12,STEEL,'metal');I.b(0,2.38,0,3.64,.06,.10,STEEL,'metal');for(const x of[-1.80,-.6,.6,1.80])I.b(x,1.6,0,.05,1.55,.08,STEEL,'metal');for(const x of[-1.2,0,1.2])I.b(x,1.60,0,1.14,1.48,.02,0x5f7070,'glass');for(let i=0;i<9;i++)I.b(-1.6+i*.4,.62,.043,.22,.06,.004,0x4f9088,'plain')},{}],
 scanner:['Body scanner',2.4,2.3,3.9,I=>{I.g('x_bore',0,1.17,-.70,2.24,2.24,1.40,0xf4f7f7,'ceramic');I.b(0,.10,-.70,1.7,.20,1.30,STEEL,'metal');I.g('x_ring',0,1.17,.02,2.02,2.02,2,0x8fe0e8,'glow');I.g('x_ring',0,1.17,.018,.96,.96,3,0xd9f6fa,'glow');I.g('x_ring',0,1.17,-.70,.80,.80,3,0x8fe0e8,'glow');
   I.b(0,.36,1.10,.52,.60,1.35,0xe6ecec,'plain');I.b(0,.70,.50,.56,.07,2.5,STEEL,'metal');I.b(0,.77,.50,.52,.08,2.4,0x2f4a52,'fabric');I.g('f_pillow',0,.86,-.45,.42,.30,.12,0xffffff,'fabric',-1.5);screenOn(I,.82,1.80,.03,.30,.20,'heart',.6);for(let i=0;i<4;i++)I.b(-.90+(i%2)*.10,1.74-(i>>1)*.09,.022,.06,.05,.02,[0x3f9a62,0xc8a030,0x3f6fa0,0xc84a3a][i],'plain');
   I.tag(['The Big Ring','You lie down, it hums, and then a doctor knows what you had for breakfast. Do not let it see your ribs.']);I.spot('sleep',0,.55,2,{h:.82,front:0,side:.9,role:'Patient'});I.spot('nurse',.62,1.0,3,{front:0,staff:1,role:'Doctor'})},{fc:.5}],
 scandesk:['Scanner desk',2.0,1.5,1.0,I=>{I.b(0,.74,-.10,2.0,.05,.74,WHITE,'plain');for(const s of[-1,1])I.b(s*.95,.37,-.10,.05,.72,.70,STEEL,'metal');screenOn(I,-.46,1.15,-.28,.80,.56,'slices',.2);screenOn(I,.46,1.15,-.28,.80,.56,'chest',.4);for(const x of[-.46,.46])I.g('cyl',x,.82,-.32,.06,.14,.06,DARK,'plain');I.b(0,.775,.06,.50,.02,.16,DARK,'plain');I.b(.42,.77,.08,.24,.012,.30,0xf8f7f0,'plain',0,.2);I.g('cyl',-.72,.81,.08,.08,.10,.08,0xc86a4a,'ceramic');I.spot('nurse',-.3,.62,2,{front:0,staff:1,role:'Doctor'})},{fc:.7}],
 lightbox:['X-ray board',2.5,2.1,.60,I=>{for(const s of[-1,1]){I.b(s*1.05,.05,0,.08,.08,.58,STEEL,'metal');I.b(s*1.05,1.0,0,.06,1.95,.06,STEEL,'metal');wheel(I,s*1.05,.25,.035);wheel(I,s*1.05,-.25,.035)}I.b(0,1.42,0,2.40,1.16,.10,0xdfe6e6,'plain');['skull','chest','hand'].forEach((n,i)=>{I.b(-.76+i*.76,1.42,.055,.72,1.0,.02,0x9fb4b8,'plain');I.g('pane',-.76+i*.76,1.42,.068,.68,.96,1,show(n,i*.3),'film')});I.b(0,.86,.09,2.2,.03,.08,STEEL,'metal');
   I.g('pane',-.60,1.42,-.054,.80,1.04,1,show('body'),'film',0,Math.PI);I.g('pane',.60,1.42,-.054,.80,1.04,1,show('letters',.3),'film',0,Math.PI);I.tag(['Three X-Rays','Head with feelers, chest with both hearts, hand with all four fingers. A healthy citizen. Compare with yourself, but quietly.']);I.spot('look',0,.95,2,{front:0,staff:1,role:'Doctor'})},{fc:.8,bc:.4}],
 poster:['Medical poster',.95,2.2,.06,(I,r,o)=>{I.b(0,1.62,0,.86,1.16,.03,0xf6f4ee,'plain');I.g('pane',0,1.62,.020,.80,1.10,1,show(o.film,o.no*.27),'film');I.tag(o.film==='body'?['Know Your Insides','Two hearts, three stomachs, one spare. If you count anything else, please see a doctor. They will want to see you too.']:['Eye Test','Read the letters aloud. Correct answer: E.'])},{fc:.5,hang:1}],
 aid:['First aid point',.90,1.9,.50,I=>{I.b(0,.95,0,.90,1.86,.42,WHITE,'plain');I.b(0,1.40,.215,.80,.86,.02,0xf8fafa,'plain');aid(I,1.46,.23);aid(I,1.30,-.215);I.b(0,.90,.24,.84,.04,.10,STEEL,'metal');I.g('cyl',-.28,.98,.25,.07,.12,.07,0x7fb8c8,'ceramic');I.g('cyl',.0,.95,.25,.09,.07,.09,0xffffff,'fabric');I.g('cyl',.12,.95,.25,.09,.07,.09,0xffffff,'fabric');I.b(0,.46,.215,.80,.74,.015,0xe2e8e8,'plain');I.b(.32,.50,.23,.02,.20,.02,STEEL,'chrome');I.b(0,1.92,.02,.86,.05,.38,0x8fe6b0,'glow');I.aid()},{fc:.8}],
 medcab:['Medicine cabinet',1.3,2.0,.45,I=>{I.b(0,.40,0,1.3,.78,.44,WHITE,'plain');I.b(0,1.40,-.20,1.3,1.20,.03,WHITE,'plain');for(const s of[-1,1])I.b(s*.635,1.40,0,.03,1.20,.42,WHITE,'plain');for(const y of[.82,1.20,1.58,1.99])I.b(0,y,0,1.26,.025,.40,STEEL,'metal');const q=tiny(I.at??3);for(let s=0;s<3;s++)for(let i=0;i<9;i++){const h=.10+q()*.12,c=[0xb8642a,0xf4f4ee,0x4f8a9a,0x7fae6a,0xc84a4a][Math.floor(q()*5)],w=.07+q()*.03;if(q()<.7){I.g('cyl',-.54+i*.135,.84+s*.38+h/2,.02,w,h,w,c,'ceramic');I.g('cyl',-.54+i*.135,.85+s*.38+h,.02,w*.6,.03,w*.6,0xf4f4ee,'plain')}else I.b(-.54+i*.135,.84+s*.38+h/2,.02,.10,h,.12,c,'plain')}I.b(0,1.40,.21,1.24,1.18,.012,0x5f7070,'glass');for(const s of[-1,1]){I.b(s*.32,.40,.225,.62,.72,.015,0xe2e8e8,'plain');I.b(s*.06,.44,.24,.02,.18,.02,STEEL,'chrome')}},{fc:.8}],
 wheelchair:['Wheelchair',.72,.98,1.05,I=>{const c=0x2f4a5a;I.b(0,.50,.02,.46,.07,.46,c,'fabric');I.b(0,.78,-.22,.46,.50,.06,c,'fabric',-.12);for(const s of[-1,1]){I.g('x_ring',s*.31,.31,-.10,.62,.62,2.4,DARK,'plain',0,Math.PI/2);I.g('x_ring',s*.35,.31,-.10,.54,.54,1,STEEL,'chrome',0,Math.PI/2);for(let i=0;i<4;i++)I.g('cyl',s*.31,.31,-.10,.008,.60,.008,STEEL,'chrome',i*.785);wheel(I,s*.24,.42,.085);I.b(s*.26,.72,.02,.05,.035,.40,DARK,'plain');I.g('cyl',s*.25,.60,.22,.022,.26,.022,STEEL,'chrome');I.g('cyl',s*.24,.34,.38,.022,.44,.022,STEEL,'chrome',-.35);I.b(s*.12,.14,.50,.17,.02,.16,DARK,'plain',-.2);I.g('cyl',s*.23,1.0,-.31,.03,.14,.03,DARK,'plain',Math.PI/2)}},{}],
 gurney:['Stretcher',.80,1.0,2.1,I=>{I.b(0,.72,0,.62,.05,1.96,STEEL,'metal');I.b(0,.80,0,.60,.12,1.90,0xf6f8f8,'fabric');I.b(0,.87,.30,.64,.06,1.20,BLUE,'fabric');I.g('f_pillow',0,.91,-.74,.46,.30,.13,0xffffff,'fabric',-1.45);for(const s of[-1,1]){for(const t of[-1,1])I.g('cyl',s*.24,.42,t*.42,.03,.86,.03,STEEL,'chrome',t*.8);I.g('cyl',s*.34,.92,-.05,.022,1.1,.022,STEEL,'chrome',Math.PI/2);for(const z of[-.8,.8]){I.g('cyl',s*.24,.20,z,.025,.22,.025,STEEL,'chrome');wheel(I,s*.24,z,.07)}}},{}],
 medcart:['Medicine trolley',.62,1.1,.50,I=>{I.b(0,.56,0,.60,.78,.46,0x5f8f9a,'plain');for(let i=0;i<4;i++){I.b(0,.28+i*.18,.236,.55,.155,.015,i===3?0xc84a3a:0xeef2f2,'plain');I.b(0,.28+i*.18,.25,.20,.02,.02,STEEL,'chrome')}I.b(0,.97,0,.64,.03,.50,STEEL,'metal');for(let i=0;i<4;i++)I.g('cyl',-.20+i*.10,1.02,-.08,.045,.09,.045,[0xb8642a,0xf4f4ee,0x4f8a9a,0xb8642a][i],'ceramic');I.g('f_bowl',.16,1.01,.10,.16,.06,.12,STEEL,'chrome');for(const a of[-1,1])for(const b of[-1,1])wheel(I,a*.24,b*.18);I.g('cyl',0,1.02,.27,.02,.50,.02,STEEL,'chrome',0,0,Math.PI/2)},{}],
 headwall:['Ward partition',6.6,2.1,.16,I=>{I.b(0,1.04,0,6.6,2.06,.12,0xe6efee,'paint');I.b(0,.50,0,6.62,1.0,.14,BLUE,'paint');I.b(0,2.09,0,6.66,.05,.18,WHITE,'plain');I.b(0,1.02,0,6.62,.04,.17,WHITE,'plain');for(const s of[-1,1])for(const x of[-2.2,0,2.2]){I.b(x,1.40,s*.075,1.3,.10,.04,WHITE,'plain');I.b(x,1.46,s*.09,1.1,.02,.03,0xeaf6ff,'glow');for(let i=0;i<4;i++)I.g('cyl',x-.45+i*.30,1.40,s*.10,.05,.02,.05,[0x3f9a62,0x3f6fa0,0xf4f4ee,0xc8a030][i],'plain',Math.PI/2)}},{}],
 toys:['Corner for hatchlings',2.0,.55,2.0,I=>{I.b(0,.012,0,2.0,.02,2.0,0xe2a84a,'carpet');I.b(0,.016,0,1.7,.02,1.7,0x5fa09a,'carpet');I.g('f_disc',0,.42,0,.80,.05,.80,0xf0e6d2,'wood');I.g('cyl',0,.22,0,.10,.38,.10,0xf0e6d2,'wood');for(const[x,z,c]of[[-.62,0,0xc84a3a],[.55,.35,0x3f6fa0],[.3,-.62,0xe0b030]]){I.g('f_disc',x,.24,z,.32,.06,.32,c,'ceramic');I.g('cyl',x,.12,z,.20,.22,.20,c,'ceramic')}for(let i=0;i<9;i++){const a=i*2.4,l=.12+i*.07;I.b(Math.cos(a)*l*(i<4?1:1.25),i<4?.49:.07,Math.sin(a)*l*(i<4?1:1.25),.09,.09,.09,[0xc84a3a,0xe0b030,0x3f6fa0,0x4f9a5a][i%4],'plain',0,a)}I.g('ball',-.70,.12,.70,.22,.22,.22,0xd86a8a,'ceramic')},{}]
};

// ---------- Fitting it out ----------
export function equip(E,ch,b,{f,h,hw,hd,lv,put,hug}){
 const q=tiny(b.seed+f*733+11),keep=[],place=placer({hw,hd,put,q,free:(u,v)=>keep.every(([a,b])=>Math.abs(u-a)>3.4||v<b-3.4||v>b+4.2)}),bed=(u,v,k)=>put('hospbed',u,v,k,{room:[-hw,hw,-hd,hd],r:q}),glass=b.style==='glass'&&f>0;
 // An operating theatre: its floor finds the room, then come the table and glass on three sides; the front stays open.
 const theatre=near=>{const p=place('sterile',{},[0],near);if(!p)return null;const u=p.x-b.x,v=p.z-b.z;put('optable',u,v,0,{h:h-.05,r:q});for(const[a,c,k]of[[0,-2.45,0],[-2.65,-.6,1],[2.65,-.6,1]])put('theatreglass',u+a,v+c,k,{r:q});E.addLight(ch,p.x,p.y+h-1.1,p.z,b,0xf0faff);keep.push([u,v]);return p};
 const scan=near=>{const p=place('scanner',{},[0,2,1,3],near);if(p){place('scandesk',{},[0,1,2,3],[p.x-b.x+3.2,p.z-b.z+1]);E.addLight(ch,p.x,p.y+h-.9,p.z,b,0xdff4ff)}return p};
 // Beds in two rows, head to head, along a wall in the middle of the ward.
 const row=near=>{const p=place('headwall',{},[0,1],near);if(!p)return;const u=p.x-b.x,v=p.z-b.z,side=p.w<p.d;for(const s of[-1,1])for(const i of[-2.2,0,2.2])side?bed(u+s*1.22,v+i,s>0?1:3):bed(u+i,v+s*1.22,s>0?0:2)};
 if(f===0){scan([hw*.6,lv-hd*.1]);place('toys',{},[0],[-hw*.8,hd*.8])}
 else if(f%2){theatre([hw*.1,hd*.45]);row([0,-hd*.45]);scan([-hw*.2,-hd*.6])}
 else{row([0,hd*.45]);row([0,-hd*.3]);scan([hw*.3,-hd*.6])}
 for(const o of[[-hw*.35+3,lv+1],[hw*.4,-hd*.5]])place('aid',{},[0,1,2,3],o);place('lightbox',{},[0,1,3],[hw*.3,hd*.2]);
 for(const[n,c]of[['medcart',3],['wheelchair',2],['gurney',2],['medcab',1]])for(let i=0;i<c;i++)place(n,{},[Math.floor(q()*4),0,1],[(q()-.5)*hw*1.6,(q()-.5)*hd*1.6]);
 if(!glass){const F=[-hw,hw,f===0?lv-1.32:-hd,hd];['n','n','w','e'].forEach((s,i)=>hug(s,'poster',F,[.75,.92,.5,.5][i],{film:i%2?'letters':'body',no:i,r:q}))}
}

// ---------- First aid ----------
export const REST_AID=90; // seconds until the same cabinet helps again
export const treat=(value,max,since)=>since<REST_AID?'empty':value>=max?'well':'help';
export class FirstAid{
 constructor(E){this.E=E;this.used=new Map();this.at=null;this.t=0}
 near(){const E=this.E,p=E.player,now=performance.now();if(now-this.t>150){this.t=now;this.at=null;for(const ch of E.localChunks(p.x,p.z,0))for(const a of ch.parts)if(a.aid&&a.alive&&Math.abs(a.y-a.h/2-p.y)<1.2&&Math.hypot(a.x-p.x,a.z-p.z)<1.7)this.at=a}return this.at}
 state(max){const s=this.used.get(this.at.id);return treat(this.E.pursuit.health.value,max,s===undefined?1e9:(performance.now()-s)/1000)}
 hint(){return'E · First aid'}
 interact(max=100){this.t=0;const p=this.near();if(!p)return false;const E=this.E,k=this.state(max);
  if(k==='help'){E.pursuit.health.fill();E.pursuit.render();this.used.set(p.id,performance.now());E.notify('Patched up. Hide the bandage: it is the wrong colour.')}
  else E.notify(k==='well'?'You are in good health, for a human':'The cabinet is being refilled');return true}
}
