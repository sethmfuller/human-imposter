// The Embassy: the player's hub. One hand-made building on its own block, across the road south of Sunbreak Plaza.
// Nothing here depends on the world seed, so it is the same in every world. To change it, edit the tables below.
// Positions are metres from the middle of the building: x is east, z is south, and the front door faces north to the plaza.
// Every entry has a name, and saved damage is filed under that name. Add, move and reorder entries freely, but do not rename or reuse names.
import {placeItem} from './purposes.js';

export const BLOCK={ix:0,iz:1,key:'0,1'};
const W=28,D=18,OZ=4,BASE=.23,WALL=4.6,T=.34; // OZ: how far the building sits south of the middle of its block
const STONE=0xe6dcc6,CREAM=0xf4efe2,NAVY=0x1f3354,GOLD=0xc9a44e,IRON=0x23282b,HEDGE=0x4f7539;
// Where the player starts: at the back of the entrance hall, facing the front door. Offsets from the middle of the building.
export const ENTRANCE={x:0,z:1.6,yaw:0};

// ---------- Plan ----------
// Outer walls. Openings: [name, centre along the wall, width, sill, head]. The one called "door" is the way in.
const WALLS=[
 {name:'north',side:'n',openings:[['w1',-11.2,1.8,.9,3.5],['w2',-7.2,1.8,.9,3.5],['w3',-2.8,1.1,.9,3.5],['door',0,2.2,0,2.9],['w4',2.8,1.1,.9,3.5],['w5',7.2,1.8,.9,3.5],['w6',11.2,1.8,.9,3.5]]},
 {name:'south',side:'s',openings:[['bath',-11,1.4,2.1,3.3],['garden',10.9,2.8,.5,3.5]]},
 {name:'west',side:'w',openings:[['office1',-6.6,1.8,.9,3.5],['office2',-2.4,1.8,.9,3.5],['bed',3,1.8,1.3,3.5]]},
 {name:'east',side:'e',openings:[['brief1',-6.6,1.8,.9,3.5],['brief2',-2.4,1.8,.9,3.5],['dining',4.4,2.4,.9,3.5]]}
];
// Inner walls. x: runs east to west at z = at. z: runs north to south at x = at. Doorways: [name, centre].
const PARTITIONS=[
 {name:'hall-west',along:'z',at:-4.5,from:-9,to:9,doors:[['office',-4.5],['quarters',1.7]]},
 {name:'hall-east',along:'z',at:4.5,from:-9,to:9,doors:[['briefing',-4.5],['lounge',1.7]]},
 {name:'hall-back',along:'x',at:3.5,from:-4.5,to:4.5,doors:[['operations',0]]},
 {name:'office-back',along:'x',at:0,from:-14,to:-4.5,doors:[]},
 {name:'briefing-back',along:'x',at:0,from:4.5,to:14,doors:[]},
 {name:'bath-wall',along:'x',at:5.6,from:-14,to:-4.5,doors:[['bath',-6.2]]}
];
// Rooms: [x from, x to, z from, z to], floor material and colour, ceiling lights as [x, z].
const ROOMS=[
 {name:'hall',area:[-4.5,4.5,-9,3.5],floor:['marble',0xe9e4d6],lights:[[0,-6],[0,-2],[0,1.8]]},
 {name:'office',area:[-14,-4.5,-9,0],floor:['planks',0x9d7148],lights:[[-11,-4.5],[-7,-4.5]]},
 {name:'quarters',area:[-14,-4.5,0,5.6],floor:['planks',0xc9a478],lights:[[-9.4,2.9]]},
 {name:'bathroom',area:[-14,-4.5,5.6,9],floor:['tiles',0xf2f4f2],lights:[[-9.4,7.3]]},
 {name:'briefing',area:[4.5,14,-9,0],floor:['carpet',0x4a5a72],lights:[[7,-4.5],[11.2,-4.5]]},
 {name:'lounge',area:[4.5,14,0,9],floor:['planks',0xc9a478],lights:[[6.8,5],[11.4,4.4]]},
 {name:'operations',area:[-4.5,4.5,3.5,9],floor:['rubber',0x4b5257],lights:[[0,6.2]]}
];
// Furniture: [name, item, x, z, quarter turns, options]. Items come from ITEMS in purposes.js, or from OWN below.
// Turns say which way the front points: 0 south, 1 east, 2 north, 3 west.
const FURNITURE=[
 ['hall.runner','runner',0,-3.1,0],
 ['hall.sofa-west','sofa',-3.92,-1.4,1,{c:NAVY}],['hall.sofa-east','sofa',3.92,-1.4,3,{c:NAVY}],
 ['hall.art-west','painting',-4.36,-1.4,1],['hall.art-east','painting',4.36,-1.4,3],
 ['hall.plant-west','plant',-3.9,-8.1,0],['hall.plant-east','plant',3.9,-8.1,0],
 ['hall.lamp-west','lampstand',-4.05,-3,0],['hall.lamp-east','lampstand',4.05,-3,0],
 ['office.rug','rug',-9.7,-4.5,1],['office.desk','desk',-11.5,-4.5,3,{c:0x6b4a32}],
 ['office.chair1','armchair',-8.5,-5.6,3,{c:NAVY}],['office.chair2','armchair',-8.5,-3.4,3,{c:NAVY}],
 ['office.books1','bookshelf',-12.2,-.29,2,{c:0x6b4a32}],['office.books2','bookshelf',-10.5,-.29,2,{c:0x6b4a32}],['office.books3','bookshelf',-8.8,-.29,2,{c:0x6b4a32}],
 ['office.lamp','lampstand',-13.5,-.5,0],['office.plant','plant',-13.4,-8.4,0],['office.art','painting',-13.77,-4.5,1],['office.flag','deskflag',-13.2,-6.0,0],
 ['quarters.bed','bed',-12.7,3,1,{c:NAVY}],['quarters.nightstand','nightstand',-13.55,1.75,1],['quarters.wardrobe','wardrobe',-10.2,.41,0],['quarters.dresser','dresser',-8.2,.34,0],
 ['quarters.rug','rug',-9.4,3,0],['quarters.chair','armchair',-5.2,4.3,3],['quarters.plant','plant',-13.4,5.1,0],
 ['bath.tub','bathtub',-12.6,8.42,2],['bath.toilet','toilet',-10.7,8.46,2],['bath.basin','basin',-9.4,8.56,2],['bath.washer','washer',-10.4,6.06,0],
 ['briefing.table','meeting',10.2,-4.5,0],['briefing.board','whiteboard',9.2,-.17,2],['briefing.screen','tv',13.58,-4.5,3],
 ['briefing.books','bookshelf',12.6,-.29,2],['briefing.cooler','cooler',5,-.4,2],['briefing.plant','plant',13.4,-8.4,0],
 ['lounge.kitchen','kitchen',11.9,.43,0],['lounge.fridge','fridge',9.7,.46,0],['lounge.dining','dining',11.2,4.4,0],
 ['lounge.rug','rug',6.6,7,0],['lounge.sofa','sofa',6.6,5.3,0],['lounge.coffee','coffee',6.6,6.8,0],['lounge.tv','tv',6.6,8.6,2],['lounge.plant','plant',13.4,8.3,0],
 ['operations.city','citymodel',0,6.2,0],['operations.lockers','lockers',-4.15,6.3,1],['operations.bench','workbench',4,6.3,3],['operations.vault','vault',0,8.5,2],
 // The weapons room: guns on the wall, and the crate where the player restocks charges.
 ['operations.rack','weaponrack',-2.95,8.62,0],['operations.charges','charges',2.95,8.42,0]
];
// Things only the embassy has. They do not turn: these two face north, into the room. [label, width, height, depth, solid, build]. S draws a shape relative to the middle of the piece at floor level.
const OWN={
 runner:['Hall carpet',2.3,.02,10,false,S=>{S('box',0,.022,0,2.3,.02,10,GOLD,'carpet');S('box',0,.027,0,2.06,.02,9.76,NAVY,'carpet')}],
 weaponrack:['Weapon rack',2.4,2.3,.36,true,S=>{
  S('box',0,1.15,.15,2.4,2.3,.05,0x8b7355,'planks');S('box',0,.30,0,2.4,.60,.34,0x66757a,'paint');S('box',0,.615,0,2.4,.03,.36,0x15191c,'rubber');for(const x of[-.6,0,.6])S('box',x,.30,-.172,.02,.54,.01,0x15191c,'plain');
  for(let i=0;i<8;i++){const x=-.90+(i%4)*.60,y=i<4?1.75:1.20;S('box',x,y,.06,.30,.055,.04,0x14171a,'metal');S('box',x+.11,y-.075,.06,.055,.13,.036,0x24292c,'rubber');S('box',x,y-.13,.11,.44,.02,.05,GOLD,'chrome')}
  S('box',0,2.12,.08,2.2,.05,.06,0xffe1ae,'glow')}],
 charges:['Charge crate',1.8,1.0,.7,true,S=>{
  S('box',0,.40,0,1.8,.80,.7,0x4f5a3a,'planks');for(const x of[-.86,.86])S('box',x,.40,0,.08,.84,.74,0x2c3338,'metal');S('box',0,.40,-.356,.90,.26,.01,0xe0a81e,'plain');for(const x of[-.3,0,.3])S('box',x,.40,-.363,.10,.26,.01,0x15171a,'plain');
  for(let i=0;i<4;i++){const x=-.6+i*.4;S('box',x,.83,0,.30,.06,.40,0x1b1f21,'rubber');for(const k of[-1,0,1])S('cyl',x+k*.085,.89,0,.08,.32,.08,0xb8402c,'fabric',Math.PI/2);S('ball',x,.95,0,.035,.035,.035,0xff2a18,'neon')}}],
 deskflag:['Standing flag',.5,2.3,.5,true,S=>{S('cyl',0,.03,0,.42,.06,.42,GOLD,'chrome');S('cyl',0,1.15,0,.04,2.3,.04,GOLD,'chrome');S('ball',0,2.32,0,.10,.10,.10,GOLD,'chrome');S('box',.02,1.55,.10,.10,1.2,.34,NAVY,'fabric');S('box',.02,.93,.10,.11,.05,.35,GOLD,'fabric')}],
 // The six districts and the plaza in miniature.
 citymodel:['City model',2.6,1.15,1.8,true,S=>{
  S('box',0,.42,0,2.3,.84,1.5,0x2c3338,'metal');S('box',0,.88,0,2.6,.08,1.8,0x15191c,'metal');S('box',0,.925,0,2.46,.01,1.66,0x1f5e66,'screen');
  for(const[x,z,h]of[[-.98,-.55,.12],[-.72,-.55,.20],[-.98,-.25,.10],[-.72,-.25,.16],[-.32,-.55,.34],[-.08,-.55,.26],[.30,-.55,.18],[.55,-.55,.12],[.95,-.55,.10],[.95,-.25,.22],[-.98,.25,.16],[-.72,.25,.10],[-.98,.55,.22],[-.72,.55,.14],[.30,.58,.10],[.62,.58,.14],[.95,.25,.12],[.95,.55,.18]])S('box',x,.93+h/2,z,.19,h,.21,0xd8e6e6,'plain');
  S('box',.05,.935,-.10,.62,.02,.42,0x6fa05a,'plain');S('cyl',.05,.955,-.10,.15,.03,.15,0x69c2cb,'plain');S('box',-.08,.97,.42,.40,.08,.22,GOLD,'chrome');S('ball',-.08,1.10,.42,.05,.05,.05,0xff4a38,'neon')}]
};
const COLUMNS=[['c1',-4.2],['c2',-1.9],['c3',1.9],['c4',4.2]],PORCH=3; // porch depth
// Grounds, relative to the middle of the block.
const EDGE=16.8,GATE=2; // fence line, and half the width of the gateway
const TREES=[['nw',-13.4,-13.4,1.1],['ne',13.4,-13.4,1.1],['w',-8.6,-13.8,.8],['e',8.6,-13.8,.8]];
const HEDGES=[['nw',-9.6,-6.2,7.6,.8],['ne',9.6,-6.2,7.6,.8],['path-w1',-2.6,-10.6,.7,3.6],['path-e1',2.6,-10.6,.7,3.6],['back-w',-7,15.6,13,.8],['back-e',7,15.6,13,.8]];
const CARS=[['car-w',-9.8,'sedan',0x15181b],['car-e',4.6,'suv',0x15181b]];

