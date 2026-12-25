// The game wiki on the screen: shelves, articles, search. What it says is in wiki.js.
// Pure: parse() (the text of an article as blocks), pieces() (a line as words, links, keys). Guide shows them, and remembers the way back.
import { SHELVES, ARTICLES, byId, onShelf, find, plain } from './wiki.js';
export const picture = (a) => new URL('../assets/guide/' + a.pic + '.webp', import.meta.url).href;
export function parse(text) {
  const out = [];
  let list = null;
  for (const line of text.split('\n')) {
    const s = line.trim();
    if (!s) {
      list = null;
      continue;
    }
    const h = /^## (.+)/.exec(s),
      u = /^- (.+)/.exec(s),
      o = /^\d+\. (.+)/.exec(s),
      kind = u ? 'ul' : o ? 'ol' : null;
    if (h) {
      out.push({ kind: 'h3', text: h[1] });
      list = null;
    } else if (kind) {
      if (list?.kind !== kind) out.push((list = { kind, items: [] }));
      list.items.push((u || o)[1]);
    } else {
      out.push({ kind: 'p', text: s });
      list = null;
    }
  }
  return out;
}
export const pieces = (s) =>
  s
    .split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|`[^`]+`)/)
    .filter(Boolean)
    .map((q) => {
      const l = /^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/.exec(q);
      if (l) {
        const n = byId[l[1]]?.name || l[1];
        return { kind: 'link', id: l[1], text: l[2] || n[0].toLowerCase() + n.slice(1) };
      }
      return q.startsWith('**')
        ? { kind: 'b', text: q.slice(2, -2) }
        : q[0] === '`'
          ? { kind: 'kbd', text: q.slice(1, -1) }
          : { kind: 'text', text: q };
    });
