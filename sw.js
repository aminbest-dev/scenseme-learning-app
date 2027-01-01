// Keeps a copy of what has been opened, so the app still opens without internet. Online, the newest version always comes first.
const BOX = 'scenseme-1';
const page = new URL('./', location).href;
const bare = u => u.split(/[?#]/)[0];
self.addEventListener('install', e => e.waitUntil((async () => {
  const box = await caches.open(BOX), r = await fetch(page, {cache: 'no-cache'});
  if (!r.ok) throw new Error('page ' + r.status);
  const html = await r.clone().text();
  await box.put(page, r);
  const parts = [...html.matchAll(/(?:src|href)="((?!https?:|#|mailto:)[^"]+\.(?:js|css|webp|svg|png)(?:\?[^"]*)?)"/g)].map(m => m[1]);
  await Promise.allSettled([...new Set(parts), 'fonts/inter-latin-wght-normal.woff2', 'fonts/lora-latin-wght-normal.woff2', 'app.webmanifest'].map(p => box.add(p)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Only our own older copies: Identilyse (identilyse/) keeps its own at this address.
  for (const k of await caches.keys()) if (k.startsWith('scenseme-') && k !== BOX) await caches.delete(k);
  await self.clients.claim();
})()));
const keep = async (key, r) => {
  const box = await caches.open(BOX);
  // An older copy of the same file (another ?v= stamp) goes.
  if (key.includes('?v=')) for (const k of await box.keys()) if (bare(k.url) === bare(key) && k.url !== key) await box.delete(k);
  await box.put(key, r);
};
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/version.txt') || u.href.startsWith(page + 'identilyse/') || q.headers.has('range')) return;
  const key = q.mode === 'navigate' ? (bare(q.url) === page ? page : q.url) : q.url;
  e.respondWith((async () => {
    const box = await caches.open(BOX);
    if (u.searchParams.has('v') && q.cache !== 'reload') { const had = await box.match(key); if (had) return had; }
    try {
      const r = await fetch(q);
      if (r.ok) e.waitUntil(keep(key, r.clone()));
      return r;
    } catch (err) {
      const had = await box.match(key) || (q.mode === 'navigate' && await box.match(page));
      if (had) return had;
      throw err;
    }
  })());
});
