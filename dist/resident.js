// Modelled residents: sculpted, textured meshes that are given a skeleton here and driven by the same joint matrices as the simple bodies.
// Model: one design, shared. Resident: one body in the scene, with its own bones and colours. Crowd: lends bodies to whoever is nearest.
import * as THREE from './three.module.min.js';
import {U} from './gfx.js';

const Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0),DOWN=new THREE.Vector3(0,-1,0),Z=new THREE.Vector3(0,0,1);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};

// ---------- The designs ----------
const PARENT={spine_01:'pelvis',spine_02:'spine_01',spine_03:'spine_02',neck:'spine_03',head:'neck',clavicle:'spine_03',sleeve:'clavicle',upperarm:'clavicle',lowerarm:'upperarm',hand:'lowerarm',fingers:'hand',thumb:'hand',thigh:'pelvis',calf:'thigh',foot:'calf',antenna:'head'};
// Joint positions were measured on the mesh, in its own units (about 1 tall, soles at y=0, facing +z). Left side only; the right mirrors it.
const LIFT=.5008,TOURIST={file:'tourist',
 centre:{pelvis:[0,.502,-.028],spine_01:[0,.540,-.026],spine_02:[0,.600,-.028],spine_03:[0,.660,-.032],neck:[0,.745,-.040],head:[0,.822,-.030]},
 side:{clavicle:[.028,.705,-.036],sleeve:[.088,.686,-.040],upperarm:[.088,.686,-.040],lowerarm:[.163,.579,-.060],hand:[.208,.501,.012],fingers:[.243,.440,.030],thumb:[.198,.461,.045],thigh:[.055,.481,-.026],calf:[.073,.326,-.032],foot:[.100,.096,-.055],antenna:[.045,.948,.020]},
 heel:[.090,0,-.100],toe:[.150,0,.098],spread:.27,
 // Where one part of the body ends and the next begins. `top` gives [neck, head, antenna] weights above the collar.
 fit:{collar:.748,top:(x,ax,y)=>[smooth(.748,.785,y),smooth(.795,.840,y),ax>.030?smooth(.940,.972,y):0],arm:(ax,y)=>smooth(.110,.130,ax),
  thumb:[-.71,-.63,.31],thumbX:[.206,.196],thumbY:.405,fingers:[.448,.428],leg:[.425,.505],split:y=>.0005+.022*smooth(.400,.440,y),knee:[.300,.352],ankle:[.078,.116]},
 // Paint, in GLSL. In: colour c, height y, distance from the middle ax, vRest. Out: c recoloured where uTint>0, gSkin, gEye, and `skin` for the eyelids. e is the offset from the eye's centre.
 eye:'vec2(ax-.0475,y-.8855)',lid:.0345,jaw:[.8285,.8325,.792,.808],paint:`
   gSkin=smoothstep(1.3,2.1,c.g/max(c.r,.004))*step(c.r*1.2,c.b)*smoothstep(.05,.12,c.g);
   gEye=step(length(e),.034)*face*smoothstep(.10,.22,c.r)*step(c.b*2.,c.r);
   skin=mix(vec3(.05,.46,.36),uSkin,uTint);
   if(uTint>0.){
    float shirt=step(.495,y)*step(y,.765)*smoothstep(1.7,2.8,rg)*smoothstep(.06,.16,c.r),shorts=step(.355,y)*step(y,.512)*step(ax,.118)*(1.-gSkin)*(1.-smoothstep(1.5,1.9,rg))*smoothstep(.10,.22,c.r)*smoothstep(.05,.12,c.b);
    float ball=step(.93,y)*step(c.b*3.,c.r)*smoothstep(1.5,2.2,rg),stripe=step(.24,y)*step(y,.35)*smoothstep(1.6,2.4,rg)*(1.-gSkin);
    vec3 n=c;n=mix(n,uSkin*min(c.g/.46,1.7),gSkin);n=mix(n,uShirt*min(c.r/.62,1.5),shirt);n=mix(n,uShorts*min(c.r/.60,1.5),shorts);n=mix(n,uBall*min(c.r/.85,1.3),ball);n=mix(n,uBall*min(c.r/.22,1.3)*.8,stripe);n=mix(n,uEye*min(c.r/.80,1.3),gEye);c=n;
   }`};
