{
// A browser can keep an old page after an update. Compare its version with the live one, and refresh it once.
const fresh = async () => { if (!location.hostname.endsWith('scenseme.com')) return; try {
  const r = await fetch('version.txt', {cache: 'no-store'}), v = r.ok ? (await r.text()).trim() : '';
  if (!/^[0-9a-f]{12}$/.test(v) || v === document.querySelector('meta[name=version]')?.content || sessionStorage.getItem('fresh') === v) return;
  sessionStorage.setItem('fresh', v);
  await fetch(location.pathname, {cache: 'reload'}); location.reload(); } catch { } };
fresh();
// Back to a tab left open: check again, but never in the middle of a lesson, quiz or search.
// Folded lists: remember which are open, and keep only one open in each list, without losing the place on the screen.
document.addEventListener('toggle', e => { const d = e.target, k = d.dataset && d.dataset.fold; if (!k || !d.isConnected) return; openFolds.set(k, d.open); if (!d.open) return;
  const others = [...d.parentElement.children].filter(o => o !== d && o.dataset.fold && o.open); others.forEach(o => { o.open = false; });
  const gap = document.querySelector('.top').getBoundingClientRect().bottom + 10, y = d.getBoundingClientRect().top; if (others.length && y < gap) scrollBy(0, y - gap); }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.classList.contains('garden')) fresh(); });
var Search = createSearch(DATA.words); // var: searchindex.js reads it from outside this block
const SITE = 'https://www.scenseme.com', CAT = SITE + '/posts/categories/';
// Lessons play inside the app once it is served from scenseme.com; the private preview cannot show YouTube frames.
const CAN_EMBED = /(^|\.)scenseme\.com$/.test(location.hostname);
const DAY = 864e5, WEEK = 7 * DAY, KEY = 'scenseme-app-v1';
const $ = s => document.querySelector(s), main = $('#main');

/* ---------- saved progress (this browser only) ---------- */
const blank = () => ({lang: null, level: 0, watched: {}, best: {}, missed: {}, seen: {}, lastReview: 0, cur: null, garden: ''});
let S = blank(), canSave = true;
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); canSave = true; } catch { canSave = false; } };
save();
if (S.lang === null) S.lang = /^ms\b/i.test(navigator.language || '') ? 1 : 0;

