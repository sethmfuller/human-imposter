// Homes that look lived in: fireplaces, shelves, family pictures, showers, kitchen islands, and what people leave lying about.
// livedIn() runs after the floor plan, so the pieces it adds come last on their floor and no saved damage moves; it has random numbers of its own.
// wallsOf() is pure and tested in tests/.
import {tiny} from './upholstery.js';

// Floor plans people live in.
export const HOMES=new Set(['house','bedrooms','flat']);
const pk=(q,a)=>a[Math.floor(q()*a.length)],GOLD=0xc9a24a,OAK=0x8a6240,CREAMY=0xf0ece2,TONE=[0x7f9aa0,0xb5654a,0xe6dcc6,0xc9a24a,0x6d7a5a,0x9a6a5e];

const frame=(I,q,x,y,w,h,z=0)=>{I.b(x,y,z,w,h,.03,pk(q,[0x2a2320,0xb08d4a,0xefe9dc,0x8a6240]),'wood');I.b(x,y,z+.017,w-.05,h-.05,.004,0xf6f1e6,'plain');
 // A portrait of somebody in the family, or a view.
 const W=w*.62,H=h*.62;if(q()<.55){I.b(x,y,z+.020,W,H,.003,pk(q,[0x9fb8c0,0xc9b08a,0x8a9a7a,0xb89a92]),'plain');const s=pk(q,[0xf0c8a0,0xc98f63,0x8a5a3c,0xe0ac82]);I.g('cyl',x,y-H*.36,z+.022,W*.62,.004,H*.55,pk(q,TONE),'plain',Math.PI/2);I.b(x,y-H*.62,z+.0195,W*.9,H*.24,.003,0xf6f1e6,'plain');I.g('cyl',x,y+H*.06,z+.024,H*.34,.004,H*.40,s,'plain',Math.PI/2);I.g('cyl',x,y+H*.17,z+.0235,H*.38,.004,H*.28,pk(q,[0x2a1e16,0x6b4a2c,0xb98a4a,0x8a8a88]),'plain',Math.PI/2)}
 else{const c=pk(q,[0x9fc6d8,0xe8b88a,0xb8cfc0]);I.b(x,y,z+.020,W,H,.003,c,'plain');I.g('cyl',x+W*.22,y+H*.2,z+.022,H*.2,.003,H*.2,0xfff2cf,'plain',Math.PI/2);I.b(x,y-H*.22,z+.0225,W,H*.22,.002,0x7a9aa0,'plain');I.b(x,y-H*.38,z+.024,W,H*.24,.002,pk(q,[0x5f7a4a,0x4a6272,0x9a7a4a]),'plain')}};
const things=(I,q,x0,x1,y,z)=>{for(let x=x0+.08;x<x1-.06;){const k=Math.floor(q()*6),w=[.13,.22,.16,.20,.12,.17][k];if(x+w>x1)break;const c=pk(q,TONE),m=x+w/2;
  if(k===0)I.g('f_vase',m,y+.11,z,.12,.22,.12,c,'ceramic');else if(k===1)for(let i=0;i<4;i++)I.b(x+.025+i*.048,y+.10+q()*.015,z,.042,.21,.15,pk(q,TONE),'plain');else if(k===2){I.g('f_pot',m,y+.06,z,.13,.12,.13,CREAMY,'ceramic');I.g('f_fern',m,y+.20,z,.32,.24,.32,0x6f9550,'fabric')}else if(k===3)I.b(m,y+.10,z,.16,.20,.02,OAK,'wood',-.12);else if(k===4){I.g('cyl',m,y+.05,z,.075,.10,.075,0xf4ead2,'plain');I.g('ball',m,y+.12,z,.018,.035,.018,0xffd9a0,'glow')}else I.g('f_bowl',m,y+.045,z,.17,.09,.17,c,'ceramic');x+=w+.04+q()*.09}};