// Sara wears a dress. It has no bones: below the belt it follows both legs, blended widely across the middle, so that it swings when she walks and lies over her lap when she sits.
const SARA={file:'sara',
 centre:{pelvis:[0,.502,-.018],spine_01:[0,.540,-.012],spine_02:[0,.600,-.014],spine_03:[0,.660,-.018],neck:[0,.755,-.024],head:[0,.815,-.006]},
 side:{clavicle:[.028,.700,-.030],sleeve:[.086,.682,-.036],upperarm:[.086,.682,-.036],lowerarm:[.152,.575,-.043],hand:[.204,.503,.034],fingers:[.231,.436,.084],thumb:[.188,.462,.055],thigh:[.054,.481,-.018],calf:[.068,.312,-.026],foot:[.092,.094,-.055],antenna:[.043,.950,-.012]},
 heel:[.095,0,-.098],toe:[.150,0,.092],spread:.36,
 fit:{collar:.735,top:(x,ax,y,z)=>{if(ax>.060&&y>.797)return[1,1,ax>.093?+(y>.9565):smooth(.945,.970,y)];const h=smooth(.785,.815,y+z*.4);return ax>.028&&y<.797?[0,0,0]:[ax>.028?1:Math.max(h,smooth(.755,.790,y)),h,ax>.026&&!(x<-.062)?smooth(.945,.970,y):0]},
  arm:(ax,y)=>smooth(-.008,.010,ax-.085-(.57-y)*.35),thumb:[-.80,-.60,0],thumbX:[.198,.188],thumbY:.405,fingers:[.446,.426],leg:[.400,.540],split:y=>y<.356?.0005:.055,knee:[.286,.338],ankle:[.076,.114]},
 eye:'vec2(ax-.0485,(y-.8775)*1.55)',lid:.0310,jaw:[.833,.837,.800,.814],
 // Cloth falls onto the lap: as a thigh lifts, that side of the skirt is pressed flat against it. uLap is how far each thigh is raised, left and right.
 shape:`{ float ax=abs(position.x),lap=mix(uLap.y,uLap.x,smoothstep(-.03,.03,position.x))*(1.-smoothstep(.46,.56,position.y))*step(.352,position.y)*step(ax,.085+(.57-position.y)*.35);transformed.z=mix(transformed.z,-.012+(position.z+.018)*.40,lap)+normal.z*.010*lap; }`,paint:`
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
   { float r=length(e)/.0295,slit=length(vec2((ax-.0385)/.0052,(y-.8780)/.0118));vec3 iris=mix(vec3(.75,.36,.03),uEye,uTint);
     vec3 ball=iris*mix(1.15,.45,smoothstep(.45,1.,r))*(1.+.12*sin(atan(y-.878,ax-.0385)*34.)*smoothstep(1.,1.8,slit));c=mix(c,mix(vec3(.006),ball,smoothstep(.86,1.1,slit)),gEye); }`};
// The warden: armoured, armed and grinning. Always drawn in the original colours, so that nobody mistakes one for a neighbour.
const ARMPIT=[[.30,.170],[.34,.160],[.42,.1515],[.46,.155],[.50,.169],[.52,.168],[.56,.127],[.60,.103],[.63,.090]];
const line=(L,y)=>{for(let i=1;i<L.length;i++)if(y<=L[i][0]){const[a,p]=L[i-1],[b,q]=L[i];return p+(q-p)*clamp((y-a)/(b-a))}return L[L.length-1][1]};
const WARDEN={file:'warden',
 centre:{pelvis:[0,.500,-.022],spine_01:[0,.540,-.022],spine_02:[0,.600,-.024],spine_03:[0,.660,-.028],neck:[0,.752,-.022],head:[0,.795,-.012]},
 side:{clavicle:[.030,.712,-.036],sleeve:[.100,.698,-.040],upperarm:[.100,.698,-.040],lowerarm:[.162,.583,-.050],hand:[.214,.500,.004],fingers:[.244,.428,.048],thumb:[.196,.470,.045],thigh:[.060,.475,-.026],calf:[.080,.290,-.032],foot:[.104,.092,-.056],antenna:[.045,.950,0]},
 heel:[.110,0,-.100],toe:[.160,0,.092],spread:.34,shoulder:[.104,.690],
 fit:{collar:.757,top:(x,ax,y,z)=>{if(y>.822)return[1,1,0];const h=smooth(.776,.800,y+z*.4);return ax>.036&&y<.795?[0,0,0]:[Math.max(h,smooth(.757,.800,y+z*.5)),h,0]},
  arm:(ax,y)=>smooth(-.006,.008,ax-line(ARMPIT,y)),thumb:[-.75,-.66,0],thumbX:[.206,.196],thumbY:.405,fingers:[.434,.412],leg:[.400,.500],split:y=>.0005+.026*smooth(.405,.440,y),knee:[.262,.318],ankle:[.074,.114]},
 // Separate pieces of mesh by the middle of their bounds: baton, radio and pouches ride on the belt, partly with the leg.
 loose:c=>{const ax=Math.abs(c.x),s=c.x<0?'_r':'_l';return c.y>.36&&c.y<.61&&ax>.045&&ax<.152?{pelvis:.65,['thigh'+s]:.35}:null},
 eye:'vec2(ax-.0410,(y-.8655-(ax-.041)*.22)*1.42)',lid:.0215,jaw:[.806,.816,.775,.785],glow:1.6,paint:`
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
   { float r=length(e)/.0196,slit=length(vec2((ax-.0400)/.0032,(y-.8660)/.0115));vec3 ball=mix(vec3(1.,.62,.05),vec3(.62,.13,.01),smoothstep(.35,1.,r))*(1.+.15*sin(atan(y-.866,ax-.040)*30.));c=mix(c,mix(vec3(.004),ball,smoothstep(.85,1.1,slit)),gEye); }`};