/* ---------- text helpers ---------- */
const L = p => p[S.lang];
const T = (en, bm) => S.lang ? bm : en;
const LATIN = /\b(Artocarpus integer|Hibiscus cannabinus|Lansium domesticum|Etlingera elatior|Perilla|Clitoria ternatea|Lilium longiflorum|Vanilla planifolia|Elaeidobius kamerunicus|Rhynchophorus ferrugineus|Oryctes rhinoceros|Sitophilus oryzae|Impatiens balsamina|Torenia|Passiflora edulis|Sesamum indicum|Momordica charantia|Annona muricata|Polygonum|Rhizophora apiculata|Syzygium samarangense|Luffa acutangula|Nypa fruticans|Daucus carota|Pachyrhizus erosus|Coleus scutellarioides|Vitis vinifera|Fragaria × ananassa|Metroxylon sagu|Piper nigrum|Cucumis sativus|Ipomoea aquatica|Citrus aurantiifolia|Arabidopsis(?: thaliana)?|Escherichia coli|Nicotiana tabacum|Cucurbita moschata|Saccharum officinarum|Sorghum bicolor|Setaria sphacelata|Megathyrsus maximus|Suaeda aralocaspica|Bienertia|Cymbopogon citratus|Cenchrus purpureus|Miscanthus|Ananas comosus|Kalanchoe pinnata|Selenicereus undatus|Aloe vera|Mesembryanthemum crystallinum|Clusia|Opuntia (?:stricta|ficus-indica)|Garcinia mangostana|Zingiber officinale|Amaranthus tricolor|Psophocarpus tetragonolobus|Nepenthes (?:ampullaria|lowii)|Dendrophthoe pentandra|Cuscuta|Lactuca sativa|Parkia speciosa|Bambusa vulgaris|Manilkara zapota|Phaseolus vulgaris|Arachis hypogaea|Solanum (?:lycopersicum|melongena)|Citrus maxima|Brassica oleracea|Cocos nucifera|Centella asiatica|Melaleuca cajuputi|Allium cepa|Rubroshorea leprosula|Curcuma longa|Lagenaria siceraria|Chrysopogon zizanioides|Phyllanthus rufuschaneyi|Dracaena|Aloe|Agave|Chlorella|Alternanthera s(?:issoo|essilis)|Abelmoschus esculentus|Oryza sativa|Nephelium lappaceum|Vigna radiata|Colocasia esculenta|Artocarpus heterophyllus|Coffea arabica|Durio zibethinus|Carica papaya|Mangifera indica|Solanum tuberosum|Glycine max|Brassica rapa|Ipomoea batatas|Musa)\b/g;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const sci = s => esc(s).replace(/\*(.+?)\*/g, '<i>$1</i>').replace(LATIN, '<i>$1</i>');
const date = t => new Date(t).toLocaleDateString(S.lang ? 'ms-MY' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
// "Ask a question": opens an email to us with the lesson named, and shows the address for anyone whose device has no email app.
const MAIL = 'scenseme@gmail.com';
const ask = id => { const strip = h => h.replace(/<[^>]+>/g, ''), l = id && LES[id];
  const about = l ? `${strip(L(l.t))} (${strip(L(SERIES[seriesOf(id)].t))}, ${L(short(id))})` : '';
  const subject = T('Question from the ScenseMe app', 'Soalan daripada aplikasi ScenseMe') + (about && ': ' + about);
  const body = (about ? T('Lesson: ', 'Pelajaran: ') + about + '\r\n\r\n' : '') + T('My question:', 'Soalan saya:') + '\r\n';
  return `<div class="ask"><a class="btn line" href="mailto:${MAIL}?subject=${encodeURIComponent(subject)}&amp;body=${encodeURIComponent(body)}">${T('Ask a question', 'Tanya soalan')}</a><small>${T('by email to', 'melalui e-mel kepada')} <span>${MAIL}</span></small></div>`; };
const out = (href, text, cls = '') => `<a ${cls && `class="${cls}"`} href="${href}" target="_blank" rel="noopener">${text}</a>`;
// The ScenseMe and Dr Nazmin pages elsewhere, in the order of scenseme.com. Icon outlines: Simple Icons (CC0).
const SOCIAL = [
  ['YouTube', 'https://www.youtube.com/channel/UCJDW6z7onojmnRWqhu41SUA', 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'],
  ['Instagram', 'https://www.instagram.com/scense_me/', 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077'],
  ['TikTok', 'https://www.tiktok.com/@scense_me', 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'],
  ['Threads', 'https://www.threads.com/@scense_me', 'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z'],
  ['Facebook', 'https://www.facebook.com/profile.php?id=61575265770298', 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z'],
  ['X', 'https://x.com/MeScense', 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'],
  ['Pinterest', 'https://www.pinterest.com/scense_me/', 'M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z'],
  ['Quora', 'https://www.quora.com/profile/Amin-Yaapar-1', 'M7.3799.9483A11.9628 11.9628 0 0 1 21.248 19.5397l2.4096 2.4225c.7322.7362.21 1.9905-.8272 1.9905l-10.7105.01a12.52 12.52 0 0 1-.304 0h-.02A11.9628 11.9628 0 0 1 7.3818.9503Zm7.3217 4.428a7.1717 7.1717 0 1 0-5.4873 13.2512 7.1717 7.1717 0 0 0 5.4883-13.2511Z'],
  ['LinkedIn', 'https://www.linkedin.com/in/nazmin-yaapar-83b91036/', 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'],
  ['ResearchGate', 'https://www.researchgate.net/profile/Nazmin-Yaapar', 'M19.586 0c-.818 0-1.508.19-2.073.565-.563.377-.97.936-1.213 1.68a3.193 3.193 0 0 0-.112.437 8.365 8.365 0 0 0-.078.53 9 9 0 0 0-.05.727c-.01.282-.013.621-.013 1.016a31.121 31.123 0 0 0 .014 1.017 9 9 0 0 0 .05.727 7.946 7.946 0 0 0 .077.53h-.005a3.334 3.334 0 0 0 .113.438c.245.743.65 1.303 1.214 1.68.565.376 1.256.564 2.075.564.8 0 1.536-.213 2.105-.603.57-.39.94-.916 1.175-1.65.076-.235.135-.558.177-.93a10.9 10.9 0 0 0 .043-1.207v-.82c0-.095-.047-.142-.14-.142h-3.064c-.094 0-.14.047-.14.141v.956c0 .094.046.14.14.14h1.666c.056 0 .084.03.084.086 0 .36 0 .62-.036.865-.038.244-.1.447-.147.606-.108.385-.348.664-.638.876-.29.212-.738.35-1.227.35-.545 0-.901-.15-1.21-.353-.306-.203-.517-.454-.67-.915a3.136 3.136 0 0 1-.147-.762 17.366 17.367 0 0 1-.034-.656c-.01-.26-.014-.572-.014-.939a26.401 26.403 0 0 1 .014-.938 15.821 15.822 0 0 1 .035-.656 3.19 3.19 0 0 1 .148-.76 1.89 1.89 0 0 1 .742-1.01c.344-.244.593-.352 1.137-.352.508 0 .815.096 1.144.303.33.207.528.492.764.925.047.094.111.118.198.07l1.044-.43c.075-.048.09-.115.042-.199a3.549 3.549 0 0 0-.466-.742 3 3 0 0 0-.679-.607 3.313 3.313 0 0 0-.903-.41A4.068 4.068 0 0 0 19.586 0zM8.217 5.836c-1.69 0-3.036.086-4.297.086-1.146 0-2.291 0-3.007-.029v.831l1.088.2c.744.144 1.174.488 1.174 2.264v11.288c0 1.777-.43 2.12-1.174 2.263l-1.088.2v.832c.773-.029 2.12-.086 3.465-.086 1.29 0 2.951.057 3.667.086v-.831l-1.49-.2c-.773-.115-1.174-.487-1.174-2.264v-4.784c.688.057 1.29.057 2.206.057 1.748 3.123 3.41 5.472 4.355 6.56.86 1.032 2.177 1.691 3.839 1.691.487 0 1.003-.086 1.318-.23v-.744c-1.031 0-2.063-.716-2.808-1.518-1.26-1.376-2.95-3.582-4.355-6.074 2.32-.545 4.04-2.722 4.04-4.9 0-3.208-2.492-4.698-5.758-4.698zm-.515 1.29c2.406 0 3.839 1.26 3.839 3.552 0 2.263-1.547 3.782-4.097 3.782-.974 0-1.404-.03-2.063-.086v-7.19c.66-.059 1.547-.059 2.32-.059z'],
];
const social = () => `<ul class="social" aria-label="${T('Social media', 'Media sosial')}">${SOCIAL.map(([n, u, d]) => `<li><a href="${u}" target="_blank" rel="noopener" aria-label="${n}" title="${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></a></li>`).join('')}</ul>`;

/* ---------- content ---------- */
const LV = [null,
  {t: ['School students', 'Pelajar sekolah'], d: ['Form 1 to 3 and SPM', 'Tingkatan 1 hingga 3 dan SPM'], img: 'g_kertas', cap: ['Bougainvillea', 'Bunga kertas'],
    h: ['SPM, one short video at a time', 'SPM, satu video pendek pada satu masa']},
  {t: ['Pre-university students', 'Pelajar prauniversiti'], d: ['STPM, A-Level, matriculation, foundation (Asasi) and IB Diploma', 'STPM, A-Level, matrikulasi, asasi dan Diploma IB'], img: 'g_embun', cap: ['Cape sundew', 'Embun matahari'],
    h: ['Go deeper into how plants work', 'Dalami cara tumbuhan berfungsi']},
  {t: ['University students and researchers', 'Pelajar universiti dan penyelidik'], d: ['Bachelor, master, PhD and postdoctoral', 'Ijazah sarjana muda, sarjana, PhD dan pascakedoktoran'], img: 'g_pala', cap: ['Nutmeg', 'Pala'],
    h: ['Plant physiology, series by series', 'Fisiologi tumbuhan, siri demi siri']},
  {t: ['Gardeners, plant lovers and the public', 'Pekebun, pencinta tumbuhan dan orang awam'], d: ['For anyone who enjoys plants', 'Untuk sesiapa yang meminati tumbuhan'], img: 'g_harimau', cap: ['Tiger orchid', 'Orkid harimau'],
    h: ['Get to know the plants around you', 'Kenali tumbuhan di sekeliling anda']}];
const openFolds = new Map(); // which folded lists are open
// Every SPM video that has a lesson, in order: a new one needs no change here.
const spmIds = p => DATA.lessons.map(l => l.id).filter(id => id.startsWith(p + 'v')).sort();
const SERIES = {
  spm4: {level: 1, t: ['SPM Biology Form 4', 'SPM Biologi Tingkatan 4'], d: ['In line with the Malaysian syllabus. More videos are added as they are published.', 'Selaras dengan sukatan Malaysia. Video baharu ditambah apabila diterbitkan.'], ids: spmIds('f4')},
  spm5: {level: 1, t: ['SPM Biology Form 5', 'SPM Biologi Tingkatan 5'], d: ['In line with the Malaysian syllabus. More videos are added as they are published.', 'Selaras dengan sukatan Malaysia. Video baharu ditambah apabila diterbitkan.'], ids: spmIds('f5')},
  ps: {level: 3, t: ['Photosynthesis I: Introduction and the Light Reactions', 'Fotosintesis I: Pengenalan dan Tindak Balas Cahaya'], d: ['The full series of 20 videos, from sunlight to the energy carriers that make sugar.', 'Siri lengkap 20 video, daripada cahaya matahari kepada pembawa tenaga yang membantu menghasilkan gula.'], ids: Array.from({length: 20}, (_, i) => 'ps' + String(i + 1).padStart(2, '0'))},
  pt: {level: 3, t: ['Photosynthesis II: The Carbon Reactions', 'Fotosintesis II: Tindak Balas Karbon'], d: ['The full series of 20 videos, from carbon dioxide to sucrose and starch.', 'Siri lengkap 20 video, daripada karbon dioksida kepada sukrosa dan kanji.'], ids: Array.from({length: 20}, (_, i) => 'pt' + String(i + 1).padStart(2, '0'))},
  pu: {level: 3, t: ['Photosynthesis III: Photorespiration, C4 and CAM', 'Fotosintesis III: Fotorespirasi, C4 dan CAM'], d: ['The full series of 20 videos, from photorespiration to C4, CAM and a changing climate.', 'Siri lengkap 20 video, daripada fotorespirasi kepada C4, CAM dan iklim yang berubah.'], ids: Array.from({length: 20}, (_, i) => 'pu' + String(i + 1).padStart(2, '0'))},
  tl: {level: 3, t: ['Translocation: Moving Sugars in the Phloem', 'Translokasi: Pergerakan Gula dalam Floem'], d: ['The full series of 10 videos, from water potential to crop yield.', 'Siri lengkap 10 video, daripada keupayaan air kepada hasil tanaman.'], ids: Array.from({length: 10}, (_, i) => 'tl' + String(i + 1).padStart(2, '0'))},
  mn: {level: 3, t: ['Mineral Nutrition', 'Pemakanan Mineral'], d: ['The full series of 20 videos, from soil to harvest.', 'Siri lengkap 20 video, dari tanah hingga hasil tuaian.'], ids: Array.from({length: 20}, (_, i) => 'mn' + String(i + 1).padStart(2, '0'))},
  pr: {level: 3, t: ['Plant Reproduction', 'Pembiakan Tumbuhan'], d: ['The full series of 12 videos, from the first flower to the ripe fruit.', 'Siri lengkap 12 video, daripada bunga pertama kepada buah yang masak.'], ids: Array.from({length: 12}, (_, i) => 'pr' + String(i + 1).padStart(2, '0'))}};
// The SPM subjects: letter used in lesson ids, name. Each has a Form 4 and a Form 5 series with the same letter.
const SUBJ = [['f', 'Biology', 'Biologi'], ['k', 'Chemistry', 'Kimia'], ['z', 'Physics', 'Fizik'], ['s', 'Science', 'Sains'], ['a', 'Agriculture', 'Pertanian'], ['m', 'Mathematics', 'Matematik'], ['d', 'Additional Mathematics', 'Matematik Tambahan']];
const spmKeys = x => x === 'f' ? ['spm4', 'spm5'] : [x + 4, x + 5];
for (const [x, en, bm] of SUBJ.slice(1)) for (const n of [4, 5]) SERIES[x + n] = {level: 1, t: [`SPM ${en} Form ${n}`, `SPM ${bm} Tingkatan ${n}`], d: SERIES.spm4.d, ids: spmIds(x + n)};
SERIES.en = {level: 1, text: 1, t: ['ACE Class: the eight parts of speech', 'ACE Class: lapan golongan kata'], d: ['One short lesson for each part of speech, with a quiz.', 'Satu pelajaran pendek untuk setiap golongan kata, berserta kuiz.'], ids: Array.from({length: 8}, (_, i) => 'en0' + (i + 1))};
const isSpm = id => /^[a-z][45]v\d$/.test(id), isEn = id => id.slice(0, 2) === 'en';
// The university series, in the order of the university lectures, with the names used on the YouTube channel. "first" marks where new learners begin. Those with "k" have lessons and quizzes in the app; those with "l" open the YouTube playlist; the rest are coming soon.
const UNI = [
  {p: 'paddy', t: ['Introduction to Crop Physiology', 'Pengenalan Fisiologi Tanaman'], d: ['Coming soon.', 'Akan datang.']},
  {p: 'sugarcane', t: ['Crop Growth Analysis', 'Analisis Pertumbuhan Tanaman'], d: ['Coming soon.', 'Akan datang.']},
  {p: 'mungbean', t: ['Seed Germination and Dormancy', 'Percambahan dan Kedormanan Biji Benih'], d: ['Coming soon.', 'Akan datang.']},
  {p: 'guttation', t: ['How Plants Move Water: Water Potential, Transport and Vapour Pressure Deficit', 'Bagaimana Tumbuhan Mengangkut Air: Keupayaan Air, Pengangkutan dan Defisit Tekanan Wap'], d: ['Coming soon.', 'Akan datang.']},
  {first: 1, p: 'chloroplast', t: ['Photosynthesis I: Introduction and the Light Reactions', 'Fotosintesis I: Pengenalan dan Tindak Balas Cahaya'], n: 20, k: 'ps'},
  {p: 'starch', t: ['Photosynthesis II: The Carbon Reactions', 'Fotosintesis II: Tindak Balas Karbon'], n: 20, k: 'pt'},
  {p: 'maize_leaf', t: ['Photosynthesis III: Photorespiration, C4 and CAM', 'Fotosintesis III: Fotorespirasi, C4 dan CAM'], n: 20, k: 'pu'},
  {p: 'g_pulasan', t: ['Translocation: Moving Sugars in the Phloem', 'Translokasi: Pergerakan Gula dalam Floem'], n: 10, k: 'tl'},
  {p: 'bananas', t: ['Plant Growth Regulators', 'Pengawal Atur Pertumbuhan Tumbuhan'], n: 30, l: 'PLM_lB337cDbg'},
  {p: 'coconut', t: ['Mineral Nutrition', 'Pemakanan Mineral'], n: 20, k: 'mn'},
  {p: 'hibiscus', t: ['Plant Reproduction', 'Pembiakan Tumbuhan'], n: 12, k: 'pr', l: 'PLCs4-kYm2JIE', d: ['New videos are being added on YouTube.', 'Video baharu sedang ditambah di YouTube.']},
  {p: 'oilpalm', t: ['Crop Physiology', 'Fisiologi Tanaman'], l: 'PLwV1_FXIg4BghRcdoRfOTlVNDRmROGOGl'},
  {p: 'g_harimau', t: ['Botany', 'Botani'], l: 'PLwV1_FXIg4BhE2riiP1hm1-l5A_mB20US'}];
// A series whose lessons are held back (see HOLD in deploy.py) stays a YouTube link.
UNI.forEach(u => { if (u.k && !DATA.lessons.some(l => l.id === SERIES[u.k].ids[0])) { delete SERIES[u.k]; delete u.k; delete u.n; } });
const PHYS = CAT + 'plant-physiology-video-series', SPMALL = SITE + '/post/spm-2027-video-series-all-subjects', LEARN = SITE + '/learn';
const SOON = [
  {level: 1, t: ['Science, Form 1 to 3', 'Sains, Tingkatan 1 hingga 3'], d: ['Short lessons and quizzes for lower secondary science.', 'Pelajaran pendek dan kuiz untuk sains menengah rendah.'], u: LEARN, l: ['Learning pages on scenseme.com', 'Halaman pembelajaran di scenseme.com']},
  {level: 3, t: ['Plant science instruments', 'Instrumen sains tumbuhan'], d: ['What each instrument measures and how it is used in plant research.', 'Apa yang diukur oleh setiap instrumen dan cara menggunakannya dalam penyelidikan tumbuhan.'], on: 1, u: CAT + 'plant-science-instruments', l: ['Read about instruments', 'Baca tentang instrumen']},
  {level: 3, t: ['LI-COR instruments', 'Instrumen LI-COR'], d: ['Guides to measuring photosynthesis and other plant responses.', 'Panduan mengukur fotosintesis dan gerak balas tumbuhan yang lain.'], on: 1, u: CAT + 'li-cor', l: ['Read the LI-COR guides', 'Baca panduan LI-COR']},
  {level: 4, t: ['Soil and composting', 'Tanah dan pengkomposan'], d: ['Simple guides to healthy soil and home compost.', 'Panduan mudah untuk tanah yang subur dan kompos di rumah.'], on: 1, u: CAT + 'soil-and-composting', l: ['Read about soil and composting', 'Baca tentang tanah dan pengkomposan']},
  {level: 4, t: ['Farms and gardens', 'Ladang dan kebun'], d: ['Visits, growing tips and garden ideas.', 'Lawatan, petua menanam dan idea kebun.'], on: 1, u: CAT + 'farms-and-gardens', l: ['Visit farms and gardens', 'Lawati ladang dan kebun']}];
// Plant Stories on scenseme.com: photograph (img/g_*.webp), plant, Latin name, title, address, in English and Bahasa Melayu.
const STORIES = [
  ["belimbing", ["Bilimbi", "Belimbing buluh"], "Averrhoa bilimbi", ["So sour, it was used to polish brass", "Terlalu masam, jusnya menggilap loyang"], ["so-sour-it-was-used-to-polish-brass-plant-stories-1", "terlalu-masam-jusnya-menggilap-loyang-kisah-tumbuhan-1"]],
  ["mengkudu", ["Noni", "Mengkudu"], "Morinda citrifolia", ["Smells like cheese, drunk worldwide", "Berbau seperti keju, diminum di seluruh dunia"], ["smells-like-cheese-drunk-worldwide-plant-stories-2", "berbau-seperti-keju-diminum-di-seluruh-dunia-kisah-tumbuhan-2"]],
  ["pala", ["Nutmeg", "Pala"], "Myristica fragrans", ["One fruit, two spices", "Sebiji buah, dua jenis rempah"], ["one-fruit-two-spices-plant-stories-3", "sebiji-buah-dua-jenis-rempah-kisah-tumbuhan-3"]],
  ["sukun", ["Breadfruit", "Sukun"], "Artocarpus altilis", ["The fruit behind the Bounty mutiny", "Buah di sebalik pemberontakan Bounty"], ["the-fruit-behind-the-bounty-mutiny-plant-stories-4", "buah-di-sebalik-pemberontakan-bounty-kisah-tumbuhan-4"]],
  ["pinang", ["Lipstick palm", "Pinang raja"], "Cyrtostachys renda", ["Why is this called the lipstick palm?", "Mengapa dinamakan palma gincu?"], ["why-is-this-called-the-lipstick-palm-plant-stories-5", "mengapa-dinamakan-palma-gincu-kisah-tumbuhan-5"]],
  ["kertas", ["Bougainvillea", "Bunga kertas"], "Bougainvillea glabra", ["Not petals at all", "Bukan kelopak bunga langsung"], ["not-petals-at-all-plant-stories-6", "bukan-kelopak-bunga-langsung-kisah-tumbuhan-6"]],
  ["pisang", ["Red banana", "Pisang raja udang"], "Musa acuminata", ["Not a tree, and slightly radioactive", "Bukan pokok, dan sedikit radioaktif"], ["not-a-tree-and-slightly-radioactive-plant-stories-7", "bukan-pokok-dan-sedikit-radioaktif-kisah-tumbuhan-7"]],
  ["embun", ["Cape sundew", "Embun matahari"], "Drosera capensis", ["Darwin's favourite sticky trap", "Perangkap melekit kegemaran Darwin"], ["darwins-favourite-sticky-trap-plant-stories-8", "perangkap-melekit-kegemaran-darwin-kisah-tumbuhan-8"]],
  ["wisteria", ["Wisteria", "Wisteria"], "Wisteria", ["Spelled wrong, on purpose", "Sengaja dieja salah"], ["spelled-wrong-on-purpose-plant-stories-9", "sengaja-dieja-salah-kisah-tumbuhan-9"]],
  ["delphinium", ["Larkspur", "Larkspur"], "Delphinium", ["Named after a dolphin", "Dinamakan sempena ikan lumba-lumba"], ["named-after-a-dolphin-plant-stories-10", "dinamakan-sempena-ikan-lumba-lumba-kisah-tumbuhan-10"]],
  ["langsir", ["Princess vine", "Akar langsir"], "Cissus verticillata", ["A tunnel of living roots", "Terowong akar hidup"], ["a-tunnel-of-living-roots-plant-stories-11", "terowong-akar-hidup-kisah-tumbuhan-11"]],
  ["vanda", ["Vanda 'John Clubb'", "Orkid vanda"], "Papilionanda", ["Grandchild of a national flower", "Nenek orkid ini bunga kebangsaan"], ["grandchild-of-a-national-flower-plant-stories-12", "nenek-orkid-ini-bunga-kebangsaan-kisah-tumbuhan-12"]],
  ["arabidopsis", ["Thale cress", "Arabidopsis"], "Arabidopsis thaliana", ["First plant to flower in space", "Tumbuhan pertama berbunga di angkasa"], ["first-plant-to-flower-in-space-plant-stories-13", "tumbuhan-pertama-berbunga-di-angkasa-kisah-tumbuhan-13"]],
  ["yew", ["English yew", "Pokok yew"], "Taxus baccata", ["Weapon, poison and cancer drug", "Senjata, racun dan ubat kanser"], ["weapon-poison-and-cancer-drug-plant-stories-14", "senjata-racun-dan-ubat-kanser-kisah-tumbuhan-14"]]];
// Where the lessons fit in each pre-university course: [course], [note], then [topic in the course], [series or lessons here].
const GUIDE = [
  {t: ['STPM Biology', 'Biologi STPM'], p: [
    [['First term: photosynthesis (light reactions, Calvin cycle, photorespiration, C4 and CAM)', 'Penggal pertama: fotosintesis (tindak balas cahaya, kitar Calvin, fotorespirasi, C4 dan CAM)'], ['ps', 'pt', 'pu']],
    [['Second term: transport in vascular plants, source and sink', 'Penggal kedua: pengangkutan dalam tumbuhan vaskular, sumber dan sinki'], ['tl']],
    [['Second term: uptake of water and mineral ions by roots', 'Penggal kedua: pengambilan air dan ion mineral oleh akar'], ['mn']],
    [['Second term: sexual reproduction in flowering plants', 'Penggal kedua: pembiakan seks tumbuhan berbunga'], ['pr']]]},
  {t: ['Matriculation and foundation (Asasi)', 'Matrikulasi dan asasi'], d: ['Each programme has its own outline, so check the topic list from your lecturer.', 'Setiap program ada rangka kursusnya sendiri, jadi semak senarai topik daripada pensyarah anda.'], p: [
    [['Photosynthesis', 'Fotosintesis'], ['ps', 'pt', 'pu']],
    [['Transport system in plants', 'Sistem pengangkutan dalam tumbuhan'], ['tl']]]},
  {t: ['Cambridge A Level Biology (9700)', 'Biologi Cambridge A Level (9700)'], p: [
    [['Topic 7: Transport in plants', 'Topik 7: Pengangkutan dalam tumbuhan'], ['tl']],
    [['Topic 13: Photosynthesis', 'Topik 13: Fotosintesis'], ['ps', 'pt']]]},
  {t: ['International Baccalaureate (IB) Diploma Biology', 'Biologi Diploma International Baccalaureate (IB)'], p: [
    [['B3.2 Transport (phloem is Higher Level)', 'B3.2 Pengangkutan (floem ialah Higher Level)'], ['tl']],
    [['C1.3 Photosynthesis', 'C1.3 Fotosintesis'], ['ps', 'pt']],
    [['D3.1 Reproduction: flowering plants', 'D3.1 Pembiakan: tumbuhan berbunga'], ['pr']]]}];
const ME = {
  name: 'Dr Muhammad Nazmin Yaapar', page: [SITE + '/nazminyaapar', SITE + '/ms/nazminyaapar'],
  role: ['Plant physiologist, Universiti Putra Malaysia (UPM)', 'Pakar fisiologi tumbuhan, Universiti Putra Malaysia (UPM)'],
  lead: ['Helping everyone see how plants really work, from a single rice leaf to the food on our plates.', 'Membantu semua orang memahami cara tumbuhan sebenarnya berfungsi, daripada sehelai daun padi hingga makanan di pinggan kita.'],
  bio: ['Senior Lecturer and Head of the Physiology Lab, Department of Crop Science, UPM. I study rice and rose onion, train scientists to measure photosynthesis, and teach plant science to everyone through ScenseMe and the ScenseMe Phytonica YouTube channel, in English and Bahasa Melayu.', 'Pensyarah Kanan dan Ketua Makmal Fisiologi, Jabatan Sains Tanaman, UPM. Saya mengkaji padi dan bawang merah ros, melatih saintis mengukur fotosintesis, dan mengajar sains tumbuhan kepada semua melalui ScenseMe dan saluran YouTube ScenseMe Phytonica, dalam bahasa Inggeris dan Bahasa Melayu.'],
  vision: ['It is never too late to learn about plants. They were here before Adam and Eve, and long after we are gone they will be in the gardens of paradise. If we hope to live in those gardens, let us be friends with plants here on Earth. May God let these good friends stay with us, from now until the hereafter.', 'Tidak pernah terlambat untuk belajar tentang tumbuhan. Tumbuhan sudah ada sebelum Adam dan Hawa, dan lama selepas kita tiada, tumbuhan akan ada di taman-taman syurga. Jika kita berharap menjadi penghuni taman itu, marilah bersahabat dengan tumbuhan sejak di bumi lagi. Semoga Tuhan mengizinkan sahabat baik kita ini terus bersama kita, dari sekarang hingga ke akhirat.'],
  why: ['Every plant has a story. I want everyone to be able to read it. My goal is to build ScenseMe into a one-stop plant science reference for the world, and for Malaysians in their own language.', 'Setiap tumbuhan ada kisahnya. Saya mahu semua orang dapat membacanya. Matlamat saya ialah menjadikan ScenseMe rujukan sains tumbuhan sehenti untuk dunia, dan untuk rakyat Malaysia dalam bahasa mereka sendiri.'],
  facts: [
    [['Doctor of Philosophy (PhD) in rice physiology', 'Doktor Falsafah (PhD) dalam fisiologi padi'], ['University of Sheffield, United Kingdom', 'University of Sheffield, United Kingdom']],
    [['Bachelor of Science (BSc)', 'Ijazah Sarjana Muda Sains (BSc)'], ['Universiti Putra Malaysia', 'Universiti Putra Malaysia']],
    [['Higher Education Teaching Certificate', 'Sijil Pengajaran Pendidikan Tinggi'], ['Harvard University', 'Harvard University']],
    [['Research papers', 'Makalah penyelidikan'], ['<i>Rice</i>, <i>New Phytologist</i> and <i>Plant Physiology</i>', '<i>Rice</i>, <i>New Phytologist</i> dan <i>Plant Physiology</i>']],
    [['Research grants', 'Geran penyelidikan'], ['The Royal Society, and UK Research and Innovation (UKRI)', 'The Royal Society, serta UK Research and Innovation (UKRI)']]]};
// Lab practicals, in the order of the Essential Links page on scenseme.com. "m" is the manual, "v" the demonstration; a page in one language only is given with its language.
// Photographs beside the practicals and the series: [what it shows EN, BM], who took it, licence, file on Wikimedia Commons (none for our own).
const PICS = {
  choysum: [['Choy sum', 'Sawi (choy sum)'], 'Anna Frodesiak', 'CC0', 'Chinese vegetable 027.jpg'],
  cassava: [['Cassava leaves', 'Daun ubi kayu'], 'Paul The Writer', 'CC0', 'Cultivated Cassava Shrub.jpg'],
  sprouts: [['Germinating mung beans', 'Kacang hijau yang bercambah'], 'rayb777', 'CC BY 2.0', 'A sprout of moong dal, mung beans.jpg'],
  potato: [['Potatoes, whole and cut', 'Ubi kentang, sebiji dan dipotong'], 'Judgefloro', 'CC0', '2402Baby potatoes of the Philippines 13.jpg'],
  chroma: [['Spinach pigments separated on paper', 'Pigmen daun bayam yang terasing pada kertas'], 'HunterRSC', 'CC0', 'Spinach chromatography 20211026 094717.jpg'],
  spinach: [['Spinach leaves', 'Daun bayam'], 'Merstel007', 'CC0', 'Spinacia Oleracea.jpg'],
  roots: [['Roots of a close relative, Alternanthera sessilis', 'Akar saudara dekatnya, Alternanthera sessilis'], 'Dr. S. Soundarapandian', ['Public domain', 'Domain awam'], 'வெள்ளைப் பொன்னாங்கண்ணி2.jpg'],
  maize_seedling: [['Corn seedlings', 'Anak benih jagung'], 'LadyDragonflyCC', 'CC BY 2.0', 'Sprouts of Corn.jpg'],
  paddy: [['Paddy field in Malaysia', 'Sawah padi di Malaysia'], 'Slleong', 'CC0', 'Sungai Kerawai 7.jpg'],
  sugarcane: [['A stand of sugarcane', 'Tanaman tebu'], 'Kerry Raymond', 'CC BY 4.0', 'Sugarcane field, Cane Farm Road, Alberton, 2022.jpg'],
  mungbean: [['Mung bean sprouts', 'Tauge kacang hijau'], 'pics_pd', 'CC0', 'Mung bean sprouts, close-up.jpg'],
  guttation: [['Water drops pushed out at a leaf edge (guttation)', 'Titisan air yang ditolak keluar di tepi daun (gutasi)'], 'Scot Nelson', 'CC0', 'Crucifer Guttation droplets (13675761805).jpg'],
  chloroplast: [['Chloroplasts inside leaf cells', 'Kloroplas di dalam sel daun'], 'Wilfredo Rodríguez', 'CC0', 'Clorofila 3.jpg'],
  starch: [['Potato starch grains under the microscope', 'Butir kanji ubi kentang di bawah mikroskop'], 'Makergreen', 'CC BY 4.0', 'Potato starch microscope-20240525.jpg'],
  maize_leaf: [['Leaf of maize, a C4 plant', 'Daun jagung, sejenis tumbuhan C4'], 'Forest and Kim Starr', 'CC BY 2.0', 'Starr-110731-8141-Zea mays-habit cv JB White backlit leaf-Hawea Pl Olinda-Maui (22735175163).jpg'],
  bananas: [['Bananas ripening', 'Pisang yang sedang masak'], 'Scott Webb', 'CC0', 'Ripening bananas (Unsplash).jpg'],
  coconut: [['Coconut palm yellowing from lack of nutrients', 'Pokok kelapa menguning kerana kekurangan nutrien'], 'Forest and Kim Starr', 'CC BY 2.0', 'Starr-190828-6873-Cocos nucifera-nutrient deficiencies yellowing leaves-Waihee Coastal Preserve-Maui (49254638786).jpg'],
  hibiscus: [['Stigmas and pollen of a hibiscus', 'Stigma dan debunga bunga raya'], 'Benjamin Smith', 'CC BY 2.0', 'Hibiscus pistil and stamens (14246111978).jpg'],
  oilpalm: [['Oil palm fruit bunch', 'Tandan buah kelapa sawit'], 'Officialbernard1', 'CC BY 4.0', 'Oil Palm Fruit Bunch.jpg'],
  g_pulasan: [['Pulasan, a fruit filled with sugar by the phloem', 'Pulasan, buah yang diisi gula melalui floem'], 'ScenseMe Phytonica', 'CC BY 4.0'],
  g_harimau: [['Tiger orchid', 'Orkid harimau'], 'ScenseMe Phytonica', 'CC BY 4.0']};
const PRAC = [
  {t: ['Crop growth', 'Pertumbuhan tanaman'], p: [
    {p: 'choysum', t: ['Growth analysis with choy sum', 'Analisis pertumbuhan menggunakan sawi'], d: ['Grow choy sum in sand, harvest it at 14, 21 and 28 days, and work out seven growth measurements from your own plants.', 'Tanam sawi dalam pasir, tuai pada hari ke-14, ke-21 dan ke-28, dan kira tujuh ukuran pertumbuhan daripada tanaman anda sendiri.'], m: {en: 'practical-manual-growth-analysis-using-choy-sum-vegetable'}},
    {p: 'cassava', t: ['Three ways to measure leaf area', 'Tiga cara mengukur luas daun'], d: ['Compare graph paper, a phone app and a laboratory leaf area meter on the same cassava leaves.', 'Bandingkan kertas graf, aplikasi telefon dan meter luas daun makmal pada daun ubi kayu yang sama.'], g: {en: '3-ways-to-measure-cassava-leaf-area-which-method-is-the-best', bm: '3-cara-mengukur-luas-daun-ubi-kayu-kaedah-terbaik'}}]},
  {t: ['Seeds', 'Biji benih'], p: [
    {p: 'sprouts', t: ['Is this seed alive? Viability and moisture', 'Adakah biji benih ini hidup? Kebolehhidupan dan kandungan lembapan'], d: ['Stain living tissue red with tetrazolium, germinate seeds in a rolled paper towel, and measure the water they hold.', 'Warnakan tisu hidup menjadi merah dengan tetrazolium, cambahkan biji benih dalam gulungan tuala kertas, dan ukur air di dalamnya.'], m: {en: 'agr3301-crop-physiology-practical-seed-viability-and-moisture-content'}, v: {en: 'demo-practical-seed-viability-and-moisture-content-26oct2026'}}]},
  {t: ['Water', 'Air'], p: [
    {p: 'potato', t: ['Water potential of potato tissue', 'Keupayaan air tisu ubi kentang'], d: ['Soak potato cylinders in sugar solutions, weigh them, and find the strength at which their mass stays the same.', 'Rendam silinder ubi kentang dalam larutan gula, timbang, dan cari kepekatan apabila jisimnya tidak berubah.'], m: {en: 'practical-psi-investigating-water-potential-of-potato-tissue', bm: 'amali-psi-mengkaji-keupayaan-air-tisu-ubi-kentang'}, v: {en: 'demo-practical-psi-28oct2026-investigating-water-potential-of-potato-tissue'}}]},
  {t: ['Photosynthesis', 'Fotosintesis'], p: [
    {p: 'chroma', t: ['Paper chromatography of leaf pigments', 'Kromatografi kertas pigmen daun'], d: ['Separate the hidden colours of a leaf, and compare two solvents and three kinds of paper.', 'Asingkan warna tersembunyi dalam daun, dan bandingkan dua pelarut serta tiga jenis kertas.'], m: {bm: 'amali-fotosintesis-1-kromatografi-kertas-pigmen-daun-panduan-pelajar'}, l: 'ps07'},
    {p: 'spinach', t: ['Floating leaf discs', 'Pengapungan cakera daun'], d: ['Watch leaf discs rise as they release oxygen in the light, with different amounts of sodium bicarbonate.', 'Lihat cakera daun terapung apabila membebaskan oksigen dalam cahaya, dengan kepekatan natrium bikarbonat yang berbeza.'], m: {bm: 'amali-fotosintesis-2-pengapungan-cakera-daun-dan-kitar-calvin-panduan-pelajar'}, l: 'ps04'}]},
  {t: ['Plant growth regulators', 'Pengawal atur pertumbuhan tumbuhan'], p: [
    {p: 'roots', t: ['Auxin: new roots on stem cuttings', 'Auksin: akar baharu pada keratan batang'], d: ['Give cuttings of bayam Brazil a one-hour soak in auxin, then count and measure their roots over 14 days.', 'Rendam keratan bayam Brazil dalam auksin selama satu jam, kemudian kira dan ukur akarnya selama 14 hari.'], m: {en: 'practical-auxin-investigating-root-initiation-in-alternanthera-sissoo-bayam-brazil'}},
    {p: 'maize_seedling', t: ['Gibberellic acid (GA₃) and young seedlings', 'Asid giberelik (GA₃) dan anak benih'], d: ['Soak corn and long bean seeds in gibberellic acid for one hour, then compare how they germinate and grow over 8 days.', 'Rendam biji benih jagung dan kacang panjang dalam asid giberelik selama satu jam, kemudian bandingkan percambahan dan pertumbuhannya selama 8 hari.'], m: {en: 'practical-manual-plant-growth-regulators-gibberellic-acid-3-ga-3', bm: 'manual-amali-asid-giberelik-ga3-pengawal-atur-pertumbuhan-tumbuhan'}}]}];
const PARTS = [['Noun', 'Kata nama'], ['Pronoun', 'Kata ganti nama'], ['Verb', 'Kata kerja'], ['Adjective', 'Kata sifat'], ['Adverb', 'Kata keterangan'], ['Preposition', 'Kata sendi nama'], ['Conjunction', 'Kata hubung'], ['Interjection', 'Kata seru']];
const LES = Object.fromEntries(DATA.lessons.map(l => [l.id, l])), GAL = Object.fromEntries(DATA.gallery.map(g => [g.id, g]));
// ACE Class videos may have a quiz of their own (#quiz-ev01). homeOf: the page that holds the lesson or the video.
const EV = Object.fromEntries(DATA.evs.map(v => [v.id, v])), quizOf = id => LES[id] || (EV[id]?.q.length ? EV[id] : undefined), homeOf = id => !EV[id] ? 'lesson-' + id : LES[EV[id].at] ? 'lesson-' + EV[id].at : 'english';
const seriesOf = id => EV[id] ? 'en' : isSpm(id) && id[0] !== 'f' ? id.slice(0, 2) : isSpm(id) ? 'spm' + id[1] : id.slice(0, 2);
const Q = qid => { const [l, i] = qid.split('-'); return quizOf(l)?.q[i]; };
for (const l of [...DATA.lessons, ...DATA.evs]) l.q.forEach((q, i) => q.id = l.id + '-' + i);
for (const k of Object.keys(S.missed)) if (!Q(k)) delete S.missed[k];
if (S.cur && !S.cur.qs?.every(x => Q(x.id))) S.cur = null;

const due = () => Object.keys(S.missed).filter(k => S.missed[k].next <= Date.now());

/* ---------- pieces ---------- */
const ICON = {
  learn: '<path d="M3 5.5c3-1.3 6-1.3 9 .8 3-2.100 6-2.100 9-.8V19c-3-1.300-6-1.300-9 .8-3-2.100-6-2.100-9-.8zM12 6.300V19.800"/>',
  english: '<path d="M4 4h16v12H11l-5 4v-4H4zM8.5 13l3.200-7h.6l3.200 7M9.800 10.500h4.400"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.700 2.200c-.8.5-1.200.9-1.200 1.900M12 16.700v.1"/>',
  gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 17 5.500-5.500 4 4L16 12l5 5"/><circle cx="15.500" cy="8.5" r="1.500"/>',
  tools: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7M8.5 12h.1M12 12h.1M15.500 12h.1M8.5 16.500h.1M12 16.500h.1M15.500 16.500h.1"/>',
  progress: '<path d="M4 20V13M10 20V8M16 20v-9M21 20H3M20.500 4v5"/>'};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
// Coloured plant icons for the menu, a different kind of plant for each: fern, citrus, cactus, orchid, conifer, sunflower.
const MENU = {
  learn: '<path d="M12 14.500C9 12.600 5.500 12.400 2 13.300v8c3.500-.9 7-.7 10 1.200 3-1.900 6.500-2.100 10-1.200v-8c-3.500-.9-7-.7-10 1.200z" fill="#fffefa" stroke="#7a4f2a" stroke-width="1.500" stroke-linejoin="round"/><path d="M11.500 22C12.500 18 9.300 13.500 8.800 8.500 8.300 3.800 11 1.300 13.700 1.500c2.800.2 4.300 2.500 3.700 4.800-.6 2.200-3.200 2.900-4.500 1.500-1.100-1.200-.4-3 1-2.900" fill="none" stroke="#3f8a2a" stroke-width="2.300" stroke-linecap="round"/><path d="M8.900 9.500 5.800 8M9.600 12.500 6.300 11.800M8.600 6.500 6 4.600M10 11.500l2.700-1.500" stroke="#6db03f" stroke-width="1.500" stroke-linecap="round"/>',
  english: '<circle cx="12" cy="13.700" r="9.800" fill="#e8690c" stroke="#a84606" stroke-width="1"/><path d="M12 4.500V1.500" stroke="#7a4f2a" stroke-width="1.900" stroke-linecap="round"/><path d="M12.500 3.800c1.500-3 4.500-3.700 7.800-2.600-1.500 2.900-4.600 4.100-7.800 2.600z" fill="#4d8f2b"/><path d="M4.300 17l2.200-6.300L8.700 17M5.100 15h2.800M10.600 10.700V17h1.700a1.700 1.700 0 0 0 0-3.400h-1.700 1.300a1.450 1.450 0 0 0 0-2.900zM19.700 11.700a2.300 3.150 0 1 0 0 4.300" fill="none" stroke="#fff" stroke-width="1.450" stroke-linecap="round" stroke-linejoin="round"/>',
  quiz: '<path d="M4.300 9v2.600a2.600 2.600 0 0 0 2.600 2.600M19.700 6.800v2.600a2.600 2.600 0 0 1-2.600 2.600" fill="none" stroke="#2f7d4f" stroke-width="3" stroke-linecap="round"/><rect x="6.500" y="2.300" width="11" height="17" rx="5.500" fill="#2f7d4f"/><path d="M7 18.500h10l-1.200 5H8.200z" fill="#c4622d" stroke="#8a3f17" stroke-width="1" stroke-linejoin="round"/><path d="M9.800 7.600a2.300 2.300 0 1 1 3.500 2c-.9.6-1.300 1-1.300 1.900M12 14.800v.1" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round"/><g fill="#ec5f94"><circle cx="10.500" cy="1.900" r="1.400"/><circle cx="13.500" cy="1.900" r="1.400"/><circle cx="12" cy="1.300" r="1.300"/></g>',
  gallery: '<rect x="2" y="2.500" width="20" height="19" rx="2" fill="#fffefa" stroke="#8f5d2b" stroke-width="2.200"/><g fill="#b45fc9" stroke="#7a2f91" stroke-width=".6"><ellipse cx="12" cy="7.300" rx="1.700" ry="3"/><ellipse cx="9.200" cy="15" rx="1.500" ry="3" transform="rotate(38 9.200 15)"/><ellipse cx="14.800" cy="15" rx="1.500" ry="3" transform="rotate(-38 14.800 15)"/><path d="M12 11.500C10 7.700 5.300 7.600 5 10.200c-.2 2.600 4.500 3.400 7 1.300zM12 11.500c2-3.800 6.700-3.900 7-1.300.2 2.600-4.500 3.400-7 1.300z" fill="#d08be0"/></g><path d="M10.300 12.300h3.400l.8 3.200-2.500 2.700-2.500-2.700z" fill="#f2b632" stroke="#b4540a" stroke-width=".6" stroke-linejoin="round"/><circle cx="12" cy="11.600" r="1.200" fill="#fff6d8"/>',
  tools: '<path d="M4.500 8.500a8 8 0 0 0 15 0" fill="none" stroke="#a8742c" stroke-width="2.400" stroke-linecap="round"/><path d="M12 16v4M6 21.500h12" stroke="#7a4f2a" stroke-width="2.400" stroke-linecap="round"/><circle cx="12" cy="8" r="5.700" fill="#bfe3f5" stroke="#2b76a6" stroke-width="1.300"/><path d="M12 12.500v-2" stroke="#7a4f2a" stroke-width="1.500"/><path d="M12 3.300 9.700 6.500h1L8.600 9.200h6.800l-2.100-2.700h1zM8.500 11.200h7L14 8.500h-4z" fill="#1f6b3a"/><path d="M19.300 1.200v2.600M22.600 2.600l-1.800 1.800M23 6.200h-2.500" stroke="#f0a010" stroke-width="1.500" stroke-linecap="round"/>',
  progress: '<path d="M1.500 20.500h21" stroke="#7a4f2a" stroke-width="2.600" stroke-linecap="round"/><path d="M4.500 19.500v-3M11.500 19.500v-8M19 19.500V6" stroke="#3f7a22" stroke-width="1.600" stroke-linecap="round"/><path d="M4.500 17c-1.800 0-2.700-1-2.900-2.600 1.800 0 2.800.9 2.900 2.600zM4.500 17c0-1.700 1-2.600 2.800-2.600-.1 1.600-1 2.600-2.800 2.600zM11.500 12.500c-2.300 0-3.500-1.200-3.700-3.300 2.300 0 3.600 1.200 3.700 3.300zM11.500 12.500c0-2.100 1.300-3.300 3.600-3.300-.2 2.100-1.400 3.300-3.600 3.300zM19 13.500c-2.200 0-3.300-1.100-3.500-3 2.200 0 3.400 1 3.500 3zM19 12c0-2 1.200-3 3.400-3-.2 1.900-1.300 3-3.400 3z" fill="#5a9e33"/><g fill="#f0a010"><circle cx="19" cy="1.900" r="1.500"/><circle cx="20.900" cy="3.800" r="1.500"/><circle cx="19" cy="5.700" r="1.500"/><circle cx="17.100" cy="3.800" r="1.500"/></g><circle cx="19" cy="3.800" r="1.300" fill="#7a4a1d"/>'};
const NAV = [['learn', 'Learn', 'Belajar'], ['quiz', 'Quiz', 'Kuiz'], ['gallery', 'Gallery', 'Galeri'], ['english', 'ACE Class', 'ACE Class'], ['tools', 'Tools', 'Instrumen'], ['progress', 'Progress', 'Kemajuan']];
// The English lessons have a word in place of a photograph: the clue from the sentence that helps to remember all eight.
// The same colour for each part of speech as in the ACE Class videos.
const WORDC = ['#1a56c4', '#c62828', '#1b7a43', '#7b3a99', '#b45309', '#0b6e7a', '#a92f35', '#1b66ab'];
const CLUE = ['NENEK', 'PANDU', 'VAN', 'ADIK', 'ASYIK', 'PENING', 'CARI', 'IKAN'];
// Each clue has its picture (words.py). It moves gently on the lesson page only, and not when the visitor chose No movement.
const wordPanel = (id, live) => { const i = +id.slice(2) - 1; return `<div class="word" aria-hidden="true"><img src="img/word${i + 1}.svg${live && !still() ? '' : '#s'}" alt="" width="800" height="450"><div style="--w:${WORDC[i]}"><b lang="en">${PARTS[i][0]}</b><span lang="ms"><em>${CLUE[i][0]}</em>${CLUE[i].slice(1)}</span></div></div>`; };
const lessonCard = id => {
  const l = LES[id], lv = SERIES[seriesOf(id)].level, st = [S.watched[id] && (isEn(id) ? T('Read', 'Dibaca') : T('Watched', 'Ditonton')), S.best[id] != null && T('Best quiz score', 'Markah kuiz terbaik') + ` ${S.best[id]}/5`].filter(Boolean).join(' · ');
  return `<a class="card L${lv}" href="#lesson-${id}">${isEn(id) ? wordPanel(id) : `<img src="img/${id}.webp" alt="" loading="lazy" width="400" height="225">`}<div><span class="tag">${L(tagOf(id))}</span><h3>${sci(L(l.t))}</h3><p>${sci(L(l.s))}</p>${st && `<span class="status">${st}</span>`}</div></a>`;
};
// The part of a series name before the colon, for tight places such as the trail.
const brief = k => SERIES[k].t.map(t => t.split(':')[0]);
const tagOf = id => isEn(id) ? [`Lesson ${+id.slice(2)} of 8`, `Pelajaran ${+id.slice(2)} daripada 8`] : isSpm(id) ? [`Form ${id[1]}, Video ${id[3]}`, `Tingkatan ${id[1]}, Video ${id[3]}`] : [`Video ${+id.slice(2)} of ${SERIES[id.slice(0, 2)].ids.length}`, `Video ${+id.slice(2)} daripada ${SERIES[id.slice(0, 2)].ids.length}`];
const short = id => { if (isEn(id)) return [`Lesson ${+id.slice(2)}`, `Pelajaran ${+id.slice(2)}`]; const t = 'Video ' + (isSpm(id) ? id[3] : +id.slice(2)); return [t, t]; };
// The numbered list of university series. This semester's series, up to Plant Reproduction, are all red, also those still coming (Amin, 1 January 2027). In Bahasa Melayu the channel's own English name is shown underneath.
const SEM = UNI.findIndex(u => u.p === 'hibiscus');
const uniList = () => `<div class="head"><h2>${T('Plant Physiology and Agriculture', 'Fisiologi Tumbuhan dan Pertanian')}</h2><a href="#practicals">${T('Lab practicals', 'Amali makmal')}</a></div><p class="lead" style="margin-top:6px;margin-bottom:18px">${T('The series in the order to learn them, with the same names as on our YouTube channel.', 'Siri mengikut turutan pembelajaran, dengan nama yang sama seperti di saluran YouTube kami.')}</p><ol class="track">${UNI.map((u, i) => {
  const red = u.k || i <= SEM ? 'in' : '';
  const inner = `<b class="no">${i + 1}</b><span>${u.first ? `<em class="tag">${T('Start here', 'Mula di sini')}</em>` : ''}<strong>${L(u.t)}</strong>${S.lang ? `<small lang="en">${u.t[0]}</small>` : ''}<small>${u.n ? T(`${u.n} videos. `, `${u.n} video. `) : ''}${u.k ? T('Lessons and quizzes in this app.', 'Pelajaran dan kuiz dalam aplikasi ini.') : u.d ? L(u.d) : T('Videos on YouTube.', 'Video di YouTube.')}</small></span>${thumb(u.p)}`;
  return `<li>${u.k ? `<a class="in" href="#series-${u.k}">${inner}</a>` : u.l ? out('https://www.youtube.com/playlist?list=' + u.l, inner, red) : `<div${red && ' class="in"'}>${inner}</div>`}</li>`; }).join('')}</ol><details class="credits"><summary>${T('About these photos', 'Tentang foto ini')}</summary><ol>${UNI.map(u => `<li>${sci(L(PICS[u.p][0]))}. ${T('Photo:', 'Foto:')} ${credit(u.p)}</li>`).join('')}</ol></details>`;
// Who took each photograph, with links to the file and its licence.
const LIC = {'CC0': 'publicdomain/zero/1.0', 'CC BY 2.0': 'licenses/by/2.0', 'CC BY 4.0': 'licenses/by/4.0'};
const credit = k => { const [, by, lic, f] = PICS[k], u = LIC[lic]; return `${f ? out('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.replace(/ /g, '_')), by) : by}, ${u ? out('https://creativecommons.org/' + u + '/', lic) : L(lic)}`; };
const thumb = k => `<img class="pic" src="img/${k[1] === '_' ? k : 'p_' + k}.webp" alt="" loading="lazy" width="480" height="360">`;
// One practical: its aim, then the manual and the demonstration on scenseme.com, in the reader's language where there is one.
const pracCard = (x, n) => {
  const link = (o, en, bm, cls) => { if (!o) return ''; const mine = S.lang ? 'bm' : 'en', k = o[mine] ? mine : Object.keys(o)[0];
    return out(`${SITE}${k === 'bm' && o.en ? '/ms' : ''}/post/${o[k]}`, T(en, bm) + (k === mine ? '' : T(' (in Bahasa Melayu)', ' (dalam bahasa Inggeris)')), cls); };
  return `<li><b class="no">${n}</b><div><h3>${L(x.t)}</h3><p>${sci(L(x.d))}</p><div class="row">${link(x.m, 'Open the manual', 'Buka manual', 'btn')}${link(x.g, 'Open the guide and video', 'Buka panduan dan video', 'btn')}${link(x.v, 'Watch the demonstration', 'Tonton tunjuk cara', 'btn line')}</div>${x.l ? `<p class="first">${T('Learn the idea first:', 'Pelajari konsepnya dahulu:')} <a href="#lesson-${x.l}">${sci(L(LES[x.l].t))}</a></p>` : ''}</div><figure>${thumb(x.p)}<figcaption>${sci(L(PICS[x.p][0]))}. ${T('Photo:', 'Foto:')} ${credit(x.p)}</figcaption></figure></li>`; };
const pracBox = () => `<div class="review pracbox" style="margin-top:26px">${thumb('chroma')}<div><h3>${T('Lab practicals', 'Amali makmal')}</h3><p>${T('Eight experiments with manuals, in the same order as the lectures.', 'Lapan eksperimen berserta manual, mengikut turutan kuliah.')}</p></div><a class="btn" href="#practicals">${T('See the practicals', 'Lihat amali')}</a></div>`;
const soonCard = s => `<div class="soon ${s.on ? 'on ' : ''}L${s.level || 1}">${face({Science: 'sci', 'Plant science instruments': 'inst', 'LI-COR instruments': 'licor', 'Soil and composting': 'soil', 'Farms and gardens': 'farm', 'Research apps': 'apps'}[s.t[0].split(',')[0]])}<span class="tag">${s.on ? T('On scenseme.com', 'Di scenseme.com') : T('Coming soon', 'Akan datang')}</span><h3>${L(s.t)}</h3><p>${L(s.d)}</p>${out(s.u, L(s.l))}</div>`;
// Plant families, named as on scenseme.com and the YouTube playlists: common name, then the family in brackets.
const FAM = {Orchidaceae: ['Orchids', 'Orkid'], Nyctaginaceae: ["Four O'Clocks", 'Bunga Pukul Empat'], Myristicaceae: ['Nutmegs', 'Pala'], Oxalidaceae: ['Wood Sorrels', 'Belimbing'], Moraceae: ['Figs and Mulberries', 'Ara dan Mulberi'], Droseraceae: ['Sundews', 'Embun Matahari'],
  Magnoliaceae: ['Magnolias', 'Magnolia'], Sapindaceae: ['Soapberries', 'Rambutan'], Arecaceae: ['Palms', 'Palma'], Vitaceae: ['Grapes', 'Anggur'], Musaceae: ['Bananas', 'Pisang'], Rubiaceae: ['Coffees and Madders', 'Kopi']};
const famName = g => `${L(FAM[g.fam])} (${g.fam})`, famUrl = g => CAT + `${FAM[g.fam][0]} ${g.fam}`.toLowerCase().replace(/[^a-z]+/g, '-');
const byFamily = () => [...DATA.gallery].sort((a, b) => famName(a).localeCompare(famName(b)));
const photoCard = g => `<a class="card photo L4" href="#plant-${g.id}"><img src="img/g_${g.id}.webp" alt="${esc(L([g.en, g.bm]))}" loading="lazy" width="560" height="420"><div><h3>${famName(g)}</h3><p><b>${L([g.en, g.bm])}</b><br><i>${g.sci}</i></p></div></a>`;
const levelCards = () => `<div class="levels">${[1, 2, 3, 4].map(i => `<a class="level L${i}" href="#level-${i}"><img src="img/${LV[i].img}.webp" alt="" width="560" height="420"><b>${L(LV[i].t)}</b><span>${L(LV[i].d)}</span><em>${T('Open', 'Buka')}</em></a>`).join('')}</div>`;
// My garden: one line for each series, with its plots inside.
const isExtra = k => k === 'en' || /^[kzsamd][45]$/.test(k);
const plotFold = k => { const d = seriesDone(k), n = SERIES[k].ids.length; return fold('plots-' + k, faced(k, L(SERIES[k].t)), T(`${d} of ${n}`, `${d} daripada ${n}`), `<div class="plots">${SERIES[k].ids.map(plot).join('')}</div>`, 'L' + SERIES[k].level, d > 0 && d < n && k === Object.keys(SERIES).find(x => seriesDone(x) && seriesDone(x) < SERIES[x].ids.length)); };
const reviewBox = () => {
  const n = due().length, all = Object.keys(S.missed).length;
  const [h, p] = n ? [T('Your five-minute weekly review', 'Ulang kaji mingguan lima minit'), T(`${n} missed ${n > 1 ? 'questions are' : 'question is'} ready to try again.`, `${n} soalan yang salah sedia untuk dicuba semula.`)]
    : all ? [T('Weekly review done for now', 'Ulang kaji mingguan selesai buat masa ini'), T(`Next review: ${date(Math.min(...Object.values(S.missed).map(m => m.next)))}.`, `Ulang kaji seterusnya: ${date(Math.min(...Object.values(S.missed).map(m => m.next)))}.`)]
    : [T('Five-minute weekly review', 'Ulang kaji mingguan lima minit'), T('Questions you miss in a quiz are kept here, so you can try them again each week.', 'Soalan yang salah dalam kuiz disimpan di sini supaya anda boleh mencubanya semula setiap minggu.')];
  return `<div class="review"><div class="sprouts" aria-hidden="true">${['plot0', 'plot1', 'plot2', 'bloom1'].map(x => `<img src="img/${x}.svg" alt="" width="100" height="114">`).join('')}</div><div><h3>${h}</h3><p>${p}</p></div>${n ? `<a class="btn" href="#review">${T('Start review', 'Mula ulang kaji')}</a>` : `<a class="btn line" href="#quiz">${T('Choose a quiz', 'Pilih kuiz')}</a>`}</div>`;
};
const seriesDone = k => SERIES[k].ids.filter(i => S.watched[i] || S.best[i] != null).length;
const ALL = Object.values(SERIES).flatMap(s => s.ids);
const plot = id => {
  const b = S.best[id], g = b === 5 ? 3 : b != null ? 2 : S.watched[id] ? 1 : 0, l = LES[id];
  const w = [T('seed not sown yet', 'benih belum disemai'), T('seedling', 'anak benih'), T('growing', 'sedang membesar'), T('in flower', 'sedang berbunga')][g];
  return `<a href="#lesson-${id}"><img src="img/${g < 3 ? 'plot' + g : 'bloom' + ALL.indexOf(id) % 4}.svg" alt="" width="100" height="114"><span>${sci(L(l.t))}</span><small>${w}</small></a>`;
};
const nextIn = k => SERIES[k].ids.find(i => !S.watched[i] && S.best[i] == null) || SERIES[k].ids[0];
// A small picture for a line or card, cut from a lesson cover (faces.py). SPM series share one for each subject; ACE Class has its drawing.
const face = k => `<img class="face" src="img/${k === 'en' ? 'word1.svg#s' : 'face_' + (/^spm/.test(k) ? 'f' : /^[a-z][45]$/.test(k) ? k[0] : k) + '.webp'}" alt="" loading="lazy" width="56" height="56">`;
const faced = (k, t) => `<span class="ft">${face(k)}<span>${t}</span></span>`;
// One line that opens on a tap. "first" is whether it starts open.
const fold = (key, title, small, body, cls = '', first = false) => `<details class="${cls}" data-fold="${key}"${(openFolds.has(key) ? openFolds.get(key) : first) ? ' open' : ''}><summary><span>${title}</span>${small ? `<small>${small}</small>` : ''}</summary><div>${body}</div></details>`;
const folds = (html, cls = '') => `<div class="folds ${cls}">${html}</div>`;
// Lessons as short rows: number, title, small cover.
const rowPic = id => `<img class="pic wide${isEn(id) ? ' draw' : ''}" src="img/${isEn(id) ? 'word' + +id.slice(2) + '.svg#s' : id + '.webp'}" alt="" loading="lazy" width="400" height="225">`;
const lessonRows = ids => `<ol class="track rows">${ids.map((id, i) => { const st = [S.watched[id] && (isEn(id) ? T('Read', 'Dibaca') : T('Watched', 'Ditonton')), S.best[id] != null && T('Best quiz score', 'Markah kuiz terbaik') + ` ${S.best[id]}/5`].filter(Boolean).join(' · ');
  return `<li><a class="in" href="#lesson-${id}"><b class="no">${i + 1}</b><span><strong>${sci(L(LES[id].t))}</strong>${st ? `<small>${st}</small>` : ''}</span>${rowPic(id)}</a></li>`; }).join('')}</ol>`;
// The quizzes of a series; in ACE Class the video quizzes stand beside their lessons.
const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
const quizIds = k => { const at = x => k === 'en' ? DATA.evs.filter(v => v.at === x && v.q.length).map(v => v.id) : []; return [...at('top'), ...SERIES[k].ids.flatMap(id => [...at(id), id]), ...at('end')]; };
const quizRows = k => `<p class="mix"><a href="#quiz-mix-${k}">${T('10 mixed questions', '10 soalan campuran')}</a></p><ol class="track rows">${quizIds(k).map(id => `<li><a class="in" href="#quiz-${id}"><b class="no">${EV[id] ? PLAY : SERIES[k].ids.indexOf(id) + 1}</b><span><strong>${sci(L(quizOf(id).t))}</strong><small>${S.best[id] != null ? T('Best', 'Terbaik') + ` ${S.best[id]}/5` : T('5 questions', '5 soalan')}</small></span>${rowPic(id)}</a></li>`).join('')}</ol>`;
const formOf = k => T(`Form\u00a0${/5$/.test(k) ? 5 : 4}`, `Tingkatan\u00a0${/5$/.test(k) ? 5 : 4}`);
// Form 4 and Form 5 of one SPM subject, each leading to its own list of lessons.
const formRows = x => `<ol class="track rows">${spmKeys(x).map(k => { const d = seriesDone(k), n = SERIES[k].ids.length; return `<li><a class="in" href="#series-${k}"><b class="no">${/5$/.test(k) ? 5 : 4}</b><span><strong>${formOf(k)}</strong><small>${d ? T(`${d} of ${n} lessons started`, `${d} daripada ${n} pelajaran telah dimulakan`) : T(`${n} lessons`, `${n} pelajaran`)}</small></span><img class="pic wide" src="img/${SERIES[k].ids[0]}.webp" alt="" loading="lazy" width="400" height="225"></a></li>`; }).join('')}</ol>`;
const band = (html, cls = '') => `<section class="band ${cls}">${html}</section>`;
const subjGrid = () => `<div class="head"><h2>${T('SPM subjects', 'Mata pelajaran SPM')}</h2></div><p class="lead" style="margin-top:6px">${T('Tap a subject, then choose Form 4 or Form 5. The lessons are in line with the Malaysian syllabus, and more videos are added as they are published.', 'Tekan satu mata pelajaran, kemudian pilih Tingkatan 4 atau 5. Pelajaran ini selaras dengan sukatan Malaysia, dan video baharu ditambah apabila diterbitkan.')}</p>${folds(SUBJ.map(([x, en, bm]) => { const n = spmKeys(x).flatMap(k => SERIES[k].ids).length; return fold('sub-' + x, faced(x, T(en, bm)), T(`${n} lessons`, `${n} pelajaran`), formRows(x)); }).join(''))}`;
const englishBox = () => `<div class="review"><div class="sprouts" aria-hidden="true"><img class="van" src="img/word3.svg${still() ? '#s' : ''}" alt="" width="800" height="450"></div><div><h3><span lang="ms">ACE Class: Belajar English Dwibahasa</span></h3><p>${T('An English class explained in Bahasa Melayu: eight short lessons on the parts of speech, each with a quiz.', 'Kelas bahasa Inggeris yang diterangkan dalam Bahasa Melayu: lapan pelajaran pendek tentang golongan kata, setiap satu berserta kuiz.')}</p></div><a class="btn" href="#english">${T('Open ACE Class', 'Buka ACE Class')}</a></div>`;
const storyCard = ([ph, n, sci1, t, u], i) => `<a class="card photo L4" href="${SITE}${S.lang ? '/ms' : ''}/post/${L(u)}" target="_blank" rel="noopener"><img src="img/g_${ph}.webp" alt="${esc(L(n))}" loading="lazy" width="560" height="420"><div><span class="tag">${T('Story', 'Kisah')} ${i + 1}</span><h3>${L(t)}</h3><p><b>${L(n)}</b>${sci1 === n[0] ? '' : `<br><i>${sci1}</i>`}</p></div></a>`;
const storiesCard = () => `<a class="card L4" href="#stories"><img src="img/g_vanda.webp" alt="" loading="lazy" width="400" height="225"><div><h3>${T('Plant stories', 'Kisah tumbuhan')}</h3><p>${T(`${STORIES.length} short stories about surprising plants.`, `${STORIES.length} kisah pendek tentang tumbuhan yang menakjubkan.`)}</p></div></a>`;
const storiesBand = limit => `<div class="head"><h2>${T('Plant stories', 'Kisah tumbuhan')}</h2>${limit ? `<a href="#stories">${T(`All ${STORIES.length} stories`, `Semua ${STORIES.length} kisah`)}</a>` : ''}</div><p class="lead" style="margin-top:6px;margin-bottom:18px">${T('History, food and medicine, told one plant at a time. Each story opens on scenseme.com.', 'Sejarah, makanan dan perubatan, satu tumbuhan pada satu masa. Setiap kisah dibuka di scenseme.com.')}</p>`;
const guideBand = () => `<h2>${T('Find your course', 'Cari kursus anda')}</h2><p class="lead" style="margin-top:6px;margin-bottom:18px">${T('Which series here helps with which topic. The series go deeper than some courses need, so use them with your own syllabus.', 'Siri yang membantu bagi setiap topik. Siri ini lebih mendalam daripada keperluan sesetengah kursus, jadi gunakannya bersama sukatan anda.')}</p>${folds(GUIDE.map((g, i) => fold('guide-' + i, L(g.t), '', `<section class="guide">${g.d ? `<p>${L(g.d)}</p>` : ''}<dl>${g.p.map(([t, ks]) => [t, ks.filter(k => SERIES[k])]).filter(([, ks]) => ks.length).map(([t, ks]) => `<div><dt>${L(t)}</dt><dd>${ks.map(k => `<a href="#series-${k}">${L(brief(k))}</a>`).join('')}</dd></div>`).join('')}</dl></section>`)).join(''))}`;

// A plant structure beside each section heading: [name], [plant], Latin name, [what it is].
const ORGANS = {
  flower: [['Flower', 'Bunga'], ['rafflesia', 'bunga pakma'], 'Rafflesia arnoldii', ['the largest single flower in the world', 'bunga tunggal terbesar di dunia']],
  samara: [['Samara', 'Samara'], ['angsana', 'angsana'], 'Pterocarpus indicus', ['a winged fruit carried by the wind', 'buah bersayap yang dibawa angin']],
  l1: [['Legume', 'Legum'], ['pea', 'kacang pis'], 'Pisum sativum', ['a pod that splits along both sides', 'buah yang merekah di kedua-dua sisi']],
  l2: [['Schizocarp', 'Skizokarpa'], ['maple', 'mapel'], 'Acer', ['a fruit that separates into one-seeded parts', 'buah yang terpisah kepada bahagian berbiji satu']],
  l3: [['Aggregate fruit', 'Buah agregat'], ['lotus', 'teratai'], 'Nelumbo nucifera', ['many small fruits from one flower', 'banyak buah kecil daripada sekuntum bunga']],
  l4: [['Multiple fruit', 'Buah berbilang'], ['pineapple', 'nanas'], 'Ananas comosus', ['many flowers joined into one fruit', 'banyak bunga bercantum menjadi sebiji buah']],
  english: [['Cypsela', 'Sipsela'], ['dandelion', 'dandelion'], 'Taraxacum officinale', ['a tiny fruit with its own parachute', 'buah kecil dengan payung terjunnya sendiri']],
  quiz: [['Capsule', 'Kapsul'], ['durian', 'durian'], 'Durio zibethinus', ['a fruit that splits open when ripe', 'buah yang merekah apabila masak']],
  gallery: [['Berry', 'Beri'], ['mangosteen', 'manggis'], 'Garcinia mangostana', ['a fleshy fruit from a single ovary', 'buah berisi daripada satu ovari']],
  tools: [['Pitcher', 'Periuk'], ['pitcher plant', 'periuk kera'], 'Nepenthes', ['a leaf shaped into an insect trap', 'daun yang menjadi perangkap serangga']],
  progress: [['Storage taproot', 'Akar tunjang simpanan'], ['carrot', 'lobak merah'], 'Daucus carota', ['a root that stores food', 'akar yang menyimpan makanan']],
  garden: [['Breathing roots (pneumatophores)', 'Akar pernafasan (pneumatofor)'], ['mangrove', 'pokok api-api'], 'Avicennia', ['roots that take in air above the mud', 'akar yang mengambil udara di atas lumpur']],
  who: [['Drupe', 'Drup'], ['coconut', 'kelapa'], 'Cocos nucifera', ['a seed inside a hard stone', 'biji benih di dalam tempurung keras']]};
const organ = (k, head) => { const o = ORGANS[k]; return `<div class="sec"><img src="img/o_${k}.webp" alt="" width="150" height="150"><div>${head}<p class="cap"><b>${L(o[0])}</b>, ${L(o[1])} (<i>${o[2]}</i>): ${L(o[3])}</p></div></div>`; };

/* ---------- the garden: trees, vine and wind ---------- */
// Each garden: [name], its wind, its animals [picture, height in pixels, how far from the left in %, how far off the ground], what grows and lives there, and the height of its tree.
const GARDENS = {
  mixed: [['Mixed colours', 'Pelbagai warna'], 'mixed', [['sunbird', 50, 20, 118], ['butterfly', 36, 44, 92], ['swallow', 32, 8, 150]], ['Hibiscus, sunflower, morning glory and a flame of the forest tree, with a sunbird and butterflies.', 'Bunga raya, bunga matahari, seri pagi dan pokok semarak api, bersama burung kelicap dan rama-rama.'], 262],
  spring: [['Spring', 'Musim bunga'], 'sakura', [['rabbit', 78, 20, 0], ['butterfly', 38, 42, 104], ['bee', 28, 7, 84]], ['Tulips, daffodils, bluebells and a cherry tree, with a rabbit, a butterfly and a bee.', 'Tulip, dafodil, bluebell dan pokok ceri, bersama arnab, rama-rama dan lebah.'], 262],
  summer: [['Summer', 'Musim panas'], 'summer', [['swallow', 38, 26, 112], ['ladybird', 26, 40, 0], ['bee', 28, 7, 86]], ['Lavender, daisies, poppies, sunflowers and an oak, with a butterfly, a ladybird and a bee.', 'Lavender, daisi, popi, bunga matahari dan pokok oak, bersama rama-rama, kumbang kura-kura dan lebah.'], 276],
  autumn: [['Autumn', 'Musim luruh'], 'autumn', [['squirrel', 92, 20, 0], ['hedgehog', 50, 40, 0]], ['Pumpkins, toadstools, chrysanthemums and a maple, with a squirrel and a hedgehog.', 'Labu, cendawan, bunga kekwa dan pokok mapel, bersama tupai dan landak kecil.'], 286],
  winter: [['Winter', 'Musim sejuk'], 'snow', [['snowman', 140, 18, 0], ['robin', 40, 40, 0]], ['Pines stay green all winter, but the birches are bare. With holly, a robin and a snowman.', 'Pokok pain kekal hijau sepanjang musim sejuk, tetapi pokok birch gondol. Bersama holly, burung robin dan orang salji.'], 308],
  rainforest: [['Rainforest', 'Hutan hujan'], 'green', [['hornbill', 98, 16, 0], ['orangutan', 108, 44, 0]], ['Wild banana, torch ginger, pitcher plants, rafflesia and a tall tualang tree on buttress roots, with a hornbill and an orangutan.', 'Pisang liar, kantan, periuk kera, bunga pakma dan pokok tualang yang tinggi dengan akar banir, bersama burung enggang dan orang utan.'], 340],
  savanna: [['Savanna', 'Savana'], 'straw', [['elephant', 128, 14, 0], ['giraffe', 200, 44, 0]], ['African grassland with acacia, baobab, aloe and termite mounds, home to the elephant and the giraffe.', 'Padang rumput Afrika dengan akasia, baobab, aloe dan busut anai-anai, tempat tinggal gajah dan zirafah.'], 326],
  desert: [['Desert', 'Gurun'], 'sand', [['roadrunner', 62, 12, 6], ['tortoise', 48, 46, 4]], ['A North American desert with saguaro, prickly pear, barrel cactus and agave, with a roadrunner and a tortoise.', 'Gurun Amerika Utara dengan kaktus saguaro, <i>Opuntia</i>, kaktus tong dan agave, bersama burung roadrunner dan kura-kura.'], 268],
  tundra: [['Tundra', 'Tundra'], 'fluff', [['reindeer', 128, 16, 0], ['fox', 62, 40, 0], ['bumblebee', 30, 8, 88]], ['Arctic summer, too cold and windy for tall trees. The trees here are dwarfs: dwarf birch and creeping willow, among mossy rocks, lichen, cotton grass, poppies and saxifrage, with a reindeer, an Arctic fox and a bumblebee.', 'Musim panas Artik, terlalu sejuk dan berangin untuk pokok tinggi. Pokok di sini kerdil: birch kerdil dan wili yang menjalar, di celah batu berlumut, liken, rumput kapas, popi dan saxifrage, bersama rusa salji, rubah Artik dan lebah bumble.'], 210]};
const calm = matchMedia('(prefers-reduced-motion:reduce)');
if (S.garden === 'still') { S.still = true; S.garden = 'mixed'; } else if (S.garden === 'sakura') S.garden = 'spring';
const garden = () => GARDENS[S.garden] ? S.garden : 'mixed';
const still = () => S.still ?? calm.matches;
const gardenPick = () => { const now = garden(), chip = k => `<button data-garden="${k}" aria-pressed="${k === now}">${L(GARDENS[k][0])}</button>`, k = Object.keys(GARDENS);
  return `<div class="pick"><p>${T('Choose your garden', 'Pilih taman anda')}</p><div class="chips">${chip(k[0])}<button data-still aria-pressed="${still()}">${T('No movement', 'Tanpa gerakan')}</button></div><p>${T('Four seasons', 'Empat musim')}</p><div class="chips">${k.slice(1, 5).map(chip).join('')}</div><p>${T('Four biomes', 'Empat biom')}</p><div class="chips">${k.slice(5).map(chip).join('')}</div><p class="here" aria-live="polite">${L(GARDENS[now][3])}</p></div>`; };
// The animals move whenever their strip is on the screen, on the same pages as the wind. "No movement" stops them.
let alive = false, seen = false;
const lively = () => { if ($('.bed').classList.toggle('lively', alive && seen)) Hello.start(); };
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; lively(); }, {rootMargin: '0px 0px 270px'}).observe($('.bed'));
// Who lives in each garden: name in English, in Bahasa Melayu, scientific name, and one small fact. It starts with the animal's picture, 'tree' for the big tree, or a plant's places on the strip (0 to 480).
const WHO = {
  mixed: [['sunbird', 'Sunbird', 'Burung Kelicap', 'Cinnyris', ['I sip nectar with my curved bill.', 'Saya menghisap nektar dengan paruh saya yang melengkung.']], [[62, 345], 'Hibiscus', 'Bunga Raya', 'Hibiscus rosa-sinensis', ['I am Malaysia’s national flower.', 'Saya bunga kebangsaan Malaysia.']], ['butterfly', 'Butterfly', 'Rama-rama', '', ['I taste with my feet.', 'Saya merasa dengan kaki saya.']], [[150, 182], 'Sunflower', 'Bunga Matahari', 'Helianthus annuus', ['My head is made of hundreds of tiny flowers.', 'Kepala saya terdiri daripada ratusan bunga kecil.']], ['tree', 'Flame of the Forest', 'Semarak Api', 'Delonix regia', ['I come from Madagascar.', 'Saya berasal dari Madagaskar.']], [[250], 'Morning Glory', 'Seri Pagi', 'Ipomoea', ['I open in the morning and fade by the afternoon.', 'Saya kembang pada waktu pagi dan layu menjelang petang.']], ['swallow', 'Butterfly', 'Rama-rama', '', ['I drink nectar through a long, curly tube.', 'Saya minum nektar melalui tiub panjang yang bergulung.']], [[430], 'Fern', 'Paku Pakis', '', ['I have no flowers. I spread by spores.', 'Saya tiada bunga. Saya membiak dengan spora.']]],
  spring: [['rabbit', 'Rabbit', 'Arnab', 'Oryctolagus cuniculus', ['My front teeth never stop growing.', 'Gigi depan saya tidak berhenti tumbuh.']], [[66, 348], 'Tulip', 'Tulip', 'Tulipa', ['I rest underground as a bulb.', 'Saya berehat di bawah tanah sebagai bebawang.']], ['bee', 'Honey Bee', 'Lebah Madu', 'Apis mellifera', ['I dance to tell my sisters where the flowers are.', 'Saya menari untuk memberitahu lebah lain tempat bunga.']], ['tree', 'Cherry Tree', 'Pokok Ceri', 'Prunus', ['I flower before most of my leaves open.', 'Saya berbunga sebelum kebanyakan daun saya terbuka.']], [[172, 420], 'Daffodil', 'Dafodil', 'Narcissus', ['Please do not eat me. I am poisonous.', 'Jangan makan saya. Saya beracun.']], ['butterfly', 'Butterfly', 'Rama-rama', '', ['I taste with my feet.', 'Saya merasa dengan kaki saya.']], [[252], 'Bluebell', 'Bluebell', 'Hyacinthoides non-scripta', ['I carpet old woodlands in spring.', 'Saya menghampari lantai hutan lama pada musim bunga.']]],
  summer: [['bee', 'Honey Bee', 'Lebah Madu', 'Apis mellifera', ['I dance to tell my sisters where the flowers are.', 'Saya menari untuk memberitahu lebah lain tempat bunga.']], [[36, 350], 'Lavender', 'Lavender', 'Lavandula', ['Bees love my flowers.', 'Lebah suka akan bunga saya.']], ['swallow', 'Butterfly', 'Rama-rama', '', ['I drink nectar through a long, curly tube.', 'Saya minum nektar melalui tiub panjang yang bergulung.']], [[280], 'Poppy', 'Popi', 'Papaver rhoeas', ['My seeds can sleep in the soil for years.', 'Biji benih saya boleh dorman di dalam tanah selama bertahun-tahun.']], ['ladybird', 'Ladybird', 'Kumbang Kura-kura', '', ['I eat aphids, so gardeners like me.', 'Saya makan afid, jadi pekebun suka akan saya.']], ['tree', 'Oak', 'Pokok Oak', 'Quercus', ['I grow from an acorn.', 'Saya tumbuh daripada buah kecil yang bertopi.']], [[108, 406], 'Daisy', 'Daisi', 'Leucanthemum vulgare', ['I look like one flower, but I am many.', 'Saya nampak seperti sekuntum bunga, tetapi sebenarnya banyak.']], [[190, 454], 'Sunflower', 'Bunga Matahari', 'Helianthus annuus', ['My head is made of hundreds of tiny flowers.', 'Kepala saya terdiri daripada ratusan bunga kecil.']]],
  autumn: [['squirrel', 'Red Squirrel', 'Tupai Merah', 'Sciurus vulgaris', ['I bury nuts for the winter.', 'Saya menyimpan kekacang di dalam tanah untuk musim sejuk.']], [[60, 348], 'Pumpkin', 'Labu', 'Cucurbita', ['I am a fruit, because I hold seeds.', 'Saya ialah buah kerana saya ada biji benih.']], ['hedgehog', 'Hedgehog', 'Landak Kecil', 'Erinaceus europaeus', ['I roll into a ball when I am scared.', 'Saya bergulung menjadi bola apabila takut.']], [[210, 396], 'Toadstool', 'Cendawan', 'Amanita muscaria', ['I am a fungus, not a plant. Never eat me.', 'Saya kulat, bukan tumbuhan. Jangan makan saya.']], ['tree', 'Maple', 'Pokok Mapel', 'Acer', ['My seeds spin down like little helicopters.', 'Biji benih saya berputar turun seperti helikopter kecil.']], [[142, 286, 448], 'Chrysanthemum', 'Bunga Kekwa', 'Chrysanthemum', ['I flower when the nights grow long.', 'Saya berbunga apabila malam semakin panjang.']]],
  winter: [['snowman', 'Snowman', 'Orang Salji', '', ['I like it cold. No sunshine, please.', 'Saya suka cuaca sejuk. Jauhkan saya daripada matahari.']], ['tree', 'Pine', 'Pokok Pain', 'Pinus', ['I keep my needles all winter. Shake off my snow!', 'Daun jarum saya kekal sepanjang musim sejuk. Jatuhkan salji saya!']], ['robin', 'Robin', 'Burung Robin', 'Erithacus rubecula', ['I sing even in winter.', 'Saya berkicau walaupun pada musim sejuk.']], [[214, 442], 'Holly', 'Holly', 'Ilex aquifolium', ['Birds eat my berries in winter.', 'Burung makan buah beri saya pada musim sejuk.']], [[150, 384], 'Birch', 'Pokok Birch', 'Betula', ['I drop my leaves to save water.', 'Saya menggugurkan daun untuk menjimatkan air.']]],
  rainforest: [['orangutan', 'Orangutan', 'Orang Utan', 'Pongo', ['I build a new nest almost every night.', 'Saya membina sarang baharu hampir setiap malam.']], [[152, 430], 'Rafflesia', 'Bunga Pakma', 'Rafflesia', ['I smell like rotting meat to attract flies.', 'Saya berbau seperti daging busuk untuk menarik lalat.']], ['hornbill', 'Hornbill', 'Burung Enggang', '', ['I love figs, and I spread their seeds.', 'Saya suka buah ara dan menyebarkan biji benihnya.']], [[264], 'Pitcher Plant', 'Periuk Kera', 'Nepenthes', ['I trap insects to get nitrogen.', 'Saya memerangkap serangga untuk mendapatkan nitrogen.']], ['tree', 'Tualang Tree', 'Pokok Tualang', 'Koompassia excelsa', ['Wild honey bees nest on my branches.', 'Lebah madu liar bersarang di dahan saya.']], [[200], 'Torch Ginger', 'Kantan', 'Etlingera elatior', ['My flower buds go into laksa and <i>nasi kerabu</i>.', 'Kudup bunga saya digunakan dalam laksa dan nasi kerabu.']], [[96, 376], 'Wild Banana', 'Pisang Liar', 'Musa', ['I am a giant herb, not a tree.', 'Saya herba gergasi, bukan pokok berkayu.']], [[46, 318], 'Fern', 'Paku Pakis', '', ['I have no flowers. I spread by spores.', 'Saya tiada bunga. Saya membiak dengan spora.']]],
  savanna: [['elephant', 'African Elephant', 'Gajah Afrika', 'Loxodonta africana', ['I flap my ears to cool down.', 'Saya mengibas telinga untuk menyejukkan badan.']], ['tree', 'Umbrella Acacia', 'Pokok Akasia', 'Vachellia tortilis', ['My thorns do not stop the giraffe.', 'Duri saya tidak dapat menghalang zirafah.']], ['giraffe', 'Giraffe', 'Zirafah', 'Giraffa', ['My neck has seven bones, just like yours.', 'Leher saya ada tujuh tulang, sama seperti leher anda.']], [[62, 356], 'Baobab', 'Baobab', 'Adansonia digitata', ['I store water in my trunk.', 'Saya menyimpan air di dalam batang.']], [[206, 424], 'Termite Mound', 'Busut Anai-anai', '', ['Termites built me from soil and saliva.', 'Anai-anai membina saya daripada tanah dan air liur.']], [[140, 286, 455], 'Aloe', 'Aloe', 'Aloe', ['I store water in my thick leaves.', 'Saya menyimpan air di dalam daun saya yang tebal.']]],
  desert: [['roadrunner', 'Roadrunner', 'Burung Roadrunner', 'Geococcyx californianus', ['I would rather run than fly.', 'Saya lebih suka berlari daripada terbang.']], ['tree', 'Saguaro Cactus', 'Kaktus Saguaro', 'Carnegiea gigantea', ['I grow slowly and can live for 150 years.', 'Saya tumbuh perlahan dan boleh hidup selama 150 tahun.']], ['tortoise', 'Desert Tortoise', 'Kura-kura Gurun', 'Gopherus agassizii', ['I escape the heat in my burrow.', 'Saya berlindung daripada panas di dalam lubang.']], [[158, 364], 'Prickly Pear', 'Kaktus <i>Opuntia</i>', 'Opuntia', ['My green pads are stems, not leaves.', 'Kepingan hijau saya ialah batang, bukan daun.']], [[208, 404], 'Barrel Cactus', 'Kaktus Tong', 'Ferocactus', ['My ribs let me swell when it rains.', 'Rusuk saya membolehkan saya mengembang apabila hujan.']], [[98, 312], 'Agave', 'Agave', 'Agave', ['Most of my kind flower once, then die.', 'Kebanyakan jenis saya berbunga sekali, kemudian mati.']]],
  tundra: [['tree', 'Dwarf Birch', 'Pokok Birch Kerdil', 'Betula nana', ['I am fully grown! Cold and wind keep trees low here.', 'Saya sudah dewasa! Cuaca sejuk dan angin menyebabkan pokok di sini rendah.']], ['reindeer', 'Reindeer', 'Rusa Salji', 'Rangifer tarandus', ['I dig through snow to find lichen.', 'Saya mengorek salji untuk mencari liken.']], [[38, 72, 342], 'Moss', 'Lumut', '', ['I have no true roots. My leaves soak up water.', 'Saya tiada akar sebenar. Daun saya menyerap air.']], ['bumblebee', 'Bumblebee', 'Lebah Bumble', 'Bombus', ['My thick fur keeps me warm. I shiver to heat up.', 'Bulu tebal memanaskan saya. Saya menggigil untuk memanaskan badan.']], [[190], 'Arctic Willow', 'Pokok Wili Artik', 'Salix arctica', ['I am a tree that creeps along the ground.', 'Saya pokok yang menjalar di atas tanah.']], ['fox', 'Arctic Fox', 'Rubah Artik', 'Vulpes lagopus', ['My coat turns white in winter.', 'Bulu saya menjadi putih pada musim sejuk.']], [[120, 374], 'Cotton Grass', 'Rumput Kapas', 'Eriophorum', ['I am a sedge, not a true grass.', 'Saya bukan rumput sebenar. Saya sekeluarga dengan pokok papirus.']], [[418], 'Saxifrage', 'Saxifrage', 'Saxifraga', ['I grow low, out of the cold wind.', 'Saya tumbuh rendah untuk mengelakkan angin sejuk.']], [[264, 460], 'Arctic Poppy', 'Popi Artik', 'Papaver', ['I turn to follow the sun.', 'Saya berpusing mengikut matahari.']], [[56, 326], 'Lichen', 'Liken', '', ['I am a fungus and an alga living together.', 'Saya ialah kulat dan alga yang hidup bersama.']]]};
// One small label at a time says hello, then tells its fact. It follows its owner for a few seconds and goes away. Touching something makes it speak at once.
const Hello = (() => { let q = 0, fact = 0, who = null, spot = 0, off = 0, next = 0, timer = 0;
  const tile = () => innerWidth <= 760 ? 400 : 480;
  // Every place where a plant stands on this screen, as distances from the left edge of the strip.
  const spots = xs => { const t = tile(), w = $('.bed').clientWidth, o = []; for (let k = -4; k < 5; k++) for (const x of xs) { const p = w / 2 - t / 2 + k * t + x * t / 480; if (p > 24 && p < w - 24) o.push(p); } return o; };
  const at = () => { const bed = $('.bed').getBoundingClientRect(), z = tile() / 480; if (Array.isArray(who[0])) return [spot, 62 * z];
    const r = $(who[0] === 'tree' ? '#tree' : `.pal.${who[0]} svg`).getBoundingClientRect(); return [r.left + r.width / 2 - bed.left, who[0] === 'tree' ? r.height * .5 : bed.bottom - r.top + 2]; };
  const place = () => { if (!who) return; const e = $('#hello'), [x, y] = at(), w = e.offsetWidth, W = $('.bed').clientWidth, l = Math.max(8, Math.min(W - w - 8, x - w / 2));
    e.style.transform = `translate(${l}px,${-y - 10}px)`; e.style.setProperty('--tip', Math.max(14, Math.min(w - 14, x - l)) + 'px'); };
  const say = (n, p) => { const s = n && Array.isArray(n[0]) ? p ?? (o => o[Math.floor(Math.random() * o.length)])(spots(n[0])) : 0; if (s === undefined) return false; who = n; spot = s;
    text(`<b>${T('Hi, I’m ', 'Hai, saya ')}${T(n[1], n[2])}!</b>${n[3] ? `<i>${n[3]}</i>` : ''}`); fact = performance.now() + 2600; place(); $('#hello').classList.add('on'); off = fact + 4200; next = off + 2200; return true; };
  const text = h => { $('#hello').innerHTML = `<div>${h}</div>`; };
  const frame = () => { timer = 0; if (!$('.bed').classList.contains('lively')) { hide(); return; } const now = performance.now();
    if (who && fact && now > fact) { fact = 0; text(`<span>${L(who[4])}</span>`); }
    if (who && now > off) $('#hello').classList.remove('on'); if (now > next) { const l = WHO[garden()]; for (let i = 0; i < l.length && !say(l[q++ % l.length]); i++); } place(); timer = requestAnimationFrame(frame); };
  const hide = () => { $('#hello').classList.remove('on'); who = null; };
  return {start() { if (!timer) { next = performance.now() + 1200; timer = requestAnimationFrame(frame); } }, reset() { q = 0; hide(); next = performance.now() + 900; },
    meet(k) { const n = WHO[garden()].find(n => n[0] === k); if (n && who !== n) say(n); else if (n) off = Math.max(off, performance.now() + 2500); },
    near(x, y) { const z = tile() / 480; if (y > 66 * z) return; let best = null, d = 24 * z; for (const n of WHO[garden()]) if (Array.isArray(n[0])) for (const p of spots(n[0])) if (Math.abs(p - x) < d) { d = Math.abs(p - x); best = [n, p]; }
      if (best && (who !== best[0] || Math.abs(spot - best[1]) > 1)) say(...best); }}; })();
// What a tree drops when it is touched: [its shape in BITS, colours, size]. Snow has no outline: round flakes.
const DROPS = {mixed: ['flame', ['#ee5a1a', '#f77f28', '#d94414'], 13], spring: ['sakura', ['#f7a8c0', '#fad3df', '#ffffff'], 13], summer: ['oak', ['#5a9e33', '#74b848', '#3f7a22'], 17], autumn: ['maple', ['#dc6a20', '#f09a28', '#b93a1a', '#f9c846'], 18], rainforest: ['leaflet', ['#4d8f2b', '#7fc04c'], 11], savanna: ['leaflet', ['#8fb545', '#5f8a2b'], 7], winter: ['', ['#ffffff', '#f3f9fd'], 9]};
// Bits fall from a box on the screen to the ground: from its lower edge upwards, a few at a time.
const drop = (r, n) => { const d = DROPS[garden()], bed = $('.bed').getBoundingClientRect(); if (!d) return;
  for (let i = 0; i < n; i++) { const e = document.createElement('i'), k = .7 + Math.random() * .7, x = r.left + r.width * (.1 + .8 * Math.random()) - bed.left, y = r.top + r.height * (.15 + .7 * Math.random()) - bed.top, fall = bed.height - 6 - y, sway = (Math.random() - .5) * 60;
    const c = d[1][i % d[1].length], b = BITS[d[0]]; e.className = b ? 'bit cut' : 'bit'; e.style.cssText = `left:${x}px;top:${y}px;width:${d[2] * k}px;height:${d[2] * k}px${b ? '' : `;border-radius:50%;background:${c}`}`;
    if (b) e.innerHTML = `<svg viewBox="-15 -15 30 30"><path d="${b[0]}" fill="${c}" stroke="#5a2a10" stroke-opacity=".45"/><path d="${b[1]}" fill="none" stroke="#fff" stroke-opacity=".6"/></svg>`; $('.bed').append(e);
    e.animate([{transform: 'none', opacity: 1}, {transform: `translate(${sway}px,${fall * .5}px) rotate(160deg)`, opacity: 1, offset: .55}, {transform: `translate(${sway * .4}px,${fall}px) rotate(330deg)`, opacity: .9}], {duration: 900 + Math.random() * 1100 + fall * 3, delay: Math.random() * 260, easing: 'ease-in', fill: 'both'}).onfinish = () => e.remove(); } };
const restart = (e, c, ms) => { if (e.classList.contains(c)) return false; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); return true; };
// Touch a tree and it shakes: leaves or petals come down, and in winter the snow slides off the pine, then settles again.
const shake = e => { if (!$('.bed').classList.contains('lively')) return;
  const pine = e.target.closest('.pine'), pal = e.target.closest('.pal');
  if (pal) { restart(pal, 'hi', 900); Hello.meet(pal.classList[1]); }
  else if (e.type === 'pointerdown' && e.target === $('.bed')) { const r = $('.bed').getBoundingClientRect(); Hello.near(e.clientX - r.left, r.bottom - e.clientY); }
  else if (pine) { if (restart(pine, 'off', 6500)) { drop(pine.getBoundingClientRect(), pine.closest('#cap') ? 34 : 12); if (pine.closest('#cap')) restart($('#treebox'), 'shaken', 700); } if (pine.closest('#cap')) Hello.meet('tree'); }
  else if (e.target.closest('#touch') && (Hello.meet('tree'), true) && DROPS[garden()] && garden() !== 'winter' && restart($('#treebox'), 'shaken', 1100)) { const r = $('#tree').getBoundingClientRect(); drop({left: r.left, top: r.top, width: r.width, height: r.height * .55}, 26); } };
$('.bed').addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.target === $('.bed') && $('.bed').classList.contains('lively')) { const r = $('.bed').getBoundingClientRect(); Hello.near(e.clientX - r.left, r.bottom - e.clientY); } });
$('.bed').addEventListener('pointerover', shake); $('.bed').addEventListener('pointerdown', shake);
// The wind blows on the home and menu pages only, never on a lesson, quiz question, plant page or search.
// Outlines of falling leaves and petals, about 24 units across, each with its veins: a five-lobed maple leaf, a round-lobed oak leaf, a notched cherry petal, a clawed flame petal, a leaflet.
const BITS = {maple: ['M0.4 6.6L3 7.4L7.8 8.2L6.2 5.7L11.2 2.3L9.5 1.1L11.6 -3.6L8.5 -3L7.5 -4.4L3.8 -0.8L4.9 -6.2L2.8 -5.6L0 -11.1L-2.8 -5.6L-4.9 -6.2L-3.8 -0.8L-7.5 -4.4L-8.5 -3L-11.6 -3.6L-9.5 1.1L-11.2 2.3L-6.2 5.7L-7.8 8.2L-3 7.4L-0.4 6.6Z', 'M0 6.5V-8M0 6.5L8.2-2M0 6.5L-8.2-2'], oak: ['M0 12.7C1.7 11 4 10.2 3.4 8.1C3.1 6.8 6.2 6.4 6.2 4C6.2 2.3 4.5 2.3 5 1.1C5.8-.5 8.6-.1 8.2-3C8-5 5.8-4.6 5.8-5.9C6.6-7.9 6.2-10.4 3.7-10.8C2.5-13.3-2.5-13.3-3.7-10.8C-6.2-10.4-6.6-7.9-5.8-5.9C-5.8-4.6-8-5-8.2-3C-8.6-.1-5.8-.5-5 1.1C-4.5 2.3-6.2 2.3-6.2 4C-6.2 6.4-3.1 6.8-3.4 8.1C-4 10.2-1.7 11 0 12.7Z', 'M0 11V-9M0 6L4 3.5M0 6L-4 3.5M0 0L5.5-3M0 0L-5.5-3'], sakura: ['M0 9C-8 4-7-5-2.5-8L0-5.5L2.5-8C7-5 8 4 0 9Z', ''], flame: ['M-1 12C-1 7-9 3-8-4C-7-10-3-12 0-12C3-12 7-10 8-4C9 3 1 7 1 12Z', 'M0 7V-7M-1 4L-4-6M1 4L4-6'], leaflet: ['M0 11C-5 5-5-5 0-11C5-5 5 5 0 11Z', 'M0 11V-8']};
const Wind = (() => {
  const c = $('#wind'), x = c.getContext('2d'), R = (a, b) => a + Math.random() * (b - a);
  // Each entry is a shape and its colours; pieces take them in turn, so neighbours differ.
  const ORANGE = ['flame', ['#f26126', '#f58a1f', '#e84e1b']], GREEN = ['leaf', ['#5a9e33', '#3f7a22', '#86b84a']], OAK = ['oak', ['#5a9e33', '#3f7a22', '#86b84a']], GOLD = ['leaf', ['#f2a71b', '#e07a1f', '#f4c542']];
  const COL = {
    mixed: [ORANGE, GOLD, ['sakura', ['#f7a8c0', '#f48fb1', '#fad3df']], ['maple', ['#e07a1f', '#f2b632', '#c9401a']], GREEN],
    sakura: [['sakura', ['#f7a8c0', '#ffffff', '#f48fb1', '#fad3df', '#fbc4b0']], ['sakura', ['#fad3df', '#f7a8c0']]],
    summer: [OAK, ['fluff', ['#ffffff', '#f1efe2']], OAK, ['sakura', ['#ffe05c', '#fbd34d']]],
    snow: [['snow', ['#ffffff', '#e3f0fa', '#cfe3f1']]], green: [GREEN, ['leaf', ['#2f7a38', '#7fc04c', '#4d8f2b']]], straw: [['straw', ['#d9ab4a', '#c9962a', '#e6c26a']]],
    sand: [['sand', ['#d9ab6a', '#ecc98f', '#c79a55']]], fluff: [['fluff', ['#ffffff', '#eef3f6']], ['snow', ['#ffffff', '#e3f0fa']]],
    autumn: [['maple', ['#d9661f', '#efa22c', '#b93a1a', '#f4c542']], ['maple', ['#e8892a', '#a8431c', '#d9b13a']]]};
  let kindOf = '', bits = [], puffs = [], id = 0, last = 0, t = 0, w = 0, h = 0, n = 0, next = 3, blow = 0;
  // On for the first 10 seconds, then only while someone is using the page: 5 seconds without a touch, scroll, click or key and it fades out.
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
  // One stroke of breeze: a long wavy line that ends in a curl, drawn as it travels.
  const CURL = Array.from({length: 61}, (_, i) => { const u = i / 60; if (u < .62) { const q = u / .62; return [q * 230, 9 * Math.sin(q * 5)]; } const q = (u - .62) / .38, a = Math.PI / 2 - q * 5.4, d = 26 * (1 - q * .62); return [230 + d * Math.cos(a) + q * 6, 9 * Math.sin(5) - 26 + d * Math.sin(a)]; });
  const breeze = p => { const e = p.k * 1.5, from = Math.max(0, Math.floor((e - .5) * 60)), to = Math.min(60, Math.floor(e * 60)); if (to - from < 2) return;
    x.save(); x.translate(p.x + p.k * 150, p.y); x.scale(p.s, p.s); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [lw, c] of [[5, 'rgba(255,255,255,.75)'], [2.4, 'rgba(120,165,150,.6)']]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); for (let i = from; i <= to; i++) i === from ? x.moveTo(...CURL[i]) : x.lineTo(...CURL[i]); x.stroke(); }
    x.restore(); };
  const whoosh = () => { blow = 1; gusted = performance.now(); next = t + R(8, 12); const m = w < 760 ? 3 : 6; puffs = Array.from({length: m}, (_, i) => ({x: R(-.05, .75) * w, y: (.22 + .7 * (i + R(.1, .9)) / m) * h, s: R(.7, 1.25) * (w < 760 ? .7 : 1), k: -R(0, .45)}));
    const v = $('#vine'); v.classList.add('gust'); setTimeout(() => v.classList.remove('gust'), 1500); };
  const rest = on => { resting = on; document.body.classList.toggle('calm', on); };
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
    id = requestAnimationFrame(step);
  };
  addEventListener('resize', () => { if (id) size(); });
  return k => {
    if (k === kindOf) { if (k) wake(); return; } cancelAnimationFrame(id); id = 0; kindOf = k; c.hidden = !k; if (!k) return;
    size(); bits = Array.from({length: w < 760 ? 7 : 17}, () => born(true)); puffs = []; blow = 0; next = t + 2; rest(false); wake();
  };
})();
// What hangs from the vine changes with the season, like a doodle. Each season runs from its date until the next one.
// xmas: holly, poinsettia, bell on a fir garland. cny: mandarin, plum blossom, pussy willow, lantern on firecrackers (to Chap Goh Mei).
// raya: ketupat, lemang, moon, stars, pelita on bamboo. easter: daffodil, egg, bunny, tulip on a branch in blossom. harvest: paddy, lotus, dates on straw rope.
// fruit: durian, rambutan, mangosteen on a leafy branch. merdeka: bunga raya, flag on a ribbon. deepavali: marigold, jasmine, oil lamp on mango leaves. sprig: morning glory on its own vine.
// The dates live in seasons.json: [first day, season, how many ornaments it has]. The website reads the same file; build.py puts a copy in data.js.
const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
// Every season but the everyday one (sprig) also has its own hanger, rope_<season>.svg.
const [, season, KINDS] = DATA.seasons.filter(s => s[0] <= today).pop() || ['', 'sprig', 3];
if (season !== 'sprig') { $('#vine').classList.add('fest'); $('#vine').style.backgroundImage = `url(img/rope_${season}.svg)`; }
$('#vine').innerHTML = Array.from({length: 14}, (_, i) => `<i style="left:${2 + i * 7}%;--d:${-(i * 1.7 % 5)}s;--n:${3.6 + i * 7 % 5 * .4}s;background-image:url(img/${season}${(i + (KINDS % 2 ? 0 : i / KINDS | 0)) % KINDS}.svg)"></i>`).join('');

