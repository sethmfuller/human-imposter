// Photo mode: a camera for collecting the strangest things residents do.
// Pure: review() (what is in a picture, and how good it is) and keep() (which pictures are kept). Photos finds the subjects, takes the picture and shows it in the notebook.
import { seen } from '../world/lie.js';
export const MAX = 12,
  ZOOM = [1, 4];
// Doing something nobody at home would photograph is worth more than walking.
const PLAIN = /^(Out for a walk|Heading to|Waiting|Commuting|Dead|Out cold)/;
// labels: what everybody in the picture is doing. Returns the caption, the different behaviours, and 0 to 3 stars.
export function review(labels) {
  const n = new Map();
  for (const l of labels) n.set(l, (n.get(l) || 0) + 1);
  const all = [...n].sort((a, b) => PLAIN.test(a[0]) - PLAIN.test(b[0]) || b[1] - a[1]),
    odd = all.filter(([l]) => !PLAIN.test(l)).length;
  return {
    caption: all.length
      ? all
          .slice(0, 3)
          .map(([l, k]) => (k > 1 ? l + ' ×' + k : l))
          .join(' · ') + (all.length > 3 ? ' and more' : '')
      : 'Nobody, doing nothing. Convincing.',
    kinds: all.map((a) => a[0]),
    stars: Math.min(3, odd),
  };
}
// The newest pictures first; the ones that drop out are the oldest with the fewest stars.
export function keep(list, max = MAX) {
  const l = list.slice();
  while (l.length > max) {
    let k = 1;
    for (let i = 1; i < l.length; i++) if (l[i].stars <= l[k].stars) k = i;
    l.splice(k, 1);
  }
  return l;
}
const KEY = 'human-imposter-photos-v1',
  $ = (id) => document.getElementById(id);
export class Photos {
  constructor(G) {
    this.G = G;
    this.on = false;
    this.zoom = 1;
    this.due = false;
    this.list = [];
    try {
      const l = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(l)) this.list = l.filter((p) => /^data:image\/jpeg;base64,/.test(p.src)).slice(0, MAX);
    } catch {}
  }
  open(on) {
    if (this.on === on) return;
    this.on = on;
    this.zoom = 1;
    this.due = false;
    document.body.classList.toggle('photo', on);
    $('photo').classList.toggle('hidden', !on);
    if (on) this.say('');
  }
  say(t) {
    $('photoSay').textContent = t;
  }
  wheel(d) {
    this.zoom = Math.max(ZOOM[0], Math.min(ZOOM[1], this.zoom * (d < 0 ? 1.15 : 1 / 1.15)));
  }
  take() {
    if (this.on) this.due = true;
  }
  // Everybody who can be made out in the picture.
  subjects() {
    const G = this.G,
      c = G.camera,
      v = G.vector,
      out = [];
    for (const p of G.people()) {
      if (p.dead || p.dist > 45 * this.zoom) continue;
      seen(v.set(p.x, p.y + 1.1 * p.scale, p.z), c).applyMatrix4(c.matrixWorldInverse);
      const depth = -v.z;
      if (depth < 0.6 || (p.scale * 1.8) / (depth * 2 * Math.tan((c.fov * Math.PI) / 360)) < 0.09) continue;
      v.applyMatrix4(c.projectionMatrix);
      if (
        Math.abs(v.x) > 0.92 ||
        Math.abs(v.y) > 0.9 ||
        !G.clear(c.position.x, c.position.y, c.position.z, p.x, p.y + 1.4 * p.scale, p.z)
      )
        continue;
      out.push(p);
    }
    return out;
  }
  // Right after a frame has been drawn, while it is still there to be copied.
  drawn(canvas) {
    if (!this.due) return;
    this.due = false;
    const who = this.subjects(),
      r = review(who.map((p) => this.G.describe(p))),
      k = Math.min(1, 960 / canvas.width),
      q = document.createElement('canvas');
    q.width = canvas.width * k;
    q.height = canvas.height * k;
    q.getContext('2d').drawImage(canvas, 0, 0, q.width, q.height);
    this.list = keep([
      { src: q.toDataURL('image/jpeg', 0.8), caption: r.caption, stars: r.stars, when: this.G.when() },
      ...this.list,
    ]);
    this.save();
    this.say('★'.repeat(r.stars) + ' ' + r.caption);
    this.G.sound('note');
    this.G.taken?.(who);
    $('photo').classList.remove('flash');
    void $('photo').offsetWidth;
    $('photo').classList.add('flash');
    this.G.recorded(r.kinds);
  }
  // The browser only gives a few megabytes; when they are full the oldest go.
  save() {
    for (;;)
      try {
        localStorage.setItem(KEY, JSON.stringify(this.list));
        return;
      } catch {
        if (this.list.length < 2) return;
        this.list.pop();
      }
  }
  // The pages of the notebook with the pictures.
  pages(J) {
    const el = (t, x, c) => {
        const e = document.createElement(t);
        if (x) e.textContent = x;
        if (c) e.className = c;
        return e;
      },
      box = el('div', '', 'photos');
    J.append(el('h3', 'Photographs ' + this.list.length + ' / ' + MAX));
    if (!this.list.length) {
      J.append(el('p', 'None yet. P opens the camera.'));
      return;
    }
    this.list.forEach((p, i) => {
      const f = el('figure'),
        img = el('img'),
        a = el('a', 'Save'),
        d = el('button', 'Tear out', 'subbutton');
      img.src = p.src;
      img.alt = p.caption;
      a.href = p.src;
      a.download = 'human-imposter-' + (i + 1) + '.jpg';
      a.className = 'subbutton';
      d.onclick = () => {
        this.list = this.list.filter((o) => o !== p);
        this.save();
        f.remove();
      };
      const c = el('figcaption', '★'.repeat(p.stars) + ' ' + p.caption + ' · ' + p.when);
      f.append(img, c, a, d);
      box.append(f);
    });
    J.append(box);
  }
}