export const DESIGNS=[TOURIST,SARA,WARDEN];
const V=a=>new THREE.Vector3(...a);
// Which bones move a point of the surface, as {bone:weight}. Regions blend across each joint so that it bends softly.
function influence(M,p,out){
 const s=p.x<0?'_r':'_l',ax=Math.abs(p.x),y=p.y,J=M.side,add=(n,w)=>{if(w>0)out[n]=(out[n]||0)+w},q=influence.q,along=(a,b,c,r)=>{ // 0 before joint b, 1 after it, across a band of half-width r
  const d=influence.d.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]).normalize();return smooth(-r,r,q.set(ax-b[0],y-b[1],p.z-b[2]).dot(d))};
 if(y>M.fit.collar){ // The shirt collar ends here; above it are only the neck and head.
  const[n,h,a]=M.fit.top(p.x,ax,y,p.z);add('spine_03',1-n);add('neck',n*(1-h));add('head',n*h*(1-a));add('antenna'+s,n*h*a);return}
 const high=smooth(.600,.625,y),[sx,sy]=M.shoulder||[.090,.6633],reach=(ax-sx)*.963+(y-sy)*.275,K=M.fit,arm=y<.300?0:(1-high)*K.arm(ax,y)+high*smooth(-.030,.010,reach);
 if(arm>0){const e=along(J.upperarm,J.lowerarm,J.hand,.022),w=along(J.lowerarm,J.hand,J.fingers,.014),tip=y<K.thumbY?0:smooth(0,.020,q.set(ax-J.thumb[0],y-J.thumb[1],p.z-J.thumb[2]).dot(influence.d.set(...K.thumb)))*smooth(...K.thumbX,ax)*w,f=(1-tip)*w*smooth(...K.fingers,y);
  const u=1-high*(1-smooth(.000,.040,reach));add('sleeve'+s,arm*(1-e)*(1-u));add('upperarm'+s,arm*(1-e)*u);add('lowerarm'+s,arm*e*(1-w));add('thumb'+s,arm*e*tip);add('fingers'+s,arm*e*f);add('hand'+s,arm*e*Math.max(0,w-tip-f))}
 const body=1-arm;if(body<=0)return;
 const leg=body*(1-smooth(...K.leg,y)),mid=K.split(y),left=smooth(-mid,mid,p.x),k=1-smooth(...K.knee,y),a=1-smooth(...K.ankle,y);
 for(const[t,w]of[['_l',left*leg],['_r',(1-left)*leg]]){add('thigh'+t,w*(1-k));add('calf'+t,w*k*(1-a));add('foot'+t,w*k*a)}
 const t=body-leg,c=t*smooth(.030,.085,ax)*smooth(.640,.690,y)*.7,r=t-c,s1=smooth(.510,.550,y),s2=smooth(.570,.610,y),s3=smooth(.630,.670,y);add('clavicle'+s,c);add('pelvis',r*(1-s1));add('spine_01',r*s1*(1-s2));add('spine_02',r*s2*(1-s3));add('spine_03',r*s3)
}
influence.q=new THREE.Vector3();influence.d=new THREE.Vector3();