// ---------- Layout ----------
export function embassyLayout(cell,theme){
 const x=BLOCK.ix*cell,z=BLOCK.iz*cell,b={x,z:z+OZ,w:W,d:D,n:1,style:'stone',color:STONE,trim:CREAM,reserved:0,variant:0,lotZ:OZ,i:0,use:'embassy',purpose:'Your headquarters',name:'THE EMBASSY',seed:20261};
 return{ix:BLOCK.ix,iz:BLOCK.iz,x,z,theme,park:false,embassy:true,bs:[b],landmark:'The Embassy'}
}
export const embassySpawn=cell=>({x:BLOCK.ix*cell+ENTRANCE.x,y:BASE+.02,z:BLOCK.iz*cell+OZ+ENTRANCE.z,yaw:ENTRANCE.yaw,pitch:0});

// ---------- Protected ground ----------
// Wardens may not cross the fence. Positions here are world metres.
export const onGrounds=(x,z,cell,margin=0)=>Math.abs(x-BLOCK.ix*cell)<EDGE+margin&&Math.abs(z-BLOCK.iz*cell)<EDGE+margin;
// Where wardens wait while the player is inside: on the pavement in front of the gate, side by side.
export const gatePost=(cell,k)=>[BLOCK.ix*cell+k*GATE,BLOCK.iz*cell-EDGE-1.6];
// The next point to run to on the way from a to b without crossing the grounds: b itself, or a corner to go round.
export function around(ax,az,bx,bz,cell){
 const X=BLOCK.ix*cell,Z=BLOCK.iz*cell,R=EDGE+.6,C=EDGE+1.6,corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[X+i*C,Z+j*C]);
 const open=(p,q)=>{let lo=0,hi=1;for(const[a,d,m]of[[p[0],q[0]-p[0],X],[p[1],q[1]-p[1],Z]]){if(Math.abs(d)<1e-6){if(Math.abs(a-m)>=R)return true;continue}const u=(m-R-a)/d,v=(m+R-a)/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))}return lo>=hi};
 const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),b=[bx,bz],cost=(p,seen)=>{if(open(p,b))return len(p,b);let m=1e9;for(const c of corners)if(!seen.includes(c)&&open(p,c))m=Math.min(m,len(p,c)+cost(c,[...seen,c]));return m};
 const a=[ax,az];if(open(a,b))return b;let best=b,min=1e9;for(const c of corners){if(len(a,c)<.7||!open(a,c))continue;const v=len(a,c)+cost(c,[c]);if(v<min){min=v;best=c}}return best
}