/* ---------- pages ---------- */
const P = {
  home() {
    if (!S.level) return hero(['Learn how plants live, in two languages', 'Kenali kehidupan tumbuhan dalam dua bahasa'], null, 'g_harimau', LV[4].cap, `<a class="btn help" href="#start"><span>${T('Not sure where to start?', 'Tidak pasti hendak bermula di mana?')}</span> <span>${T('Let us help you', 'Mari kami bantu')}</span></a>`)
      + band(`${organ('who', `<h2>${T('Who are you learning as?', 'Anda belajar sebagai siapa?')}</h2>`)}${levelCards()}`)
      + band(`<h2>${T('Start with a lesson', 'Mulakan dengan satu pelajaran')}</h2><div class="grid">${['f5v1', 'mn02', 'f4v2', 'mn09'].map(lessonCard).join('')}</div>`, 'alt');
    return P.level(S.level);
  },
  level(n) {
    const v = LV[n], ks = n === 1 ? ['spm4', 'spm5'] : ['ps', 'pt', 'pu', 'tl', 'mn', 'pr'].filter(k => SERIES[k]), started = ks.some(seriesDone), id = nextIn(ks.find(k => seriesDone(k) < SERIES[k].ids.length) || ks[0]);
    const btn = n === 4 ? `<a class="btn" href="#gallery">${T('Open the gallery', 'Buka galeri')}</a>` : n > 1 && !started ? `<a class="btn" href="#learn">${T('See the series in order', 'Lihat siri mengikut turutan')}</a>` : `<a class="btn" href="#lesson-${id}">${started ? T('Next lesson', 'Pelajaran seterusnya') : T('Start the first lesson', 'Mula pelajaran pertama')}</a>`;
    let h = hero(v.h, v.d, v.img, v.cap, btn + `<a class="btn line" href="#who">${T('Change audience', 'Tukar kategori')}</a><a class="find" href="#start">${T('Help me find my way', 'Bantu saya mencari arah')}</a>`, v.t) + band(reviewBox());
    const soon = `<h2>${n === 1 ? T('Being prepared for you', 'Sedang disediakan untuk anda') : T('More to read', 'Lagi untuk dibaca')}</h2><div class="grid">${SOON.filter(s => s.level === n).map(soonCard).join('')}</div>`;
    if (n === 1) h += band(subjGrid(), 'alt') + band(englishBox()) + band(soon, 'alt');
    if (n === 2) h += band(uniList() + pracBox(), 'alt') + band(guideBand()) + band(`<h2>${T('SPM Biology, to refresh the basics', 'Biologi SPM, untuk mengulang asasnya')}</h2><div style="height:18px"></div>${formRows('f')}`, 'alt');
    if (n === 3) h += band(uniList() + pracBox(), 'alt') + band(soon);
    if (n === 4) h += band(`<div class="head"><h2>${T('Plant portraits', 'Potret tumbuhan')}</h2><a href="#gallery">${T('Whole gallery', 'Seluruh galeri')}</a></div><div class="grid pics">${byFamily().slice(0, 4).map(photoCard).join('')}</div>`, 'alt') + band(`${storiesBand(1)}<div class="grid pics">${STORIES.slice(0, 4).map(storyCard).join('')}</div>`) + band(soon, 'alt') + band(`<h2>${T('Why is my plant turning yellow?', 'Mengapakah pokok saya menguning?')}</h2><div class="grid">${['mn07', 'mn09', 'mn19', 'mn14'].map(lessonCard).join('')}</div><p style="margin-top:18px"><a class="btn line" href="#tools">${T('Work out what is in your fertiliser', 'Kira kandungan baja anda')}</a></p>`);
    return h;
  },
  who: () => band(`${organ('who', `<h1>${T('Who are you learning as?', 'Anda belajar sebagai siapa?')}</h1><p class="lead">${T('This changes only what appears first. Nothing is hidden.', 'Pilihan ini hanya mengubah bahan yang muncul dahulu. Tiada apa-apa yang disembunyikan.')}</p>`)}`) + band(levelCards(), 'tight'),
  learn() {
    const order = S.level ? [S.level, ...[1, 2, 3, 4].filter(i => i !== S.level)] : [1, 2, 3, 4];
    return band(`${organ('flower', `<h1>${T('Learn', 'Belajar')}</h1><p class="lead">${T('Tap your group to see its lessons. Every science lesson has a video, a transcript in both languages and a five-question quiz.', 'Tekan kumpulan anda untuk melihat pelajarannya. Setiap pelajaran sains mempunyai video, transkrip dalam dua bahasa dan kuiz lima soalan.')}</p><p><a class="btn line" href="#practicals">${T('Go to the lab practicals', 'Pergi ke amali makmal')}</a></p>`)}`)
      + band(folds(order.map(n => { const body = n === 1 ? subjGrid() + '<div style="height:26px"></div>' + englishBox() : n === 2 ? guideBand() + `<p class="pair"><a href="#series-spm4">${T('SPM Biology Form 4', 'SPM Biologi Tingkatan 4')}</a><a href="#series-spm5">${T('SPM Biology Form 5', 'SPM Biologi Tingkatan 5')}</a></p>` : n === 3 ? uniList() + pracBox() : '', o = ORGANS['l' + n];
        return fold('learn-' + n, `<img src="img/o_l${n}.webp" alt="" width="150" height="150"><b>${L(LV[n].t)}<small>${L([['SPM subjects and ACE Class', 'Mata pelajaran SPM dan ACE Class'], ['Find the series for your course', 'Cari siri bagi kursus anda'], ['Plant physiology series and lab practicals', 'Siri fisiologi tumbuhan dan amali makmal'], ['Plant portraits, stories and gardening', 'Potret, kisah tumbuhan dan perkebunan']][n - 1])}</small></b>`, '',
          `<p class="cap"><b>${L(o[0])}</b>, ${L(o[1])} (<i>${o[2]}</i>): ${L(o[3])}</p>${body && body + '<div style="height:26px"></div>'}<div class="grid">${n === 4 ? portraitCard() + storiesCard() : ''}${SOON.filter(s => s.level === n).map(soonCard).join('')}</div>`, 'aud L' + n, S.level === n); }).join('')), 'alt');
  },
  spm(x) {
    const s = SUBJ.find(y => y[0] === x); if (!s) return P.lost();
    return '<div class="L1">' + band(`<h1>SPM ${T(s[1], s[2])}</h1><p class="lead">${L(SERIES.spm4.d)}</p><p class="row"><a class="btn line" href="#learn">${T('All subjects', 'Semua mata pelajaran')}</a></p>`)
      + band(formRows(x), 'alt') + '</div>';
  },
  stories: () => '<div class="L4">' + band(storiesBand().replace(/h2>/g, 'h1>') + `<div class="grid pics">${STORIES.map(storyCard).join('')}</div>`) + band(`<p>${T('Photos: ScenseMe Phytonica, licence', 'Foto: ScenseMe Phytonica, lesen')} ${out('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}.</p>`, 'alt') + '</div>',
  // One English lesson: text in the reader's language, words and sentences always in both.
  text(id) {
    const l = LES[id], ids = SERIES.en.ids, i = ids.indexOf(id), two = (e, m) => `<b lang="en">${esc(e)}</b><span lang="ms">${esc(m)}</span>`;
    let h = '', open = '';
    for (const [c, e, m] of l.b) {
      const want = c === 'W' ? 'dl' : c === 'X' ? 'ul' : ''; if (open && open !== want) { h += `</${open}>`; open = ''; }
      if (want && !open) { h += c === 'W' ? '<dl class="pairs">' : '<ul class="says">'; open = want; }
      h += c === 'H' ? `<h2>${T(e, m)}</h2>` : c === 'P' ? `<p>${esc(T(e, m))}</p>` : c === 'W' ? `<div><dt lang="en">${esc(e)}</dt><dd lang="ms">${esc(m)}</dd></div>` : c === 'X' ? `<li>${two(e, m)}</li>` : `<div class="note"><b>${T('Bridge to Bahasa Melayu', 'Jambatan ke Bahasa Melayu')}</b><p>${esc(T(e, m))}</p></div>`;
    }
    if (open) h += `</${open}>`;
    return '<div class="L1">' + band(`<div class="lesson"><div>${wordPanel(id, 1)}</div><div><a class="tag" href="#english">ACE Class · ${L(short(id))}</a><h1 style="font-size:clamp(28px,4vw,40px)">${L(l.t)}</h1><p><b>${L(l.n)}</b></p><p>${L(l.s)}</p>
      <div class="row"><a class="btn" href="#quiz-${id}">${T('Take the quiz', 'Jawab kuiz')}</a><button class="btn line" id="watched" aria-pressed="${!!S.watched[id]}">${S.watched[id] ? T('Marked as read', 'Ditandakan sudah dibaca') : T('Mark as read', 'Tandakan sudah dibaca')}</button></div>
      ${S.best[id] != null ? `<p class="status">${T('Best quiz score', 'Markah kuiz terbaik')}: ${S.best[id]}/5</p>` : ''}
      <a class="by" href="#about"><img src="img/nazmin_face.webp" alt=""><span><small>${T('Taught by', 'Diajar oleh')}</small><b>${ME.name}</b><small>${T('Founder of ScenseMe', 'Pengasas ScenseMe')}</small></span></a>
      ${ask(id)}</div></div>`)
      + evBand(id, T('Video for this lesson', 'Video bagi pelajaran ini'))
      + band(`<div class="read eng">${h}</div>`, 'alt')
      + band(`${S.best[id] == null ? nextBox(id, 1) + '<div style="height:18px"></div>' : ''}<div class="row" style="justify-content:space-between">${i ? `<a class="btn line" href="#lesson-${ids[i - 1]}">${T('Previous lesson', 'Pelajaran sebelumnya')}</a>` : '<span></span>'}${i < ids.length - 1 ? `<a class="btn ${S.best[id] == null ? 'line' : ''}" href="#lesson-${ids[i + 1]}">${T('Next lesson', 'Pelajaran seterusnya')}</a>` : `<a class="btn ${S.best[id] == null ? 'line' : ''}" href="#english">${T('All eight lessons', 'Semua lapan pelajaran')}</a>`}</div>`) + '</div>';
  },
  series: k => SERIES[k] ? `<div class="L${SERIES[k].level}">` + band(`<h1>${L(SERIES[k].t)}</h1><p class="lead">${L(SERIES[k].d)}</p><p class="mix"><a href="#quiz-mix-${k}">${T('10 mixed questions', '10 soalan campuran')}</a></p>${lessonRows(SERIES[k].ids)}`) + '</div>' : P.lost(),
  lesson(id, tx) {
    const l = LES[id]; if (!l) return P.lost(); if (l.b) return P.text(id);
    const k = seriesOf(id), ids = SERIES[k].ids, i = ids.indexOf(id);
    if (tx) txLang = tx === 'bm' ? 1 : 0; else if (txFor !== id) txLang = S.lang; txFor = id;
    return `<div class="L${SERIES[k].level} vgrid"><div class="stick">${player(l)}${subLine(l)}</div><div class="rest">` + band(`<div class="info"><a class="tag" href="#series-${k}">${L(brief(k))} · ${L(short(id))}</a><h1 style="font-size:clamp(28px,4vw,40px)">${sci(L(l.t))}</h1>${isSpm(id) ? '' : `<p><b>${sci(L(l.n))}</b></p>`}<p>${sci(L(l.s))}</p>
      <div class="row"><a class="btn" href="#quiz-${id}">${T('Take the quiz', 'Jawab kuiz')}</a><button class="btn line" id="watched" aria-pressed="${!!S.watched[id]}">${S.watched[id] ? T('Marked as watched', 'Ditandakan sudah ditonton') : T('Mark as watched', 'Tandakan sudah ditonton')}</button></div>
      ${S.best[id] != null ? `<p class="status">${T('Best quiz score', 'Markah kuiz terbaik')}: ${S.best[id]}/5</p>` : ''}
      <a class="by" href="#about"><img src="img/nazmin_face.webp" alt=""><span><small>${T('Taught by', 'Diajar oleh')}</small><b>${ME.name}</b><small>${L(ME.role)}</small></span></a>
      ${ask(id)}
      <p>${out(SITE + (S.lang && l.url[0] !== l.url[1] ? '/ms' : '') + '/post/' + L(l.url), T('Sources and image credits on scenseme.com', 'Sumber dan kredit imej di scenseme.com'))}</p></div>`)
      + band(`<div class="head"><h2 id="transcript">${T('Transcript', 'Transkrip')}</h2><div class="seg" role="group" aria-label="${T('Transcript language', 'Bahasa transkrip')}"><button id="tx-en" aria-pressed="${!txLang}">English</button><button id="tx-bm" aria-pressed="${!!txLang}">Bahasa Melayu</button></div></div><div class="read" id="tx" lang="${txLang ? 'ms' : 'en'}">${txHtml(l)}</div>`, 'alt')
      + band(`${S.best[id] == null ? nextBox(id, 1) + '<div style="height:18px"></div>' : ''}<div class="row" style="justify-content:space-between">${i ? `<a class="btn line" href="#lesson-${ids[i - 1]}">${T('Previous lesson', 'Pelajaran sebelumnya')}</a>` : '<span></span>'}${i < ids.length - 1 ? `<a class="btn ${S.best[id] == null ? 'line' : ''}" href="#lesson-${ids[i + 1]}">${T('Next lesson', 'Pelajaran seterusnya')}</a>` : `<a class="btn ${S.best[id] == null ? 'line' : ''}" href="#learn">${T('More lessons', 'Pelajaran lain')}</a>`}</div>`) + '</div></div>';
  },
  practicals() {
    let n = 0;
    return `<div class="L3">` + band(`<h1>${T('Lab practicals', 'Amali makmal')}</h1><p class="lead">${T('Do what you have learned. The practicals follow the order of the lectures, and each one opens its full manual on scenseme.com.', 'Lakukan apa yang telah anda pelajari. Amali ini mengikut turutan kuliah, dan setiap satu ada manual penuh di scenseme.com.')}</p><div class="note" style="margin-top:18px"><b>${T('Before you start', 'Sebelum anda bermula')}</b><p>${T('Read the whole manual, including its safety notes. Some practicals use chemicals, so do them in a laboratory with a teacher or supervisor.', 'Baca keseluruhan manual, termasuk nota keselamatannya. Sesetengah amali menggunakan bahan kimia, jadi lakukan di makmal bersama guru atau penyelia.')}</p></div>`)
      + band(folds(PRAC.map((s, i) => fold('prac-' + i, `<span class="ft"><img class="face mid" src="img/p_${s.p[0].p}.webp" alt="" loading="lazy" width="56" height="56"><span>${L(s.t)}</span></span>`, T(`${s.p.length} ${s.p.length > 1 ? 'practicals' : 'practical'}`, `${s.p.length} amali`), `<ol class="prac">${s.p.map(x => pracCard(x, ++n)).join('')}</ol>`)).join('')), 'alt') + '</div>';
  },
  english: () => '<div class="L1">' + band(`${organ('english', `<h1><span lang="ms">ACE Class: Belajar English Dwibahasa</span></h1><p class="lead">${T('English taught through Bahasa Melayu, open to everyone. Start with the eight parts of speech, one short lesson at a time.', 'Bahasa Inggeris yang diajar melalui Bahasa Melayu, terbuka kepada semua. Mulakan dengan lapan golongan kata, satu pelajaran pendek pada satu masa.')}</p><p><a class="btn" href="#lesson-${nextIn('en')}">${seriesDone('en') ? T('Next lesson', 'Pelajaran seterusnya') : T('Start the first lesson', 'Mula pelajaran pertama')}</a></p>`)}`)
      + evBand('top', T('Introduction video', 'Video pengenalan'))
      + band(`<div class="head"><h2>${T('The eight parts of speech', 'Lapan golongan kata')}</h2><a href="#quiz-mix-en">${T('10 mixed questions', '10 soalan campuran')}</a></div><div style="height:18px"></div>${lessonRows(SERIES.en.ids)}`, 'alt')
      + evBand('end', T('Video on all eight together', 'Video kelapan-lapan golongan kata'))
      + band(`<div class="note"><b>${T('Remember all eight', 'Ingat kelapan-lapannya')}</b><ol class="clues">${CLUE.map((w, i) => `<li style="--w:${WORDC[i]}"><a href="#lesson-en0${i + 1}"><img src="img/word${i + 1}.svg#s" alt="" loading="lazy" width="400" height="225"><span lang="ms"><em>${w[0]}</em>${w.slice(1)}</span><small lang="en">${PARTS[i][0]}</small></a></li>`).join('')}</ol><p>${T('The first letter of each word gives you the part of speech: Noun, Pronoun, Verb, Adjective, Adverb, Preposition, Conjunction, Interjection.', 'Huruf pertama setiap perkataan memberikan golongan katanya: Noun, Pronoun, Verb, Adjective, Adverb, Preposition, Conjunction, Interjection.')}</p></div>`) + '</div>',
  quiz() {
    // One line for each series; a tap opens its lessons. The one opened last is open again on the way back from a quiz.
    const quizFold = (key, t, ks) => {
      const ids = ks.flatMap(quizIds), done = ids.filter(id => S.best[id] != null).length;
      return fold('quiz-' + key, faced(key, t), done ? T(`${done} of ${ids.length} done`, `${done} daripada ${ids.length} siap`) : T(`${ids.length} quizzes`, `${ids.length} kuiz`), ks.length > 1 ? ks.map(k => `<h3 class="form">${formOf(k)}</h3>${quizRows(k)}`).join('') : quizRows(ks[0])); };
    const group = (n, h, inner) => `<div class="L${n}"><h2>${h}</h2><div class="folds">${inner}</div></div>`;
    const uni = () => group(3, T('University plant physiology', 'Fisiologi tumbuhan universiti'), UNI.filter(u => u.k || u.t[0] === 'Plant Growth Regulators').map(u => u.k ? quizFold(u.k, L(u.t), [u.k]) : `<div class="later"><span>${L(u.t)}</span><small>${T('Coming soon', 'Akan datang')}</small></div>`).join(''));
    const spm = () => group(1, T('SPM subjects', 'Mata pelajaran SPM'), SUBJ.map(([x, en, bm]) => quizFold(x, T(en, bm), spmKeys(x))).join(''));
    const eng = () => group(1, 'ACE Class', quizFold('en', T('The eight parts of speech', 'Lapan golongan kata'), ['en']));
    return band(`${organ('quiz', `<h1>${T('Quiz', 'Kuiz')}</h1><p class="lead">${T('Tap a series to see its quizzes. Every answer is explained, and you can switch language in the middle of a quiz.', 'Tekan satu siri untuk melihat kuiznya. Setiap jawapan diterangkan, dan anda boleh menukar bahasa di tengah-tengah kuiz.')}</p>`)}${reviewBox()}`) + (S.level > 1 ? [uni, spm, eng] : [spm, eng, uni]).map((g, i) => band(g(), i % 2 ? '' : 'alt')).join('');
  },
  gallery: () => '<div class="L4">' + band(`${organ('gallery', `<h1>${T('Gallery', 'Galeri')}</h1><p class="lead">${T('Real plants, photographed in Malaysia, Singapore and England. Arranged by plant family, like the playlists on our website and YouTube channel.', 'Tumbuhan sebenar yang difoto di Malaysia, Singapura dan England. Disusun mengikut famili tumbuhan, seperti senarai main di laman web dan saluran YouTube kami.')}</p>`)}<div class="grid pics">${byFamily().map(photoCard).join('')}</div>`) + band(`<p>${T('Photos: ScenseMe Phytonica, licence', 'Foto: ScenseMe Phytonica, lesen')} ${out('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. ${out(CAT + 'plant-portraits', T('See more plant portraits on scenseme.com', 'Lihat lebih banyak potret tumbuhan di scenseme.com'))}</p>`, 'alt') + '</div>',
  plant(id) {
    const g = GAL[id]; if (!g) return P.lost(); const n = byFamily(), i = n.indexOf(g);
    return '<div class="L4">' + band(`<div class="lesson"><div><img src="img/g_${id}.webp" alt="${esc(L([g.en, g.bm]))}" style="width:100%;border-radius:12px"><p class="lead" style="font-size:14px">${T('Photo: ScenseMe Phytonica, CC BY 4.0', 'Foto: ScenseMe Phytonica, CC BY 4.0')}</p></div><div><h1>${L([g.en, g.bm])}</h1><p style="font-size:20px"><i>${g.sci}</i></p><p>${L(g.fact)}</p>
      <dl class="facts"><dt>${T('Bahasa Melayu', 'Bahasa Inggeris')}</dt><dd>${L([g.bm, g.en])}</dd><dt>${T('Family', 'Famili')}</dt><dd>${out(famUrl(g), famName(g))}</dd><dt>${T('Place', 'Tempat')}</dt><dd>${L(g.place)}</dd><dt>${T('Date', 'Tarikh')}</dt><dd>${L(g.date)}</dd></dl>
      <div class="row">${out('https://www.youtube.com/watch?v=' + g.yt, T('Watch on YouTube', 'Tonton di YouTube'), 'btn')}${out(SITE + '/post/' + g.url, T('All photos and the full story', 'Semua foto dan kisah penuh'), 'btn line')}</div></div></div>`)
      + band(`${nextBox(PAIR[id] || 'mn01')}<div style="height:18px"></div><div class="row" style="justify-content:space-between"><a class="btn line" href="#gallery">${T('Back to gallery', 'Kembali ke galeri')}</a><a class="btn line" href="#plant-${n[(i + 1) % n.length].id}">${T('Next plant', 'Tumbuhan seterusnya')}</a></div>`, 'alt') + '</div>';
  },
  tools(a) {
    // #tools-vpd opens that calculator.
    const c = CALCS.find(c => c.id === a); if (c && shownCalc !== a) { for (const k of openFolds.keys()) if (k.startsWith('calc')) openFolds.set(k, false); openFolds.set('calcs-' + c.g, true); openFolds.set('calc-' + a, true); } shownCalc = a;
    return band(identCard(), 'first') + band(`${organ('tools', `<h1>${T('Tools', 'Instrumen')}</h1><p class="lead">${T('A home for ScenseMe apps and simple plant science calculators.', 'Ruang untuk aplikasi ScenseMe dan kalkulator sains tumbuhan yang mudah.')}</p>`)}`) + `<div class="L4">${band(calcHtml(), 'alt')}${band(calcsHtml())}</div>` + band(`<div class="grid">${[
      {level: 3, t: ['Research apps', 'Aplikasi penyelidikan'], d: ['Apps that help students and researchers look at plant measurements.', 'Aplikasi yang membantu pelajar dan penyelidik meneliti ukuran tumbuhan.'], u: PHYS, l: ['Plant physiology series', 'Siri fisiologi tumbuhan']}].map(soonCard).join('')}</div>`);
  },
  progress() {
    const ids = Object.keys(LES), seen = Object.keys(S.seen).length, right = Object.values(S.seen).filter(Boolean).length, miss = Object.keys(S.missed);
    return band(`${organ('progress', `<h1>${T('My progress', 'Kemajuan saya')}</h1>`)}<div class="nums" style="margin-top:22px"><div><b>${ids.filter(i => S.watched[i] && !isEn(i)).length}</b><span>${T('videos watched', 'video ditonton')}</span></div><div><b>${Object.keys(S.best).length}</b><span>${T('quizzes done', 'kuiz selesai')}</span></div><div><b>${seen ? Math.round(right / seen * 100) + '%' : '0'}</b><span>${seen ? T(`right the last time you answered (${right} of ${seen})`, `betul kali terakhir dijawab (${right} daripada ${seen})`) : T('questions answered', 'soalan dijawab')}</span></div></div>`)
      + band(`${organ('garden', `<h2>${T('My garden', 'Taman saya')}</h2><p class="lead">${T('Every lesson has its own plot. Watch the video and a seedling comes up. Do the quiz and it grows leaves. Score 5 out of 5 and it flowers.', 'Setiap pelajaran ada petaknya sendiri. Tonton video dan anak benih pun tumbuh. Jawab kuiz dan daunnya bertambah. Dapatkan 5 daripada 5 dan pokok itu berbunga.')}</p>`)}${folds(Object.keys(SERIES).filter(k => !isExtra(k) || seriesDone(k)).map(plotFold).join('') + (Object.keys(SERIES).some(k => isExtra(k) && !seriesDone(k)) ? fold('plots-more', T('Other SPM subjects and ACE Class', 'Mata pelajaran SPM yang lain dan ACE Class'), '', folds(Object.keys(SERIES).filter(k => isExtra(k) && !seriesDone(k)).map(plotFold).join(''))) : ''))}`, 'alt')
      + band(reviewBox() + (miss.length ? `<h2 style="margin-top:28px">${T('Questions to revisit', 'Soalan untuk diulang')}</h2><p class="lead" style="margin-top:6px;margin-bottom:14px">${T('A question leaves this list after two correct weekly reviews.', 'Soalan dikeluarkan daripada senarai selepas dijawab betul dalam dua ulang kaji mingguan.')}</p><ul style="padding-left:20px;display:grid;gap:8px">${miss.map(k => `<li>${sci(L(Q(k).q))} <a href="#${homeOf(k.split('-')[0])}">${T('Lesson', 'Pelajaran')}</a></li>`).join('')}</ul>` : ''))
      + band(`<div class="note"><b>${T('Your progress is saved only in this browser, on this device.', 'Kemajuan anda disimpan dalam pelayar ini sahaja, pada peranti ini.')}</b><p>${T('If you clear your browsing data or change device, it is lost. No account is needed and nothing is sent to ScenseMe.', 'Jika anda memadamkan data pelayar atau menukar peranti, kemajuan ini akan hilang. Akaun tidak diperlukan dan tiada data dihantar kepada ScenseMe.')}</p>${canSave ? '' : `<p><b>${T('This browser is blocking storage, so nothing is being saved now.', 'Pelayar ini menyekat storan, jadi tiada apa-apa disimpan sekarang.')}</b></p>`}</div><div id="resetbox" class="row" style="margin-top:18px"><button class="btn line" id="reset">${T('Clear my progress', 'Padam kemajuan saya')}</button></div>`, 'alt');
  },
  search(q) {
    if (!q) return band(`${organ('l2', `<h1>${T('Search', 'Cari')}</h1><p class="lead">${T('One search covers English and Bahasa Melayu, and finds related words too.', 'Satu carian meliputi bahasa Inggeris dan Bahasa Melayu, dan turut mencari perkataan berkaitan.')}</p>`)}<div class="chips" style="margin-top:18px">${['yellow leaves', 'akar', 'xylem', 'baja', 'kulat', 'orchid'].map(w => `<button data-q="${w}">${w}</button>`).join('')}</div>`);
    siteLoad();
    // A word the app does not know but the website does is a real word, so spelling waits for the list of posts.
    const ready = Search.site.ready(), r = Search.search(q, asTyped || !ready && siteState !== 'failed');
    const more2 = ready ? Search.site.find(r.fixed || q, S.lang ? 1 : 0, INAPP) : [], tryQ = (w, exact) => `<a href="#search" data-try="${esc(w)}"${exact ? ' data-exact' : ''}>${esc(w)}</a>`;
    const mean = r.suggest.length ? `<p class="mean">${T('Did you mean', 'Adakah anda maksudkan')} ${r.suggest.map(w => tryQ(w)).join(T(' or ', ' atau '))}?</p>` : '';
    const W = [['all', T('All', 'Semua')], ['lesson', T('Lessons', 'Pelajaran')], ['quiz', T('Quiz', 'Kuiz')], ['practical', T('Lab practicals', 'Amali makmal')], ['photo', T('Gallery', 'Galeri')], ['english', 'ACE Class'], ['story', T('Plant stories', 'Kisah tumbuhan')], ['tool', T('Tools', 'Instrumen')], ['soon', T('More', 'Lain-lain')]];
    const has = W.filter(([k]) => k === 'all' || r.list.some(x => x.d.kind === k)); if (!has.some(([k]) => k === kind)) kind = 'all';
    // Lessons first, so a student sees what to watch; quiz questions follow.
    const list = kind === 'all' ? [...r.list.filter(x => x.d.kind !== 'quiz'), ...r.list.filter(x => x.d.kind === 'quiz')] : r.list.filter(x => x.d.kind === kind), show = list.slice(0, more), any = r.list.length;
    const both = any ? `<p class="lead" style="margin-top:8px">${T(`${any} ${any > 1 ? 'results' : 'result'} in this app, in English and Bahasa Melayu.`, `${any} hasil dalam aplikasi ini, dalam bahasa Inggeris dan Bahasa Melayu.`)}${more2.length ? ` <a href="#search" data-jump>${T(`${more2.length} more on scenseme.com`, `${more2.length} lagi di scenseme.com`)}</a>.` : ''}${r.rel.length ? ' ' + T('Related words included: ', 'Termasuk perkataan berkaitan: ') + '<b>' + r.rel.slice(0, 8).map(esc).join(', ') + '</b>.' : ''}</p>` : '';
    const web = 'https://www.scenseme.com/search?q=' + encodeURIComponent(r.fixed || q);
    const row = p => `<li><a class="res post" href="${SITE}${p.ms ? '/ms' : ''}/post/${encodeURI(p.slug)}" target="_blank" rel="noopener"><div><small>${p.lesson ? T('Lesson on scenseme.com', 'Pelajaran di scenseme.com') : T('Post on scenseme.com', 'Hantaran di scenseme.com')}</small><h3 lang="${p.ms ? 'ms' : 'en'}">${sci(esc(p.title))}</h3></div></a></li>`;
    const found = more2.length ? `<ul class="results">${more2.slice(0, moreSite).map(row).join('')}</ul>${more2.length > moreSite ? `<button class="btn line" id="moresite" style="margin-top:18px">${T('Show more', 'Lagi')}</button>` : ''}`
      : ready ? `<p>${any ? T('No other post on scenseme.com matches.', 'Tiada hantaran lain di scenseme.com yang sepadan.') : T('Nothing on scenseme.com matches either. Try a shorter or simpler word.', 'Tiada padanan di scenseme.com juga. Cuba perkataan yang lebih pendek atau mudah.')}</p>`
      : siteState === 'failed' ? `<p>${T('The list of posts could not be loaded. Check your connection, or search on the website.', 'Senarai hantaran tidak dapat dimuatkan. Semak sambungan anda, atau cari di laman web.')}</p>` : `<p>${T('Looking through every post on scenseme.com …', 'Sedang mencari dalam semua hantaran di scenseme.com …')}</p>`;
    return band(`<h1 style="font-size:clamp(26px,4vw,38px)">${T('Results for', 'Hasil carian')} "${esc(q)}"</h1>${r.fixed ? `<p class="mean"><b>${T('Showing results for', 'Menunjukkan hasil untuk')} "${esc(r.fixed)}".</b> ${T('Search only for', 'Cari hanya')} ${tryQ(q, 1)}</p>` : ''}${mean}${both}
      ${any ? `<div class="chips" style="margin:16px auto">${has.length > 2 ? has.map(([k, t]) => `<button data-kind="${k}" aria-pressed="${k === kind}">${t}</button>`).join('') : ''}</div><ul class="results">${show.map(resHtml).join('')}</ul>${list.length > more ? `<button class="btn line" id="more" style="margin-top:18px">${T('Show more', 'Lagi')}</button>` : ''}`
        : `<p style="margin-top:14px">${T('This is not in the app yet.', 'Topik ini belum ada dalam aplikasi.')}${more2.length ? ' ' + T('Here is where to find it on scenseme.com.', 'Anda boleh menemukannya di scenseme.com, seperti di bawah.') : ''}</p>`}`)
      + band(`<h2 id="onsite">${T('On scenseme.com', 'Di scenseme.com')}</h2><p class="lead" style="margin-top:6px;margin-bottom:16px">${T('Lessons, photos and stories on our website.', 'Pelajaran, foto dan kisah di laman web kami.')}</p>${found}<p style="margin-top:18px">${out(web, T('Search the newest posts on the website', 'Cari hantaran terbaharu di laman web'))}</p>`, 'alt');
  },
  about: () => band(`<div class="lesson"><div><img class="me" src="img/nazmin.webp" alt="${T('Dr Nazmin Yaapar examining rhododendron flowers', 'Dr Nazmin Yaapar meneliti bunga rododendron')}"></div><div><span class="tag">${T('Your teacher', 'Guru anda')}</span><h1 style="font-size:clamp(28px,4vw,42px)">${ME.name}</h1><p><b>${L(ME.lead)}</b></p><p class="just">${L(ME.bio)}</p>
      <div class="row">${out(L(ME.page), T('Full profile on scenseme.com', 'Profil penuh di scenseme.com'), 'btn')}<a class="btn line" href="#learn">${T('Start learning', 'Mula belajar')}</a></div></div></div>`)
      + band(`<h2>${T('Qualifications and research', 'Kelayakan dan penyelidikan')}</h2><ul class="parts">${ME.facts.map(f => `<li><b>${L(f[0])}</b><span>${L(f[1])}</span></li>`).join('')}</ul>`, 'alt')
      + band(`<h2>${T('Why I built ScenseMe', 'Mengapa saya membina ScenseMe')}</h2><p class="just">${L(ME.why)}</p><p class="just" style="margin-top:12px">${L(ME.vision)}</p>`),
  privacy: () => band(`<h1>${T('Privacy policy', 'Dasar privasi')}</h1><div class="read" style="margin-top:18px">${PRIVACY.map(p => `<p><b>${L(p[0])}</b><br>${L(p[1])}</p>`).join('')}</div>`),
  // Two quick questions for anyone who feels lost. The answer to the first is the audience, kept on this device only.
  start(n) {
    const step = i => `<p class="lead">${T(`Question ${i} of 2`, `Soalan ${i} daripada 2`)}</p>`, skip = (h, t) => `<p class="skipit"><a href="#${h}">${t}</a></p>`;
    if (!LV[n]) return band(`${organ('samara', `${step(1)}<h1>${T('Who are you?', 'Siapakah anda?')}</h1>`)}<div class="levels short">${[1, 2, 3, 4].map(i => `<a class="level L${i}" href="#start-${i}"><img src="img/${LV[i].img}.webp" alt="" width="560" height="420"><b>${L(LV[i].t)}</b><span>${L(LV[i].d)}</span></a>`).join('')}</div>${skip('learn', T('Skip, I will look around', 'Langkau, saya mahu melihat-lihat dahulu'))}`);
    const go = [[+n === 2 || +n === 3 ? 'learn' : 'lesson-' + nextIn(+n === 1 ? 'spm4' : 'mn'), 'learn', ['Watch a lesson', 'Menonton pelajaran'], ['Start with a short video', 'Mulakan dengan video pendek']],
      ['quiz', 'quiz', ['Try a quiz', 'Mencuba kuiz'], ['Five questions, every answer explained', 'Lima soalan, setiap jawapan diterangkan']],
      ['gallery', 'gallery', ['Look at real plants', 'Melihat tumbuhan sebenar'], ['Twelve plants and their stories', 'Dua belas tumbuhan dan kisahnya']],
      ['unwell', 'tools', ['Find out what is wrong with my plant', 'Mengetahui masalah tumbuhan saya'], ['Yellow leaves, rotting fruit and other clues', 'Daun kuning, buah reput dan petunjuk lain']]];
    return `<div class="L${n}">` + band(`${step(2)}<h1>${T('What would you like to do?', 'Apakah yang anda ingin lakukan?')}</h1><div class="choices">${go.map(([h, k, t, d]) => `<a href="#${h}"><svg viewBox="0 0 24 24" aria-hidden="true">${MENU[k]}</svg><span><b>${L(t)}</b><small>${L(d)}</small></span></a>`).join('')}</div>${skip('home', T('Just show me the home page', 'Tunjukkan halaman utama sahaja'))}`) + '</div>';
  },
  unwell: () => band(`<h1>${T('What is wrong with my plant?', 'Apakah masalah tumbuhan saya?')}</h1><p class="lead">${T('Look at which leaves changed first, then open the lesson that fits best.', 'Perhatikan daun yang mula-mula berubah, kemudian buka pelajaran yang paling sesuai.')}</p><div class="grid">${['mn07', 'mn10', 'mn09', 'mn12'].map(lessonCard).join('')}</div>`) + band(`<h2>${T('Still not sure?', 'Masih tidak pasti?')}</h2>${ask()}`, 'alt'),
  lost: () => band(organ('samara', `<h1>${T('That page is not here', 'Halaman itu tiada')}</h1><p class="lead">${T('The link may be old.', 'Pautan itu mungkin sudah lama.')}</p><p><a class="btn" href="#home">${T('Go to the start', 'Ke halaman utama')}</a></p>`))};
