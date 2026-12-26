/* ScenseMe falling leaves, petals and snow for scenseme.com: the ScenseMe app's own breeze (app.scenseme.com). Licence CC BY 4.0.
   Runs for the first 10 seconds, then only while someone scrolls, taps or types. Not on articles (/post/), never over adverts, and any error only switches it off. */
(() => { if (window.scensemeWind) return; window.scensemeWind = 1;
let CANVAS, dead = false;
const safe = f => function (...a) { if (dead) return; try { return f.apply(this, a); } catch { dead = true; if (CANVAS) CANVAS.remove(); } };
const start = safe(() => {
const addEventListener = (n, f, o) => window.addEventListener(n, safe(f), o), requestAnimationFrame = f => window.requestAnimationFrame(safe(f));
CANVAS = document.createElement('canvas'); CANVAS.setAttribute('aria-hidden', 'true');
CANVAS.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;margin:0;padding:0;border:0;background:none;z-index:2147482000;pointer-events:none;transition:opacity 1s;display:none';
document.body.append(CANVAS);
// Adverts load late and move with the page: look for them in every frame and wipe their places, with a margin of 12 px.
const ADS = 'ins.adsbygoogle,iframe[src*="googlesyndication.com"],iframe[src*="doubleclick.net"],[id^="google_ads"]';
const adverts = x => { const o = CANVAS.getBoundingClientRect(), k = innerWidth / (o.width || innerWidth), q = innerHeight / (o.height || innerHeight);
  for (const e of document.querySelectorAll(ADS)) { const r = e.getBoundingClientRect(); if (r.width && r.height) x.clearRect((r.left - o.left - 12) * k, (r.top - o.top - 12) * q, (r.width + 24) * k, (r.height + 24) * q); } };
const BITS = {maple: ['M0.4 6.6L3 7.4L7.8 8.2L6.2 5.7L11.2 2.3L9.5 1.1L11.6 -3.6L8.5 -3L7.5 -4.4L3.8 -0.8L4.9 -6.2L2.8 -5.6L0 -11.1L-2.8 -5.6L-4.9 -6.2L-3.8 -0.8L-7.5 -4.4L-8.5 -3L-11.6 -3.6L-9.5 1.1L-11.2 2.3L-6.2 5.7L-7.8 8.2L-3 7.4L-0.4 6.6Z', 'M0 6.5V-8M0 6.5L8.2-2M0 6.5L-8.2-2'], oak: ['M0 12.7C1.7 11 4 10.2 3.4 8.1C3.1 6.8 6.2 6.4 6.2 4C6.2 2.3 4.5 2.3 5 1.1C5.8-.5 8.6-.1 8.2-3C8-5 5.8-4.6 5.8-5.9C6.6-7.9 6.2-10.4 3.7-10.8C2.5-13.3-2.5-13.3-3.7-10.8C-6.2-10.4-6.6-7.9-5.8-5.9C-5.8-4.6-8-5-8.2-3C-8.6-.1-5.8-.5-5 1.1C-4.5 2.3-6.2 2.3-6.2 4C-6.2 6.4-3.1 6.8-3.4 8.1C-4 10.2-1.7 11 0 12.7Z', 'M0 11V-9M0 6L4 3.5M0 6L-4 3.5M0 0L5.5-3M0 0L-5.5-3'], sakura: ['M0 9C-8 4-7-5-2.5-8L0-5.5L2.5-8C7-5 8 4 0 9Z', ''], flame: ['M-1 12C-1 7-9 3-8-4C-7-10-3-12 0-12C3-12 7-10 8-4C9 3 1 7 1 12Z', 'M0 7V-7M-1 4L-4-6M1 4L4-6'], leaflet: ['M0 11C-5 5-5-5 0-11C5-5 5 5 0 11Z', 'M0 11V-8']};
const Wind = (() => {
  const c = CANVAS, x = c.getContext('2d'), R = (a, b) => a + Math.random() * (b - a);
  const ORANGE = ['flame', ['#f26126', '#f58a1f', '#e84e1b']], GREEN = ['leaf', ['#5a9e33', '#3f7a22', '#86b84a']], OAK = ['oak', ['#5a9e33', '#3f7a22', '#86b84a']], GOLD = ['leaf', ['#f2a71b', '#e07a1f', '#f4c542']];
  const COL = {
    mixed: [ORANGE, GOLD, ['sakura', ['#f7a8c0', '#f48fb1', '#fad3df']], ['maple', ['#e07a1f', '#f2b632', '#c9401a']], GREEN],
    sakura: [['sakura', ['#f7a8c0', '#ffffff', '#f48fb1', '#fad3df', '#fbc4b0']], ['sakura', ['#fad3df', '#f7a8c0']]],
    summer: [OAK, ['fluff', ['#ffffff', '#f1efe2']], OAK, ['sakura', ['#ffe05c', '#fbd34d']]],
    snow: [['snow', ['#ffffff', '#e3f0fa', '#cfe3f1']]], green: [GREEN, ['leaf', ['#2f7a38', '#7fc04c', '#4d8f2b']]], straw: [['straw', ['#d9ab4a', '#c9962a', '#e6c26a']]],
    sand: [['sand', ['#d9ab6a', '#ecc98f', '#c79a55']]], fluff: [['fluff', ['#ffffff', '#eef3f6']], ['snow', ['#ffffff', '#e3f0fa']]],
    autumn: [['maple', ['#d9661f', '#efa22c', '#b93a1a', '#f4c542']], ['maple', ['#e8892a', '#a8431c', '#d9b13a']]]};
  let kindOf = '', bits = [], puffs = [], id = 0, last = 0, t = 0, w = 0, h = 0, n = 0, next = 3, blow = 0;
  let until = performance.now() + 1e4, resting = false, gusted = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); };
  const born = first => { const [f, cs] = COL[kindOf][n % COL[kindOf].length], c = cs[Math.floor(n++ / COL[kindOf].length) % cs.length];
    return {f, c, x: R(-w * .35, w), y: first ? R(-h * .6, h * .9) : R(-90, -20), s: R(.8, 1.3), v: R(24, 48), a: R(0, 6.3), r: R(-1.1, 1.1), p: R(0, 6.3)}; };
  const PATHS = Object.fromEntries(Object.entries(BITS).map(([k, v]) => [k, v.map(d => new Path2D(d))]));
  const traced = (k, vein) => { x.fill(PATHS[k][0]); x.strokeStyle = vein; x.lineWidth = 1; x.stroke(PATHS[k][1]); if (k !== 'flame') { x.strokeStyle = x.fillStyle; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, k === 'oak' ? 11 : 6); x.lineTo(.6, 14); x.stroke(); } };
  const SHAPE = {
    sakura() { x.beginPath(); x.moveTo(0, 9); x.bezierCurveTo(-8, 4, -7, -5, -2.500, -8); x.lineTo(0, -5.500); x.lineTo(2.500, -8); x.bezierCurveTo(7, -5, 8, 4, 0, 9); x.fill(); },
    maple() { traced('maple', 'rgba(255,240,200,.75)'); }, oak() { traced('oak', 'rgba(255,255,255,.55)'); }, flame() { traced('flame', '#ffd34d'); },
    snow() { x.strokeStyle = '#9dc3de'; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); x.moveTo(0, 0); x.lineTo(9 * c, 9 * s); x.moveTo(5.5 * c, 5.5 * s); x.lineTo(8 * Math.cos(a + .42), 8 * Math.sin(a + .42)); x.moveTo(5.5 * c, 5.5 * s); x.lineTo(8 * Math.cos(a - .42), 8 * Math.sin(a - .42)); } x.stroke(); },
    fluff() { x.strokeStyle = '#a9b3a0'; x.lineWidth = 1.1; x.beginPath(); for (let i = -3; i <= 3; i++) { x.moveTo(0, 2); x.lineTo(i * 3, -8 + Math.abs(i)); } x.moveTo(0, 2); x.lineTo(0, 9); x.stroke(); for (let i = -3; i <= 3; i++) { x.beginPath(); x.arc(i * 3, -8 + Math.abs(i), 1.7, 0, 7); x.fill(); x.stroke(); } },
    straw() { x.strokeStyle = x.fillStyle; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(-10, 3); x.quadraticCurveTo(0, -5, 10, 1); x.stroke(); },
    sand() { x.beginPath(); x.arc(0, 0, 2.6, 0, 7); x.arc(9, 4, 1.7, 0, 7); x.arc(-7, 5, 1.4, 0, 7); x.fill(); },
    leaf() { x.beginPath(); x.moveTo(0, -12); x.bezierCurveTo(8, -5, 7, 5, 0, 10); x.bezierCurveTo(-7, 5, -8, -5, 0, -12); x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -9); x.lineTo(0, 9); x.stroke(); x.strokeStyle = x.fillStyle; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 9); x.lineTo(1, 14); x.stroke(); }};
  const CURL = Array.from({length: 61}, (_, i) => { const u = i / 60; if (u < .62) { const q = u / .62; return [q * 230, 9 * Math.sin(q * 5)]; } const q = (u - .62) / .38, a = Math.PI / 2 - q * 5.4, d = 26 * (1 - q * .62); return [230 + d * Math.cos(a) + q * 6, 9 * Math.sin(5) - 26 + d * Math.sin(a)]; });
  const breeze = p => { const e = p.k * 1.5, from = Math.max(0, Math.floor((e - .5) * 60)), to = Math.min(60, Math.floor(e * 60)); if (to - from < 2) return;
    x.save(); x.translate(p.x + p.k * 150, p.y); x.scale(p.s, p.s); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [lw, c] of [[5, 'rgba(255,255,255,.75)'], [2.4, 'rgba(120,165,150,.6)']]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); for (let i = from; i <= to; i++) i === from ? x.moveTo(...CURL[i]) : x.lineTo(...CURL[i]); x.stroke(); }
    x.restore(); };
  const whoosh = () => { blow = 1; gusted = performance.now(); next = t + R(8, 12); const m = w < 760 ? 3 : 6; puffs = Array.from({length: m}, (_, i) => ({x: R(-.05, .75) * w, y: (.22 + .7 * (i + R(.1, .9)) / m) * h, s: R(.7, 1.25) * (w < 760 ? .7 : 1), k: -R(0, .45)})); };
  const rest = on => { resting = on; c.style.opacity = on ? 0 : 1; };
  const run = () => { last = performance.now(); id = requestAnimationFrame(step); };
  const wake = () => { const now = performance.now(); until = Math.max(until, now + 5e3); if (!kindOf) return;
    if (resting) { rest(false); if (now - gusted > 8e3) next = Math.min(next, t + 1.5); } if (!id) run(); };
  for (const e of ['scroll', 'wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown']) addEventListener(e, wake, {passive: true});
  const step = now => {
    if (now > until && !resting) rest(true);
    if (now > until + 1200) { id = 0; return; } // faded out: stop drawing
    const dt = Math.min((now - last) / 1000, .05); last = now; t += dt;
    if (t > next) whoosh();
    blow = Math.max(0, blow - dt / 2.8); const push = Math.sin(Math.PI * Math.min(1, 1 - blow)) * (blow > 0 ? 1 : 0); // rises, then dies away
    const gust = 20 + 12 * Math.sin(t * .5) + 330 * push;
    x.clearRect(0, 0, w, h);
    puffs = puffs.filter(p => (p.k += dt / 1.9) < 1); puffs.forEach(p => p.k > 0 && breeze(p));
    bits.forEach((b, i) => {
      b.y += (b.v + push * 95 * Math.sin(t * 3.2 + b.p)) * dt; b.x += (gust * b.s + 14 * Math.sin(t * 1.300 + b.p)) * dt; b.a += b.r * (1 + push * 4) * dt;
      if (b.y > h + 20 || b.x > w + 30) { bits[i] = born(false); if (push > .1) Object.assign(bits[i], {x: R(-60, -20), y: R(0, h * .8)}); }
      x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.scale(b.s, b.s * (.45 + .55 * Math.abs(Math.cos(t * 1.100 + b.p)))); x.fillStyle = b.c; SHAPE[b.f](); x.restore();
    });
    adverts(x);
    id = requestAnimationFrame(step);
  };
  addEventListener('resize', () => { if (kindOf) size(); });
  return k => {
    if (k === kindOf) { if (k) wake(); return; } cancelAnimationFrame(id); id = 0; kindOf = k; c.style.display = k ? 'block' : 'none'; if (!k) return;
    size(); bits = Array.from({length: w < 760 ? 7 : 17}, () => born(true)); puffs = []; blow = 0; next = t + 2; rest(false); wake();
  };
})();
const KINDS = {"mixed": "mixed", "spring": "sakura", "summer": "summer", "autumn": "autumn", "winter": "snow", "rainforest": "green", "savanna": "straw", "desert": "sand", "tundra": "fluff"}, KEY = 'scenseme-garden', APP = 'https://app.scenseme.com', calm = matchMedia('(prefers-reduced-motion:reduce)');
const good = d => d && Object.hasOwn(KINDS, d.garden) && [true, false, null, undefined].includes(d.still);
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return good(d) ? {garden: d.garden, still: d.still ?? null} : null; } catch { return null; } };
let choice = load();
const draw = () => { if (!CANVAS.isConnected) document.body.append(CANVAS);
  Wind(location.pathname.includes('/post/') || (choice?.still ?? calm.matches) ? '' : KINDS[choice?.garden || 'mixed']); };
const send = w => { if (choice && w) w.postMessage({type: KEY, ...choice}, APP); };
const share = () => document.querySelectorAll(`iframe[src^="${APP}/site/"]`).forEach(f => send(f.contentWindow));
addEventListener('message', e => { const d = e.data; if (e.origin !== APP || !d) return;
  if (d.type === KEY + '-ready') return send(e.source);
  if (d.type !== KEY || !good(d)) return; choice = {garden: d.garden, still: d.still ?? null};
  try { localStorage.setItem(KEY, JSON.stringify(choice)); } catch { } share(); draw(); });
addEventListener('storage', e => { if (e.key === KEY) { choice = load(); share(); draw(); } });
calm.addEventListener('change', safe(draw));
// Wix changes page without loading it again: its own call always comes first and keeps its result.
let path = location.pathname; const moved = safe(() => { if (path !== location.pathname) { path = location.pathname; draw(); } });
for (const n of ['pushState', 'replaceState']) { const f = history[n]; history[n] = function () { const r = f.apply(this, arguments); moved(); return r; }; }
addEventListener('popstate', moved);
share(); draw(); });
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
