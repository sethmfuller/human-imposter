// Aquariums: the glass of a tank is one flat pane, and the sea behind it is worked out along the line of sight, like the rooms behind the windows upstairs.
// pane() is pure and tested in tests/; aquaMaterial() draws tanks, tanks overhead and columns of jellyfish.
import * as THREE from '../vendor/three/three.module.min.js';

// What an instance of the pane shows is told by its colour: red picks the view, green the mood of the water, blue where in the endless reef it looks.
export const VIEW = { reef: 0, above: 0.5, jelly: 1 };
export const pane = (view, mood = 0, place = 0) => {
  const q = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  return (q(VIEW[view]) << 16) | (q(mood) << 8) | q(place);
};

const SEA = `
float aH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float aN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(aH(i),aH(i+vec2(1.,0.)),f.x),mix(aH(i+vec2(0.,1.)),aH(i+1.),f.x),f.y);}
float caustic(vec2 p,float t){vec2 w=vec2(aN(p*1.3+t*.22),aN(p*1.3-t*.19+7.));float a=abs(sin(p.x*2.6+w.x*5.+t*.5)+sin(p.y*2.9+w.y*5.-t*.4));return pow(clamp(1.-a*.55,0.,1.),4.);}
// The colour of the water: depth d behind the glass, height y from 0 to 1.
vec3 water(float d,float y,float m){vec3 a=mix(vec3(.004,.045,.105),vec3(.020,.018,.085),m),b=mix(vec3(.030,.30,.42),vec3(.10,.12,.46),m);return mix(a,b,pow(clamp(y,0.,1.),1.5))*exp(-d*.05);}
vec3 dye(float h){return h<.22?vec3(1.,.36,.05):h<.40?vec3(1.,.78,.08):h<.55?vec3(.10,.42,1.):h<.70?vec3(.95,.20,.42):h<.85?vec3(.55,.92,.86):vec3(.62,.34,.95);}
// A fish of length one, swimming towards +x. Returns its colour, and how much of the pixel it covers.
vec4 fish(vec2 p,float h,float t,float px){
 p.y+=sin(p.x*5.-t*7.)*.035*smoothstep(.25,-.5,p.x);float tall=.17+.13*fract(h*7.);
 float x=(p.x-.08)/.40,body=abs(p.y)-tall*sqrt(max(0.,1.-x*x))*(1.-.35*smoothstep(-.1,-1.,x));if(abs(x)>1.)body=.05+abs(x)-1.;
 float q=clamp((-p.x-.22)/.26,0.,1.),tail=max(abs(p.y)-.03-q*.17,max(p.x+.22,-p.x-.48));
 float fin=max(abs(p.x+.02+(abs(p.y)-tall)*.7)-.13,abs(p.y)-tall-.07);
 float d=min(body,min(tail,fin)),a=1.-smoothstep(-px,px,d);vec3 c=dye(h);float s=fract(h*13.);
 float shade=.55+.45*smoothstep(-tall,tall,p.y);vec3 mark=s<.4?vec3(1.):s<.7?vec3(.03,.03,.06):c*.45;
 float band=smoothstep(.55,.75,sin(p.x*(s<.5?17.:9.)+1.2));c=mix(c,mark,band*step(body,.01));if(body>.0)c*=.8;
 float e=length(p-vec2(.33,tall*.22));c=mix(c,vec3(1.),1.-smoothstep(.040,.040+px,e));c=mix(c,vec3(.01),1.-smoothstep(.022,.022+px,e));
 return vec4(c*shade,a);
}
// Straight ahead: rocks, weed and coral on the sand, fish at five distances, a shoal and one very large shadow at the back.
vec3 reef(vec2 p,vec2 d,vec2 s,float m,float id,float t){
 float H=max(s.y,1.6),D=7.;vec3 col;float fl=-.05;
 vec2 b=p+d*D;float y=b.y/H;col=water(D,y*.7+.2,m);
 // Light falls in shafts from the surface.
 float r=aN(vec2((b.x+b.y*.45)*1.1+id*9.,t*.10))*aN(vec2((b.x+b.y*.45)*2.7-3.,t*.16+4.));col+=vec3(.05,.20,.24)*r*r*clamp(y+.4,0.,1.4)*2.2;
 vec2 w=p+d*6.2;float wx=mod(w.x+t*.22+id*40.,26.)-13.,wy=w.y-H*.62-sin(t*.13)*.3;float whale=length(vec2(wx*.42,(wy+wx*wx*.018)*1.9))-.75;whale=min(whale,max(abs(wy-.05*wx-.02)-.05-max(0.,-wx-1.6)*.40,max(wx+1.6,-wx-2.7)));col=mix(col,water(6.,.05,m)*.7,(1.-smoothstep(-.05,.12,whale))*.75);
 for(int i=0;i<3;i++){float z=5.2-float(i)*1.35;vec2 q=p+d*z;float n=aN(vec2(q.x*.55+float(i)*17.+id*31.,2.))*.9+aN(vec2(q.x*1.9+float(i)*5.+id*31.,5.))*.32,top=H*(.08+n*(.34-float(i)*.05));
  float k=1.-smoothstep(-.03,.03,q.y-top);vec3 c=mix(water(z,.12,m),vec3(.05,.10,.11)*(.4+.9*aN(q*5.)),.25+float(i)*.18);c+=vec3(.03,.10,.11)*smoothstep(.35,0.,top-q.y)*.8;col=mix(col,c,k);}
 if(d.y<-.001){float z=(fl-p.y)/d.y;if(z<4.6&&z>0.){vec2 g=vec2(p.x+d.x*z,z);vec3 c=vec3(.62,.52,.36)*(.55+.5*aN(g*9.)*aN(g*2.))+vec3(.35,.45,.42)*caustic(g*1.4+id*9.,t);col=mix(c*mix(vec3(.35,.75,.85),vec3(1.),exp(-z*.8))*.62,water(z,.25,m),clamp(z*.17,0.,.85));}}
 for(int i=0;i<7;i++){float z=3.9-float(i)*.56;vec2 q=p+d*z;float f=exp(-z*.26),px=.006+z*.0022;vec3 far=water(z,q.y/H*.7+.15,m);
  // Weed sways, coral stands: both grow in cells along the glass.
  float cw=.62+.2*float(i-i/2*2),cx=floor(q.x/cw),h=aH(vec2(cx+id*97.,float(i)*3.1));
  if(h>.42){float u=(fract(q.x/cw)-.5)*cw,tall=H*(.22+.42*fract(h*9.));if(fract(h*5.)>.46){float sw=sin(q.y*2.4-t*.9+h*20.)*.07*q.y;for(int k=0;k<3;k++){float o=(float(k)-1.)*.11,a=abs(u-o-sw*(1.+.3*float(k)))-.030*(1.-q.y/(tall*(1.-.2*float(k))));if(q.y<tall*(1.-.2*float(k)))col=mix(col,mix(far,mix(vec3(.06,.26,.10),vec3(.30,.50,.12),clamp(q.y/tall,0.,1.)),f),1.-smoothstep(-px,px,a));}}
   else{vec3 c=dye(fract(h*31.))*.62;float g=1e3;for(int k=0;k<4;k++){float a=float(k)*1.9+h*30.;g=min(g,length(q*vec2(1.,1.)-vec2((cx+.5)*cw+cos(a)*.11,.10+float(k)*.085))-.085-.02*sin(q.x*70.)*sin(q.y*70.));}col=mix(col,mix(far,c*(.45+.8*aN(q*22.)),f),1.-smoothstep(-px,px,g));}}
  float dir=i-i/2*2==0?1.:-1.,sp=.16+.11*aH(vec2(float(i),id*7.)),L=2.3;float x=q.x*dir-t*sp+float(i)*1.7,c=floor(x/L),k=aH(vec2(c+3.,float(i)*7.+id*50.)),k2=fract(k*17.);
  if(k<.80){float len=.26+.34*k2*k2+(i<2?.12:0.);vec2 o=vec2((fract(x/L)-.5)*L,q.y-H*(.24+.62*fract(k*7.))-sin(t*.45+k*40.)*.09)/len;if(abs(o.x)<.7&&abs(o.y)<.6){vec4 a=fish(o,fract(k*29.),t*(.8+k),px/len);col=mix(col,mix(far,a.rgb*.80,f),a.a);}}}
 // A shoal of small silver ones turns as one.
 {float z=2.1;vec2 q=p+d*z;q.x-=t*.34;q.y-=H*.70+sin(q.x*.7+t*.2)*.22;vec2 g=q/vec2(.23,.105);g.x+=floor(g.y)*.5;vec2 c=floor(g);float k=aH(c+id*13.),n=smoothstep(.45,.75,aN(vec2(c.x*.16,id*20.)));if(abs(q.y)<.34*n&&k>.30){vec2 o=(fract(g)-.5+(k-.5)*.3)*vec2(.23,.105);float a=max(length(o*vec2(1.,3.4))-.066,0.)-.002;a=min(a,max(abs(o.y)-(-o.x-.05)*.7,abs(o.x+.075)-.025));col=mix(col,mix(vec3(.55,.80,.85),vec3(.10,.30,.36),smoothstep(.012,-.012,o.y)),(1.-smoothstep(-.003,.006,a))*.85);}}
 // Bubbles.
 {vec2 q=p+d*.5;float cx=floor(q.x/.9),h=aH(vec2(cx,id*61.));if(h>.72)for(int k=0;k<4;k++){float y1=fract(t*.13+h*9.+float(k)*.27)*H*1.1;float e=length(q-vec2((cx+.5)*.9+sin(y1*6.+h*9.)*.04,y1))-(.010+.012*fract(h*(5.+float(k))));col+=vec3(.35,.60,.65)*(1.-smoothstep(0.,.006,abs(e)));}}
 return col;
}
// Overhead: the surface with its light, and fish and rays from below.
vec3 above(vec2 p,vec2 d,vec2 s,float m,float id,float t){
 vec2 b=p+d*3.2;vec3 col=mix(vec3(.02,.26,.38),vec3(.10,.62,.72),aN(b*.5+t*.05))+vec3(.55,.90,.85)*(caustic(b*.8,t)+.6*caustic(b*1.7+3.,t*1.3));col=mix(col,water(3.,.8,m)*1.4,.35);
 for(int i=0;i<5;i++){float z=2.6-float(i)*.5;vec2 q=p+d*z;if(i-i/2*2==1)q.y=-q.y;float L=i==2?7.:2.6,y=q.y-t*(i==2?.30:.22+.05*float(i)),c=floor(y/L),w=i==2?3.2:1.3,cx=floor(q.x/w),h=aH(vec2(c+cx*7.,float(i)*3.+id*40.));vec2 o=vec2((fract(q.x/w)-.5)*w+(h-.5)*w*.4,(fract(y/L)-.5)*L);
  if(i==2){o/=1.05;float f=1.+.16*sin(t*1.5+h*9.);o.x/=f;float ray=abs(o.x)*.95+abs(o.y+abs(o.x)*.35)-.62;ray=min(ray,max(abs(o.x)-.022,abs(o.y+.85)-.55));ray=min(ray,max(abs(abs(o.x)-.13)-.05,abs(o.y-.50)-.14));vec3 c=mix(vec3(.70,.74,.72),vec3(.50,.60,.62),smoothstep(.0,.5,abs(o.x)));c=mix(c,vec3(.16,.24,.27),(1.-smoothstep(.006,.02,abs(abs(o.x)-.10)))*step(abs(o.y-.12),.13)*step(.5,fract(o.y*18.)));c=mix(c,vec3(.12,.14,.15),1.-smoothstep(.0,.015,length(vec2(o.x*.5,o.y-.34))-.028));if(h>.25)col=mix(col,c*.62,1.-smoothstep(-.015,.015,ray));}
  else if(h>.35){o/=.50;o.x+=sin(o.y*5.+t*6.+h*20.)*.04*smoothstep(.3,-.5,o.y);float e=length(vec2(o.x*(3.8+h*2.),o.y-.05))-.42;e=min(e,max(abs(o.x)-.02-max(0.,-o.y-.34)*.35,abs(o.y+.45)-.12));e=min(e,max(abs(o.x)-.20+abs(o.y-.10)*1.4,abs(o.y-.08)-.10));col=mix(col,mix(dye(fract(h*29.))*.45,vec3(.02,.12,.16),.45),1.-smoothstep(-.03,.03,e));}}
 return col;
}
// A column of jellyfish. p is where the line of sight meets a sheet through the middle, x across and y up in metres; k is how far the glass reaches there.
vec3 jelly(vec2 p,vec2 d,float R,float H,float id,float t){
 vec3 g=.5+.5*cos(vec3(0.,2.1,4.2)+t*.10+id*20.);vec3 col=mix(vec3(.010,.012,.055),vec3(.03,.05,.20)+g*vec3(.05,.03,.10),clamp(p.y/H,0.,1.));
 for(int i=0;i<5;i++){float z=.42-float(i)*.21;vec2 q=p-d*z;float h=aH(vec2(float(i),id*77.)),sc=R*(.24+.16*h),span=H+1.6,y=mod(t*(.045+.03*h)+h*9.+float(i)*.23*span,span)-.8;vec2 o=(q-vec2((h-.5)*R*.95+sin(t*.2+h*30.)*R*.12,y))/sc;
  float beat=sin(t*1.5+h*30.),w=1.+.14*beat;o.x/=w;o.y*=w;float bell=length(o*vec2(1.,o.y>0.?1.15:1.6))-1.,cup=max(bell,-.22-o.y+.07*cos(o.x*16.));vec3 c=.5+.5*cos(vec3(0.,1.7,3.4)+h*17.+t*.06);c=c*.75+vec3(.20,.12,.25);
  float a=1.-smoothstep(-.04,.04,cup);col+=c*a*(.16+.62*smoothstep(-.45,0.,bell)+.35*(1.-smoothstep(.0,.35,length(o*vec2(1.,1.3)-vec2(0.,.25)))));
  if(o.y<-.1&&o.y>-4.6){float f=smoothstep(-4.6,-.6,o.y);for(int k=0;k<6;k++){float x=(float(k)-2.5)*.29,sw=sin(o.y*1.7+t*1.4+float(k)*.7+h*9.)*.16*(-o.y*.5);col+=c*.40*f*(1.-smoothstep(.0,k==2||k==3?.12:.035,abs(o.x-x*(1.+.1*o.y)-sw)));}}}
 return col;
}
`;