const $ = (id) => document.getElementById(id);
const el = (tag, cls, ...kids) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k) => k != null));
  return e;
};
export class Guide {
  // closed(): what to do when the reader is done.
  constructor(closed) {
    this.root = $('wiki');
    this.page = $('wikiPage');
    this.way = [];
    this.at = null;
    this.closed = closed;
    this.told = new Set();
    const nav = $('wikiShelves');
    nav.append(
      ...SHELVES.map((s) => {
        const b = el('button', '', el('span', '', s.name), el('small', '', String(onShelf(s.id).length)));
        b.dataset.shelf = s.id;
        b.onclick = () => this.go('/' + s.id);
        return b;
      }),
    );
    $('wikiHome').onclick = () => this.go('');
    $('wikiBack').onclick = () => this.back();
    $('wikiClose').onclick = () => this.close();
    const q = $('wikiSearch');
    q.addEventListener('input', () => this.search(q.value));
    // Keys typed here are not meant for the game.
    this.root.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code === 'Escape') {
        e.preventDefault();
        if (q.value && document.activeElement === q) {
          q.value = '';
          this.search('');
        } else this.close();
      } else if (e.key === '/' && document.activeElement !== q) {
        e.preventDefault();
        q.focus();
      } else if (e.code === 'Enter' && document.activeElement === q) {
        const f = this.page.querySelector('[data-to]');
        if (f) f.click();
      } else if (e.code === 'Tab') {
        const l = [...this.root.querySelectorAll('button,input,a')].filter((x) => x.offsetParent && !x.disabled),
          i = l.indexOf(document.activeElement),
          k = e.shiftKey ? -1 : 1;
        if (i < 0 || i + k < 0 || i + k >= l.length) {
          e.preventDefault();
          l[k > 0 ? 0 : l.length - 1].focus();
        }
      }
    });
  }
  get open() {
    return !this.root.classList.contains('hidden');
  }
  enter(id = '') {
    this.from = document.activeElement;
    this.way = [];
    this.at = null;
    this.root.classList.remove('hidden');
    $('wikiSearch').value = '';
    this.go(id);
  }
  close() {
    if (!this.open) return;
    this.root.classList.add('hidden');
    if (location.hash.startsWith('#wiki')) history.replaceState(null, '', location.pathname + location.search);
    this.closed?.();
    this.from?.focus?.({ preventScroll: true });
  }
  back() {
    if ($('wikiSearch').value) {
      $('wikiSearch').value = '';
      this.draw(this.at || '');
      return;
    }
    const p = this.way.pop();
    if (p) this.draw(p.id, p.y);
    else if (this.at) this.draw('');
    else this.close();
  }
  // id: an article, '/shelf', or '' for the front page.
  go(id) {
    if (this.at != null && this.at !== id) this.way.push({ id: this.at, y: this.page.scrollTop });
    if (this.way.length > 60) this.way.shift();
    $('wikiSearch').value = '';
    this.draw(id);
  }
  draw(id, y = 0) {
    const a = byId[id],
      shelf = SHELVES.find((s) => s.id === (a ? a.shelf : id.slice(1)));
    if (!a && !shelf) id = '';
    this.at = id;
    for (const b of $('wikiShelves').children) {
      const on = b.dataset.shelf === shelf?.id;
      b.classList.toggle('on', on);
      if (on) {
        b.setAttribute('aria-current', 'true');
        b.scrollIntoView({ block: 'nearest', inline: 'center' });
      } else b.removeAttribute('aria-current');
    }
    this.page.replaceChildren(...(a ? this.article(a, shelf) : shelf ? this.shelf(shelf) : this.front()));
    this.page.scrollTop = y;
    $('wikiBack').textContent = id ? '‹ Back' : '‹ Close';
    this.page.focus({ preventScroll: true });
    if (location.hash !== '#dev') history.replaceState(null, '', '#wiki' + (id ? '/' + id.replace('/', 'shelf/') : ''));
  }
  line(s) {
    return pieces(s).map((q) => {
      if (q.kind === 'text') return q.text;
      if (q.kind !== 'link') return el(q.kind, '', q.text);
      const b = el('button', 'wiki-link', q.text);
      b.onclick = () => this.go(q.id);
      return b;
    });
  }
  card(a) {
    const pic = a.pic
      ? Object.assign(el('img'), { src: picture(a), alt: '', loading: 'lazy', width: 800, height: 450 })
      : el('span', 'wiki-blank');
    const b = el(
      'button',
      'wiki-card',
      pic,
      el('b', '', a.name),
      el('span', '', a.spoiler && !this.told.has(a.id) ? 'A secret. Open it only if you want to know.' : plain(a.lead)),
    );
    if (a.spoiler && !this.told.has(a.id)) b.classList.add('secret');
    b.dataset.to = a.id;
    b.onclick = () => this.go(a.id);
    return b;
  }
  front() {
    const first = byId['first-day'],
      top = el(
        'div',
        'wiki-top',
        el('h2', '', 'What is going on here?'),
        el(
          'p',
          '',
          `Everything there is to know about a city that pretends. ${ARTICLES.length} articles, written by somebody with ten fingers.`,
        ),
      ),
      b = el('button', 'primary', 'Read this first: ' + first.name.toLowerCase());
    b.onclick = () => this.go('first-day');
    top.append(b);
    return [
      top,
      el(
        'div',
        'wiki-shelves',
        ...SHELVES.map((s) => {
          const c = el(
            'button',
            'wiki-shelf',
            Object.assign(el('img'), { src: picture(s), alt: '', width: 800, height: 450 }),
            el('b', '', s.name),
            el('span', '', s.about),
          );
          c.onclick = () => this.go('/' + s.id);
          return c;
        }),
      ),
    ];
  }
  shelf(s) {
    const l = onShelf(s.id);
    return [
      el('h2', '', s.name),
      el('p', 'wiki-lead', s.about),
      el('div', 'wiki-cards', ...l.map((a) => this.card(a))),
    ];
  }
  article(a, shelf) {
    const up = el('button', 'wiki-link', shelf.name);
    up.onclick = () => this.go('/' + shelf.id);
    const head = [el('nav', 'wiki-crumb', up), el('h2', '', a.name), el('p', 'wiki-lead', ...this.line(a.lead))];
    if (a.spoiler && !this.told.has(a.id)) {
      const b = el('button', 'primary', 'Tell me anyway');
      b.onclick = () => {
        this.told.add(a.id);
        this.draw(a.id);
      };
      return [
        ...head,
        el('div', 'wiki-secret', el('p', '', 'This gives something away that is more fun to find yourself.'), b),
      ];
    }
    const side = el(
        'aside',
        'wiki-side',
        a.pic ? Object.assign(el('img'), { src: picture(a), alt: '', width: 800, height: 450 }) : null,
        a.facts.length
          ? el('dl', '', ...a.facts.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v))))
          : null,
      ),
      body = el(
        'div',
        'wiki-body',
        ...parse(a.body).map((o) =>
          o.items
            ? el(o.kind, '', ...o.items.map((i) => el('li', '', ...this.line(i))))
            : el(o.kind, '', ...this.line(o.text)),
        ),
      );
    const see = a.see.length
      ? el(
          'section',
          'wiki-see',
          el('h3', '', 'Read on'),
          el('div', 'wiki-cards', ...a.see.map((i) => this.card(byId[i]))),
        )
      : null;
    return [
      ...head,
      el('div', 'wiki-article' + (side.children.length ? '' : ' alone'), side.children.length ? side : null, body),
      see,
    ].filter(Boolean);
  }
  search(q) {
    if (!q.trim()) {
      this.draw(this.at || '');
      $('wikiSearch').focus();
      return;
    }
    const l = find(q).slice(0, 24);
    for (const b of $('wikiShelves').children) b.classList.remove('on');
    this.page.replaceChildren(
      el('h2', '', l.length ? `“${q.trim()}”` : 'Nothing about that'),
      el(
        'p',
        'wiki-lead',
        l.length
          ? l.length === 1
            ? 'One article'
            : l.length + ' articles'
          : 'Perhaps the residents took that page. Try another word.',
      ),
      el('div', 'wiki-cards', ...l.map((a) => this.card(a))),
    );
    this.page.scrollTop = 0;
    $('wikiBack').textContent = '‹ Back';
  }
}