const PRIVACY = [
  [['Who we are', 'Siapa kami'], ['This is the privacy policy of the ScenseMe app (app.scenseme.com and the Android app), made by Dr Muhammad Nazmin Yaapar, ScenseMe. For any question about privacy, write to scenseme@gmail.com. Last changed: 23 December 2026.', 'Ini ialah dasar privasi aplikasi ScenseMe (app.scenseme.com dan aplikasi Android), yang dibuat oleh Dr Muhammad Nazmin Yaapar, ScenseMe. Untuk sebarang soalan tentang privasi, tulis kepada scenseme@gmail.com. Kali terakhir diubah: 23 Disember 2026.']],
  [['No account', 'Tiada akaun'], ['You do not need to sign up or give your name. ScenseMe does not track you in this app, and the app shows no adverts of its own.', 'Anda tidak perlu mendaftar atau memberikan nama. ScenseMe tidak menjejaki anda dalam aplikasi ini, dan aplikasi ini tidak memaparkan iklannya sendiri.']],
  [['Your progress stays with you', 'Kemajuan anda kekal pada anda'], ['Your language, quiz scores, videos marked as watched and garden are saved only in this browser, on this device. They are not sent to ScenseMe. A copy of the pages you open is also kept there, so that the app works without internet. You can delete your progress at any time with "Clear my progress" on the Progress page.', 'Pilihan bahasa, markah kuiz, video yang ditandakan sudah ditonton dan taman anda disimpan dalam pelayar ini sahaja, pada peranti ini. Semuanya tidak dihantar kepada ScenseMe. Salinan halaman yang anda buka turut disimpan di situ supaya aplikasi ini dapat digunakan tanpa internet. Anda boleh memadamkan kemajuan anda pada bila-bila masa dengan butang "Padam kemajuan saya" di halaman Kemajuan.']],
  [['Videos', 'Video'], ['The videos are played by YouTube, which belongs to Google. When you open a lesson or play a video, YouTube receives technical details such as your internet address, and may show its own adverts. Google\'s privacy policy applies to this.', 'Video dimainkan oleh YouTube, milik Google. Apabila anda membuka pelajaran atau memainkan video, YouTube menerima maklumat teknikal seperti alamat internet anda, dan mungkin memaparkan iklannya sendiri. Dasar privasi Google terpakai untuk perkara ini.']],
  [['Where the app is kept', 'Tempat aplikasi ini disimpan'], ['The app is kept on GitHub, which records visitors\' internet addresses for security. All pages are sent over a secure connection (https).', 'Aplikasi ini disimpan di GitHub, yang merekodkan alamat internet pelawat untuk tujuan keselamatan. Semua halaman dihantar melalui sambungan selamat (https).']],
  [['When you send a question', 'Apabila anda menghantar soalan'], ['"Ask a question" opens your own email app. If you send the email, we see your email address and what you wrote, and use them only to answer you. We do not share them with anyone. Write to us at any time if you want your email deleted.', 'Butang "Tanya soalan" membuka aplikasi e-mel anda sendiri. Jika anda menghantar e-mel itu, kami dapat melihat alamat e-mel dan tulisan anda, dan menggunakannya hanya untuk menjawab anda. Kami tidak berkongsi maklumat itu dengan sesiapa. Tulis kepada kami pada bila-bila masa jika anda mahu e-mel anda dipadamkan.']]];
