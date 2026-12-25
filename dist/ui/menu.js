// The pause menu: a short list of what to do, and one page at a time for everything else.
// Views are the elements with data-view in #menu; a button with data-open leads to one, .pause-back returns.
const $ = (id) => document.getElementById(id),
  HOME = 'main';
export class Menu {
  constructor() {
    this.root = $('menu');
    this.view = HOME;
    this.armed = null;
    for (const b of this.root.querySelectorAll('[data-open]')) b.onclick = () => this.show(b.dataset.open);
    for (const b of this.root.querySelectorAll('.pause-back'))
      b.onclick = () => {
        if (!this.back()) this.close?.();
      };
    this.tabs = [...this.root.querySelectorAll('[role=tab]')];
    for (const t of this.tabs) t.onclick = () => this.tab(t);
    this.root.addEventListener('keydown', (e) => this.key(e));
  }
  get open() {
    return !this.root.classList.contains('hidden');
  }
  // started: whether a game is running that can be resumed.
  enter(view, started) {
    this.root.classList.toggle('idle', !started);
    $('pauseTitle').textContent = started ? 'Paused' : 'Menu';
    $('resumeBtn').textContent = started ? 'Resume' : 'Back';
    this.root.classList.remove('hidden');
    this.show(view);
  }
  leave() {
    this.disarm();
    this.root.classList.add('hidden');
  }
  show(view) {
    const from = this.view;
    this.disarm();
    this.view = view;
    let page;
    for (const v of this.root.querySelectorAll('[data-view]')) {
      const on = v.dataset.view === view;
      v.classList.toggle('hidden', !on);
      if (on) page = v;
    }
    this.root.setAttribute('aria-labelledby', page.querySelector('h2').id);
    page.scrollTop = 0;
    ((view === HOME && page.querySelector(`[data-open="${from}"]`)) || page.querySelector('button')).focus();
  }
  // One step back; false when there is none, so the menu itself should close.
  // From the title page every view opens by itself, so there is none behind it.
  back() {
    if (this.view === HOME || this.root.classList.contains('idle')) return false;
    this.show(HOME);
    return true;
  }
  tab(t) {
    for (const o of this.tabs) {
      const on = o === t;
      o.setAttribute('aria-selected', on);
      o.tabIndex = on ? 0 : -1;
      $(o.getAttribute('aria-controls')).classList.toggle('hidden', !on);
    }
    t.focus();
  }
  key(e) {
    const t = e.target,
      step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code];
    if (!step) return;
    const side = e.code === 'ArrowLeft' || e.code === 'ArrowRight',
      go = (l, i) => l[(i + step + l.length) % l.length];
    if (side && this.tabs.includes(t)) {
      e.preventDefault();
      this.tab(go(this.tabs, this.tabs.indexOf(t)));
    } else if (!side && this.view === HOME) {
      const l = [...this.root.querySelectorAll('.pause-list button')].filter((b) => b.offsetParent);
      e.preventDefault();
      go(l, l.indexOf(t)).focus();
    }
  }
  // What cannot be undone takes a second press on the same button.
  confirm(b, ask, act) {
    const say = b.textContent;
    b.onclick = () => {
      if (this.armed?.b === b) {
        this.disarm();
        act();
        return;
      }
      this.disarm();
      this.armed = { b, say };
      b.textContent = ask;
      b.classList.add('armed');
    };
    b.addEventListener('blur', () => {
      if (this.armed?.b === b) this.disarm();
    });
  }
  disarm() {
    if (!this.armed) return;
    const { b, say } = this.armed;
    b.textContent = say;
    b.classList.remove('armed');
    this.armed = null;
  }
}
