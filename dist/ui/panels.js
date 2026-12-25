// Opening and closing the menu and the sheets: journal, newspaper, safe, store, war room, desk.
import { TEAMS } from '../invasion/teams.js';
import { PLANS } from '../invasion/campaign.js';
import { PLACES as FRONTS } from '../invasion/war.js';
import { STYLES } from '../invasion/reign.js';
import { Menu } from './menu.js';
import { $, keys, notify } from '../core/basics.js';
import { renderer } from '../core/stage.js';
import { state } from '../core/state.js';
import { outline } from './hints.js';

export function start(lock = true) {
  state.started = true;
  state.paused = false;
  state.title.leave();
  menu.leave();
  document.body.classList.add('playing');
  if (lock && matchMedia('(pointer:fine)').matches) {
    try {
      renderer.domElement.requestPointerLock?.()?.catch?.(() => notify('Drag to look, or use arrow keys.'));
    } catch {
      notify('Drag to look, or use arrow keys.');
    }
  }
}
export const menu = new Menu();
// Closes the menu, whether or not a game is running behind it.
export function leaveMenu(lock) {
  if (state.started) start(lock);
  else {
    state.paused = false;
    const v = menu.view;
    menu.leave();
    state.title.show(state.cover.s);
    $('welcome').querySelector(`[data-menu="${v}"]`)?.focus({ preventScroll: true });
  }
}
// The wiki opens over the title page or the pause menu, and leaves the reader where they were.
export function readWiki(id) {
  if (state.started && !state.paused) return;
  state.guide.enter(id);
}
export function showMenu(view = 'main') {
  state.command.open(false);
  state.pocket.open(false);
  $('foldBtn').classList.toggle('hidden', !state.fold.log.own);
  $('giantBtn').classList.toggle('hidden', !state.giant.log.own);
  if (['journal', 'paper', 'safe', 'store', 'war'].some((id) => !$(id).classList.contains('hidden'))) return;
  state.paused = true;
  $('mode').value = state.cover.s.mode;
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock?.();
  outline.visible = false;
  $('targetHint').classList.remove('show');
  menu.enter(view, state.started);
}
export function newspaper(open) {
  if (open) {
    state.paper.render();
    state.paused = true;
    keys.clear();
    outline.visible = false;
    document.exitPointerLock?.();
    $('paper').classList.remove('hidden');
    $('closePaper').focus();
  } else {
    $('paper').classList.add('hidden');
    start();
  }
}
export function journal(open) {
  if (open) {
    state.cover.notebook();
    state.paused = true;
    keys.clear();
    outline.visible = false;
    document.exitPointerLock?.();
    $('journal').classList.remove('hidden');
    $('closeJournal').focus();
  } else {
    $('journal').classList.add('hidden');
    start();
  }
}
export function showSafe(open) {
  if (open) {
    $('safeNote').textContent = '';
    state.store.render();
    state.paused = true;
    keys.clear();
    outline.visible = false;
    $('targetHint').classList.remove('show');
    document.exitPointerLock?.();
    $('safe').classList.remove('hidden');
    $(state.heist.wallet.cash ? 'deposit' : 'closeSafe').focus();
  } else {
    $('safe').classList.add('hidden');
    state.heist.closeSafe();
    start();
  }
}
export function showStore(open) {
  $('store').classList.toggle('hidden', !open);
  if (open) {
    state.paused = true;
    keys.clear();
    outline.visible = false;
    $('storeNote').textContent = '';
    $('targetHint').classList.remove('show');
    document.exitPointerLock?.();
    $('closeStore').focus();
  } else start();
}
// The war table: what each squad is good at, where the missing leaders are, and the rescue.
export function showWar(open) {
  $('war').classList.toggle('hidden', !open);
  if (!open) {
    start();
    return;
  }
  state.paused = true;
  keys.clear();
  outline.visible = false;
  $('targetHint').classList.remove('show');
  document.exitPointerLock?.();
  const A = state.capture.army,
    lost = state.leaders.signals();
  $('warTeams').replaceChildren(
    ...TEAMS.map((t, i) => {
      const li = document.createElement('li'),
        d = document.createElement('div'),
        b = document.createElement('b'),
        p = document.createElement('p'),
        s = document.createElement('span'),
        n = state.squad.up.filter((p) => p.team === i).length,
        out = lost.includes(t) || !A.found.includes(t.id),
        held = A.held.some((h) => h.name === t.leader);
      li.style.borderLeft = '4px solid #' + t.color.toString(16).padStart(6, '0');
      b.textContent = t.leader + ' · ' + t.what;
      p.textContent = out && t.signal ? 'Missing. ' + t.signal : t.about;
      s.textContent = out ? 'Missing' : held ? 'In prison' : n ? n + ' in the city' : 'Ready';
      d.append(b, p);
      li.append(d, s);
      return li;
    }),
  );
  {
    const w = state.war.phase,
      f = state.war.troops();
    $('warWar').classList.toggle('hidden', false);
    $('warText').textContent =
      w === 'quiet'
        ? 'Once you give the signal there is no more hiding. ' +
          f +
          ' troopers wait in reserve. Five places have to be taken; whoever falls is replaced from the reserve, and when nobody is left, it is over.'
        : w === 'war'
          ? state.war.shield
            ? state.battle.open
              ? 'The shield is still up, but the subway is yours and takes you anywhere. '
              : 'The shield is still up: from here you have to walk. Take their command building, and it falls.'
            : 'The shield is down. The light sets you and your squads down wherever you like. ' +
              state.war.reserve +
              ' troopers are in reserve.'
          : 'The city is yours. The mayor’s desk in City Hall is waiting.';
    const no = state.battle.can();
    $('warGo').classList.toggle('hidden', w !== 'quiet');
    $('warGo').disabled = !!no;
    $('warGo').textContent = no || 'Give the signal: invade the city';
    $('warDrop').replaceChildren(
      ...(w === 'war'
        ? FRONTS.map((p) => {
            const li = document.createElement('li'),
              d = document.createElement('div'),
              b = document.createElement('b'),
              q = document.createElement('p'),
              a = document.createElement('button'),
              mine = state.battle.mine(p.id);
            b.textContent = p.name;
            q.textContent =
              state.battle.threat?.id === p.id
                ? 'Under attack'
                : mine
                  ? 'Yours · ' + p.bonus
                  : state.battle.left(p) + ' defenders' + (state.battle.tanks(p.id) ? ' · tank' : '');
            a.textContent = 'Land there';
            a.dataset.id = p.id;
            a.disabled = !state.battle.open;
            a.setAttribute('aria-label', 'Land near ' + p.name);
            d.append(b, q);
            li.append(d);
            if (!mine || state.battle.threat?.id === p.id) li.append(a);
            return li;
          })
        : []),
    );
  }
  $('warPlans').replaceChildren(
    ...Object.entries(PLANS).map(([k, P]) => {
      const li = document.createElement('li'),
        d = document.createElement('div'),
        b = document.createElement('b'),
        p = document.createElement('p'),
        s = document.createElement('span'),
        n = state.war.count(k);
      b.textContent = P.title;
      p.textContent = n ? P.war + (n < P.n ? ' (in part)' : '') : P.none;
      s.textContent = P.n > 1 ? n + ' of ' + P.n : n ? 'Done' : 'To do';
      li.classList.toggle('done', n >= P.n);
      d.append(b, p);
      li.append(d, s);
      return li;
    }),
  );
  const h = A.held.length;
  $('warPrison').textContent = h
    ? A.held.map((q) => q.name).join(', ') +
      (h === 1 ? ' is' : ' are') +
      ' held there. Send soldiers to break in, or go yourself.'
    : 'Nobody is held there.';
  $('warRaid').textContent = state.capture.raidHint();
  $('warRaid').disabled = !!state.capture.away || !h || state.squad.picked.length < 2;
  $('closeWar').focus();
}
export function showReign(open) {
  $('reign').classList.toggle('hidden', !open);
  if (!open) {
    start();
    return;
  }
  state.paused = true;
  keys.clear();
  outline.visible = false;
  $('targetHint').classList.remove('show');
  document.exitPointerLock?.();
  reignDraw();
  $('closeReign').focus();
}
export function reignDraw() {
  const R = state.reign.rule,
    ready = state.reign.wait <= 0;
  $('reignMood').textContent = R.label + ' · unrest ' + Math.round(R.unrest) + ' of 100';
  $('reignBar').style.width = R.unrest + '%';
  for (const k in STYLES) $('reign_' + k).classList.toggle('active', R.style === k);
  $('reignNews').textContent = state.reign.news || '';
  $('reignAsk').textContent = ready
    ? R.decree.ask
    : 'Nothing to sign at the moment. The next decree comes in ' + Math.ceil(state.reign.wait) + ' seconds.';
  $('reignOptions').replaceChildren(
    ...(ready
      ? R.decree.options.map(([t, u, m], i) => {
          const li = document.createElement('li'),
            d = document.createElement('div'),
            b = document.createElement('b'),
            p = document.createElement('p'),
            a = document.createElement('button');
          b.textContent = t;
          p.textContent =
            (u < 0 ? 'Calms them' : u > 4 ? 'Angers them' : 'They will not like it much') +
            (m > 0 ? ' · brings in $' + m : m < 0 ? ' · costs $' + -m : '');
          a.textContent = 'Sign';
          a.onclick = () => {
            state.reign.sign(i);
            reignDraw();
            $('closeReign').focus();
          };
          a.setAttribute('aria-label', 'Sign: ' + t);
          d.append(b, p);
          li.append(d, a);
          return li;
        })
      : []),
  );
}
