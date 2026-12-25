// What the human soldiers look like. They are people, so they share no part with the residents: pale armour, one bright blue, and helmets without a face.
// Every piece hangs on the same joints as the simple resident (peopleGeometry() in models.js), so every pose fits. Colours are in the vertices.
import * as THREE from '../vendor/three/three.module.min.js';
import {merge,limb,at as M,BOX,CYL,SPH,machineGunGeometry,MG_MUZZLE} from '../vehicles/models.js';

export const BLUE=0x35b4ff;
const PLATE=0xe4e9eb,EDGE=0xaeb8be,SUIT=0x27313b,DARK=0x161c22,MARK=0x1f8fe0,SKIN=0x6e4530,SHADE=0x553322,LIP=0x7d4a3c,HAIR=0x2b2726,GREY=0x77736f,BERET=0x1c5fa8;
const box=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>({g:BOX,m:M(x,y,z,w,h,d,rx,ry,rz),c}),ball=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>({g:SPH,m:M(x,y,z,w,h,d,rx,ry,rz),c}),cyl=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>({g:CYL,m:M(x,y,z,w,h,d,rx,ry,rz),c}),body=(rows,seg,c)=>({g:limb(rows,seg),c}),both=f=>[1,-1].flatMap(f);
// The rifle keeps the shape it has in the player's hands: barrel to -z. body() in life.js lays it from the right hand to the left.
export const RIFLE_MUZZLE=MG_MUZZLE;
export function soldierGeometry(){
 const g={};
 g.torso=merge([body([[-.01,.148,.10],[.07,.142,.102,.004],[.17,.138,.10,.006],[.28,.156,.112,.010],[.37,.176,.114,.008],[.43,.182,.100],[.475,.164,.084,-.004],[.505,.10,.066,-.006],[.54,.060,.060,-.004]],14,SUIT),
  // Breast and back plate, the plates of the belly, a collar.
  body([[.215,.150,.112,.012],[.23,.172,.134,.014],[.30,.186,.146,.016],[.38,.196,.142,.010],[.435,.186,.120,.002],[.468,.140,.092,-.004]],16,PLATE),{g:limb([[.45,.098,.090],[.50,.094,.086],[.535,.086,.080],[.54,.07,.066]],14),c:EDGE},
  box(0,.175,.106,.20,.046,.030,EDGE),box(0,.120,.104,.19,.046,.028,EDGE),box(0,.030,.0,.315,.046,.225,DARK),...both(k=>[box(k*.085,.030,.118,.070,.075,.040,DARK),box(k*.150,.030,.05,.05,.085,.10,DARK)]),
  // The blue that says whose side they are on, front and back.
  box(-.085,.385,.148,.075,.060,.012,MARK),box(0,.31,.155,.020,.10,.010,EDGE),
  // The pack.
  box(0,.31,-.185,.27,.29,.12,EDGE),box(0,.31,-.250,.20,.20,.02,PLATE),box(0,.31,-.262,.030,.17,.012,MARK),cyl(.105,.36,-.215,.055,.26,.055,DARK),cyl(-.105,.36,-.215,.055,.26,.055,DARK),cyl(.105,.56,-.215,.010,.30,.010,DARK)]);
 g.pelvis=merge([body([[-.13,.05,.06],[-.10,.135,.102],[-.04,.158,.112,-.004],[.03,.154,.108],[.06,.149,.102]],14,SUIT),box(0,-.045,.100,.12,.13,.03,PLATE),...both(k=>[box(k*.165,-.055,.0,.030,.13,.15,PLATE,0,0,k*.10)])]);
 // The closed helmet: a smooth shell, a jaw guard, and a band of light where a face would be.
 g.helmet=merge([body([[-.03,.060,.062],[.03,.064,.068]],12,SUIT),body([[.045,.080,.088,.010],[.075,.102,.112,.014],[.13,.118,.132,.010],[.19,.122,.138,.002],[.25,.114,.130,-.006],[.295,.088,.102,-.012],[.322,.050,.060,-.014],[.330,.01,.01,-.014]],18,PLATE),
  box(0,.092,.118,.110,.060,.050,EDGE,-.15),...both(k=>[box(k*.030,.088,.146,.016,.034,.010,DARK,-.15),cyl(k*.118,.155,.0,.075,.030,.075,DARK,0,0,Math.PI/2),cyl(k*.128,.155,.0,.045,.030,.045,MARK,0,0,Math.PI/2)]),box(0,.300,-.010,.030,.050,.170,MARK),box(0,.178,.100,.205,.085,.075,DARK)]);
 g.visor=merge([box(0,.180,.139,.150,.034,.012,0xffffff),...both(k=>[box(k*.090,.180,.119,.050,.030,.012,0xffffff,0,k*.85)])]);
 // Sergeant Okafor wears a beret and lets themself be seen: grey at the temples, one eyebrow higher than the other.
 g.leader=merge([body([[-.05,.056,.058,-.004],[.045,.053,.056,-.002],[.060,.044,.050,.022],[.078,.056,.066,.030],[.105,.070,.082,.018],[.145,.078,.094,.010],[.19,.081,.098,.004],[.235,.078,.098,-.004],[.275,.062,.080,-.012],[.298,.030,.044,-.016],[.302,.01,.01,-.016]],20,SKIN),
  // Nose, lips, chin, ears, the ridge of the brow.
  {g:limb([[.128,.017,.012,.110],[.138,.018,.014,.112],[.165,.011,.012,.106],[.192,.008,.008,.100]],8),c:SKIN},...both(k=>[ball(k*.012,.134,.108,.018,.014,.018,SKIN),ball(k*.082,.160,-.006,.018,.052,.034,SHADE),ball(k*.036,.150,.088,.036,.024,.018,SKIN)]),
  ball(0,.1035,.0965,.046,.010,.014,LIP),ball(0,.0955,.0965,.040,.011,.014,LIP),ball(0,.0995,.1015,.044,.003,.008,0x3a1f18),ball(0,.072,.085,.030,.018,.018,SKIN),
  // Eyes that have seen this before.
  ...both(k=>[ball(k*.031,.1755,.0925,.030,.016,.016,0xf2ece2,0,k*.25),ball(k*.0305,.1755,.0995,.0125,.0135,.006,0x2a1609),ball(k*.0315,.1835,.0935,.034,.010,.018,SHADE,.2,k*.25),ball(k*.0315,.168,.0925,.030,.006,.014,SHADE,0,k*.25),box(k*.032,.196+(k>0?.004:0),.0975,.034,.007,.010,HAIR,0,k*.28,k*-.12)]),
  // Short hair, grey at the sides.
  body([[.195,.080,.070,-.030],[.225,.0825,.082,-.022],[.255,.076,.084,-.018]],18,HAIR),...both(k=>[box(k*.0785,.190,.018,.008,.050,.040,GREY)]),
  // The beret: pulled to the right, with a badge, and a headset under it.
  body([[.218,.085,.104,-.002],[.238,.087,.106,-.002]],20,DARK),{g:limb([[.232,.088,.108,-.004],[.255,.104,.116,-.008,-.010],[.280,.102,.110,-.012,-.020],[.298,.070,.080,-.016,-.024],[.304,.01,.01,-.016,-.024]],20),c:BERET},{g:SPH,m:M(-.098,.252,-.006,.075,.085,.150,0,0,.5),c:BERET},ball(.040,.250,.098,.024,.030,.010,0xe9d28a,0,.35),
  cyl(.086,.160,.0,.048,.026,.048,DARK,0,0,Math.PI/2),cyl(.100,.160,.0,.026,.008,.026,MARK,0,0,Math.PI/2),box(.079,.128,.048,.006,.006,.100,DARK,.45,-.12),ball(.066,.103,.090,.014,.012,.014,DARK)]);
 // Arms and legs: the suit, with a plate on the outside of each piece.
 g.uarm=merge([body([[.032,.018],[.018,.048],[-.02,.058],[-.10,.050],[-.20,.043],[-.27,.040],[-.29,.034],[-.30,.01]],9,SUIT),{g:limb([[.052,.030],[.040,.064],[.0,.080],[-.055,.078],[-.090,.068],[-.095,.05]],12),c:PLATE},{g:limb([[-.056,.0805],[-.070,.0775]],12),c:MARK},{g:limb([[-.130,.054],[-.140,.058],[-.215,.052],[-.225,.046]],10),c:EDGE}]);
 g.farm=merge([body([[.02,.02],[.0,.040],[-.05,.044],[-.14,.038],[-.23,.030],[-.245,.028]],9,SUIT),{g:limb([[-.045,.048],[-.055,.056],[-.12,.054],[-.195,.044],[-.205,.038]],12),c:PLATE},{g:limb([[-.180,.0475],[-.195,.0455]],12),c:MARK},{g:SPH,m:M(0,.0,-.020,.080,.075,.075),c:EDGE}]);
 // Five fingers, closed round something. Nobody at home has three.
 g.hand=merge([{g:limb([[.01,.026,.028],[-.02,.026,.036],[-.060,.022,.040],[-.082,.018,.034]],10),c:DARK},...[-1.5,-.5,.5,1.5].flatMap(i=>[ball(-.006,-.088,i*.019,.030,.042,.021,DARK),ball(.016,-.092,i*.019,.034,.024,.019,DARK)]),ball(.014,-.045,.040,.030,.060,.024,DARK,-.5),box(-.024,-.045,0,.010,.050,.060,EDGE)]);
 g.thigh=merge([body([[.05,.04],[.02,.080,.084],[-.06,.088,.092],[-.20,.076,.081],[-.36,.058,.063],[-.44,.053,.058],[-.46,.03]],10,SUIT),{g:limb([[-.055,.070,.070,.018],[-.070,.088,.090,.014],[-.20,.080,.085,.014],[-.31,.066,.070,.012],[-.32,.05,.05,.012]],12),c:PLATE},box(.0,-.155,-.0,.186,.034,.186,DARK)]);
 g.shin=merge([body([[.02,.035],[0,.053,.057],[-.09,.056,.063,-.010],[-.20,.048,.053,-.010],[-.34,.040,.042],[-.42,.042,.045]],10,SUIT),ball(0,-.004,.040,.095,.110,.070,EDGE),{g:limb([[-.075,.045,.05,.0],[-.085,.063,.068,-.002],[-.20,.056,.061,-.004],[-.33,.048,.050,.002],[-.34,.04,.04,.002]],12),c:PLATE},{g:limb([[-.300,.0525,.0545,.0],[-.318,.0510,.0530,.001]],12),c:MARK},{g:limb([[-.345,.047,.050],[-.42,.052,.055],[-.43,.04,.04]],10),c:DARK}]);
 g.shoe=merge([{g:limb([[-.075,.030],[-.06,.044,.052],[.03,.050,.056],[.12,.052,.050],[.18,.045,.040],[.205,.02,.02]],12),m:M(0,-.012,0,1,1,1,Math.PI/2),c:DARK},box(0,-.052,.062,.100,.022,.270,EDGE)]);
 g.rifle=machineGunGeometry().whole;
 return g
}
