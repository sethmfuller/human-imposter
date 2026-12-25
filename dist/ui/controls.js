// Buttons, keys, mouse and touch.
import { tune } from '../render/gfx.js';
import { STYLES } from '../invasion/reign.js';
import { RIFLE } from '../player/weapons.js';
import { music } from '../audio/cues.js';
import { $, E, keys, notify, player, touch } from '../core/basics.js';
import { camera, renderer, scene } from '../core/stage.js';
import { state } from '../core/state.js';
import { newWorld, resetWorld, save } from '../core/save.js';
import { geo, mats, post, probe } from '../core/materials.js';
import { interact, selectTool, useTool } from '../player/actions.js';
import { home } from '../player/respawn.js';
import { skipTime } from '../world/daytime.js';
import { leap, look } from '../player/movement.js';
import {
  journal,
  leaveMenu,
  menu,
  newspaper,
  readWiki,
  reignDraw,
  showMenu,
  showReign,
  showSafe,
  showStore,
  showWar,
  start,
} from './panels.js';

// Connects everything the player can press.
export function listen() {
  $('playBtn').onclick = () => {
    state.fly = false;
    start();
    state.cover.setMode('story');
  };
  $('freeBtn').onclick = () => {
    start();
    state.cover.setMode('free');
    notify('Free roam · nobody suspects you here');
  };
  $('mode').onchange = () => {
    state.fly = false;
    state.cover.setMode($('mode').value);
  };
  menu.confirm($('restartStory'), 'Restart now?', () => {
    state.cover.restart();
    leaveMenu();
  });
  menu.confirm($('newWorld'), 'Create now?', () => {
    newWorld();
    leaveMenu();
  });
  $('closeWar').onclick = () => showWar(false);
  $('warGo').onclick = () => {
    if (state.battle.begin()) showWar(true);
  };
  $('warDrop').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    showWar(false);
    state.battle.land(b.dataset.id);
  };
  $('victoryGo').onclick = () => {
    $('victory').classList.add('hidden');
    start();
  };
  $('closeReign').onclick = () => showReign(false);
  for (const k in STYLES)
    $('reign_' + k).onclick = () => {
      state.reign.set(k);
      reignDraw();
    };
  $('warRaid').onclick = () => {
    showWar(false);
    state.capture.raid();
  };
  $('commandBtn').onclick = () => state.command.open(true);
  $('closeStore').onclick = () => showStore(false);
  $('withdraw').onclick = () => {
    state.heist.withdraw();
    if ($('withdraw').disabled) $('closeSafe').focus();
  };
  $('deposit').onclick = () => {
    state.heist.deposit();
    $('closeSafe').focus();
  };
  $('closeSafe').onclick = () => showSafe(false);
  $('cameraBtn').onclick = () => {
    start();
    state.photos.open(true);
  };
  $('photoTake').onclick = () => state.photos.take();
  $('photoClose').onclick = () => state.photos.open(false);
  window.addEventListener(
    'wheel',
    (e) => {
      if (state.photos.on && !state.paused) state.photos.wheel(e.deltaY);
      else if (state.command.on && !state.paused) state.command.zoom(e.deltaY);
      else if (
        state.started &&
        !state.paused &&
        !state.pocket.on &&
        Math.abs(e.deltaY) > 3 &&
        performance.now() - state.wheeled > 140
      ) {
        state.wheeled = performance.now();
        state.hud.next(Math.sign(e.deltaY));
      }
    },
    { passive: true },
  );
  $('phoneBtn').onclick = () => {
    if (state.started && !state.paused && !state.flight.on && !state.giant.on && !state.titan.on)
      state.pocket.on ? state.pocket.shut() : state.pocket.open(true);
  };
  $('phoneBack').onclick = () => state.pocket.back();
  $('phoneHome').onclick = () => (state.pocket.app === 'home' ? state.pocket.shut() : state.pocket.go('home'));
  $('outfitBtn').onclick = () => state.cover.change();
  $('journalBtn').onclick = () => journal(true);
  $('closeJournal').onclick = () => journal(false);
  $('closePaper').onclick = () => newspaper(false);
  $('resumeBtn').onclick = () => leaveMenu();
  for (const b of document.querySelectorAll('[data-menu]')) b.onclick = () => showMenu(b.dataset.menu);
  $('wikiOpen').onclick = () => readWiki();
  $('quitBtn').onclick = () => {
    save(true);
    location.reload();
  };
  $('menuBtn').onclick = () => showMenu();
  $('missileBtn').onclick = () => state.flight.missile();
  $('homeBtn').onclick = () => {
    home();
    start();
  };
  menu.confirm($('resetBtn'), 'Repair now?', () => {
    resetWorld();
    leaveMenu();
  });
  $('timeBtn').onclick = skipTime;
  {
    const m = $('music'),
      say = () => ($('musicLevel').textContent = m.value > 0 ? m.value + '%' : 'Off');
    m.value = Math.round(music.volume * 100);
    m.oninput = () => {
      music.set(m.value / 100);
      say();
    };
    say();
  }
  $('quality').onchange = () => {
    state.quality = $('quality').value;
    post.quality = state.quality;
    tune(mats, state.quality === 'low');
    geo.leaf.setDrawRange(0, state.quality === 'low' ? 28 * 6 : state.quality === 'high' ? Infinity : 40 * 6);
    state.spare = 2;
    probe.set(state.quality !== 'low');
    renderer.setPixelRatio(
      state.quality === 'low'
        ? 0.75
        : state.quality === 'high'
          ? Math.min(devicePixelRatio, 1.75)
          : Math.min(devicePixelRatio, 1.25),
    );
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = state.quality !== 'low';
    state.life.castShadows(state.quality === 'high');
    scene.traverse((o) => {
      if (o.isMesh) for (const m of [o.material].flat()) m.needsUpdate = true;
    });
    renderer.shadowMap.needsUpdate = true;
    notify('Graphics quality: ' + state.quality);
  };
  document
    .querySelectorAll('.tool')
    .forEach(
      (b) =>
        (b.onclick = () =>
          matchMedia('(pointer:coarse)').matches && b.classList.contains('active')
            ? state.hud.open()
            : selectTool(+b.dataset.tool)),
    );
  window.addEventListener('keydown', (e) => {
    if (state.started && !menu.open && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
      e.preventDefault(); // in the menu they press buttons and move sliders
    if ((e.code === 'Escape' || e.code === 'KeyE') && !$('paper').classList.contains('hidden')) {
      if (!e.repeat) {
        e.preventDefault();
        newspaper(false);
      }
      return;
    }
    if ((e.code === 'Escape' || e.code === 'KeyJ') && !$('journal').classList.contains('hidden')) {
      journal(false);
      return;
    }
    if ((e.code === 'Escape' || e.code === 'KeyE') && !$('safe').classList.contains('hidden')) {
      if (!e.repeat) {
        e.preventDefault();
        showSafe(false);
      }
      return;
    }
    if (state.wardrobe.open) {
      if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
        e.preventDefault();
        state.wardrobe.show(false);
      }
      return;
    }
    if (state.sports.open) {
      state.sports.key(e, true);
      return;
    }
    if (state.business.open) {
      if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
        e.preventDefault();
        state.business.show(false);
      }
      return;
    }
    if (E.flat.open) {
      if ((e.code === 'Escape' || e.code === 'KeyE' || e.code === 'KeyL') && !e.repeat) {
        e.preventDefault();
        E.flat.show(false);
      }
      return;
    }
    if (state.garage.open) {
      if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
        e.preventDefault();
        state.garage.show(false);
      }
      return;
    }
    if ((e.code === 'Escape' || e.code === 'KeyE') && !$('store').classList.contains('hidden')) {
      if (!e.repeat) {
        e.preventDefault();
        showStore(false);
      }
      return;
    }
    if ((e.code === 'Escape' || e.code === 'KeyE') && !$('war').classList.contains('hidden')) {
      if (!e.repeat) {
        e.preventDefault();
        showWar(false);
      }
      return;
    }
    if (e.code === 'Tab' && state.started && !state.paused) {
      e.preventDefault();
      if (!e.repeat && !state.photos.on && !state.command.on) state.hud.hold();
      return;
    }
    if (state.command.on && !state.paused) {
      if (/^Arrow/.test(e.code)) e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'KeyZ' || e.code === 'KeyX') state.squad.give(e.code === 'KeyZ' ? 'follow' : 'hold');
        else if (e.code === 'KeyB') state.squad.next();
        else state.command.key(e.code);
      }
      return;
    }
    if (state.pocket.on && !state.paused && state.pocket.key(e.code)) {
      e.preventDefault();
      return;
    }
    if (
      e.code === 'KeyN' &&
      !e.repeat &&
      state.started &&
      !state.paused &&
      !state.flight.on &&
      !state.giant.on &&
      !state.titan.on &&
      !state.photos.on &&
      !state.command.on
    ) {
      state.pocket.open(true);
      return;
    }
    if (e.code === 'KeyP' && !e.repeat && state.started && !state.paused) {
      state.pocket.open(false);
      state.photos.open(!state.photos.on);
      return;
    }
    if (e.code === 'KeyJ' && state.started && !state.paused) {
      state.pocket.open(false);
      state.photos.open(false);
      journal(true);
      return;
    }
    if (e.code === 'Escape') {
      if (menu.open) {
        if (!menu.back()) leaveMenu(false);
      } else if (state.paused) return;
      else if (state.started && !document.pointerLockElement) showMenu();
      return;
    }
    if (state.paused || !state.started) return;
    keys.add(e.code);
    if (e.repeat) return;
    if (state.flight.on && !state.photos.on) {
      if (e.code === 'KeyU' && !state.vehicle && !state.bikes.on) {
        player.slow = !player.slow;
        E.notify(player.slow ? 'Taking your time · U for your usual pace' : 'Your usual pace');
      }
      if (e.code === 'KeyE') interact();
      if (e.code === 'KeyR') state.flight.missile();
      return;
    }
    if (state.giant.on && !state.photos.on) {
      if (e.code === 'KeyE') interact();
      if (e.code === 'KeyF') useTool();
      if (e.code === 'KeyC') state.giant.view();
      return;
    }
    if (state.titan.on && !state.photos.on) {
      if (e.code === 'KeyE') interact();
      if (e.code === 'KeyF') useTool();
      if (e.code === 'Space') state.titan.leap();
      if (e.code === 'KeyY' || e.code === 'KeyC') state.titan.view();
      if (e.code === 'KeyZ') state.squad.give('follow');
      if (e.code === 'KeyX') state.squad.give('hold');
      if (e.code === 'KeyV') state.squad.give('attack');
      if (e.code === 'KeyB' && state.squad.members.length) state.squad.next();
      return;
    }
    if (e.code === 'KeyI' && !state.cover.question && !state.photos.on) {
      state.titan.call();
      return;
    }
    if (e.code === 'KeyH' && state.giant.log.own && !state.cover.question) {
      state.giant.call();
      return;
    }
    if (e.code === 'KeyK') {
      if (state.fold.on) notify('There is no open sky at the moment');
      else state.flight.call();
      return;
    }
    if (e.code === 'KeyO' && state.fold.log.own && !state.cover.question) {
      state.fold.toggle();
      return;
    }
    if (!state.photos.on && !state.vehicle && !state.cover.question && E.flat.key(e.code)) {
      keys.delete(e.code);
      return;
    }
    if (state.photos.on && (e.code === 'KeyF' || e.code === 'Enter')) {
      state.photos.take();
      return;
    }
    if (state.photos.on && (/^Digit/.test(e.code) || e.code === 'KeyE')) return;
    if (/^Digit[1-4]$/.test(e.code) && state.cover.question) state.cover.choose(+e.code.slice(-1) - 1);
    else if (/^Digit[1-7]$/.test(e.code)) selectTool(Number(e.code.slice(-1)));
    if (e.code === 'KeyR' && state.vehicle && state.vehicle.type !== 'tank') state.radio.turn(e.shiftKey ? -1 : 1);
    if (e.code === 'KeyY' && state.outside.free) state.outside.toggle();
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyF') useTool();
    if (e.code === 'KeyC') state.rides.on ? state.rides.duck() : state.weapons.scope();
    if (e.code === 'KeyT') state.transit.nap();
    if (e.code === 'KeyZ') state.squad.give('follow');
    if (e.code === 'KeyX') state.squad.give('hold');
    if (e.code === 'KeyV') state.squad.give('attack');
    if (e.code === 'KeyB' && state.squad.members.length) state.squad.next();
    if (e.code === 'KeyM') state.command.open(true);
    if (e.code === 'KeyT') state.cover.change();
    if (e.code === 'KeyG' && !state.vehicle && state.cover.story) notify('Nobody here can fly. Free roam allows it.');
    else if (e.code === 'KeyG' && !state.vehicle && !state.rides.on && !state.bikes.on) {
      state.fly = !state.fly;
      player.vy = 0;
      notify(state.fly ? 'Free flight · Space rises · Shift descends' : 'Free flight off');
    }
    if (e.code === 'Space' && state.rides.on) {
      state.rides.leave();
      return;
    }
    if (e.code === 'Space' && state.climb.on) {
      state.climb.leap();
      return;
    }
    if (e.code === 'Space' && !state.fly && !state.vehicle && !state.bikes.on?.kind) leap.ask();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Tab') state.hud.let();
    state.sports.key(e, false);
    keys.delete(e.code);
    state.command.keys.delete(e.code);
  });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => keys.delete('Fire'));
  window.addEventListener('blur', () => {
    state.hud.drop();
    keys.clear();
    state.command.keys.clear();
    touch.x = touch.z = 0;
  });
  document.addEventListener('mousemove', (e) => {
    if (state.started && !state.paused && document.pointerLockElement === renderer.domElement)
      look(e.movementX, e.movementY);
  });
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!state.started || state.paused) return;
    if (state.hud.wheel) {
      state.hud.close(true);
      return;
    }
    if (state.pocket.on) {
      state.pocket.shut();
      return;
    }
    if (state.command.on) {
      state.command.click(e.clientX, e.clientY);
      return;
    }
    if (document.pointerLockElement === renderer.domElement) {
      if (e.button === 0) {
        if (state.photos.on) state.photos.take();
        else {
          keys.add('Fire');
          useTool();
        }
      } else if (e.button === 2) state.weapons.scope();
      return;
    }
    state.dragged = false;
    state.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!state.drag || state.drag.id !== e.pointerId || !state.started || state.paused) return;
    let x = e.clientX - state.drag.x,
      y = e.clientY - state.drag.y;
    if (Math.abs(x) + Math.abs(y) > 1) state.dragged = true;
    look(x, y, 0.0036);
    state.drag.x = e.clientX;
    state.drag.y = e.clientY;
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (state.drag && e.pointerId === state.drag.id) {
      if (!state.dragged && e.pointerType !== 'touch') useTool();
      state.drag = null;
    }
  });
  renderer.domElement.addEventListener('pointercancel', () => (state.drag = null));
  renderer.domElement.oncontextmenu = (e) => e.preventDefault();
  // The rifle fires while the button is held (animate()), everything else once per press.
  $('touchAct').onpointerdown = () => {
    if (state.tool === RIFLE || state.flight.on || state.toss.held || state.fire.hose || state.sports.foot)
      keys.add('Fire');
    if (state.toss.held) state.toss.press();
  };
  $('touchAct').onclick = () => {
    if (state.tool !== RIFLE) useTool();
  };
  $('touchInteract').onclick = interact;
  $('touchScope').onclick = () => state.weapons.scope();
  $('viewBtn').onclick = () => {
    state.titan.view();
    if (state.outside.free) state.outside.toggle();
  };
  $('rideDuck').onclick = () => state.rides.duck();
  $('touchJump').onclick = () => {
    if (state.titan.on) return;
    if (state.rides.on) state.rides.leave();
    else if (state.fly) player.y += 2.8;
    else if (!state.vehicle && !state.flight.on && !state.giant.on) leap.ask();
  };
  $('shipBtn').onclick = () => {
    start();
    if (state.titan.on) notify('Climb out of your suit first');
    else if (state.fold.on) notify('There is no open sky at the moment');
    else state.flight.call();
  };
  $('radioBtn').onclick = () => state.radio.turn();
  $('foldBtn').onclick = () => {
    start();
    state.fold.toggle();
  };
  $('giantBtn').onclick = () => {
    start();
    state.giant.call();
  };
  $('titanBtn').onclick = () => {
    start();
    state.titan.call();
  };
  $('touchJump').onpointerdown = () => {
    if (state.titan.on) state.titan.leap();
    if (state.titan.on || state.vehicle || state.flight.on || state.fold.on || state.giant.on) keys.add('Space');
  };
  $('touchJump').onpointerup =
    $('touchJump').onpointercancel =
    $('touchJump').onpointerleave =
      () => keys.delete('Space');
  $('touchMimic').onpointerdown = () => keys.add('KeyQ');
  $('touchMimic').onpointerup =
    $('touchMimic').onpointercancel =
    $('touchMimic').onpointerleave =
      () => keys.delete('KeyQ');
  const joystick = $('joystick');
  const thumb = $('joystickThumb');
  function joy(e) {
    let r = joystick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2,
      d = Math.max(36, Math.hypot(x, z));
    touch.x = x / d;
    touch.z = z / d;
    thumb.style.transform = 'translate(' + touch.x * 32 + 'px,' + touch.z * 32 + 'px)';
  }
  joystick.onpointerdown = (e) => {
    joystick.setPointerCapture(e.pointerId);
    joy(e);
  };
  joystick.onpointermove = (e) => {
    if (joystick.hasPointerCapture(e.pointerId)) joy(e);
  };
  joystick.onpointerup = joystick.onpointercancel = () => {
    touch.x = touch.z = 0;
    thumb.style.transform = '';
  };
  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
}
