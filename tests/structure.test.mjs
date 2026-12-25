// How dist/ is organized: a folder for each concern, and paths that lead somewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { own } from './sources.mjs';

const at = (u) => u.pathname.split('/dist/').at(-1),
  modules = own();

test('every module is in a folder, and no two share a name', () => {
  assert.ok(modules.length > 130);
  assert.deepEqual(
    modules.map(at).filter((f) => !f.includes('/')),
    ['game.js', 'sw.js'],
  );
  const names = modules.map((u) => at(u).split('/').at(-1));
  assert.deepEqual(
    names.filter((n, i) => names.indexOf(n) !== i),
    [],
  );
});

test('every import leads to a file, and nobody but game.js brings in game.js', () => {
  for (const u of modules)
    for (const [, f] of readFileSync(u, 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const to = new URL(f, u);
      assert.ok(existsSync(to), at(u) + ' asks for ' + f);
      assert.notEqual(at(to), 'game.js', at(u) + ' imports game.js');
    }
});

test('what modules read of the shared state is there', async () => {
  const { state } = await import('../dist/core/state.js');
  for (const u of modules) {
    const text = readFileSync(u, 'utf8');
    if (!/import \{ state \} from/.test(text)) continue;
    for (const [, k] of text.replace(/\/\/.*$/gm, '').matchAll(/(?<![\w$./])state\.(\w+)/g))
      assert.ok(k in state, at(u) + ' asks for state.' + k);
  }
});
