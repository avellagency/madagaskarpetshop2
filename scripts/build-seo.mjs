// Pravi HTML stranicu za svaki proizvod, kategoriju, brend i info, plus sitemap.xml i 404.html.
// Pokrenuti posle svake izmjene kataloga, js/app.js ili index.html:  node scripts/build-seo.mjs
// Naslovi, opisi i adrese dolaze iz js/app.js. Cijene i stanje se namjerno NE upisuju (mijenjaju se svakog sata).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const SITE = 'https://www.madagascarhn.com';
process.chdir(join(import.meta.dirname, '..'));
const read = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

// app.js se izvršava do pokretanja stranice, sa praznim zamjenama za pregledač
const src = read('js/app.js'), end = src.indexOf('\nnew MutationObserver(ms');
if (end < 0) throw Error('js/app.js: nema očekivanog kraja');
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'matches' ? false : el(), apply: () => el(), set: () => true });
const ctx = {
  console, URL, URLSearchParams, setTimeout() {}, clearTimeout() {}, setInterval() {}, requestAnimationFrame() {}, addEventListener() {},
  matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {} },
  location: { origin: SITE, href: SITE + '/', hash: '', pathname: '/', search: '' }, history: {}, navigator: {},
  document: { baseURI: SITE + '/', addEventListener() {}, querySelector: el, querySelectorAll: () => [], documentElement: el(), body: el() }
};
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(read('data/products.js') + '\n' + src.slice(0, end) + `
;globalThis.X = { P, WORLDS, INFO, slug, esc, realPath, catCtx, parseR: path => ({ path, parts: path.split('/').filter(Boolean), q: new URLSearchParams() }),
  view: path => { recent = []; return resolve({ path, parts: path.split('/').filter(Boolean), q: new URLSearchParams() }); }, homeDesc: DEFAULT_DESC, shortDesc };`, ctx, { filename: 'app.js' });
const { P, WORLDS, INFO, slug, esc, realPath, catCtx, parseR, view, homeDesc, shortDesc } = ctx.X;

const shell = read('index.html').replace(/(<main id="app"[^>]*>)[\s\S]*?<\/main>/, '$1</main>');
const real = html => html.replace(/href="(#\/[^"]*)"/g, (m, h) => `data-h="${h}" href="${realPath(h) || '/' + h}"`);
const link = (path, name) => `<li><a href="#${path}">${esc(name)}</a></li>`;
const prod = p => link('/proizvod/' + p.id, p.name);
const put = (file, s) => { mkdirSync(dirname(file), { recursive: true }); if (!existsSync(file) || read(file) !== s) { writeFileSync(file, s); changed++; } };
let changed = 0;