const SLUG19 = LES.mn19.url[0];
const portraitCard = () => `<a class="card photo L4" href="#gallery"><img src="img/g_harimau.webp" alt="" width="560" height="420"><div><h3>${T('Plant portraits', 'Potret tumbuhan')}</h3><p>${T('Twelve plants in the photo gallery.', 'Dua belas tumbuhan dalam galeri foto.')}</p></div></a>`;
// What the app offers, in three short lines. Shown on the first visit, in place of a description.
const OFFER = [['learn', ['Watch short lessons', 'Tonton pelajaran pendek']], ['quiz', ['Test yourself', 'Uji diri anda']], ['gallery', ['Get to know real plants', 'Kenali tumbuhan sebenar']]];
const offer = () => `<ul class="offer">${OFFER.map(([k, t]) => `<li><a href="#${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${MENU[k]}</svg>${L(t)}</a></li>`).join('')}</ul>`;
const hero = (h, d, img, cap, btns, kicker) => `<section class="hero ${d ? '' : 'first'}"><div>${kicker ? `<p><b>${L(kicker)}</b></p>` : ''}<h1>${L(h)}</h1>${d ? `<p>${L(d)}</p>` : offer() + `<div class="row">${btns}</div>`}<p class="motto">${T('Plants: Then, Now and Beyond', 'Tumbuhan: Sejak Dahulu, Sekarang dan Selamanya')}</p>${d && btns ? `<div class="row">${btns}</div>` : ''}</div><figure><img src="img/${img}.webp" alt=""><figcaption>${L(cap)}. ${T('Photo', 'Foto')}: ScenseMe Phytonica, CC BY 4.0</figcaption></figure></section>`;
// The video itself, or a picture that opens YouTube where a player is not allowed.
// Subtitles: off, English or Bahasa Melayu, whichever language the app is in, from the real files on YouTube (content/subs-ms.txt, subs-en.txt).
// Bahasa Melayu from the start in Bahasa Melayu, off in English, until someone chooses. The choice is remembered for each language of the app.
const subHas = (v, l) => l === 'ms' ? v.sub : v.sub_en;
const subWant = () => { const c = S.subs?.[S.lang ? 1 : 0] ?? !!S.lang; return c === true ? 'ms' : c || ''; }; // it was on (true) or off (false) before there was a choice
const subPick = v => subHas(v, subWant()) ? subWant() : '';
const subLine = v => !CAN_EMBED ? '' : `<div class="subs" data-now="${subPick(v)}" role="group" aria-label="${T('Subtitles', 'Sari kata')}"><span class="cc" aria-hidden="true">CC</span><span class="nm">${T('Subtitles', 'Sari kata')}</span><div class="seg">${[['', T('Off', 'Mati')], ['en', 'English'], ['ms', 'Bahasa Melayu']].filter(([l]) => !l || subHas(v, l)).map(([l, t]) => `<button data-subs="${l}" aria-pressed="${subPick(v) === l}"${l ? ` lang="${l}"` : ''}>${t}</button>`).join('')}</div>${v.sub ? '' : `<small>${T('Bahasa Melayu: coming soon', 'Bahasa Melayu: akan datang')}</small>`}</div>`;
// Tells a player that is already open to show or hide them; the video keeps its place.
const YTN = 'https://www.youtube-nocookie.com', post = (f, m) => f.contentWindow.postMessage(JSON.stringify(m), YTN);
const subsOf = f => f.dataset.subs ?? (f.src.match(/cc_lang_pref=(\w+)/)?.[1] || '');
const tellSubs = (f, l) => { for (const [func, ...args] of [['loadModule', 'captions'], ['setOption', 'captions', 'track', l ? {languageCode: l} : {}]]) post(f, {event: 'command', func, args}); };
const player = v => CAN_EMBED ? `<div class="play"><iframe src="https://www.youtube-nocookie.com/embed/${v.yt}?enablejsapi=1${S.lang ? '&amp;hl=ms' : ''}${subPick(v) ? '&amp;cc_load_policy=1&amp;cc_lang_pref=' + subPick(v) : ''}" title="${esc(L(v.t))}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe></div>`
  : out('https://www.youtube.com/watch?v=' + v.yt, `<img src="img/${v.id}.webp" alt=""><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>${T('Watch on YouTube', 'Tonton di YouTube')}</span>`, 'play');
