// Keeps a copy of Identilyse, so that it opens without internet. The page itself is always asked for first, so a new version comes at once.
const BOX = 'identilyse-2f91b9460f', FIRST = ["app.75b44a419a.js", "app.7a06a112c9.css", "app.webmanifest", "img/cards.json", "data/lessons.json", "data/site.json", "fonts/inter-latin-wght-normal.woff2", "fonts/lora-latin-wght-italic.woff2", "fonts/lora-latin-wght-normal.woff2", "img/flag_my.svg", "img/flag_uk.svg", "img/icon-192.png", "img/logo_i.webp", "img/logo_p.webp", "img/logo_s.webp", "img/logo_t.webp", "img/t_canopy.webp", "img/t_colour.webp", "img/t_count.webp", "img/t_fruits.webp", "img/t_leaf.webp", "img/t_measure.webp", "img/t_panicle.webp", "img/t_petals.webp", "img/t_plants.webp", "img/t_readings.webp", "img/t_roots.webp", "img/t_shape.webp", "img/t_stomata.webp", "img/t_tree.webp"];
const home = new URL('./', location).href, bare = u => u.split(/[?#]/)[0];
self.addEventListener('install', e => e.waitUntil((async () => {
  const box = await caches.open(BOX);
  const r = await fetch(home, { cache: 'no-cache' }); if (!r.ok) throw new Error('page ' + r.status);
  await box.put(home, r);
  for (const f of FIRST) await box.add(f).catch(() => {}); // one after another: gentle on a slow line
  await self.skipWaiting();
})()));
// Only our own older copies go. The learning app at the same address keeps its own.
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('identilyse-') && k !== BOX) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(home) || q.headers.has('range')) return;
  const page = q.mode === 'navigate' && bare(q.url) === home;
  e.respondWith((async () => {
    const box = await caches.open(BOX), key = page ? home : q.url, had = await box.match(key);
    if (had && !page) return had; // every other file has its version in its address, or in BOX
    try {
      const r = await fetch(page ? new Request(home, { cache: 'no-cache' }) : q);
      if (r.ok) e.waitUntil(box.put(key, r.clone()));
      return r;
    } catch (err) { if (had) return had; throw err; }
  })());
});