function page({ url, title, desc, ld, body, noindex, image }) {
  desc = shortDesc(desc);
  let h = shell;
  const sub = (re, v) => { if (!re.test(h)) throw Error('index.html: nema ' + re); h = h.replace(re, () => v); };
  sub(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`);
  sub(/<meta name="description".*?>/, `<meta name="description" content="${esc(desc)}">`);
  sub(/<meta property="og:title".*?>/, `<meta property="og:title" content="${esc(title)}">`);
  sub(/<meta property="og:description".*?>/, `<meta property="og:description" content="${esc(desc)}">`);
  sub(/<meta property="og:url".*?>/, url ? `<meta property="og:url" content="${SITE + url}">` : '');
  sub(/<link rel="canonical".*?>/, url ? `<link rel="canonical" href="${SITE + url}">` : '');
  if (image) sub(/<meta property="og:image".*?>/, `<meta property="og:image" content="${SITE}/${image}">`);
  if (noindex) sub(/<meta name="robots".*?>/, '<meta name="robots" content="noindex, follow">');
  if (ld) h = h.replace('</head>', () => `<script type="application/ld+json" id="ld-page">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`);
  h = h.replace(/(<main id="app"[^>]*>)<\/main>/, (m, a) => a + body + '</main>');
  return real(h);
}
const SUFFIX = ' | Madagascar Pet Shop Herceg Novi';
const crumbsOf = html => (html.match(/<nav class="crumbs"[\s\S]*?<\/nav>/) || [''])[0];
const urls = ['/'];
function build(path, extra) {
  const url = realPath('#' + path); if (!url) throw Error('nema adrese za ' + path);
  ctx.location.pathname = url;
  const v = view(path); if (!v) throw Error('nema stranice za ' + path);
  put(url.slice(1) + 'index.html', page({ url, title: v.title + SUFFIX, desc: v.desc, ld: v.ld, ...extra(v) }));
  urls.push(url);
}

for (const p of P) build('/proizvod/' + p.id, v => {
  const { offers, ...ld } = v.ld, w = p.w, s = w && w.subList.find(x => p.cats.includes(x.name));
  const near = (w ? w.items : P).filter(x => x !== p && (!s || x.cats.includes(s.name))), i = near.findIndex(x => x.id < p.id);
  const sim = [...near.slice(Math.max(i, 0)), ...near].slice(0, 8).filter((x, k, l) => l.indexOf(x) === k);
  return { ld, image: p.image, desc: v.desc.replace(/^(.*?) – [\d,.]+\s€\./, '$1.'),
    body: `<div class="wrap page">${crumbsOf(v.html)}<h1>${esc(p.name)}</h1>${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" width="400" height="400">` : ''}${p.brand ? `<p>Brend: <a href="#/brend/${slug(p.brand)}">${esc(p.brand)}</a></p>` : ''}${p.description ? `<h2>Opis</h2><p>${esc(p.description)}</p>` : ''}${sim.length ? `<h2>Slični proizvodi</h2><ul>${sim.map(prod).join('')}</ul>` : ''}</div>` };
});
const catalog = path => build(path, v => {
  const c = catCtx(parseR(path));
  return { body: `<div class="wrap page">${crumbsOf(v.html)}<h1>${esc(c.title)}</h1><p>${esc(c.desc)}</p>${c.world ? `<ul>${c.world.subList.filter(s => s.count).map(s => link(`/kategorija/${c.world.slug}/${s.slug}`, s.label)).join('')}</ul>` : ''}<ul>${c.base.map(prod).join('')}</ul></div>` };
});
for (const w of WORLDS) { catalog('/kategorija/' + w.slug); w.subList.filter(s => s.count).forEach(s => catalog(`/kategorija/${w.slug}/${s.slug}`)); }
const brands = [...new Map(P.filter(p => p.brand).map(p => [slug(p.brand), p.brand]))];
brands.forEach(([b]) => catalog('/brend/' + b));
catalog('/akcije');
const plain = v => ({ body: v.html.replace(/<div class="map">[\s\S]*?<\/div>/, '').replace(/<form[\s\S]*?<\/form>/g, '') });
['/radnje', '/veleprodaja', ...Object.keys(INFO).filter(k => k !== 'veleprodaja').map(k => '/info/' + k)].forEach(p => build(p, plain));

// početna: isti sadržaj koji vidi i posjetilac bez JavaScript-a
const home = `<div class="wrap page"><h1>Sve za ljubimce. Na tri adrese i na jedan klik.</h1><p>${esc(homeDesc)}</p>${WORLDS.map(w => `<h2><a href="#/kategorija/${w.slug}">${w.name}</a></h2><ul>${w.subList.filter(s => s.count).map(s => link(`/kategorija/${w.slug}/${s.slug}`, s.label)).join('')}</ul>`).join('')}<h2>Brendovi</h2><ul>${brands.map(([b, n]) => link('/brend/' + b, n)).join('')}</ul></div>`;
put('index.html', shell.replace(/(<main id="app"[^>]*>)<\/main>/, (m, a) => a + real(home) + '</main>'));
put('404.html', page({ title: 'Stranica nije pronađena' + SUFFIX, desc: homeDesc, noindex: true, body: '<div class="wrap page"><h1>Ova stranica ne postoji</h1><p><a href="#/">Nazad u prodavnicu</a></p></div>' }));
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE + u}</loc></url>`).join('\n')}\n</urlset>\n`);

// provjere: bez duplih adresa, svaki interni link vodi na postojeći fajl, slike postoje
if (new Set(urls).size !== urls.length) throw Error('duple adrese');
const bad = new Set();
for (const u of [...urls, '/404.html']) {
  const h = read(u.endsWith('.html') ? u.slice(1) : u.slice(1) + 'index.html');
  for (const [, x] of h.matchAll(/href="(\/[^"#]*)"/g)) if (!urls.includes(x)) bad.add(`${u} -> ${x}`);
  if (/href="#\//.test(h.split('<main')[1].split('</main>')[0])) bad.add(u + ' ima # link');
}
for (const p of P) if (p.image && !existsSync(p.image)) bad.add('nema slike ' + p.image);
if (bad.size) throw Error('neispravno:\n' + [...bad].slice(0, 20).join('\n'));
const stale = readdirSync('proizvod').filter(d => !urls.includes(`/proizvod/${d}/`));
console.log(`${urls.length} stranica, izmijenjeno fajlova: ${changed}${stale.length ? `; suvišni folderi u proizvod/: ${stale.join(', ')}` : ''}`);