// English Class videos (content/en-video.txt): above, inside or below the eight lessons. A place still waiting for its video says so in one line.
const evTx = (v, i) => `<div class="seg" role="group" aria-label="${T('Transcript language', 'Bahasa transkrip')}"><button data-ev="${v.id}" data-l="0" aria-pressed="${!i}">English</button><button data-ev="${v.id}" data-l="1" aria-pressed="${!!i}">Bahasa Melayu</button></div><div class="read" lang="${i ? 'ms' : 'en'}">${txHtml(v, i)}</div>`;
const evBand = (at, soon, cls = '') => {
  const vs = DATA.evs.filter(v => v.at === at);
  return band(vs.length ? `<div class="evs">${vs.map(v => `<article class="vgrid"><div class="stick">${player(v)}${subLine(v)}</div><div class="rest"><h2>${sci(L(v.t))}</h2><p>${sci(L(v.s))}</p>${v.c ? `<p class="credits">${L(v.c)}</p>` : ''}${v.q.length ? `<div class="row"><a class="btn" href="#quiz-${v.id}">${T('Take the quiz', 'Jawab kuiz')}</a></div>${S.best[v.id] != null ? `<p class="status">${T('Best quiz score', 'Markah kuiz terbaik')}: ${S.best[v.id]}/5</p>` : ''}<div style="height:14px"></div>` : ''}${folds(fold('ev-' + v.id, T('Transcript', 'Transkrip'), '', `<div id="tx-${v.id}">${evTx(v, S.lang)}</div>`))}</div></article>`).join('')}</div>`
    : `<div class="later"><span>${soon}</span><small>${T('Coming soon', 'Akan datang')}</small></div>`, cls); };
let txLang = 0, txFor = '';
// A transcript with blank lines has parts: the first line of each part is its heading, the others are kept as spoken.
const txHtml = (l, i = txLang) => { if (l.tx[i].includes('\n\n')) return l.tx[i].split(/\n{2,}/).map(p => { const [h, ...x] = p.split('\n'); return `<h3>${esc(h)}</h3><div class="lines">${x.map(t => `<p>${sci(t)}</p>`).join('')}</div>`; }).join('');
  const s = l.tx[i].split(/(?<=[.!?])(?<!\b[A-Z]\.)\s+(?=[A-Z0-9])/), o = []; for (let i = 0; i < s.length; i += 4) o.push(`<p>${sci(s.slice(i, i + 4).join(' '))}</p>`); return o.join(''); };

// One gentle suggestion at the end of a page.
const nextBox = (id, quiz) => `<div class="review"><div><p>${T('What next?', 'Apa seterusnya?')}</p><h3>${quiz ? T('See how much you remember', 'Lihat sejauh mana anda ingat') : sci(L(LES[id].t))}</h3><p>${quiz ? T('Five questions, every answer explained.', 'Lima soalan, setiap jawapan diterangkan.') : sci(L(LES[id].s))}</p></div><a class="btn" href="#${quiz ? 'quiz' : 'lesson'}-${id}">${quiz ? T('Take the quiz', 'Jawab kuiz') : T('Open the lesson', 'Buka pelajaran')}</a></div>`;
// The lesson that goes best with each plant photo; the rest lead to the first lesson.
const PAIR = {harimau: 'mn02', embun: 'mn02', langsir: 'f5v2', pisang: 'f5v3', pulasan: 'f5v3', belimbing: 'f5v3', pinang: 'mn12'};

// The video stays in view while the words below it scroll (.stick in app.css). When the same page is drawn again,
// after a change of language or "Mark as watched", everything around the video changes and the video itself plays on.
let painted = '';
// A video that was touched may be playing: it is left alone. One that was not is changed for the new language, with its subtitles.
addEventListener('blur', () => { const f = document.activeElement; if (f?.matches?.('.stick iframe')) f.dataset.on = 1; });
// The player also says so itself: 1 playing, 2 paused, 3 loading.
main.addEventListener('load', e => { if (e.target.matches('.stick iframe')) post(e.target, {event: 'listening', id: 1, channel: 'widget'}); }, true);
addEventListener('message', e => { if (e.origin !== YTN) return; let d; try { d = JSON.parse(e.data); } catch { return; }
  const st = d?.info?.playerState; if (![1, 2, 3].includes(st)) return;
  for (const f of document.querySelectorAll('.stick iframe')) if (f.contentWindow === e.source) { f.dataset.on = 1;
    // YouTube may start in the language of the browser, so the choice is said again once the video really plays.
    if (st === 1 && !f.dataset.told) { f.dataset.told = 1; const say = () => f.isConnected && tellSubs(f, subsOf(f)); say(); setTimeout(say, 1500); } } });
const around = (old, now) => {
  if (old.classList.contains('stick')) { const f = old.querySelector('iframe'), g = now.querySelector('iframe'); if (!f || !g) return; old.querySelector('.subs').replaceWith(now.querySelector('.subs'));
    const had = subsOf(f), want = subsOf(g);
    if (!f.dataset.on && f.getAttribute('src') !== g.getAttribute('src')) f.replaceWith(g); else { f.title = g.title; if (had !== want) { f.dataset.subs = want; tellSubs(f, want); } } return; }
  const a = [...old.children], b = [...now.children];
  a.forEach((x, i) => x.classList.contains('stick') || x.querySelector('.stick') ? around(x, b[i]) : x.replaceWith(b[i]));
};
const shape = e => [...e.children].map(x => x.classList.contains('stick') ? (x.querySelector('iframe') || x.firstElementChild)?.getAttribute('src').split('?')[0] : x.querySelector('.stick') ? shape(x) : 0);
const paint = html => {
  const now = document.createElement('div'); now.innerHTML = html; const stick = now.querySelector('.stick');
  document.body.classList.toggle('vid', !!stick);
  if (stick && CAN_EMBED && painted === location.hash && JSON.stringify(shape(main)) === JSON.stringify(shape(now))) around(main, now);
  else main.innerHTML = html;
  painted = location.hash;
};

/* ---------- where am I ---------- */
// The trail at the top of every inside page: each step before the last can be tapped to go back.
const trail = (r, a) => {
  const nav = k => { const n = NAV.find(x => x[0] === k); return [k, [n[1], n[2]]]; }, ser = k => ['series-' + k, brief(k)], id = a.split('-')[0], l = LES[id];
  const spmStep = k => { const s = SUBJ.find(x => spmKeys(x[0]).includes(k)); return ['spm-' + s[0], ['SPM ' + s[1], 'SPM ' + s[2]]]; };
  const steps = r === 'lesson' && isEn(id) && l ? [nav('english'), ['', short(id)]]
    : r === 'lesson' && isSpm(id) && l ? [spmStep(seriesOf(id)), ['', tagOf(id)]]
    : r === 'spm' && SUBJ.some(s => s[0] === a) ? [nav('learn'), ['', spmStep(spmKeys(a)[0])[1]]]
    : r === 'stories' ? [nav('gallery'), ['', ['Plant stories', 'Kisah tumbuhan']]]
    : r === 'lesson' && l ? [nav('learn'), ser(seriesOf(id)), ['', short(id)]]
    : r === 'series' && SERIES[a] ? [nav('learn'), ser(a)]
    : r === 'quiz' && quizOf(id) ? [nav('quiz'), ['', [0, 1].map(i => brief(seriesOf(id))[i] + ', ' + short(id)[i])]]
    : r === 'quiz' && a ? [nav('quiz'), ['', ['Mixed questions', 'Soalan campuran']]]
    : r === 'practicals' ? [nav('learn'), ['', ['Lab practicals', 'Amali makmal']]]
    : r === 'review' ? [nav('quiz'), ['', ['Weekly review', 'Ulang kaji mingguan']]]
    : r === 'plant' && GAL[a] ? [nav('gallery'), ['', [GAL[a].en, GAL[a].bm]]]
    : r === 'start' ? [['start', ['Find my way', 'Cari arah']], ...(LV[a] ? [['', ['Question 2', 'Soalan 2']]] : [])]
    : NAV.some(n => n[0] === r) ? [nav(r)]
    : ({who: [['', ['Change audience', 'Tukar kategori']]], unwell: [['', ['My plant is unwell', 'Tumbuhan saya tidak sihat']]], about: [['', ['About', 'Perihal']]], privacy: [['', ['Privacy', 'Privasi']]], search: [['', ['Search', 'Carian']]]})[r];
  if (!steps) return '';
  return `<nav class="trail" aria-label="${T('You are here', 'Anda di sini')}"><ol><li><a href="#home">${T('Home', 'Utama')}</a></li>${steps.map(([h, t], i) => `<li>${i === steps.length - 1 ? `<span aria-current="page">${L(t)}</span>` : `<a href="#${h}">${L(t)}</a>`}</li>`).join('')}</ol></nav>`;
};

/* ---------- quiz ---------- */
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function startQuiz(key) {
  let ids;
  if (key === 'review') ids = shuffle(due()).slice(0, 10);
  else if (key.startsWith('mix-')) ids = shuffle((SERIES[key.slice(4)]?.ids || []).flatMap(i => LES[i].q.map(q => q.id))).slice(0, 10);
  else ids = quizOf(key)?.q.map(q => q.id) || [];
  S.cur = {key, i: 0, qs: ids.map(id => ({id, o: shuffle([0, 1, 2, 3]), a: null}))}; save();
}
function answer(o) {
  const c = S.cur, q = c.qs[c.i]; if (q.a !== null) return;
  q.a = o; const ok = o === 0, m = S.missed[q.id]; S.seen[q.id] = ok ? 1 : 0;
  // A missed question is ready at once, then returns weekly until it has been right in two reviews.
  if (!ok) S.missed[q.id] = c.key === 'review' ? {right: 0, next: Date.now() + WEEK} : {right: 0, next: Date.now()};
  else if (m && c.key === 'review') { if (++m.right >= 2) delete S.missed[q.id]; else m.next = Date.now() + WEEK; }
  save();
}
// Our text uses the term in PRPM (Dewan Bahasa dan Pustaka). Where the video says it another way, the answer box tells the student so.
const TERMS = [['akar rambut', 'rambut akar', 'f5v1 f5v2 mn15 a5v3'], ['kepekatan genting', 'kepekatan kritikal', 'mn12'], ['jidal akar', 'tudung akar', 'mn15 a5v3'], ['terturun', 'tereduksi', 'ps02 ps10 pt02 pt04 pt05 pt08 pt09 pt10 pt11 pt12 pt13 pt20 pu03 pu11 pu13 pu19'], ['kedualan gelombang-zarah', 'dualisme gelombang-zarah', 'ps05'], ['selaput berkas', 'seludang berkas', 'ps17 pu08 pu09 pu10 pu12 pu15'], ['zeaxantin', 'zeaxanthin', 'ps18'], ['violaxantin', 'violaxanthin', 'ps18'], ['anteraxantin', 'antheraxanthin', 'ps18'], ['parakuat', 'paraquat', 'ps19'], ['krasulasea', 'krasulase', 'ps20'], ['aktivase', 'activase', 'pt11'], ['enadiol', 'enediol', 'pt04 pt11'], ['enzim pencabangan', 'enzim percabangan', 'pt17'], ['glukan', 'glucan', 'pt18'], ['pemvernalan', 'vernalisasi', 'pr03'], ['kulat', 'fungi', 's5v2 s5v1'], ['makroliang', 'liang makro', 'a4v3 a4v2'], ['mikroliang', 'liang mikro', 'a4v3 a4v2'], ['subtanah', 'tanah bawah', 'a4v1'], ['metamorf', 'metamorfik', 'a4v1'], ['aliran lamina', 'aliran laminar', 's4v1'], ['simporter', 'simpengangkut', 'tl07']];
const videoTerm = (q, id) => { if (!S.lang) return ''; const ours = [q.q, q.e, ...q.a].map(x => x[1]).join(' ').toLowerCase(), hit = TERMS.filter(([a, , ids]) => ids.split(' ').includes(id) && ours.includes(a)); return hit.length ? `<p class="cap">Dalam video: ${hit.map(([a, b]) => `${a} disebut <b>${b}</b>`).join(', ')}.</p>` : ''; };
function quizPage(key) {
  if (!S.cur || S.cur.key !== key) startQuiz(key);
  const c = S.cur, n = c.qs.length, isRev = key === 'review', base = quizOf(key), back = base ? homeOf(key) : 'quiz';
  if (!n) return isRev ? band(`<h1>${T('Weekly review', 'Ulang kaji mingguan')}</h1><div style="margin-top:18px">${reviewBox()}</div>`) : P.lost();
  const name = isRev ? T('Weekly review', 'Ulang kaji mingguan') : base ? sci(L(base.t)) : L(SERIES[key.slice(4)].t) + ': ' + T('mixed questions', 'soalan campuran');
  const lv = base ? SERIES[seriesOf(key)].level : key.startsWith('mix-') ? SERIES[key.slice(4)].level : S.level || 1;
  if (c.i >= n) {
    const right = c.qs.filter(q => q.a === 0).length, wrong = c.qs.filter(q => q.a !== 0);
    if (!c.done) { c.done = 1; if (base) S.best[key] = Math.max(S.best[key] || 0, right); if (isRev) S.lastReview = Date.now(); save(); }
    const k = base && seriesOf(key), at = EV[key]?.at, nx = base && (EV[key] ? at === 'top' && SERIES.en.ids[0] : SERIES[k].ids[SERIES[k].ids.indexOf(key) + 1]);
    return `<div class="L${lv}">` + band(`<div class="quiz"><h1 style="font-size:clamp(24px,4vw,34px)">${name}</h1><p class="score" style="margin:18px 0 6px"><span class="got">${right}</span><img src="img/vine.svg" alt="/"><span class="all">${n}</span></p><p style="margin-bottom:20px">${wrong.length ? (isRev ? T('Missed questions will come back next week.', 'Soalan yang salah akan muncul semula minggu depan.') : T('The questions you missed are saved for your weekly review.', 'Soalan yang salah disimpan untuk ulang kaji mingguan anda.')) : T('All correct. Well done!', 'Semua betul. Syabas!')}</p>
      ${wrong.map(q => `<div class="why"><b>${sci(L(Q(q.id).q))}</b><p><b class="ok">${sci(L(Q(q.id).a[0]))}</b></p><p>${sci(L(Q(q.id).e))}</p></div>`).join('')}
      <div class="row">${nx ? `<a class="btn" href="#lesson-${nx}">${at ? T('Start the first lesson', 'Mula pelajaran pertama') : T('Next lesson', 'Pelajaran seterusnya')}</a>` : LES[at] ? `<a class="btn" href="#lesson-${at}">${T('Go back to the lesson', 'Kembali ke pelajaran')}</a>` : `<a class="btn" href="#quiz">${T('More quizzes', 'Kuiz lain')}</a>`}${isRev ? '' : `<button class="btn line" id="again">${T('Try again', 'Cuba lagi')}</button>`}<a href="#progress">${T('My progress', 'Kemajuan saya')}</a></div></div>`) + '</div>';
  }
  const it = c.qs[c.i], q = Q(it.id), done = it.a !== null;
  return `<div class="L${lv}">` + band(`<div class="quiz"><div class="qhead"><div class="head"><p>${name}</p><a href="#${back}">${T('Leave', 'Keluar')}</a></div><div class="grow" role="img" aria-label="${T('Question', 'Soalan')} ${c.i + 1}/${n}"><i style="width:${(c.i + (done ? 1 : 0)) / n * 100}%"></i></div><p>${T('Question', 'Soalan')} ${c.i + 1} ${T('of', 'daripada')} ${n}</p></div>
    <h1 id="question" tabindex="-1" style="font-size:clamp(22px,3.4vw,30px);line-height:1.3">${sci(L(q.q))}</h1><div class="opts">${it.o.map((o, i) => `<button data-o="${o}" ${done ? 'disabled' : ''} class="${done ? o === 0 ? 'right' : o === it.a ? 'wrong' : '' : ''}"><b>${'ABCD'[i]}</b><span>${sci(L(q.a[o]))}${done && o === 0 ? ` <span class="vh">(${T('correct answer', 'jawapan betul')})</span>` : ''}</span></button>`).join('')}</div>
    <div aria-live="polite">${done ? `<div class="why"><b class="${it.a === 0 ? 'ok' : 'no'}">${it.a === 0 ? T('Correct', 'Betul') : T('Not quite', 'Belum tepat')}</b><p>${sci(L(q.e))}</p>${videoTerm(q, it.id.split('-')[0])}<p><a href="#${homeOf(it.id.split('-')[0])}">${T('Go back to the lesson', 'Kembali ke pelajaran')}</a></p></div><button class="btn" id="next">${c.i + 1 < n ? T('Next question', 'Soalan seterusnya') : T('See my score', 'Lihat markah')}</button>` : ''}</div></div>`) + '</div>';
}

/* ---------- fertiliser label calculator ---------- */
// A label gives nitrogen (N), phosphate (P₂O₅) and potash (K₂O) as percentages. Phosphorus is 0.4364 of P₂O₅ and potassium is 0.8301 of K₂O.
const calc = {n: 15, p: 15, k: 15, kg: 50};
const num = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toString();
const wt = x => x > 0 && x < 1 ? `${num(x * 1000, x < .01 ? 2 : 1)} g` : `${num(x)} kg`; // under 1 kg reads better in grams
function calcOut() {
  const {n, p, k, kg} = calc, bad = [n, p, k, kg].some(v => !Number.isFinite(v) || v < 0);
  if (bad) return `<p>${T('Fill in all four boxes with numbers.', 'Isikan keempat-empat kotak dengan nombor.')}</p>`;
  if (n + p + k > 100) return `<p>${T('The three label numbers cannot add up to more than 100.', 'Jumlah tiga nombor pada label tidak boleh melebihi 100.')}</p>`;
  const row = (name, pc, f, from) => { const a = kg * pc / 100, r = a * (f || 1);
    return `<li><b>${name}</b><strong>${wt(r)}</strong><small>${wt(kg)} × ${num(pc)} ÷ 100 = ${wt(a)}${f ? ` ${from}. ${wt(a)} × ${f} = ${wt(r)}` : ''}</small></li>`; };
  return `<ul class="sums">${row(T('Nitrogen (N)', 'Nitrogen (N)'), n)}${row(T('Phosphorus (P)', 'Fosforus (P)'), p, .4364, T('of phosphate (P₂O₅)', 'fosfat (P₂O₅)'))}${row(T('Potassium (K)', 'Kalium (K)'), k, .8301, T('of potash (K₂O)', 'kalium oksida (K₂O)'))}</ul>`;
}
const calcHtml = () => { const box = (k, l) => `<label><span>${l}</span><input type="number" inputmode="decimal" min="0" ${k === 'kg' ? '' : 'max="100"'} step="any" data-calc="${k}" value="${Number.isFinite(calc[k]) ? calc[k] : ''}"></label>`;
  return `<h2>${T('Fertiliser label calculator', 'Kalkulator label baja')}</h2><p class="lead">${T('Type the three numbers on the bag, such as 15-15-15, and the weight of fertiliser.', 'Taipkan tiga nombor pada beg, contohnya 15-15-15, dan berat baja.')}</p><div class="calc"><div class="boxes">${box('n', T('Nitrogen, first number', 'Nitrogen, nombor pertama'))}${box('p', T('Phosphate, second number', 'Fosfat, nombor kedua'))}${box('k', T('Potash, third number', 'Kalium oksida, nombor ketiga'))}${box('kg', T('Weight of fertiliser (kg)', 'Berat baja (kg)'))}</div><div id="calcout" aria-live="polite">${calcOut()}</div></div><div class="note"><b>${T('Why the second and third numbers shrink', 'Mengapa nombor kedua dan ketiga mengecil')}</b><p>${T('The label counts phosphorus and potassium as oxides, P₂O₅ and K₂O, which also contain oxygen. The calculator takes the oxygen out. This tells you what is in the bag, not how much your plants need.', 'Label mengira fosforus dan kalium sebagai oksida, P₂O₅ dan K₂O, yang turut mengandungi oksigen. Kalkulator ini menolak bahagian oksigen itu. Hasilnya menunjukkan kandungan dalam beg, bukan jumlah yang diperlukan oleh tumbuhan anda.')} <a href="#lesson-mn19">${T('Learn to read a label', 'Belajar membaca label')}</a></p></div>`; };

