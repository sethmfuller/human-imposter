// The air itself: mist that lies in the streets at dawn and over the rivers, and haze that glows towards a low sun.
// mist() and glow() are pure and tested in tests/. HAZE is GLSL for the last step of the picture (Post in gfx.js), which knows how far away everything is.

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// How much mist lies on the ground, 0 to 1. It gathers before sunrise, burns off during the morning, and a little rises on clear nights and from wet streets.
// wet: how wet the streets are; cloud: how far the clouds have closed (rain washes it away, and has its own grey).
export function mist(hour, wet = 0, cloud = 0) {
  const dawn = smooth(3.2, 5.6, hour) * (1 - smooth(6.9, 9.6, hour)),
    night = 0.3 * Math.max(smooth(20.5, 23, hour), 1 - smooth(3.2, 5.6, hour));
  return Math.min(1, Math.max(dawn, night) + 0.35 * wet) * (1 - smooth(0.15, 0.75, cloud));
}
// How strongly the air glows around the sun, 0 to 1: only while it stands low. height: of the sun, as the y of its direction.
export const glow = (height, night = 0, cloud = 0) =>
  (0.16 + 0.84 * (1 - smooth(0.1, 0.62, height))) * (1 - night) * (1 - smooth(0, 0.6, cloud));

export const HAZE = `
uniform sampler2D tD;uniform mat4 hP;uniform mat3 hV;uniform vec3 hEye,hSun,hLight,hAir;uniform vec2 haze_;
float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float hn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
// How much air lies between the eye and a place, if it thins out by half every .7 H metres.
float through(float y,float dy,float t,float H){float k=dy*t/H;return exp(-max(y,-9.)/H)*t*(abs(k)<.001?1.:(1.-exp(-clamp(k,-30.,30.)))/k);}
vec3 airy(vec3 c,vec2 uv,float time){
 vec4 q=hP*vec4(vec3(uv,texture2D(tD,uv).r)*2.-1.,1.);vec3 w=hV*(q.xyz/q.w);float far=length(w),t=min(far,420.);vec3 d=w/max(far,.001),at=hEye+d*min(t,90.);
 float s=max(0.,dot(d,hSun)),sun=.10+.55*pow(s,4.)+1.5*pow(s,24.);
 // Mist: banks that drift slowly, thickest where the ground is low.
 float n=hn(at.xz*.045+vec2(time*.018,time*.011))*.65+hn(at.xz*.13-vec2(time*.03,0.))*.35,low=min(3.,through(hEye.y,d.y,t,3.2)*.027*haze_.x*mix(.35+1.3*n,1.,smoothstep(60.,220.,t))*smoothstep(3.,34.,t));
 float a=1.-exp(-low);c=mix(c,hAir*mix(vec3(1.),vec3(1.10,1.,.90),haze_.y)+hLight*(.03+sun*.34)*haze_.y,a*.88);
 // Haze: thin and tall, it only shows where the sun shines through a lot of it.
 float b=1.-exp(-through(max(hEye.y,0.),max(d.y,-.4),t,55.)*.0062*haze_.y);return mix(c,hAir+hLight*(.05+sun*.52),b*(.16+.62*pow(s,3.)));}
`;
