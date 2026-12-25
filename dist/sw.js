// Keeps the game's files on the computer: the browser runs this beside the game, between it and the server (a service worker, so it is no module and imports nothing).
// files.json, made by server.mjs, says which version of each file there is. It is asked for whenever the page is opened, so a kept file is only used while it is the newest;
// if nobody answers, the game starts from what is kept. A server that has no such list is left alone: everything comes from there, as if this were not here.
const GAME = 'human-imposter',
  STORE = GAME + '-files-v1',
  LIST = 'files.json',
  HERE = self.registration.scope;
let list = null; // promise of {path: version}, or of null

const key = (path, version) => HERE + path + '?version=' + version;
async function learn() {
  const store = await caches.open(STORE);
  let r;
  try {
    r = await fetch(HERE + LIST, { cache: 'no-store' });
  } catch {
    const old = await store.match(HERE + LIST);
    return old ? (await old.json()).files : null;
  }
  const l = r.ok && (await r.json().catch(() => null));
  if (l?.game !== GAME) return null;
  await store.put(HERE + LIST, new Response(JSON.stringify(l), { headers: { 'Content-Type': 'application/json' } }));
  return l.files;
}
async function get(path, files, request) {
  const version = files?.[path];
  if (!version) return fetch(request || HERE + path);
  const store = await caches.open(STORE),
    k = key(path, version),
    kept = await store.match(k);
  if (kept) return kept;
  const r = await fetch(HERE + path, { cache: 'no-store' });
  // A full disk is no reason to stop.
  if (r.ok) store.put(k, r.clone()).catch(() => {});
  return r;
}
// Fetches whatever is missing, one after another, and throws old versions away.
async function fill() {
  const files = await (list ||= learn());
  if (!files) return;
  const store = await caches.open(STORE),
    want = new Set(Object.keys(files).map((p) => key(p, files[p]))),
    have = new Set();
  for (const q of await store.keys())
    if (want.has(q.url)) have.add(q.url);
    else if (q.url !== HERE + LIST) await store.delete(q);
  for (const p in files) {
    if (have.has(key(p, files[p]))) continue;
    try {
      const r = await fetch(HERE + p, { cache: 'no-store' });
      if (r.ok) await store.put(key(p, files[p]), r);
    } catch {
      return; // the server is gone, or the disk is full
    }
  }
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => {
  if (e.data === 'fill') e.waitUntil(fill());
});
self.addEventListener('fetch', (e) => {
  const q = e.request,
    url = q.url.split(/[?#]/)[0];
  if (q.method !== 'GET' || !url.startsWith(HERE)) return;
  const path = decodeURIComponent(url.slice(HERE.length)) || 'index.html';
  if (q.mode === 'navigate') list = learn();
  e.respondWith(
    (list ||= learn()).then((files) =>
      path === LIST && files ? Response.json({ game: GAME, files }) : get(path, files, q),
    ),
  );
});
