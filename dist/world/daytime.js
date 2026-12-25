// The clock, the light of the hour, the weather and the seasons.
import * as THREE from '../vendor/three/three.module.min.js';
import { U } from '../render/gfx.js';
import { SEASONS, sunHour as skyHour } from './seasons.js';
import { glow, mist } from '../render/haze.js';
import { isOpen } from '../buildings/purposes.js';
import { inTunnel } from './ground.js';
import { WEATHER, wet } from './storm.js';
import { $, chunks, notify, player } from '../core/basics.js';
import { camera, hemi, scene, sun } from '../core/stage.js';
import { state } from '../core/state.js';
import { save } from '../core/save.js';
import { atmosphere, mats } from '../core/materials.js';
import { openAir, sound } from '../audio/cues.js';
import { floorAt } from './collision.js';

// How much mist and glowing haze the air holds (haze.js). None underground, in the folded city or above the clouds, and little indoors.
export function hazy() {
  const k = (1 - Math.max(state.deep, state.dug)) * (1 - state.indoors * 0.75);
  if (k < 0.02 || state.fold.on || state.flight.high) return null;
  return [
    Math.max(mist(state.hour, state.wetness * (state.raining ? 0 : 1), state.storm.cloud), state.storm.fog) * k,
    glow(atmosphere.mat.uniforms.sunDir.value.y, U.night.value, state.storm.cloud) * k,
  ];
}
// The clock runs a minute per second; the sun, sky, shop hours and everybody's routine follow it.
export const clockText = () => {
  const m = Math.floor(state.hour * 60) % 1440,
    h = Math.floor(m / 60);
  return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
};
let sunHour = -9;
export function setTime(force = true) {
  atmosphere.low = state.winter?.short || 0;
  atmosphere.white = state.storm.flakes * state.storm.cloud * (0.6 + 0.4 * state.storm.gale);
  const s = atmosphere.update(
      skyHour(state.hour, state.winter?.short || 0),
      state.storm.cloud * (1 - 0.35 * state.storm.flakes),
      { sun, hemi },
      state.indoors,
      state.upHill,
      state.storm.fury,
      state.storm.flash * (1 - state.deep),
      Math.max(state.storm.fog, state.storm.flakes * (0.22 + 0.55 * state.storm.gale)),
    ),
    n = U.night.value;
  exposure = s.exposure;
  // Down there it always looks the same: no sun, no sky, only lamps.
  if (state.deep > 0 || state.dug > 0) {
    const k = Math.max(state.deep, state.dug * 0.75),
      mix = THREE.MathUtils.lerp;
    sun.intensity *= 1 - k;
    hemi.intensity = mix(hemi.intensity, 0.62, k);
    hemi.color.lerp(LAMPLIGHT, k);
    scene.environmentIntensity = mix(scene.environmentIntensity, 0.1, k);
    exposure = mix(exposure, 1.05, k);
    scene.fog.color.lerp(MURK, k);
  }
  mats.glow.emissiveIntensity = 0.7 + n * 1.5;
  mats.warm.emissiveIntensity = 0.7 + n * 1.7;
  mats.vlight.emissiveIntensity = 0.35 + n * 2.6;
  mats.screen.emissiveIntensity = 0.55 + n * 0.4;
  mats.posterlit.emissiveIntensity = 0.04 + n * 0.62;
  mats.neon.emissiveIntensity = 1.1 + n * 1.6;
  soak(0);
  for (const ch of chunks.values()) for (const m of ch.signs) m.material.emissiveIntensity = 0.06 + n * 0.85;
  if (force || Math.abs(state.hour - sunHour) > 0.07) {
    sunHour = state.hour;
    state.lastLight = '';
  }
}
export let exposure = 1;
const LAMPLIGHT = new THREE.Color(0xffe9cc);
const MURK = new THREE.Color(0x1a1815);
// Hours pass at once, for somebody asleep: h of them. The systems of the town see every step.
export function passTime(h) {
  if (h > 0.5) {
    state.cityHurry = true;
    state.cityWait = 0;
  }
  state.hour = (state.hour + h) % 24;
  state.life.hour = state.hour;
  state.town.update(0.6);
  if (location.hash !== '#dev')
    for (let s = h * 60; s > 0; s -= 30) {
      const kind = state.forecast.step(Math.min(30, s));
      if (kind) setWeather(kind);
      seasons(Math.min(30, s));
    }
}
// Morning: everybody is somewhere else by now.
export function wake() {
  setTime();
  const seen = (p) => Math.hypot(p.x - player.x, p.z - player.z) < 4;
  for (const p of state.life.people.slice())
    if (p.who && !p.scene && !p.soldier && p.state !== 'down' && !seen(p)) state.life.remove(p);
  for (const ch of chunks.values()) for (const r of ch.sub) r.check = Math.random();
  save();
}
export function skipTime() {
  const stops = [8, 13, 18.6, 22];
  state.hour = stops.find((s) => s > state.hour + 0.2) ?? 8;
  setTime();
  state.life.people.forEach((p) => {
    if (p.state === 'act' && p.until < 1e8) p.until = Math.min(p.until, state.life.t + Math.random() * 9);
  });
  for (const ch of chunks.values()) for (const r of ch.sub) r.check = Math.random() * 3;
  notify(clockText());
}
// The year goes on, min minutes at a time. With #dev it stays summer, unless a test says otherwise.
function seasons(min) {
  if (!state.winter) return;
  const come = state.winter.step(state.town.day, state.hour, min, state.forecast.kind);
  if (!come) return;
  const S = SEASONS[come];
  notify(S.icon + ' ' + S.news);
  state.paper.log('season', { name: S.name, text: S.text }, player.x, player.z);
  if (come === 'winter' && !state.raining) setWeather('cloudy');
  save();
}
export function setWeather(kind) {
  if (state.forecast.kind !== kind) state.forecast.turn(kind);
  state.raining = wet(kind);
  const W = WEATHER[kind];
  $('weather').textContent = W.icon + ' ' + W.name;
  $('weather').title = 'The weather changes by itself';
  setTime();
}
export function weather(dt) {
  if (state.started && location.hash !== '#dev') {
    const kind = state.forecast.step(dt);
    if (kind) {
      setWeather(kind);
      notify(WEATHER[kind].news);
      save();
    }
  }
  seasons(dt);
  const mood = () =>
      state.storm.cloud +
      state.storm.fury +
      state.storm.flash +
      state.storm.fog +
      state.storm.flakes +
      state.storm.gale,
    was = mood();
  state.storm.step(dt, {
    kind: state.forecast.kind,
    calm: state.weapons.calm,
    thunder: (far) => sound('thunder', Math.max(0.15, 1 - far / 1300) * (0.35 + 0.65 * openAir())),
  });
  if (was !== mood()) setTime(false);
}
export function drawRain(dt) {
  state.storm.lying =
    state.winter.ground.snow + state.winter.ground.road > 0.01 && state.deep < 0.5 && !state.flight.high;
  state.storm.without = state.winter.look.bare > 0.8 ? state.bareLeaves : null;
  const dry =
    state.deep > 0.1 || inTunnel(player.x, player.y, player.z) > 0.3 || !!state.rides.on?.D.door || state.flight.high;
  state.storm.draw(dt, {
    camera,
    dry,
    shining: state.shining,
    tone: scene.fog.color,
    flat: !state.fold.on,
    share: state.quality === 'low' ? 0.3 : state.quality === 'high' ? 1 : state.spare ? 0.7 : 0.45,
    solid:
      state.raining || state.storm.power > 0 || state.storm.white > 0 || state.storm.lying
        ? [...[...chunks.values()].map((c) => c.group), state.estate.group]
        : [],
  });
  state.winter.off = state.deep > 0.5 && player.y < -2;
  state.winter.share(state.storm.shared.at.value, state.storm.white, mats.leaf.sprig, mats.leaf);
  state.winter.update(dt, {
    show: (!state.flight.high && state.deep < 0.5 && !state.title.on) || state.title.on,
    flat: !state.fold.on,
  });
  state.air.update(dt, {
    chunks,
    season: state.winter.look,
    buried: state.winter.ground.snow,
    eye: camera.position,
    share: state.quality === 'low' ? 0.4 : state.quality === 'high' || state.spare ? 1 : 0.6,
    show: !dry && state.deep < 0.5,
    hour: state.hour,
    wet: state.wetness,
    storm: state.storm.fury,
    floor: (x, z, y) => floorAt(x, z, y, y),
  });
  state.fire.draw(dt, {
    show: state.deep < 0.5 && !state.flight.high,
    wind: 0.3 + state.storm.fury,
    night: U.night.value,
  });
  state.neon.update(dt, {
    chunks,
    eye: camera.position,
    hour: state.hour,
    isOpen,
    show: state.deep < 0.5 && !state.flight.high,
    calm: state.weapons.calm,
  });
  state.pigeons.update(Math.min(dt, 0.1), {
    chunks,
    eye: camera.position,
    share: state.quality === 'low' ? 0.6 : 1,
    show: !dry && state.deep < 0.5 && !state.fold.on,
    good: state.hour > 6.2 && state.hour < 20 && !state.raining,
    shadows: state.quality === 'high',
  });
}
// The street soaks quickly and dries slowly.
export function soak(dt) {
  const to = state.raining ? 1 : state.winter?.ground.wet || 0;
  if (state.wetness !== to)
    state.wetness =
      state.wetness < to
        ? Math.min(to, state.wetness + dt / (state.raining ? 7 : 60))
        : Math.max(to, state.wetness - dt / 45);
  U.wet.value = state.wetness;
  mats.road.roughness = 0.93 - 0.55 * state.wetness;
  mats.road.color.setScalar(1 - 0.38 * state.wetness);
  mats.pave.roughness = 0.9 - 0.4 * state.wetness;
  mats.pave.color.setScalar(1 - 0.25 * state.wetness);
}
