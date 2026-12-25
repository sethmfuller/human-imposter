// Plays the first minutes of the game in a real browser: npm run smoke. Needs Playwright with Chromium; see CLAUDE.md.
// SHOT=file.png saves a picture at the end, or when a step fails. GL=metal draws with the graphics card of a Mac, which is much faster than without one.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright'),
  PORT = process.env.PORT || 8123,
  url = `http://127.0.0.1:${PORT}/#dev`,
  STORY = 'human-imposter-story-v1';
const server = spawn(process.execPath, [fileURLToPath(new URL('../../server.mjs', import.meta.url))], {
  env: { ...process.env, PORT },
  stdio: 'ignore',
});
let browser,
  page,
  code = 0;
const errors = [];
async function step(name, fn) {
  const t = Date.now();
  await fn();
  assert.deepEqual(errors, [], 'errors in the page');
  console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
}
// Drawing without a graphics card takes most of the time, so only one frame in twelve is drawn, on Low quality. The game itself runs in all of them.
// Count frames, not callbacks: while a step waits, Playwright asks for one in every frame too, and the game's own might then never be the twelfth.
function thin() {
  let n = 0,
    last = -1;
  const raf = requestAnimationFrame;
  requestAnimationFrame = (f) =>
    raf.call(window, (t) => {
      if (t !== last) {
        last = t;
        n++;
      }
      f(t);
    });
  const wait = setInterval(() => {
    if (!window.dev) return;
    clearInterval(wait);
    const q = document.querySelector('#quality'),
      r = dev.renderer,
      draw = r.render;
    q.value = 'low';
    q.onchange();
    r.render = function (...a) {
      if (n % 12 === 0 || r.getRenderTarget()?.width === 1152 /* the pictures residents take their colours from */)
        return draw.apply(this, a);
    };
  }, 5);
}
async function open(again = false) {
  /* going to the same address with a # does not load it again */ await (again ? page.reload() : page.goto(url));
  await page.waitForFunction(() => window.dev && window.imposter.loadedBlocks > 4, null, { timeout: 120000 });
}
const story = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), STORY);
try {
  for (let i = 0; ; i++)
    try {
      await fetch(url);
      break;
    } catch (e) {
      if (i > 50) throw e;
      await new Promise((r) => setTimeout(r, 100));
    }
  browser = await chromium.launch({
    args: [
      ...(process.env.GL ? ['--use-angle=' + process.env.GL] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']),
      '--ignore-gpu-blocklist',
    ],
  });
  page = await browser.newPage({ viewport: { width: 400, height: 250 } });
  await page.addInitScript(thin);
  page.setDefaultTimeout(
    120000,
  ); /* without a graphics card, shaders can take most of a minute, in whichever step first shows them */
  page.on('pageerror', (e) => errors.push(e.stack || e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  // Everything below runs with #dev, where much is switched off. Players start without it.
  await step('starts as it does for players, without #dev', async () => {
    await page.goto(url.replace('#dev', ''));
    await page.waitForFunction(() => document.querySelector('#loading').classList.contains('hidden'));
    assert.equal(await page.evaluate(() => document.querySelector('#error').textContent), '');
    await page.waitForFunction(() => window.imposter.loadedBlocks > 4);
    await page.evaluate(() => document.querySelector('#playBtn').click());
    const at = () => page.evaluate(() => ({ ...imposter.position })),
      a = await at();
    await page.keyboard.down('KeyW');
    await page.waitForFunction(({ x, z }) => Math.hypot(imposter.position.x - x, imposter.position.z - z) > 1.5, a);
    await page.keyboard.up('KeyW');
    // sw.js keeps the files: whatever it hands out has to be what the server has.
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#loading').classList.contains('hidden'));
    assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller));
    assert.equal(await page.evaluate(() => document.querySelector('#error').textContent), '');
    await page.evaluate(() => localStorage.clear());
    await page.goto('about:blank');
  });
  await step('loads', open);
  await step('shows the title page and the wiki', async () => {
    assert.ok(await page.evaluate(() => dev.title.on && !dev.guide.open));
    await page.evaluate(() => document.querySelector('#wikiBtn').click());
    assert.ok(await page.evaluate(() => dev.guide.open));
    await page.fill('#wikiSearch', 'bank');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => dev.guide.at), 'b-bank');
    assert.match(await page.evaluate(() => document.querySelector('.wiki-side').textContent), /9 am to 5 pm/);
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => !dev.guide.open && dev.title.on));
    await page.evaluate(() => document.querySelector('[data-menu=settings]').click());
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => document.querySelector('#menu').classList.contains('hidden') && dev.title.on));
  });
  await step('starts the story', async () => {
    await page.evaluate(() => document.querySelector('#playBtn').click());
    await page.waitForFunction(() => dev.cover.story);
    assert.equal(await page.evaluate(() => dev.cover.mission.id), 'words');
  });
  await step('walks', async () => {
    const at = () => page.evaluate(() => ({ ...imposter.position })),
      a = await at();
    await page.evaluate(() => dev.keys.add('KeyW'));
    await page.waitForFunction(({ x, z }) => Math.hypot(imposter.position.x - x, imposter.position.z - z) > 1.5, a);
    await page.evaluate(() => dev.keys.delete('KeyW'));
  });
  await step('fills the city with people and traffic', async () => {
    await page.evaluate(() => {
      dev.time(10);
      dev.go(19.4, 12, 0, 0.16);
    });
    await page.waitForFunction(() => imposter.people > 20 && imposter.traffic > 0);
  });
  // The lighter meshes take their colours from pictures of the full model; without those everybody a few metres away is black.
  await step('residents a few metres away have colours', async () => {
    await page.waitForFunction(() => dev.life.crowd.models.filter((m) => m?.photo).length >= 3);
    const lit = await page.evaluate(() => {
      const R = dev.renderer,
        gl = R.getContext(),
        fb = gl.createFramebuffer(),
        out = [];
      for (const m of dev.life.crowd.models) {
        if (!m?.photo) continue;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          R.properties.get(m.photo).__webglTexture,
          0,
        );
        const a = new Float32Array(576 * 1024 * 4);
        gl.readPixels(0, 0, 576, 1024, gl.RGBA, gl.FLOAT, a);
        let n = 0;
        for (let i = 0; i < a.length; i += 4) if (a[i] + a[i + 1] + a[i + 2] > 0.02) n++;
        out.push(n / (576 * 1024));
      }
      gl.deleteFramebuffer(fb);
      R.resetState();
      return out;
    });
    assert.ok(
      lit.every((k) => k > 0.05),
      'share of each picture that is not black: ' + lit,
    );
  });
  // With no bodies to lend, everybody is far away: drawn by the throng, and no woman by the simple bodies (some men still are: the mayor and Bobs have no place in the throng).
  await step('people far away are residents too', async () => {
    await page.waitForFunction(() => dev.life.throng.designs.filter(Boolean).length === 3);
    await page.evaluate(() => {
      dev.life.crowd.max = 0;
    });
    await page.waitForFunction(
      () => dev.life.throng.designs.reduce((n, d) => n + d.meshes.reduce((a, m) => a + m.count, 0), 0) > 0,
    );
    const r = await page.evaluate(() => {
      const L = dev.life;
      L.crowd.lend([]);
      L.draw(1 / 60);
      const bad = [];
      for (const d of L.throng.designs)
        for (const m of d.meshes) {
          const p = dev.renderer.properties.get(m.material).currentProgram;
          if (p?.diagnostics && !p.diagnostics.runnable) bad.push(m.material.customProgramCacheKey());
        }
      const simple = L.M.torsoF.count;
      L.crowd.max = 36;
      return { bad, simple };
    });
    assert.deepEqual(r, { bad: [], simple: 0 });
  });
  await step('throws a bottle, which shatters', async () => {
    await page.evaluate(() => {
      const T = dev.toss;
      for (const c of dev.chunks.values())
        for (const q of c.small || []) if (!T.held && q.name === 'Bottle' && !q.gone) T.pick({ s: T.middle(q) });
      if (!T.held) throw new Error('no bottle anywhere');
      dev.keys.add('Fire');
    });
    await page.waitForFunction(() => {
      dev.toss.press();
      return dev.toss.pressing && dev.toss.power > 0.2;
    });
    await page.evaluate(() => dev.keys.delete('Fire'));
    await page.waitForFunction(() => !dev.toss.held && dev.physics.pieces.some((d) => d.thing?.name === 'Bottle'));
    await page.waitForFunction(() => !dev.physics.pieces.some((d) => d.thing?.name === 'Bottle'));
  });
  await step('talks to two residents, which completes the first mission', async () => {
    for (let n = 0; n < 2; n++) {
      await page.waitForFunction(() => {
        const d = dev,
          p = d.life.people.find(
            (p) =>
              !p.used &&
              !p.warden &&
              !p.mayor &&
              !p.room &&
              !p.bike &&
              !p.still &&
              p.fear <= 0 &&
              ['act', 'pause', 'walk'].includes(p.state) &&
              !d.blocked(p.x, p.y + 0.05, p.z + 1.4, 0.33),
          );
        if (!p) {
          for (const q of d.life.people) if (q.used === 1) q.used = 0;
          return false;
        }
        p.used = 1;
        d.go(p.x, p.z + 1.4, 0, p.y);
        p.dist = 1.4;
        if (d.life.talkTarget() !== p) return false;
        const s = document.querySelector('#speech').classList;
        s.remove('show');
        d.interact();
        if (!s.contains('show')) return false;
        p.used = 2;
        return true;
      }); // a door may be nearer than the person; what is said goes away again, so it is checked right here
    }
    await page.waitForFunction(() => dev.cover.mission.id === 'watching');
  });
  await step('residents have a day of their own, and a missing barista is missed', async () => {
    await page.evaluate(() => {
      dev.time(10);
      dev.go(54, -27, 0, 0.16);
      dev.settle();
      window.shopAt = () => dev.chunks.get('1,-1')?.buildings.find((b) => b.use === 'cafe');
    });
    await page.waitForFunction(
      () => dev.life.people.some((p) => p.staff && p.who?.role === 'Barista' && p.room?.b === shopAt()),
      null,
      { timeout: 60000 },
    );
    const r = await page.evaluate(() => {
      const T = dev.town,
        L = dev.life,
        b = shopAt(),
        s = T.shop(b),
        L0 = L.people.filter((p) => p.who),
        out = { own: L0.length > 30, once: new Set(L0.map((p) => p.who.id)).size === L0.length };
      T.ledger.n.set(s.key, 0);
      T.shelves(b.ch, b);
      out.bare = b.sold === b.wares.length && b.sold > 5;
      T.ledger.add(s, 99);
      T.shelves(b.ch, b);
      out.full = b.sold < b.wares.length * 0.2;
      const p = L.people.find((p) => p.staff && p.who?.role === 'Barista' && p.room?.b === b),
        w = p.who;
      L.down(p, p.x + 1, p.z);
      T.deed('attack', p.x, p.z, [], null);
      out.hurt = T.out(w.id);
      out.mood = T.bonds.mood(w.id);
      out.kept = T.known().some((k) => k.name === w.name);
      T.gone.delete(w.id);
      T.bonds.list.clear();
      T.bonds.news.length = 0;
      dev.cover.cover.caught();
      return out;
    });
    assert.deepEqual(r, { own: true, once: true, bare: true, full: true, hurt: 'hurt', mood: 'enemy', kept: true });
    await page.evaluate(() => {
      dev.go(19.4, 12, 0, 0.16);
      dev.settle();
    });
  });
  await step('goes for a walk where a street was never built, and up a hill', async () => {
    const r = await page.evaluate(() => {
      const kinds = new Set(),
        l0 = [];
      for (let i = -7; i < 8; i++)
        for (let j = -9; j < 4; j++) {
          const l = dev.layout(i, j);
          for (const s in l.sides || {}) kinds.add(l.sides[s].kind);
          if (l.hill) l0.push(l);
        }
      const l = l0[0];
      dev.go(l.x + l.hill.x, l.z + l.hill.z, 0, l.height(l.x + l.hill.x, l.z + l.hill.z) + 0.05);
      return { kinds: kinds.size, h: l.hill.h };
    });
    assert.ok(r.kinds >= 6 && r.h > 2, JSON.stringify(r));
    await page.waitForTimeout(400);
    assert.ok((await page.evaluate(() => dev.player.y)) > 2);
    const M = await page.evaluate(() => {
      let M = null;
      for (let r = 0; r < 9 && !M; r++)
        for (let i = -r; i <= r && !M; i++)
          for (let j = -r; j <= r && !M; j++)
            for (const s of ['e', 's'])
              if (Math.max(Math.abs(i), Math.abs(j)) === r && dev.layout(i, j).sides?.[s]?.kind === 'market')
                M ||=
                  s === 'e'
                    ? { x: i * 54 + 27, z: j * 54, w: 5.5, d: 20 }
                    : { x: i * 54, z: j * 54 + 27, w: 20, d: 5.5 };
      dev.time(11);
      dev.go(M.x + 1, M.z + 1, 0, 0.16);
      dev.settle();
      return M;
    });
    await page.waitForFunction(
      () => dev.life.people.some((p) => p.role === 'Market trader' && p.state === 'act'),
      null,
      { polling: 250 },
    );
    /* two minutes of the street, without drawing them */ assert.ok(
      await page.evaluate((M) => {
        for (let i = 0; i < 2400; i++) {
          dev.life.update(0.05, 11, false);
          if (
            dev.life.people.some((p) => Math.abs(p.x - M.x) < M.w && Math.abs(p.z - M.z) < M.d && !p.staff && p.y > 0.1)
          )
            return true;
        }
        return false;
      }, M),
      'nobody goes to the market',
    );
    assert.ok(
      await page.evaluate(
        (M) => !dev.life.cars.some((c) => Math.abs(c.x - M.x) < M.w - 1 && Math.abs(c.z - M.z) < M.d - 2),
        M,
      ),
    );
    await page.evaluate(() => {
      dev.go(19.4, 12, 0, 0.16);
      dev.settle();
    });
  });
  await step('cars plan their way at every crossing', async () => {
    const ok = await page.evaluate(() => {
      const L = dev.life;
      for (let i = 0; i < 20 * 40; i++) L.update(0.05, 10, false);
      const c = L.cars.filter((c) => !c.way && !c.unit && !c.empty && !c.turn);
      return [c.length, c.filter((c) => c.next !== undefined && 'SRL'.includes(c.move)).length];
    });
    assert.ok(ok[0] > 3);
    assert.equal(ok[0], ok[1]);
  });
  await step('shows the city beyond the loaded blocks', async () => {
    await page.waitForFunction(() => {
      const g = dev.scene.getObjectByName('Skyline');
      return g?.visible && g.children.reduce((n, m) => n + m.count, 0) > 200;
    });
  });
  await step('lights the city after dark', async () => {
    await page.evaluate(() => {
      dev.time(22);
      const q = document.querySelector('#quality');
      q.value = 'high';
      q.onchange();
    });
    await page.waitForFunction(() => dev.post.lights.geo.instanceCount > 10 && dev.post.final.uniforms.lit.value === 1);
    await page.evaluate(() => {
      dev.time(10);
      const q = document.querySelector('#quality');
      q.value = 'low';
      q.onchange();
    });
  });
  await step('neon signs burn at night and go out with their window', async () => {
    await page.evaluate(() => {
      dev.time(19.5);
      dev.go(35, 23, -0.35, 0.16, 0.1);
    });
    await page.evaluate(() => dev.settle());
    await page.waitForFunction(() => {
      const n = dev.neon;
      return (
        n.signs.some((s) => s.use === 'cafe' && s.kind === 'open' && s.on) &&
        n.signs.some((s) => s.kind === 'blade' && s.on) &&
        n.lights.length
      );
    });
    await page.evaluate(() => {
      const s = dev.neon.signs.find((s) => s.use === 'cafe' && s.kind === 'open');
      s.pane.broken = true;
      window.neonPane = s.pane;
    });
    await page.waitForFunction(() => !dev.neon.signs.some((s) => s.pane === neonPane));
    await page.evaluate(() => {
      neonPane.broken = false;
      dev.time(10);
    });
  });
  await step('an aquarium stands where a bar was, with a tunnel to walk through', async () => {
    await page.evaluate(() => dev.go(95, -46, 0, 0.2));
    await page.evaluate(() => dev.settle());
    const q = await page.evaluate(() => {
      const b = dev.chunks.get('2,-1').buildings.find((b) => b.use === 'aquarium'),
        R = b?.rooms[0],
        n = (...k) => k.map((k) => R.batches.get(k)?.mesh.count || 0),
        t = b?.parts.find((p) => p.name === 'Ocean tunnel');
      return (
        R && {
          sea: n('pane|aqua', 'cyl|aqua'),
          t: !!t,
          free: !dev.blocked(t.x, 0.25, t.z, 0.33),
          wall: dev.blocked(t.x - 1.7, 0.25, t.z, 0.33),
          windows: b.parts.filter((p) => p.inside).length,
        }
      );
    });
    assert.ok(q && q.t && q.sea[0] >= 20 && q.sea[1] >= 1, JSON.stringify(q));
    assert.ok(q.free && q.wall && q.windows > 10, JSON.stringify(q));
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      dev.go(35, 23, -0.35, 0.16, 0.1);
      dev.settle();
    });
  });
  await step('the museum shows paintings and a dinosaur, and a label can be read', async () => {
    await page.evaluate(() => {
      dev.go(-10, -43, 0, 0.2);
      dev.settle();
    });
    await page.waitForFunction(() => dev.chunks.get('0,-1').buildings.find((b) => b.use === 'museum')?.rooms[0]?.group);
    const q = await page.evaluate(() => {
      const b = dev.chunks.get('0,-1').buildings.find((b) => b.use === 'museum'),
        R = b.rooms[0],
        n = (k) => R.batches.get(k)?.mesh.count || 0,
        p = b.parts.find((p) => p.name === 'Painting' && p.y < 3 && !p.occupied);
      for (const w of dev.life.people) if (Math.hypot(w.x - p.x, w.z - p.z) < 4) w.y -= 50;
      dev.go(p.x + Math.sin(p.face) * 1.3, p.z + Math.cos(p.face) * 1.3, p.face, 0.2);
      return { art: n('pane|art'), rex: n('x_rex|plain'), map: !!dev.mats?.art?.map, title: p.tag[0] };
    });
    assert.ok(q.art >= 20 && q.rex === 1, JSON.stringify(q));
    await page.waitForFunction(() => /Read/.test(document.querySelector('#targetHint').textContent));
    await page.keyboard.press('KeyE');
    await page.waitForFunction((t) => document.querySelector('#speechName').textContent === t, q.title);
    await page.evaluate(() => {
      dev.go(35, 23, -0.35, 0.16, 0.1);
      dev.settle();
    });
  });
  await step('an office has a living wall, a meeting room to walk into, and work on its screens', async () => {
    await page.evaluate(() => {
      dev.go(10, -49, 0, 4.9);
      dev.settle();
    });
    await page.waitForFunction(() => {
      const b = dev.chunks.get('0,-1').buildings.find((b) => b.use === 'office');
      return b?.rooms[0]?.group && b.rooms[1]?.group;
    });
    const q = await page.evaluate(() => {
      const b = dev.chunks.get('0,-1').buildings.find((b) => b.use === 'office'),
        r = b.parts.find((p) => p.name === 'Meeting room' && p.y > 4.6 && p.y < 8),
        n = (k) => b.rooms[1].batches.get(k)?.mesh.count || 0;
      return {
        film: n('pane|film'),
        wall: b.parts.some((p) => p.name === 'Living wall'),
        room: r && !dev.blocked(r.x, 4.9, r.z + 1.9, 0.33),
        glass: r && dev.blocked(r.x, 4.9, r.z - 2.25, 0.33),
      };
    });
    assert.ok(q.film > 20 && q.wall && q.room && q.glass, JSON.stringify(q));
    await page.evaluate(() => {
      dev.go(35, 23, -0.35, 0.16, 0.1);
      dev.settle();
    });
  });
  await step('a hotel has a fountain, clocks that are right, and rooms with at most one bathtub', async () => {
    await page.evaluate(() => {
      dev.go(-118, 5, 0, 4.9);
      dev.settle();
    });
    await page.waitForFunction(() => {
      const b = dev.chunks.get('-2,0')?.buildings.find((b) => b.use === 'hotel');
      return b?.rooms[0]?.group && b.rooms[1]?.group;
    });
    const q = await page.evaluate(async () => {
      const { chambers } = await import('./buildings/hotel.js'),
        b = dev.chunks.get('-2,0').buildings.find((b) => b.use === 'hotel'),
        P = b.parts,
        f = P.find((p) => p.name === 'Lobby fountain'),
        T = P.filter((p) => p.name === 'Bathtub' && p.y > 4.6 && p.y < 8),
        n = P.filter((p) => p.name === 'Room number' && p.y > 4.6 && p.y < 8).length;
      return {
        fountain: !!f && dev.blocked(f.x, 0.2, f.z, 0.33),
        clocks: P.some((p) => p.name === 'Key rack' || p.name === 'Grandfather clock'),
        baths: T.length,
        rooms: n,
        close: chambers(b.w / 2, b.d / 2, b.liftZ - b.z).some(
          ({ room: [x0, x1, z0, z1] }) =>
            T.filter((p) => p.x - b.x > x0 && p.x - b.x < x1 && p.z - b.z > z0 && p.z - b.z < z1).length > 1,
        ),
        way: !dev.blocked(b.x, 4.9, b.z + 5, 0.33),
      };
    });
    assert.ok(q.fountain && q.clocks && q.baths > 1 && q.baths <= q.rooms && !q.close && q.way, JSON.stringify(q));
    await page.evaluate(() => {
      dev.go(35, 23, -0.35, 0.16, 0.1);
      dev.settle();
    });
  });
  await step('a police station has a case board to stand in front of, posters and dispatch', async () => {
    await page.evaluate(() => {
      dev.go(-95, -46, 0, 0.2);
      dev.settle();
    });
    await page.waitForFunction(
      () => dev.chunks.get('-2,-1')?.buildings.find((b) => b.use === 'police')?.rooms[0]?.group,
    );
    const q = await page.evaluate(() => {
      const b = dev.chunks.get('-2,-1').buildings.find((b) => b.use === 'police'),
        n = (k) => b.parts.filter((p) => p.name === k && p.y < 4.6).length;
      return {
        board: n('Case board'),
        posters: n('Wanted poster'),
        dispatch: n('Dispatch desk'),
        film: b.rooms[0].batches.get('pane|film')?.mesh.count || 0,
        free: b.parts
          .filter((p) => p.name === 'Case board')
          .every((p) =>
            [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].some(
              ([x, z]) =>
                !dev.blocked(p.x + x * 1.1, 0.2, p.z + z * 1.1, 0.33) &&
                Math.abs(p.x + x * 1.1 - b.x) < b.w / 2 - 0.5 &&
                Math.abs(p.z + z * 1.1 - b.z) < b.d / 2 - 0.5,
            ),
          ),
      };
    });
    assert.ok(q.board === 1 && q.posters > 1 && q.dispatch === 1 && q.film > 8 && q.free, JSON.stringify(q));
    await page.evaluate(() => {
      dev.go(35, 23, -0.35, 0.16, 0.1);
      dev.settle();
    });
  });
  await step('the hospital has a scanner, an operating theatre and first aid', async () => {
    await page.evaluate(() => {
      dev.go(-52, 9, 0, 4.9);
      dev.settle();
    });
    await page.waitForFunction(() => {
      const b = dev.chunks.get('-1,0').buildings.find((b) => b.use === 'hospital');
      return b?.rooms[0]?.group && b.rooms[1]?.group;
    });
    const q = await page.evaluate(() => {
      const b = dev.chunks.get('-1,0').buildings.find((b) => b.use === 'hospital'),
        n = (f, k) => b.rooms[f].batches.get(k)?.mesh.count || 0,
        p = b.parts.find((p) => p.aid && p.y > 4.6 && p.y < 8);
      dev.pursuit.hurt(60);
      for (const w of dev.life.people) if (Math.hypot(w.x - p.x, w.z - p.z) < 5) w.y -= 50;
      let at = null;
      for (let i = 0; i < 16 && !at; i++) {
        const x = p.x + Math.sin(i * 0.393) * 1.1,
          z = p.z + Math.cos(i * 0.393) * 1.1;
        if (!dev.blocked(x, 4.9, z, 0.33)) at = [x, z];
      }
      if (at) dev.go(...at, Math.atan2(at[0] - p.x, at[1] - p.z), 4.9);
      return {
        film: n(1, 'pane|film'),
        scan: n(0, 'x_bore|ceramic'),
        table: b.parts.some((p) => p.name === 'Operating table'),
        at,
        health: dev.pursuit.health.value,
      };
    });
    assert.ok(q.film >= 15 && q.scan === 1 && q.table && q.at && q.health < 60, JSON.stringify(q));
    await page.waitForFunction(() => /First aid/.test(document.querySelector('#targetHint').textContent));
    await page.keyboard.press('KeyE');
    await page.waitForFunction(
      () => dev.pursuit.health.value === 100 && /Patched up/.test(document.querySelector('#notice').textContent),
    );
    await page.evaluate(() => {
      dev.go(35, 23, -0.35, 0.16, 0.1);
      dev.settle();
    });
  });
  await step('a flat is furnished, a fire burns in it, and there is room to walk', async () => {
    await page.evaluate(() => {
      dev.go(44, 1, 0, 4.9);
      dev.settle();
    });
    await page.waitForFunction(() => dev.chunks.get('1,0').buildings.find((b) => b.use === 'cafe').rooms[1]?.group);
    const q = await page.evaluate(() => {
      const b = dev.chunks.get('1,0').buildings.find((b) => b.use === 'cafe'),
        R = b.rooms[1],
        n = (k) => R.batches.get(k)?.mesh.count || 0,
        p = (n) => b.parts.filter((p) => p.level === 1 && p.name === n),
        F = p('Fireplace')[0];
      return {
        fire: n('pane|hearth'),
        soft: n('f_cushion|fabric'),
        sofa: p('Sofa').length,
        shelves: p('Wall shelves').length,
        solid: F && dev.blocked(F.x, 4.9, F.z, 0.2),
        hall: !dev.blocked(44, 4.9, 1, 0.33),
      };
    });
    assert.ok(q.fire === 1 && q.soft > 40 && q.sofa && q.shelves && q.solid && q.hall, JSON.stringify(q));
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      dev.go(35, 23, -0.35, 0.16, 0.1);
      dev.settle();
    });
  });
  await step('the sky stays with the camera', async () => {
    assert.equal(
      await page.evaluate(() => {
        let d = null;
        dev.scene.traverse((m) => {
          if (m.material?.uniforms?.zen) d = m.position.distanceTo(dev.camera.position);
        });
        dev.E.sky(0);
        return typeof dev.E.sky(0) === 'string' ? 'a name' : d < 80 ? 'near' : 'far ' + d;
      }),
      'near',
    );
  });
  await step('mist lies in the streets at dawn and is gone at noon', async () => {
    const at = async (h) => {
      await page.evaluate((h) => {
        dev.time(h);
        window.hazeFrame = dev.renderer.info.render.frame;
        window.hazeAt = performance.now(); // it settles over time, however fast the frames are
      }, h);
      await page.waitForFunction(
        () => dev.renderer.info.render.frame > hazeFrame + 30 && performance.now() > hazeAt + 2000,
      );
      return page.evaluate(() => dev.post.final.uniforms.haze_.value.toArray());
    };
    const dawn = await at(6.4),
      noon = await at(12);
    assert.ok(dawn[0] > 0.8 && dawn[1] > 0.5, dawn.join());
    assert.ok(noon[0] < 0.05 && noon[1] < 0.3, noon.join());
    await page.evaluate(() => dev.time(10));
  });
  await step('a river mirrors its surroundings and boats leave a wake', async () => {
    await page.evaluate(() => {
      window.was = { ...imposter.position };
      dev.fly(true);
      dev.go(-20, -122, -0.7, -5, -0.1);
      const q = document.querySelector('#quality');
      q.value = 'high';
      q.onchange();
    });
    await page.waitForFunction(() => {
      let wet = false;
      dev.scene.traverse((o) => {
        wet ||= !!o.geometry?.attributes.aDepth && o.material === dev.mats.river && !!o.material.envMap;
      });
      return wet && dev.post.final.uniforms.wet.value === 1 && dev.wakes.every((w) => w.x < 1e5);
    });
    await page.evaluate(() => {
      const q = document.querySelector('#quality');
      q.value = 'low';
      q.onchange();
      dev.fly(false);
      dev.go(19.4, 12, 0, 0.16);
    });
    await page.waitForFunction(() => dev.post.final.uniforms.wet.value === 0);
  });
  await step('a thunderstorm comes, stays out of houses and goes', async () => {
    await page.evaluate(() => {
      dev.wet(true, 'storm');
      dev.storm.from.x = 1e9;
      dev.storm.hit(100);
    });
    await page.waitForFunction(
      () =>
        dev.storm.power === 1 &&
        dev.storm.group.visible &&
        dev.storm.curtains.every((c) => c.geometry.instanceCount > 100) &&
        dev.storm.from.x < 1e8 &&
        !dev.storm.late.length,
    );
    await page.evaluate(() => dev.wet(false));
    await page.waitForFunction(() => !dev.storm.group.visible && dev.post.final.uniforms.wet.value === 0);
  });
  await step('manholes steam and leaves lie under the trees', async () => {
    await page.evaluate(() => dev.go(24.5, 12, 0));
    await page.waitForFunction(
      () => dev.air.group.visible && dev.air.vents.some((v) => v.w > 0.1) && dev.air.leaves.count > 100,
    );
    const low = await page.evaluate(
      () =>
        [...dev.chunks.values()]
          .flatMap((c) => c.trees || [])
          .flatMap((p) => (p.shed || []).map((l) => l.y - (p.y - p.h / 2)))
          .filter((y) => Math.abs(y) > 0.8).length,
    );
    assert.equal(low, 0);
  });
  await step('pigeons take off when startled and land again', async () => {
    const r = await page.evaluate(() => {
      dev.go(3, -18, 0);
      const g = dev.pigeons,
        A = { chunks: dev.chunks, eye: dev.camera.position, show: true, share: 1, good: true, shadows: false };
      for (let i = 0; i < 12; i++) g.update(1 / 60, A);
      const f = dev.chunks.get('0,0').flocks[0];
      dev.go(f.x, f.z + 12, 0);
      const modes = () => new Set(f.birds.map((b) => b.mode));
      for (let i = 0; i < 60 * 50 && !f.birds.every((b) => b.mode === 'ground'); i++) g.update(1 / 60, A); // they may still be away because of the rain
      g.scare(f.x, f.z, 5);
      for (let i = 0; i < 90; i++) g.update(1 / 60, A);
      const up = [...modes()].join(),
        high = Math.min(...f.birds.map((b) => b.y));
      for (let i = 0; i < 60 * 50 && f.state !== 'ground'; i++) g.update(1 / 60, A);
      return { n: f.birds.length, up, high, down: [...modes()].join(), y: f.birds.every((b) => b.y === f.y) };
    });
    assert.ok(r.n > 4 && r.high > 1, JSON.stringify(r));
    assert.equal(r.up, 'fly');
    assert.equal(r.down, 'ground');
    assert.ok(r.y);
  });
  await step('cars have drivers behind the glass, also once the player gets in and loses a window', async () => {
    const r = await page.evaluate(() => {
      const L = dev.life,
        c = L.cars.find((c) => !c.empty && !c.unit),
        v = {
          type: 'sedan',
          color: 0x9a2430,
          x: dev.player.x,
          y: 0.02,
          z: dev.player.z - 7,
          yaw: 1,
          pitch: 0,
          harm: { gone: 4, flat: 0, holes: [] },
        },
        m = (v.model = dev.E.makeCarModel('sedan', v.color));
      dev.bodywork.dress(v);
      dev.bodywork.seat(v);
      for (const q of m.children) q.frustumCulled = false;
      window.testCar = m;
      return {
        ok:
          !!c &&
          !!m.children[0].geometry.attributes.aSeam &&
          !!m.children[1].geometry.attributes.aCabA &&
          m.children[1].geometry.attributes.aGone.array[0] === 4,
        sit: L.V.sedan[1].geometry.attributes.aSit.count,
      };
    });
    assert.ok(r.ok);
    assert.equal(r.sit, 16);
    await page.waitForFunction(() => {
      const f = dev.renderer.info.render.frame;
      window.carFrame ??= f;
      return f > carFrame + 30;
    });
    assert.ok(
      await page.evaluate(() => {
        const seen = dev.renderer.properties.get(testCar.children[1].material).uniforms?.uSit === testCar.userData.sit;
        testCar.removeFromParent();
        return seen;
      }),
    );
  });
  await step('a shop burns, the player puts it out, and it is in the paper with a picture', async () => {
    await page.evaluate(() => {
      dev.time(10.5);
      dev.go(-6, -12, 0, 0.16);
      dev.settle();
    });
    await page.evaluate(() => {
      let b = null;
      for (const c of dev.chunks.values())
        if (c.detail)
          for (const q of c.buildings || []) if (!b && q.use !== 'house' && dev.fire.start(q, undefined, 'oven')) b = q;
      const F = dev.fire;
      Object.assign(F.list[0], { delay: 1e9 }).blaze.heat = 0.75;
      const w = F.list[0].wins[0];
      dev.go(w.x + w.nx * 13, w.z + w.nz * 13, Math.atan2(w.nx, w.nz), 0.16, 0.05);
    });
    await page.waitForFunction(() => dev.fire.list[0]?.pic, null, { timeout: 30000 });
    const r = await page.evaluate(() => {
      const F = dev.fire,
        f = F.list[0],
        h = f.blaze.heat;
      for (let i = 0; i < 400 && F.list.length; i++) {
        f.blaze.water = 0;
        if (f.blaze.step(0.2, 1.2)) F.finish(f, 'out');
      }
      const e = dev.paper.events.at(-1);
      dev.life.hour += 1;
      dev.E.showPaper(true);
      const text = document.querySelector('#paperBody').textContent,
        img = !!document.querySelector('#paperBody img');
      dev.E.showPaper(false);
      return { h, left: F.list.length, kind: e?.kind, pic: !!e?.pic, extra: /EXTRA/.test(text), img };
    });
    assert.ok(r.h > 0.3 && r.kind === 'fire' && r.pic && r.extra && r.img, JSON.stringify(r));
    assert.equal(r.left, 0);
    await page.evaluate(() => dev.fire.reset());
  });
  await step('does somebody a favour', async () => {
    const r = await page.evaluate(async () => {
      const { offer } = await import('./people/favours.js'),
        F = dev.favours,
        T = dev.town;
      let o = null,
        q = null;
      for (const p of dev.life.people)
        if (p.who && (o = offer(p.who, F.context(p.who), T.now, Math.random, 'parcel'))) {
          q = p;
          break;
        }
      if (!o) return null;
      const was = T.bonds.of(o.from),
        cash = dev.heist.wallet.cash;
      F.take(o);
      F.update(1);
      const s = F.spot;
      dev.player.x = s.x;
      dev.player.z = s.z + 1.2;
      dev.player.y = 0.2;
      const door = !!F.point();
      F.finish(T.find(o.to), null);
      return { door, on: F.on, bond: T.bonds.of(o.from) - was, cash: dev.heist.wallet.cash - cash, done: F.done };
    });
    assert.ok(r && r.door && r.bond > 0 && r.cash > 0 && r.on === null && r.done > 0, JSON.stringify(r));
  });
  await step('pauses, looks through the menu and resumes', async () => {
    const view = () => page.evaluate(() => document.querySelector('#menu [data-view]:not(.hidden)').dataset.view),
      open = () => page.evaluate(() => !document.querySelector('#menu').classList.contains('hidden')),
      mission = () => page.evaluate(() => dev.cover.mission.id);
    await page.evaluate(() => document.querySelector('#menuBtn').click());
    assert.equal(await view(), 'main');
    for (const v of ['controls', 'settings', 'game']) {
      await page.evaluate((v) => document.querySelector(`#menu [data-open=${v}]`).click(), v);
      assert.equal(await view(), v);
      await page.keyboard.press('Escape');
      assert.equal(await view(), 'main');
    }
    const was = await mission();
    await page.evaluate(() => {
      document.querySelector('#menu [data-open=game]').click();
      document.querySelector('#restartStory').click();
    });
    assert.equal(await mission(), was, 'one press must not restart');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    assert.equal(await open(), false);
  });
  await step('takes a photograph', async () => {
    await page.keyboard.press('KeyP');
    await page.keyboard.press('KeyF');
    await page.waitForFunction(() => dev.photos.list.length === 1);
    await page.keyboard.press('KeyP');
    assert.equal(await page.evaluate(() => dev.photos.on), false);
  });
  await step('climbs a fire escape to the roof', async () => {
    await page.evaluate(() => dev.go(48, -20, 0, 0.16));
    await page.waitForFunction(() => dev.chunks.get('1,0')?.buildings.some((b) => b.escape));
    await page.evaluate(() => {
      const b = dev.chunks.get('1,0').buildings.find((b) => b.escape),
        e = b.escape;
      dev.go(e.x, e.z - 0.6, Math.PI, 0.16);
      if (!dev.climb.interact()) throw new Error('no way up');
      window.roof = e.top;
      dev.keys.add('KeyW');
    });
    await page.waitForFunction(() => !dev.climb.on);
    await page.evaluate(() => dev.keys.delete('KeyW'));
    assert.ok(await page.evaluate(() => imposter.position.y > roof - 0.1));
  });
  await step('finds the basement and beams in soldiers, who ride up along', async () => {
    await page.evaluate(() => dev.go(-12.6, 376.2, Math.PI, 24.8));
    await page.waitForFunction(() => /Sunflowers/.test(document.querySelector('#targetHint').textContent));
    await page.evaluate(() => {
      dev.interact();
      dev.go(-10.8, 375.9, -Math.PI / 2, 24.8);
    });
    await page.waitForFunction(() => dev.basement.at === 'bottom');
    await page.evaluate(() => dev.go(-3.7, 373.6, 0, 15.05));
    await page.waitForFunction(() => /Beam in/.test(document.querySelector('#targetHint').textContent));
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => dev.squad.members.length === 4);
    await page.evaluate(() => dev.go(-10.8, 375.9, 0, 15.05));
    await page.waitForFunction(() => dev.squad.members.every((m) => dev.basement.riding(m)));
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => dev.basement.at === 'top' && dev.squad.members.every((m) => m.y > 24));
  });
  await step('soldiers follow, hold and win a fight', async () => {
    const r = await page.evaluate(() => {
      const S = dev.squad,
        L = dev.life,
        d = dev,
        run = (n) => {
          for (let i = 0; i < n * 20; i++) {
            L.update(0.05, 10, false);
            S.update(0.05);
          }
        };
      d.go(19.4, 12, 0, 0.16);
      S.reset();
      for (let i = 0; i < 4; i++) S.make(i, 20 + i * 0.7, 0.16, 14 + (i % 2));
      d.player.z = -6;
      d.player.grounded = true;
      run(5);
      const near = S.members.map((m) => Math.hypot(m.x - d.player.x, m.z - d.player.z) < 7);
      S.give('hold');
      d.player.z = 12;
      run(4);
      const held = S.members.map((m) => m.z < 0);
      const w = L.person({ role: 'Warden' });
      Object.assign(w, { warden: true, x: 19.4, z: -18, y: 0.16, state: 'hunt', act: 'aim', ch: null, room: null });
      run(12);
      const won = w.state === 'down' || !L.people.includes(w);
      S.reset();
      for (const q of L.people.filter((q) => q.warden)) L.remove(q);
      d.cover.cover.exposed = false;
      return { near, held, won, left: S.members.length };
    });
    assert.deepEqual(r, { near: Array(4).fill(true), held: Array(4).fill(true), won: true, left: 0 });
  });
  await step('soldiers are wounded, helped up, arrested and freed from the wagon', async () => {
    const r = await page.evaluate(() => {
      const S = dev.squad,
        C = dev.capture,
        L = dev.life,
        run = (n, done) => {
          for (let i = 0; i < n * 20; i++) {
            L.update(0.05, 10, false);
            S.update(0.05);
            C.update(0.05);
            dev.rides.carry(0.05);
            if (done?.()) return true;
          }
          return false;
        };
      dev.go(19.4, 20, 0, 0.16);
      S.reset();
      C.reset();
      for (let i = 0; i < 2; i++) S.make(i, 20 + i * 1.2, 0.16, 14);
      S.hurt(S.members[1], 999, 0, 0);
      const helped = run(20, () => !C.wounded.length);
      for (const p of S.members.slice()) S.hurt(p, 999, 0, 0);
      for (let i = 0; i < 2; i++) dev.life.person({ role: 'Warden' });
      for (const w of L.people.filter((w) => w.role === 'Warden').slice(-2))
        Object.assign(w, { warden: true, x: 21, z: 17, y: 0.16, state: 'hunt', ch: dev.chunks.get('0,0'), room: null });
      const held = run(20, () => C.captives.length === 2),
        go = run(300, () => C.job?.state === 'go'),
        n = C.aboard.length;
      run(3);
      C.halt();
      for (const w of L.people.slice()) if (w.warden) L.remove(w);
      const free = C.unlock(C.wagon);
      run(2);
      const up = S.up.length;
      S.reset();
      C.reset();
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      return { helped, held, go, n, free, up };
    });
    assert.deepEqual(r, { helped: true, held: true, go: true, n: 2, free: true, up: 2 });
  });
  await step('finds a lost leader and commands two squads from above', async () => {
    await page.evaluate(() => {
      dev.squad.reset();
      dev.go(10.6, 53.4, -1.57, 0.8);
    });
    await page.waitForFunction(() => /human in armour/.test(document.querySelector('#targetHint').textContent));
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => dev.capture.army.found.includes('marlowe'));
    await page.evaluate(() => {
      dev.go(19.4, 12, 0, 0.16);
      for (const team of [0, 3])
        for (let i = 0; i < 2; i++)
          dev.squad.make(dev.squad.room(), 18 + team * 2, 0.16, 13 + i * 2, 0, { team, leader: !i });
    });
    await page.keyboard.press('KeyM');
    await page.waitForFunction(() => dev.command.k === 1 && dev.command.shown?.some((m) => m.team === 3));
    await page.evaluate(() => {
      const C = dev.command,
        at = C.shown.find((m) => m.team === 3).p;
      C.click(...at);
      C.click(innerWidth * 0.22, innerHeight * 0.5);
    });
    assert.deepEqual(await page.evaluate(() => [dev.squad.sel, dev.squad.orders[0].kind, dev.squad.orders[3].kind]), [
      3,
      'follow',
      'attack',
    ]);
    await page.keyboard.press('KeyM');
    await page.waitForFunction(() => !dev.command.on);
    // Every design has loaded, the heavies' machine included. A gap here is drawn as simple armour.
    await page.waitForFunction(() => dev.life.crowd.waiting === false);
    assert.ok(await page.evaluate(() => dev.life.crowd.models.length === 8 && dev.life.crowd.models.every((m) => m)));
    await page.evaluate(() => {
      dev.squad.reset();
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
    });
  });
  await step('takes out the phone, reads what witnesses saw, and finds the way on the map', async () => {
    await page.evaluate(() => {
      dev.go(4, 17, 0, 0.16);
      dev.settle();
    });
    await page.keyboard.press('KeyN');
    await page.waitForSelector('#phone:not(.hidden)');
    const r = await page.evaluate(() => {
      const E = dev.E,
        P = E.phone;
      E.paper.log('robbery', { place: 'Civic Trust', t: dev.town.now - 0.5 }, 4, 10);
      P.go('blink');
      const said = P.posts().some((p) => p.kind === 'robbery'),
        n = document.querySelectorAll('#phoneBody article').length;
      P.go('map');
      P.choose(200, -20);
      const way = P.path?.length,
        at = P.mark?.name;
      P.go('people');
      const text = document.querySelector('#phoneBody').textContent;
      return { said, n, way, at, people: text.length };
    });
    assert.ok(r.said, 'nobody posted');
    assert.ok(r.n > 8, 'posts ' + r.n);
    assert.ok(r.way > 1, 'no way');
    assert.ok(r.at);
    assert.ok(r.people > 10);
    await page.keyboard.press('KeyN');
    assert.ok(
      await page.evaluate(() => {
        const P = dev.E.phone,
          off = !P.on;
        P.mark = P.path = null;
        return off;
      }),
    );
  });
  await step('runs after a stolen bag and brings it back, and a car that gave up drives on', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        S = E.scenes,
        L = dev.life,
        pl = E.player;
      dev.time(12);
      dev.go(4, 17, 0, 0.16);
      dev.settle();
      const tick = (n) => {
          for (let i = 0; i < n; i++) {
            L.update(0.1, 12, false);
            S.update(0.1);
          }
        },
        start = (k) => {
          for (let i = 0; i < 300 && !S.begin(k); i++) L.update(0.1, 12, false);
          const o = S.on;
          for (let i = 0; i < 900 && S.on === o && o?.step === 'come'; i++) tick(1);
          return S.on === o && o?.step !== 'come' ? o : null; /* somebody held up on the way: begin again */
        };
      let o = null;
      for (let i = 0; i < 4 && !o; i++) o = start('thief');
      if (!o) return { no: 'thief' };
      for (let i = 0; i < 700 && o.step === 'wait'; i++) tick(1);
      tick(30);
      const q = o.cast[1],
        v = o.cast[0];
      Object.assign(pl, { x: q.x + 1, z: q.z, y: 0.16, yaw: Math.PI / 2 });
      tick(0);
      L.update(0.01, 12, false);
      S.interact();
      const have = o.step;
      S.end('good', 'Mine!', v);
      const done = S.done;
      S.drop();
      dev.go(4, 17, 0, 0.16);
      dev.settle();
      o = null;
      for (let i = 0; i < 4 && !o; i++) o = start('breakdown');
      if (!o) return { no: 'car' };
      const c = o.car,
        stood = !!c.empty;
      S.end('good', 'It goes!', o.cast[0]);
      for (let i = 0; i < 250 && S.on === o; i++) tick(1);
      return { have, done, stood, runs: !c.empty && L.cars.includes(c), left: L.people.filter((p) => p.scene).length };
    });
    assert.deepEqual(r, { have: 'back', done: 1, stood: true, runs: true, left: 0 });
  });
  await step('crumples two cars that meet, and loses a bonnet', async () => {
    await page.evaluate(() => dev.E.physics.load());
    await page.waitForFunction(() => dev.E.physics.ready);
    const r = await page.evaluate(() => {
      const E = dev.E,
        B = E.bodywork,
        L = dev.life;
      dev.go(20, -2, 0, 0.16);
      dev.settle();
      L.cars = L.cars.filter((c) => Math.hypot(c.x - 29, c.z + 6) > 40);
      E.takeBus(29, -6, 0, 'sedan', 0x9a2f2a);
      const v = E.getVehicle(),
        o = E.physics.idle('hatch', 0x2f5a8a, { x: 29, y: 0, z: -10.6, yaw: 0 }, { carColor: 0x2f5a8a });
      L.cars.push(o);
      const n = E.physics.pieces.length;
      E.physics.crash(v, o, { nx: 0, nz: -1 }, 22);
      const lost = E.physics.pieces.length > n,
        mine = B.faults(v),
        other = B.faults(o),
        shader = v.model.userData.hurt.a.value.slice(0, 2).every((q) => q > 0.5);
      E.physics.free(v);
      window.wreck = [v, o];
      return { lost, mine: mine.includes('no bonnet'), other: other.includes('no rear bumper'), shader };
    });
    assert.deepEqual(r, { lost: true, mine: true, other: true, shader: true });
    await page.waitForTimeout(700);
    const mended = await page.evaluate(() => {
      const [v, o] = wreck,
        B = dev.E.bodywork;
      B.mend(v);
      const k = [B.faults(v).length, v.model.userData.hurt.a.value[0]];
      dev.E.leaveCar();
      dev.life.cars.splice(dev.life.cars.indexOf(o), 1);
      return k;
    });
    assert.deepEqual(mended, [0, 0]);
  });
  await step('gets over a bench, and shows what the body feels', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        pl = E.player,
        V = E.vault,
        frame = () => new Promise((ok) => requestAnimationFrame(ok)),
        until = async (f) => {
          for (const t = performance.now(); performance.now() - t < 20e3; await frame()) if (f()) return true;
          return false;
        };
      dev.go(0, 3);
      dev.settle();
      const s = dev.chunks
        .get('0,0')
        .parts.filter((p) => /bench/i.test(p.name) && p.collider && p.alive)
        .map((p) => {
          const c = p.collider,
            flat = c.maxX - c.minX > c.maxZ - c.minZ,
            x = flat ? p.x : c.minX - 0.45,
            z = flat ? c.minZ - 0.45 : p.z;
          return { x, z, ux: flat ? 0 : 1, uz: flat ? 1 : 0, y: E.floorAt(x, z, 0.4, 0.4) };
        })
        .find((q) => !E.solid(q.x, q.y + 0.01, q.z, 0.32, 1.7));
      if (!s) return { found: false };
      Object.assign(pl, { x: s.x, z: s.z, y: s.y, vy: 0, mx: 0, mz: 0, grounded: true });
      const went = V.tries(s.ux, s.uz, true, 1);
      const over = await until(() => !V.on),
        far = (pl.x - s.x) * s.ux + (pl.z - s.z) * s.uz;
      E.vigor.out = true;
      E.vigor.air = 0;
      pl.mx = pl.mz = 0;
      const tired = await until(() => ((E.vigor.air = 0), E.nerves.mood.tired > 0.5));
      E.vigor.out = false;
      E.vigor.air = 1;
      E.nerves.hit(20, [pl.x + 1, pl.z]);
      const trip = E.nerves.mood.trip > 0.5;
      E.nerves.begin('watch');
      return {
        found: true,
        went,
        over,
        far: far > 0.8,
        stuck: E.solid(pl.x, pl.y + 0.02, pl.z, 0.3, 1.7),
        tired,
        trip,
      };
    });
    assert.deepEqual(r, { found: true, went: true, over: true, far: true, stuck: false, tired: true, trip: true });
  });
  await step('changes clothes at the wardrobe, has a haircut, and walks seen from behind', async () => {
    await page.waitForFunction(() => dev.E.you.ready);
    await page.evaluate(() => {
      const E = dev.E;
      dev.home();
      dev.settle();
      const w = dev.chunks.get('0,7').parts.find((p) => p.id.includes('quarters.wardrobe'));
      Object.assign(E.player, { x: w.x, z: w.z + 1.1, y: w.y - w.h / 2 });
    });
    await page.waitForFunction(() => document.getElementById('targetHint').textContent.includes('wardrobe'));
    const r = await page.evaluate(async () => {
      const E = dev.E,
        W = E.wardrobe,
        cash = E.heist.wallet.cash;
      W.t = 0;
      const at = W.interact(),
        panel = !document.getElementById('looks').classList.contains('hidden');
      W.tab = 'top';
      W.render();
      W.pick('top', 'tee');
      W.pick('top', 'blazer');
      const kept = W.look.now.top;
      const wait = (f) =>
        new Promise((ok) => {
          const t = performance.now(),
            k = () => (f() || performance.now() - t > 9e3 ? ok(!!f()) : setTimeout(k, 40));
          k();
        });
      const worn = await wait(() => E.you.look.top === 'tee'),
        seen = await wait(() => E.outside.in !== undefined && E.you.group.visible);
      W.show(false);
      W.where = 'barber';
      E.heist.wallet.earn(100);
      const had = E.heist.wallet.cash;
      W.pick('hair', 'bob');
      const paid = had - E.heist.wallet.cash;
      E.heist.wallet.spend(E.heist.wallet.cash - cash);
      const cut = await wait(() => E.you.look.hair === 'bob');
      return { at, panel, kept, worn, seen, paid, cut, open: W.open };
    });
    assert.deepEqual(r, {
      at: true,
      panel: true,
      kept: 'tee',
      worn: true,
      seen: true,
      paid: 30,
      cut: true,
      open: false,
    });
    await page.evaluate(() => {
      dev.go(7, -20, 0.4);
      dev.settle();
      dev.E.outside.toggle(true);
    });
    await page.waitForFunction(() => dev.E.outside.live && dev.E.outside.in && dev.E.outside.back > 1.8);
    const v = await page.evaluate(() => {
      const E = dev.E,
        c = E.camera.position,
        p = E.player;
      return {
        eyes: Math.hypot(c.x - p.x, c.z - p.z) < 0.3,
        behind: Math.hypot(E.outside.pos.x - p.x, E.outside.pos.z - p.z) > 1.5,
        body: E.you.group.visible,
      };
    });
    assert.deepEqual(v, { eyes: true, behind: true, body: true });
    // The body strides along, and both feet are where the ground is once it stops.
    const from = await page.evaluate(() => (dev.keys.add('KeyW'), dev.E.player.gait));
    await page.waitForFunction((g) => dev.E.player.gait > g + 1.5 && dev.E.outside.motion.go > 0.8, from);
    await page.evaluate(() => dev.keys.delete('KeyW'));
    await page.waitForFunction(() => dev.E.outside.motion.go < 0.02);
    const feet = await page.evaluate(() =>
      ['_l', '_r'].map((s) => dev.E.you.B['foot' + s].o.matrixWorld.elements[13] - dev.E.player.y),
    );
    assert.ok(
      feet.every((y) => y > 0.04 && y < 0.2),
      'ankles above the ground: ' + feet,
    );
    await page.evaluate(() => dev.E.outside.toggle(false));
    await page.waitForFunction(() => !dev.E.outside.live && !dev.E.you.group.visible);
  });
  await step('buys a shop, fetches a load for it, and takes the money out of the till', async () => {
    const at = await page.evaluate(() => {
      const E = dev.E,
        B = E.business,
        C = E.CELL;
      dev.time(12);
      E.life.cars.length = 0;
      let n = null;
      for (let r = 0; r < 9 && !n; r++)
        for (let i = -r; i <= r && !n; i++)
          for (let j = -r; j <= r && !n; j++) {
            dev.go(i * C, j * C + 21, 0, 0.16);
            dev.settle();
            B.t = 0;
            B.update(0.1);
            n = (B.near || []).find((q) => q.b.use !== 'bakery');
          }
      if (!n) return null;
      dev.go(n.x + Math.sin(n.yaw) * 0.9, n.z + Math.cos(n.yaw) * 0.9, n.yaw, 0.16);
      dev.settle();
      E.life.people.length = 0;
      B.t = 0;
      B.update(0.1);
      return B.hint();
    });
    assert.match(String(at), /is for sale/);
    const r = await page.evaluate(() => {
      const E = dev.E,
        B = E.business,
        W = E.heist.wallet,
        T = E.town;
      W.cash += 60000;
      if (!B.here()) return { no: 'board' };
      B.interact();
      const panel = !document.getElementById('firm').classList.contains('hidden');
      document.querySelector('#firmList button').click();
      const f = B.firms[0],
        shown = document.getElementById('firmAbout').textContent.includes('★');
      B.show(false);
      T.ledger.n.set(f.key, 20);
      f.asked = 1e8;
      B.last -= 6;
      B.t = 0;
      B.update(0.1);
      const sold = f.today.sold > 0 || f.last?.sold > 0,
        till = f.till;
      const c = W.cash;
      const got = B.collect(f);
      const paid = W.cash - c === got && f.till === 0;
      T.ledger.n.set(f.key, 2);
      const no = B.fetch(f);
      let run = null;
      if (!no) {
        const go = () => {
          const k = B.run.at;
          if (E.getVehicle()) E.leaveCar();
          E.dropParked();
          dev.go(k.x, k.z + k.d / 2 + 2, 0, 0.16);
          dev.settle();
          E.life.cars.length = 0;
          E.takeBus(k.x, k.z + k.d / 2 + 6, 0, 'van', 0xe9e4d6);
          return B.press();
        };
        const a = go(),
          b = B.run.step;
        const q = go();
        run = [a, b, q, !B.run, B.stock(f) > 5];
        E.leaveCar();
        E.dropParked();
      } else {
        B.order(f);
        run = !!f.order;
      }
      E.phone.open(true);
      E.phone.go('firms');
      const page = document.getElementById('phoneBody').textContent.includes(f.name);
      E.phone.open(false);
      B.sell(f);
      const gone = !B.firms.length;
      W.cash = 0;
      E.heist.saveMoney();
      return { panel, shown, sold, till: till > 0, paid, run, page, gone };
    });
    assert.deepEqual(
      { ...r, run: 0 },
      { panel: true, shown: true, sold: true, till: true, paid: true, run: 0, page: true, gone: true },
    );
    if (Array.isArray(r.run)) assert.deepEqual(r.run, [true, 'bring', true, true, true]);
    else assert.equal(r.run, true);
  });
  await step('races, throws a ball, catches a fish and plays a machine', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        S = E.sports,
        C = E.CELL,
        W = E.heist.wallet,
        pl = E.player,
        out = {};
      dev.time(12);
      E.life.cars.length = 0;
      W.cash = 500;
      const P = S.places();
      // A race: driven along its own line, faster than the others.
      const k = ['commute', 'rush', 'express'].find((k) => P[k]);
      if (k) {
        const m = P[k];
        dev.go(m.x, m.z, Math.PI / 2, 0.05);
        dev.settle();
        E.life.cars.length = 0;
        E.takeBus(m.x, (Math.floor(m.z / C) + 0.5) * C, Math.PI / 2, 'sedan', 0x8c2a24);
        S.t = 0;
        S.update(0.01);
        const hint = S.hintCar(),
          open = S.press() && !!S.open,
          v = E.getVehicle();
        document.querySelector('#sportList button').click();
        const R = S.race,
          o = R.on;
        if (!o) out.race = 'no start: ' + document.getElementById('sportNote').textContent;
        else {
          const start = o.rivals.map((c) => [c.x, c.z]),
            d = o.D;
          let far = 0,
            x0 = pl.x;
          for (let i = 0; i < 72; i++) R.update(0.05);
          const T = o.T,
            n = T.at.length;
          let end = null;
          for (let i = 0; i < 4000 && !end; i++) {
            const q = T.at[Math.min(n - 1, Math.floor(i * 0.7))],
              p = i * 0.7 >= n - 1 ? T.at[0] : q;
            Object.assign(v, { x: p[0], z: p[1] });
            E.life.cars = E.life.cars.filter((c) => c.race);
            end = R.update(0.05);
            if (i === 60) far = Math.min(...o.rivals.map((c, j) => Math.hypot(c.x - start[j][0], c.z - start[j][1])));
          }
          const was = W.cash;
          S.ended(end);
          out.race = [
            !!hint,
            open,
            far > 15,
            end.place,
            W.cash - was === d.prize[end.place - 1],
            !R.on,
            S.book.races[k].best > 0,
          ];
        }
        E.leaveCar();
        E.dropParked();
        E.life.cars.length = 0;
      }
      // The court: exact throws go in, and the minute ends.
      if (P.court) {
        dev.go(P.court.x, P.court.z, 0, 0.16);
        dev.settle();
        E.life.people.length = 0;
        const h = [...E.chunks.values()].flatMap((c) => (c.detail ? c.hoops || [] : []))[0];
        if (!h) out.court = 'no hoop';
        else {
          const [x, z] = S.hoops.at(h, 0, 4.2);
          Object.assign(pl, { x, z, y: 0.16, yaw: Math.atan2(x - h.x, z - h.z) });
          const hint = S.hint();
          S.interact();
          document.querySelector('#sportList button').click();
          const H = S.hoops,
            o = H.on;
          let b = null;
          for (let i = 0; i < 3000 && H.on === o && o.left > 30; i++) {
            const w = o.want || 1;
            b = H.update(0.02, (!!o.free && !o.press) || (o.press && o.hold / 1.15 < w));
          }
          const hits = o.hits,
            n = o.points;
          H.on === o && (o.left = 0);
          for (let i = 0; i < 400 && !b; i++) b = H.update(0.02, false);
          H.stop();
          const p = E.scenes.people(h.ch, 1);
          if (p) E.scenes.let(p[0]);
          out.court = [/basketball/.test(hint), hits > 5, b.points === n, H.begin(h, 'word'), !!H.on?.p?.caper];
          H.stop();
          S.hud();
        }
      }
      return out;
    });
    if (r.race) assert.deepEqual(r.race, [true, true, true, 1, true, true, true]);
    if (r.court) assert.deepEqual(r.court, [true, true, true, true, true]);
    const f = await page.evaluate(() => {
      const E = dev.E,
        S = E.sports,
        W = E.heist.wallet,
        pl = E.player,
        q = S.places().fish;
      if (!q) return null;
      dev.go(q.x, q.z, 0, -7);
      dev.settle();
      const j = E.chunkAt(q.x, q.z).jetty;
      if (!j) return 'no jetty';
      Object.assign(pl, { x: j.x, z: j.z + j.s * 3, y: j.y, vy: 0, yaw: j.s > 0 ? Math.PI : 0 });
      const floor = E.floorAt(pl.x, pl.z, pl.y + 0.3, pl.y),
        hint = S.hint();
      S.interact();
      const F = S.fishing,
        o = F.on,
        was = W.cash;
      let r = null;
      for (let i = 0; i < 9000 && !r; i++) {
        const s = o.step;
        r = F.update(
          0.02,
          s === 'ready'
            ? (!!o.free || !!o.press) && o.hold < 0.85
            : s === 'bite'
              ? i % 2 === 0
              : s === 'reel'
                ? o.s.pull < 0.7
                : false,
        );
        if (r?.why) return r.why;
      }
      F.draw(0.02);
      const shown = F.fish.visible;
      S.stop();
      return [Math.abs(floor - j.y) < 0.02, /rod/.test(hint), !!r.fish, shown, !S.on];
    });
    if (f) assert.deepEqual(f, [true, true, true, true, true]);
    const a = await page.evaluate(async () => {
      const E = dev.E,
        S = E.sports,
        p = E.player;
      S.show({ what: 'arcade', c: { x: p.x, z: p.z } });
      const names = document.querySelectorAll('#sportList li').length;
      document.querySelector('#sportList button').click();
      const g = S.game;
      await new Promise((ok) => setTimeout(ok, 500));
      const c = document.getElementById('sportScreen'),
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
        lit = d.some((v, i) => i % 4 < 3 && v > 200);
      g.over = true;
      await new Promise((ok) => setTimeout(ok, 300));
      const end = /points/.test(document.getElementById('sportNote').textContent);
      S.show(null);
      E.phone.open(true);
      E.phone.go('games');
      const page = document.getElementById('phoneBody').textContent.includes('Basketball');
      E.phone.open(false);
      return [names >= 6, lit, end, page];
    });
    assert.deepEqual(a, [true, true, true, true]);
  });
  await step('knocks somebody down, who falls by their own weight', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life;
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      const ch = E.chunkAt(0, -22.5),
        p = L.person({ role: null, six: 0 }),
        on = (q = p) =>
          Object.assign(q, {
            x: 0,
            z: -28.6,
            y: 0.05,
            yaw: 0,
            state: 'act',
            act: 'stand',
            until: 1e9,
            ch,
            room: null,
            path: null,
            spot: null,
            six: false,
            mayor: false,
          });
      on();
      if (!L.people.includes(p)) L.people.push(p);
      Object.assign(E.player, { yaw: 0, pitch: -0.2 });
      L.cars.length = 0;
      const run = (n) => {
        for (let i = 0; i < n; i++) {
          E.camera.updateMatrixWorld();
          L.update(1 / 60, 12, false);
        }
      };
      E.camera.position.set(0, 1.7, -22.5);
      E.camera.rotation.set(-0.2, 0, 0);
      run(2);
      const z = p.z;
      L.down(p, 0, -27, 1.6, 'shot');
      run(3);
      const R = p.rag;
      if (!R?.on) return ['not falling'];
      run(400);
      const flat = [2, 0, 11, 14].every((i) => R.p[i * 3 + 1] - p.y < 0.5),
        back = p.z < z - 0.05,
        still = R.asleep;
      R.push(p.x, p.y, p.z, 0, 4, -3);
      run(440);
      const again = R.asleep;
      p.state = 'think';
      p.act = 'stand';
      run(1);
      return [flat, back, still, again, !p.rag];
    });
    assert.deepEqual(r, [true, true, true, true, true]);
  });
  await step('hears where sounds are, and walks on different floors', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        A = E.ears,
        pl = E.player,
        on = (x, z) => {
          dev.go(x, z, 0, 0.16);
          dev.settle();
          return A.floor(x, z, 0.16);
        };
      E.sound('step');
      const street = on(0, -27),
        pave = on(0, -21),
        b = E.chunkAt(0, -54).buildings[0],
        far = A.between(b.x, b.z, 0.3);
      E.sound('shot', 0.5, [b.x, b.z, 0.3]);
      A.update(0.1, { deep: 0, tunnel: 1 });
      const t = A.kind;
      A.update(0.1, { deep: 0, tunnel: 0, area: 100 });
      return [street, pave, far.same, t, A.kind, !!A.ctx, !!A.rooms.tunnel];
    });
    assert.deepEqual(r, ['asphalt', 'stone', false, 'tunnel', 'room', true, true]);
  });
  await step('meets drivers who argue, park and drive off again', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        L = E.life,
        D = E.drivers;
      dev.time(12);
      dev.go(20.4, 22, 0, 0.16);
      dev.settle();
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      /* bumps only happen in view, and the view is that of the last frame */ D.calm = false;
      const got = { bump: 0, said: 0, park: 0, leave: 0 };
      const say = D.say.bind(D);
      D.say = (p, l) => {
        got.said++;
        say(p, l);
      };
      D.bumps = 0;
      for (let i = 0; i < 30 * 600; i++) {
        if (!got.bump) {
          D.bumps = 0;
          D.next = Math.min(D.next, 0.6);
          /* two who drive close behind each other, down the street in front of the player */ if (i % 600 === 300) {
            const two = L.cars.filter((c) => D.lane(c) && c.type !== 'bus' && c.type !== 'tram').slice(0, 2);
            if (two.length > 1) {
              for (const o of L.cars.slice())
                if (!two.includes(o) && o.axis === 'z' && o.line === 0) L.cars.splice(L.cars.indexOf(o), 1);
              two.forEach((c, n) => {
                Object.assign(c, {
                  axis: 'z',
                  line: 0,
                  dir: 1,
                  s: 6 - n * ((two[0].L + two[1].L) / 2 + 2),
                  v: 5,
                  turn: null,
                  k: 0,
                });
                L.plan(c);
                L.lane(c);
              });
              D.next = 0;
            }
          }
        }
        L.update(1 / 30, 12, false);
        if (D.jobs.length) got.bump = 1;
        for (const c of L.cars) {
          if (c.errand === 'park') got.park = 1;
          if (c.leaving) got.leave = 1;
        }
        if (got.bump && got.said > 4 && got.park && got.leave && !D.jobs.length) break;
      }
      D.say = say;
      D.calm = true;
      return [got.bump, got.said > 3, got.park, got.leave];
    });
    assert.deepEqual(r, [1, true, 1, 1]);
  });
  await step('has the injured fetched by an ambulance and a car by a tow truck', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        S = E.services;
      dev.time(11);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      S.reset();
      S.rest = 0;
      S.calm = false;
      let p,
        c,
        lay = false,
        deck = false;
      const run = (f, n) => {
        for (let i = 0; i < 30 * n; i++) {
          L.update(1 / 30, 11, false);
          E.physics.tidy(1 / 30);
          if (f()) return true;
        }
        return false;
      };
      run(
        () =>
          (p = L.people.find(
            (p) =>
              !p.room &&
              !p.six &&
              !p.star &&
              !p.staff &&
              !p.bike &&
              !p.kid &&
              !p.warden &&
              Math.hypot(p.x, p.z + 22) < 26,
          )),
        60,
      );
      L.down(p, p.x + 1, p.z, 1.4, 'punch');
      const got = run(() => {
        lay ||= S.job?.on === p;
        return p.dead && !S.job;
      }, 400);
      run(
        () =>
          (c = L.cars.find(
            (c) =>
              !c.turn &&
              !c.unit &&
              !c.works &&
              !c.parked &&
              Math.abs(c.pull || 0) < 0.5 &&
              c.type !== 'bus' &&
              c.type !== 'truck' &&
              E.chunkAt(c.x, c.z)?.detail &&
              Math.hypot(c.x, c.z + 22) < 60,
          )),
        200,
      );
      E.drivers.abandon(c);
      const away = run(() => {
        deck ||= S.cargo.some((j) => j.load === c && j.k >= 1);
        return deck && !L.cars.includes(c);
      }, 400);
      S.calm = true;
      S.reset();
      return [lay, got, deck, away];
    });
    assert.deepEqual(r, [true, true, true, true]);
  });
  await step('draws a crowd that calls for help and makes way', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        S = E.services,
        O = E.onlookers;
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      S.reset();
      S.rest = 0;
      S.calm = O.calm = false;
      const run = (f, n) => {
        for (let i = 0; i < 30 * n; i++) {
          L.update(1 / 30, 12, false);
          if (f()) return true;
        }
        return false;
      };
      const p = Object.assign(L.person({ six: 0 }), {
        ch: E.chunkAt(0, -19),
        x: 3,
        z: -18.5,
        y: 0.16,
        state: 'pause',
        until: 1e9,
      });
      L.down(p, p.x + 1, p.z, 1.4, 'punch');
      let most = 0,
        free = true;
      const s = O.list[0],
        called = run(() => s.called, 40),
        gone = run(() => {
          most = Math.max(most, s.crowd.length);
          return p.dead;
        }, 300);
      run(() => !O.list.length, 20);
      S.calm = O.calm = true;
      S.reset();
      O.reset();
      return [called, gone, most > 1, L.people.some((q) => q.sight)];
    });
    assert.deepEqual(r, [true, true, true, false]);
  });
  await step('is spoken to in a voice, in their language and with a moving mouth', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        L = E.life,
        V = E.voices,
        m = await import('./audio/voices.js');
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      V.on = [];
      const p = Object.assign(L.person({ six: 0 }), {
        ch: E.chunkAt(0, -19),
        x: 0,
        z: -19.5,
        y: 0.16,
        dist: 3,
        state: 'pause',
        until: 1e9,
      });
      E.speak({ name: p.name, what: 'Resident', line: 'Hello there. Is the kettle on?' });
      await 0;
      await 0;
      const s = p.voice,
        open = [];
      for (let t = 0; t < s.u.dur; t += 0.05) open.push(m.mouth(s.u, t));
      const seen = document.querySelector('#speechAlien').textContent;
      L.remove(p);
      return [s.u.notes.length > 5, Math.max(...open) > 0.5, seen === m.alien('Hello there. Is the kettle on?')];
    });
    assert.deepEqual(r, [true, true, true]);
  });
  await step('stands with each foot on its own step and leans into corners', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life;
      dev.time(13);
      dev.go(0, 36, 0, 0.16);
      dev.settle();
      E.camera.position.set(0, 1.8, 36);
      const p = Object.assign(L.person({ six: 0 }), {
        ch: E.chunkAt(0, 54),
        room: null,
        x: 0,
        z: 39.25,
        yaw: Math.PI / 2,
        state: 'pause',
        until: 1e9,
        act: 'idle',
        kid: false,
        bag: null,
      });
      p.y = L.groundAt(p);
      const o = p.cur.slice().fill(0);
      for (let i = 0; i < 40; i++) L.bear(p, p.cur.slice().fill(0), o, 3, 1 / 30, false, true);
      const h = p.bear.h.slice();
      let roll = 0;
      p.state = 'walk';
      for (let i = 0; i < 30; i++) {
        p.yaw += 0.06;
        p.x += Math.sin(p.yaw) * 0.09;
        p.z += Math.cos(p.yaw) * 0.09;
        L.bear(p, p.cur.slice().fill(0), o, 3, 1 / 30, true, true);
        roll = Math.min(roll, p.sway);
      }
      L.remove(p);
      return [Math.abs(h[0] - h[1]) > 0.1, roll < -0.05];
    });
    assert.deepEqual(r, [true, true]);
  });
  await step('takes hold of door handles and railings', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        L = E.life,
        W = dev.weapons,
        H = E.hands;
      dev.time(12.6);
      dev.go(24.4, -11.4);
      dev.settle();
      let o = null,
        ch = null;
      for (const c of E.chunks.values())
        for (const d of c.doors || [])
          if (!o && !d.shutter && !d.slide && !d.open && H.handle(d, E.player)) {
            o = d;
            ch = c;
          }
      if (!o) return 'no door';
      const h = H.handle(o, E.player),
        p = Object.assign(L.person({ six: 0 }), {
          ch,
          x: h.x + 0.5,
          z: h.z + 0.5,
          y: 0.16,
          yaw: 0,
          act: 'idle',
          state: 'pause',
          until: 1e9,
        });
      p.bag = null;
      Object.assign(h, H.handle(o, p));
      H.door(o, p);
      let k = 0,
        off = 9;
      for (let i = 0; i < 20; i++) {
        const t = H.of(p, i / 30, 1 / 30, 3, false);
        if (t) {
          const q = t[0].k > t[1].k ? t[0] : t[1];
          if (q.k > k) {
            k = q.k;
            off = Math.hypot(q.x - h.x, q.y - h.y, q.z - h.z);
          }
        }
      }
      L.remove(p);
      dev.tool?.(1);
      W.reach({ x: E.camera.position.x, y: E.camera.position.y, z: E.camera.position.z - 1 }, 0.6);
      const f = E.camera.getWorldDirection(E.camera.position.clone());
      W.far.at.copy(E.camera.position).addScaledVector(f, 0.7);
      W.reaching(1, 0.3);
      const shown = W.open.some((g) => g.visible);
      W.reaching(1, 0.5);
      return [k > 0.9, off < 0.05, shown, W.open.some((g) => g.visible)];
    });
    assert.deepEqual(r, [true, true, true, false]);
  });
  await step('is looked at, and can read what faces say', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        F = E.faces;
      dev.time(12.6);
      dev.go(0, -22, 0, 0.16);
      dev.settle();
      const pl = E.player,
        mk = (x, z, yaw, o = {}) =>
          Object.assign(L.person({ six: 0 }), {
            ch: E.chunkAt(x, z),
            x,
            z,
            y: 0.16,
            yaw,
            act: 'idle',
            state: 'pause',
            until: 1e9,
            ...o,
          }),
        p = mk(pl.x + 1.2, pl.z - 2, 0, { talk: 9 }),
        q = mk(pl.x + 1, pl.z + 2, 0, { talk: 9 });
      L.people.push(p, q);
      const o = new Array(40).fill(0),
        J = { look: 0, nod: 1 };
      F.turn(p, o, J, 5, 3, false);
      const turned = o[J.look] < -0.1;
      for (let i = 0; i < 40; i++) F.of(p, 5 + i / 60, 1 / 60, 3, o[0], o[1]);
      const eyes = p.looks.x < -0.02,
        polite = p.looks.smile > 0.2;
      F.turn(q, o, J, 5, 3, false);
      const behind = !q.looks.at;
      p.fear = 5;
      for (let i = 0; i < 60; i++) F.of(p, 6 + i / 60, 1 / 60, 3);
      const afraid = p.looks.brow > 0.8 && p.looks.pupil < 0.6;
      L.remove(p);
      L.remove(q);
      return { turned, eyes, polite, behind, afraid };
    });
    assert.deepEqual(r, { turned: true, eyes: true, polite: true, behind: true, afraid: true });
  });
  await step('meets old and young: hand in hand, with a stick, and playing tag', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        C = E.children;
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      C.reset();
      const ch = E.chunkAt(0, -19),
        mk = (o) =>
          Object.assign(L.person({ six: 0, ...o }), { ch, x: 4, z: -19, y: 0.16, state: 'pause', until: 1e9 }),
        a = mk({}),
        old = mk({ old: true }),
        k = C.join(a, L.person({ kid: true }));
      a.kit = null;
      Object.assign(a, { path: [[-8, -19]], i: 0, state: 'walk', yaw: -Math.PI / 2 });
      let far = 0;
      for (let i = 0; i < 120; i++) {
        L.update(1 / 30, 12, false);
        if (i > 20) far = Math.max(far, Math.hypot(a.x - k.x, a.z - k.z));
      }
      const pair = far < 1 && a.x < 2 && !!a.grab?.pair && !!k.grab?.pair,
        slow = old.speed < 1.4 && old.build.age > 0.6;
      L.down(k, 0, 0, 2, 'punch');
      const safe = k.state !== 'down';
      L.remove(a);
      L.update(1 / 30, 12, false);
      let g = null;
      for (let i = 0; i < 40 && !g; i++) g = C.field();
      if (!g) g = { ch, n: ch.nav, x: 0, z: -10 };
      const G = C.start(g, 4),
        first = G.it;
      let turns = 0,
        it = first;
      for (let i = 0; i < 30 * 45 && C.game; i++) {
        C.update(1 / 30);
        if (G.it !== it) {
          it = G.it;
          turns++;
        }
      }
      const played = turns > 0;
      C.reset();
      const loose = G.kids.every((p) => !p.game);
      for (const p of [old, k, ...G.kids]) if (!p.dead) L.remove(p);
      return { pair, slow, safe, played, loose };
    });
    assert.deepEqual(r, { pair: true, slow: true, safe: true, played: true, loose: true });
  });
  await step('overhears two residents, and finds what they talked about', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        T = E.talk;
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      T.reset();
      const ch = E.chunkAt(0, -19),
        mk = (x) =>
          Object.assign(L.person({ six: 0 }), {
            ch,
            x,
            z: -19.6,
            y: 0.16,
            state: 'walk',
            path: [[x * 9, -19.6]],
            i: 0,
            dist: 3,
          }),
        a = mk(-1.5),
        b = mk(1.5);
      document.querySelector('#speech').classList.remove('show');
      const o = T.begin({ a, b, still: false }, 'stash');
      if (!o?.tip)
        return {
          o: !!o,
          tip: o?.tip,
          names: [
            ...new Set([...E.chunks.values()].filter((c) => c.detail).flatMap((c) => c.parts.map((p) => p.name))),
          ].join(),
        };
      let met = false,
        shown = '',
        max = 0;
      for (let i = 0; i < 30 * 110 && T.on.length; i++) {
        L.update(1 / 30, 12, false);
        if (o.i >= 0 && !met) met = Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 1.1) < 0.5;
        {
          const w = document.querySelector('#speechWhat').textContent;
          if (/^Talking to/.test(w)) shown = w;
          document.querySelector('#speech').classList.remove('show');
        }
        max = Math.max(max, o.i);
      }
      const s = T.stash,
        n = E.heist.wallet.cash;
      if (!s) return { met, shown, max, lines: o.D.lines.length, tip: o.D.tip, got: o.got, d: o.d };
      Object.assign(E.player, { x: s.x + 0.6, z: s.z, y: s.y });
      const hint = T.hint();
      dev.interact();
      const got = E.heist.wallet.cash - n;
      E.phone.mark = null;
      const free = !a.chat && !a.scene && !b.caper;
      for (const p of [a, b]) L.remove(p);
      dev.go(0, -22.5, 0, 0.16);
      return { met, shown: /^Talking to/.test(shown), hint, paid: got >= 60 && got <= 240, free, gone: !T.stash };
    });
    assert.deepEqual(r, {
      met: true,
      shown: true,
      hint: 'E · Pick up the envelope',
      paid: true,
      free: true,
      gone: true,
    });
  });
  await step('is described to an inspector, and changes clothes', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        D = E.detective;
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      D.reset();
      const speech = document.querySelector('#speech'),
        ch = E.chunkAt(0, -19),
        W = [-3, 0, 3, 6].map((x) =>
          Object.assign(L.person({ six: 0 }), { ch, x, z: -19.6, y: 0.16, state: 'pause', until: 1e9, dist: 5 }),
        );
      D.deed('attack', 0, -19, W);
      const open = D.case.open;
      for (const p of L.people.slice()) if (!W.includes(p) && p.dist < 25) L.remove(p);
      dev.go(0, -60, 0, 0.16);
      const j = D.begin(ch);
      if (!j) return { open, j: false };
      const hat = j.p.inspector;
      dev.go(0, -22.5, 0, 0.16);
      for (let i = 0; i < 30 * 150 && D.job; i++) {
        speech.classList.remove('show');
        L.update(1 / 30, 12, false);
        D.update(1 / 30);
      }
      const c = D.case;
      c.printed || ((c.sketch = { hat: 'none', top: 'hoodie', hair: 'short' }), (c.printed = true));
      const told = c.asked > 0,
        like = D.like;
      // The player wears what is on the sketch, whatever everybody starts with.
      const now = E.wardrobe.look.now;
      E.wardrobe.look.now = { ...now, hat: 'none', top: 'hoodie', topC: 9, legs: 'jeans' };
      c.sketch = { hat: 'none', top: 'hoodie', colour: 'moss', legs: 'jeans' };
      const own = D.offence([{ inspector: true }]);
      E.cover.me.own = ['vest'];
      E.cover.me.worn = 'vest';
      const other = D.offence([{ inspector: true }]);
      E.wardrobe.look.now = now;
      E.cover.me.own = [];
      E.cover.me.worn = null;
      D.slow = 0;
      D.update(0.01);
      const hung = D.boards.filter((b) => b.visible).length,
        b = D.boards.find((b) => b.visible);
      Object.assign(E.player, { x: b.position.x + 0.3, z: b.position.z + 0.6, y: 0.16 });
      const hint = D.hint();
      dev.interact();
      const torn = c.torn.length;
      D.found();
      D.update(0.01);
      D.slow = 0;
      D.update(0.01);
      const shut = !D.case.open && !D.boards.some((b) => b.visible);
      for (const p of W) if (!p.dead) L.remove(p);
      E.cover.cover.caught();
      dev.go(0, -22.5, 0, 0.16);
      return { open, hat, told, own, other, hung: hung > 2, hint, torn, shut };
    });
    assert.deepEqual(r, {
      open: true,
      hat: true,
      told: true,
      own: 'wanted',
      other: null,
      hung: true,
      hint: 'E · Tear down the sketch',
      torn: 1,
      shut: true,
    });
  });
  await step('leaves holes in walls and knocks things over', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        S = E.scars,
        T = E.toss,
        V = E.weapons.o.constructor,
        run = (n) => {
          for (let i = 0; i < n; i++) {
            E.physics.update(1 / 60);
            S.update(1 / 60);
            T.update(1 / 60, false, { x: 0, z: 0 });
          }
        };
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      S.clear();
      const b = E.chunkAt(0, -54).buildings[0],
        kinds = {};
      let floats = 0;
      for (let i = 0; i < 60; i++) {
        const W = E.weapons;
        W.o.set(b.x + ((i % 12) - 5.5) * 1.3, 1.2 + Math.floor(i / 12) * 0.6, b.z + b.d / 2 + 6);
        W.d.set(0, 0, -1);
        const w = W.trace(W.o, W.d, 40);
        if (!w.at) continue;
        const m = w.at.box?.p && S.meet(w.at.box.p, W.o, W.d, w.at.t + 1.6),
          k = m && S.bullet(W.o.clone().addScaledVector(W.d, m.t), W.d.clone(), m, w.at.box.p);
        if (k) kinds[k] = (kinds[k] || 0) + 1;
      }
      const holes = S.marks.length,
        chips = S.chips.length;
      S.bullet(new V(0, 0.02, -27), new V(0, -1, 0), null);
      const ground = S.marks.some((m) => !m.e);
      const p = [...E.chunks.values()]
        .filter((c) => c.detail && !c.l.estate)
        .flatMap((c) => c.parts)
        .filter((p) => p.name === 'Litter bin' && E.activePart(p))
        .sort(
          (a, b) => Math.hypot(a.x - E.player.x, a.z - E.player.z) - Math.hypot(b.x - E.player.x, b.z - E.player.z),
        )[0];
      S.shove(p, p.entries[0], new V(p.x, p.y + 0.45, p.z), new V(1, 0, 0), 40);
      const over = !E.activePart(p) && T.down.some((o) => o.s.part === p);
      run(240);
      const o = T.down.find((o) => o.s.part === p),
        lies = o && Math.abs(o.d.p.x - p.x) > 0.1;
      if (o) T.restore(o);
      const back = E.activePart(p);
      const c = [...E.chunks.values()]
          .flatMap((c) => (c.detail && !c.l.estate ? c.parts : []))
          .filter((p) => p.name === 'Hydrant' && E.activePart(p))
          .sort(
            (a, b) => Math.hypot(a.x - E.player.x, a.z - E.player.z) - Math.hypot(b.x - E.player.x, b.z - E.player.z),
          )[0],
        car = {
          type: 'sedan',
          x: c.x,
          z: c.z + 4,
          y: 0,
          yaw: 0,
          pitch: 0,
          roll: 0,
          squat: 0,
          speed: 16,
          side: 0,
          L: 4.4,
          W: 1.9,
          crash: 1,
        },
        v0 = car.speed;
      S.ram(car, car.x, car.z - 1.5, 0.05);
      const jet = S.jets.length === 1 && car.speed < v0;
      run(30);
      const wet = S.chips.some((c) => c.wet);
      T.clear();
      E.physics.clear();
      S.clear();
      return {
        holes: holes > 15,
        chips: chips > 40,
        kinds: Object.keys(kinds).length > 0,
        ground,
        over,
        lies,
        back,
        jet,
        wet,
        clean: !S.marks.length && E.activePart(c),
      };
    });
    assert.deepEqual(r, {
      holes: true,
      chips: true,
      kinds: true,
      ground: true,
      over: true,
      lies: true,
      back: true,
      jet: true,
      wet: true,
      clean: true,
    });
  });
  await step('fills up, drives through mud and washes the car', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        U = E.upkeep,
        W = E.heist.wallet;
      let S = null;
      for (let i = -9; i < 10 && !S; i++)
        for (let j = -9; j < 6 && !S; j++) {
          const l = E.layoutAt(i * 54, j * 54);
          for (const s of ['e', 's'])
            if (l.sides?.[s]?.kind === 'fuel' && !S)
              S = { x: l.x + (s === 'e' ? 27 : 0), z: l.z + (s === 's' ? 27 : 0), a: s === 'e' };
        }
      if (!S) return 'no station';
      const at = (u, t) => (S.a ? [S.x + u, S.z + t] : [S.x + t, S.z + u]);
      dev.time(12);
      dev.go(...at(0, 18));
      dev.settle();
      E.life.cars.length = 0;
      const cash = W.cash;
      W.earn(200);
      const st = U.stations()[0],
        put = (x, z, yaw) => {
          if (E.getVehicle()) E.leaveCar();
          E.dropParked();
          const v = E.placeCar({ x, z, y: 0, yaw, type: 'sedan', color: 0x3f7fc4, care: { fuel: 0.1, mud: 0.5 } });
          Object.assign(E.player, { x: x + (st.along ? 1.5 : 0), z: z + (st.along ? 0 : 1.5), y: 0.1 });
          dev.enter();
          return E.getVehicle();
        };
      const side =
        [-1, 1].find(
          (e) =>
            !E.wedged({ type: 'sedan', x: at(e * 2.8, 0)[0], z: at(e * 2.8, 0)[1], yaw: S.a ? 0 : Math.PI / 2, y: 0 }),
        ) ?? 0;
      let v = put(...at(side * 2.8, -1), S.a ? 0 : Math.PI / 2);
      const hint = U.hint();
      U.press();
      for (let i = 0; i < 900 && U.fill; i++) U.update(1 / 60);
      const full = v.care.fuel,
        paid = 200 + cash - W.cash;
      v = put(st.wash.x, st.wash.z, st.wash.yaw);
      U.press();
      const on = U.busy;
      for (let i = 0; i < 700 && U.on; i++) U.update(1 / 60);
      const mud = v.care.mud;
      E.leaveCar();
      E.dropParked();
      W.spend(Math.max(0, W.cash - cash));
      return [/Fill up/.test(hint), full > 0.99, paid >= 70 && paid <= 73, on, mud];
    });
    assert.deepEqual(r, [true, true, true, true, -1]);
  });
  await step('buys a flat, furnishes it, and has a guest', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        F = E.flat,
        L = E.life,
        W = E.heist.wallet,
        T = E.town,
        speech = document.querySelector('#speech'),
        frame = () => new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d)));
      dev.time(12);
      F.reset();
      let S = null;
      for (let r = 2; r < 9 && !S; r++)
        for (let i = -r; i <= r && !S; i++)
          for (let j = -r; j <= r && !S; j++) {
            if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
            const l = E.layoutAt(i * 54, j * 54);
            for (const b of l.bs || []) if (!l.civic && !l.estate && F.offer(b, i, j) && !S) S = { b, i, j };
          }
      if (!S) return 'none for sale';
      dev.go(S.i * 54, S.j * 54 + 22.5, 0, 0.16);
      dev.settle();
      const b = E.chunks.get(S.i + ',' + S.j).buildings.find((q) => q.i === S.b.i),
        cash = W.cash;
      F.t = 0;
      F.update(0.01);
      const board = F.near.some((n) => n.b === b);
      W.earn(30000);
      const no = F.buy(b),
        f = F.own.f;
      Object.assign(E.player, { x: b.liftX, z: b.liftZ, y: b.floors[0] });
      dev.interact();
      dev.settle();
      const home = F.home(),
        n0 = F.own.items.length,
        plain = E.chunks.get(b.ch.key).parts.length;
      // A sofa in the middle of the room, by hand.
      const P = F.plan();
      Object.assign(E.player, { x: b.x + P.R[0] + 2.5, z: b.z + P.R[3] - 2.5, yaw: 0, pitch: -0.45 });
      F.take('armchair');
      await frame();
      for (let i = 0; i < 8 && F.why(F.held); i++) {
        E.player.yaw += 0.7;
        await frame();
      }
      const bad = F.bad,
        ghost = !!F.ghost;
      F.click();
      const put = F.own.items.length === n0 + 1 && b.parts.some((p) => p.name === 'Armchair' && p.level === f),
        again = b.parts.filter((p) => p.name === 'Kitchen' && p.level === f).length;
      // Moving it, and thinking better of it.
      F.mode = 'move';
      await frame();
      const seen = F.look()?.kind;
      F.click();
      const lifted = F.mode === 'carry' && F.own.items.length === n0;
      F.key('KeyL');
      const same = F.own.items.length === n0 + 1 && !F.mode;
      const w = T.of(b.ch).people.find((w) => w.kind !== 'child' && !T.live.get(w.id) && F.can(w.id));
      T.bonds.change(w.id, 5, T.now);
      F.invite(w.id);
      F.guest.at = T.now - 0.01;
      F.t = 0;
      F.update(0.01);
      const v = F.visit,
        p = v?.p;
      let asked = false;
      for (let i = 0; i < 30 * 200 && F.visit; i++) {
        speech.classList.remove('show');
        L.update(1 / 30, 12, false);
        if (E.cover.question?.p === p) {
          asked = true;
          const k = E.cover.question.options.length;
          E.cover.choose(0);
        }
        F.update(1 / 30);
      }
      const stuck = p?.dead
        ? null
        : [
            p?.state,
            p?.act,
            v?.step,
            v?.i,
            !!F.visit,
            p?.scene === F,
            p?.scene?.constructor.name,
            p && [p.x - b.x, p.y, p.z - b.z].map((n) => +n.toFixed(1)).join(),
            L.queue.length,
            L.people.length,
            p?.speed,
            L.t,
            b.burning,
            E.cover.question?.p === p,
            L.people
              .filter((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 2 && Math.abs(o.y - p.y) < 2)
              .map((o) => o.state + o.act),
          ].join(' ');
      const o = {
        stuck,
        no,
        board,
        home,
        ghost,
        bad,
        put,
        again,
        seen,
        lifted,
        same,
        came: !!v,
        asked,
        fame: F.own.fame > 0,
        gone: !!p?.dead,
        visits: F.own.visits,
      };
      F.sell();
      const sold = !F.own && b.rooms[f]?.spots?.length > 0;
      W.spend(Math.max(0, W.cash - cash));
      dev.go(0, -22.5, 0, 0.16);
      return { ...o, sold };
    });
    assert.deepEqual(r, {
      stuck: null,
      no: null,
      board: true,
      home: true,
      ghost: true,
      bad: null,
      put: true,
      again: 1,
      seen: 'armchair',
      lifted: true,
      same: true,
      came: true,
      asked: true,
      fame: true,
      gone: true,
      visits: 1,
      sold: true,
    });
  });
  await step('eats, trains and sleeps', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        V = E.vigor,
        L = E.life,
        W = E.heist.wallet,
        p = E.player,
        cash = W.cash;
      W.earn(200);
      dev.time(12.5);
      V.reset();
      const go = (use) => {
          for (let r = 0; r < 9; r++)
            for (let i = -r; i <= r; i++)
              for (let j = -r; j <= r; j++) {
                if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
                const l = dev.layout(i, j),
                  b = !l.estate && !l.valley && l.bs?.find((b) => b.use === use);
                if (b) {
                  dev.go(b.x, b.z, 0, 0.16);
                  dev.settle();
                  return dev.chunks.get(i + ',' + j).buildings.find((q) => q.i === b.i);
                }
              }
        },
        put = (s) => {
          if (s.used) L.remove(s.used);
          Object.assign(p, { x: s.ax, z: s.az, y: s.y, grounded: true });
          V.at = null;
        };
      // A meal at a table: paid, eaten, and up again where the player sat down.
      let b = go('restaurant'),
        s = b.rooms[0].spots.find((s) => s.act === 'eat');
      put(s);
      const w0 = W.cash,
        bed0 = V.hint(),
        sat = V.interact() && V.busy && p.x === s.x;
      for (let i = 0; i < 30 * 12; i++) V.update(1 / 30);
      const ate = V.fed && !V.busy && W.cash === w0 - 22 && Math.abs(p.x - s.ax) < 0.01;
      // A set at the gym, pressed at the top every time.
      b = go('gym');
      s = b.rooms[0].spots.find((s) => s.act === 'lift');
      put(s);
      V.interact();
      const lifting = V.on?.k;
      for (let i = 0; i < 30 * 40 && V.busy; i++) {
        V.update(1 / 30);
        const o = V.on;
        if (o && o.t > 0.6 && 0.5 - 0.5 * Math.cos(o.t * (1.9 + o.n * 0.09)) > 0.85) dev.interact();
      }
      const strong = V.me.strength;
      // Out of breath in the end, and again with breath.
      for (let i = 0; i < 30 * 60; i++) V.run(true, 1 / 30);
      const out = V.run(true, 1 / 30) < 1;
      for (let i = 0; i < 30 * 12; i++) V.update(1 / 30);
      const back = V.run(true, 1 / 30) === 1;
      // A night at the embassy.
      dev.time(23);
      const ch = (dev.go(-12.7, 381, 0, 24.4), dev.settle(), dev.chunks.get('0,7')),
        q = ch.parts.find((q) => q.id.includes('/quarters.bed#'));
      L.update(1 / 30, 23, false);
      Object.assign(p, { x: q.x + q.w / 2 + 0.5, z: q.z, y: q.y - q.h / 2, grounded: true });
      const hint = ((V.at = V.find()), V.hint()),
        day = E.town.day;
      V.interact();
      for (let i = 0; i < 30 * 9 && V.busy; i++) {
        E.town.update(1 / 30);
        V.update(1 / 30);
      }
      const h = L.hour;
      const o = {
        sat,
        ate,
        lifting,
        strong: strong > 0.02,
        out,
        back,
        hint,
        h: Math.round(h * 10) / 10,
        day: E.town.day - day,
        rested: V.rested,
        busy: V.busy,
      };
      V.reset();
      V.me.strength = 0;
      V.save();
      W.spend(Math.max(0, W.cash - cash));
      dev.time(12);
      dev.go(0, -22.5, 0, 0.16);
      return o;
    });
    assert.deepEqual(r, {
      sat: true,
      ate: true,
      lifting: 'strength',
      strong: true,
      out: true,
      back: true,
      hint: 'E · Sleep until 7:00 AM',
      h: 7,
      day: 1,
      rested: true,
      busy: false,
    });
  });
  await step('rides the tram and takes a taxi', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        T = E.transit,
        L = E.life,
        W = E.heist.wallet,
        p = E.player,
        cash = W.cash;
      W.earn(300);
      dev.time(12);
      dev.go(0, 20.4, 0, 0.16);
      dev.settle();
      const tick = (f, s) => {
          for (let i = 0; i < 30 * s; i++) {
            L.update(1 / 30, 12, false);
            E.rides.carry(1 / 30);
            T.update(1 / 30);
            document.getElementById('speech').classList.remove('show');
            if (f()) return true;
          }
          return false;
        },
        side = () => Object.assign(p, { y: 0.16, grounded: true });
      L.cars.length = 0; /* a tram only comes where nothing stands, also not from a side street */
      // A tram comes, stops, and takes the player to the next stop.
      const rails = dev.chunks.get('0,0').parts.filter((q) => /^Tram/.test(q.name)).length,
        c = T.tram(0, -1, 75, true),
        came = tick(() => c.parked, 40),
        at = Math.round(c.s / 54);
      Object.assign(p, { x: c.x, z: c.z - 3.4 });
      side();
      const hint = T.hint(),
        w0 = W.cash,
        on = T.interact() && E.rides.car === c,
        paid = w0 - W.cash,
        with_ = T.riders.length;
      tick(() => !c.parked, 30);
      tick(() => false, 3);
      const held = Math.hypot(p.x - c.x, p.z - c.z) < 7 && !E.rides.near(),
        unseen = E.rides.hidden(p.x + 3, 1.6, p.z + 3);
      E.rides.leave();
      const asked = T.want && !!E.rides.on,
        far = tick(() => c.parked, 60),
        next = Math.round(c.s / 54);
      E.rides.leave();
      const off = !E.rides.on && !T.riders.length && !E.blocked(p.x, p.y + 0.1, p.z, 0.2);
      // A taxi is hailed, told where to go, and paid.
      L.cars.length = 0;
      const Z = Math.round(p.z / 54);
      dev.go(-54 * 4, 20.4, 0, 0.16);
      dev.settle();
      T.order();
      let t = T.sent;
      const sent = !!t;
      tick(() => t?.parked, 90);
      const waits = !!t?.parked;
      Object.assign(p, { x: t.x + 1.7 * Math.cos(t.yaw), z: t.z - 1.7 * Math.sin(t.yaw) });
      side();
      const in_ = T.interact() && T.on?.paid === 'taxi',
        ask = E.cover.question?.options.findIndex((o) => /plaza/.test(o));
      E.cover.choose(ask);
      const goal = T.goal?.name,
        w1 = W.cash,
        there = (tick(() => false, 4), T.nap(), tick(() => t.parked && !T.goal, 60)),
        cost = w1 - W.cash;
      const d = Math.round(Math.hypot(p.x, p.z - 20)),
        aboard = E.rides.car === t;
      E.rides.leave();
      const o = {
        rails: rails >= 3,
        came,
        at: Math.abs(at % 2),
        hint,
        on,
        paid,
        company: with_ > 2,
        held,
        unseen,
        asked,
        far,
        next: Math.abs(next - at),
        off,
        sent,
        waits,
        in_,
        goal,
        there,
        cost: cost >= 8 && cost < 40,
        near: d < 60 || {
          d,
          at: [t.x, t.z],
          taxi: [t.axis, t.line, t.dir, t.s],
          park: t.park,
          aboard,
          in: L.cars.includes(t),
        },
        left: !E.rides.on,
      };
      L.cars.length = 0;
      W.spend(Math.max(0, W.cash - cash));
      dev.go(0, -22.5, 0, 0.16);
      return o;
    });
    assert.deepEqual(r, {
      rails: true,
      came: true,
      at: 0,
      hint: 'E · Get on the tram · $3',
      on: true,
      paid: 3,
      company: true,
      held: true,
      unseen: true,
      asked: true,
      far: true,
      next: 2,
      off: true,
      sent: true,
      waits: true,
      in_: true,
      goal: 'the plaza',
      there: true,
      cost: true,
      near: true,
      left: true,
    });
  });
  await step('visits a market, a parade, a run and a football match', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        F = E.fest,
        L = E.life,
        W = E.heist.wallet,
        p = E.player,
        out = [];
      const go = (n) => {
        for (let i = 0; i < n; i++) F.update(0.05);
      };
      dev.time(10);
      W.cash = 50;
      out.push(F.begin('market', 5));
      dev.go(F.on.v.x, F.on.v.z);
      dev.settle();
      go(20);
      const s = F.on.at.find((s) => s.S.gift);
      dev.go(s.x, s.z);
      p.yaw = s.k < 6 === (F.on.v.axis === 'x') ? 0 : Math.PI;
      let f = false;
      for (let a = 0; a < 8 && !f; a++) {
        p.yaw = (a * Math.PI) / 4;
        f = F.stall()?.S.gift;
      }
      F.interact();
      out.push(F.flowers, W.cash < 50);
      const q = L.people.find((q) => q.fest && !q.stall && !q.kid);
      out.push(F.give(q), !F.flowers);
      F.end();
      F.cast.drop();
      F.begin('parade', 40);
      const v = F.on.v;
      dev.go(v.x, v.z);
      dev.settle();
      F.on.force = true;
      go(30);
      out.push(F.cast.list.filter((o) => o.p?.march).length > 12, !!F.on.floats);
      F.end();
      F.cast.drop();
      F.begin('marathon', 30);
      const m = F.on;
      dev.go(m.v.x, m.v.z);
      dev.settle();
      out.push(F.atStart());
      F.join();
      for (let i = 0; i < 5200 && F.run; i++) {
        F.run.s = Math.max(F.run.s, m.t * 8);
        const T = m.v.T;
        F.update(0.05);
      }
      out.push(F.best > 0 || !F.run);
      F.end();
      F.cast.drop();
      dev.time(15);
      F.begin('match', 36);
      dev.go(189, 24);
      dev.settle();
      go(120);
      out.push(
        L.people.filter((q) => q.fest || q.ball !== undefined).length > 13 || F.ball.people.length > 13,
        !!F.ball.m,
        F.ball.stands?.sets.some((q) => q.meshes.some((m) => m.count > 100)),
      );
      F.end();
      F.reset();
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      return out;
    });
    assert.ok(r.every(Boolean), JSON.stringify(r));
  });
  await step('sees autumn, and walks and drives in the snow', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        W = dev.winter,
        p = E.player,
        out = {};
      dev.time(12);
      dev.season(6.5);
      out.autumn = W.name;
      dev.season(10, { snow: 0.9, road: 0.6, ruts: 0.5, slush: 0.2 });
      dev.go(2.4, 14.2, 0.1, -0.9);
      dev.settle();
      dev.wet(true, 'snow');
      for (let i = 0; i < 4; i++) W.update(1 / 30, { show: true });
      L.people.push(
        Object.assign(L.person({ role: null, six: 0 }), {
          x: 0,
          z: 11,
          y: 0.16,
          yaw: 0,
          state: 'act',
          act: 'stand',
          until: 1e9,
          ch: E.chunks.get('0,0'),
          room: null,
        }),
      );
      W.clothes();
      out.lies = W.lies;
      out.cold = W.degrees() < 0;
      out.coats = L.people.some((q) => q.kit === 'parka');
      out.men = W.places(E.chunks.get('0,0')).length > 0;
      out.slick = W.slick(27, 60) > 0;
      p.pitch = -0.9;
      out.near = W.near();
      W.scoop();
      out.ball = E.toss.held?.name;
      E.toss.empty();
      dev.wet(false);
      dev.season(1, { snow: 0, road: 0, ruts: 0, slush: 0 });
      W.clothes();
      out.off = !L.people.some((q) => q.kit === 'parka');
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      return out;
    });
    assert.deepEqual(r, {
      autumn: 'Autumn',
      lies: true,
      cold: true,
      coats: true,
      men: true,
      slick: true,
      near: true,
      ball: 'Snowball',
      off: true,
    });
  });
  await step('grows a building site, climbs it, and changes a shop', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        L = E.life,
        p = E.player;
      dev.time(11);
      const find = (f) => {
        for (let r = 1; r < 9; r++)
          for (let i = -r; i <= r; i++)
            for (let j = -r; j <= r; j++) {
              const b = (E.layout(i, j).bs || []).find(f);
              if (b) return b;
            }
      };
      dev.city(3);
      const b = find((b) => b.site?.phase === 'frame' && b.site.up > 1 && b.site.of > b.site.up);
      dev.go(b.x, b.z + b.d / 2 + 3, 0, 0.16);
      dev.settle();
      const S = E.sites,
        up = b.site.up,
        view = L.inView;
      L.inView = () => false;
      for (let i = 0; i < 30; i++) {
        S.t += 1;
        S.update(0.9);
      }
      L.inView = view;
      const men = S.crew.size > 2,
        steps = E.chunkAt(b.x, b.z)
          .floors.filter((f) => f.p?.name === 'Site stairs')
          .sort((a, b) => a.maxY - b.maxY);
      Object.assign(p, { x: b.x, z: b.z, y: 0.2 });
      let y = 0.2,
        ok = true;
      for (const f of steps) {
        const from = f.maxY - 0.28;
        y = E.floorAt((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2, from, from);
        if (Math.abs(y - f.maxY) > 0.02) ok = false;
      }
      const bad = S.trespass();
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      dev.city(4);
      const n = E.layout(Math.round(b.x / 54), Math.round(b.z / 54)).bs[b.i],
        grown = !n.site || n.site.up > up || n.site.phase === 'skin';
      const v = find((b) => b.use === 'vacant');
      dev.go(v.x, v.z + v.d / 2 + 3, 0, 0.16);
      dev.settle();
      const shut = !E.isOpen('vacant') && E.chunkAt(v.x, v.z).buildings.find((q) => q.i === v.i).use === 'vacant';
      S.reset();
      dev.city(null);
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      return { men, ok, high: y > 4, bad, grown, shut };
    });
    assert.deepEqual(r, { men: true, ok: true, high: true, bad: 'site', grown: true, shut: true });
  });
  await step(
    'walks streets that bend, aims round a bend, and sees cars take a boulevard and a roundabout',
    async () => {
      const r = await page.evaluate(async () => {
        const E = dev.E,
          L = E.life,
          p = E.player,
          C = E.CELL,
          G = await import('./world/ground.js'),
          { lie, seen } = await import('./world/lie.js'),
          out = { bends: lie.k === 1 },
          T3 = E.camera.position.constructor,
          near = (f) => {
            let b = null,
              d = 1e9;
            for (let i = -12; i <= 12; i++)
              for (let k = -12; k <= 12; k++) {
                const q = Math.hypot(i, k);
                if (q > 2 && q < d && f(i, k)) {
                  d = q;
                  b = [i, k];
                }
              }
            return b;
          };
        dev.time(12);
        const [ix, iz] = near((i, k) => G.cutAt(i, k)),
          cut = G.cutAt(ix, iz),
          car = (x, z, o) => {
            const c = {
              type: 'sedan',
              axis: 'z',
              v: 7,
              cruise: 9,
              L: 4.6,
              W: 1.9,
              color: L.col.clone().set(0x3f6f8c),
              stuck: 0,
              pitch: 0,
              brake: false,
              turn: null,
              honk: 0,
              ...o,
            };
            L.cars = L.cars.filter((q) => Math.hypot(q.x - x, q.z - z) > 25);
            L.plan(c);
            Object.assign(c, o);
            L.lane(c);
            L.cars.push(c);
            return c;
          };
        dev.go(ix * C + 3 * cut, iz * C - 15);
        dev.settle();
        out.floor = E.floorAt(ix * C, iz * C, 1, 1) < 0.1 && E.floorAt(ix * C + 14, iz * C - 14 * cut, 1, 1) > 0.12;
        // Heading south along the western street, and across the block to the other corner.
        const I = cut > 0 ? ix : ix + 1,
          K = iz,
          c = car((I - 0.5) * C, (K - 0.5) * C, { line: I - 1, dir: 1, s: (K - 0.5) * C - 15 });
        c.cut = L.boulevard(c, I, K);
        c.move = 'D';
        out.way = !!c.cut;
        let on = 0,
          far = 0;
        for (let i = 0; i < 20 * 60 && L.cars.includes(c); i++) {
          L.update(0.05, 12, false);
          if (c.turn?.stop) on++;
          else if (on) {
            far = Math.hypot(c.x - (I - 0.5 + cut) * C, c.z - (K + 0.5) * C);
            break;
          }
        }
        out.across = on > 60 && far < 12;
        const [a, b] = near(G.ringAt);
        dev.go((a - 0.5) * C + 20, (b - 0.5) * C + 20);
        dev.settle();
        const q = car((a - 0.5) * C, (b - 0.5) * C, { line: a - 1, dir: -1, s: (b - 0.5) * C + 16, move: 'L' });
        let least = 9,
          left = false;
        for (let i = 0; i < 20 * 40 && L.cars.includes(q); i++) {
          L.update(0.05, 12, false);
          least = Math.min(least, Math.hypot(q.x - (a - 0.5) * C, q.z - (b - 0.5) * C));
          if (!q.turn && q.axis === 'x') {
            left = q.dir < 0;
            break;
          }
        }
        out.ring = left && least > 3.6 && least < 5.4;
        out.island =
          E.blocked((a - 0.5) * C, 0.2, (b - 0.5) * C, 0.3) || E.floorAt((a - 0.5) * C + 2, (b - 0.5) * C, 1, 1) >= 0;
        // The line of sight through the picture ends at the person it shows, however the street bends.
        const cam = E.camera,
          W = dev.weapons;
        out.aim = 0;
        out.bent = 0;
        L.people.slice().forEach((q) => L.remove(q));
        for (let i = -3; i < 4; i++) {
          const x = (i + 0.5) * C,
            z = -14 * C - 9,
            to = L.person({ ch: E.chunkAt(x, z), x, z: z - 46, y: 0.035, state: 'pause', until: 1e9 });
          to.x = x;
          to.z = z - 46;
          if (!L.people.includes(to)) L.people.push(to);
          p.x = x;
          p.z = z;
          cam.position.set(x, 1.7, z);
          cam.lookAt(x, 1.2, z - 46);
          for (let n = 0; n < 4; n++) {
            cam.updateMatrixWorld(true);
            const v = seen(new T3(x, 1.2, z - 46), cam);
            cam.lookAt(v);
          }
          cam.updateMatrixWorld(true);
          const D = cam.getWorldDirection(new T3());
          W.eye();
          const t = 46 / -W.d.z;
          out.bent = Math.max(out.bent, Math.abs(D.x));
          if (Math.abs(W.d.x * t) < 0.45) out.aim++;
          L.remove(to);
        }
        out.left = L.people.length;
        out.bent = out.bent > 0.02;
        return out;
      });
      assert.deepEqual(r, {
        bends: true,
        floor: true,
        way: true,
        across: true,
        ring: true,
        island: true,
        aim: 7,
        bent: true,
        left: 0,
      });
    },
  );
  await step('climbs a hill: houses on terraces, walls beside them, and less speed uphill', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        S = E.slope,
        out = {};
      let b = null,
        m = 0;
      for (let i = -12; i <= 12; i++)
        for (let k = -12; k <= 12; k++) {
          const g = S.node(i, k + 1) - S.node(i, k);
          if (g > m && E.street('z', i - 1, k)) {
            m = g;
            b = [i, k];
          }
        }
      const x = (b[0] - 0.5) * 54 + 1.75,
        z = b[1] * 54;
      out.steep = m > 1.5;
      dev.go(x, z, 0);
      dev.settle();
      out.up = E.climbs(x, z, 0, 1) > 0.03;
      out.down = E.climbs(x, z, 0, -1) < -0.03;
      out.seen = !!E.chunkAt(x, z);
      let walls = 0;
      for (const ch of E.chunks.values()) walls += ch.own?.length || 0;
      out.walls = walls > 0;
      return out;
    });
    assert.deepEqual(r, { steep: true, up: true, down: true, seen: true, walls: true });
  });
  await step('drives up a ramp to the elevated highway, with traffic, and down again', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        F = E.freeway,
        L = E.life,
        f = await import('./world/freeway.js'),
        out = {};
      dev.time(12);
      const R = f.ramp(11, 2, 1, 1),
        at = (s) => {
          const p = f.along(s);
          return [R.x + R.sx * p.a, R.z + R.sz * p.b, p.h];
        };
      dev.go(...at(f.LONG - 2).slice(0, 2), 0);
      dev.settle();
      L.cars.length = 0;
      let y = 0.1,
        max = 0;
      for (let s = f.LONG - 2; s > 0; s -= 0.25) {
        const [x, z] = at(s),
          g = E.groundAt(x, z, y);
        max = Math.max(max, Math.abs(g - y));
        y = g;
        if (
          s > 1.5 &&
          E.wedged({
            type: 'sedan',
            x,
            z,
            yaw: Math.atan2(-R.sx * -f.along(s).da, -R.sz * -f.along(s).db),
            y: g + 0.03,
          })
        )
          out.stuck = s;
      }
      out.smooth = max < 0.15;
      out.up = y === f.TOP;
      dev.go(R.x + 40, R.z + 3, 0);
      Object.assign(E.player, { x: R.x + 40, z: R.z + 3, y: f.TOP, vy: 0, grounded: true });
      dev.settle();
      out.on = F.up() === 11;
      out.stays = E.floorAt(E.player.x, E.player.z, f.TOP + 0.1, f.TOP) >= f.TOP - 0.01;
      out.wall = E.blocked(E.player.x, f.TOP, R.z + 5.95, 0.3);
      /* off the road, or everybody going east stops for the player */ const spot = { ...E.player };
      Object.assign(E.player, { y: 0.2, z: R.z + 14 });
      for (let i = 0; i < 30 * 40; i++) {
        F.update(1 / 30);
        L.update(1 / 30, 12, false);
      }
      const up = L.cars.filter((c) => c.way?.hw === 11);
      out.traffic = up.length > 4;
      out.fast = up.some((c) => c.v > 13);
      let crash = 0;
      for (const a of up)
        for (const b of up)
          if (
            a !== b &&
            a.dir === b.dir &&
            Math.abs(a.lat - b.lat) < 1 &&
            !a.ramp &&
            !b.ramp &&
            Math.abs(a.x - b.x) < (a.L + b.L) / 2
          )
            crash++;
      out.crash = crash;
      // The nearest one: a car at the edge of what is loaded can be taken away before it moves to the ramp.
      const far = (c) => Math.abs(c.x - E.player.x),
        c = up.filter((c) => !c.ramp).sort((a, b) => far(a) - far(b))[0];
      Object.assign(c, { ramp: f.ramp(11, 2, -1, 1), dir: 1, s: 20, v: 8 });
      for (let i = 0; i < 30 * 40 && c.way; i++) L.update(1 / 30, 12, false);
      out.down = !c.way && c.axis === 'z' && c.y < 0.3;
      Object.assign(E.player, { y: spot.y, z: spot.z });
      const p = F.post();
      out.police = !!p && p.y > 6;
      return out;
    });
    assert.deepEqual(r, {
      smooth: true,
      up: true,
      on: true,
      stays: true,
      wall: true,
      traffic: true,
      fast: true,
      crash: 0,
      down: true,
      police: true,
    });
  });
  await step('listens to the car radio: songs, a host and the news', async () => {
    const r = await page.evaluate(async () => {
      const E = dev.E,
        R = E.radio,
        wait = (f, s = 8) =>
          new Promise((ok) => {
            const t = performance.now(),
              k = () => (f() ? ok(true) : performance.now() - t > s * 1e3 ? ok(false) : setTimeout(k, 50));
            k();
          });
      dev.time(12);
      dev.go(27, 60, 0, 0.05);
      dev.settle();
      E.life.cars.length = 0;
      E.takeBus(27.2, 60, 0, 'sedan', 0x8c2a24);
      while (R.on !== 1) R.turn();
      R.clock = 20;
      const panel = document.getElementById('radio');
      const song = await wait(
          () =>
            R.band &&
            R.next > 9 &&
            !panel.classList.contains('hidden') &&
            document.getElementById('radioLine').textContent.includes('Red Means Later'),
        ),
        heard = R.heard;
      const P = R.what().q;
      R.clock = P.to + 2;
      const host = await wait(() => document.getElementById('radioLine').textContent.startsWith('Chip Velocity: '));
      while (R.on !== 5) R.turn();
      const news = await wait(() => /Fact Radio/.test(R.line));
      while (R.on !== -1) R.turn();
      const off = !R.heard;
      E.leaveCar();
      await wait(() => !R.in, 4);
      const gone = !R.in && !R.bus;
      E.life.cars.length = 0;
      return { song, heard, host, news, off, gone };
    });
    assert.deepEqual(r, { song: true, heard: true, host: true, news: true, off: true, gone: true });
  });
  await step('rides a motorbike, lifts the front wheel, and falls off at a wall', async () => {
    await page.evaluate(() => {
      const E = dev.E,
        B = E.bikes;
      dev.time(12);
      dev.go(27, 60, 0, 0.05);
      dev.settle();
      E.life.cars.length = 0;
      B.reset();
      B.lay(27, 0.035, 60, 0, E.mats.road.color.clone(), false, 'road');
      B.interact();
    });
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => {
      dev.E.life.cars.length = 0;
      return dev.E.bikes.on?.up > 0.2;
    });
    await page.waitForFunction(() => {
      dev.E.life.cars.length = 0;
      return dev.E.bikes.on?.v > 10;
    });
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
    const r = await page.evaluate(() => {
      const E = dev.E,
        B = E.bikes,
        x = B.on.v;
      // Somebody hurt in an earlier step would not survive the fall, and wake up with full health.
      E.pursuit.health.fill();
      B.on.v = 18;
      B.fall(18);
      return {
        x: x > 10,
        on: !!B.on,
        loose: B.loose.some((b) => b.kind === 'road' && b.fallen),
        hurt: E.pursuit.health.value < 100,
      };
    });
    assert.deepEqual(r, { x: true, on: false, loose: true, hurt: true });
    await page.evaluate(() => {
      dev.E.bikes.reset();
      dev.E.pursuit.health.value = 100;
    });
  });
  await step('has a car repaired, painted and kept, and sends for it', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        G = E.garage,
        C = E.CELL;
      dev.time(12);
      let b = null;
      for (let r = 0; r < 14 && !b; r++)
        for (let i = -r; i <= r && !b; i++)
          for (let j = -r; j <= r && !b; j++) {
            const l = E.layoutAt(i * C, j * C);
            if (!l.estate && !l.valley) b = (l.bs || []).find((q) => q.use === 'garage') || null;
          }
      dev.go(b.x, b.z + b.d / 2 + 4, 0, 0.16);
      dev.settle();
      E.life.cars.length = 0;
      const k = E.jobs.kerb(E.chunkAt(b.x, b.z), { x: b.x, z: b.z + b.d / 2 });
      E.takeBus(k.x, k.z, k.yaw, 'sedan', 0x7d868b);
      const v = E.getVehicle(),
        W = E.heist.wallet,
        had = W.cash;
      E.bodywork.dent(v, v.x - Math.sin(v.yaw) * 2, v.z - Math.cos(v.yaw) * 2, 16);
      W.earn(9000);
      const open = G.press() && G.open;
      const click = (q) =>
          [...document.querySelectorAll('#shopList button')]
            .find((e) => e.getAttribute('aria-label').startsWith(q))
            .click(),
        tab = (t) => document.querySelector('[data-tab=' + t + ']').click();
      tab('work');
      click('Repair');
      click('Engine');
      tab('look');
      click('Sunrise');
      click('Five spokes');
      tab('keep');
      click('Keep this car');
      G.show(false);
      const whole = !v.harm,
        paid = 9000 + had - W.cash;
      E.leaveCar();
      E.dropParked();
      dev.go(4, 17, 0, 0.16);
      dev.settle();
      const no = G.call(G.cars[0]),
        p = E.getParked();
      W.spend(Math.max(0, W.cash - had));
      return { open, whole, paid: paid > 2200, no, engine: p?.tune.engine, rims: p?.tune.rims, color: p?.color };
    });
    assert.deepEqual(r, { open: true, whole: true, paid: true, no: null, engine: 1, rims: 1, color: 0xe07a2c });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      dev.E.dropParked();
      dev.E.garage.cars = [];
      dev.E.garage.save();
    });
  });
  await step('robs a bank as the inspectors, and shares the money afterwards', async () => {
    const r = await page.evaluate(() => {
      const E = dev.E,
        C = E.caper,
        L = dev.life,
        pl = E.player,
        H = E.heist;
      dev.time(12);
      C.choose(C.banks()[0]);
      const t = C.plan.target;
      dev.go(t.x, t.z + 12, 0, 0.16);
      dev.settle();
      const V = C.V,
        tick = (n) => {
          for (let i = 0; i < n; i++) {
            L.update(0.1, 12, false);
            C.update(0.1);
            H.update(0.1);
          }
        },
        put = (x, z, yaw, pitch = 0) => Object.assign(pl, { x, z, y: V.y, yaw, pitch });
      dev.tool?.(1);
      put(V.door.x, V.door.z + 3, 0);
      tick(15);
      const saw = C.plan.seen.includes('vault');
      C.plan.seen = ['cameras', 'guards', 'vault'];
      C.plan.way = 'uniform';
      C.plan.crew = ['quill', 'oda'];
      C.call();
      tick(60);
      const n = C.on.people.length,
        van = !!C.on.van;
      const cash = H.wallet.cash;
      put(V.door.x, V.door.z + 0.8, 0);
      H.interact();
      tick(60);
      const open = V.leaf.open;
      for (const l of V.loot) {
        put(l.p.x, l.p.z + 0.9, 0);
        H.interact();
        tick(2);
      }
      const loot = C.on.loot;
      Object.assign(pl, { x: t.x, z: t.z + V.b.d / 2 + 14, y: 0.16 });
      tick(3);
      const m = C.on.meet;
      Object.assign(pl, { x: m.x, z: m.z });
      E.cover.cover.caught();
      C.update(0.1);
      const got = H.wallet.cash - cash;
      H.wallet.spend(got);
      H.saveMoney();
      dev.go(4, 17, 0, 0.16);
      dev.settle();
      return { saw, n, van, open, more: got > loot && loot > 0, done: C.done, on: !!C.on };
    });
    assert.deepEqual(r, { saw: true, n: 2, van: true, open: true, more: true, done: 1, on: false });
  });
  await step('gets a soldier out of prison with a stamp', async () => {
    await page.evaluate(() => {
      dev.capture.army.jail({ name: 'Trooper Five' });
      dev.go(-275, 1.4, 0, 0.19);
    });
    await page.waitForFunction(() => dev.capture.inmates.length === 2);
    await page.evaluate(() => {
      const me = dev.cover.me;
      me.gain('warden');
      me.worn = 'warden';
      me.papers = 1;
      dev.cover.asked = 600; /* no colleague comes up with a question, which would hide the hint */
    });
    await page.waitForFunction(() => /transfer order/.test(document.querySelector('#targetHint').textContent));
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => dev.squad.members.length === 2 && dev.capture.army.held.length === 0);
    assert.equal(await page.evaluate(() => dev.cover.cover.exposed), false);
    await page.evaluate(() => {
      dev.squad.reset();
      dev.cover.me.worn = null;
    });
  });
  await step('spies in the camp, brings down the shield, takes the city and signs a decree', async () => {
    const text = (q) => page.evaluate((q) => document.querySelector(q).textContent, q),
      hint = (r) =>
        page.waitForFunction((r) => new RegExp(r).test(document.querySelector('#targetHint').textContent), r);
    await page.evaluate(() => {
      dev.squad.reset();
      dev.capture.reset?.();
      const me = dev.cover.me;
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      me.worn = null;
      dev.cover.cover.value = 0;
      dev.go(0, -270 + 12, 0, 0.19);
    });
    await page.waitForFunction(() => dev.base.trespass() === 'base');
    await page.waitForFunction(() => dev.cover.cover.value > 4, null, {
      timeout: 60000,
    }); /* without a uniform they mind; as an officer they do not */
    await page.evaluate(() => {
      const me = dev.cover.me;
      me.gain('officer');
      me.worn = 'officer';
      me.blown = 0;
      dev.cover.asked = 600;
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      dev.life.people.forEach((p) => {
        if (p.knows) p.knows = null;
      });
      dev.cover.cover.value = 0;
    });
    await page.waitForTimeout(2500);
    assert.ok(await page.evaluate(() => dev.base.trespass() && dev.cover.cover.value < 4));
    await page.waitForFunction(() => dev.turrets.group && dev.turrets.list.some((t) => t.p));
    assert.ok(
      await page.evaluate(
        () => dev.turrets.list.every((t) => t.mode === 'off') && dev.turrets.near[0].geometry.index.count > 9000,
      ),
    ); /* the turrets have their model, and sleep on a quiet day */
    await page.evaluate(() => {
      dev.war.mark('key');
      dev.war.mark('core');
    });
    await page.evaluate(() => {
      dev.go(0, 384, 0, 0.16);
      for (let i = 0; i < 3; i++) dev.squad.make(dev.squad.room(), i, 0.2, 380, 0, { team: 0, leader: !i });
      dev.E.showWar(true);
    });
    await page.click('#warGo');
    await page.click('#warDrop button[data-id=plaza]');
    await page.waitForFunction(() => dev.war.phase === 'war' && dev.shield.gone > 0 && dev.battle.posts.plaza?.up);
    assert.equal(await page.evaluate(() => dev.squad.up.length), 3);
    await page.waitForFunction(() =>
      /Sunbreak Plaza/.test(document.querySelector('#front').textContent),
    ); /* the panel is only renewed every 0.3 s */
    await page.evaluate(() => {
      const B = dev.battle;
      for (const id of ['prison', 'motor', 'command']) B.take({ id, name: id, taken: '' });
      B.calm = 1e9;
      dev.war.reserve = 4;
      B.station('motor');
      B.threaten('motor', 3);
      B.render();
    });
    assert.match(await text('#front'), /3 attackers/);
    assert.deepEqual(await page.evaluate(() => [dev.war.reserve, dev.war.guard.motor]), [2, 2]);
    await page.waitForFunction(() => dev.elite.ready); /* fetched once there is a war */
    await page.evaluate(() => {
      const B = dev.battle,
        g = B.posts.plaza;
      B.threat = null;
      B.take({ id: 'hall', name: 'hall', taken: '' });
      const w = g.L.find((w) => w.state === 'hunt'),
        ch = w.ch;
      B.vorn({ id: 'plaza', ix: 0, iz: 0 }, g, ch);
      const n = g.L.filter((w) => w.wraith).length;
      if (n !== 2) throw new Error(n + ' guard the general, not 2');
      g.boss.boss = 1;
      dev.life.down(g.boss, 0, 0, 1);
    });
    assert.ok(
      await page.evaluate(() => dev.war.general && dev.life.people.some((p) => p.yields && p.act === 'captive')),
    );
    await page.evaluate(() => {
      const B = dev.battle,
        g = B.posts.plaza;
      g.helped = true;
      for (const w of [...g.L]) for (let i = 0; i < 3; i++) dev.life.down(w, 0, 0, w.wraith ? 4 : 1);
      if (g.car) dev.life.cars.splice(dev.life.cars.indexOf(g.car), 1);
      dev.player.x = 0;
      dev.player.z = 20;
    });
    await page.waitForFunction(() => !document.querySelector('#victory').classList.contains('hidden'), null, {
      timeout: 90000,
    });
    await page.click('#victoryGo');
    await page.evaluate(() => {
      dev.go(0, 64.9, Math.PI, 0.8);
      dev.reign.wait = 0;
    });
    await hint('Govern the city');
    await page.keyboard.press('KeyE');
    await page.click('#reignOptions button');
    assert.equal(await page.evaluate(() => dev.reign.rule.done), 1);
    await page.click('#closeReign');
    await page.evaluate(() => {
      dev.squad.reset();
      dev.battle.reset();
      dev.reign.reset();
      Object.assign(dev.war, { phase: 'quiet', taken: [], rule: null, guard: {}, general: false });
      dev.E.saveWar();
      const me = dev.cover.me;
      me.worn = null;
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      dev.go(19.4, 12, 0, 0.16);
    });
    await page.waitForTimeout(500);
  });
  await step('flies the ship, lifts a car, and gets out of the mothership in time', async () => {
    await page.evaluate(() => {
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      dev.time(11);
      dev.go(19.4, 12, 0, 0.16);
      dev.flight.board();
      Object.assign(dev.flight, { x: 27, y: 20, z: 60 });
      dev.player.x = 27;
      dev.player.z = 60;
    });
    await page.waitForFunction(
      () =>
        dev.flight.on &&
        dev.physics.ready &&
        !dev.flight.rush &&
        dev.life.cars.some((c) => !c.unit && !c.way && !c.wreck),
      null,
      { timeout: 90000 },
    );
    const r = await page.evaluate(async () => {
      const F = dev.flight,
        M = F.mother,
        K = dev.keys,
        { bend, END, HOME } = await import('./invasion/mothership.js'),
        run = (s, f = () => false) => {
          for (let t = 0; t < s && F.on; t += 1 / 30) {
            F.hull = 100;
            F.move(1 / 30, 0, 0);
            F.update(1 / 30);
            if (f()) return true;
          }
          return false;
        },
        put = (x, y, z) => Object.assign(F, { x, y, z, vx: 0, vy: 0, vz: 0 }),
        out = {};
      const c = dev.life.cars.find((c) => !c.unit && !c.way && !c.wreck);
      F.clear();
      put(c.x, 20, c.z);
      dev.player.pitch = 0;
      K.add('KeyQ');
      out.lifted = run(4, () => {
        if (!F.held) put(c.x, 20, c.z);
        return !!F.held;
      });
      K.delete('KeyQ');
      run(0.2);
      out.dropped = !F.held;
      put(HOME.x, HOME.y + 60, HOME.z + 420);
      run(4, () => M.stage === 'outside');
      out.found = M.stage;
      for (const e of M.emitters) {
        e.hp = 0;
        M.pop(e);
      }
      const at = (z) => {
        const [x, y] = bend(z);
        put(HOME.x + x, HOME.y + y, HOME.z + z);
      };
      run(0.2);
      out.hatch = M.hatch;
      at(230);
      run(1);
      out.in = M.stage;
      at(END - 30);
      run(1);
      out.core = M.stage;
      M.blow();
      at(200);
      run(0.1);
      out.flee = M.stage;
      const safe = dev.heist.wallet.safe;
      put(HOME.x, HOME.y, HOME.z + 330);
      run(3, () => M.stage === 'gone');
      out.end = M.stage;
      out.paid = dev.heist.wallet.safe - safe;
      out.downed = F.log.downed;
      return out;
    });
    assert.deepEqual(r, {
      lifted: true,
      dropped: true,
      found: 'outside',
      hatch: true,
      in: 'tunnel',
      core: 'core',
      flee: 'escape',
      end: 'gone',
      paid: 2500,
      downed: 1,
    });
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      const F = dev.flight;
      F.clear();
      Object.assign(F, { x: 27, y: 14, z: 60, vx: 0, vy: 0, vz: 0 });
    });
    await page.waitForTimeout(400);
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => !dev.flight.on && dev.player.grounded && imposter.pending === 0, null, {
      timeout: 60000,
    });
    await page.evaluate(() => {
      dev.flight.drop();
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      dev.go(19.4, 12, 0, 0.16);
    });
    await page.waitForTimeout(500);
  });
  await step('climbs Upper Management, rides on his hat and stamps', async () => {
    await page.waitForFunction(() => dev.life.crowd.models[3], null, { timeout: 60000 });
    await page.evaluate(() => {
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      dev.go(27, 60, 0, 0);
      const G = dev.giant;
      G.arrive(true);
      Object.assign(G.b, { x: 0, z: 20, yaw: 0 });
      G.walk.plant(G.b, G.ground);
      G.wait = 99;
      const f = G.walk.feet[0];
      dev.go(f.x + 1, f.z + 7, 0, 0.1);
    });
    assert.equal(
      await page.evaluate(() => {
        dev.interact();
        return dev.giant.on;
      }),
      'climb',
    );
    await page.evaluate(() => {
      dev.keys.add('KeyW');
      dev.keys.add('Space');
      dev.giant.s = 0.9;
    });
    await page.waitForFunction(() => dev.giant.riding);
    await page.evaluate(() => dev.keys.clear());
    assert.ok(await page.evaluate(() => dev.player.y > 80 && dev.giant.log.own));
    /* the block he is about to flatten must be there: it may still be loading after the flight */ await page.waitForFunction(
      () => dev.chunks.get('1,0')?.detail,
    );
    const cut = await page.evaluate(() => imposter.removed);
    await page.evaluate(() => {
      const G = dev.giant;
      G.walk.stamp = { x: 64, z: 0 };
    });
    await page.waitForFunction((n) => imposter.removed > n + 20, cut);
    await page.evaluate(() => {
      dev.interact();
      dev.giant.s = 0.05;
    });
    await page.waitForFunction(() => !dev.giant.on && dev.player.grounded && dev.player.y < 1);
    await page.evaluate(() => {
      const G = dev.giant;
      G.on = 'ride';
      G.far = true;
      G.vanish(); /* taken away from high up, with the far city in view */
    });
    assert.equal(await page.evaluate(() => dev.giant.far), false);
  });
  await step('calls the suit, climbs in, strikes a wall, leaps, and climbs out', async () => {
    await page.evaluate(() => {
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      dev.go(27, 40, 0, 0);
      dev.settle();
      dev.titan.call();
    });
    await page.waitForFunction(() => dev.titan.state === 'empty', null, { timeout: 60000 });
    await page.evaluate(() => {
      const s = dev.titan.s;
      /* dev.go() would send it away */ Object.assign(dev.player, { x: s.x + 2, z: s.z + 1.5 });
      dev.interact();
    });
    await page.waitForFunction(() => dev.titan.on === 'in');
    assert.ok(await page.evaluate(() => !!dev.titan.body.near[1].material.map), 'the model has loaded');
    /* up to the nearest wall, and through it */ const cut = await page.evaluate(() => {
      const T = dev.titan,
        p = dev.player;
      p.pitch = 0;
      for (let d = 3; d < 40; d++)
        for (let a = 0; a < 6.28; a += 0.1) {
          const s = Math.sin(a),
            c = Math.cos(a),
            x = p.x - s * (d - 2.8),
            z = p.z - c * (d - 2.8);
          if (!T.E.solid(p.x - s * d, p.y + 2, p.z - c * d, 0.3) || !T.room(x, p.y, z, false)) continue;
          Object.assign(p, { x, z, yaw: a });
          T.strike();
          return imposter.removed;
        }
    });
    await page.waitForFunction((n) => imposter.removed > n, cut);
    const health = await page.evaluate(() => {
      const h = dev.pursuit.health.value;
      dev.pursuit.hurt(100, 'shot', [0, 0]);
      dev.keys.add('Space');
      dev.titan.leap();
      return h;
    });
    assert.ok(await page.evaluate((h) => dev.pursuit.health.value === h && dev.titan.plates.value < 210, health));
    await page.waitForFunction(() => dev.player.y > 3);
    await page.evaluate(() => {
      dev.keys.clear();
      dev.titan.strike();
    });
    await page.waitForFunction(() => dev.player.grounded);
    await page.evaluate(() => dev.interact());
    await page.waitForFunction(() => !dev.titan.on && dev.titan.state === 'empty');
    await page.evaluate(() => dev.titan.reset());
  });
  await step('is put away for the night, crosses over, and is unfolded again', async () => {
    await page.evaluate(() => {
      dev.cover.cover.caught();
      dev.cover.endChase();
      dev.pursuit.reset();
      dev.go(27, 27, 0, 0);
      dev.fold.start();
    });
    await page.waitForFunction(() => dev.fold.state === 'close', null, { timeout: 90000 });
    assert.equal(await page.evaluate(() => dev.chunks.size), 84);
    await page.evaluate(() => {
      dev.fold.k = 0.999;
    });
    await page.waitForFunction(() => dev.fold.closed);
    await page.evaluate(() => {
      Object.assign(dev.player, { y: 92, vy: 12, grounded: false });
      dev.keys.add('Space');
    });
    await page.waitForFunction(
      () => Math.abs(dev.fold.row - dev.fold.home) > 1 && dev.player.vy < -4 && dev.player.y < 85,
    );
    await page.evaluate(() => {
      dev.keys.clear();
      /* nobody drives into whoever lands */ dev.life.cars.length = 0;
      Object.assign(dev.player, { y: 3, vy: 0 });
    });
    await page.waitForFunction(() => dev.player.grounded);
    assert.equal(await page.evaluate(() => dev.pursuit.health.value), 100);
    await page.evaluate(() => {
      dev.fold.finish();
      dev.fold.k = 0.01;
    });
    await page.waitForFunction(() => !dev.fold.on);
    await page.evaluate(() => {
      dev.go(19.4, 12, 0, 0.16);
    });
    await page.waitForTimeout(500);
  });
  await step('shows on the screen what matters, and the wheel of tools', async () => {
    await page.evaluate(() => {
      dev.go(0, -22.5, 0, 0.16);
      dev.settle();
      dev.E.selectTool(1);
    });
    await page.waitForFunction(() => dev.E.canArm() && dev.E.hud.base);
    await page.keyboard.down('Tab');
    await page.waitForFunction(() => dev.E.hud.wheel);
    const q = await page.evaluate(() => {
      const H = dev.E.hud,
        seen = (id) => document.getElementById(id).dataset.on === 'true';
      H.steer(300, 0);
      H.show(document.getElementById('where'), 'place', false);
      return {
        fields: document.querySelectorAll('#wheelArt path').length,
        all: seen('where'),
        names: H.base.names.length,
        over: document.querySelector('#map').style.transform,
      };
    });
    await page.keyboard.up('Tab');
    assert.ok(q.fields >= 4 && q.all && q.names > 0 && /rotate/.test(q.over), JSON.stringify(q));
    await page.waitForFunction(() => !dev.E.hud.wheel && dev.E.toolNow() === 2);
    await page.evaluate(() => {
      const E = dev.E,
        p = E.player;
      E.pursuit.hurt(5, 'shot', [p.x + 9, p.z]);
      E.notify('One');
      E.notify('One');
    });
    await page.waitForFunction(
      () =>
        /One ×2/.test(document.querySelector('#notice').textContent) &&
        document.querySelector('#health').dataset.on === 'true' &&
        dev.E.hud.drawn,
    );
    await page.evaluate(() => {
      dev.pursuit.health.value = 100;
      dev.E.selectTool(1);
    });
  });
  await step('holds the new guns, and looks through the scope', async () => {
    await page.evaluate(async () => {
      const { guns } = await import('./player/guns.js'),
        E = dev.E,
        W = E.weapons;
      if (!guns.skin?.map) throw new Error('the models of the guns did not load');
      window.kept = { ...W.arms };
      Object.assign(W.arms, { mg: true, rounds: 50, sniper: true, shells: 3 });
      W.render();
      E.player.pitch = 1;
      E.selectTool(7);
    });
    await page.waitForFunction(() => dev.E.weapons.sniper.visible);
    await page.keyboard.press('KeyC');
    await page.waitForFunction(() => dev.E.weapons.scoped && dev.E.camera.fov < 30);
    await page.evaluate(() => {
      // Nobody hears it, or the wardens would come.
      const E = dev.E,
        { event } = E.cover,
        { scare } = E.life;
      E.cover.event = () => {};
      E.life.scare = () => 0;
      E.weapons.wait = 0;
      E.weapons.use(7);
      E.cover.event = event;
      E.life.scare = scare;
    });
    assert.equal(await page.evaluate(() => dev.E.weapons.arms.shells), 2);
    await page.evaluate(() => dev.E.selectTool(5));
    await page.waitForFunction(
      () =>
        dev.E.weapons.mg.visible &&
        !dev.E.weapons.scoped &&
        document.querySelector('#scope').classList.contains('hidden') &&
        dev.E.camera.fov > 60,
    );
    await page.evaluate(() => {
      Object.assign(dev.E.weapons.arms, window.kept);
      dev.E.weapons.render();
      dev.E.player.pitch = 0;
      dev.E.selectTool(1);
    });
  });
  await step('is caught, and wakes up in the embassy', async () => {
    await page.evaluate(() => {
      dev.life.update(0, 10, false);
      dev.cover.expose('Test');
    });
    // A warden in plain view takes hold of the player: the frames in which that happens must be drawn like any other.
    await page.waitForFunction(() => {
      if (!document.querySelector('#caught').classList.contains('hidden')) return true;
      const w = dev.cover.wardens.find((w) => w.state === 'hunt'),
        pl = dev.player;
      if (w && !w.clutch)
        Object.assign(w, { x: pl.x - Math.sin(pl.yaw), z: pl.z - Math.cos(pl.yaw), y: pl.y, up: false, aim: 0 });
      return false;
    });
    assert.ok(await page.evaluate(() => imposter.position.z > 300));
    assert.equal((await story()).caught, 1);
    await page.waitForFunction(() => document.querySelector('#caught').classList.contains('hidden'));
  });
  await step('keeps progress when the page is loaded again', async () => {
    const was = await story(),
      mission = await page.evaluate(() => dev.cover.mission.id);
    assert.notEqual(mission, 'words');
    await page.evaluate(() => {
      window.before = true;
    });
    await open(true);
    assert.equal(await page.evaluate(() => window.before), undefined);
    await page.evaluate(() => document.querySelector('#playBtn').click());
    /* the photograph may have finished 'watching' already */ assert.equal(
      await page.evaluate(() => dev.cover.mission.id),
      mission,
    );
    const s = await story();
    assert.equal(s.caught, 1);
    assert.deepEqual(s.learned, was.learned);
  });
} catch (e) {
  code = 1;
  if (page)
    console.error(
      await page
        .evaluate(() =>
          JSON.stringify({
            ...imposter,
            mission: dev.cover.mission.id,
            exposed: dev.cover.cover.exposed,
            chunks: [...dev.chunks.values()].filter((c) => c.detail).length,
            t: dev.life.t,
            giant: {
              on: dev.giant.on,
              at: [dev.giant.b.x, dev.giant.b.z],
              stamp: dev.giant.walk.stamp,
              stamps: dev.giant.log.stamps,
              feet: dev.giant.walk.feet.map((f) => [f.x | 0, f.z | 0, +f.k.toFixed(2)]),
            },
            block: !!dev.chunks.get('1,0')?.detail,
          }),
        )
        .catch(() => ''),
    );
  console.error('FAILED', e.message, errors.join('\n'));
} finally {
  if (process.env.SHOT && page) await page.screenshot({ path: process.env.SHOT }).catch(() => {});
  await browser?.close();
  server.kill();
  process.exit(code);
}