// Like ITEMS in purposes.js. What is drawn differs by I.q, a stream for looks only.
export const HOME_ITEMS={
 fireplace:['Fireplace',1.9,2.9,.46,(I,r,o)=>{const q=tiny(r()*1e6),H=o.h||2.95,brick=o.c;
  // The breast up to the ceiling, the surround, and the fire in it.
  for(const k of[-1,1])I.b(k*.70,.62,-.04,.44,1.24,.36,brick?0x9a5f4c:0xe9e2d4,brick?'brick':'paint');I.b(0,1.10,-.04,.98,.28,.36,brick?0x9a5f4c:0xe9e2d4,brick?'brick':'paint');I.b(0,(H+1.24)/2,-.06,1.84,H-1.24,.32,brick?0x9a5f4c:0xe9e2d4,brick?'brick':'paint');
  I.g('pane',0,.52,-.02,.98,.90,1,0xffffff,'hearth');I.b(0,.035,.10,1.86,.07,.46,0x3a3e40,'marble');I.b(0,.99,.142,1.0,.05,.012,GOLD,'chrome');for(const k of[-1,1])I.b(k*.485,.53,.142,.03,.90,.012,GOLD,'chrome');
  for(const k of[-1,1]){I.b(k*.72,.62,.17,.26,1.12,.07,CREAMY,'paint');I.b(k*.72,.62,.21,.16,.86,.015,0xfaf7ee,'paint');I.b(k*.72,.13,.18,.30,.14,.10,CREAMY,'paint')}I.b(0,1.16,.17,1.72,.16,.08,CREAMY,'paint');I.b(0,1.27,.13,1.88,.06,.26,brick?OAK:CREAMY,brick?'wood':'paint');
  things(I,q,-.88,-.42,1.30,.14);things(I,q,.42,.88,1.30,.14);I.g('f_disc',0,1.98,.112,.92,.03,.92,GOLD,'wood',Math.PI/2);I.g('f_disc',0,1.98,.130,.84,.012,.84,0xcfdde0,'chrome',Math.PI/2);
  // Logs in a basket and the irons beside it.
  for(let i=0;i<5;i++)I.g('cyl',-1.02+(i%3)*.10+(i>2?.05:0),.13+(i>2?.09:0),.14,.10,.34,.10,0x7a5a3c,'wood',Math.PI/2);for(const k of[0,1])I.g('cyl',.98+k*.05,.42,.16,.014,.72,.014,0x1c1e20,'metal',0,0,k*.05);I.spot('look',0,1.35,2,{front:0})},{fc:1.0}],
 sideboard:['Sideboard',1.7,1.0,.44,(I,r)=>{const q=tiny(r()*1e6),c=pk(q,[OAK,0x6b4a32,0x5f7a78,0xe6ddcb]),m=c===OAK||c===0x6b4a32?'wood':'paint';I.b(0,.52,0,1.64,.66,.40,c,m);I.b(0,.87,0,1.70,.035,.44,m==='wood'?c:OAK,'wood');for(const a of[-1,1])for(const b of[-1,1])I.g('f_leg',a*.74,.10,b*.15,.05,.20,.05,OAK,'wood');for(const k of[-1.5,-.5,.5,1.5]){I.b(k*.405,.52,.205,.385,.60,.016,c,m);I.b(k*.405,.52,.214,.27,.48,.010,c,m);I.g('ball',k*.405+(k%1.5?.15:-.15)*Math.sign(k),.56,.225,.03,.03,.03,GOLD,'chrome')}I.g('f_vase',-.66,1.0,0,.16,.23,.16,0x7f9aa0,'ceramic');I.g('cyl',-.66,1.12,0,.018,.12,.018,GOLD,'chrome');I.g('f_shade',-.66,1.26,0,.32,.22,.32,0xffe3b0,'glow');things(I,q,-.40,.78,.89,0);I.spot('browse',0,.70,2,{front:0})},{fc:.7}],
 gallery:['Family pictures',1.9,2.3,.06,(I,r)=>{const q=tiny(r()*1e6);for(const[x,y,w,h]of[[-.55,1.72,.56,.72],[.02,1.92,.42,.34],[.02,1.52,.42,.34],[.52,1.72,.46,.60],[-.62,1.18,.40,.26],[-.10,1.16,.52,.28],[.50,1.20,.34,.34]])frame(I,q,x,y,w,h)},{fc:.5,hang:1}],
 wallshelf:['Wall shelves',1.5,2.2,.26,(I,r)=>{const q=tiny(r()*1e6);for(const y of[1.35,1.80]){I.b(0,y,0,1.45,.035,.25,OAK,'wood');for(const k of[-1,1]){I.b(k*.55,y-.028,-.01,.018,.02,.22,0x1c1e20,'metal');I.b(k*.55,y-.07,-.12,.018,.10,.018,0x1c1e20,'metal')}things(I,q,-.72,.72,y+.0175,0)}},{fc:.5,hang:1}],
 island:['Kitchen island',1.8,1.0,1.35,(I,r)=>{const q=tiny(r()*1e6),c=pk(q,[0x3f5a5e,0x5f6f58,0x51637a]);I.b(0,.48,-.28,1.66,.78,.62,c,'paint');I.b(0,.05,-.28,1.58,.10,.54,0x24282a,'plain');I.b(0,.90,-.16,1.80,.06,.96,0xb48a5c,'wood');for(const k of[-1,0,1]){I.b(k*.54,.50,-.595,.50,.66,.016,c,'paint');I.g('cyl',k*.54,.74,-.615,.20,.014,.014,GOLD,'chrome');I.b(k*.54,.50,.035,.50,.66,.014,c,'paint')}for(const k of[-.46,.46]){I.g('cyl',k,.62,.48,.36,.05,.36,OAK,'wood');I.b(k,.67,.48,.36,.07,.36,0xc9b08a,'fabric');for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;I.g('cyl',k+Math.cos(a)*.13,.31,.48+Math.sin(a)*.13,.03,.62,.03,0x1c1e20,'metal',Math.sin(a)*.09,0,-Math.cos(a)*.09)}I.spot('eat',k,.46,2,{h:.70,front:.55})}
  I.b(-.38,.945,-.26,.46,.025,.30,0x7a5236,'wood');I.b(-.46,.985,-.26,.24,.10,.13,0xc98a45,'fabric');for(let i=0;i<3;i++)I.b(-.30+i*.035,.975,-.26,.022,.075,.12,0xe0b06a,'fabric',0,0,-.25);I.b(-.38,.965,-.10,.26,.010,.028,0xd9dcde,'chrome');I.g('f_bowl',.36,.985,-.24,.32,.12,.32,CREAMY,'ceramic');for(let i=0;i<7;i++)I.g('ball',.36+Math.cos(i*2.4)*.075*(i?1:0),1.03+(i<2?.04:0),-.24+Math.sin(i*2.4)*.075*(i?1:0),.085,.082,.085,i%3?0xb8402e:0x8fae4a,'plain')},{fc:.5,bc:.8}],
 shower:['Shower',.95,2.2,.95,(I)=>{I.b(0,.04,0,.95,.08,.95,0xf6f5f1,'ceramic');I.b(0,1.14,-.455,.95,2.12,.03,0xdfeaec,'tiles');I.b(-.455,1.14,0,.03,2.12,.95,0xdfeaec,'tiles');I.g('cyl',0,1.30,-.41,.024,1.5,.024,GOLD,'chrome');I.g('cyl',0,2.05,-.26,.024,.32,.024,GOLD,'chrome',Math.PI/2);I.g('cyl',0,2.03,-.10,.26,.025,.26,GOLD,'chrome');I.g('cyl',0,.085,.0,.10,.01,.10,0x8c9394,'chrome');I.b(.30,1.15,-.40,.26,.02,.10,0xc9cdcf,'chrome');for(let i=0;i<3;i++)I.g('cyl',.22+i*.08,1.24,-.40,.055,.16,.055,[0x7f9aa0,0xb5654a,0xe6dcc6][i],'plain');
  // A curtain, drawn halfway.
  I.g('cyl',0,2.06,.45,.022,.95,.022,GOLD,'chrome',0,0,Math.PI/2);for(let i=0;i<7;i++)I.g('cyl',-.42+i*.072,1.10,.45+(i%2)*.025,.09,1.88,.07,i%2?0xf4f1e8:0xe3ebe8,'plain')},{fc:.5}],
 towels:['Towel rail',.8,1.5,.14,(I)=>{for(const y of[1.05,1.42])I.g('cyl',0,y,.03,.022,.74,.022,GOLD,'chrome',0,0,Math.PI/2);for(const[x,y,w,l,c]of[[-.16,1.42,.32,.44,0xb5654a],[.19,1.42,.26,.34,0xf4f1e8],[.05,1.05,.44,.34,0x7f9aa0]]){I.g('f_block',x,y-l/2+.012,.050,w,l,.018,c,'carpet');I.g('f_block',x,y-l*.36,.014,w,l*.72,.016,c,'carpet');I.g('f_block',x,y+.012,.032,w,.022,.05,c,'carpet');I.g('f_block',x,y-l+.06,.060,w*.98,.022,.004,0xe6dcc6,'carpet')}},{fc:.3,hang:1}],
 coats:['Coat hooks',1.2,1.95,.32,(I,r)=>{const q=tiny(r()*1e6);I.b(0,1.72,-.13,1.16,.14,.03,OAK,'wood');for(let i=0;i<4;i++){const x=-.42+i*.28;I.g('cyl',x,1.70,-.09,.02,.08,.02,GOLD,'chrome',Math.PI/2);if(i===2&&q()<.6){I.g('cyl',x,1.62,-.04,.34,.02,.34,0xc9b08a,'fabric',1.2);I.g('ball',x,1.62,-.06,.18,.18,.12,0xc9b08a,'plain')}else{const c=pk(q,[0x2f4a63,0x7a4a3a,0x5a6a4e,0xb08a4a,0x3a3d43]);I.b(x,1.24,-.05,.25,.86,.15,c,'fabric');for(const k of[-1,1])I.b(x+k*.12,1.30,-.04,.09,.66,.11,c,'fabric')}}
  I.b(0,.24,-.02,1.10,.03,.26,OAK,'wood');for(const k of[-1,1])I.b(k*.52,.12,-.02,.03,.24,.26,OAK,'wood');for(let i=0;i<4;i++){const c=pk(q,[0x2a2320,0x8a5a34,0xb8402e,0xe6ddcb]),y=i<2?.255:.0,x=-.36+(i%2)*.44+(i<2?.08:0);for(const k of[-1,1]){I.b(x+k*.055,y+.045,.0,.085,.075,.26,c,'fabric');I.b(x+k*.055,y+.095,-.08,.08,.07,.10,c,'fabric')}}},{fc:.5,hang:1}],
 pouf:['Pouf',.6,.42,.6,(I,r)=>{const q=tiny(r()*1e6);I.b(0,.20,0,.60,.42,.60,pk(q,[0xb5654a,0xc9a24a,0x5c6e78,0xe6dcc6]),'fabric');I.b(.04,.425,0,.36,.02,.26,OAK,'wood',0,.3);I.g('cyl',.10,.47,.02,.07,.08,.07,CREAMY,'ceramic')}],
 petbed:['Dog bed',.8,.3,.62,(I)=>{I.b(0,.11,0,.80,.22,.62,0x8a7a68,'fabric');I.b(0,.17,.02,.58,.14,.42,0xe6dcc6,'fabric');I.g('ball',.30,.26,.14,.08,.08,.08,0xb8402e,'plain')},{}],
 tent:['Play tent',1.3,1.6,1.2,(I)=>{I.g('f_tent',0,.76,0,1.22,1.48,1.10,0xefe4cc,'carpet');for(const x of[-1,1])for(const z of[-1,1])I.g('cyl',x*.05,1.52,z*.05,.022,.26,.022,0xc7a67a,'wood',z*.36,0,x*-.38);I.b(0,.06,0,.95,.12,.85,0x8fb0b8,'fabric');I.g('f_pillow',.1,.22,-.2,.42,.40,.18,0xe9c95a,'fabric',-.7);I.g('ball',.22,.20,.12,.20,.20,.20,0x9a6a4a,'fabric');I.g('ball',.22,.35,.12,.15,.15,.15,0x9a6a4a,'fabric');for(const k of[-1,1])I.g('ball',.22+k*.06,.42,.12,.06,.06,.04,0x9a6a4a,'fabric')},{fc:.3}]
};

