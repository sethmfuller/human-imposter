// Screens, X-rays, posters and boards full of notes, all worked out per pixel by one material (`film`) on flat panes.
// beat(), show() and shown() are pure and tested in tests/; the shader repeats beat(). A new kind goes at the end of FILMS, with a branch below.
// Whatever moves here moves slowly, and nothing blinks.
import * as THREE from '../vendor/three/three.module.min.js';

// The line on a heart monitor over one round of two hearts, which beat one after the other. t from 0 to 1.
const bump = (t, c, w, h) => h * Math.exp(-(((t - c) / w) ** 2));
export const beat = (t) => {
  t -= Math.floor(t);
  return (
    bump(t, 0.1, 0.025, 0.1) +
    bump(t, 0.17, 0.012, -0.14) +
    bump(t, 0.2, 0.012, 1) +
    bump(t, 0.235, 0.012, -0.25) +
    bump(t, 0.36, 0.04, 0.18) +
    bump(t, 0.55, 0.012, -0.08) +
    bump(t, 0.575, 0.012, 0.6) +
    bump(t, 0.605, 0.012, -0.15) +
    bump(t, 0.72, 0.04, 0.12)
  );
};
// What a film can show, by name, packed with a number (0 to 1) that varies it into the colour of its pane.
export const FILMS = [
  'heart',
  'skull',
  'hand',
  'chest',
  'slices',
  'letters',
  'body',
  'charts',
  'sheet',
  'code',
  'mail',
  'servers',
  'notes',
  'clock',
  'map',
  'elements',
  'drawings',
  'case',
  'wanted',
  'heights',
  'citymap',
];
export const show = (name, vary = 0) =>
  (Math.round(((FILMS.indexOf(name) + 0.5) / FILMS.length) * 255) << 16) |
  (Math.round(Math.min(1, Math.max(0, vary)) * 255) << 8);
export const shown = (c) => FILMS[Math.floor((((c >> 16) & 255) / 255) * FILMS.length)];

