// The home page of the game: a camera that drifts over the hill while the menu waits, how far the player is, and something to read.
// It starts at the embassy, where the game will begin, while the streets around the plaza load; then it goes there, and the simulated city lives around it.
// Pure: SHOTS, glide() (which shot, where the camera is, and how dark the cut), standing() (the line below the first button). Title shows it all.
import { MISSIONS } from '../people/culture.js';
import { ARTICLES, plain } from './wiki.js';
import { picture } from './guide.js';
// Each shot goes in a straight line, from one place to another, and looks at a point that moves as well. Metres in the world; heights above the streets.
// stand: where the player waits meanwhile, because blocks, people and traffic exist around them. Shots without it are at the embassy.
export const CITY = [0, 1],
  SHOTS = [
    {
      secs: 22,
      from: [70, 44, 420],
      to: [78, 52, 384],
      look: [
        [-10, 22, 366],
        [-20, 16, 330],
      ],
    },
    {
      secs: 20,
      from: [-19, 4.2, 18.5],
      to: [-11, 4.8, 19.5],
      look: [
        [4, 9, 54],
        [6, 11, 54],
      ],
      stand: [-14, 14],
    },
    {
      secs: 20,
      from: [21.6, 3.2, 33],
      to: [21.6, 3.6, 18],
      look: [
        [25, 3.4, -30],
        [26, 4.6, -50],
      ],
      stand: [19.5, 24],
    },
    {
      secs: 22,
      from: [-34, 30, -36],
      to: [-14, 34, -44],
      look: [
        [4, 8, 40],
        [6, 10, 54],
      ],
      stand: [0, -14],
    },
    {
      secs: 20,
      from: [46, 31, 316],
      to: [24, 28, 322],
      look: [
        [-6, 24, 378],
        [-4, 26, 382],
      ],
    },
  ];
const CUT = 1.1,
  mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
  smooth = (k) => k * k * (3 - 2 * k);
// t: seconds on the home page. calm: no movement and no cuts. dark: 0 to 1, black around a cut.
export function glide(t, calm = false) {
  const all = SHOTS.reduce((a, s) => a + s.secs, 0);
  let u = t % all,
    i = 0;
  while (u >= SHOTS[i].secs) u -= SHOTS[i++].secs;
  const s = SHOTS[i],
    k = u / s.secs;
  const dark = Math.max(t < CUT ? 0 : 1 - u / CUT, 1 - (s.secs - u) / CUT, 0);
  return calm
    ? { i: 0, at: mix(SHOTS[0].from, SHOTS[0].to, 0.5), look: mix(...SHOTS[0].look, 0.5), dark: 0 }
    : { i, at: mix(s.from, s.to, k), look: mix(...s.look, smooth(k)), dark: smooth(Math.min(1, dark)) };
}
// What the button and the line below say. s: the story save.
export function standing(s) {
  const new_ = !s || !(s.mission > 0 || s.passed || s.caught);
  if (new_) return { button: 'Go undercover', line: 'The story. You are the only human here' };
  return {
    button: 'Continue undercover',
    line:
      s.mission < MISSIONS.length
        ? `Mission ${s.mission + 1} of ${MISSIONS.length} · ${MISSIONS[s.mission].title}`
        : 'The story is told. Assignments go on',
  };
}
const $ = (id) => document.getElementById(id);
export class Title {
  constructor(E, read) {
    this.E = E;
    this.t = 0;
    this.shot = 0;
    this.on = true;
    this.pose = null;
    this.list = [...$('welcome').querySelectorAll('.pause-list button')];
    $('welcome').addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.code],
        l = this.list,
        i = l.indexOf(document.activeElement);
      if (!step) return;
      e.preventDefault();
      e.stopPropagation();
      l[(i + step + l.length) % l.length].focus();
    });
    $('wikiBtn').onclick = () => read();
    const pick = ARTICLES.filter((a) => a.pic && !a.spoiler),
      a = pick[Math.floor(Math.random() * pick.length)];
    $('readName').textContent = a.name;
    $('readLead').textContent = plain(a.lead);
    $('readPic').src = picture(a);
    $('readCard').onclick = () => read(a.id);
  }
  // After the save has been read, and whenever the player comes back to it.
  show(story) {
    const s = standing(story);
    $('playBtn').firstChild.textContent = s.button;
    $('playLine').textContent = s.line;
  }
  focus() {
    if (this.on) $('playBtn').focus({ preventScroll: true });
  }
  leave() {
    if (!this.on) return;
    this.on = false;
    this.E.standAt();
    $('welcome').classList.add('hidden');
    const v = $('veil');
    v.style.opacity = 1;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        v.classList.add('lift');
        v.style.opacity = 0;
      }),
    );
  }
  // Blocks the title page needs besides those around the embassy; none on phones, which have enough to do.
  get streets() {
    return this.on && !this.E.weapons?.calm && !this.E.lowQuality() && !matchMedia('(pointer:coarse)').matches;
  }
  // Whether the camera is here and not at the player.
  camera(dt) {
    if (!this.on && !this.pose) return false;
    const c = this.E.camera;
    if (this.pose) {
      const p = this.pose;
      c.position.set(...p.at);
      c.lookAt(...p.look);
      if (c.fov !== p.fov) {
        c.fov = p.fov;
        c.updateProjectionMatrix();
      }
      c.updateMatrixWorld();
      return true;
    }
    this.t += Math.min(dt, 0.1);
    let g = glide(this.t, this.E.weapons?.calm);
    if (g.i !== this.shot) {
      // a cut: streets that are not there yet are left out
      const all = SHOTS.reduce((a, s) => a + s.secs, 0),
        begin = (i) => SHOTS.slice(0, i).reduce((a, s) => a + s.secs, 0);
      if (SHOTS[g.i].stand && !(this.streets && this.E.pending() === 0)) {
        this.t =
          begin(this.shot === 0 ? SHOTS.length - 1 : 0) + Math.floor(this.t / all) * all + (this.shot === 0 ? 0 : all);
        g = glide(this.t);
      }
      this.shot = g.i;
      this.E.standAt(SHOTS[g.i].stand);
    }
    c.position.set(...g.at);
    c.lookAt(...g.look);
    c.updateMatrixWorld();
    $('veil').style.opacity = g.dark;
    return true;
  }
}