// The faces of inner walls that look into a room R=[x0,x1,z0,z1]: k is the way furniture against it faces, at the plane of the wall, lo and hi how far it runs.
export function wallsOf(R,walls,thick=.075){
 const out=[];for(const q of walls){if(q.head)continue;const[a,b,c,d]=q.alongX?[R[0],R[1],R[2],R[3]]:[R[2],R[3],R[0],R[1]],at=q.alongX?q.v:q.u,mid=q.alongX?q.u:q.v,s=(c+d)/2>at?1:-1,edge=s>0?c:d,lo=Math.max(a,mid-q.l/2),hi=Math.min(b,mid+q.l/2);
  if(Math.abs(edge-at)<.25&&hi-lo>.6)out.push({k:q.alongX?(s>0?0:2):(s>0?1:3),at:at+s*thick,s,lo,hi,alongX:q.alongX})}return out.sort((a,b)=>(b.hi-b.lo)-(a.hi-a.lo))}

// Does something that hangs on an outer wall cover a window there? The measures are those of facade(): how wide a piece is glazed, and where it stands.
export const covers=(p,windows,gap=.1)=>windows.some(P=>{const q=P.inside,al=q.isX?Math.abs(P.z-p.z):Math.abs(P.x-p.x),off=q.isX?Math.abs(P.x-p.x):Math.abs(P.z-p.z),w=q.isX?p.d:p.w;return off<.6&&al<(q.ww+w)/2-gap});