// Finds the separate pieces of a mesh and asks the design which of them move as one: a list of weights or null for each point.
function pieces(pts,links,rule){
 const out=new Array(pts.length).fill(null),seen=new Uint8Array(pts.length),box=new THREE.Box3(),c=new THREE.Vector3();
 for(let i=0;i<pts.length;i++){if(seen[i])continue;const L=[i];seen[i]=1;for(let k=0;k<L.length;k++)for(const j of links[L[k]])if(!seen[j]){seen[j]=1;L.push(j)}
  if(L.length>pts.length/5)continue;box.makeEmpty();for(const j of L)box.expandByPoint(pts[j]);const w=rule(box.getCenter(c));if(w)for(const j of L)out[j]=w}
 return out
}

// Texture seams split the surface; weights are worked out on the joined-up surface and relaxed along it, so seams never open.
function skinWeights(g,M,index,passes){
 const p=g.attributes.position,by=new Map(),id=new Uint32Array(p.count),pts=[];for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);let j=by.get(k);if(j===undefined){j=pts.length;by.set(k,j);pts.push(new THREE.Vector3().fromBufferAttribute(p,i))}id[i]=j}
 const N=Object.keys(index).length,links=pts.map(()=>new Set()),t=g.index.array;for(let i=0;i<t.length;i+=3)for(let k=0;k<3;k++){links[id[t[i+k]]].add(id[t[i+(k+1)%3]]);links[id[t[i+k]]].add(id[t[i+(k+2)%3]])}
 const loose=M.loose&&pieces(pts,links,M.loose);
 let W=new Float32Array(pts.length*N);pts.forEach((v,i)=>{const o=loose?.[i]?{...loose[i]}:{};if(!loose?.[i])influence(M,v,o);for(const n in o)W[i*N+index[n]]=o[n]});
 for(let r=0;r<passes;r++){const B=W.slice();links.forEach((L,i)=>{if(L.size)for(let b=0;b<N;b++){let s=0;for(const j of L)s+=W[j*N+b];B[i*N+b]=W[i*N+b]*.5+s/L.size*.5}});W=B}
 const si=new Uint16Array(p.count*4),sw=new Float32Array(p.count*4),ord=Array.from({length:N},(_,b)=>b);
 const best=pts.map((_,i)=>{const L=ord.map(b=>[W[i*N+b],b]).sort((a,b)=>b[0]-a[0]).slice(0,4),s=L.reduce((a,l)=>a+l[0],0)||1;return L.map(([w,b])=>[w/s,b])});
 for(let i=0;i<p.count;i++)best[id[i]].forEach(([w,b],k)=>{si[i*4+k]=b;sw[i*4+k]=w});g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4))
}

