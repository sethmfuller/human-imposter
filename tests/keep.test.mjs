// What stays on the player's computer, and that an update gets there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { stamp } from '../dist/core/keep.js';

const DIST = new URL('../dist/', import.meta.url);
test('a stamp changes with the files that count, and only with those', () => {
  const js = (p) => p.endsWith('.js'),
    a = { 'a.js': '1', 'b.js': '1', 'c.png': '1' };
  assert.equal(stamp(a, js), stamp({ 'c.png': '2', 'b.js': '1', 'a.js': '1' }, js));
  assert.notEqual(stamp(a, js), stamp({ ...a, 'b.js': '2' }, js));
  assert.equal(
    stamp(a, (p) => p === 'none'),
    null,
  );
  assert.equal(stamp(null, js), null);
});

test('the server lists every file with its version, and sends a file again only when it is another', async (t) => {
  const PORT = 8137,
    at = `http://127.0.0.1:${PORT}/`,
    server = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], {
      env: { ...process.env, PORT },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
  t.after(() => server.kill());
  await new Promise((r) => server.stdout.once('data', r));
  const { game, files } = await (await fetch(at + 'files.json')).json();
  assert.equal(game, 'human-imposter');
  for (const f of ['index.html', 'game.js', 'people/resident.js', 'assets/warden.glb']) assert.ok(files[f], f);
  assert.ok(!files['sw.js'] && !Object.keys(files).some((f) => f.endsWith('.md')));
  const r = await fetch(at + 'game.js'),
    tag = r.headers.get('etag');
  await r.arrayBuffer();
  assert.equal((await fetch(at + 'game.js', { headers: { 'If-None-Match': tag } })).status, 304);
  assert.equal((await fetch(at + 'game.js', { headers: { 'If-None-Match': '"old"' } })).status, 200);
  assert.equal((await fetch(at + '%2e%2e%2fpackage.json')).status, 403);
});

test('the icons of the app are there', () => {
  const m = JSON.parse(readFileSync(new URL('app.webmanifest', DIST), 'utf8'));
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, DIST)), i.src);
});
