// For tests: window.dev, only with #dev in the address.
import { signature } from '../world/change.js';
import { WAKES } from '../world/water.js';
import { heightAt } from '../world/estate.js';
import { groundAt } from '../world/ground.js';
import { music, openAir, recorded, sound } from '../audio/cues.js';
import { camera, lampPool, renderer, scene, sun } from './stage.js';
import { E, chunks, keys, player } from './basics.js';
import { state } from './state.js';
import { cityUpdate, layout, turnCity } from '../world/layout.js';
import { grass, mats, post, probe, scans } from './materials.js';
import { furnishFloor, roomsUpdate } from '../buildings/furnishing.js';
import { createChunk, disposeChunk, pendingChunks, stream } from '../world/stream.js';
import { setAlive } from '../world/parts.js';
import { blocked, fits, floorAt, wedged } from '../world/collision.js';
import { interact, selectTool, useTool } from '../player/actions.js';
import { enterCar, findCar } from '../vehicles/entering.js';
import { home } from '../player/respawn.js';
import { setTime, setWeather } from '../world/daytime.js';

// Everything a test may look at or change.
export function devHooks() {
  // Testing hooks: only with #dev in the address.
  if (location.hash === '#dev')
    window.dev = {
      city(d) {
        turnCity(d);
        state.cityHurry = true;
        state.cityWait = 0;
        cityUpdate(0);
      },
      looks: signature,
      get winter() {
        return state.winter;
      },
      season(t, o = {}) {
        state.winter.day = t;
        Object.assign(state.winter.ground, { snow: 0, road: 0, ruts: 0, slush: 0 }, o);
        state.winter.step(0, state.hour, 0, state.forecast.kind);
        state.winter.clothes();
        setTime();
      },
      radio: state.radio,
      fest: state.fest,
      town: state.town,
      fire: state.fire,
      paper: state.paper,
      favours: state.favours,
      title: state.title,
      guide: state.guide,
      wakes: WAKES,
      toss: state.toss,
      flight: state.flight,
      fold: state.fold,
      giant: state.giant,
      titan: state.titan,
      get spare() {
        return state.spare;
      },
      probe,
      grass,
      air: state.air,
      neon: state.neon,
      pigeons: state.pigeons,
      scans,
      climb: state.climb,
      vault: state.vault,
      nerves: state.nerves,
      hide: state.hide,
      jobs: state.jobs,
      photos: state.photos,
      music,
      address: state.address,
      driving: state.driving,
      getVehicle: () => state.vehicle,
      bodywork: state.bodywork,
      physics: state.physics,
      bikes: state.bikes,
      wedged,
      fits,
      rides: state.rides,
      crew: state.crew,
      relief: state.relief,
      subway: state.subway,
      squad: state.squad,
      capture: state.capture,
      leaders: state.leaders,
      command: state.command,
      base: state.base,
      shield: state.shield,
      battle: state.battle,
      elite: state.elite,
      turrets: state.turrets,
      reign: state.reign,
      get war() {
        return state.war;
      },
      basement: state.basement,
      valley: state.valley,
      groundAt,
      floorAt,
      blocked,
      estate: state.estate,
      heightAt,
      home,
      store: state.store,
      pursuit: state.pursuit,
      heist: state.heist,
      openAir,
      cover: state.cover,
      weapons: state.weapons,
      recorded,
      sound,
      createChunk,
      disposeChunk,
      furnishFloor,
      setAlive,
      useTool,
      selectTool,
      interact,
      post,
      sun,
      lampPool,
      life: state.life,
      chunks,
      player,
      renderer,
      mats,
      layout,
      scene,
      camera,
      E,
      roomsUpdate,
      go(x, z, yaw = 0, y = 0.16, pitch = 0) {
        state.giant.drop();
        state.titan.drop();
        Object.assign(player, { x, z, y, yaw, pitch, vy: 0 });
        state.lastCenter = '';
        stream();
        while (pendingChunks.length && pendingChunks[0].d <= 1.5) {
          const n = pendingChunks.shift(),
            o = chunks.get(n.k);
          if (o) disposeChunk(o);
          chunks.set(n.k, createChunk(n.ix, n.iz, n.detail));
        }
        roomsUpdate(0, true);
      },
      time(h) {
        state.hour = h;
        setTime();
        for (const ch of chunks.values()) for (const r of ch.sub) r.check = 0;
      },
      sky: setWeather,
      forecast: state.forecast,
      storm: state.storm,
      wet(on, kind = 'shower') {
        setWeather(on ? kind : 'dry');
        state.storm.cloud = state.wetness = on ? 1 : 0;
        state.storm.drops = on && state.raining ? 1 : 0;
        state.storm.fog = on && kind === 'fog' ? 1 : 0;
        state.storm.fury = kind === 'storm' && on ? 1 : 0;
        state.storm.flakes = on && (kind === 'snow' || kind === 'blizzard') ? 1 : 0;
        state.storm.gale = on && kind === 'blizzard' ? 1 : 0;
        if (state.storm.flakes) state.wetness = 0;
        setTime();
      },
      settle() {
        while (pendingChunks.length) {
          const n = pendingChunks.shift(),
            o = chunks.get(n.k);
          if (o) disposeChunk(o);
          chunks.set(n.k, createChunk(n.ix, n.iz, n.detail));
        }
      },
      fly(v) {
        state.fly = v;
      },
      enter: () => {
        const c = findCar();
        if (c) enterCar(c);
        return !!c;
      },
      keys,
    };
}