// ---------- Surface ----------
// The painted texture, plus what a texture cannot do: other colours, wet eyes, eyelids, a jaw, light through skin and a soft edge of sky light.
// The lighter meshes have no texture coordinates. `photo` holds the full model seen from the front and from the back, and is projected onto them.
const HALF_W=.28,TALL=1.0016;
function surface(M,src,u,photo){const[j0,j1,j2,j3]=M.jaw.map(v=>v.toFixed(4)),R=M.lid.toFixed(4);
 const m=new THREE.MeshStandardMaterial(photo?{roughness:.75,metalness:0,side:THREE.DoubleSide}:{map:src.map,roughnessMap:src.roughnessMap,roughness:1,metalness:0});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uDay:U.day});if(photo)s.uniforms.uPhoto={value:photo};
  s.vertexShader='varying vec3 vRest,vRestN;uniform float uTalk;uniform vec2 uLap;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vRest=position;vRestN=normal;{ float j=(1.-smoothstep(${j0},${j1},position.y))*smoothstep(${j2},${j3},position.y)*smoothstep(.0,.05,position.z);transformed.y-=j*uTalk*.0085; }${M.shape||''}`);
  s.fragmentShader='varying vec3 vRest,vRestN;uniform float uDay,uLid,uTint;uniform vec3 uSkin,uShirt,uShorts,uBall,uEye;float gEye=0.,gSkin=0.;\n'+(photo?'uniform sampler2D uPhoto;\n':'')+s.fragmentShader
   .replace('#include <map_fragment>',(photo?`{ float h=vRest.y/${TALL},x=vRest.x/${(HALF_W*4).toFixed(2)};diffuseColor.rgb=mix(texture2D(uPhoto,vec2(.75-x,h)).rgb,texture2D(uPhoto,vec2(.25+x,h)).rgb,smoothstep(-.12,.12,vRestN.z)); }`:'#include <map_fragment>')+`
 { vec3 c=diffuseColor.rgb;float y=vRest.y,ax=abs(vRest.x),rg=c.r/max(c.g,.01);vec2 e=${M.eye};float face=step(.03,vRest.z),cover=1.;vec3 skin;${M.paint}
   float lid=step(length(e),${R})*face*cover*step(${R}*(1.045-2.09*uLid),e.y)*step(.02,uLid);
   diffuseColor.rgb=mix(c,skin*(.65+.2*smoothstep(-.03,.03,e.y)),lid);gEye*=1.-lid;gSkin=max(gSkin,lid); }`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(clamp(roughnessFactor,.35,1.),.46,gSkin*.7),.06,gEye);')
   .replace('#include <opaque_fragment>',`{ float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float sky=.4+.6*clamp(dot(normal,up)*.5+.5,0.,1.);
   outgoingLight+=diffuseColor.rgb*gSkin*f*f*.20*(.15+.85*uDay);
   outgoingLight+=(diffuseColor.rgb*.8+vec3(.08,.11,.15))*pow(f,3.5)*.42*sky*(.2+.8*uDay);${M.glow?` outgoingLight+=diffuseColor.rgb*gEye*${M.glow.toFixed(2)};`:''} }
 #include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>'resident-'+M.file+!!photo;return m
}
// Photograph the full model from both sides. Slightly swollen copies go behind it, so that the colours run past the outline.
function photograph(R,g,map){
 const t=new THREE.WebGLRenderTarget(1152,1024,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cam=new THREE.OrthographicCamera(-HALF_W,HALF_W,TALL/2,-TALL/2,.1,4),mat=new THREE.MeshBasicMaterial({map}),old=R.getRenderTarget(),auto=R.autoClear,shadow=R.shadowMap.needsUpdate;
 t.texture.anisotropy=4;R.autoClear=false;R.shadowMap.needsUpdate=false;R.setRenderTarget(t);R.clear();
 for(const d of[.016,.008,.003,0]){const q=new THREE.BufferGeometry(),p=g.attributes.position.clone(),n=g.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*d,p.getY(i)+n.getY(i)*d,p.getZ(i)+n.getZ(i)*d);q.setAttribute('position',p);q.setAttribute('uv',g.attributes.uv);q.setIndex(g.index);const mesh=new THREE.Mesh(q,mat),scene=new THREE.Scene();mesh.frustumCulled=false;scene.add(mesh);R.clearDepth();
  for(const k of[1,-1]){cam.position.set(0,TALL/2,k*2);cam.lookAt(0,TALL/2,0);cam.updateMatrixWorld();t.viewport.set(k>0?0:576,0,576,1024);R.setRenderTarget(t);R.render(scene,cam)}q.dispose()}
 t.viewport.set(0,0,1152,1024);R.setRenderTarget(old);R.autoClear=auto;R.shadowMap.needsUpdate=shadow;mat.dispose();return t.texture
}

// ---------- A design ----------
export class Model{
 constructor(table){this.table=table;this.index={};this.names=[];const T=table;for(const n in T.centre)this.name(n);for(const s of['_l','_r'])for(const n in T.side)this.name(n+s)}
 name(n){this.index[n]=this.names.length;this.names.push(n)}
 async load(renderer){
  const{GLTFLoader}=await import('./addons/loaders/GLTFLoader.js'),L=new GLTFLoader(),files=await Promise.all(['','-mid','-far'].map(v=>L.loadAsync(new URL('./assets/'+this.table.file+v+'.glb',import.meta.url).href)));
  this.levels=[];for(const[i,f]of files.entries()){let mesh;f.scene.updateMatrixWorld(true);f.scene.traverse(o=>{if(o.isMesh)mesh=o});const g=mesh.geometry;g.applyMatrix4(mesh.matrixWorld);g.translate(0,LIFT,0);skinWeights(g,this.table,this.index,[5,2,1][i]);this.levels.push(g);if(!i){this.source=mesh.material;if(this.source.map)this.source.map.anisotropy=8}await new Promise(r=>setTimeout(r))}
  this.photo=photograph(renderer,this.levels[0],this.source.map);return this
 }
}

// ---------- The resident ----------
const UP_CLOSE=8,NEARBY=22;
export class Resident{
 constructor(scene,model){this.scene=scene;this.model=model;this.D=new Map();this.G={L:new THREE.Matrix4(),R:new THREE.Matrix4()};this.grip=0;this.clock=0;this.level=-1;
  const c=()=>({value:new THREE.Color(1,1,1)});this.u={uTalk:{value:0},uLap:{value:new THREE.Vector2()},uLid:{value:0},uTint:{value:1},uSkin:c(),uShirt:c(),uShorts:c(),uBall:c(),uEye:c()};this.id=new THREE.Quaternion();this.q=new THREE.Quaternion();this.q2=new THREE.Quaternion();this.yawI=new THREE.Quaternion();this.m=new THREE.Matrix4();this.root=new THREE.Matrix4();this.v=new THREE.Vector3();this.w=new THREE.Vector3();
  this.sway={a:0,b:0,va:0,vb:0,p:new THREE.Vector3(),v:new THREE.Vector3(),on:false};this.build(model)}
 build(model){
  const M=model.table,B=this.B={},list=this.bones=[],group=this.group=new THREE.Group();
  const bone=(n,pos,par)=>{const o=new THREE.Bone(),b=B[n]={o,pos:V(pos),parent:par?B[par]:null,goal:null,now:new THREE.Quaternion()};o.name=n;list.push(b);o.position.copy(b.pos);if(b.parent){o.position.sub(b.parent.pos);b.parent.o.add(o)}};
  for(const n in M.centre)bone(n,M.centre[n],PARENT[n]);
  for(const[s,k]of[['_l',1],['_r',-1]])for(const n in M.side){const[x,y,z]=M.side[n],par=PARENT[n];bone(n+s,[x*k,y,z],M.centre[par]?par:par+s)}
  // The turn that takes each limb from the way it was sculpted to straight down, which is how the game's poses start.
  for(const[a,b]of[['upperarm','lowerarm'],['lowerarm','hand'],['hand','fingers'],['thigh','calf'],['calf','foot']])for(const s of['_l','_r'])B[a+s].down=new THREE.Quaternion().setFromUnitVectors(B[b+s].pos.clone().sub(B[a+s].pos).normalize(),DOWN);
  group.add(B.pelvis.o);group.updateMatrixWorld(true);const bones=new THREE.Skeleton(list.map(b=>b.o)),full=surface(M,model.source,this.u),light=surface(M,null,this.u,model.photo);
  this.bodies=model.levels.map((g,i)=>{const q=new THREE.SkinnedMesh(g,i?light:full);q.bind(bones,new THREE.Matrix4());q.frustumCulled=false;q.receiveShadow=true;q.visible=false;group.add(q);return q});group.visible=false;
  this.hip=B.thigh_l.pos.clone().add(B.thigh_r.pos).multiplyScalar(.5);this.size=.902/this.hip.y;this.hipLocal=this.hip.clone().sub(B.pelvis.pos);
  this.soles=[['_l',1],['_r',-1]].map(([s,k])=>({s,pts:[M.heel,M.toe].map(([x,y,z])=>V([x*k,y,z]).sub(B['foot'+s].pos))}));
  this.scene.add(group)
 }
 // A new wearer: their colours, and a head and antennae of their own size.
 wear(p){this.p=p;const u=this.u;u.uTint.value=p.original?0:1;u.uSkin.value.copy(p.skin);u.uShirt.value.copy(p.top);u.uShorts.value.copy(p.bottom);u.uBall.value.copy(p.hair);u.uEye.value.copy(p.eye);
  const a=p.original?.5:p.seed*7.13%1,b=p.original?.5:p.seed*3.77%1;this.B.head.o.scale.setScalar((p.kid?1.22:.90+a*.22));for(const s of['_l','_r'])this.B['antenna'+s].o.scale.setScalar(.75+b*.5);
  this.wide=1+(p.wide-1)*.6;this.level=-1;this.sway.on=false;this.grip=0}
 // Levels overlap a little, so nobody flickers between two of them at the border.
 detail(d,allowFull){const k=this.level,a=UP_CLOSE*(k===0?1.12:1),b=NEARBY*(k>=0&&k<2?1.1:1),n=d<a&&allowFull?0:d<b?1:2;if(n!==k){this.level=n;this.bodies.forEach((q,i)=>q.visible=i===n)}}
 // Joint matrices arrive in world space, exactly as the simple body uses them.
 take(name,m,extra){let q=this.D.get(name);if(!q)this.D.set(name,q=new THREE.Quaternion());this.m.extractRotation(m);q.setFromRotationMatrix(this.m).premultiply(this.yawI);if(extra)q.multiply(extra);return q}
 begin(p){this.yawI.setFromAxisAngle(Y,-p.yaw)}
 trunk(root,T,H){this.take('pelvis',root);this.take('chest',T);this.take('head',H);this.root.copy(root)}
 // Big hands and a loose shirt need arms that hang a little wider than the simple body's.
 limbs(k,A,F,Q,h,n,foot){const wide=this.model.table.spread;const s=k>0?'_l':'_r';this.take('upperarm'+s,A,this.q2.setFromAxisAngle(Z,k*wide));this.take('lowerarm'+s,F,this.q2.setFromAxisAngle(Z,k*.10));this.take('hand'+s,Q);this.take('thigh'+s,h,this.q2.setFromAxisAngle(Z,k*.06));this.take('calf'+s,n,this.q2.setFromAxisAngle(Z,k*.03));this.take('foot'+s,foot,this.q2.setFromAxisAngle(Y,k*.12));(k>0?this.G.L:this.G.R).copy(Q)}
 goal(n,q){const b=this.B[n];b.goal||=new THREE.Quaternion();b.goal.copy(q);if(b.down)b.goal.multiply(b.down)}
 pose(){for(const b of this.bones){const par=b.parent;b.now.copy(b.goal||(par?par.now:this.id));b.o.quaternion.copy(par?this.q.copy(par.now).invert():this.id).multiply(b.now)}this.group.updateMatrixWorld(true)}
 lowest(f){let y=1e9;for(const v of f.pts)y=Math.min(y,this.v.copy(v).applyMatrix4(this.B['foot'+f.s].o.matrixWorld).y);return y}
 finish(p,t,{grip=false,seated=false,lying=false,airborne=false}={}){
  const B=this.B,D=this.D,u=this.u,g=this.group,S=this.size*p.scale,SW=S*this.wide,dt=clamp(t-this.clock,0,.05);this.clock=t;
  const blink=(t+p.seed)%4.3;u.uLid.value=p.act==='sleep'||p.act==='down'?1:blink<.17?Math.sin(blink/.17*Math.PI):0;u.uTalk.value=p.talk>0?Math.max(0,Math.sin(t*13)*.6+Math.sin(t*7.3)*.5):0;
  g.position.set(p.x,p.y,p.z);g.quaternion.setFromAxisAngle(Y,p.yaw);g.scale.set(SW,S,SW);
  const pel=D.get('pelvis'),chest=D.get('chest'),head=D.get('head'),q=this.q2;
  this.goal('pelvis',pel);for(const[n,k]of[['spine_01',.35],['spine_02',.7],['spine_03',1]])this.goal(n,q.slerpQuaternions(pel,chest,k));this.goal('neck',q.slerpQuaternions(chest,head,.5));this.goal('head',head);
  this.grip+=((grip?1:0)-this.grip)*Math.min(1,dt*9);
  for(const k of[1,-1]){const s=k>0?'_l':'_r',lift=clamp((this.v.copy(DOWN).applyQuaternion(D.get('upperarm'+s)).y+1)/2);
   // Shoulders rise with a raised arm.
   this.goal('clavicle'+s,q.setFromAxisAngle(Z,k*lift*.40).premultiply(chest));for(const n of['upperarm','lowerarm','hand','thigh','calf','foot'])this.goal(n+s,D.get(n+s));
   // Halfway between chest and arm, so that a raised arm does not crumple the shirt.
   const half=B['sleeve'+s];(half.goal||=new THREE.Quaternion()).slerpQuaternions(B['clavicle'+s].goal,B['upperarm'+s].goal,.5);
   const c=k<0?this.grip:0,h=B['hand'+s].goal;B['fingers'+s].goal=(B['fingers'+s].goal||new THREE.Quaternion()).copy(h).multiply(q.setFromAxisAngle(Z,-k*c*.75));B['thumb'+s].goal=(B['thumb'+s].goal||new THREE.Quaternion()).copy(h).multiply(q.setFromAxisAngle(Z,k*c*.35))}
  // Antennae are springs: they lag behind when the head moves, and never quite stop.
  const w=this.sway,B2=1.6;for(const[s,k]of[['_l',1],['_r',-1]])B['antenna'+s].goal=(B['antenna'+s].goal||new THREE.Quaternion()).copy(head).multiply(q.setFromAxisAngle(X,w.a+Math.sin(t*B2+k)*.035)).multiply(q.setFromAxisAngle(Z,w.b+Math.sin(t*1.1+k*2)*.03));
  for(const[s,c]of[['_l','x'],['_r','y']])u.uLap.value[c]=smooth(.45,1.35,Math.acos(clamp(this.v.copy(DOWN).applyQuaternion(D.get('thigh'+s)).dot(this.w.copy(DOWN).applyQuaternion(pel)),-1,1)));
  // Hip joints go where the simple body has them.
  const e=this.root.elements,po=B.pelvis.o.position;po.copy(this.v.set(e[12]-e[4]*.02-p.x,e[13]-e[5]*.02-p.y,e[14]-e[6]*.02-p.z).applyQuaternion(this.yawI).divide(this.w.set(SW,S,SW))).sub(this.w.copy(this.hipLocal).applyQuaternion(pel));
  g.visible=true;this.pose();
  if(!lying){const low=this.soles.map(f=>this.lowest(f)-p.y);
   // These legs have other proportions than the simple body's. Sitting: slide the feet forward until they rest on the floor. Otherwise: stand on it.
   if(seated){let moved=false;this.soles.forEach((f,i)=>{if(low[i]>=0)return;const n='calf'+f.s,L=B['foot'+f.s].pos.distanceTo(B[n].pos)*S,d=this.v.copy(DOWN).applyQuaternion(D.get(n)),now=Math.acos(clamp(-d.y,-1,1)),want=Math.acos(clamp(-d.y+low[i]/L,-1,1));this.goal(n,q.setFromAxisAngle(X,-(want-now)*(d.z<-.02?-1:1)).multiply(D.get(n)));moved=true});if(moved)this.pose()}
   else{const m=Math.min(...low),fix=m<0?-m:airborne?0:-Math.min(m,.07);if(Math.abs(fix)>.0005){po.y+=fix/S;g.updateMatrixWorld(true)}}}
  const hp=this.v.setFromMatrixPosition(B.head.o.matrixWorld);if(dt>0){if(!w.on||hp.distanceTo(w.p)>1){w.on=true;w.v.set(0,0,0);w.a=w.b=w.va=w.vb=0}else{const nv=this.w.subVectors(hp,w.p).divideScalar(dt).applyQuaternion(this.yawI),ax=nv.x-w.v.x,ay=nv.y-w.v.y,az=nv.z-w.v.z;w.va+=(-w.a*190-w.va*7)*dt-clamp(az*.9+ay*.8,-2,2);w.vb+=(-w.b*190-w.vb*7)*dt+clamp(ax*.9,-2,2);w.a=clamp(w.a+w.va*dt,-.55,.55);w.b=clamp(w.b+w.vb*dt,-.55,.55);w.v.copy(nv)}w.p.copy(hp)}
  // Things are held in the palm, which is further from the wrist than on the simple body.
  for(const[k,n,i]of[['L','hand_l',-1],['R','hand_r',1]]){this.v.set(i*.035,-.075,-.025).applyQuaternion(this.q.copy(g.quaternion).multiply(D.get(n))).add(this.w.setFromMatrixPosition(B[n].o.matrixWorld));this.G[k].setPosition(this.v)}
 }
}

// ---------- The crowd ----------
export class Crowd{
 constructor(scene,renderer){this.scene=scene;this.renderer=renderer;this.models=[];this.loaded=false;this.used=new Map();this.failed=false;this.near=60;this.max=36;this.casts=false}
 get ready(){return this.loaded}
 // A design that fails to load leaves a gap in `models`; its wearers keep the simple body.
 async load(){for(const[i,t]of DESIGNS.entries())try{const m=await new Model(t).load(this.renderer);m.free=[];this.models[i]=m}catch(e){this.failed=true;console.warn('Modelled residents unavailable; using the simple bodies instead.',e)}this.loaded=this.models.some(m=>m)}
 castShadows(on){this.casts=on}
 // `list` holds {p,d} for everybody in view. The nearest get a body; the rest are drawn simply.
 lend(list){
  if(!this.ready)return;const near=list.filter(o=>o.p.plain&&this.models[o.p.look]&&o.d<this.near).sort((a,b)=>(b.p.warden-a.p.warden)||a.d-b.d).slice(0,this.max),keep=new Set(near.map(o=>o.p));
  for(const[p,r]of this.used)if(!keep.has(p)){r.group.visible=false;this.used.delete(p);r.model.free.push(r)}
  near.forEach(({p,d},i)=>{let r=this.used.get(p);if(!r){const m=this.models[p.look];r=m.free.pop();if(!r){r=new Resident(this.scene,m)}r.wear(p);this.used.set(p,r)}r.detail(d,i<4);for(const q of r.bodies)q.castShadow=this.casts})
 }
 of(p){return this.used.get(p)||null}
}
