// The modules we wrote, wherever they are in dist/ (all folders but vendor/ and assets/). For tests that read the source.
import { readdirSync, readFileSync } from 'node:fs';
const DIST = new URL('../dist/', import.meta.url);
export const own = (kinds = /\.js$/) =>
  readdirSync(DIST, { recursive: true })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => kinds.test(f) && !/^(vendor|assets)\//.test(f))
    .map((f) => new URL(f, DIST));
// The text of one of them, by its name alone.
export function source(name) {
  const f = own(/\.(js|html|css)$/).filter((u) => u.pathname.endsWith('/' + name));
  if (f.length !== 1) throw new Error(f.length + ' files are called ' + name);
  return readFileSync(f[0], 'utf8');
}