// ---------- Building ----------
const seedOf=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
// Everything made inside gets IDs under this name, so entries never shift one another's saved damage.
function named(ch,name,make){ch.ns='embassy/'+name+'#';ch.nsCount=0;const r=make();ch.ns='';ch.nsCount=0;return r}

export function buildEmbassy(E,ch,l){
 const roof=BASE+WALL+.24,b={...l.bs[0],base:BASE,roof,parts:[],support:[],floors:[BASE],rooms:[{authored:true}],doors:[],collapsing:false,ch,setback:()=>1,liftX:l.x,liftZ:l.bs[0].z};
 ch.buildings.push(b);
 if(!ch.detail){distant(E,ch,l,b,roof);return}
 shell(E,ch,b);inside(E,ch,b);roofs(E,ch,b,roof);porch(E,ch,b,roof);grounds(E,ch,l)
}
// Seen from two or more blocks away.
function distant(E,ch,l,b,roof){
 E.box(ch,b.x,roof/2,b.z,W,roof,D,STONE,null,'paint');E.box(ch,b.x,roof+.2,b.z,W+.5,.5,D+.5,CREAM,null,'concrete');
 for(const[side,s]of[['n',-1],['s',1]])for(const[,u,w,lo,hi]of WALLS.find(q=>q.side===side).openings)E.box(ch,b.x+u,BASE+(lo+hi)/2,b.z+s*(D/2+.02),w,hi-lo,.04,0x2c3a42,null,'metal');
 const z=b.z-D/2-PORCH/2;E.box(ch,b.x,4.45,z,10,.75,PORCH,CREAM,null,'concrete');E.shape(ch,b.x,5.6,z,PORCH,1.6,10.4,CREAM,'prism','concrete',null,0,Math.PI/2);for(const[,x]of COLUMNS)E.shape(ch,b.x+x,2.15,z-PORCH/2+.5,.6,3.9,.6,CREAM,'cyl','concrete');
 E.box(ch,l.x,.16,l.z,EDGE*2,.05,EDGE*2,0x86a05a,null,'grass')
}
function shell(E,ch,b){
 E.floor(ch,b.x,BASE-.10,b.z,W+.4,.20,D+.4,0x9b978c,'concrete');
 for(const{name,side,openings}of WALLS){
  const isX=side==='e'||side==='w',s=side==='e'||side==='s'?1:-1,len=isX?D:W,line=(isX?b.x:b.z)+s*(isX?W:D)/2,end=len/2+(isX?-T/2:T/2);
  // u runs along the wall, v is the height above the floor, out points away from the building.
  const at=(u,v,out)=>isX?[line+s*out,BASE+v,b.z+u]:[b.x+u,BASE+v,line+s*out];
  const put=(p,u,v,out,w,h,t,c,m='paint')=>{const[x,y,z]=at(u,v,out);E.box(ch,x,y,z,isX?t:w,h,isX?w:t,c,p,m)};
  const panel=(id,label,u,w,o={})=>named(ch,'wall.'+name+'.'+id,()=>{const[x,y,z]=at(u,WALL/2,0);return E.part(ch,label,x,y,z,isX?T:w,WALL,isX?w:T,STONE,{b,level:0,...o})});
  const trim=(p,u,w)=>{put(p,u,.35,.05,w,.70,T+.02,CREAM,'concrete');put(p,u,WALL-.16,.10,w,.32,T+.10,CREAM,'concrete')};
  let from=-end,last='start';
  for(const[id,u,w,lo,hi]of[...openings,['end',end,0,0,0]]){
   const a=from,c=u-w/2;if(c-a>.02){const p=panel('pier-'+last,'Embassy wall',(a+c)/2,c-a,{support:true});put(p,(a+c)/2,WALL/2,0,c-a+.004,WALL,T,STONE);trim(p,(a+c)/2,c-a+.004)}
   from=u+w/2;last=id;if(id==='end')break;
   if(id==='door'){frontDoor(E,ch,b,{isX,s,u,w,hi,at,put,name});continue}
   const p=panel(id,'Embassy window',u,w),mid=(lo+hi)/2,wh=hi-lo;p.window=true;
   if(lo>0)put(p,u,lo/2,0,w,lo,T,STONE);put(p,u,(hi+WALL)/2,0,w,WALL-hi,T,STONE);trim(p,u,w);put(p,u,mid,.02,w,wh,.03,0xeaf6f6,'glass');
   for(const k of[-1,1]){put(p,u+k*(w/2-.045),mid,.03,.09,wh,.12,CREAM,'plain');put(p,u,mid+k*(wh/2-.045),.03,w,.09,.12,CREAM,'plain');put(p,u+k*(w/2+.09),mid,.19,.18,wh+.1,.08,CREAM,'concrete')}
   const bars=p.entries.length;put(p,u,mid,.03,.05,wh,.08,CREAM,'plain');put(p,u,lo+wh*.68,.03,w,.05,.08,CREAM,'plain');for(const e of p.entries.slice(bars))e.bar=true;put(p,u,lo-.05,.22,w+.5,.10,.24,CREAM,'concrete');put(p,u,hi+.14,.21,w+.5,.24,.16,CREAM,'concrete')
  }
 }
}
function frontDoor(E,ch,b,{isX,s,u,w,hi,at,put,name}){
 named(ch,'wall.'+name+'.door',()=>{
  const[x,y,z]=at(u,WALL/2,0),p=E.part(ch,'Embassy front door',x,y,z,isX?T:w,WALL,isX?w:T,STONE,{b,level:0,solid:false}),[hx,hy,hz]=at(u,(hi+WALL)/2,0);
  E.collider(ch,hx,hy,hz,isX?T:w,WALL-hi,isX?w:T,p);put(p,u,(hi+WALL)/2,0,w,WALL-hi,T,STONE);
  for(const k of[-1,1])put(p,u+k*(w/2+.10),hi/2,.20,.24,hi,.12,CREAM,'concrete');put(p,u,hi+.14,.22,w+.7,.28,.20,CREAM,'concrete');put(p,u,.02,.35,w+.2,.05,.9,IRON,'rubber');
  b.doors.push({side:name[0],x,z});E.hangDoor(ch,p,b,isX,s,at(u,0,0),w,hi,NAVY,true)
 })
}
function inside(E,ch,b){
 const own=[];
 for(const{name,area:[x0,x1,z0,z1],floor:[mat,c],lights}of ROOMS){
  E.shape(ch,b.x+(x0+x1)/2,BASE+.012,b.z+(z0+z1)/2,x1-x0,1,z1-z0,c,'plane',mat);
  lights.forEach(([x,z])=>E.addLight(ch,b.x+x,BASE+3.9,b.z+z,b))
 }
 for(const{name,along,at,from,to,doors}of PARTITIONS){
  const X=along==='x',DW=1.4,DH=2.5;
  const put=(id,label,a,c,lo,hi,frame)=>named(ch,'partition.'+name+'.'+id,()=>{
   const m=(a+c)/2,l=c-a,x=b.x+(X?m:at),z=b.z+(X?at:m),y=BASE+(lo+hi)/2,p=E.part(ch,label,x,y,z,X?l:.16,hi-lo,X?.16:l,CREAM,{b,level:0,kind:'furniture'});
   const bx=(du,v,w,h,t,c,mat)=>E.box(ch,x+(X?du:0),BASE+v,z+(X?0:du),X?w:t,h,X?t:w,c,p,mat);
   bx(0,(lo+hi)/2,l,hi-lo,.16,0xeee6d6,'paint');bx(0,WALL-.08,l,.16,.24,0xfaf7ef,'plain');
   if(frame){for(const k of[-1,1])bx(k*(DW/2-.04),DH/2,.10,DH,.24,0x6b4a32,'wood');bx(0,DH+.03,DW+.12,.10,.24,0x6b4a32,'wood')}else{bx(0,.08,l,.16,.20,0xfaf7ef,'plain');bx(0,1.02,l,.06,.20,0xfaf7ef,'plain')}
  });
  let a=from,last='start';for(const[id,c]of doors){put('after-'+last,'Interior wall',a,c-DW/2,0,WALL);put('over-'+id,'Doorway',c-DW/2,c+DW/2,DH,WALL,true);a=c+DW/2;last=id}put('after-'+last,'Interior wall',a,to,0,WALL)
 }
 for(const[name,kind,x,z,k,o]of FURNITURE)named(ch,name,()=>{
  if(!OWN[kind])return placeItem(E,ch,b,kind,x,z,k,{y:BASE,level:0,r:E.rand(seedOf(name)),spots:own,o});
  const[label,w,h,d,solid,build]=OWN[kind],p=E.part(ch,label,b.x+x,BASE+h/2,b.z+z,w,h,d,NAVY,{b,level:0,kind:'furniture',solid});build((g,dx,y,dz,sx,sy,sz,c,m,rx=0)=>E.shape(ch,b.x+x+dx,BASE+y,b.z+z+dz,sx,sy,sz,c,g,m,p,rx));
  if(kind==='charges'){ch.supply=p;E.sign(ch,'CHARGES · E',b.x+x,BASE+1.75,b.z+8.80,1.5,.36,'#3a1512','#ffd9a0',Math.PI,p)}
 })
 E.sign(ch,'WEAPONS ROOM',b.x,BASE+2.86,b.z+3.40,1.9,.36,'#1f3354','#f0dca4',Math.PI);
 // The activity spots collected in `own` are dropped on purpose: residents have no business in here.
}
// One roof panel per room, each carrying its ceiling and lights.
function roofs(E,ch,b,roof){
 for(const{name,area:[x0,x1,z0,z1],lights}of ROOMS)named(ch,'roof.'+name,()=>{
  const n=z0===-9,s=z1===9,w=x0===-14,e=x1===14,o=.35,a=x0-(w?o:0),c=x1+(e?o:0),f=z0-(n?o:0),g=z1+(s?o:0),x=b.x+(a+c)/2,z=b.z+(f+g)/2,W=c-a,D=g-f;
  const p=E.part(ch,'Embassy roof',x,roof-.12,z,W,.24,D,0xc9c2b2,{b,level:1,kind:'roof',solid:false});E.floor(ch,x,roof-.12,z,W,.24,D,0xc9c2b2,'concrete',p);
  E.box(ch,b.x+(x0+x1)/2,BASE+WALL-.02,b.z+(z0+z1)/2,x1-x0,.03,z1-z0,0xf6f2e8,p,'ceiling');
  for(const[u,v]of lights){E.box(ch,b.x+u,BASE+WALL-.07,b.z+v,1.0,.07,1.0,GOLD,p,'metal');E.box(ch,b.x+u,BASE+WALL-.12,b.z+v,.84,.05,.84,0xfff0d4,p,'glow')}
  const rail=(x,z,w,d)=>{E.box(ch,x,roof+.38,z,w,.76,d,CREAM,p,'concrete');E.box(ch,x,roof+.80,z,w+.12,.12,d+.12,CREAM,p,'concrete')};
  if(n)rail(x,b.z+f+.15,W,.3);if(s)rail(x,b.z+g-.15,W,.3);if(w)rail(b.x+a+.15,z,.3,D);if(e)rail(b.x+c-.15,z,.3,D)
 })
}
function porch(E,ch,b,roof){
 const z=b.z-D/2-PORCH/2,front=b.z-D/2-PORCH;
 E.floor(ch,b.x,BASE-.10,z-.1,10.6,.20,PORCH+.2,0xcfc6b2,'concrete');E.shape(ch,b.x,BASE+.012,z,10.2,1,PORCH,0xe9e4d6,'plane','marble');
 for(const[id,x]of COLUMNS)named(ch,'porch.'+id,()=>{const cx=b.x+x,cz=front+.5,p=E.part(ch,'Column',cx,BASE+1.95,cz,.7,3.9,.7,CREAM,{b,level:0});E.box(ch,cx,BASE+.12,cz,.84,.24,.84,CREAM,p,'concrete');E.shape(ch,cx,BASE+2,cz,.60,3.6,.60,CREAM,'cyl','concrete',p);E.box(ch,cx,BASE+3.80,cz,.80,.20,.80,CREAM,p,'concrete')});
 named(ch,'porch.pediment',()=>{
  const y=BASE+4.27,p=E.part(ch,'Portico',b.x,y+.85,z,10.4,2.5,PORCH,CREAM,{b,level:1,kind:'roof',solid:false});E.floor(ch,b.x,y,z,10,.74,PORCH,CREAM,'concrete',p);
  E.box(ch,b.x,y+.42,z,10.5,.12,PORCH+.3,CREAM,p,'concrete');E.shape(ch,b.x,y+1.28,z,PORCH+.2,1.6,10.4,CREAM,'prism','concrete',p,0,Math.PI/2);
  E.shape(ch,b.x,y+1.15,front-.11,.8,.08,.8,GOLD,'cyl','chrome',p,Math.PI/2);E.shape(ch,b.x,y+1.15,front-.14,.56,.08,.56,NAVY,'cyl','plain',p,Math.PI/2);
  E.box(ch,b.x,BASE+3.86,z,.5,.07,.5,0xffe1ae,p,'glow');E.sign(ch,'THE EMBASSY',b.x,y,front-.02,4.4,.56,'#1f3354','#f0dca4',Math.PI,p)
 });
 E.addLight(ch,b.x,BASE+3.6,z)
}
// Lawns, gate, fence, flagpole and the pavement around them.
function grounds(E,ch,l){
 const{x,z}=l,lawn=(u,v,w,d)=>E.box(ch,x+u,.165,z+v,w,.05,d,0x86a05a,null,'grass'),south=OZ+D/2,north=OZ-D/2;
 for(const k of[-1,1]){lawn(k*9.45,(north-EDGE)/2-.1,14.2,north+EDGE-.6);lawn(k*15.4,OZ,2.3,D+.6)}lawn(0,(south+EDGE)/2+.1,EDGE*2-.5,EDGE-south-.5);
 for(const[id,u,v,s]of TREES)named(ch,'tree.'+id,()=>E.tree(ch,x+u,z+v,s));
 for(const[id,u,v,w,d]of HEDGES)named(ch,'hedge.'+id,()=>{const p=E.part(ch,'Hedge',x+u,.58,z+v,w,.85,d,HEDGE,{kind:'prop'}),n=Math.round(Math.max(w,d)/.6);for(let i=0;i<n;i++){const t=(i+.5)/n-.5;E.shape(ch,x+u+(w>d?t*w:0),.60,z+v+(w>d?0:t*d),1.0,1.0,1.0,i%2?HEDGE:0x5a7f42,'sphere','leaf',p,0,i*1.7)}});
 named(ch,'flagpole',()=>{const u=x-5.6,v=z-11,p=E.part(ch,'Flagpole',u,4.7,v,.3,9.2,.3,0xd8dadb,{kind:'prop'});E.shape(ch,u,.30,v,1.1,.35,1.1,CREAM,'cyl','concrete',p);E.shape(ch,u,4.7,v,.10,9,.10,0xd8dadb,'cyl','metal',p);E.shape(ch,u,9.28,v,.22,.22,.22,GOLD,'ball','chrome',p);
  // The flag: a gold sun on navy, in strips that ripple.
  for(let i=0;i<8;i++)E.shape(ch,u+.22+i*.32,8.2,v+Math.sin(i*.9)*.07,.34,1.6,.03,NAVY,'box','fabric',p,0,-Math.cos(i*.9)*.2);for(const k of[-1,1])E.shape(ch,u+1.35,8.2,v+k*.075,.8,.02,.8,GOLD,'cyl','fabric',p,Math.PI/2)});
 // Fence: panels of about 4 m, named by side and number.
 const post=(id,u,v,big)=>named(ch,'fence.'+id,()=>{const h=big?2.9:2.3,w=big?.8:.42,p=E.part(ch,big?'Gate pier':'Fence post',x+u,.14+h/2,z+v,w,h,w,STONE,{kind:'prop'});E.box(ch,x+u,.14+h/2,z+v,w,h,w,STONE,p,'concrete');E.box(ch,x+u,.14+h+.06,z+v,w+.16,.12,w+.16,CREAM,p,'concrete');if(big){E.shape(ch,x+u,.14+h+.36,z+v,.46,.46,.46,0xffe1ae,'ball','glow',p);E.addLight(ch,x+u,.14+h+.3,z+v)}});
 const rail=(id,u,v,len,X)=>named(ch,'fence.'+id,()=>{const p=E.part(ch,'Embassy fence',x+u,1.24,z+v,X?len:.16,2.2,X?.16:len,IRON,{kind:'prop'}),bx=(t,y,w,h,d,c,m)=>E.box(ch,x+u+(X?t:0),y,z+v+(X?0:t),X?w:d,h,X?d:w,c,p,m),n=Math.round(len/.3);
  bx(0,.34,len,.44,.24,STONE,'concrete');bx(0,.78,len,.05,.05,IRON,'metal');bx(0,2.02,len,.05,.05,IRON,'metal');for(let i=0;i<n;i++)bx((i+.5)*len/n-len/2,1.42,.035,1.7,.035,IRON,'metal')});
 const N=8,step=EDGE*2/N;
 for(const[side,X,k]of[['south',true,1],['west',false,-1],['east',false,1]])for(let i=0;i<N;i++){const t=-EDGE+(i+.5)*step;rail(side+'.'+i,X?t:k*EDGE,X?k*EDGE:t,step,X);if(i)post(side+'.post'+i,X?t-step/2:k*EDGE,X?k*EDGE:t-step/2)}
 for(const[cx,cz,id]of[[-1,-1,'nw'],[1,-1,'ne'],[-1,1,'sw'],[1,1,'se']])post('corner.'+id,cx*EDGE,cz*EDGE);
 for(const[k,id]of[[-1,'west'],[1,'east']]){const run=(EDGE-GATE-.4)/4;for(let i=0;i<4;i++){rail('north-'+id+'.'+i,k*(GATE+.4+(i+.5)*run),-EDGE,run,true);if(i)post('north-'+id+'.post'+i,k*(GATE+.4+i*run),-EDGE)}post('gate.'+id,k*(GATE+.4),-EDGE,true)}
 // The street side matches every other block: lamps, signals, trees and kerbside cars.
 for(const[sx,sz,id]of[[-1,-1,'nw'],[1,-1,'ne'],[-1,1,'sw'],[1,1,'se']]){named(ch,'street.tree.'+id,()=>E.tree(ch,x+sx*19.2,z+sz*14.6,.85));named(ch,'street.lamp.'+id,()=>E.lamp(ch,x+sx*20,z+sz*7.8,sx>0?0:Math.PI));named(ch,'street.signal.'+id,()=>E.traffic(ch,x+sx*20.6,z+sz*20.6,sx,sz))}
 for(const[id,u,type,c]of CARS)named(ch,'street.'+id,()=>E.car(ch,x+u,z-22.25,c,Math.PI/2,type))
}