// Panes ('pane' geometry) for reef and above, 'cyl' for jellyfish. Opaque: nothing is sorted, and the picture's alpha stays alone.
export function aquaMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0, envMapIntensity: 0.7 });
  m.userData.probe = 0.35;
  m.onBeforeCompile = (s) => {
    s.uniforms.aT = U.time;
    s.vertexShader =
      'varying vec3 aP,aV,aC,aK;varying vec2 aS;varying vec2 aE;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 aP=vec3(0.);aV=vec3(0.,0.,-1.);aS=vec2(1.);aC=vec3(0.);aK=vec3(0.);aE=vec2(0.,1.);
 #ifdef USE_INSTANCING
 {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz,d=wp-cameraPosition;
  aV=vec3(dot(d,instanceMatrix[0].xyz)/sc.x,dot(d,instanceMatrix[1].xyz)/sc.y,dot(d,instanceMatrix[2].xyz)/sc.z);aS=sc.xy;aP=vec3((position.xy+.5)*sc.xy,position.z*sc.z);aK=vec3(position.x*sc.x,0.,position.z*sc.z);
  vec2 e=(modelMatrix*instanceMatrix[3]).xz-cameraPosition.xz;aE=normalize(vec2(dot(vec3(e.x,0.,e.y),instanceMatrix[0].xyz)/sc.x,dot(vec3(e.x,0.,e.y),instanceMatrix[2].xyz)/sc.z));}
 #endif
 #ifdef USE_INSTANCING_COLOR
 aC=pow(clamp(instanceColor,0.,1.),vec3(1./2.2));
 #endif`,
      );
    s.fragmentShader =
      'varying vec3 aP,aV,aC,aK;varying vec2 aS;varying vec2 aE;uniform float aT;\n' +
      SEA +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `{
  vec3 sea,v=normalize(aV);float t=mod(aT,5000.);
  if(aC.r>.8){vec2 f=normalize(aE),r=vec2(-f.y,f.x);float R=aS.x*.5,go=max(dot(v.xz,f),.12),k=-dot(aK.xz,f)/go;vec3 q=vec3(aK.x,aP.y,aK.z)+v*k;vec2 d=vec2(dot(v.xz,r),v.y)/go;sea=jelly(vec2(dot(q.xz,r),q.y),d*-1.,R,aS.y,aC.b,t);float rim=abs(dot(aK.xz,r))/R;sea*=1.-.55*pow(rim,6.);sea+=vec3(.03,.06,.12)*pow(rim,10.);}
  else{vec2 d=v.xy/max(-v.z,.22);sea=aC.r>.25?above(aP.xy+aC.b*300.,d,aS,aC.g,aC.b,t):reef(vec2(aP.x+aC.b*300.,aP.y),d,aS,aC.g,aC.b,t);vec2 e=min(aP.xy,aS-aP.xy);sea*=.55+.45*smoothstep(0.,.22,min(e.x,e.y));}
  totalEmissiveRadiance+=sea*1.35;diffuseColor.rgb=vec3(.006,.010,.012);}`,
      );
  };
  m.customProgramCacheKey = () => 'aqua';
  return m;
}