const FILM = `uniform float fH0;
float fH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float fN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fH(i),fH(i+vec2(1.,0.)),f.x),mix(fH(i+vec2(0.,1.)),fH(i+1.),f.x),f.y);}
float fB(float t,float c,float w,float h){t=(t-c)/w;return h*exp(-t*t);}
float fE(float t){t=fract(t);return fB(t,.10,.025,.10)+fB(t,.17,.012,-.14)+fB(t,.20,.012,1.)+fB(t,.235,.012,-.25)+fB(t,.36,.040,.18)+fB(t,.55,.012,-.08)+fB(t,.575,.012,.60)+fB(t,.605,.012,-.15)+fB(t,.72,.040,.12);}
float fD(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
// Bones are brighter along their edges, and thicker at both ends.
float fO(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);r*=.72+.55*pow(abs(h*2.-1.),3.);float e=fD(p,a,b)/r;return (1.-smoothstep(.86,1.06,e))*(.50+.45*e*e);}
float fR(vec2 p,vec2 c,vec2 r){return length((p-c)/r)-1.;}
vec3 xray(float i,vec2 p){i+=fN(p*60.)*.012;return mix(vec3(.012,.022,.035),vec3(.80,.93,1.),clamp(i,0.,1.));}
// Writing, seen from too far away to read: q in rows (downwards) and letters.
float fT(vec2 q,float seed,float len){vec2 c=floor(q);float n=fH(vec2(floor(c.x/1.)+c.y*7.,c.y*3.+seed)),end=len*(.45+.55*fH(vec2(c.y,seed+3.)));return step(.16,n)*step(c.x,end)*step(0.,c.x)*smoothstep(.22,.30,fract(q.y))*(1.-smoothstep(.66,.74,fract(q.y)))*(.7+.3*n);}
vec3 fP(float n){return n<.2?vec3(.16,.62,.78):n<.4?vec3(.95,.62,.20):n<.6?vec3(.36,.72,.42):n<.8?vec3(.86,.34,.36):vec3(.58,.46,.82);}
// One edge of a drawing, w thick, softened by a pixel.
float fL(vec2 p,vec2 a,vec2 b,float w,float px){return 1.-smoothstep(w,w+px*1.5,fD(p,a,b));}
float fQ(vec2 p,vec2 c,vec2 h,float px){vec2 d=abs(p-c)-h;return 1.-smoothstep(0.,px*1.5,max(d.x,d.y));}
float fC(vec2 p,vec2 c,float r,float px){return 1.-smoothstep(r,r+px*1.5,length(p-c));}
// What hangs in schools and police stations. u as in office(), a the shape, px a pixel.
vec3 lesson(float k,vec2 p,vec2 u,float a,float w,float t){
 float px=max(fwidth(p.y),.0006);w=floor(w*255.+.5)/255.; // the same for every pixel, or patterns made from it fall apart
 if(k<14.5){vec2 q=vec2(u.x*a,u.y)*3.;float n=fN(q+3.)*.60+fN(q*2.3+9.)*.27+fN(q*6.1)*.13-.10*abs(u.y-.5),l=smoothstep(.485,.495,n);vec2 g=abs(fract(u*vec2(12.,6.)+.5)-.5)/vec2(12.,6.)*vec2(a,1.);vec3 sea=mix(vec3(.30,.56,.70),vec3(.45,.70,.78),smoothstep(.36,.49,n)),
   land=mix(vec3(.88,.80,.56),fP(fract(floor(fN(q*1.7+5.)*7.)*.23)),.38);vec3 c=mix(sea,land*(.88+.2*fN(q*9.)),l);c*=1.-.5*(1.-smoothstep(.006,.012,abs(n-.49)));c*=1.-.18*(1.-smoothstep(.0012,.0012+px*1.5,min(g.x,g.y)));c=mix(c,vec3(.94,.92,.84),1.-fQ(p,vec2(0.),vec2(a*.5-.03,.47),px));return c*.5;}
 if(k<15.5){vec3 c=vec3(.95,.95,.92);vec2 q=(u-vec2(.04,.14))*vec2(18./.92,9.6/.82),i=floor(q),f=fract(q);bool on=false;if(i.x>=0.&&i.x<18.){if(i.y==0.)on=i.x<1.||i.x>16.;else if(i.y==1.||i.y==2.)on=i.x<2.||i.x>11.;else if(i.y>2.&&i.y<7.)on=true;}
   if(q.y>7.6&&q.y<9.6&&i.x>2.&&i.x<17.){on=true;f.y=fract(q.y-.6);i.y=floor(q.y-.6)+20.;}if(on){float m=smoothstep(.03,.08,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));vec3 o=i.y>19.?vec3(.72,.62,.86):i.x<1.?vec3(.92,.48,.44):i.x<2.?vec3(.95,.72,.40):i.x<12.?vec3(.95,.88,.55):i.x<16.?vec3(.55,.80,.66):i.x<17.?vec3(.52,.76,.88):vec3(.66,.70,.92);c=mix(vec3(.3),o,m);float n=fH(i+7.);c=mix(c,vec3(.08),(fL(f,vec2(.28,.70),vec2(.28+n*.2,.32),.05,.03)+fL(f,vec2(.62,.70),vec2(.62,.40+n*.1),.045,.03))*.85);}
   c=mix(c,vec3(.1),fT(vec2((u.x-.30)*50.,u.y*9.),3.,18.)*step(u.y,.111)*step(.30,u.x));return c*.52;}
 if(k<16.5){vec2 q=vec2(u.x*a,1.-u.y)*2.02,i=floor(q);vec3 c=vec3(.62,.46,.30)*(.85+.3*fH(floor(p*160.)));vec2 f=fract(q)-.5;float n=fH(i+floor(w*60.)),r=(n-.5)*.16;f=mat2(cos(r),-sin(r),sin(r),cos(r))*f;px*=2.;if(max(abs(f.x),abs(f.y)*1.15)>.44)return c*.5;c=vec3(.97,.96,.92);
   float z=.5+.5*fN(f*vec2(60.,8.)+n*50.);c=mix(c,vec3(.45,.74,.35),step(f.y,-.24+.02*sin(f.x*30.))*z);c=mix(c,vec3(.98,.80,.15),fC(f,vec2(-.28,.25),.075,px));for(int j=0;j<6;j++){float g=float(j)*1.047;vec2 d=vec2(cos(g),sin(g));c=mix(c,vec3(.98,.80,.15),fL(f,vec2(-.28,.25)+d*.095,vec2(-.28,.25)+d*.13,.008,px));}
   if(n>.45){c=mix(c,fP(fract(n*13.)),fQ(f,vec2(.20,-.10),vec2(.12,.12),px)*z);c=mix(c,vec3(.55,.22,.16),step(abs(f.x-.20),(.20-f.y)*.95)*step(.02,f.y)*step(f.y,.20)*z);c=mix(c,vec3(.3,.2,.12),fQ(f,vec2(.20,-.16),vec2(.03,.06),px));}
   for(int j=0;j<3;j++){float g=float(j);if(n>.45&&g>1.5)break;float s=.75+.35*fH(i+g+3.);vec2 e=(f-vec2(-.24+g*.19,-.28))/s;vec3 o=fP(fract(n*7.+g*.37))*.8;float m=fC(e,vec2(0.,.30),.055,px);m=max(m,fL(e,vec2(0.,.25),vec2(0.,.11),.010,px));for(int b=0;b<2;b++){float h=float(b)*2.-1.;m=max(m,fL(e,vec2(0.,.11),vec2(h*.05,0.),.010,px));m=max(m,fL(e,vec2(0.,.20),vec2(h*.085,.15+.07*n),.010,px));if(fH(i+g)>.5)m=max(m,fL(e,vec2(0.,.17),vec2(h*.085,.09),.010,px));m=max(m,fL(e,vec2(h*.02,.35),vec2(h*.045,.42),.007,px));}c=mix(c,o,m);}return c*.55;}
 if(k<17.5){vec3 c=vec3(.60,.42,.26)*(.80+.35*fH(floor(p*170.)));vec2 A[8];for(int j=0;j<8;j++){float g=float(j);A[j]=vec2((mod(g,4.)-1.5)*.235*a+(fH(vec2(g,w*7.))-.5)*.10*a,(g<4.?.23:-.21)+(fH(vec2(w*5.,g))-.5)*.16);}A[5]=vec2(0.,.01);
   for(int j=0;j<8;j++){float g=float(j),b=j==5?1.5:1.,r=(fH(vec2(g,3.+w))-.5)*.3;vec2 e=p-A[j];c*=1.-.35*fQ(e,vec2(.008,-.010),vec2(.085,.105)*b,.02);e=mat2(cos(r),-sin(r),sin(r),cos(r))*e/b;float m=fQ(e,vec2(0.),vec2(.080,.100),px);vec3 o=vec3(.93,.92,.88);if(fH(vec2(g,9.+w))>.28||j==5){vec3 v=mix(vec3(.50,.56,.58),vec3(.72,.68,.58),fH(vec2(g,1.)));v=mix(v,vec3(.10,.11,.13),max(fC(e,vec2(0.,.030),.028,px),step(length((e-vec2(0.,-.055))/vec2(.055,.05)),1.)));if(j!=5&&fH(vec2(g,2.))>.4)for(int h=0;h<2;h++){float s=float(h)*2.-1.;v=mix(v,vec3(.10,.11,.13),fL(e,vec2(s*.010,.05),vec2(s*.026,.078),.004,px));}o=mix(o,v,fQ(e,vec2(0.,.010),vec2(.068,.076),px));}else o=mix(o,vec3(.15),fT(vec2((e.x+.065)*110.,(.09-e.y)*50.),g,13.)*fQ(e,vec2(0.),vec2(.07,.088),px)*.8);c=mix(c,o,m);}
   for(int j=0;j<8;j++){vec2 b=A[j]+vec2(0.,.085);if(j!=5)c=mix(c,vec3(.80,.06,.05),fL(p,b,A[5]+vec2(0.,.12),.0035,px));if(j<3)c=mix(c,vec3(.80,.06,.05),fL(p,b,A[j+1]+vec2(0.,.085),.0035,px));c=mix(c,j==5?vec3(.95,.8,.1):vec3(.9,.1,.1),fC(p,b,.010,px));}c=mix(c,vec3(.80,.06,.05),(1.-smoothstep(.005,.005+px*2.,abs(length(p-A[5])-.185)))*.9);return c*.55;}
 if(k<18.5){vec3 c=vec3(.86,.78,.60)*(.90+.14*fN(p*14.+w*30.));vec3 d=vec3(.12,.08,.05);vec2 q=vec2(p.x/a*6.6+3.,(p.y-.31)*9.);float i=floor(q.x);vec2 f=vec2((fract(q.x)-.5)*2.7,q.y*2.2);float m=0.;px*=20.;
   #define LL(x0,y0,x1,y1) m=max(m,fL(f,vec2(x0,y0),vec2(x1,y1),.17,px))
   if(abs(q.y)<.8&&i>=0.&&i<6.){if(i<.5){LL(-.8,1.,-.4,-1.);LL(-.4,-1.,0.,.4);LL(0.,.4,.4,-1.);LL(.4,-1.,.8,1.);}else if(i<1.5){LL(-.7,-1.,0.,1.);LL(0.,1.,.7,-1.);LL(-.4,-.3,.4,-.3);}else if(i<2.5){LL(-.6,-1.,-.6,1.);LL(-.6,1.,.6,-1.);LL(.6,-1.,.6,1.);}else if(i<3.5){LL(-.8,1.,.8,1.);LL(0.,1.,0.,-1.);}else if(i<4.5){LL(-.5,-1.,-.5,1.);LL(-.5,1.,.6,1.);LL(-.5,0.,.4,0.);LL(-.5,-1.,.6,-1.);}else{LL(-.6,-1.,-.6,1.);LL(-.6,1.,.2,1.);LL(.2,1.,.65,.4);LL(.65,.4,.65,-.4);LL(.65,-.4,.2,-1.);LL(.2,-1.,-.6,-1.);}}c=mix(c,d,m);px/=20.;
   vec2 e=p-vec2(0.,-.03);float b=fQ(e,vec2(0.),vec2(a*.36,.20),px);vec3 v=vec3(.70,.64,.50);v=mix(v,d,max(step(length(e/vec2(.075,.095)-vec2(0.,.45)),1.),step(length((e-vec2(0.,-.21))/vec2(.19,.17)),1.)));v=mix(v,vec3(.86,.78,.60),fL(e,vec2(-.022,.075),vec2(.018,.085),.006,px)+fL(e,vec2(.022,.078),vec2(.004,.032),.006,px)+fC(e,vec2(0.,.008),.007,px));c=mix(c,v,b);c=mix(c,d,fT(vec2((u.x-.14)*24.,(u.y-.76)*22.),w,17.)*step(.76,u.y)*step(u.y,.94)*.85);return c*.5;}
 if(k<19.5){vec3 c=vec3(.93,.93,.90);float y=(p.y+.5)*2.26+.09,g=fract(y*10.+.5)-.5,h=fract(y*2.+.5)-.5;c=mix(c,vec3(.12),(1.-smoothstep(.004,.004+px*4.,abs(g)/10.))*step(abs(p.x),a*.5));c=mix(c,vec3(.7,.1,.08),1.-smoothstep(.010,.010+px*4.,abs(h)/2.));c=mix(c,vec3(.93,.93,.90),fQ(p,vec2(a*.38,p.y),vec2(.05,1.),px)*.0);return c*.5;}
 // The city from above, with somebody on every corner.
 vec3 c=vec3(.012,.026,.040);vec2 q=p*6.+vec2(t*.02,w*9.),i=floor(q),f=abs(fract(q)-.5);float r=step(.42,max(f.x,f.y));c=mix(c,vec3(.03,.075,.10)*(1.+fH(i)),1.-r);c=mix(c,vec3(.02,.12,.22),step(abs(p.y+.24+.05*sin(p.x*5.)),.045));vec2 z=fract(q*1.)-.5;float n=fH(i+4.);if(n>.72){vec2 e=fract(q)-vec2(.46,.5+.42*sin(t*.12+n*40.));c+=(n>.92?vec3(1.4,.25,.15):vec3(.2,1.1,1.3))*exp(-dot(e,e)*260.);}float s=length(p);c+=vec3(.05,.35,.35)*(1.-smoothstep(.002,.002+px*2.,abs(s-.32)))+vec3(.05,.35,.35)*(1.-smoothstep(.001,.001+px*2.,min(abs(p.x),abs(p.y))))*step(s,.32)*.5;return c;
}
// What offices look at. u from 0 to 1 to the right and downwards.
vec3 office(float k,vec2 p,vec2 s,float w,float t){
 float a=s.x/s.y;vec2 u=vec2(p.x/a+.5,.5-p.y);float px=max(fwidth(u.x),fwidth(u.y));
 if(k<7.5){vec3 c=vec3(.020,.032,.050);c+=vec3(.05,.12,.16)*step(u.y,.10);c+=vec3(.7)*fT(vec2(u.x*60.-2.,u.y*10.),w,20.)*step(u.y,.10);vec2 q;
  q=(u-vec2(.04,.18))/vec2(.42,.74);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){c+=.010+.014*step(.96,fract(q.y*5.));float i=floor(q.x*7.),h=.25+.6*fH(vec2(i,floor(w*40.)))+.05*sin(t*.25+i*1.7);c=mix(c,fP(fract(i*.21+w))*.75,step(1.-h,q.y)*smoothstep(.14,.16,fract(q.x*7.))*(1.-smoothstep(.84,.86,fract(q.x*7.))));}
  q=(u-vec2(.51,.18))/vec2(.45,.36);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float y=.75-.5*q.x-.10*sin(q.x*9.+w*20.+t*.10)-.05*sin(q.x*23.+w*9.);c+=.010+.014*step(.94,fract(q.y*4.));c=mix(c,vec3(.05,.30,.36),step(y,q.y)*.55);c=mix(c,vec3(.3,1.,1.1),1.-smoothstep(.012,.030+px*2.,abs(q.y-y)));}
  q=(u-vec2(.62,.77))*vec2(a,1.);float r=length(q),an=fract(atan(q.x,q.y)/6.28318+.5);if(r<.15&&r>.085)c=fP(an<.34+.2*w?.1:an<.72?.3:.7)*.75;c+=vec3(.55)*fT(vec2((u.x-.76)*48.,(u.y-.62)*14.),w+5.,10.)*step(.76,u.x)*step(.62,u.y)*step(u.y,.92);return c*1.15;}
 if(k<8.5){vec3 c=vec3(.88,.90,.89);vec2 q=vec2(u.x*8.,u.y*17.),i=floor(q);if(i.y<1.)c=vec3(.10,.40,.24);else{if(i.y<2.||i.x<1.)c*=.88;float n=fH(i+floor(w*50.));if(n>.80)c=mix(c,fP(fract(n*9.)),.45);c=mix(c,vec3(.10,.12,.14),step(.22,n)*step(.12,fract(q.x))*step(fract(q.x),.25+n*.6)*step(.34,fract(q.y))*step(fract(q.y),.68)*.8);c*=1.-.22*max(1.-smoothstep(0.,.03+px*8.,fract(q.x)),1.-smoothstep(0.,.06+px*17.,fract(q.y)));}return c*.55;}
 if(k<9.5){vec3 c=vec3(.016,.020,.028);if(u.x<.13)return c+vec3(.03)+vec3(.10)*fT(vec2(u.x*46.-1.,u.y*22.),w,4.);float y=u.y*24.+t*.12+w*70.,r=floor(y),in0=floor(fH(vec2(r,4.))*4.)*2.,x=(u.x-.17)*58.-in0;c+=fT(vec2(x,y),2.,34.)*fP(fract(fH(vec2(floor(x/4.),r))*1.7+.1))*.85;return c;}
 if(k<10.5){vec3 c=vec3(.90,.91,.92);if(u.y<.09)return vec3(.10,.24,.42)*.7;if(u.x<.34){vec2 q=vec2(u.x*44.-3.5,(u.y-.09)*26.);float e=floor((u.y-.09)*6.5);if(e==floor(w*5.))c=vec3(.66,.80,.92);c=mix(c,vec3(.12),fT(q,w+e,9.)*step(fract((u.y-.09)*6.5),.62)*.75);c*=1.-.15*step(.96,fract((u.y-.09)*6.5));vec2 d=vec2((u.x-.035)*a,fract((u.y-.09)*6.5)/6.5-.07);if(length(d)<.026)c=fP(fH(vec2(e,w)));}
  else{if(u.x<.343)return vec3(.35);c=vec3(.95);c=mix(c,vec3(.10),fT(vec2((u.x-.38)*60.,(u.y-.14)*22.),w+8.,34.)*step(.14,u.y)*step(u.y,.86)*.8);}return c*.55;}
 if(k<11.5){ // machines in a rack; their lamps breathe
  vec2 q=vec2((p.x+a*.5)*s.y,(p.y+.5)*s.y);float r=floor(q.y/.055),n=fH(vec2(r,floor(w*30.)));vec2 f=vec2(q.x,fract(q.y/.055)*.055);vec3 c=vec3(.020,.022,.026)*(n>.7?1.8:1.);c*=.4+.6*smoothstep(.002,.005,min(f.y,.055-f.y));c*=1.-.6*step(.5,fract(q.x/.012))*step(.30,u.x)*step(u.x,.86)*step(.014,f.y)*step(f.y,.041);
  for(int j=0;j<4;j++){float g=float(j),l=length(f-vec2(.045+g*.026,.0275)),v=fH(vec2(r*3.+g,w*9.));c+=(v<.60?vec3(.1,1.2,.5):v<.85?vec3(.2,.6,1.5):vec3(1.3,.7,.1))*(.45+.45*sin(t*(.35+v)+v*40.))*exp(-l*l/.00003);}return c;}
 if(k>13.5)return lesson(k,p,u,a,w,t);
 if(k>12.5){ // a clock that is right (w 0), or somewhere else
  vec3 c=vec3(.90,.87,.78);float r=length(p),an=atan(p.x,p.y)/6.28318;if(r>.47)return vec3(.05,.04,.03);c*=1.-.25*smoothstep(.40,.47,r);float m=abs(fract(an*60.+.5)-.5)/60.*6.28318*r,h=abs(fract(an*12.+.5)-.5)/12.*6.28318*r;c=mix(c,vec3(.06),max(step(h,.010)*step(.34,r)*step(r,.43),step(m,.003)*step(.41,r)*step(r,.43)));float e=mod(fH0+floor(w*24.)+w*.7,12.);
  vec2 a1=vec2(sin(e*.5235988),cos(e*.5235988)),a2=vec2(sin(e*6.2831853),cos(e*6.2831853));c=mix(c,vec3(.05),1.-smoothstep(.014,.020,fD(p,-a1*.05,a1*.24)));c=mix(c,vec3(.05),1.-smoothstep(.008,.014,fD(p,-a2*.06,a2*.37)));c=mix(c,vec3(.5,.32,.1),1.-smoothstep(.022,.028,r));return c*.5;}
 // Coloured papers with ideas.
 vec3 c=vec3(.84,.83,.80);for(int j=0;j<2;j++){float g=float(j);vec2 q=vec2(u.x*a,u.y)*(4.2-g*.6)+g*.43,i=floor(q);float n=fH(i+floor(w*20.)+g*7.);if(n>.34){float r=(n-.6)*.5;vec2 f=fract(q)-.5+(vec2(fH(i+3.),fH(i+5.))-.5)*.22;f=mat2(cos(r),-sin(r),sin(r),cos(r))*f;float m=max(abs(f.x),abs(f.y));if(m<.36){vec3 o=fP(fract(n*7.));c=mix(vec3(1.),o,.55)*(.92+.08*f.y);c=mix(c,vec3(.12),fT(vec2((f.x+.28)*14.,(f.y+.26)*8.),n,7.)*step(-.26,f.y)*step(f.y,.26)*.75);}else if(m<.40)c*=.80;}}
 return c*.46;
}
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
 if(k>6.5)return office(k,p,s,w,t);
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
export function filmMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    s.uniforms.fT0 = U.time;
    s.uniforms.fH0 = U.hour;
    s.vertexShader =
      'varying vec4 fV;varying vec2 fW;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 fV=vec4(0.,0.,1.,1.);fW=vec2(0.);
 #if defined(USE_INSTANCING)&&defined(USE_INSTANCING_COLOR)
 {vec2 z=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)),k=pow(clamp(instanceColor.rg,0.,1.),vec2(1./2.2));fV=vec4(position.x*z.x/z.y,position.y,z);fW=vec2(floor(k.r*${FILMS.length}.),k.g);}
 #endif`,
      );
    s.fragmentShader =
      'varying vec4 fV;varying vec2 fW;uniform float fT0;\n' +
      FILM +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '{totalEmissiveRadiance+=film(fW.x+.01,fV.xy,fV.zw,fW.y,mod(fT0,5000.));diffuseColor.rgb=vec3(.03);}',
      );
  };
  m.customProgramCacheKey = () => 'film';
  return m;
}
