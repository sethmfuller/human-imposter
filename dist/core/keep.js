// What stays on the computer between visits besides the save: the files of the game (sw.js does that), and what takes long to work out from them.
// Also the button that installs the game as an app. Imports nothing, so that it runs before the browser offers to install.
const WORKED = 'human-imposter-worked-v1',
  LATER = 15000; // milliseconds after the start before the rest of the files is fetched

// The versions of some files as one short text; anything else when one of them changes. Null if a version is not known.
export function stamp(files, wanted) {
  const l = Object.keys(files || {})
    .filter(wanted)
    .sort();
  if (!l.length) return null;
  let h = 2166136261;
  for (const c of l.map((p) => p + files[p]).join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(36);
}
let listed;
const versions = () =>
  (listed ||= fetch(new URL('../files.json', import.meta.url), { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((l) => l?.files || null)
    .catch(() => null));

// Bytes that make() works out from the files for which wanted(path) is true. They are only worked out again when one of those has changed.
// size: how many there have to be. Without a list of versions, or without room, nothing is kept.
export async function kept(name, wanted, size, make) {
  const at = 'https://kept.invalid/' + name;
  let store = null,
    version = null;
  try {
    version = stamp(await versions(), wanted);
    if (version) {
      store = await caches.open(WORKED);
      const r = await store.match(at);
      if (r?.headers.get('version') === version) {
        const b = await r.arrayBuffer();
        if (b.byteLength === size) return b;
      }
    }
  } catch {
    store = null;
  }
  const b = await make();
  store?.put(at, new Response(b, { headers: { version } })).catch(() => {});
  return b;
}

// Once the game runs. Fetching the rest waits until the first minute is less busy.
export async function settle() {
  try {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    await sw.register(new URL('../sw.js', import.meta.url));
    const { active } = await sw.ready;
    setTimeout(() => active.postMessage('fill'), LATER);
  } catch (e) {
    console.warn('The files of the game are not kept.', e);
  }
}

// ---------- The app ----------
if (globalThis.document?.getElementById('installBtn')) {
  const b = document.getElementById('installBtn');
  let offer = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e;
    b.classList.remove('hidden');
  });
  addEventListener('appinstalled', () => {
    b.classList.add('hidden');
    navigator.storage?.persist?.();
  });
  b.onclick = () => offer?.prompt();
}
