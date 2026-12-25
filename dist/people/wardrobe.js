// What modelled residents wear at work and on their days off.
// Uniforms are cut in the shader: every point of the body knows where it is on the standing figure (vRest), so seams, pockets, buttons and stripes are
// drawn there, sharp at any distance. What sticks out (hats, badges, belts, glasses) is geometry that hangs on a bone.
import * as THREE from '../vendor/three/three.module.min.js';
import {merge,limb,at as M,SPH,CYL,BOX} from '../vehicles/models.js';

// The order is the number in the shader (uKit); 0 is everyday clothes.
export const KITS=['','police','chef','med','doctor','apron','hivis','mech','suit','red','fire','sport','patient','parka'];
export const kitOf=n=>Math.max(0,KITS.indexOf(n));
// On days off: the pattern of the shirt (uPrint; 0 keeps the flowers) and something to put on.
export const PRINTS=['flowers','plain','stripes','check','dots','pinstripes'];
export const EXTRAS=['glasses','shades','cap','sunhat','beanie','phones','camera'];
// Always the same for the same person: `seed` is anything from 0 to 100.
export function casual(seed){const a=seed*17.31%1,b=seed*5.77%1,c=seed*29.9%1;return{print:a<.34?0:1+Math.floor((a-.34)/.66*(PRINTS.length-1)*.9999),extra:b<.42?EXTRAS[Math.floor(c*EXTRAS.length*.9999)]:null}}

// ---------- Cut and sewn in the shader ----------
const n4=v=>v.toFixed(4);
// Where the clothes of a design end: its waist, the top of its shoes, its elbow and wrist, and which points belong to an arm.
export function tailor(T){
 const[ex,ey]=T.side.lowerarm,[hx,hy]=T.side.hand,dx=hx-ex,dy=hy-ey,l=dx*dx+dy*dy,fem=T.file==='sara';
 return{fem,define:`
const float WAIST=${fem?'.5660':'.5520'},SHOE=${fem?'.0700':'.0980'},FEM=${fem?'1.':'0.'};
float armOf(float ax,float y){return step(.300,y)*${fem?'step(.085+(.57-y)*.35,ax)':'step(.1150,ax)'};}
float along(float ax,float y){return dot(vec2(ax-${n4(ex)},y-${n4(ey)}),vec2(${n4(dx/l)},${n4(dy/l)}));}
`}}
export const VERTEX=`
 // Sleeves and trouser legs lie over the skin.
 if(uKit>.5&&position.y>SHOE&&position.y<.78){ float a=armOf(abs(position.x),position.y);transformed+=normal*(uKit>12.5&&position.y>.44?.0125:.0042)*(1.-a*smoothstep(.86,.95,along(abs(position.x),position.y))); }
`;
export const FRAGMENT=`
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
export const FINE=`
 { vec3 r=vRest*vec3(1.,1.,1.);float w=max(length(dFdx(r)),length(dFdy(r))),wide=gSkin>.5?640.:1150.,fade=1.-smoothstep(.10,.34,w*wide/6.2832);
   if(fade>0.&&gEye<.5){ float h;if(gSkin>.5)h=(sin(r.x*640.+sin(r.y*410.)*2.)*sin(r.y*610.+sin(r.z*380.)*2.)*sin(r.z*570.+1.3))*.00016;else h=(sin((r.x+r.z*.7)*1150.)*sin(r.y*1150.))*.00009;
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1);h*=fade*1.8;
     normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*R1+dFdy(h)*R2)); } }
