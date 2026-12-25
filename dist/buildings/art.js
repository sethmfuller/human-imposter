// Pictures on the walls: oil paintings by the city's own artists, after human ones. The sheet of them (4 by 4) is painted by tools/paint_pictures.py;
// PICTURES is in the same order. hue(), which() and crop() are pure and tested in tests/.
import * as THREE from '../vendor/three/three.module.min.js';

// Title, and what the label beside it says.
export const PICTURES = [
  ['Night With Several Moons', 'Oil on canvas. The artist remembered home, and got the number of moons wrong.'],
  ['Girl With a Pearl Feeler', 'Oil on canvas. The original shows a human. We corrected this.'],
  ['The Great Wave, Waving', 'Oil on canvas. Experts still do not know who it is greeting.'],
  ['Eight Sunflowers', 'Oil on canvas. Humans cut off the flowers and then paint them. Out of guilt, we think.'],
  ['Wheat, Before It Was Bread', 'Oil on canvas. An early episode of toast.'],
  ['Lilies, Wet', 'Oil on canvas. The human who painted this owned the pond. That was the whole job.'],
  ['Parking Plan No. 4', 'Oil on canvas. Humans call it abstract. We found the car park.'],
  ['Orange Feeling', 'Oil on canvas. Stand before it until you feel something. Then make room for others.'],
  ['Sixteen Eyes', 'Oil on canvas. A family portrait.'],
  ['Fruit That Was Not Eaten', 'Oil on canvas. The bowl is empty in the next one.'],
  ['Farmers With Fork', 'Oil on canvas. The fork is too big for the plate. Nobody has dared to say so.'],
  ['The Yawn', 'Oil on canvas. The figure is very tired.'],
  ['Harbour, Unfinished', 'Oil on canvas. The artist says it is finished.'],
  [
    'Human Being (Artist’s Impression)',
    'Oil on canvas. From eyewitness reports. Note the seven fingers and the friendly teeth.',
  ],
  ['Café Under Too Many Stars', 'Oil on canvas. Four guests, three cups. A mystery in blue and yellow.'],
  ['Mountain, Twice', 'Oil on canvas. The lower one is wet.'],
];
const N = PICTURES.length;
// Which picture hangs there, packed into the colour of its canvas; the shader reads it back.
export const hue = (k) => Math.round((0.25 + (0.75 * ((((k % N) + N) % N) + 0.5)) / N) * 255) << 16;
export const which = (c) => Math.floor(((((c >> 16) & 255) / 255 - 0.25) / 0.75) * N);
// The part of a square picture that fills a canvas w wide and h high: [share of its width, share of its height].
export const crop = (w, h) => (w > h ? [1, h / w] : [w / h, 1]);

// For the geometry `pane`. Without the sheet the canvases are primed, but empty.
export function artMaterial(sheet) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, envMapIntensity: 0.5 });
  if (sheet) m.map = sheet;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
 #if defined(USE_INSTANCING)&&defined(USE_INSTANCING_COLOR)
 {float k=floor((pow(clamp(instanceColor.r,0.,1.),1./2.2)-.25)/.75*${N}.);vec2 z=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)),q=z.x>z.y?vec2(1.,z.y/z.x):vec2(z.x/z.y,1.);
  vColor.rgb=vec3(${sheet ? '1.' : '.75,.70,.60'});
  #ifdef USE_MAP
  vMapUv=(vec2(mod(k,4.),3.-floor(k/4.))+.5+position.xy*q*.985)*.25;
  #endif
 }
 #endif`,
    );
  };
  m.customProgramCacheKey = () => 'art';
  return m;
}