/* ---------- plant calculators: our own, from published formulas ---------- */
// Up to four figures, or whole numbers from 1,000 up.
const nf = x => { const a = Math.abs(x); return (a >= 1000 ? Math.round(x) : Number(x.toPrecision(4))).toLocaleString('en-GB', {maximumFractionDigits: 8}).replace('-', '−'); };
// i: boxes [key, name, first value, lowest, highest]. f: works out {bad} or {o: answers [name, value], w: steps, n: notes}. src: where the formula comes from.
const CALCS = [
  {g: 0, id: 'density', t: ['Plants in rows', 'Tanaman dalam barisan'], d: ['How many plants fit on the land at a chosen spacing (plant density).', 'Bilangan tanaman yang muat pada jarak tanaman yang dipilih (kepadatan tanaman).'],
    i: [['r', ['Between rows (cm)', 'Antara barisan (cm)'], 75, 1, 5000], ['p', ['Between plants in a row (cm)', 'Antara tanaman dalam barisan (cm)'], 25, 1, 5000], ['a', ['Area (m²)', 'Luas (m²)'], 10000, .01, 1e8]],
    f: ({r, p, a}) => { const one = r / 100 * p / 100, n = a / one; return {o: [[['Plants needed', 'Tanaman diperlukan'], nf(Math.round(n))], [['Plants per hectare', 'Tanaman sehektar'], nf(Math.round(10000 / one))]],
      w: [[`Ground for one plant: ${nf(r / 100)} m × ${nf(p / 100)} m = ${nf(one)} m²`, `Tanah bagi satu tanaman: ${nf(r / 100)} m × ${nf(p / 100)} m = ${nf(one)} m²`], [`Plants: ${nf(a)} m² ÷ ${nf(one)} m² = ${nf(n)}`, `Tanaman: ${nf(a)} m² ÷ ${nf(one)} m² = ${nf(n)}`], [`One hectare is 10,000 m²: 10,000 ÷ ${nf(one)} = ${nf(10000 / one)}`, `Satu hektar ialah 10,000 m²: 10,000 ÷ ${nf(one)} = ${nf(10000 / one)}`]]}; },
    src: [['University of Maryland Extension, G-2', 'https://extension.umd.edu/sites/extension.umd.edu/files/2021-03/G-2.pdf']]},
  {g: 0, id: 'triangle', t: ['Triangular planting, such as oil palm', 'Tanaman segi tiga, seperti kelapa sawit'], d: ['Every plant stands at the same distance from all its neighbours.', 'Setiap tanaman berada pada jarak yang sama daripada semua jirannya.'],
    i: [['d', ['Distance between plants (m)', 'Jarak antara tanaman (m)'], 9, .01, 100], ['a', ['Area (m²)', 'Luas (m²)'], 10000, .01, 1e8]],
    f: ({d, a}) => { const row = d * Math.sqrt(3) / 2, one = d * row, n = a / one; return {o: [[['Plants needed', 'Tanaman diperlukan'], nf(Math.round(n))], [['Plants per hectare', 'Tanaman sehektar'], nf(Math.round(10000 / one))]],
      w: [[`Distance between rows: ${nf(d)} m × 0.866 = ${nf(row)} m (0.866 is the height of a triangle whose three sides are 1)`, `Jarak antara barisan: ${nf(d)} m × 0.866 = ${nf(row)} m (0.866 ialah tinggi segi tiga yang ketiga-tiga sisinya 1)`], [`Ground for one plant: ${nf(d)} m × ${nf(row)} m = ${nf(one)} m²`, `Tanah bagi satu tanaman: ${nf(d)} m × ${nf(row)} m = ${nf(one)} m²`], [`Plants: ${nf(a)} m² ÷ ${nf(one)} m² = ${nf(n)}`, `Tanaman: ${nf(a)} m² ÷ ${nf(one)} m² = ${nf(n)}`]]}; },
    src: [['Optimum oil palm planting density in West Africa, OCL 2018', 'https://www.ocl-journal.org/articles/ocl/full_html/2018/02/ocl170049/ocl170049.html']]},
  {g: 0, id: 'seed', t: ['Seed needed', 'Biji benih diperlukan'], d: ['Allows for seeds that do not germinate and seedlings that do not come up (seeding rate).', 'Mengambil kira biji benih yang tidak bercambah dan anak benih yang tidak muncul (kadar penyemaian).'],
    i: [['p', ['Plants wanted per m²', 'Tanaman dikehendaki setiap m²'], 125, .01, 10000], ['w', ['Weight of 1,000 seeds (g)', 'Berat 1,000 biji benih (g)'], 45, .001, 20000], ['g', ['Germination (%)', 'Percambahan (%)'], 95, 1, 100], ['e', ['Of those, come up in the field (%)', 'Daripadanya, muncul di ladang (%)'], 90, 1, 100], ['a', ['Area (m²)', 'Luas (m²)'], 10000, .01, 1e8]],
    f: ({p, w, g, e, a}) => { const ok = g * e / 100, s = p / (ok / 100), m = s * w / 1000, k = m * a / 1000; return {o: [[['Seed to buy', 'Biji benih perlu dibeli'], wt4(k)], [['Per hectare', 'Sehektar'], wt4(m * 10)]],
      w: [[`Seeds that become plants: ${nf(g)} × ${nf(e)} ÷ 100 = ${nf(ok)}%`, `Biji benih yang menjadi tanaman: ${nf(g)} × ${nf(e)} ÷ 100 = ${nf(ok)}%`], [`Seeds to sow on 1 m²: ${nf(p)} × 100 ÷ ${nf(ok)} = ${nf(s)}`, `Biji benih untuk 1 m²: ${nf(p)} × 100 ÷ ${nf(ok)} = ${nf(s)}`], [`Their weight: ${nf(s)} × ${nf(w)} g ÷ 1,000 = ${nf(m)} g on 1 m²`, `Beratnya: ${nf(s)} × ${nf(w)} g ÷ 1,000 = ${nf(m)} g bagi 1 m²`], [`For ${nf(a)} m²: ${nf(m)} g × ${nf(a)} = ${nf(m * a)} g${k < 1 ? '' : ` = ${nf(k)} kg`}`, `Bagi ${nf(a)} m²: ${nf(m)} g × ${nf(a)} = ${nf(m * a)} g${k < 1 ? '' : ` = ${nf(k)} kg`}`]]}; },
    src: [['Foundation for Arable Research, New Zealand', 'https://www.far.org.nz/resources/seed-rate-calculation']]},
  {g: 0, id: 'grain', t: ['Grain yield, such as rice', 'Hasil bijian, seperti padi'], d: ['Estimates the harvest from counts taken in the field.', 'Menganggarkan hasil daripada kiraan di ladang.'],
    i: [['h', ['Panicles or ears per m²', 'Bulir setiap m²'], 300, 1, 3000], ['g', ['Grains on each', 'Biji pada setiap bulir'], 100, 1, 2000], ['f', ['Filled grains (%)', 'Biji berisi (%)'], 85, 0, 100], ['w', ['Weight of 1,000 grains (g)', 'Berat 1,000 biji (g)'], 25, .1, 1000]],
    f: ({h, g, f, w}) => { const n = h * g * f / 100, m = n * w / 1000; return {o: [[['Grain yield per hectare', 'Hasil bijian sehektar'], nf(m / 100) + ' t'], [['On 1 m²', 'Pada 1 m²'], nf(m) + ' g']],
      w: [[`Filled grains on 1 m²: ${nf(h)} × ${nf(g)} × ${nf(f)} ÷ 100 = ${nf(n)}`, `Biji berisi pada 1 m²: ${nf(h)} × ${nf(g)} × ${nf(f)} ÷ 100 = ${nf(n)}`], [`Their weight: ${nf(n)} × ${nf(w)} g ÷ 1,000 = ${nf(m)} g`, `Beratnya: ${nf(n)} × ${nf(w)} g ÷ 1,000 = ${nf(m)} g`], [`1 g on 1 m² is 10 kg on 1 hectare: ${nf(m)} × 10 = ${nf(m * 10)} kg, or ${nf(m / 100)} tonnes (t)`, `1 g pada 1 m² ialah 10 kg pada 1 hektar: ${nf(m)} × 10 = ${nf(m * 10)} kg, iaitu ${nf(m / 100)} tan (t)`]],
      n: [['This is what stands in the field. Losses at harvest and in drying are not taken off.', 'Ini ialah hasil yang ada di ladang. Kehilangan semasa penuaian dan pengeringan tidak ditolak.']]}; },
    src: [['University of California, UC Rice Blog', 'https://ucanr.edu/node/159585']]},
  {g: 1, id: 'need', t: ['Fertiliser needed', 'Baja diperlukan'], d: ['From the nutrient your crop needs to the fertiliser you must weigh.', 'Daripada nutrien yang diperlukan tanaman kepada baja yang perlu ditimbang.'],
    i: [['r', ['Nutrient needed (kg per hectare)', 'Nutrien diperlukan (kg sehektar)'], 100, .01, 5000], ['c', ['That nutrient on the label (%)', 'Nutrien itu pada label (%)'], 46, .1, 100], ['a', ['Area (m²)', 'Luas (m²)'], 10000, .01, 1e8]],
    f: ({r, c, a}) => { const h = r * 100 / c, k = h * a / 10000; return {o: [[['Fertiliser for this area', 'Baja bagi luas ini'], wt4(k)], [['Per hectare', 'Sehektar'], wt4(h)]],
      w: [[`Per hectare: ${nf(r)} kg × 100 ÷ ${nf(c)} = ${nf(h)} kg of fertiliser`, `Sehektar: ${nf(r)} kg × 100 ÷ ${nf(c)} = ${nf(h)} kg baja`], [`For ${nf(a)} m²: ${nf(h)} kg × ${nf(a)} ÷ 10,000 = ${wt4(k)}`, `Bagi ${nf(a)} m²: ${nf(h)} kg × ${nf(a)} ÷ 10,000 = ${wt4(k)}`]],
      n: [['Urea is 46% nitrogen. For phosphorus and potassium, use advice given as P₂O₅ and K₂O, as on the label.', 'Urea mengandungi 46% nitrogen. Bagi fosforus dan kalium, gunakan syor dalam bentuk P₂O₅ dan K₂O, seperti pada label.']]}; },
    src: [['Government of Manitoba, Soil Fertility Guide', 'https://gov.mb.ca/agriculture/crops/soil-fertility/soil-fertility-guide/calculating-fertilizer-rates.html']]},
  {g: 1, id: 'volume', t: ['Soil, compost or mulch', 'Tanah, kompos atau sungkup'], d: ['How much fills a bed or covers it, and how many bags to buy.', 'Banyaknya untuk mengisi atau menutup batas, dan bilangan beg yang perlu dibeli.'],
    i: [['l', ['Length (m)', 'Panjang (m)'], 4, .01, 10000], ['b', ['Width (m)', 'Lebar (m)'], 1.2, .01, 10000], ['d', ['Depth (cm)', 'Kedalaman (cm)'], 5, .1, 500], ['s', ['One bag holds (litres)', 'Isi satu beg (liter)'], 50, .1, 5000]],
    f: ({l, b, d, s}) => { const v = l * b * d / 100, L1 = v * 1000, n = L1 / s; return {o: [[['Volume', 'Isi padu'], nf(L1) + T(' litres', ' liter')], [['Bags to buy', 'Beg perlu dibeli'], nf(Math.ceil(n - 1e-9))]],
      w: [[`Area: ${nf(l)} m × ${nf(b)} m = ${nf(l * b)} m²`, `Luas: ${nf(l)} m × ${nf(b)} m = ${nf(l * b)} m²`], [`Volume: ${nf(l * b)} m² × ${nf(d / 100)} m = ${nf(v)} m³, which is ${nf(L1)} litres`, `Isi padu: ${nf(l * b)} m² × ${nf(d / 100)} m = ${nf(v)} m³, iaitu ${nf(L1)} liter`], [`Bags: ${nf(L1)} ÷ ${nf(s)} = ${nf(n)}, rounded up`, `Beg: ${nf(L1)} ÷ ${nf(s)} = ${nf(n)}, dibundarkan ke atas`]]}; },
    src: [['Iowa State University Extension', 'https://yardandgarden.extension.iastate.edu/how-to/how-determine-amount-mulch-needed-garden-bed']]},
  {g: 2, id: 'gdd', t: ['Growing degree days', 'Hari darjah pertumbuhan'], d: ['Adds up the warmth a crop has received.', 'Menjumlahkan kehangatan yang diterima oleh tanaman.'],
    i: [['x', ['Highest temperature of the day (°C)', 'Suhu tertinggi hari itu (°C)'], 33, -60, 60], ['n', ['Lowest temperature of the day (°C)', 'Suhu terendah hari itu (°C)'], 24, -60, 60], ['b', ['Base temperature of the crop (°C)', 'Suhu asas tanaman (°C)'], 10, -10, 30], ['d', ['Number of days like this', 'Bilangan hari seperti ini'], 30, 1, 1000]],
    f: ({x, n, b, d}) => { if (n > x) return {bad: ['The lowest temperature cannot be above the highest.', 'Suhu terendah tidak boleh melebihi suhu tertinggi.']}; const m = (x + n) / 2, g = Math.max(0, m - b); return {o: [[['Degree days in one day', 'Hari darjah dalam sehari'], nf(g) + ' °C d'], [['In all the days', 'Dalam semua hari itu'], nf(g * d) + ' °C d']],
      w: [[`Average temperature: (${nf(x)} + ${nf(n)}) ÷ 2 = ${nf(m)} °C`, `Suhu purata: (${nf(x)} + ${nf(n)}) ÷ 2 = ${nf(m)} °C`], m > b ? [`Above the base: ${nf(m)} − ${nf(b)} = ${nf(g)} °C d`, `Melebihi suhu asas: ${nf(m)} − ${nf(b)} = ${nf(g)} °C d`] : [`The average is not above the base, so this day counts as 0`, `Purata tidak melebihi suhu asas, maka hari ini dikira 0`], [`Total: ${nf(g)} × ${nf(d)} = ${nf(g * d)} °C d`, `Jumlah: ${nf(g)} × ${nf(d)} = ${nf(g * d)} °C d`]],
      n: [['Below the base temperature a crop hardly develops. About 10 °C is used for rice, maize and beans.', 'Di bawah suhu asas, tanaman hampir tidak berkembang. Kira-kira 10 °C digunakan bagi padi, jagung dan kacang.'], ['No upper limit is used here. For maize, many guides count any temperature above 30 °C as 30 °C.', 'Tiada had atas digunakan di sini. Bagi jagung, banyak panduan mengira sebarang suhu melebihi 30 °C sebagai 30 °C.']]}; },
    src: [['University of Florida IFAS, AE428', 'https://ask.ifas.ufl.edu/publication/AE428'], ['McMaster and Wilhelm 1997', 'https://digitalcommons.unl.edu/usdaarsfacpub/83']]},
  {g: 2, id: 'vpd', t: ['Vapour pressure deficit (VPD)', 'Defisit tekanan wap (VPD)'], d: ['How strongly the air pulls water out of a leaf.', 'Sekuat mana udara menarik air keluar daripada daun.'],
    i: [['t', ['Air temperature (°C)', 'Suhu udara (°C)'], 30, 0, 60], ['h', ['Relative humidity (%)', 'Kelembapan relatif (%)'], 70, 0, 100], ['l', ['Leaf temperature (°C)', 'Suhu daun (°C)'], 30, 0, 60]],
    f: ({t, h, l}) => { const es = c => .6108 * Math.exp(17.27 * c / (c + 237.3)), a = es(t), e = a * h / 100, s = es(l), v = s - e; return {o: [[['VPD of the air', 'VPD udara'], nf3(a - e) + ' kPa'], [['From leaf to air', 'Dari daun ke udara'], nf3(v) + ' kPa']],
      w: [[`Saturation vapour pressure at ${nf(t)} °C, the most vapour the air can have: 0.6108 × e^(17.27 × ${nf(t)} ÷ (${nf(t)} + 237.3)) = ${nf3(a)} kPa (e is 2.718)`, `Tekanan wap tepu pada ${nf(t)} °C, iaitu wap paling banyak yang boleh ada dalam udara: 0.6108 × e^(17.27 × ${nf(t)} ÷ (${nf(t)} + 237.3)) = ${nf3(a)} kPa (e ialah 2.718)`], [`Vapour in the air now: ${nf3(a)} × ${nf(h)} ÷ 100 = ${nf3(e)} kPa`, `Wap dalam udara sekarang: ${nf3(a)} × ${nf(h)} ÷ 100 = ${nf3(e)} kPa`], [`VPD of the air: ${nf3(a)} − ${nf3(e)} = ${nf3(a - e)} kPa`, `VPD udara: ${nf3(a)} − ${nf3(e)} = ${nf3(a - e)} kPa`], [`Inside a leaf at ${nf(l)} °C the air is full of vapour, ${nf3(s)} kPa: ${nf3(s)} − ${nf3(e)} = ${nf3(v)} kPa`, `Di dalam daun pada ${nf(l)} °C, udara tepu dengan wap, ${nf3(s)} kPa: ${nf3(s)} − ${nf3(e)} = ${nf3(v)} kPa`]],
      n: v < 0 ? [['The leaf is cold enough for dew to form on it.', 'Daun cukup sejuk sehingga embun terbentuk padanya.']] : []}; },
    src: [['Food and Agriculture Organization (FAO), Irrigation and Drainage Paper 56, equations 10 and 11', 'https://www.fao.org/4/x0490E/x0490e07.htm']]},
  {g: 3, id: 'growth', t: ['Plant growth analysis', 'Analisis pertumbuhan tumbuhan'], d: ['Relative growth rate, net assimilation rate, crop growth rate and leaf area index from two harvests.', 'Kadar pertumbuhan relatif, kadar asimilasi bersih, kadar pertumbuhan tanaman dan indeks luas daun daripada dua tuaian.'],
    i: [['w', ['Dry weight per plant, first harvest (g)', 'Berat kering setiap tanaman, tuaian pertama (g)'], 2, .000001, 1e6], ['W', ['Dry weight per plant, second harvest (g)', 'Berat kering setiap tanaman, tuaian kedua (g)'], 8, .000001, 1e6], ['l', ['Leaf area per plant, first harvest (cm²)', 'Luas daun setiap tanaman, tuaian pertama (cm²)'], 200, .001, 1e8], ['L', ['Leaf area per plant, second harvest (cm²)', 'Luas daun setiap tanaman, tuaian kedua (cm²)'], 800, .001, 1e8], ['d', ['Days between harvests', 'Hari antara dua tuaian'], 10, .1, 3650], ['p', ['Ground for one plant (cm²)', 'Tanah bagi satu tanaman (cm²)'], 500, .1, 1e8]],
    f: v => { const {w, W, l, d, p} = v, B = v.L, a = l / 1e4, A = B / 1e4, g = p / 1e4, R = (Math.log(W) - Math.log(w)) / d, same = Math.abs(B / l - 1) < 1e-9, N = (W - w) / d * (same ? 1 / a : (Math.log(A) - Math.log(a)) / (A - a)), C = (W - w) / (g * d);
      return {o: [[['Relative growth rate', 'Kadar pertumbuhan relatif'], nf(R) + ' g g⁻¹ d⁻¹'], [['Net assimilation rate', 'Kadar asimilasi bersih'], nf(N) + ' g m⁻² d⁻¹'], [['Crop growth rate', 'Kadar pertumbuhan tanaman'], nf(C) + ' g m⁻² d⁻¹'], [['Leaf area index, second harvest', 'Indeks luas daun, tuaian kedua'], nf(B / p)]],
      w: [[`Relative growth rate: (ln ${nf(W)} − ln ${nf(w)}) ÷ ${nf(d)} = (${nf(Math.log(W))} − ${nf(Math.log(w))}) ÷ ${nf(d)} = ${nf(R)} (ln is the natural logarithm)`, `Kadar pertumbuhan relatif: (ln ${nf(W)} − ln ${nf(w)}) ÷ ${nf(d)} = (${nf(Math.log(W))} − ${nf(Math.log(w))}) ÷ ${nf(d)} = ${nf(R)} (ln ialah logaritma asli)`],
        same ? [`Net assimilation rate, leaf area unchanged at ${nf(a)} m²: (${nf(W)} − ${nf(w)}) ÷ ${nf(d)} ÷ ${nf(a)} = ${nf(N)}`, `Kadar asimilasi bersih, luas daun kekal ${nf(a)} m²: (${nf(W)} − ${nf(w)}) ÷ ${nf(d)} ÷ ${nf(a)} = ${nf(N)}`] : [`Net assimilation rate, leaf areas in m²: (${nf(W)} − ${nf(w)}) ÷ ${nf(d)} × (ln ${nf(A)} − ln ${nf(a)}) ÷ (${nf(A)} − ${nf(a)}) = ${nf(N)}`, `Kadar asimilasi bersih, luas daun dalam m²: (${nf(W)} − ${nf(w)}) ÷ ${nf(d)} × (ln ${nf(A)} − ln ${nf(a)}) ÷ (${nf(A)} − ${nf(a)}) = ${nf(N)}`],
        [`Crop growth rate: (${nf(W)} − ${nf(w)}) ÷ (${nf(g)} m² × ${nf(d)}) = ${nf(C)}`, `Kadar pertumbuhan tanaman: (${nf(W)} − ${nf(w)}) ÷ (${nf(g)} m² × ${nf(d)}) = ${nf(C)}`], [`Leaf area index: ${nf(B)} cm² ÷ ${nf(p)} cm² = ${nf(B / p)}`, `Indeks luas daun: ${nf(B)} cm² ÷ ${nf(p)} cm² = ${nf(B / p)}`]],
      n: W < w ? [['The plant lost weight between the harvests, so the rates are below zero.', 'Tanaman kehilangan berat antara dua tuaian, maka kadarnya kurang daripada sifar.']] : []}; },
    src: [['Hoffmann and Poorter 2002, Annals of Botany 90', 'https://doi.org/10.1093/aob/mcf140'], ['Plants in Action, chapter 6, Growth analysis: a quantitative approach', 'https://www.insidecotton.com/sites/default/files/article-files/CRDC82C_Text_Book_Chp_6.pdf']]},
  {g: 3, id: 'germ', t: ['Germination percentage', 'Peratus percambahan'], d: ['How many of the seeds tested came to life.', 'Berapa banyak biji benih yang diuji bercambah.'],
    i: [['g', ['Seeds that germinated', 'Biji benih yang bercambah'], 44, 0, 1e6], ['n', ['Seeds tested', 'Biji benih yang diuji'], 50, 1, 1e6]],
    f: ({g, n}) => g % 1 || n % 1 ? {bad: ['Count whole seeds only.', 'Kira biji benih dengan nombor bulat sahaja.']} : g > n ? {bad: ['More seeds germinated than were tested. Check the two numbers.', 'Biji benih yang bercambah melebihi yang diuji. Semak kedua-dua nombor.']} : {o: [[['Germination', 'Percambahan'], nf(g / n * 100) + '%']], w: [[`${nf(g)} ÷ ${nf(n)} × 100 = ${nf(g / n * 100)}%`, `${nf(g)} ÷ ${nf(n)} × 100 = ${nf(g / n * 100)}%`]]},
    src: [['FAO, A Guide to Forest Seed Handling', 'https://www.fao.org/4/ad232e/ad232e09.htm']]},
  {g: 3, id: 'moist', t: ['Seed moisture content', 'Kandungan lembapan biji benih'], d: ['From weighing seeds before and after the oven, on a fresh weight basis.', 'Daripada berat biji benih sebelum dan selepas dikeringkan dalam ketuhar, berasaskan berat segar.'],
    i: [['c', ['Empty container with lid (g)', 'Bekas kosong dengan penutup (g)'], 10, 0, 1e5], ['b', ['Container and seeds before drying (g)', 'Bekas dan biji benih sebelum dikeringkan (g)'], 15, .0001, 1e5], ['a', ['Container and seeds after drying (g)', 'Bekas dan biji benih selepas dikeringkan (g)'], 14.4, .0001, 1e5]],
    f: ({c, b, a}) => b <= c ? {bad: ['Before drying, the container with seeds must weigh more than the empty one.', 'Sebelum dikeringkan, bekas berisi biji benih mesti lebih berat daripada bekas kosong.']} : a > b ? {bad: ['Seeds cannot gain weight in the oven. Check the weights.', 'Biji benih tidak boleh bertambah berat di dalam ketuhar. Semak beratnya.']} : a <= c ? {bad: ['After drying, some seed must be left in the container. Check the weights.', 'Selepas dikeringkan, biji benih mesti masih ada di dalam bekas. Semak beratnya.']} : {o: [[['Moisture content', 'Kandungan lembapan'], nf((b - a) / (b - c) * 100) + '%']],
      w: [[`Water lost: ${nf(b)} − ${nf(a)} = ${nf(b - a)} g`, `Air yang hilang: ${nf(b)} − ${nf(a)} = ${nf(b - a)} g`], [`Seeds before drying: ${nf(b)} − ${nf(c)} = ${nf(b - c)} g`, `Biji benih sebelum dikeringkan: ${nf(b)} − ${nf(c)} = ${nf(b - c)} g`], [`${nf(b - a)} ÷ ${nf(b - c)} × 100 = ${nf((b - a) / (b - c) * 100)}%`, `${nf(b - a)} ÷ ${nf(b - c)} × 100 = ${nf((b - a) / (b - c) * 100)}%`]]},
    src: [['International Rules for Seed Testing 1985, FAO copy', 'https://www.fao.org/4/x5036e/x5036E0z.htm']]},
  {g: 3, id: 'stock', t: ['Making a stock solution', 'Menyediakan larutan stok'], d: ['How much powder to weigh, for example gibberellic acid (GA₃).', 'Banyaknya serbuk yang perlu ditimbang, contohnya asid giberelik (GA₃).'],
    i: [['c', ['Strength wanted (mg per litre, or ppm)', 'Kepekatan dikehendaki (mg seliter, atau ppm)'], 1000, .0001, 1e6], ['v', ['Volume wanted (mL)', 'Isi padu dikehendaki (mL)'], 250, .01, 1e6], ['p', ['Purity of the powder (%)', 'Ketulenan serbuk (%)'], 90, .1, 100]],
    f: ({c, v, p}) => { const m = c * v / 1000, q = m * 100 / p; return {o: [[['Powder to weigh', 'Serbuk perlu ditimbang'], q >= 1000 ? nf(q / 1000) + ' g' : nf(q) + ' mg']],
      w: [[`Pure substance: ${nf(c)} mg × ${nf(v)} mL ÷ 1,000 mL = ${nf(m)} mg`, `Bahan tulen: ${nf(c)} mg × ${nf(v)} mL ÷ 1,000 mL = ${nf(m)} mg`], [`For its purity: ${nf(m)} × 100 ÷ ${nf(p)} = ${nf(q)} mg`, `Mengikut ketulenannya: ${nf(m)} × 100 ÷ ${nf(p)} = ${nf(q)} mg`]],
      n: [['In dilute water solutions, 1 ppm (part per million) is about 1 mg per litre.', 'Dalam larutan air yang cair, 1 ppm (bahagian per sejuta) kira-kira 1 mg seliter.']]}; },
    src: [['Michigan State University Extension, PGR dilution guide', 'https://www.canr.msu.edu/uploads/resources/pdfs/pgr-dilution-guide.pdf']]},
  {g: 3, id: 'dilute', t: ['Diluting a stock solution', 'Mencairkan larutan stok'], d: ['How much stock and how much water to mix.', 'Banyaknya larutan stok dan air yang perlu dicampurkan.'],
    i: [['s', ['Strength of the stock (ppm)', 'Kepekatan larutan stok (ppm)'], 1000, .0001, 1e6], ['c', ['Strength wanted (ppm)', 'Kepekatan dikehendaki (ppm)'], 100, 0, 1e6], ['v', ['Volume wanted (mL)', 'Isi padu dikehendaki (mL)'], 500, .001, 1e7]],
    f: ({s, c, v}) => { if (c > s) return {bad: ['Diluting cannot make a solution stronger than its stock.', 'Pencairan tidak boleh menjadikan larutan lebih pekat daripada larutan stoknya.']}; const x = c * v / s; return {o: [[['Stock solution', 'Larutan stok'], nf(x) + ' mL'], [['Water', 'Air'], nf(v - x) + ' mL']],
      w: [[`Stock: ${nf(c)} × ${nf(v)} mL ÷ ${nf(s)} = ${nf(x)} mL`, `Larutan stok: ${nf(c)} × ${nf(v)} mL ÷ ${nf(s)} = ${nf(x)} mL`], [`Water: ${nf(v)} − ${nf(x)} = ${nf(v - x)} mL`, `Air: ${nf(v)} − ${nf(x)} = ${nf(v - x)} mL`]],
      n: [['Any unit of strength works, as long as both are in the same unit.', 'Sebarang unit kepekatan boleh digunakan, asalkan kedua-duanya dalam unit yang sama.']]}; },
    src: [['FAO, C₁V₁ = C₂V₂', 'https://www.fao.org/4/ac802e/ac802e0t.htm']]},
  {g: 3, id: 'solute', t: ['Solute potential', 'Keupayaan bahan terlarut'], d: ['For the potato practical: how far dissolved sugar or salt lowers water potential.', 'Bagi amali ubi kentang: sejauh mana gula atau garam terlarut menurunkan keupayaan air.'],
    i: [['c', ['Concentration (mol per litre)', 'Kepekatan (mol seliter)'], .3, 0, 5], ['i', ['Particles from each unit (sugar 1, table salt 2)', 'Zarah daripada setiap unit (gula 1, garam biasa 2)'], 1, 1, 5], ['t', ['Temperature (°C)', 'Suhu (°C)'], 27, 0, 60]],
    f: ({c, i, t}) => { const K = t + 273, y = -i * c * .00831 * K; return {o: [[['Solute potential', 'Keupayaan bahan terlarut'], nf(y || 0) + ' MPa']],
      w: [[`Temperature in kelvin: ${nf(t)} + 273 = ${nf(K)} K`, `Suhu dalam kelvin: ${nf(t)} + 273 = ${nf(K)} K`], [`−(${nf(i)} × ${nf(c)} × 0.00831 × ${nf(K)}) = ${nf(y || 0)} MPa (0.00831 is the gas constant, in litre MPa per mol per kelvin)`, `−(${nf(i)} × ${nf(c)} × 0.00831 × ${nf(K)}) = ${nf(y || 0)} MPa (0.00831 ialah pemalar gas, dalam liter MPa setiap mol setiap kelvin)`]],
      n: [['This holds best for dilute solutions.', 'Pengiraan ini paling tepat bagi larutan cair.']]}; },
    src: [['College of Saint Benedict and Saint John’s University, water potential laboratory', 'https://faculty.csbsju.edu/ssaupe/biol327/Lab/water/water-lab-chard.htm']]},
];
const CALCF = ['plant', 'fert', 'sky', 'lab'];
const CALCG = [['Planting and harvest', 'Menanam dan menuai'], ['Fertiliser, soil and mulch', 'Baja, tanah dan sungkup'], ['Weather', 'Cuaca'], ['Class and laboratory', 'Kelas dan makmal']];
function nf3(x) { return (Math.round(x * 1000) / 1000 || 0).toFixed(3).replace('-', '−'); }
function wt4(kg) { return kg < 1 ? nf(kg * 1000) + ' g' : nf(kg) + ' kg'; }
let shownCalc = '';
// Our own app, always first on the Tools page. When it can be downloaded: put the Google Play address in IDENT, and the card shows a button in place of the notice, which opens our apps page (how to join the test).
const IDENT = '';
const identCard = () => `<article class="ident" aria-labelledby="ident-h"><img class="logo" src="img/ident_logo.webp" alt="" width="96" height="96"><div class="head"><small>${T('Made by ScenseMe', 'Buatan ScenseMe')}</small><h2 id="ident-h">ScenseMe Identilyse</h2></div>
  <p>${T('Identify and analyse plants with your phone camera.', 'Kenal pasti dan analisis tumbuhan dengan kamera telefon anda.')}</p>
  ${IDENT ? out(IDENT, T('Get it on Google Play', 'Dapatkan di Google Play'), 'btn') : out(T('https://www.scenseme.com/apps', 'https://www.scenseme.com/ms/apps'), `<b>${T('Android test version is open.', 'Versi ujian Android sudah dibuka.')}</b> <span>${T('Join at scenseme.com/apps', 'Sertai di scenseme.com/ms/apps')}</span><i aria-hidden="true">›</i>`, 'wait')}
  <p>${T('iPhone users: open', 'Pengguna iPhone: buka')} ${out('https://app.scenseme.com/identilyse/', 'app.scenseme.com/identilyse/')}</p>
  <ul><li>${T('Suggests a plant’s name from a photo', 'Mencadangkan nama tumbuhan daripada foto')}</li><li>${T('Labels the parts of a leaf', 'Melabelkan bahagian daun')}</li><li>${T('Measures leaf area', 'Mengukur luas daun')}</li></ul>
  <figure><img src="img/ident_${S.lang ? 'bm' : 'en'}.webp" alt="${T('A maple leaf in the app, with its tip, blade, margin and base labelled', 'Sehelai daun mapel dalam aplikasi, dengan label hujung, lai daun, tepi daun dan pangkal')}" width="594" height="412"><figcaption>${T('A real screen from the app. Leaf photo', 'Paparan sebenar aplikasi. Foto daun')}: ${out('https://www.inaturalist.org/photos/592920336', 'cynthia722, iNaturalist', '')}, CC0</figcaption></figure></article>`;
