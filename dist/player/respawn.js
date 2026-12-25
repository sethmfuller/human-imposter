// Back to the embassy: on request, when caught, or after dying.
import { dollars } from './heist.js';
import { $, E, chunks, keys, notify, player, spawn } from '../core/basics.js';
import { state } from '../core/state.js';
import { stream } from '../world/stream.js';
import { exitCar, restockCars } from '../vehicles/entering.js';
import { setTime } from '../world/daytime.js';

export function home() {
  E.fest.quit();
  state.caper.abandon();
  state.sports.drop();
  E.vigor.drop();
  state.pocket.open(false);
  state.command.open(false);
  state.fold.drop();
  state.flight.drop();
  state.giant.drop();
  state.titan.drop();
  state.climb.drop();
  state.vault.drop();
  if (state.vehicle) exitCar();
  state.rides.drop();
  state.hide.leave();
  state.bikes.drop();
  restockCars();
  state.capture.abandon();
  state.squad.retreat();
  Object.assign(player, spawn, { vy: 0, grounded: true });
  state.fly = false;
  state.lastCenter = '';
  stream();
  notify('Returned to the embassy');
}
// The player is taken back to the embassy and loses what they carry, except in free roam, where nobody is after it.
export function wakeUp(title, text) {
  state.caper.abandon();
  state.sports.drop();
  E.vigor.drop();
  state.pocket.open(false);
  state.photos.open(false);
  state.command.open(false);
  const el = $('caught'),
    lost = state.cover.story ? state.heist.caught() : 0;
  restockCars();
  $('caughtTitle').textContent = title;
  $('caughtText').textContent = text;
  state.pursuit.health.fill();
  state.pursuit.render();
  state.jobs.end('Your shift is over');
  $('caughtMoney').textContent = lost
    ? 'They took the ' +
      dollars(lost) +
      ' you were carrying.' +
      (state.heist.wallet.safe ? ' The ' + dollars(state.heist.wallet.safe) + ' in your safe is untouched.' : '')
    : '';
  if (state.cover.G.kept) {
    $('caughtMoney').textContent += ' They kept your ' + state.cover.G.kept.toLowerCase() + '.';
    state.cover.G.kept = null;
  }
  el.classList.remove('hidden');
  state.paused = true;
  keys.clear();
  state.fold.drop();
  state.flight.drop();
  state.giant.drop();
  state.titan.drop();
  state.climb.drop();
  state.vault.drop();
  if (state.vehicle) exitCar();
  state.rides.drop();
  state.hide.leave();
  state.bikes.drop();
  state.capture.abandon();
  state.squad.retreat();
  Object.assign(player, spawn, { vy: 0, kx: 0, kz: 0, grounded: true });
  state.lastCenter = '';
  stream();
  state.hour = (state.hour + 3) % 24;
  setTime();
  for (const ch of chunks.values()) for (const r of ch.sub) r.check = Math.random();
  setTimeout(() => {
    el.classList.add('hidden');
    if ($('menu').classList.contains('hidden') && $('journal').classList.contains('hidden')) state.paused = false;
  }, 3800);
}
const DEATHS = {
  bike: [
    'You and the motorbike parted ways.',
    'The motorbike is fine. A resident sets it upright, pats it, and has you delivered to your embassy.',
  ],
  fire: [
    'You were in there too long.',
    'The brigade carries you out and asks whether you are supposed to be that colour. They leave you at your embassy, slightly smoked.',
  ],
  ship: [
    'They shot you down.',
    'You land in a tree, still in your seat. The wardens hand you a leaflet about air safety and carry you to your embassy. Your ship finds its own way home.',
  ],
  fall: [
    'You fell off a building.',
    'A resident congratulates you on your landing. They carry you to your embassy, in the right order.',
  ],
  shot: ['They shot you.', 'The wardens apologise to one another, and carry you back to your embassy to be repaired.'],
  car: ['You were run over.', 'A crowd gathers to admire how badly you bend. Somebody drops you off at your embassy.'],
  shell: ['A tank hit you.', 'The crew climbs out to see whether it worked. They carry you home, very impressed.'],
  loyal: [
    'You were beaten with bread.',
    'The residents of the city are proud, and out of bread. Somebody leaves you at your embassy.',
  ],
  train: [
    'You were hit by a train.',
    'It leaves on time. The staff return you to your embassy with a leaflet about platforms.',
  ],
  claw: [
    'An Iron Wraith swept you off your feet.',
    'It has been told to be gentle. The wardens return you to your embassy, with a form for the coat.',
  ],
  turret: [
    'A machine did not recognise you.',
    'The wardens tell it that it did very well. Then they carry you home, walking round it in a wide circle.',
  ],
  ram: ['They ran you off the road.', 'The wardens fill in a form about it, and leave you at your embassy.'],
};
export function die(why) {
  state.cover.died();
  wakeUp(...DEATHS[why]);
}
