/* Search across both languages. Every item is indexed in English and Bahasa Melayu,
   whichever language the app is showing. Related words come from content/words.txt.
   ScenseMe Identilyse uses this same file, unchanged: nothing here may depend on the page. words: [[word, related word, ...], ...]. */
const createSearch = words => {
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/₂/g, '2').replace(/₃/g, '3').replace(/₄/g, '4').replace(/₅/g, '5').replace(/[⁺⁻*]/g, '');
  const STOP = new Set('a an and are do does for how in is it of on or the to what which why with yang dan di ke dari daripada untuk apa apakah ialah adalah itu ini pada dengan can my i you your we be was were when where who bagaimana mengapa kenapa bila saya boleh ada yang tentang about'.split(' '));
  const groups = words.map(g => g.map(norm));
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let docs = [], vocab = new Map();
  const add = d => {
    d.nt = d.title.map(norm); d.nh = d.head.map(norm); d.nb = d.body.map(norm);
    const seen = new Set([...d.nt, ...d.nh, ...d.nb].flatMap(x => x.match(/[a-z]{3,}/g) || [])), first = new Set([...d.nt, ...d.nh].flatMap(x => x.match(/[a-z]{3,}/g) || []));
    for (const w of seen) vocab.set(w, (vocab.get(w) || 0) + (first.has(w) ? 2 : 1));
    pool = null;
    docs.push(d);
  };
  const wordRe = w => new RegExp('(^|[^a-z0-9])(' + esc(w) + (w.length < 4 ? '(?![a-z0-9])' : '[a-z]*') + ')');
  const exactRe = w => new RegExp('(^|[^a-z0-9])' + esc(w) + '(?![a-z0-9])');
  function related(w) {
    const out = new Set(), hit = x => x === w || (w.length >= 4 && (x.startsWith(w) || (x.length >= 4 && w.startsWith(x) && w.length - x.length <= 2)));
    for (const g of groups) if (g.some(hit)) g.forEach(x => x !== w && out.add(x));
    return [...out];
  }
  /* ---------- spelling ---------- */
  // Words that sound alike look alike here: ph and f, c and k, y and i, x and ks, one letter or two.
  const sound = w => w.replace(/ph/g, 'f').replace(/([rt])h/g, '$1').replace(/ch|ck|c|q/g, 'k').replace(/x/g, 'ks').replace(/y/g, 'i').replace(/z/g, 's').replace(/ae|oe/g, 'e').replace(/ou/g, 'o').replace(/(.)\1+/g, '$1');
  // How many slips turn a into b: a letter missing, added, wrong, or two letters swapped. Stops when it passes max.
  function slips(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    let pp = [], p = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1);
        if (c[j] < low) low = c[j];
      }
      if (low > max) return 9;
      pp = p; p = c;
    }
    return p[b.length];
  }
  // Every word worth offering, with how often it is used: words of the items, the related words and the titles of the posts.
  let pool = null, heads = null, rare = null;
  function wordList() {
    if (pool) return pool;
    const m = new Map(); for (const [w, n] of vocab) if (n > 1) m.set(w, n);
    for (const g of groups) for (const x of g) for (const w of x.split(/[^a-z]+/)) if (w.length > 2) m.set(w, (m.get(w) || 0) + 3);
    if (posts) for (const [w, n] of titleCount) if (w.length > 2 && /^[a-z]+$/.test(w) && (n > 1 || m.has(w))) m.set(w, (m.get(w) || 0) + n);
    pool = [...m].filter(([w]) => !STOP.has(w)).map(([w, n]) => ({w, n, s: sound(w)}));
    heads = new Set(); for (const w of [...vocab.keys(), ...m.keys(), ...(posts ? [...titleCount.keys(), ...idx.keys()] : [])]) for (let i = 4; i <= w.length; i++) heads.add(w.slice(0, i));
    return pool;
  }
  const uses = w => (vocab.get(w) || 0) + (posts ? (titleCount.get(w) || 0) + (idx.has(w) ? where(idx.get(w)).length : 0) : 0);
  // Known: some word begins with it, in the items or in the posts. Short words and numbers are left alone.
  const known = w => w.length < 4 || !/^[a-z]+$/.test(w) || STOP.has(w) || (wordList(), heads.has(w));
  const whole = w => !!vocab.get(w) || posts && (titleCount.has(w) || idx.has(w));
  function near(w, limit = w.length < 5 ? 1 : w.length < 12 ? 2 : 3) {
    const sw = sound(w); let list = [];
    const look = words => { for (const v of words) {
      const d = Math.min(slips(w, v.w, limit), slips(sw, v.s, limit - .5) + .5);
      if (d > limit) continue;
      // Among equals: the same first letter (or sound), then the commoner word.
      list.push({w: v.w, d, far: words === rare, rank: d - (v.s[0] === sw[0] ? .45 : 0) - Math.min(.4, Math.log10(v.n + 1) * .16)});
    } };
    look(wordList());
    // Nothing here: try the words inside the posts of the website, such as rafflesia.
    if (!list.length && posts) look(rare = rare || [...idx].filter(([k, c]) => c.length > 2 && /^[a-z]{4,}$/.test(k) && !STOP.has(k)).map(([k, c]) => ({w: k, n: where(c).length, s: sound(k)})));
    // One word may be missing its space: rootcap.
    for (let i = 3; i <= w.length - 3; i++) { const a = w.slice(0, i), b = w.slice(i); if (!STOP.has(a) && !STOP.has(b) && whole(a) && whole(b) && uses(a) > 4 && uses(b) > 4) list.push({w: a + ' ' + b, d: 1, rank: 1.2 - Math.min(.4, Math.log10(Math.min(uses(a), uses(b))) * .16)}); }
    list.sort((a, b) => a.rank - b.rank);
    const out = [];
    for (const x of list) { if (out.length > 2 || x.d > Math.max(1, list[0].d)) continue; if (!out.some(o => o.w.startsWith(x.w) || x.w.startsWith(o.w) || related(o.w).includes(x.w))) out.push(x); }
    return out;
  }
  /* Looks for typing mistakes in a search. Answers null, or {q: the search put right, others: up to three other readings, sure: whether q may be used at once}.
     Call it again once the list of posts is loaded: a word that only the website knows is a real word. */
  function spell(q) {
    const parts = norm(q).trim().split(/([^a-z0-9]+)/); let wrong = 0, sure = true; const choice = [];
    parts.forEach((w, i) => {
      if (i % 2 || !w) return;
      // Two words that should be one: photo synthesis.
      const next = parts[i + 2]; if (next && /^ +$/.test(parts[i + 1]) && w.length > 2 && next.length > 2 && !STOP.has(w) && !STOP.has(next) && uses(w + next) > 4 && !(known(w) && known(next) && docs.some(d => [0, 1].some(l => (d.nt[l] + ' ' + d.nb[l]).includes(w + ' ' + next))))) { parts[i] = w + next; parts[i + 1] = parts[i + 2] = ''; wrong++; return; }
      if (known(w)) {
        // A rare word one slip away from a very common one may be a mistake: ask, but change nothing.
        if (w.length > 4 && uses(w) < 3 && !related(w).length) { const c = near(w, 1).filter(x => x.w !== w && !x.w.startsWith(w) && uses(x.w) > 40)[0]; if (c && whole(w)) { choice.push([i, [c]]); wrong++; sure = false; } }
        return;
      }
      const c = near(w); if (!c.length) return;
      wrong++; choice.push([i, c]); if (c[0].d > (w.length > 7 && !c[0].far ? 2 : 1.5)) sure = false;
    });
    if (!wrong) return null;
    const say = pick => { const p = [...parts]; for (const [i, c] of choice) p[i] = (pick && pick[0] === i ? pick[1] : c[0]).w; return p.join('').replace(/\s+/g, ' ').trim(); };
    const first = say(), others = [...new Set(choice.flatMap(([i, c]) => c.slice(1).map(x => say([i, x]))))].filter(x => x !== first).slice(0, 3);
    return {q: first, others, sure};
  }
  function terms(q) {
    const n = norm(q).trim().replace(/\s+/g, ' ');
    // A known phrase such as "blossom-end rot" or "jalur caspary" stays whole.
    let rest = n; const t = [];
    const phrases = groups.flat().filter(x => /[ -]/.test(x)).sort((a, b) => b.length - a.length);
    for (const p of phrases) if (exactRe(p).test(rest)) { t.push(p); rest = rest.replace(exactRe(p), ' '); }
    const ws = rest.split(/[^a-z0-9-]+/).filter(Boolean), keep = ws.filter(w => !STOP.has(w));
    t.push(...(keep.length || t.length ? keep : ws));
    return {n, t: t.map(w => ({w, rel: related(w)}))};
  }
  function field(d, l, w) {
    if (exactRe(w).test(d.nt[l])) return 60; if (wordRe(w).test(d.nt[l])) return 45;
    if (exactRe(w).test(d.nh[l])) return 28; if (wordRe(w).test(d.nh[l])) return 20;
    if (exactRe(w).test(d.nb[l])) return 10; if (wordRe(w).test(d.nb[l])) return 7;
    return 0;
  }
  function run(q) {
    const {n, t} = terms(q); if (!t.length) return {list: [], rel: []};
    const used = new Set(), all = [];
    for (const d of docs) {
      let total = 0, matched = 0; const langs = [null, null];
      for (const {w, rel} of t) {
        let best = 0;
        for (const l of [0, 1]) {
          let s = field(d, l, w), by = s ? w : null;
          for (const r of rel) { const x = field(d, l, r) * .5; if (x > s) { s = x; by = by || r; } }
          if (s) { best = Math.max(best, s); (langs[l] = langs[l] || []).push(by); if (by !== w) used.add(by); }
        }
        if (best) { matched++; total += best; }
      }
      if (!matched) continue;
      if (t.length > 1 && n.length > 4) for (const l of [0, 1]) if (d.nt[l].includes(n)) total += 60; else if (d.nh[l].includes(n) || d.nb[l].includes(n)) total += 25;
      all.push({d, langs, score: total * (d.w || 1), matched});
    }
    const top = Math.max(0, ...all.map(x => x.matched));
    return {list: all.filter(x => x.matched === top).sort((a, b) => b.score - a.score), rel: [...used], partial: top < t.length};
  }
  /* A search with its spelling looked after. exact: search for just what was typed.
     fixed: the search that was really used, when it was put right. suggest: up to three other spellings to offer. */
  function search(q, exact) {
    const s = exact ? null : spell(q), r = run(q); let suggest = [];
    if (s && s.sure) { const f = run(s.q); return Object.assign(f, {fixed: s.q, suggest: s.others}); }
    if (s) suggest = [s.q, ...s.others].slice(0, 3);
    return Object.assign(r, {suggest});
  }
  /* Every post on scenseme.com. site.js (made by siteindex.py) is loaded only when somebody searches. */
  const SIGNS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:;<=>?@[]^_`{|}~';
  const LESSON = /\bSPM\b|\bVideo \d|\d+ (of|daripada) \d+|\bLesson|\bPelajaran\b|Tingkatan \d|Story \d|Photosynth|Fotosinte|Calvin|Mineral Nutr|Nutrisi Mineral|Plant Physiology|Fisiologi Tumbuhan|Crop Physiology|LI-?\d{3}/i;
  let posts = null, idx, inTitles, titleCount;
  function load(data) {
    idx = new Map(); let last = '';
    for (const x of data.words.trim().split(' ')) { const m = /^(\d)([a-z]*)/.exec(x); last = last.slice(0, +m[1]) + m[2]; idx.set(last, x.slice(m[0].length)); }
    posts = data.posts.map(([ms, slug, title, twin]) => ({ms, slug, title, twin, n: norm(title), lesson: LESSON.test(title) && !/^(Chapter|Bab) \d/i.test(title), w: /^(Chapter|Bab) \d/i.test(title) ? .6 : LESSON.test(title) ? 1.8 : 1}));
    titleCount = new Map(); for (const p of posts) for (const w of new Set(p.n.match(/[a-z0-9]+/g) || [])) titleCount.set(w, (titleCount.get(w) || 0) + 1);
    inTitles = new Set(titleCount.keys()); pool = null;
  }
  function where(code) {
    const out = []; let at = 0;
    for (let i = 0; i < code.length; i++) { const a = SIGNS.indexOf(code[i]); at += a < 35 ? a : 35 + (a - 35) * SIGNS.length + SIGNS.indexOf(code[++i]); out.push(at); }
    return out;
  }
  // Words found in very many posts are kept out of the index, so only titles count for them.
  const common = w => /^[a-z]{3,}$/.test(w) && !idx.has(w) && inTitles.has(w);
  function bodies(w, exact) {
    const out = new Set();
    if (exact) { if (idx.has(w)) where(idx.get(w)).forEach(i => out.add(i)); }
    else if (w.length > 3) for (const [k, v] of idx) if (k.startsWith(w)) where(v).forEach(i => out.add(i));
    return out;
  }
  function scores(w) {
    const out = new Map(), up = (i, s) => { if (s > (out.get(i) || 0)) out.set(i, s); }, ex = exactRe(w), be = wordRe(w), ws = w.split(/[^a-z0-9]+/).filter(Boolean);
    posts.forEach((p, i) => { if (ex.test(p.n)) up(i, 60); else if (be.test(p.n)) up(i, 45); });
    if (ws.length > 1) { const sets = ws.filter(x => !common(x)).map(x => bodies(x, true)); if (sets.length) for (const i of sets[0]) if (sets.every(s => s.has(i))) up(i, sets.length > 1 ? 9 : 4); }
    else { for (const i of bodies(w, true)) up(i, 12); for (const i of bodies(w)) up(i, 8); }
    return out;
  }
  // skip: addresses already offered as lessons inside the app. lang: 1 shows the Bahasa Melayu twin where there is one.
  function siteRun(q, lang, skip) {
    const {n, t} = terms(q), all = new Map(); let must = 0;
    for (const {w, rel} of t) {
      const s = scores(w); for (const r of rel) for (const [i, x] of scores(r)) if (x / 2 > (s.get(i) || 0)) s.set(i, x / 2);
      if (!s.size) continue;
      if (t.length === 1 || !common(w)) must++;
      const pair = new Map(); for (const [i, x] of s) { const k = posts[i].twin < 0 ? i : Math.min(i, posts[i].twin); pair.set(k, Math.max(x, pair.get(k) || 0)); }
      for (const [k, x] of pair) { const a = all.get(k) || {score: 0, matched: 0}; a.score += x; if (t.length === 1 || !common(w)) a.matched++; all.set(k, a); }
    }
    const list = [];
    for (const [k, a] of all) {
      const two = [posts[k], posts[posts[k].twin]].filter(Boolean); if (two.some(p => skip.has(p.slug)) || !two[0].title) continue;
      const p = two.find(x => x.ms === lang) || two[0]; if (t.length > 1 && two.some(x => x.n.includes(n))) a.score += 60;
      // The language on screen goes a little ahead of the other.
      list.push({p, score: a.score * Math.max(...two.map(x => x.w)) * (p.ms === lang ? 1.15 : 1), matched: a.matched});
    }
    const top = Math.max(0, ...list.map(x => x.matched));
    return list.filter(x => x.matched === top).sort((a, b) => b.score - a.score).map(x => x.p);
  }
  const site = {load, ready: () => !!posts, find: siteRun};
  // First sentence that holds one of the words, cut to a readable length.
  function snippet(d, l, ws) {
    for (const src of [d.head[l], d.body[l]]) for (const s of src.split(/(?<=[.!?])\s+/)) if (ws.some(w => wordRe(w).test(norm(s)))) {
      if (s.length < 170) return s;
      const i = Math.max(0, norm(s).search(wordRe(ws.find(w => wordRe(w).test(norm(s))))) - 60), a = i ? s.indexOf(' ', i) + 1 : 0;
      return (a ? '… ' : '') + s.slice(a, a + 160).replace(/\s\S*$/, '') + ' …';
    }
    return d.title[l];
  }
  return {add, search, spell, site, snippet, norm, wordRe, docs: () => docs, reset() { docs = []; vocab = new Map(); pool = null; }};
};
export { createSearch };