`;

// ---------- What sticks out ----------
// Measured on the standing figure, like the joints in resident.js: 1 is the height of a body, faces look to +z. The skull reaches y=.95 and is .083 wide each way.
const S=(x,y,z,a,b,c,col,rx=0,ry=0,rz=0)=>({g:SPH,m:M(x,y,z,a,b,c,rx,ry,rz),c:col}),C=(x,y,z,a,b,c,col,rx=0,ry=0,rz=0)=>({g:CYL,m:M(x,y,z,a,b,c,rx,ry,rz),c:col}),B=(x,y,z,a,b,c,col,rx=0,ry=0,rz=0)=>({g:BOX,m:M(x,y,z,a,b,c,rx,ry,rz),c:col});
const dome=(rows,c,seg=28)=>({g:limb(rows,seg),c}),ring=(x,y,z,r,w,c,rx=0,ry=0,rz=0,arc=Math.PI*2)=>({g:new THREE.TorusGeometry(r,w,8,28,arc),m:M(x,y,z,1,1,1,rx,ry,rz),c});
// A visor or brim: part of a flat ring round the head, drooping towards its edge.
function brim(y,rx,rz,cz,out,a0,a1,c,droop=.012,thick=.0035){
 const n=26,p=[],idx=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,e=Math.sin(Math.PI*i/n),o=a1-a0>6?out:out*Math.pow(Math.max(0,e),.55),s=Math.sin(a),q=Math.cos(a);for(const[k,h]of[[0,0],[o,-droop*(o/out)],[o,-droop*(o/out)-thick],[0,-thick]])p.push((rx+k)*s,y+h,cz+(rz+k)*q)}
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,a+4,b,b,a+4,b+4)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(idx);const f=g.toNonIndexed();f.computeVertexNormals();return{g:f,c}}
const FRONT=[-1.15,1.15],ALL=[0,Math.PI*2],Z0=.012;
const HATS={
 police:()=>[dome([[.924,.085,.090,Z0],[.950,.086,.091,Z0]],0x0c1120),dome([[.950,.086,.091,Z0],[.962,.108,.112,Z0+.004],[.974,.112,.116,Z0+.004],[.986,.085,.090,Z0],[.989,.02,.02,Z0]],0x16203a),brim(.930,.084,.089,Z0,.040,...FRONT,0x07080b,.020),ring(0,.934,Z0,.0885,.0022,0xc79a35,Math.PI/2),S(0,.965,.123,.024,.028,.008,0xe0b444),S(0,.965,.127,.010,.012,.006,0xf4f2ea)],
 chef:()=>[dome([[.924,.084,.089,Z0],[.985,.086,.090,Z0]],0xf6f5f0),...Array.from({length:11},(_,i)=>{const a=i/11*Math.PI*2;return S(Math.sin(a)*.062,1.012,Z0+Math.cos(a)*.064,.075,.066,.075,0xfaf9f5)}),S(0,1.030,Z0,.13,.060,.13,0xfaf9f5)],
 med:()=>[dome([[.922,.085,.090,Z0],[.950,.084,.089,Z0-.004],[.972,.066,.070,Z0-.008],[.982,.02,.02,Z0-.008]],0x3f8f94),dome([[.922,.0865,.0915,Z0],[.932,.0865,.0915,Z0]],0x2c6a70)],
 doctor:()=>[ring(0,.934,Z0,.088,.0045,0x23262a,Math.PI/2),C(0,.950,.108,.046,.006,.046,0xe9edf0,Math.PI/2-.25),C(0,.950,.1115,.010,.004,.010,0x15171a,Math.PI/2-.25)],
 apron:c=>[dome([[.924,.085,.090,Z0],[.945,.086,.091,Z0],[.966,.074,.078,Z0-.002],[.978,.044,.046,Z0-.004],[.981,.01,.01,Z0-.004]],c),brim(.930,.084,.089,Z0,.048,...FRONT,c,.016),S(0,.981,Z0-.004,.012,.008,.012,0xf0ead8)],
 hivis:()=>[dome([[.924,.090,.096,Z0],[.950,.090,.096,Z0],[.975,.074,.080,Z0],[.991,.042,.046,Z0],[.996,.01,.01,Z0]],0xf0bc14),brim(.928,.089,.095,Z0,.016,...ALL,0xf0bc14,.006),brim(.929,.089,.095,Z0,.030,...FRONT,0xf0bc14,.010),...[-1,0,1].map(k=>({g:new THREE.TorusGeometry(.078,.006,6,20,Math.PI),m:M(k*.022,.920,Z0,1,1-Math.abs(k)*.05,1.14,0,Math.PI/2),c:0xf0bc14})),B(0,.948,.108,.028,.018,.004,0xf4f2ea,-.2)],
 mech:()=>[dome([[.924,.085,.090,Z0],[.945,.086,.091,Z0],[.966,.074,.078,Z0-.002],[.978,.044,.046,Z0-.004],[.981,.01,.01,Z0-.004]],0x26405c),brim(.930,.084,.089,Z0,.052,Math.PI-1.15,Math.PI+1.15,0x1b2f45,.014),B(0,.945,.103,.040,.018,.003,0xd8552a,-.12)],
 red:()=>[dome([[.932,.074,.078,Z0],[.975,.070,.074,Z0],[.979,.05,.05,Z0]],0x8c1f2a),ring(0,.938,Z0,.0765,.003,0xd9ac3f,Math.PI/2),ring(0,.972,Z0,.0722,.0025,0xd9ac3f,Math.PI/2),S(0,.984,Z0,.014,.014,.014,0xd9ac3f)],
 fire:()=>[dome([[.924,.090,.096,Z0],[.950,.088,.094,Z0],[.978,.066,.074,Z0],[.994,.030,.036,Z0],[.997,.01,.01,Z0]],0x9c1c16),brim(.930,.089,.095,Z0,.022,...ALL,0x9c1c16,.010),brim(.929,.089,.095,Z0,.055,Math.PI-1.3,Math.PI+1.3,0x9c1c16,.026),{g:new THREE.TorusGeometry(.082,.008,6,20,Math.PI),m:M(0,.918,Z0,1,1,1.12,0,Math.PI/2),c:0x7d140f},B(0,.968,.106,.040,.048,.004,0xe0b444,-.28),B(0,.968,.1085,.026,.006,.004,0x7d140f,-.28),B(0,.968,.1085,.006,.030,.004,0x7d140f,-.28)],
 sport:()=>[dome([[.916,.0865,.0935,Z0],[.920,.0885,.0955,Z0],[.936,.0885,.0955,Z0],[.940,.0865,.0935,Z0]],0xf4f3ee),dome([[.925,.0890,.0960,Z0],[.931,.0890,.0960,Z0]],0xd8432f)],
 cap:c=>[dome([[.924,.085,.090,Z0],[.945,.086,.091,Z0],[.966,.074,.078,Z0-.002],[.978,.044,.046,Z0-.004],[.981,.01,.01,Z0-.004]],c),brim(.930,.084,.089,Z0,.052,...FRONT,c,.016),S(0,.981,Z0-.004,.012,.008,.012,0xf0ead8),S(0,.950,.102,.030,.020,.006,0xf0ead8)],
 sunhat:c=>[dome([[.926,.085,.090,Z0],[.965,.076,.081,Z0],[.984,.058,.062,Z0],[.988,.02,.02,Z0]],0xdcc48a),dome([[.929,.0862,.0912,Z0],[.944,.0830,.0880,Z0]],c),brim(.930,.084,.089,Z0,.070,...ALL,0xdcc48a,.018)],
 beanie:c=>[dome([[.915,.087,.093,Z0],[.920,.091,.097,Z0],[.938,.091,.097,Z0],[.942,.087,.093,Z0]],c),dome([[.938,.086,.092,Z0],[.962,.078,.083,Z0],[.982,.050,.054,Z0],[.990,.01,.01,Z0]],c),S(0,1.000,Z0,.040,.036,.040,0xf0ead8)],
 parka:c=>[...HATS.beanie(c),...[-1,1].map(k=>S(k*.082,.905,Z0,.030,.050,.052,c))],
 phones:c=>[{g:new THREE.TorusGeometry(.094,.0055,8,28,Math.PI),m:M(0,.868,-.012,1,1.0,1),c:0x1d2024},...[-1,1].flatMap(k=>[C(k*.093,.868,-.012,.052,.022,.052,0x1d2024,0,0,Math.PI/2),C(k*.106,.868,-.012,.040,.006,.040,c,0,0,Math.PI/2)])],
 glasses:(c,f)=>[...[-1,1].flatMap(k=>[ring(k*.0475,f?.878:.8855,.104,.0335,.0032,0x17191c,0,k*.30),B(k*.0855,.888,.040,.0035,.005,.100,0x17191c,0,-k*.06)]),B(0,f?.882:.890,.111,.026,.0045,.004,0x17191c)],
 shades:(c,f)=>[...[-1,1].flatMap(k=>[C(k*.0475,f?.878:.8855,.106,.072,.006,.066,0x07090c,Math.PI/2,0,-k*.30),B(k*.0855,.888,.040,.0035,.006,.100,0x07090c,0,-k*.06)]),B(0,f?.888:.896,.112,.030,.006,.004,0x07090c)]
};
const CHEST={ // on spine_03; the shirt is at about z=.05 there
 parka:c=>[{g:new THREE.TorusGeometry(.050,.017,10,26),m:M(0,.742,-.004,1.05,1,1.0,Math.PI/2+.16),c},{g:new THREE.TorusGeometry(.052,.013,10,26),m:M(0,.726,.006,1.08,1,1.05,Math.PI/2+.22),c},B(.026,.672,.066,.032,.105,.014,c,-.10,0,.10),B(.026,.624,.072,.032,.010,.015,0xe8e2d6,-.10,0,.10)],
 police:()=>[S(-.046,.688,.052,.020,.024,.008,0xe0b444),S(-.046,.688,.056,.009,.011,.005,0xf4f2ea),B(.046,.690,.052,.026,.007,.004,0xe0b444),B(.066,.716,.032,.016,.034,.014,0x101216),C(.071,.740,.030,.004,.030,.004,0x101216),...[-1,1].map(k=>B(k*.088,.728,-.026,.034,.005,.026,0x0c1120,0,0,-k*.55))],
 doctor:()=>[{g:new THREE.TorusGeometry(.046,.0034,8,28,Math.PI*1.12),m:M(0,.706,.034,.92,1.35,1,-.30,0,Math.PI*.94),c:0x15171b},C(.030,.628,.060,.026,.007,.026,0xd2d7da,Math.PI/2),C(.030,.628,.064,.018,.004,.018,0x15171b,Math.PI/2)],
 med:()=>[C(.046,.668,.054,.018,.004,.018,0xe9edf0,Math.PI/2),B(.046,.682,.053,.006,.014,.003,0xb9bec2)],
 hivis:()=>[B(.060,.690,.050,.018,.036,.014,0x15171b),C(.066,.716,.050,.004,.030,.004,0x15171b)],
 fire:()=>[B(-.056,.690,.052,.020,.034,.016,0x15171b),C(-.050,.714,.052,.004,.026,.004,0x15171b)],
 sport:()=>[{g:new THREE.TorusGeometry(.040,.0018,6,24,Math.PI*1.1),m:M(0,.710,.036,.9,1.6,1,-.30,0,Math.PI*.95),c:0xd8432f},S(0,.642,.064,.018,.014,.014,0xd9dcde)],
 camera:()=>[{g:new THREE.TorusGeometry(.044,.0026,6,24,Math.PI*1.1),m:M(0,.704,.036,.95,1.7,1,-.30,0,Math.PI*.95),c:0x3a2418},B(0,.622,.074,.062,.040,.026,0x17191b),C(0,.620,.094,.034,.022,.034,0x2a2d30,Math.PI/2),C(0,.620,.106,.024,.004,.024,0x4a6a88,Math.PI/2),B(.018,.646,.074,.014,.008,.014,0xc4c8ca)]
};
const HIPS={ // on the pelvis
 police:()=>[B(-.092,.540,.000,.022,.036,.026,0x0b0c0f),B(.094,.545,-.004,.018,.028,.030,0x0b0c0f),B(.070,.545,.036,.024,.022,.014,0x0b0c0f,0,.6),C(.100,.520,-.030,.010,.070,.010,0x0b0c0f)],
 hivis:()=>[B(-.094,.532,-.006,.026,.046,.040,0x6a4526),C(-.098,.566,-.006,.008,.040,.008,0xd8432f),C(-.092,.562,.008,.006,.036,.006,0xc4c8ca),B(.094,.534,.000,.022,.040,.034,0x6a4526),B(.098,.520,.004,.010,.080,.010,0x8a6240),B(.098,.562,.004,.012,.014,.038,0x3a3e41)],
 mech:()=>[B(.094,.532,-.006,.024,.044,.036,0x3a2a1c),C(.098,.565,-.010,.007,.044,.007,0xc4c8ca),C(.093,.565,.006,.007,.040,.007,0xd8a52a),B(-.090,.520,-.030,.030,.070,.006,0xc9c2ae,0,.5)],
 fire:()=>[B(-.094,.536,-.004,.024,.040,.030,0x2a2d30),C(.096,.545,-.010,.030,.012,.030,0xc4c8ca,0,0,Math.PI/2)]
};
const cache=new Map(),hex=c=>'#'+c.getHexString();
// [bone, geometry] pairs for a kit or an extra, measured from the bone's joint `pos(bone)`. They are shared by everybody who wears the same.
export function gear(what,colour,T){
 if(!what)return[];const f=T.file==='sara',dyed=['cap','sunhat','beanie','phones','apron','parka'].includes(what),key=what+f+(dyed?hex(colour):'');let L=cache.get(key);
 if(!L){L=[];const c=dyed?colour.getHex():0;for(const[bone,table]of[['head',HATS],['spine_03',CHEST],['pelvis',HIPS]])if(table[what]){const g=merge(table[what](c,f)),[x,y,z]=T.centre[bone],o=T.fit.chest||0;g.translate(-x,-y,-z+(bone==='spine_03'?o:0));L.push([bone,g])}cache.set(key,L)}
 return L
}
export const gearMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.08,side:THREE.DoubleSide});