// at: what furnish() knows: rooms [kind,[x0,x1,z0,z1]], walls, lamps, and its put() and hug().
export function livedIn(E,ch,b,{f,y,h,rooms,walls,lamps,put,hug,slab,above}){
 const q=tiny(b.seed+f*131+7),X=b.x,Z=b.z,top=h-.29;
 const against=(kind,R,o={},tries=[.5,.25,.75,.1,.9])=>{const w=HOME_ITEMS[kind][1],d=HOME_ITEMS[kind][3];for(const g of wallsOf(R,walls)){if(g.hi-g.lo<w)continue;for(const t of tries){const m=g.lo+w/2+(g.hi-g.lo-w)*t,n=g.at+g.s*(d/2+.005),p=put(kind,g.alongX?m:n,g.alongX?n:m,g.k,{...o,r:q});if(p)return p}}return null};
 const spare=(kind,R,t=.5)=>against(kind,R)||hug('s',kind,R,t,{r:q})||hug('e',kind,R,t,{r:q})||hug('w',kind,R,t,{r:q});
 let fire=0;
 for(const[kind,R]of rooms){const w=R[1]-R[0],d=R[3]-R[2],mu=(R[0]+R[1])/2,mv=(R[2]+R[3])/2;if(w<1.6||d<1.6)continue;
  if(kind==='living'){
   if(!fire){const o={h:top,c:q()<.45};let p=against('fireplace',R,o);
    // In open flats the chimney stands free between kitchen and living room, with chairs in front of it.
    if(!p&&w>6)for(const u of[mu+w*.2,mu+w*.08,mu-w*.1,mu+w*.3]){p=put('fireplace',u,R[2]+.4,0,{...o,room:R,r:q});if(p){const c=pk(q,[0xb5654a,0x5c6e78,0x6d7a5a]);put('rug',u,R[2]+2.3,0,{room:R,r:q});for(const k of[-1,1])put('armchair',u+k*1.0,R[2]+2.75,2,{room:R,r:q,c});put('pouf',u,R[2]+2.0,0,{room:R,r:q});break}}
    if(p){fire=1;E.addLight(ch,p.x+(Math.abs(p.w)<1?Math.sign(X+mu-p.x)*1.0:0),y+.6,p.z+(Math.abs(p.w)<1?0:Math.sign(Z+mv-p.z)*1.0),b,0xff9a4a)}}
   against('gallery',R)||against('wallshelf',R);spare('sideboard',R,.4);against('wallshelf',R);for(const[u,v]of[[mu+.6,mv+1.2],[mu-1,mv+1.2],[mu+1.2,mv-1],[mu,mv+.9]])if(put('pouf',u,v,0,{room:R,r:q}))break;if(q()<.5)hug('s','petbed',R,.95,{r:q});against('coats',R,{},[.9,.1,.5])
  }else if(kind==='kitchen'){
   for(const[u,v,k]of[[mu+w*.18,mv,0],[mu,mv,0],[mu+w*.25,mv,2],[mu-w*.2,mv,1],[mu+w*.2,mv,1]])if(put('island',u,v,k,{room:R,r:q})){lamp(u,v,k);break}
   against('wallshelf',R);against('sideboard',R)
  }else if(kind==='bath'){for(const s of['e','n','s','w'])if(hug(s,'shower',R,1,{r:q})||hug(s,'shower',R,0,{r:q}))break;against('towels',R);
   for(const[c,s]of[[0x7f9aa0,1],[0xf4f1e8,.86]])E.shape(ch,X+mu,y+.030+(s<1?.004:0),Z+mv,.95*s,.022,.62*s,c,'f_block','carpet',slab||null)
  }else{against('gallery',R);if(kind==='kids'){put('tent',mu,mv+.4,0,{room:R,r:q})||['s','e','w'].some(k=>hug(k,'tent',R,.1,{r:q})||hug(k,'tent',R,.9,{r:q}));against('wallshelf',R)}else{against('sideboard',R);against('wallshelf',R)}
   put('rug',mu+.3,mv+.3,1,{room:R,r:q})||put('rug',mu,mv,0,{room:R,r:q});hug('e','armchair',R,.1,{r:q})||hug('s','armchair',R,.9,{r:q})}
 }
 // Long bare walls get pictures and shelves, a few steps apart.
 for(const[kind,R]of rooms)if(kind!=='bath')for(const g of wallsOf(R,walls)){let n=0;for(let m=g.lo+1.1;m<g.hi-1&&n<3;m+=1.15){const what=(n+(b.seed&1))%2?'gallery':'wallshelf',e=g.at+g.s*(HOME_ITEMS[what][3]/2+.005);if(put(what,g.alongX?m:e,g.alongX?e:m,g.k,{room:R,r:q})){n++;m+=1.6}}}
 // A carpet under every dining table.
 for(const p of b.parts)if(p.level===f&&p.name==='Dining table'&&p.entries.length){const c=pk(q,[0x8a4a42,0x47606e,0xb99a6c,0x6d7a5a]);for(const[i,k]of[c,0xe0d5be,c].entries())E.shape(ch,p.x,y+.024+i*.003,p.z,3.0-i*.12,.018,2.9-i*.12,k,'box','carpet',slab||null)}
 // Lamps low over the island.
 function lamp(u,v,k){for(const e of[-.45,.45]){const a=u+(k%2?0:e),c=v+(k%2?e:0);E.box(ch,X+a,y+(top+1.98)/2,Z+c,.014,top-1.98,.014,0x1c1e20,above,'metal');E.shape(ch,X+a,y+1.90,Z+c,.24,.18,.24,0x2f4a4c,'f_shade','metal',above);E.shape(ch,X+a,y+1.83,Z+c,.10,.10,.10,0xffe3b0,'ball','glow',above)}}
}