const typed = {}; // what is typed in each box, kept while the app is open
const typedIn = (c, b) => typed[c.id + '.' + b[0]] ?? String(b[2]);
function calcAnswer(c) {
  const v = {}; for (const b of c.i) { const s = typedIn(c, b).trim(), x = s === '' ? NaN : Number(s);
    if (!Number.isFinite(x)) return `<p>${T('Fill in every box with a number.', 'Isikan setiap kotak dengan nombor.')}</p>`;
    if (x < b[3] || x > b[4]) return `<p>${esc(L(b[1]))}: ${T(`type a number from ${nf(b[3])} to ${nf(b[4])}.`, `taipkan nombor dari ${nf(b[3])} hingga ${nf(b[4])}.`)}</p>`; v[b[0]] = x; }
  const r = c.f(v); if (r.bad) return `<p>${L(r.bad)}</p>`;
  return `<ul class="sums">${r.o.map(([n, x]) => `<li><b>${L(n)}</b><strong>${x}</strong></li>`).join('')}</ul><p class="how">${T('How it is worked out', 'Cara pengiraan')}</p><ol class="steps">${r.w.map(x => `<li>${L(x)}</li>`).join('')}</ol>${(r.n || []).map(x => `<p>${L(x)}</p>`).join('')}`;
}
const calcsHtml = () => `<h2>${T('Plant calculators', 'Kalkulator tumbuhan')}</h2><p class="lead">${T('Each one shows its working. The first numbers are only an example, so type your own. The sums use unrounded numbers, so the last figure may differ slightly from yours.', 'Setiap kalkulator menunjukkan cara pengiraannya. Nombor pertama hanyalah contoh, jadi taipkan nombor anda sendiri. Pengiraan menggunakan nombor yang tidak dibundarkan, jadi angka terakhir mungkin sedikit berbeza daripada jawapan anda.')}</p>`
  + folds(CALCG.map((g, n) => { const list = CALCS.filter(c => c.g === n); return fold('calcs-' + n, faced(CALCF[n], L(g)), T(`${list.length} calculators`, `${list.length} kalkulator`), folds(list.map(c => fold('calc-' + c.id, L(c.t), '',
    `<p>${L(c.d)}</p><div class="calc"><div class="boxes">${c.i.map(b => `<label><span>${L(b[1])}</span><input type="number" inputmode="${b[3] < 0 ? 'text' : 'decimal'}" min="${b[3]}" max="${b[4]}" step="any" data-c="${c.id}.${b[0]}" value="${esc(typedIn(c, b))}"></label>`).join('')}</div><div id="ans-${c.id}" aria-live="polite">${calcAnswer(c)}</div></div><p class="from">${T('Formula from', 'Formula daripada')}: ${c.src.map(([n, u]) => out(u, n)).join('; ')}</p>`)).join(''))); }).join(''));

/* ---------- search index: both languages, always ---------- */
for (const l of DATA.lessons) {
  const s = SERIES[seriesOf(l.id)], pt = i => (l.n ? l.n[i] + '. ' : '') + l.s[i];
  if (l.b) Search.add({kind: 'english', id: l.id, title: l.t, head: [pt(0), pt(1)], body: [1, 2].map(i => 'ACE Class: Belajar English Dwibahasa. English Class. Kelas Inggeris. ' + l.b.map(b => b[i]).join(' ')), w: 1.4});
  else Search.add({kind: 'lesson', id: l.id, title: l.t, head: [pt(0), pt(1)], body: [l.tx[0] + ' ' + s.t[0], l.tx[1] + ' ' + s.t[1]], w: 1.4});
  for (const q of l.q) Search.add({kind: 'quiz', id: l.id, title: q.q.map(x => x.replace(/\*/g, '')), head: [0, 1].map(i => q.a[0][i]), body: q.e, w: .55});
}
for (const v of DATA.evs) { Search.add({kind: 'english', id: v.at.startsWith('en') && v.at !== 'end' ? v.at : '', title: v.t, head: v.s, body: v.tx, w: 1.4});
  for (const q of v.q) Search.add({kind: 'quiz', id: v.id, title: q.q.map(x => x.replace(/\*/g, '')), head: [0, 1].map(i => q.a[0][i]), body: q.e, w: .55}); }
for (const g of DATA.gallery) Search.add({kind: 'photo', id: g.id, title: [g.en, g.bm], head: [0, 1].map(i => `${g.sci}. ${FAM[g.fam][i]} (${g.fam}), ${g.famn[i]}. ${g.fact[i]}`), body: g.place, w: 1.5});
STORIES.forEach((s, i) => Search.add({kind: 'story', id: i, title: s[3], head: [0, 1].map(j => s[1][j] + '. ' + s[2]), body: ['Plant story, history.', 'Kisah tumbuhan, sejarah.'], w: 1.2}));
GUIDE.forEach(g => Search.add({kind: 'guide', id: '', title: g.t, head: [0, 1].map(j => g.p.map(x => x[0][j]).join('. ')), body: ['Pre-university course topics', 'Topik kursus prauniversiti'], w: 1.2}));
Search.add({kind: 'tool', id: '', title: ['Fertiliser label calculator', 'Kalkulator label baja'], head: ['Work out the kilograms of nitrogen, phosphorus and potassium in a bag of fertiliser.', 'Kira kilogram nitrogen, fosforus dan kalium dalam sebeg baja.'], body: ['NPK, 15-15-15, phosphate, potash', 'NPK, 15-15-15, fosfat, potash'], w: 2});
Search.add({kind: 'tool', id: 'identilyse', title: ['ScenseMe Identilyse', 'ScenseMe Identilyse'], head: ['Our own app that identifies and analyses plants with the phone camera. Still being tested.', 'Aplikasi kami sendiri untuk mengenal pasti dan menganalisis tumbuhan dengan kamera telefon. Masih diuji.'], body: ['Android app, plant name from a photo, leaf parts, leaf area.', 'Aplikasi Android, nama tumbuhan daripada foto, bahagian daun, luas daun.'], w: 3});
CALCS.forEach(c => Search.add({kind: 'tool', id: c.id, title: c.t, head: c.d, body: [0, 1].map(j => ['Calculator. ', 'Kalkulator. '][j] + c.i.map(b => b[1][j]).join('. ')), w: 2}));
PRAC.forEach(s => s.p.forEach(x => Search.add({kind: 'practical', id: '', title: x.t, head: x.d, body: ['Lab practical, experiment, manual. ' + s.t[0], 'Amali makmal, eksperimen, manual. ' + s.t[1]], w: 3})));
SOON.forEach((s, i) => Search.add({kind: 'soon', id: i, title: s.t, head: s.d, body: LV[s.level].t.map((t, j) => t + '. ' + LV[s.level].d[j]), w: .8}));
UNI.forEach((u, i) => Search.add({kind: 'series', id: i, title: u.t, head: u.k || u.l ? ['Video series for university students, ScenseMe Phytonica on YouTube.', 'Siri video untuk pelajar universiti, ScenseMe Phytonica di YouTube.'] : ['Video series for university students, coming soon.', 'Siri video untuk pelajar universiti, akan datang.'], body: ['Plant Physiology and Agriculture', 'Fisiologi Tumbuhan dan Pertanian'], w: 1.2}));
Search.add({kind: 'about', id: '', title: [ME.name, ME.name], head: ME.role, body: ME.bio, w: 1.2});
const mk = (text, ws) => { // highlight matched words, English or Malay
  const ph = ws.filter(w => /[ -]/.test(w)).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), one = ws.filter(w => !/[ -]/.test(w));
  const parts = ph.length ? text.split(new RegExp('(' + ph.join('|') + ')', 'i')) : [text];
  return parts.map((p, i) => i % 2 ? `<mark>${esc(p)}</mark>` : p.split(/([\p{L}\p{N}]+)/u).map((t, j) => j % 2 && one.some(w => Search.wordRe(w).test(Search.norm(t))) ? `<mark>${esc(t)}</mark>` : esc(t)).join('')).join('').replace(LATIN, '<i>$1</i>');
};
// Website posts that are already lessons here.
const INAPP = new Set([...Object.values(LES), ...Object.values(GAL)].flatMap(l => l.url));
var hrefOf = (d, l) => ({lesson: `#lesson-${d.id}-${l ? 'bm' : 'en'}`, quiz: '#quiz-' + d.id, photo: '#plant-' + d.id, english: d.id ? '#lesson-' + d.id : '#english', story: '#stories', guide: '#level-2', tool: d.id ? '#tools-' + d.id : '#tools', soon: '#learn', practical: '#practicals', series: '#learn', about: '#about'})[d.kind];
const resHtml = x => {
  const d = x.d, K = {lesson: T('Lesson', 'Pelajaran'), quiz: T('Quiz question', 'Soalan kuiz'), photo: T('Gallery', 'Galeri'), english: 'ACE Class', story: T('Plant story', 'Kisah tumbuhan'), guide: T('Course guide', 'Panduan kursus'), tool: T('Tool', 'Instrumen'), soon: SOON[d.id]?.on ? T('On scenseme.com', 'Di scenseme.com') : T('Coming soon', 'Akan datang'), practical: T('Lab practical', 'Amali makmal'), series: T('Video series', 'Siri video'), about: T('About', 'Perihal')}[d.kind];
  const lead = d.kind === 'story' ? `img/g_${STORIES[d.id][0]}.webp` : d.kind === 'lesson' || d.kind === 'quiz' && !isEn(d.id) ? 'img/' + d.id + '.webp' : d.kind === 'photo' ? `img/g_${d.id}.webp` : d.kind === 'about' ? 'img/nazmin_face.webp' : '';
  const order = S.lang ? [1, 0] : [0, 1], bl = order.find(l => x.langs[l]);
  const href = hrefOf(d, bl);
  return `<li><a class="res" href="${href}">${lead ? `<img src="${lead}" alt="" loading="lazy">` : `<span class="ph">${svg(d.kind === 'english' || d.kind === 'quiz' ? 'english' : d.kind === 'tool' ? 'tools' : 'learn')}</span>`}<div><small>${K}${d.kind === 'lesson' || d.kind === 'quiz' ? ' · ' + L(SERIES[seriesOf(d.id)].t) : ''}</small><h3>${sci(L(d.title))}</h3>${order.filter(l => x.langs[l]).map(l => `<div class="snip" lang="${l ? 'ms' : 'en'}"><span class="lb ${l ? 'bm' : ''}" title="${l ? 'Bahasa Melayu' : 'English'}">${l ? 'BM' : 'EN'}</span><span>${mk(Search.snippet(d, l, x.langs[l]), x.langs[l])}</span></div>`).join('')}</div></a></li>`;
};

/* ---------- drawing and events ---------- */
let kind = 'all', more = 20, moreSite = 10, query = '', asTyped = false, siteState = '';
// The list of website posts is large, so it is fetched only when somebody searches.
function siteLoad() {
  if (siteState) return; siteState = 'loading'; const s = document.createElement('script'), done = x => { siteState = x; if (route()[0] === 'search') draw(); };
  s.src = 'site.js?v=e6659561'; s.onload = () => { Search.site.load(window.SITE_INDEX); delete window.SITE_INDEX; done('ready'); }; s.onerror = () => done('failed'); document.head.append(s);
}
try { query = sessionStorage.getItem('q') || ''; } catch { }
const route = () => { let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { /* a broken address opens the lost page */ } h ||= 'home'; const i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)]; };
function draw() {
  const [r, a] = route(); let html, tab = r;
  if ((r === 'level' || r === 'start') && LV[a]) { S.level = +a; save(); }
  if (r === 'lesson') { const [id, t] = a.split('-'); html = P.lesson(id, t); tab = isEn(id) ? 'english' : 'learn'; }
  else if (r === 'quiz' && a) html = quizPage(a);
  else if (r === 'review') { html = quizPage('review'); tab = 'quiz'; }
  else if (r === 'search') html = P.search(query);
  else if (r === 'level' && LV[a]) { html = P.level(+a); tab = 'home'; }
  else if (['home', 'who', 'learn', 'series', 'spm', 'stories', 'practicals', 'english', 'quiz', 'gallery', 'plant', 'tools', 'progress', 'about', 'privacy', 'start', 'unwell'].includes(r)) { html = P[r](a); tab = {series: 'learn', spm: 'learn', stories: 'gallery', practicals: 'learn', plant: 'gallery'}[r] || r; }
  else { html = P.lost(); fresh(); }
  document.documentElement.lang = S.lang ? 'ms' : 'en';
  const open = (!a || r === 'tools') && ['home', 'who', 'learn', 'english', 'quiz', 'gallery', 'tools', 'progress', 'about'].includes(r) || r === 'level', gd = garden();
  document.body.className = 'L' + (S.level || 1) + (open ? ' garden' : '') + (open && !still() ? ' windy' : '');
  const [, wind, pals, , tall] = GARDENS[gd]; $('#tree').src = `img/tree_${gd}.svg?v=5cffa034`; for (const e of ['#treebox', '#touch']) $(e).style.setProperty('--h', tall); alive = !still() && !((r === 'quiz' && a || r === 'review') && S.cur?.i < S.cur?.qs.length); /* rests only while a question is open; moves again on the results */ Hello.reset(); lively(); Wind(open && !still() ? wind : '');
  $('.bed').style.backgroundImage = `url(img/${gd === 'mixed' ? 'border' : 'bed_' + gd}.svg?v=5cffa034)`;
  $('#pals').innerHTML = pals.map(([f, h, x, y]) => { const [w, t, d] = PALS[f]; return `<div class="pal ${f}" style="--h:${h};--y:${y};left:${x}%"><svg viewBox="0 0 ${w} ${t}" style="aspect-ratio:${w}/${t}">${d}</svg></div>`; }).join('');
  const snowy = gd === 'winter'; $('#cap').innerHTML = snowy ? SNOW.tree : ''; $('#cap').style.display = snowy ? '' : 'none';
  $('#snow').innerHTML = snowy ? [-3, -2, -1, 0, 1, 2, 3].map(i => `<svg viewBox="0 0 480 96" style="--i:${i}">${SNOW.bed}</svg>`).join('') : '';
  paint(trail(r, a) + html);
  $('#nav').innerHTML = NAV.map(([k, en, bm]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${MENU[k]}</svg><span>${T(en, bm)}</span></a>`).join('');
  $('#lang-en').setAttribute('aria-pressed', !S.lang); $('#lang-bm').setAttribute('aria-pressed', !!S.lang);
  $('#q').placeholder = T('Search in English or Bahasa Melayu', 'Cari dalam Bahasa Melayu atau Inggeris'); $('#qlabel').textContent = T('Search in English or Bahasa Melayu', 'Cari dalam Bahasa Melayu atau bahasa Inggeris');
  $('#skip').textContent = T('Skip to content', 'Terus ke kandungan'); $('.jac').alt = T('Jacaranda tree in purple bloom', 'Pokok jakaranda berbunga ungu');
  if (document.activeElement !== $('#q')) $('#q').value = r === 'search' ? query : '';
  $('#foot').innerHTML = `${gardenPick()}${ask()}<p class="motto">${T('Plants: Then, Now and Beyond', 'Tumbuhan: Sejak Dahulu, Sekarang dan Selamanya')}</p>${social()}<p>${out(SITE, 'scenseme.com')} · ${T('Content licence', 'Lesen kandungan')}: ${out('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}, ${T('credit ScenseMe Phytonica, unless stated otherwise', 'kredit ScenseMe Phytonica, kecuali jika dinyatakan sebaliknya')}. ${T('Video cover images are credited on each lesson page on scenseme.com.', 'Imej muka depan video dikreditkan pada setiap halaman pelajaran di scenseme.com.')}</p><p><a href="#about">${T('About Dr Nazmin Yaapar', 'Perihal Dr Nazmin Yaapar')}</a> · <a href="#privacy">${T('Privacy', 'Privasi')}</a> · <a href="#start">${T('Help me find my way', 'Bantu saya mencari arah')}</a> · ${T('Jacaranda photo', 'Foto jakaranda')}: ${out('https://commons.wikimedia.org/wiki/File:Starr_010419-0078_Jacaranda_mimosifolia.jpg', 'Forest &amp; Kim Starr')}, ${out('https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0')} (${T('background removed, colours brightened', 'latar dibuang, warna dicerahkan')})</p><p>${T('Version', 'Versi')} ${CAN_EMBED ? '1.0' : T('1.0 (preview)', '1.0 (pratonton)')}</p>`;
}
// Going back returns to the same place on the page; opening a page starts at the top.
const placeAt = {}; let placeKey = 0;
const placeNow = () => { try { const k = history.state?.place; if (k) { placeKey = k; return placeAt[k] || 0; } placeKey = Date.now() + Math.random(); history.replaceState({place: placeKey}, ''); } catch { placeKey = 0; } return 0; };
try { history.scrollRestoration = 'manual'; } catch {}
addEventListener('scroll', () => { placeAt[placeKey] = scrollY; }, {passive: true});
const go = () => { const y = placeNow(); more = 20; moreSite = 10; if (S.cur?.done) S.cur = null; draw(); scrollTo({top: y, behavior: 'instant'}); if (!y) toCalc(); if (route()[0] !== 'search') main.focus({preventScroll: true}); };
const toCalc = () => { const [r, a] = route(); if (r === 'tools' && a) $(`[data-fold="calc-${CSS.escape(a)}"]`)?.scrollIntoView({behavior: 'instant'}); };
addEventListener('hashchange', go);
const setLang = l => { if (S.lang !== l) txLang = l; S.lang = l; save(); draw(); };
$('#lang-en').onclick = () => setLang(0); $('#lang-bm').onclick = () => setLang(1);
const doSearch = (v, exact = false) => { query = v.trim().slice(0, 80); asTyped = exact; more = 20; moreSite = 10; kind = 'all'; try { sessionStorage.setItem('q', query); } catch { } if (route()[0] === 'search') draw(); else location.hash = 'search'; };
let timer; $('#q').addEventListener('input', e => { clearTimeout(timer); const v = e.target.value; if (v.trim().length > 1 || route()[0] === 'search') timer = setTimeout(() => doSearch(v), 220); });
$('#searchform').addEventListener('submit', e => { e.preventDefault(); clearTimeout(timer); doSearch($('#q').value); $('#q').blur(); });
$('#foot').addEventListener('click', e => { const b = e.target.closest('[data-garden],[data-still]'); if (!b) return; const k = b.dataset.garden; if (k) S.garden = k; else S.still = !still(); save();
  // Keep the page where it is: only the garden changes.
  const y = b.getBoundingClientRect().top; draw(); const n = $(k ? `[data-garden=${k}]` : '[data-still]'); n.focus({preventScroll: true}); scrollBy({top: n.getBoundingClientRect().top - y, behavior: 'instant'}); });
calm.addEventListener('change', draw);
main.addEventListener('input', e => { const k = e.target.dataset?.calc, one = e.target.dataset?.c; if (one) { typed[one] = e.target.validity.badInput ? 'x' : e.target.value; const id = one.split('.')[0]; $('#ans-' + id).innerHTML = calcAnswer(CALCS.find(c => c.id === id)); } if (!k) return; calc[k] = e.target.value === '' ? NaN : +e.target.value; $('#calcout').innerHTML = calcOut(); });
main.addEventListener('click', e => {
  const tr = e.target.closest('[data-try]'); if (tr) { e.preventDefault(); doSearch(tr.dataset.try, 'exact' in tr.dataset); document.querySelectorAll('[type=search]').forEach(i => { i.value = query; }); return; }
  if (e.target.closest('[data-jump]')) { e.preventDefault(); $('#onsite').scrollIntoView(); return; }
  const b = e.target.closest('button'); if (!b) return; const [r, a] = route();
  if (b.dataset.o !== undefined) { answer(+b.dataset.o); draw(); const n = $('#next'); n?.focus({preventScroll: true}); n?.scrollIntoView({block: 'nearest'}); }
  else if (b.id === 'next') { S.cur.i++; save(); draw(); scrollTo(0, 0); ($('#question') || main).focus({preventScroll: true}); }
  else if (b.id === 'again') { startQuiz(a); draw(); scrollTo(0, 0); }
  else if (b.id === 'watched') { const id = a.split('-')[0]; S.watched[id] ? delete S.watched[id] : S.watched[id] = Date.now(); save(); draw(); $('#watched').focus({preventScroll: true}); }
  else if (b.dataset.subs !== undefined) { const all = () => [...main.querySelectorAll('[data-subs]')], i = all().indexOf(b), s = S.subs || []; s[S.lang ? 1 : 0] = b.dataset.subs; S.subs = s; save(); draw(); all()[i].focus({preventScroll: true}); }
  else if (b.id === 'tx-en' || b.id === 'tx-bm') { txLang = b.id === 'tx-bm' ? 1 : 0; const t = $('#tx'); t.innerHTML = txHtml(LES[a.split('-')[0]]); t.lang = txLang ? 'ms' : 'en'; $('#tx-en').setAttribute('aria-pressed', !txLang); $('#tx-bm').setAttribute('aria-pressed', !!txLang); }
  else if (b.dataset.ev) { const l = +b.dataset.l, t = $('#tx-' + b.dataset.ev); t.innerHTML = evTx(DATA.evs.find(v => v.id === b.dataset.ev), l); t.querySelector(`[data-l="${l}"]`).focus({preventScroll: true}); }
  else if (b.dataset.q) { doSearch(b.dataset.q); $('#q').value = b.dataset.q; }
  else if (b.dataset.kind) { kind = b.dataset.kind; more = 20; draw(); }
  else if (b.id === 'more') { more += 20; draw(); }
  else if (b.id === 'moresite') { moreSite += 20; draw(); }
  else if (b.id === 'reset') $('#resetbox').innerHTML = `<p><b>${T('Clear everything saved here? This cannot be undone.', 'Padam semua yang disimpan di sini? Tindakan ini tidak boleh dibatalkan.')}</b></p><button class="btn" id="resetyes">${T('Yes, clear it', 'Ya, padam')}</button><button class="btn line" id="resetno">${T('Keep it', 'Simpan')}</button>`;
  else if (b.id === 'resetyes') { S = Object.assign(blank(), {lang: S.lang, level: S.level, garden: S.garden, still: S.still}); save(); draw(); }
  else if (b.id === 'resetno') draw();
});
// The height of the top bar, so that a video stops just under it.
const topBar = () => document.documentElement.style.setProperty('--top', document.querySelector('.top').offsetHeight + 'px');
new ResizeObserver(topBar).observe($('.top'));
placeNow(); draw();
// Keep a copy for use without internet (sw.js).
if ('serviceWorker' in navigator && /(^|\.)scenseme\.com$|^localhost$/.test(location.hostname)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
