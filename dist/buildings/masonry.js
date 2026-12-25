// Carved and cast pieces for the outside of buildings, all one unit in size so that they replace a plain box of the same measure:
// x runs along the wall, y upwards, and +z looks at the street. facade() in game.js scales and places them.
import * as THREE from '../vendor/three/three.module.min.js';
import {merge,crease,at as M,BOX,CYL} from '../vehicles/models.js';

// A quarter of a curve from a to b; `c` is the corner it bends towards.
const bend=(a,c,b,n=4)=>Array.from({length:n+1},(_,i)=>{const t=i/n,s=1-t;return[s*s*a[0]+2*s*t*c[0]+t*t*b[0],s*s*a[1]+2*s*t*c[1]+t*t*b[1]]});
// An outline seen from the side, [out, up], drawn anticlockwise and pulled along the wall.
function run(outline){
 const pts=outline.filter((p,i)=>!i||Math.hypot(p[0]-outline[i-1][0],p[1]-outline[i-1][1])>1e-4).map(p=>new THREE.Vector2(...p));
 const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts),{depth:1,bevelEnabled:false,steps:1});g.applyMatrix4(new THREE.Matrix4().set(0,0,-1,.5,0,1,0,0,1,0,0,0,0,0,0,1));return crease(g,32)
}
export const OUTLINES={
 // Cornice: a small step, a hollow, the drip, and a rounded lip on top.
 crown:[[-.5,-.5],[-.22,-.5],[-.22,-.36],[-.14,-.36],...bend([-.14,-.36],[-.12,-.06],[.24,-.02]),[.24,.06],[.34,.06],...bend([.34,.06],[.36,.30],[.5,.34],4),[.5,.5],[-.5,.5]],
 // Windowsill: slopes outwards, with a groove below from which the rain drips.
 sill:[[-.5,-.5],[.22,-.5],[.22,-.30],[.32,-.30],[.32,-.5],...bend([.44,-.5],[.5,-.5],[.5,-.3],2),...bend([.5,.02],[.5,.2],[.40,.24],2),[-.1,.5],[-.5,.5]],
 // Band between storeys: a fillet, a half round, a fillet.
 band:[[-.5,-.5],[.06,-.5],[.06,-.30],[.2,-.30],...bend([.2,-.30],[.5,-.30],[.5,0],3),...bend([.5,0],[.5,.26],[.26,.26],3),[.26,.36],[.1,.5],[-.5,.5]],
 // Console under a cornice or a balcony.
 bracket:[[-.5,-.5],...bend([-.34,-.5],[-.14,-.5],[-.12,-.30],4),...bend([-.12,-.30],[-.10,.04],[.20,.08],5),...bend([.20,.08],[.5,.08],[.5,.30],4),[.5,.5],[-.5,.5]]
};
const quads=(list)=>{const p=[];for(const[a,b,c,d]of list)p.push(...a,...b,...c,...a,...c,...d);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();return g};
// A closed block between a rectangle at the back and one in front; its edges are bevelled. x0, x1: how much narrower it is below and above.
function block(bx,by,taper=0){
 const at=(x,y,z,s=1)=>[x*(1-taper*(.5-y))*s,y,z],r=(k,z,ix=0,iy=0)=>{const x=.5-ix,y=.5-iy;return[at(-x,-y,z),at(x,-y,z),at(x,y,z),at(-x,y,z)][k]};
 const q=[[0,1,2,3].map(k=>r(k,.5,bx,by))];for(let k=0;k<4;k++){const n=(k+1)%4;q.push([r(k,.2),r(n,.2),r(n,.5,bx,by),r(k,.5,bx,by)],[r(k,-.5),r(n,-.5),r(n,.2),r(k,.2)])}return quads(q)
}
// Window surround, upright: stepped towards the opening on both edges.
function casing(){const s=run([[-.5,-.5],[.1,-.5],[.1,-.36],[.34,-.30],[.5,-.22],[.5,.22],[.34,.30],[.1,.36],[.1,.5],[-.5,.5]]);s.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI/2));return s}
// Louvred shutter leaves, two of them side by side in one frame.
function louver(){const L=[];for(const x of[-.46,.46])L.push({g:BOX,m:M(x,0,0,.08,1,1)});L.push({g:BOX,m:M(0,0,-.35,.9,.98,.3)});for(const y of[-.47,-.02,.47])L.push({g:BOX,m:M(0,y,0,.86,.06,1)});for(let i=0;i<16;i++)if(i!==7&&i!==8)L.push({g:BOX,m:M(0,-.43+i*.0573,.05,.86,.052,.34,.5)});return merge(L)}
// A ventilator seen from above, under its guard; y is up.
function fan(){const L=[{g:new THREE.TorusGeometry(.47,.03,8,28),m:M(0,.3,0,1,1,5,Math.PI/2)},{g:CYL,m:M(0,.1,0,.24,.7,.24)}];for(let i=0;i<5;i++){const a=i/5*Math.PI*2;L.push({g:BOX,m:new THREE.Matrix4().makeRotationY(a).multiply(M(.26,.05,0,.36,.07,.17,.5))})}
 for(const r of[.16,.27,.38])L.push({g:new THREE.TorusGeometry(r,.007,5,24),m:M(0,.62,0,1,1,8,Math.PI/2)});for(let i=0;i<4;i++)L.push({g:BOX,m:M(0,.62,0,.94,.08,.014,0,i*Math.PI/4)});return merge(L)}
// Satellite dish, looking to +z and up.
function dish(){const p=[];for(let i=0;i<=7;i++){const r=.46*i/7;p.push(new THREE.Vector2(Math.max(r,.001),r*r*.62))}for(let i=7;i>=0;i--){const r=.46*i/7;p.push(new THREE.Vector2(Math.max(r,.001),r*r*.62-.02))}
 const bowl=new THREE.LatheGeometry(p,26),t=new THREE.Matrix4().makeRotationX(.95);return merge([{g:bowl,m:M(0,.12,0).multiply(t)},{g:CYL,m:M(0,.12,0).multiply(t).multiply(M(0,.18,-.10,.022,.42,.022,-.5))},{g:CYL,m:M(0,.12,0).multiply(t).multiply(M(0,.38,0,.07,.10,.07))},{g:CYL,m:M(0,-.2,-.03,.05,.62,.05)},{g:BOX,m:M(0,-.48,-.03,.3,.04,.3)}])}
export function masonry(){
 const g={};for(const k in OUTLINES)g['m_'+k]=run(OUTLINES[k]);
 return{...g,m_key:block(.10,.06,.34),m_stone:block(.05,.09),m_casing:casing(),m_louver:louver(),m_fan:fan(),m_dish:dish()}
}
