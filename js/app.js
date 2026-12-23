'use strict';
/* Madagascar Aqua & Pet Shop – jedna aplikacija. Linkovi se pišu kao #/..., a stranice za Google
   (proizvodi, kategorije, brendovi, info) dobijaju pravu adresu preko realPath(). */
// OVDJE KASNIJE: WooCommerce Store API (/wp-json/wc/store/v1/products) – struktura products.json je ista.

const FREE_HN = 30, FREE_OTHER = 40; // besplatna dostava: Herceg Novi / ostali gradovi
const freeFrom = city => city === 'Herceg Novi' ? FREE_HN : FREE_OTHER;
const FREE_TXT = `Besplatna dostava: Herceg Novi od ${FREE_HN} €, ostali gradovi od ${FREE_OTHER} €`;
const DELIVERY_PRICE = 3;      
const WEB3FORMS_KEY = '078db83d-dda4-4aaf-b9e7-164e003aa0be';
// Plaćanje karticom (Monri preko Primatech-a). Prazno = opcija se ne prikazuje.
// Ovde ide adresa NAŠEG posrednika (workers/monri-proxy.js), nikad Primatech adresa ni token.
const PAY_PROXY = '';
const PAGE = 24;
const PHONE = '069 834 206', PHONE_WA = '38269834206';
const IG_URL = 'https://www.instagram.com/madagascar_aqua_and_petshop/';
const HOURS = 'Svaki dan 8–21h'; 
const STORES = [
  { id: 'meljine', name: 'Meljine', addr: 'Braće Pedišića 71', map: 'https://maps.app.goo.gl/BRKcCenUVCUxfx7N8' },
  { id: 'dubrava', name: 'Dubrava', addr: 'Zemunska 9', map: 'https://maps.app.goo.gl/JEqbvuywykDuCRXx6' },
  { id: 'topla', name: 'Topla', addr: 'Braće Grbića 5', map: 'https://maps.app.goo.gl/sTwc3BrQQtXPoPnB9' }
];
const CITIES = ['Herceg Novi', 'Podgorica', 'Nikšić', 'Budva', 'Bar', 'Kotor', 'Tivat', 'Ulcinj', 'Cetinje', 'Bijelo Polje', 'Pljevlja', 'Berane', 'Rožaje', 'Danilovgrad', 'Kolašin', 'Mojkovac', 'Plav', 'Gusinje', 'Andrijevica', 'Petnjica', 'Šavnik', 'Žabljak', 'Plužine', 'Tuzi', 'Zeta'];
const EASE_OUT = 'cubic-bezier(0.23,1,0.32,1)';
const DEFAULT_DESC = 'Pet shop Herceg Novi: hrana i oprema za pse, mačke, ptice i glodare, akvarijumi i SOBO oprema. 3 radnje, dostava po Crnoj Gori 1–3 dana, plaćanje pouzećem.';
const SEO_TAIL = 'Madagascar pet shop Herceg Novi – dostava po Crnoj Gori 1–3 dana, plaćanje pouzećem.';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (Math.round((+n || 0) * 100) / 100).toFixed(2).replace('.', ',') + '\u00a0€';
const norm = s => String(s || '').toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const disc = p => p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
const plural = n => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'proizvod' : 'proizvoda');
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privatni mod */ } }
};
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const FINE = matchMedia('(hover: hover) and (pointer: fine)');
const MOBILE = matchMedia('(max-width: 767px)');
const waLink = t => `https://wa.me/${PHONE_WA}?text=${encodeURIComponent(t)}`;
const viberLink = t => `viber://chat?number=%2B${PHONE_WA}&draft=${encodeURIComponent(t)}`;
const mapUrl = s => s.map || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${s.addr}, Herceg Novi, Crna Gora`);

/* ---------- ikone (Lucide) ---------- */
const IC = {
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  msg: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>',
  package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  badge: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/>',
  ig: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>',
  fb: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  searchX: '<path d="m13.5 8.5-5 5"/><path d="m8.5 8.5 5 5"/><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
  dog: '<path d="M11.25 16.25h1.5L12 17z"/><path d="M16 14v.5"/><path d="M4.42 11.247A13.152 13.152 0 0 0 4 14.556C4 18.728 7.582 21 12 21s8-2.272 8-6.444a11.702 11.702 0 0 0-.493-3.309"/><path d="M8 14v.5"/><path d="M8.5 8.5c-.384 1.05-1.083 2.028-2.344 2.5-1.931.722-3.576-.297-3.656-1-.113-.994 1.177-6.53 4-7 1.923-.321 3.651.845 3.651 2.235A7.497 7.497 0 0 1 14 5.277c0-1.39 1.844-2.598 3.767-2.277 2.823.47 4.113 6.006 4 7-.08.703-1.725 1.722-3.656 1-1.261-.472-1.855-1.45-2.239-2.5"/>',
  cat: '<path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/><path d="M8 14v.5"/><path d="M16 14v.5"/><path d="M11.25 16.25h1.5L12 17l-.75-.75Z"/>',
  fish: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/><path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4"/><path d="m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98"/>',
  bird: '<path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/><path d="M7 18a6 6 0 0 0 3.84-10.61"/>'
};
const icon = (n, cls = '', draw = false) => {
  const body = draw ? IC[n].replace(/<(path|circle|rect|polygon|line)/g, '<$1 pathLength="1"') : IC[n];
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
};

/* ---------- svjetovi i katalog ---------- */
const WORLDS = [
  { slug: 'psi', name: 'Psi', seo: 'Hrana i oprema za pse', root: 'PSI', icon: 'dog', c: '#F4A23B', ink: '#9A5A08', tint: '#FDF1DF',
    subs: ['Hrana za pse', 'Poslastice za pse', 'Amovi', 'Igračke za pse', 'Činije za Pse', 'Četke za pse', 'Ležaji', 'Higijena', 'Upijajuće higijenske prostirke za pse', 'Rashladne prostirke', 'Ograde i boksovi', 'Transporteri', 'Zimska garderoba za pse', 'Dodaci'] },
  { slug: 'macke', name: 'Mačke', seo: 'Hrana i oprema za mačke', root: 'Mačke', icon: 'cat', c: '#D9669E', ink: '#A33870', tint: '#FBE9F2',
    subs: ['Hrana za mačke', 'Poslastice za mačke', 'Pijesak za mačke', 'Činije', 'Igračke za mačke', 'Grebalice', 'Kućice', 'Toaleti za mačke', 'Transporteri', 'Higijena', 'Dodatna oprema'] },
  { slug: 'akvaristika', name: 'Akvaristika', seo: 'Akvaristika – akvarijumi, filteri i pumpe', root: 'Akvaristika', icon: 'fish', c: '#16A3C4', ink: '#0A6F87', tint: '#E2F4F9',
    subs: ['Akvarijumi', 'Filteri', 'Pumpe', 'Grijači za akvarijume', 'Čistači za akvarijume', 'Hrana za ribice', 'Pijesak za akvarijume', 'Ukrasi za akvarijume'] },
  { slug: 'ptice-i-glodari', name: 'Ptice i glodari', seo: 'Hrana i oprema za ptice i glodare', root: null, icon: 'bird', c: '#6CBF45', ink: '#3B7F1F', tint: '#ECF6E5',
    subs: ['Ptice', 'Glodari', 'Kavezi i oprema'] }
];
const ROOTS = WORLDS.map(w => w.root).filter(Boolean);
const lbl = c => c === 'Činije za Pse' ? 'Činije za pse' : c;
const wvars = w => w ? `--wx:${w.c};--wtx:${w.tint};--wix:${w.ink}` : '';
const P = PRODUCTS.map(p => {
  const cats = Array.isArray(p.categories) ? p.categories : [];
  const hasRoot = cats.some(c => ROOTS.includes(c));
  // Proizvod bez glavne kategorije (npr. samo "Amovi") ide u svijet svoje podkategorije.
  const ws = WORLDS.filter(w => (w.root && cats.includes(w.root)) || (!hasRoot && w.subs.some(s => cats.includes(s))));
  const na = p.price == null || p.price === '', price = +p.price || 0, old = +p.oldPrice || 0;
  return { ...p, na, stock: na ? 0 : p.stock, price, oldPrice: old > price ? old : null, brand: p.brand || null, cats, ws, w: ws[0] || null,
    qn: norm(p.name), q: norm([p.name, p.brand, p.sku, ...cats.map(lbl), ...ws.map(w => w.name)].join(' ')) };
});
const FEATURED = [
  { b: 'Sobo', t: 'Akvaristička oprema – pumpe, filteri, grijači' },
  { b: 'Monge', t: 'Hrana, poslastice i konzerve' },
  { b: 'Nobby', t: 'Oprema za pse i mačke' },
  { b: 'Royal Canin', t: 'Hrana i proizvodi' }
];
// stock/stockByStore dolaze iz programa u radnjama (kad se poveže); bez podatka = na stanju.
const inStock = p => p.stock == null || p.stock > 0;
const TOTAL = window.PRODUCT_TOTAL || P.length; // ukupan broj iz punog kataloga (i u demo modu)
const BYID = Object.fromEntries(P.map(p => [p.id, p]));
// Brojevi uvijek iz punog kataloga (u demo modu se prikazuje samo dio proizvoda).
const ALL = (window.PRODUCTS_ALL || PRODUCTS).map(p => {
  const cats = Array.isArray(p.categories) ? p.categories : [], hasRoot = cats.some(c => ROOTS.includes(c));
  return { cats, brand: p.brand || null, sale: +p.oldPrice > +p.price, ws: WORLDS.filter(w => (w.root && cats.includes(w.root)) || (!hasRoot && w.subs.some(s => cats.includes(s)))) };
});
const SALE_TOTAL = ALL.filter(p => p.sale).length;
const brandTotal = b => ALL.filter(p => p.brand && slug(p.brand) === slug(b)).length;
WORLDS.forEach(w => {
  w.items = P.filter(p => p.ws.includes(w));
  const all = ALL.filter(p => p.ws.includes(w));
  w.total = all.length;
  w.subList = w.subs.map(s => ({ name: s, label: lbl(s), slug: slug(lbl(s)), count: all.filter(p => p.cats.includes(s)).length }));
});
const W = s => WORLDS.find(w => w.slug === s);
const BRANDS = [...new Set(P.map(p => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const withImgFirst = l => [...l].sort((a, b) => !a.image - !b.image);

/* ---------- prave adrese (za Google) ----------
   Svaka adresa odavde mora imati HTML fajl: posle izmjene kataloga pokrenuti node scripts/build-seo.mjs */
const cut = s => s.length > 70 ? s.slice(0, 70).replace(/-[^-]*$/, '') : s;
function realPath(h) {
  if (h === '#/') return '/';
  if (!h.startsWith('#/') || h.includes('?')) return null;
  const [a, b, c, d] = h.slice(2).split('/');
  if (d) return null;
  if (a === 'proizvod') { const p = !c && BYID[parseInt(b, 10)]; return p ? `/proizvod/${p.id}-${cut(slug(p.name))}/` : null; }
  if (a === 'kategorija') {
    const w = W(b); if (!w) return null;
    if (!c) return `/kategorija/${b}/`;
    return w.subList.some(s => s.slug === c && s.count) ? `/kategorija/${b}/${c}/` : null;
  }
  if (a === 'brend') return b && !c && P.some(p => p.brand && slug(p.brand) === b) ? `/brend/${b}/` : null;
  if (h === '#/info/veleprodaja') return '/veleprodaja/';
  if (a === 'info') return !c && Object.hasOwn(INFO, b) ? `/info/${b}/` : null;
  return ['akcije', 'radnje', 'veleprodaja'].includes(a) && !b ? `/${a}/` : null;
}
const urlFor = h => realPath(h) || '/' + h;
const absUrl = h => location.origin + urlFor(h);

/* ---------- stanje ---------- */
let cart = store.get('mdg_cart', []).filter(i => i && BYID[i.id] && i.qty > 0);
let favs = new Set(store.get('mdg_fav', []).filter(id => BYID[id]));
let recent = store.get('mdg_recent', []).filter(id => BYID[id]);
const co = Object.assign({ name: '', phone: '', email: '', addr: '', city: 'Herceg Novi', method: 'delivery', shop: 'meljine', pay: 'pouzecem', note: '', agree: false }, store.get('mdg_co', {}));
co.step = 1; co.fail = null; co.agree = false; if (!PAY_PROXY) co.pay = 'pouzecem';
const isCard = () => !!PAY_PROXY && co.pay === 'kartica';
let errs = {}, orderState = null, cur = {}, obs = [], skT;
const saveCo = () => { const { step, fail, agree, ...rest } = co; store.set('mdg_co', rest); };

/* ---------- slike ---------- */
const ph = p => { const w = p && p.w; return `<div class="ph" style="--pt:${w ? w.tint : '#EEF2FA'};--pi:${w ? w.ink : '#1F3F94'}">${icon(w ? w.icon : 'paw')}<span>${esc((p && p.brand) || 'Madagascar')}</span></div>`; };
function imgHTML(p, eager = false) {
  // Slike samo iz images/ (polje image). Nema slike ili ne učita se → placeholder svijeta.
  if (!p.image) return ph(p);
  return `<img src="${esc(p.image)}" data-img="${p.id}" alt="${esc(p.name)}" width="800" height="800" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" onerror="imgErr(this)">`;
}
window.imgErr = el => {
  el.onerror = null; el.outerHTML = ph(BYID[el.dataset.img]);
};

/* ---------- komponente ---------- */
const pTxt = p => p.na ? 'Na upit' : eur(p.price);
const priceHTML = p => `<div class="price${p.oldPrice ? ' sale' : ''}"><strong>${pTxt(p)}</strong>${p.oldPrice ? `<s><span class="sr-only">Stara cijena </span>${eur(p.oldPrice)}</s>` : ''}</div>`;
const addLabel = '<span class="ba-def">' + icon('cart') + '<span class="t">Dodaj u korpu</span></span><span class="ba-ok">' + icon('check') + '<span class="t">Dodato</span></span>';
function card(p, i = 0, enter = false) {
  const d = disc(p), f = favs.has(p.id);
  return `<article class="card${enter && i < 12 ? ' enter' : ''}" data-pid="${p.id}" style="--i:${i}">
<a class="card-media" href="#/proizvod/${p.id}" tabindex="-1" aria-hidden="true">${imgHTML(p)}${d ? `<span class="badge-sale">-${d}%</span>` : ''}</a>
<button class="fav-btn" type="button" data-fav="${p.id}" aria-pressed="${f}" aria-label="Omiljeno: ${esc(p.name)}">${icon('heart')}</button>
<div class="card-body"><span class="card-brand">${esc(p.brand || (p.w ? p.w.name : ''))}</span>
<h3 class="card-title"><a href="#/proizvod/${p.id}">${esc(p.name)}</a></h3>
<div class="card-foot">${priceHTML(p)}${inStock(p) ? `<button class="btn btn-lime btn-add" type="button" data-add="${p.id}" aria-label="Dodaj u korpu: ${esc(p.name)}">${addLabel}</button>` : '<span class="out-tag">Nema na stanju</span>'}</div></div></article>`;
}
const crumbs = list => `<nav class="crumbs" aria-label="Putanja"><ol>${list.map((c, i) => `<li>${c[1] && i < list.length - 1 ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span aria-current="page">${esc(c[0])}</span>`}</li>`).join('')}</ol></nav>`;
const stepper = (id, q) => `<div class="stepper" role="group" aria-label="Količina"><button type="button" data-dec="${id}" data-fk="dec-${id}" aria-label="Smanji količinu">${icon('minus')}</button><output>${q}</output><button type="button" data-inc="${id}" data-fk="inc-${id}" aria-label="Povećaj količinu">${icon('plus')}</button></div>`;
const carousel = (id, items) => `<div class="carousel" data-carousel id="${id}"><div class="car-track" tabindex="0" role="region" aria-label="Lista proizvoda">${items.map((p, i) => `<div class="car-item">${card(p, i)}</div>`).join('')}</div><div class="car-progress" aria-hidden="true"><span></span></div></div>`;
const carNav = id => `<div class="car-nav"><button class="icon-btn" type="button" data-car="${id}" data-dir="-1" aria-label="Prethodni">${icon('chevL')}</button><button class="icon-btn" type="button" data-car="${id}" data-dir="1" aria-label="Sljedeći">${icon('chevR')}</button></div>`;
const slot = (label, w, icons) => `<div class="slot" style="${wvars(w)}" data-slot="${label}"><div class="slot-ics">${icons.map(n => icon(n)).join('')}</div></div>`;
function pickRR(list, brands, n) {
  list = withImgFirst(list);
  const buckets = brands.map(b => list.filter(p => p.brand === b)), out = [];
  for (let i = 0; out.length < n && buckets.some(b => i < b.length); i++) buckets.forEach(b => { if (b[i] && out.length < n) out.push(b[i]); });
  for (const p of list) { if (out.length >= n) break; if (!out.includes(p)) out.push(p); }
  return out;
}

/* ---------- korpa ---------- */
const saveCart = () => store.set('mdg_cart', cart);
const cartCount = () => cart.reduce((s, i) => s + i.qty, 0);
const subtotal = () => Math.round(cart.reduce((s, i) => s + BYID[i.id].price * i.qty, 0) * 100) / 100;
const shipping = (sub, method, city = co.city) => (method === 'pickup' || sub >= freeFrom(city) || sub === 0) ? 0 : DELIVERY_PRICE;
function addToCart(id, qty = 1) {
  if (!inStock(BYID[id])) return;
  const it = cart.find(i => i.id === id);
  if (it) it.qty = Math.min(99, it.qty + qty); else cart.push({ id, qty: Math.min(99, qty) });
  saveCart(); updateCart();
}
function setQty(id, q) {
  const it = cart.find(i => i.id === id); if (!it) return;
  if (q < 1) return removeItem(id);
  it.qty = Math.min(99, q); saveCart(); updateCart();
}
function removeItem(id) {
  const idx = cart.findIndex(i => i.id === id); if (idx < 0) return;
  const [it] = cart.splice(idx, 1); saveCart(); updateCart();
  toast(`Uklonjeno: ${BYID[id].name}`, { action: 'Vrati', timeout: 5000, onAction: () => { cart.splice(Math.min(idx, cart.length), 0, it); saveCart(); updateCart(); } });
}
const totalsHTML = method => { const s = subtotal(), sh = shipping(s, method); return `<dl class="totals"><div><dt>Međuzbir</dt><dd>${eur(s)}</dd></div><div><dt>Dostava${method === 'pickup' ? ' (preuzimanje u radnji)' : ''}</dt><dd>${sh ? eur(sh) : 'Besplatno'}</dd></div><div class="tot"><dt>Ukupno</dt><dd>${eur(s + sh)}</dd></div></dl>`; };
const fsText = s => s < FREE_HN ? `Još <strong>${eur(FREE_HN - s)}</strong> do besplatne dostave za Herceg Novi (ostali gradovi od ${eur(FREE_OTHER)})` : s < FREE_OTHER ? `<strong>Besplatna dostava za Herceg Novi</strong> · ostali gradovi još ${eur(FREE_OTHER - s)}` : '<strong>Besplatna dostava</strong> za ovu porudžbinu';
const fsHTML = () => { const s = subtotal(); return `<div class="fs"><p>${fsText(s)}</p><div class="fs-bar"><span style="transform:scaleX(${Math.min(1, s / FREE_HN)})"></span></div></div>`; };
const ciHTML = () => cart.map(i => { const p = BYID[i.id]; return `<li class="ci" data-pid="${p.id}"><a class="ci-img" href="#/proizvod/${p.id}" tabindex="-1" aria-hidden="true">${imgHTML(p)}</a><div><a class="ci-name" href="#/proizvod/${p.id}">${esc(p.name)}</a><span class="ci-unit">${eur(p.price)} / kom</span><div class="ci-row">${stepper(p.id, i.qty)}<strong class="ci-sum">${eur(p.price * i.qty)}</strong></div></div><button class="icon-btn ci-rm" type="button" data-remove="${p.id}" data-fk="rm-${p.id}" aria-label="Ukloni: ${esc(p.name)}">${icon('trash')}</button></li>`; }).join('');
const emptyCartHTML = () => `<div class="empty"><div class="empty-ic">${icon('cart')}</div><h2>Korpa je prazna</h2><p>Dodajte proizvode iz naše ponude.</p><a class="btn btn-lime" href="#/">Nazad u prodavnicu</a></div>`;

function updateCart() {
  const n = cartCount();
  $$('[data-cart-count]').forEach(b => {
    if (b.textContent !== String(n)) {
      b.textContent = n;
      if (!REDUCED.matches && n) b.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE_OUT });
    }
    b.hidden = !n;
  });
  const s = subtotal();
  $('#dr-n').textContent = n ? `(${n})` : '';
  $('#dr-fs-t').innerHTML = fsText(s);
  $('#dr-fs-bar').style.transform = `scaleX(${Math.min(1, s / FREE_HN)})`;
  $('#dr-fs').hidden = !n; $('#dr-foot').hidden = !n;
  keepFocus(() => { $('#dr-items').innerHTML = ciHTML(); });
  $('#dr-empty').hidden = !!n;
  if (!n) $('#dr-empty').innerHTML = `<div class="empty-ic">${icon('cart')}</div><p>Korpa je prazna.</p><button class="btn btn-lime" type="button" data-close>Nastavi kupovinu</button>`;
  $('#dr-totals').innerHTML = totalsHTML('delivery');
  if (cur.view === 'korpa') keepFocus(() => { const v = viewCart(); app.innerHTML = v.html; });
  if (cur.view === 'checkout' && !orderState) { if (!cart.length) rerender(); else { const el = $('#co-sum'); if (el) el.innerHTML = coSumHTML(); } }
}
function flyToCart(srcEl) {
  const target = $$('[data-cart-target]').find(e => e.getClientRects().length && getComputedStyle(e).display !== 'none' && e.closest('.bnav, .h-actions') && getComputedStyle(e.closest('.bnav, .h-actions')).display !== 'none');
  const bump = () => target && !REDUCED.matches && target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300, easing: EASE_OUT });
  if (REDUCED.matches || !srcEl || !target) return;
  const r = srcEl.getBoundingClientRect(), t = target.getBoundingClientRect();
  if (!r.width) return bump();
  const outer = document.createElement('div'), inner = srcEl.cloneNode(true);
  outer.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:250;pointer-events:none;will-change:transform`;
  inner.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#fff;border-radius:16px;will-change:transform';
  outer.appendChild(inner); document.body.appendChild(outer);
  const dx = t.left + t.width / 2 - (r.left + r.width / 2), dy = t.top + t.height / 2 - (r.top + r.height / 2);
  outer.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: 600, easing: EASE_OUT });
  const a = inner.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: `translateY(${Math.min(-60, dy * .25 - 90)}px) scale(.55)`, opacity: 1, offset: .4 }, { transform: `translateY(${dy}px) scale(.12)`, opacity: .4 }], { duration: 600, easing: 'cubic-bezier(0.77,0,0.175,1)' });
  a.onfinish = () => { outer.remove(); bump(); };
}
function markAdded(btn) {
  clearTimeout(btn._t); btn.classList.add('added');
  btn._t = setTimeout(() => btn.classList.remove('added'), 1200);
}

/* ---------- omiljeno ---------- */
function toggleFav(id) {
  favs.has(id) ? favs.delete(id) : favs.add(id);
  store.set('mdg_fav', [...favs]);
  $$(`[data-fav="${id}"]`).forEach(b => b.setAttribute('aria-pressed', String(favs.has(id))));
  updateFavCount();
  toast(favs.has(id) ? 'Dodato u omiljene' : 'Uklonjeno iz omiljenih');
  if (cur.view === 'fav') keepFocus(() => { app.innerHTML = viewFav().html; });
}
const updateFavCount = () => $$('[data-fav-count]').forEach(b => { b.textContent = favs.size; b.hidden = !favs.size; });

/* ---------- slojevi (drawer, sheet, pretraga, lightbox) ---------- */
const FOC = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,[tabindex]:not([tabindex="-1"]),summary';
const layers = [];
function openLayer(el, focusSel) {
  if (layers.some(l => l.el === el)) return;
  closeMega();
  layers.push({ el, prev: document.activeElement });
  el.hidden = false; void el.offsetWidth; el.classList.add('open');
  document.body.classList.add('locked');
  const f = (focusSel && $(focusSel, el)) || $$(FOC, el.querySelector('.panel')).find(x => x.offsetParent);
  f && f.focus({ preventScroll: true });
}
function closeLayer(el, restore = true) {
  const i = layers.findIndex(l => l.el === el); if (i < 0) return;
  const [l] = layers.splice(i, 1);
  el.classList.remove('open');
  setTimeout(() => { if (!el.classList.contains('open')) el.hidden = true; }, REDUCED.matches ? 150 : 260);
  if (!layers.length) document.body.classList.remove('locked');
  if (restore && l.prev && document.contains(l.prev)) l.prev.focus({ preventScroll: true });
}
const closeTop = () => layers.length && closeLayer(layers[layers.length - 1].el);
const closeAll = () => [...layers].reverse().forEach(l => closeLayer(l.el, false));

/* ---------- toast ---------- */
function toast(msg, { action, onAction, timeout = 3000 } = {}) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button class="toast-act" type="button">${icon('undo')}${esc(action)}</button>` : ''}`;
  $('#toasts').appendChild(t);
  requestAnimationFrame(() => t.classList.add('in'));
  const kill = () => { t.classList.remove('in'); setTimeout(() => t.remove(), 200); };
  const tm = setTimeout(kill, timeout);
  if (action) t.querySelector('button').onclick = () => { clearTimeout(tm); onAction(); kill(); };
}
const announce = m => { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = m; }, 30); };
function keepFocus(fn) {
  const k = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.fk;
  fn();
  if (k) { const el = $(`[data-fk="${k}"]`); el && el.focus({ preventScroll: true }); }
}

/* ---------- meta ---------- */
const shortDesc = s => { s = s.replace(/\s+/g, ' ').trim(); return s.length > 160 ? s.slice(0, 158).replace(/[\s,.–-]+\S*$/, '') + '…' : s; };
function setMeta(title, desc, ld, noindex) {
  const t = title ? `${title} | Madagascar Pet Shop Herceg Novi` : 'Pet Shop Herceg Novi – hrana i oprema za ljubimce i akvaristika | Madagascar';
  const d = shortDesc(desc || DEFAULT_DESC);
  const m = (sel, attr, key) => { let el = $(sel); if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); } return el; };
  document.title = t;
  m('meta[name="description"]', 'name', 'description').setAttribute('content', d);
  m('meta[property="og:title"]', 'property', 'og:title').setAttribute('content', t);
  m('meta[property="og:description"]', 'property', 'og:description').setAttribute('content', d);
  m('meta[name="robots"]', 'name', 'robots').setAttribute('content', noindex ? 'noindex, follow' : 'index, follow');
  const url = noindex ? '' : location.origin + (realPath('#' + parse().path) || '/');
  let cn = $('link[rel="canonical"]'); if (!cn) { cn = document.createElement('link'); cn.rel = 'canonical'; document.head.appendChild(cn); }
  cn.href = url || location.href;
  m('meta[property="og:url"]', 'property', 'og:url').setAttribute('content', url || location.href);
  let s = $('#ld-page'); if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-page'; document.head.appendChild(s); }
  s.textContent = ld ? JSON.stringify(ld) : '';
}
const ldCrumbs = cr => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: cr.map(([n, h], i) => ({ '@type': 'ListItem', position: i + 1, name: n, ...(h ? { item: absUrl(h) } : {}) })) });
function setLD(obj) {
  let s = $('#ld-dyn');
  if (!obj) { s && s.remove(); return; }
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld-dyn'; document.head.appendChild(s); }
  s.textContent = JSON.stringify(obj);
}
function setWorld(w) {
  const r = document.documentElement.style;
  if (w) { r.setProperty('--wc', w.c); r.setProperty('--wt', w.tint); r.setProperty('--wi', w.ink); }
  else { r.removeProperty('--wc'); r.removeProperty('--wt'); r.removeProperty('--wi'); }
}

/* ---------- ruter ---------- */
const app = $('#app');
let navCount = 0; // broj navigacija unutar sajta – za dugme Nazad
function parse() {
  const h = location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname.replace(/index\.html$/, '').replace(/(.)\/$/, '$1');
  const [path, qs = ''] = h.split('?');
  return { path: path || '/', parts: path.split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch (e) { return s; } }), q: new URLSearchParams(qs) };
}
function resolve(r) {
  const [a, b] = r.parts;
  if (!a) return viewHome();
  if (['kategorija', 'akcije', 'brend', 'pretraga'].includes(a)) return viewCatalog(r);
  if (a === 'proizvod' && r.parts.length === 2) return viewProduct(parseInt(b, 10));
  if (a === 'korpa') return viewCart();
  if (a === 'porudzbina') return viewCheckout();
  if (a === 'radnje') return viewStores();
  if (a === 'veleprodaja' || (a === 'info' && b === 'veleprodaja')) return viewWholesale();
  if (a === 'info' && INFO[b]) return viewInfo(b);
  if (a === 'omiljeno') return viewFav();
  return null;
}
function route(initial) {
  const r = parse();
  if (cur.view === 'catalog' && cur.path === r.path) { cur.r = r; catalogUpdate(false); return; }
  closeAll(); closeMega();
  obs.forEach(o => o.disconnect()); obs = [];
  document.body.classList.remove('strip');
  setWorld(null); setLD(null);
  const v = resolve(r) || view404();
  if (v.view !== 'checkout') { orderState = null; co.fail = null; }
  cur = { view: v.view, path: r.path, r, back: v.back };
  if (!initial) navCount++;
  document.body.classList.toggle('on-pdp', v.view === 'product' || v.view === 'catalog');
  app.innerHTML = v.html;
  setMeta(v.title, v.desc, v.ld, v.noindex);
  window.scrollTo(0, 0);
  try { v.after && v.after(); } catch (err) { console.error('Greška pri inicijalizaciji stranice:', err); }
  $$('.bnav [data-bn]').forEach(a => a.toggleAttribute('aria-current', a.dataset.bn === r.path));
  $$('.bnav [data-bn][aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
  $$('.wn-pill').forEach(p => p.classList.toggle('cur', !!p.dataset.path && r.path.startsWith(p.dataset.path)));
  if (!initial) app.focus({ preventScroll: true });
}
function rerender() { const v = resolve(cur.r) || view404(); app.innerHTML = v.html; v.after && v.after(); }
function go(h) {
  const u = urlFor(h);
  if (location.pathname + location.hash === u) { closeAll(); closeMega(); window.scrollTo(0, 0); return; }
  history.pushState(null, '', u); route(false);
}
// #/... linkovi dobijaju pravu adresu u href, a originalna ruta ostaje u data-h
const realLinks = root => $$('a[href^="#/"]', root).forEach(a => { a.dataset.h = a.getAttribute('href'); a.setAttribute('href', urlFor(a.dataset.h)); });

/* ---------- POČETNA ---------- */
function viewHome() {
  const sale = P.filter(p => p.oldPrice).sort((a, b) => disc(b) - disc(a));
  const dogFood = pickRR(P.filter(p => p.cats.includes('Hrana za pse')), ['Josera', 'Royal Canin'], 8);
  const catFood = pickRR(P.filter(p => p.cats.includes('Hrana za mačke')), ['Whiskas', 'Josera', 'Royal Canin'], 8);
  // samo stare studijske slike (images/p123.webp); nove slike su slikane telefonom
  const newest = P.filter(p => /^images\/p\d+\.webp$/.test(p.image || '') && p.price != null).sort((a, b) => b.id - a.id).slice(0, 8);
  const sobo = W('akvaristika').subList;
  const waveA = 'M0 44 Q180 14 360 44 T720 44 T1080 44 T1440 44 T1800 44 T2160 44 T2520 44 T2880 44 V120 H0Z';
  const waveB = 'M0 30 Q180 60 360 30 T720 30 T1080 30 T1440 30 T1800 30 T2160 30 T2520 30 T2880 30 V120 H0Z';
  const html = [
    () => `
<section class="hero" aria-labelledby="hero-t">
  <div class="hero-land"><div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="hero-kick"><a href="#/kategorija/psi">Maloprodaja</a><span aria-hidden="true">•</span><a href="#/veleprodaja">Veleprodaja</a></p>
      <h1 id="hero-t">Sve za ljubimce. Na tri adrese i na <span>jedan klik.</span></h1>
      <p>Hrana i oprema za ljubimce i akvarijume, ${plural(TOTAL)}.</p>
      <div class="hero-cta"><a class="btn btn-indigo" href="#/kategorija/psi">Pogledaj ponudu ${icon('arrow')}</a><a class="btn btn-ghost" href="#/akcije">Akcije</a></div>
      <ul class="hero-facts"><li>${icon('store')}3 lokacije u Herceg Novom</li><li>${icon('truck')}Dostava 1–3 dana</li><li>${icon('package')}Preuzimanje u prodavnici</li></ul>
    </div>
    ${heroDealsHTML(sale)}
  </div></div>
  <!-- SLIKA_02: akvarijum sa ribicama kao pozadina vode (kad stigne: background-image na .hero-water) -->
  <div class="hero-water on-dark">
    <div class="waves" aria-hidden="true">
      <svg class="wave w1" viewBox="0 0 2880 120" preserveAspectRatio="none"><path d="${waveA}" fill="#123072"/></svg>
    </div>
    <div class="wrap"><nav class="hero-worlds" aria-label="Kategorije">${WORLDS.map(w => `<a class="hw" href="#/kategorija/${w.slug}" style="${wvars(w)}"><span class="hw-ic">${icon(w.icon)}</span><span><strong>${w.name}</strong><small>${plural(w.total)}</small></span>${icon('chevR')}</a>`).join('')}</nav></div>
  </div>
</section>`,
    () => sale.length < 2 ? '' : `
<section class="sec" aria-labelledby="h-akcije"><div class="wrap">
  <div class="sec-head"><div><h2 id="h-akcije">Akcije</h2><p>${plural(SALE_TOTAL)} po sniženoj cijeni</p></div><div class="acts">${carNav('car-sale')}<a class="link-arrow" href="#/akcije">Sve akcije ${icon('arrow')}</a></div></div>
  ${carousel('car-sale', sale)}
</div></section>`,
    () => !dogFood.length && !catFood.length ? '' : `
<section class="sec tight" aria-labelledby="h-naj"><div class="wrap">
  <div class="sec-head"><div><h2 id="h-naj">Najtraženije za pse i mačke</h2></div></div>
  ${dogFood.length ? `<div class="sec-head" style="margin-bottom:16px"><h3 class="row-title" style="margin:0"><span class="wn-ic" style="${wvars(W('psi'))}">${icon('dog')}</span>Hrana za pse</h3><div class="acts">${carNav('car-dog')}<a class="link-arrow" href="#/kategorija/psi/hrana-za-pse">Sve ${icon('arrow')}</a></div></div>
  ${carousel('car-dog', dogFood)}` : ''}
  ${catFood.length ? `<div class="sec-head" style="margin:40px 0 16px"><h3 class="row-title" style="margin:0"><span class="wn-ic" style="${wvars(W('macke'))}">${icon('cat')}</span>Hrana za mačke</h3><div class="acts">${carNav('car-cat')}<a class="link-arrow" href="#/kategorija/macke/hrana-za-macke">Sve ${icon('arrow')}</a></div></div>
  ${carousel('car-cat', catFood)}` : ''}
</div></section>`,
    () => `
<section class="sec" aria-labelledby="h-sobo"><div class="wrap"><div class="sobo on-dark">
  <div class="sobo-txt">
    <p class="sobo-k">Uvoz i distribucija</p>
    <h2 id="h-sobo">SOBO akvaristika za Crnu Goru</h2>
    <p>Glavni smo uvoznik i distributer SOBO programa za Crnu Goru: akvarijumske pumpe, filteri, grijači i ostala akvaristička oprema. Za maloprodaju i veleprodaju.</p>
    <div class="sobo-l">${['Pumpe', 'Filteri', 'Grijači za akvarijume', 'Čistači za akvarijume'].map(n => sobo.find(s => s.name === n)).filter(s => s && s.count).map(s => `<a class="pill" href="#/kategorija/akvaristika/${s.slug}">${esc(s.label)}</a>`).join('')}</div>
    <div class="hero-cta"><a class="btn btn-lime" href="#/brend/sobo">SOBO ponuda ${icon('arrow')}</a><a class="btn sobo-vp" href="#/veleprodaja">Veleprodaja</a></div>
  </div>
  <p class="sobo-mark" aria-hidden="true">SOBO</p>
</div></div></section>
<section class="sec tight" aria-labelledby="h-br"><div class="wrap">
  <div class="sec-head"><div><h2 id="h-br">Naši brendovi</h2><p>Uvoz, veleprodaja i maloprodaja u Crnoj Gori.</p></div></div>
  <div class="fb">${FEATURED.map(f => { const n = brandTotal(f.b); return `<a class="fb-c" href="#/brend/${slug(f.b)}"><strong>${f.b}</strong><span>${f.t}</span><small>${n ? plural(n) : 'Pitajte u radnji'}</small></a>`; }).join('')}<a class="fb-c" href="#/kategorija/akvaristika" style="${wvars(W('akvaristika'))}"><strong>Akvaristika</strong><span>Kompletna ponuda</span><small>${plural(W('akvaristika').total)}</small></a></div>
</div></section>`,
    () => newest.length < 4 ? '' : `
<section class="sec tight" aria-labelledby="h-new"><div class="wrap">
  <div class="sec-head"><div><h2 id="h-new">Najnovije u ponudi</h2></div><a class="link-arrow" href="#/pretraga?sort=najnovije">Pogledaj sve ${icon('arrow')}</a></div>
  <div class="grid g4">${newest.map((p, i) => card(p, i)).join('')}</div>
</div></section>`,
    () => `
<section class="sec tight" aria-labelledby="h-rad"><div class="wrap">
  <div class="sec-head"><div><h2 id="h-rad">Tri radnje u Herceg Novom</h2><p>${HOURS}</p></div><a class="link-arrow" href="#/radnje">Sve o radnjama ${icon('arrow')}</a></div>
  ${storesHTML()}
</div></section>`,
    () => `
<section class="sec tight" aria-label="Veleprodaja"><div class="wrap"><div class="vp-band on-dark"><p>Imate pet shop, salon ili ste uzgajivač? Javite se za veleprodajne cijene.</p><a class="btn btn-lime" href="#/veleprodaja">Veleprodaja ${icon('arrow')}</a></div></div></section>`,
    () => `
<section class="sec tight" aria-labelledby="h-ig"><div class="wrap">
  <div class="sec-head"><div><h2 id="h-ig">Pratite nas <a href="${IG_URL}" target="_blank" rel="noopener">@madagascar_aqua_and_petshop</a></h2></div></div>
  <div class="ig">${[0, 1, 2, 3, 4, 5].map(i => { const w = WORLDS[i % 4]; return `<a class="slot" href="${IG_URL}" target="_blank" rel="noopener" style="${wvars(w)}" aria-label="Instagram objava ${i + 1}">${icon(w.icon)}</a>`; }).join('')}</div>
</div></section>`
  ].map(f => { try { return f(); } catch (err) { console.error('Sekcija početne nije prikazana:', err); return ''; } }).join('\n');
  return { view: 'home', html, after: homeAfter };
}
function storesHTML(map = true) {
  return `<div class="stores">${STORES.map((s, i) => `<article class="store">${slot(`SLIKA_0${i + 3} – radnja ${s.name}`, WORLDS[i], ['store'])}<div class="store-body"><h3>${s.name}</h3><p class="store-row">${icon('pin')}${s.addr}, Herceg Novi</p><p class="store-row">${icon('clock')}${HOURS}</p><p class="store-row">${icon('phone')}${PHONE}</p><div class="store-btns"><a class="btn btn-outline sm" href="${mapUrl(s)}" target="_blank" rel="noopener">${icon('nav')}Navigacija</a><a class="btn btn-indigo sm" href="tel:+${PHONE_WA}">${icon('phone')}Pozovi</a></div></div></article>`).join('')}</div>
  ${map ? `<div class="map"><iframe title="Mapa radnji Madagascar u Herceg Novom" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent('Madagascar pet shop Herceg Novi')}&output=embed"></iframe></div>` : ''}`;
}
function heroDealsHTML(sale) {
  const l = withImgFirst(sale).filter(p => p.image).slice(0, 8);
  if (!l.length) return '';
  return `<div class="hero-media hd" id="hd" role="region" aria-roledescription="carousel" aria-label="Proizvodi na akciji">
  <div class="hd-head"><span class="hd-tag">${icon('tag')}Na akciji</span><a href="#/akcije" class="hd-all">Sve akcije ${icon('arrow')}</a></div>
  <div class="hd-stage">${l.map((p, i) => `<a class="hd-slide${i ? '' : ' on'}" href="#/proizvod/${p.id}" data-pid="${p.id}" aria-hidden="${!!i}" tabindex="${i ? -1 : 0}"><span class="hd-img">${imgHTML(p, i === 0)}<b class="badge-sale">-${disc(p)}%</b></span><span class="hd-info"><small>${esc(p.brand || '')}</small><span class="hd-name">${esc(p.name)}</span>${priceHTML(p)}</span></a>`).join('')}</div>
  <div class="hd-dots">${l.map((p, i) => `<button type="button" data-hd="${i}" aria-label="Proizvod ${i + 1} od ${l.length}"${i ? '' : ' aria-current="true"'}></button>`).join('')}</div>
</div>`;
}
let hdT;
function hdGo(i) {
  const s = $$('#hd .hd-slide'); if (!s.length) return;
  const n = (i + s.length) % s.length;
  s.forEach((el, k) => { el.classList.toggle('on', k === n); el.setAttribute('aria-hidden', String(k !== n)); el.tabIndex = k === n ? 0 : -1; });
  $$('#hd [data-hd]').forEach((d, k) => d.toggleAttribute('aria-current', k === n));
  $('#hd').dataset.i = n;
}
function hdStart() {
  clearInterval(hdT);
  const hd = $('#hd'); if (!hd || REDUCED.matches) return;
  hdT = setInterval(() => { if (!document.contains(hd)) return clearInterval(hdT); if (hd.matches(':hover, :focus-within') || document.hidden) return; hdGo(+(hd.dataset.i || 0) + 1); }, 3500);
}
function homeAfter() {
  initCarousels();
  hdStart();
  const b = $('.bubbles');
  if (b && !REDUCED.matches && !MOBILE.matches) {
    b.innerHTML = Array.from({ length: 9 }, () => { const s = 4 + Math.random() * 8; return `<span style="left:${(2 + Math.random() * 96).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;animation-duration:${(6 + Math.random() * 6).toFixed(1)}s;animation-delay:-${(Math.random() * 10).toFixed(1)}s"></span>`; }).join('');
  }
  const hw = $('.hero-worlds');
  if (hw && 'IntersectionObserver' in window) {
    const o = new IntersectionObserver(([e]) => document.body.classList.toggle('strip', !e.isIntersecting && e.boundingClientRect.top < 0));
    o.observe(hw); obs.push(o);
  }
  heroScroll();
}
let waveY = 0, waveRun = false;
function heroScroll() {
  const waves = $('.waves');
  if (!waves || REDUCED.matches || waveRun) return;
  waveRun = true;
  const loop = () => {
    const hero = $('.hero');
    if (!hero || !document.contains(waves)) { waveRun = false; return; }
    const target = -40 * Math.min(1, Math.max(0, scrollY / hero.offsetHeight));
    waveY += (target - waveY) * 0.12;
    waves.style.transform = `translate3d(0,${waveY.toFixed(2)}px,0)`;
    if (Math.abs(target - waveY) > 0.1) requestAnimationFrame(loop); else waveRun = false;
  };
  requestAnimationFrame(loop);
}
addEventListener('scroll', () => { if (cur.view === 'home') heroScroll(); }, { passive: true });
function initCarousels() {
  $$('[data-carousel]', app).forEach(c => {
    const tr = $('.car-track', c), bar = $('.car-progress span', c);
    const upd = () => { const max = tr.scrollWidth - tr.clientWidth; bar.style.transform = `scaleX(${max > 0 ? Math.max(0.08, (tr.scrollLeft + tr.clientWidth) / tr.scrollWidth) : 1})`; };
    tr.addEventListener('scroll', upd, { passive: true }); upd();
  });
}

/* ---------- KATALOG ---------- */
const SORTS = [['preporuceno', 'Preporučeno'], ['najnovije', 'Najnovije'], ['cijena-rastuce', 'Cijena rastuće'], ['cijena-opadajuce', 'Cijena opadajuće'], ['popust', 'Popust']];
function searchProducts(q) {
  const toks = norm(q).split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  const score = p => (p.qn.startsWith(toks[0]) ? 3 : 0) + (toks.every(t => p.qn.includes(t)) ? 2 : 0);
  return P.filter(p => toks.every(t => p.q.includes(t))).sort((a, b) => score(b) - score(a));
}
function catCtx(r) {
  const [a, b, c] = r.parts;
  const c0 = { world: null, sub: null, kind: a, crumbs: [['Početna', '#/']] };
  if (a === 'kategorija') {
    const w = W(b); if (!w || r.parts.length > 3) return null;
    c0.world = w; c0.base = w.items; c0.title = w.name; c0.crumbs.push([w.name, '#/kategorija/' + w.slug]);
    if (c) {
      const s = w.subList.find(x => x.slug === c); if (!s) return null;
      c0.sub = s; c0.base = w.items.filter(p => p.cats.includes(s.name)); c0.title = s.label; c0.total = s.count; c0.crumbs.push([s.label]);
    }
    if (c0.total == null) c0.total = w.total;
    c0.desc = c0.sub ? `${c0.sub.label} – ${w.name.toLowerCase()}: ${plural(c0.total)} na jednom mjestu. ${SEO_TAIL}` : `${w.name}: hrana, poslastice i oprema – ${plural(c0.total)}. ${SEO_TAIL}`;
  } else if (a === 'akcije') {
    c0.base = P.filter(p => p.oldPrice); c0.total = SALE_TOTAL; c0.title = 'Akcije'; c0.crumbs.push(['Akcije']);
    c0.desc = `Akcije i snižene cijene hrane i opreme za pse, mačke i akvarijume. ${SEO_TAIL}`;
  } else if (a === 'brend') {
    c0.base = P.filter(p => p.brand && slug(p.brand) === slug(b || '')); c0.title = c0.base[0] ? c0.base[0].brand : ((FEATURED.find(f => slug(f.b) === slug(b || '')) || {}).b || b || 'Brend'); c0.total = brandTotal(b || '');
    c0.crumbs.push(['Brendovi'], [c0.title]); c0.crumbs.splice(1, 1);
    c0.desc = `${c0.title} u Crnoj Gori – ${plural(c0.total)}${slug(c0.title) === 'sobo' ? '. Ovlašćeni uvoznik i distributer SOBO akvarističke opreme: pumpe, filteri, grijači' : ''}. ${SEO_TAIL}`;
  } else if (a === 'pretraga') {
    const q = (r.q.get('q') || '').trim();
    c0.noindex = !!q;
    c0.q = q; c0.base = q ? searchProducts(q) : P; c0.title = q ? `Rezultati za „${q}“` : 'Svi proizvodi'; c0.crumbs.push([q ? 'Pretraga' : 'Svi proizvodi']);
  } else return null;
  c0.seo = c0.world && !c0.sub ? c0.world.seo : a === 'akcije' ? 'Akcije – hrana i oprema za ljubimce' : a === 'brend' ? c0.title + ' Crna Gora' : c0.title;
  return c0;
}
function getF(r) {
  const q = r.q, num = k => { const v = parseFloat(q.get(k)); return isFinite(v) ? v : null; };
  return { b: (q.get('b') || '').split(',').filter(Boolean), min: num('min'), max: num('max'), sale: q.get('akcija') === '1', sort: SORTS.some(s => s[0] === q.get('sort')) ? q.get('sort') : 'preporuceno' };
}
function setF(patch) {
  const p = new URLSearchParams(cur.r.q);
  for (const [k, v] of Object.entries(patch)) {
    if (v == null || v === '' || v === false || (Array.isArray(v) && !v.length)) p.delete(k);
    else p.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : String(v));
  }
  const s = p.toString();
  go('#' + cur.r.path + (s ? '?' + s : ''));
}
function applyF(base, f) {
  const l = base.filter(p => (!f.b.length || f.b.includes(p.brand)) && (f.min == null || p.price >= f.min) && (f.max == null || p.price <= f.max) && (!f.sale || p.oldPrice));
  const s = { najnovije: (a, b) => b.id - a.id, 'cijena-rastuce': (a, b) => a.price - b.price, 'cijena-opadajuce': (a, b) => b.price - a.price, popust: (a, b) => disc(b) - disc(a) }[f.sort];
  return s ? [...l].sort(s) : l;
}
function viewCatalog(r) {
  const c = catCtx(r); if (!c) return null;
  const w = c.world;
  const html = `
<section class="cat-head"><div class="wrap">
  ${crumbs(c.crumbs)}
  <div class="cat-title">${w ? `<span class="cat-ic">${icon(w.icon, REDUCED.matches ? '' : 'draw', true)}</span>` : c.kind === 'akcije' ? `<span class="cat-ic">${icon('tag')}</span>` : ''}<div><h1 id="cat-h1"></h1><p class="cat-count" id="cat-count"></p></div></div>
  ${w ? `<nav class="sub-pills" aria-label="Podkategorije"><a class="pill${!c.sub ? ' on' : ''}" href="#/kategorija/${w.slug}"${!c.sub ? ' aria-current="page"' : ''}>Sve <span>${w.total}</span></a>${w.subList.filter(s => s.count).map(s => `<a class="pill${c.sub === s ? ' on' : ''}" href="#/kategorija/${w.slug}/${s.slug}"${c.sub === s ? ' aria-current="page"' : ''}>${esc(s.label)} <span>${s.count}</span></a>`).join('')}</nav>` : ''}
</div></section>
<div class="wrap cat-layout">
  <aside class="filters" id="filters-d" aria-label="Filteri"></aside>
  <div class="cat-main">
    <div class="toolbar"><button class="btn btn-outline only-m" type="button" data-open-filters>${icon('sliders')}<span id="f-btn-t">Filteri</span></button><p class="tb-count" id="tb-count" aria-live="polite"></p><label class="sort"><span>Sortiraj</span><select id="sort">${SORTS.map(s => `<option value="${s[0]}">${s[1]}</option>`).join('')}</select></label></div>
    <div class="chips" id="chips"></div>
    <div class="grid" id="grid"></div>
    <div class="more" id="more"></div>
  </div>
</div>`;
  return { view: 'catalog', back: c.sub ? `#/kategorija/${c.world.slug}` : '#/', html, title: c.seo, desc: c.desc, noindex: c.noindex, ld: ldCrumbs(c.crumbs), after: () => { setWorld(w || (c.kind === 'akcije' ? { c: '#F2553C', tint: '#FDECE8', ink: '#C8371F' } : null)); catalogUpdate(true); } };
}
function catalogUpdate(first) {
  const r = cur.r, c = catCtx(r);
  if (!c) { cur.view = null; route(); return; }
  const f = getF(r), list = applyF(c.base, f);
  cur.c = c; cur.f = f; cur.list = list; cur.shown = PAGE;
  $('#cat-h1').textContent = c.title;
  $('#cat-count').textContent = plural(c.total ?? c.base.length);
  $('#tb-count').textContent = list.length === c.base.length ? plural(list.length) : `${plural(list.length)} od ${c.base.length}`;
  const fc = f.b.length + (f.min != null || f.max != null ? 1 : 0) + (f.sale ? 1 : 0);
  $('#f-btn-t').textContent = fc ? `Filteri (${fc})` : 'Filteri';
  $('#fs-apply').textContent = `Prikaži ${plural(list.length)}`;
  $('#sort').value = f.sort;
  renderFilters(c, f);
  $('#chips').innerHTML = chipsHTML(c, f);
  if (!first) { setMeta(c.seo, c.desc, ldCrumbs(c.crumbs), c.noindex); }
  const grid = $('#grid');
  clearTimeout(skT);
  if (first) return renderGrid(!!c.world);
  grid.setAttribute('aria-busy', 'true');
  grid.innerHTML = Array.from({ length: Math.min(8, Math.max(list.length, 2)) }, () => '<div class="sk" aria-hidden="true"></div>').join('');
  $('#more').innerHTML = '';
  skT = setTimeout(() => renderGrid(false), 160);
}
function renderGrid(enter) {
  const grid = $('#grid'); if (!grid) return;
  const l = cur.list;
  grid.removeAttribute('aria-busy');
  grid.innerHTML = l.length ? l.slice(0, cur.shown).map((p, i) => card(p, i, enter && !REDUCED.matches)).join('')
    : cur.c.kind === 'brend' && !cur.c.base.length ? `<div class="empty"><div class="empty-ic">${icon('package')}</div><h2>${esc(cur.c.title)} uskoro na sajtu</h2><p>Proizvode ovog brenda imamo u radnjama. Pitajte nas za cijenu i dostupnost.</p><a class="btn btn-lime" href="${waLink('Zdravo, zanima me ponuda: ' + cur.c.title)}" target="_blank" rel="noopener">${icon('msg')}Pitajte na WhatsApp</a></div>`
    : `<div class="empty"><div class="empty-ic">${icon('searchX')}</div><h2>Nema proizvoda za ove filtere</h2><p>Probajte drugi brend ili širi raspon cijena.</p>${hasFilters() ? '<button class="btn btn-lime" type="button" data-clear-filters>Obriši filtere</button>' : `<a class="btn btn-lime" href="#/">Nazad u prodavnicu</a>`}</div>`;
  renderMore();
}
function renderMore() {
  const left = cur.list.length - cur.shown;
  $('#more').innerHTML = left > 0 ? `<button class="btn btn-outline" type="button" data-more>Učitaj još · preostalo ${left}</button>` : '';
}
const hasFilters = () => { const f = cur.f; return f && (f.b.length || f.min != null || f.max != null || f.sale); };
function chipsHTML(c, f) {
  const ch = f.b.map(b => [b, 'b:' + b]);
  if (f.min != null || f.max != null) ch.push([`${f.min != null ? eur(f.min) : '0,00\u00a0€'} – ${f.max != null ? eur(f.max) : 'max'}`, 'price']);
  if (f.sale) ch.push(['Samo akcije', 'sale']);
  if (!ch.length) return '';
  return ch.map(([t, k]) => `<button class="chip" type="button" data-chip="${esc(k)}" aria-label="Ukloni filter: ${esc(t)}">${esc(t)}${icon('x')}</button>`).join('') + '<button class="chip-clear" type="button" data-clear-filters>Obriši sve</button>';
}
function priceBounds(base) {
  if (!base.length) return [0, 0];
  let lo = Infinity, hi = 0; base.forEach(p => { lo = Math.min(lo, p.price); hi = Math.max(hi, p.price); });
  return [Math.floor(lo), Math.ceil(hi)];
}
function filtersHTML(c, f, px) {
  const w = c.world, counts = {};
  c.base.forEach(p => { if (p.brand) counts[p.brand] = (counts[p.brand] || 0) + 1; });
  const brands = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const [lo, hi] = priceBounds(c.base);
  const a = f.min ?? lo, b = f.max ?? hi, pct = v => hi > lo ? ((v - lo) / (hi - lo) * 100).toFixed(1) + '%' : '0%';
  const qs = cur.r.q.toString() ? '?' + cur.r.q.toString() : '';
  return `${w ? `<fieldset class="fg"><legend>Podkategorija</legend><ul class="f-links">${[{ label: 'Sve', slug: '', count: w.total }, ...w.subList.filter(s => s.count)].map(s => { const on = s.slug ? c.sub && c.sub.slug === s.slug : !c.sub; return `<li><a href="#/kategorija/${w.slug}${s.slug ? '/' + s.slug : ''}${qs}"${on ? ' aria-current="page"' : ''}>${esc(s.label)}<span>${s.count}</span></a></li>`; }).join('')}</ul></fieldset>` : ''}
${c.kind !== 'brend' && brands.length ? `<fieldset class="fg"><legend>Brend</legend>${brands.map(([br, n], i) => `<label class="check"><input type="checkbox" id="${px}b${i}" data-f-brand="${esc(br)}"${f.b.includes(br) ? ' checked' : ''}><span>${esc(br)}</span><em>${n}</em></label>`).join('')}</fieldset>` : ''}
${hi > lo ? `<fieldset class="fg"><legend>Cijena</legend><div class="range" style="--a:${pct(a)};--b:${pct(b)}"><input type="range" id="${px}rmin" data-f-r="min" min="${lo}" max="${hi}" step="1" value="${a}" aria-label="Najniža cijena"><input type="range" id="${px}rmax" data-f-r="max" min="${lo}" max="${hi}" step="1" value="${b}" aria-label="Najviša cijena"></div><div class="range-fields"><label><span>Od (€)</span><input type="number" inputmode="decimal" id="${px}nmin" data-f-n="min" min="${lo}" max="${hi}" value="${a}"></label><label><span>Do (€)</span><input type="number" inputmode="decimal" id="${px}nmax" data-f-n="max" min="${lo}" max="${hi}" value="${b}"></label></div></fieldset>` : ''}
${c.kind !== 'akcije' ? `<fieldset class="fg"><legend class="sr-only">Akcije</legend><label class="check"><input type="checkbox" id="${px}sale" data-f-sale${f.sale ? ' checked' : ''}><span>Samo akcije</span></label></fieldset>` : ''}`;
}
function renderFilters(c, f) {
  const id = document.activeElement && document.activeElement.id;
  $('#filters-d').innerHTML = filtersHTML(c, f, 'd-');
  $('#fsheet-body').innerHTML = filtersHTML(c, f, 'm-');
  if (id) { const el = document.getElementById(id); el && el.focus({ preventScroll: true }); }
}
function commitPrice(container) {
  const [lo, hi] = priceBounds(cur.c.base);
  let a = parseFloat($('[data-f-n="min"]', container).value), b = parseFloat($('[data-f-n="max"]', container).value);
  if (!isFinite(a)) a = lo; if (!isFinite(b)) b = hi;
  if (a > b) [a, b] = [b, a];
  a = Math.max(lo, a); b = Math.min(hi, b);
  setF({ min: a > lo ? a : null, max: b < hi ? b : null });
}

/* ---------- PROIZVOD ---------- */
function viewProduct(id) {
  const p = BYID[id]; if (!p) return null;
  recent = [id, ...recent.filter(x => x !== id)].slice(0, 12); store.set('mdg_recent', recent);
  const w = p.w, d = disc(p), sub = w && w.subList.find(s => p.cats.includes(s.name));
  let similar = (sub ? w.items.filter(x => x.cats.includes(sub.name)) : w ? w.items : P).filter(x => x.id !== id);
  if (similar.length < 8 && w) similar = [...similar, ...w.items.filter(x => x.id !== id && !similar.includes(x))];
  similar = withImgFirst(similar).slice(0, 8);
  const rec = recent.filter(x => x !== id).map(x => BYID[x]).slice(0, 8);
  const link = absUrl('#/proizvod/' + id);
  const ask = `Zdravo, zanima me: ${p.name} – ${link}`;
  const cr = [['Početna', '#/']]; if (w) cr.push([w.name, '#/kategorija/' + w.slug]); if (sub) cr.push([sub.label, `#/kategorija/${w.slug}/${sub.slug}`]); cr.push([p.name]);
  const html = `<div class="wrap pdp-wrap">${crumbs(cr)}
<div class="pdp" data-pid="${id}">
  <div class="pdp-media"><button class="pdp-zoom" type="button" data-lightbox aria-label="Uvećaj sliku: ${esc(p.name)}">${imgHTML(p, true)}</button>${d ? `<span class="badge-sale">-${d}%</span>` : ''}</div>
  <div class="pdp-info">
    ${p.brand ? `<a class="pdp-brand" href="#/brend/${slug(p.brand)}">${esc(p.brand)}</a>` : ''}
    <h1>${esc(p.name)}</h1>
    <div class="pdp-price${p.oldPrice ? ' sale' : ''}"><strong>${pTxt(p)}</strong>${p.oldPrice ? `<s><span class="sr-only">Stara cijena </span>${eur(p.oldPrice)}</s><span class="save">Ušteda ${eur(p.oldPrice - p.price)}</span>` : ''}</div>
    ${inStock(p) ? '<p class="stock"><i aria-hidden="true"></i>Na stanju</p>' : '<p class="stock out"><i aria-hidden="true"></i>Nema na stanju</p>'}${p.stockByStore ? `<ul class="by-store">${STORES.map(s => `<li>${s.name}: <b>${p.stockByStore[s.id] > 0 ? 'ima' : 'nema'}</b></li>`).join('')}</ul>` : ''}
    ${sizesHTML(p)}
    <div class="pdp-buy">
      <div class="stepper" role="group" aria-label="Količina"><button type="button" data-pdp="-1" aria-label="Smanji količinu">${icon('minus')}</button><output id="pdp-qty">1</output><button type="button" data-pdp="1" aria-label="Povećaj količinu">${icon('plus')}</button></div>
      <button class="btn btn-lime" type="button" id="pdp-add" data-add="${id}" data-qty-from="#pdp-qty"${inStock(p) ? '' : ' disabled'}>${inStock(p) ? addLabel : 'Nema na stanju'}</button>
      <button class="icon-btn fav-lg" type="button" data-fav="${id}" aria-pressed="${favs.has(id)}" aria-label="Dodaj u omiljene">${icon('heart')}</button>
    </div>
    <div class="pdp-desc"><h2 id="h-opis">Opis</h2>${p.description ? `<p>${esc(p.description)}</p>` : ''}
  <dl class="pdp-meta"><div><dt>Kategorija</dt><dd>${w ? (sub ? `<a href="#/kategorija/${w.slug}/${sub.slug}">${esc(sub.label)}</a> · ` : '') + `<a href="#/kategorija/${w.slug}">${w.name}</a>` : 'Ostalo'}</dd></div>${p.brand ? `<div><dt>Brend</dt><dd><a href="#/brend/${slug(p.brand)}">${esc(p.brand)}</a></dd></div>` : ''}<div><dt>Šifra</dt><dd>${esc(p.sku || id)}</dd></div></dl>
</div>
    <div class="ask"><span>Pitajte nas:</span><a class="btn btn-outline sm" href="${waLink(ask)}" target="_blank" rel="noopener">${icon('msg')}WhatsApp</a><a class="btn btn-outline sm" href="${viberLink(ask)}">${icon('phone')}Viber</a></div>
    <ul class="info-boxes">
      <li>${icon('truck')}<div><strong>Dostava 1–3 radna dana</strong><span>Besplatno: Herceg Novi od ${eur(FREE_HN)}, ostali od ${eur(FREE_OTHER)}</span></div></li>
      <li>${icon('store')}<div><strong>Preuzimanje u radnji</strong><span>Meljine · Dubrava · Topla</span></div></li>
      <li>${icon('card')}<div><strong>Plaćanje pouzećem</strong><span>Plaćate kuriru ili u radnji</span></div></li>
    </ul>
  </div>
</div>
${similar.length ? `<section class="sec tight" style="padding-top:72px" aria-labelledby="h-sl"><div class="sec-head"><h2 id="h-sl">Slični proizvodi</h2>${carNav('car-sim')}</div>${carousel('car-sim', similar)}</section>` : ''}
${rec.length ? `<section aria-labelledby="h-ng" style="padding-top:56px"><div class="sec-head"><h2 id="h-ng">Nedavno gledani</h2>${carNav('car-rec')}</div>${carousel('car-rec', rec)}</section>` : ''}
</div>
<div class="pdp-sticky" id="pdp-sticky" aria-hidden="true"><div><span>${esc(p.name)}</span><strong>${pTxt(p)}</strong></div><button class="btn btn-lime" type="button" data-add="${id}" data-qty-from="#pdp-qty" tabindex="-1">${addLabel}</button></div>`;
  return { view: 'product', back: sub ? `#/kategorija/${w.slug}/${sub.slug}` : w ? `#/kategorija/${w.slug}` : '#/', html, title: p.name, desc: `${p.name}${p.price != null ? ' – ' + eur(p.price) : ''}. ${p.description ? p.description + ' ' : ''}${SEO_TAIL}`, ld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku || String(p.id), ...(p.image ? { image: new URL(p.image, document.baseURI).href } : {}), ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}), ...(p.description ? { description: p.description } : {}), ...(p.price != null ? { offers: { '@type': 'Offer', priceCurrency: 'EUR', price: p.price, availability: p.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', url: link } } : {}) }, after: () => {
    setWorld(w);
    initCarousels();
    const btn = $('#pdp-add'), st = $('#pdp-sticky');
    if ('IntersectionObserver' in window) {
      const o = new IntersectionObserver(([e]) => { const show = !e.isIntersecting && e.boundingClientRect.top < 0; st.classList.toggle('show', show); st.setAttribute('aria-hidden', String(!show)); $('button', st).tabIndex = show ? 0 : -1; });
      o.observe(btn); obs.push(o);
    }
  } };
}

/* ---------- KORPA ---------- */
function viewCart() {
  if (!cart.length) return { view: 'korpa', title: 'Korpa', noindex: true, html: `<div class="wrap page"><h1>Korpa</h1>${emptyCartHTML()}</div>` };
  return { view: 'korpa', title: 'Korpa', noindex: true, html: `<div class="wrap page"><h1>Korpa <span style="color:var(--c-muted);font-size:.6em">(${cartCount()})</span></h1>
<div class="cart-layout"><div style="display:grid;gap:20px"><div class="box"><ul class="ci-list">${ciHTML()}</ul></div>
<div class="field"><label for="f-note">Napomena uz porudžbinu <small>(opciono)</small></label><textarea id="f-note" data-co="note" rows="3" placeholder="npr. pozvati prije dostave">${esc(co.note)}</textarea></div></div>
<aside class="summary" aria-label="Pregled">${fsHTML()}${totalsHTML('delivery')}<a class="btn btn-lime block" href="#/porudzbina">Nastavi na porudžbinu ${icon('arrow')}</a><a class="btn btn-outline block" href="#/">Nastavi kupovinu</a></aside></div></div>` };
}

/* ---------- PORUDŽBINA ---------- */
const field = (k, label, input, hint = '') => `<div class="field${errs[k] ? ' has-err' : ''}"><label for="f-${k}">${label}</label>${input}${hint ? `<p class="hint">${hint}</p>` : ''}<p class="err" id="e-${k}"${errs[k] ? '' : ' hidden'}>${esc(errs[k] || '')}</p></div>`;
const inp = (k, type, ac, extra = '') => `<input id="f-${k}" name="${k}" type="${type}" autocomplete="${ac}" data-co="${k}" value="${esc(co[k])}" aria-describedby="e-${k}"${errs[k] ? ' aria-invalid="true"' : ''} ${extra}>`;
const fmtPhone = v => { let d = v.replace(/\D/g, ''); if (d.length > 9 && d.startsWith('382')) d = d.slice(3); d = d.replace(/^0+/, '').slice(0, 8); return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)].filter(Boolean).join(' '); };
const SIZE_RE = /\s*\(?\b\d+(?:[.,]\d+)?\s?(?:kg|gr|g|l|lit|ml)\b\)?/gi;
const groupKey = p => norm((p.brand || '') + '|' + p.name.replace(SIZE_RE, ' ').replace(/\s*–\s*(mala|srednja|velika)$/i, '')).replace(/[^a-z0-9|]+/g, ' ').trim();
const sizeOf = p => (p.name.match(SIZE_RE) || []).join(' ').trim() || (p.name.match(/(mala|srednja|velika)$/i) || [''])[0];
let GROUPS;
const sizesOf = p => { if (!GROUPS) { GROUPS = {}; PRODUCTS.forEach(q => { if (sizeOf(q)) (GROUPS[groupKey(q)] ||= []).push(q); }); } const seen = new Set([norm(sizeOf(p)).replace(/\s/g, '')]), g = [p, ...(GROUPS[groupKey(p)] || []).filter(q => { const k = norm(sizeOf(q)).replace(/\s/g, ''); return !seen.has(k) && seen.add(k); })]; return g.length > 1 ? g.sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9)) : []; };
const sizesHTML = p => { const g = sizesOf(p); return g.length ? `<div class="pdp-sizes"><p>Pakovanje</p><div>${g.map(q => `<a href="#/proizvod/${q.id}"${q.id === p.id ? ' aria-current="true"' : ''}>${esc(sizeOf(q))}${q.price != null ? ` · ${eur(q.price)}` : ''}</a>`).join('')}</div></div>` : ''; };
const shopOf = id => STORES.find(s => s.id === id) || STORES[0];
function validate(step) {
  errs = {};
  if (step === 1) {
    if (co.name.trim().split(/\s+/).length < 2) errs.name = 'Unesite ime i prezime.';
    if (co.phone.replace(/\D/g, '').length !== 8) errs.phone = 'Unesite broj telefona, npr. 69 834 206.';
    if (co.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(co.email.trim())) errs.email = 'E-mail adresa nije ispravna.';
  }
  if (step === 2 && co.method === 'delivery' && co.addr.trim().length < 4) errs.addr = 'Unesite adresu za dostavu.';
  if (step === 3 && !co.agree) errs.agree = 'Potrebno je da prihvatite uslove kupovine.';
  return !Object.keys(errs).length;
}
function stepHTML() {
  const s = co.step, sub = subtotal();
  if (s === 1) return `<h2 tabindex="-1">1. Vaši podaci</h2>
${field('name', 'Ime i prezime', inp('name', 'text', 'name', 'required'))}
${field('phone', 'Telefon', `<div class="tel"><span>+382</span>${inp('phone', 'tel', 'tel-national', 'inputmode="tel" placeholder="69 834 206" required')}</div>`, 'Pozvaćemo vas radi potvrde porudžbine.')}
${field('email', 'E-mail <small>(opciono)</small>', inp('email', 'email', 'email', 'inputmode="email"'))}
<div class="co-nav"><a class="btn btn-outline" href="#/korpa">${icon('chevL')}Korpa</a><button class="btn btn-lime" type="submit">Dalje: dostava ${icon('arrow')}</button></div>`;
  if (s === 2) return `<h2 tabindex="-1">2. Dostava i plaćanje</h2>
<fieldset class="opts"><legend>Način preuzimanja</legend>
  <label class="opt"><input type="radio" name="method" value="delivery" data-co="method" data-fk="m-delivery"${co.method === 'delivery' ? ' checked' : ''}><span><strong>Dostava na adresu</strong><small>${sub >= freeFrom(co.city) ? 'Besplatno' : `${eur(DELIVERY_PRICE)} · besplatno od ${eur(freeFrom(co.city))} (${co.city === 'Herceg Novi' ? 'Herceg Novi' : 'van Herceg Novog'})`} · 1–3 radna dana</small></span></label>
  <label class="opt"><input type="radio" name="method" value="pickup" data-co="method" data-fk="m-pickup"${co.method === 'pickup' ? ' checked' : ''}><span><strong>Preuzimanje u radnji</strong><small>Besplatno · Herceg Novi</small></span></label>
  ${co.method === 'delivery' ? `<div class="opt-more">${field('addr', 'Adresa', inp('addr', 'text', 'street-address', 'required'))}${field('city', 'Grad', `<select id="f-city" data-co="city" autocomplete="address-level2">${CITIES.map(c => `<option${c === co.city ? ' selected' : ''}>${c}</option>`).join('')}</select>`)}</div>` : ''}
  ${co.method === 'pickup' ? `<div class="opt-more shops">${STORES.map(st => `<label class="opt"><input type="radio" name="shop" value="${st.id}" data-co="shop"${co.shop === st.id ? ' checked' : ''}><span><strong>${st.name}</strong><small>${st.addr}</small></span></label>`).join('')}</div>` : ''}
</fieldset>
<fieldset class="opts"><legend>Plaćanje</legend><label class="opt"><input type="radio" name="pay" value="pouzecem" data-co="pay"${isCard() ? '' : ' checked'}><span><strong>Pouzećem</strong><small>Plaćate prilikom preuzimanja.</small></span></label>${PAY_PROXY ? `<label class="opt"><input type="radio" name="pay" value="kartica" data-co="pay"${isCard() ? ' checked' : ''}><span><strong>Karticom online</strong><small>Sigurno plaćanje preko Monri. Proviziju vidite prije plaćanja.</small></span></label>` : ''}</fieldset>
<div class="co-nav"><button class="btn btn-outline" type="button" data-co-go="1">${icon('chevL')}Nazad</button><button class="btn btn-lime" type="submit">Dalje: potvrda ${icon('arrow')}</button></div>`;
  return `<h2 tabindex="-1">3. Potvrda</h2>
<div class="review"><div><h3>Podaci</h3><p>${esc(co.name)}<br>+382 ${esc(co.phone)}${co.email ? '<br>' + esc(co.email) : ''}</p></div><button type="button" data-co-go="1">Izmijeni</button></div>
<div class="review"><div><h3>Dostava i plaćanje</h3><p>${co.method === 'pickup' ? `Preuzimanje u radnji: ${shopOf(co.shop).name} – ${shopOf(co.shop).addr}` : `Dostava na adresu: ${esc(co.addr)}, ${esc(co.city)}`}<br>${isCard() ? 'Plaćanje karticom online' : 'Plaćanje pouzećem'}</p></div><button type="button" data-co-go="2">Izmijeni</button></div>
${isCard() ? '<div class="review"><div><h3>Plaćanje karticom</h3><p id="co-fee" aria-live="polite">Računam proviziju…</p></div></div>' : ''}
${co.note ? `<div class="review"><div><h3>Napomena</h3><p>${esc(co.note)}</p></div></div>` : ''}
<div class="field agree${errs.agree ? ' has-err' : ''}"><label class="check"><input type="checkbox" id="f-agree" data-co="agree" aria-describedby="e-agree"${co.agree ? ' checked' : ''}${errs.agree ? ' aria-invalid="true"' : ''}><span>Slažem se sa <a href="#/info/uslovi" target="_blank" rel="noopener">uslovima kupovine</a></span></label><p class="err" id="e-agree"${errs.agree ? '' : ' hidden'}>${esc(errs.agree || '')}</p></div>
<div class="co-nav"><button class="btn btn-outline" type="button" data-co-go="2">${icon('chevL')}Nazad</button><button class="btn btn-lime" type="submit" id="co-submit"${isCard() ? ' disabled' : ''}>${isCard() ? 'Plati karticom' : 'Pošalji porudžbinu'}</button></div>`;
}
const coSumHTML = () => `<h2>Vaša porudžbina</h2><ul class="mini">${cart.map(i => { const p = BYID[i.id]; return `<li><span>${esc(p.name)} × ${i.qty}</span><b>${eur(p.price * i.qty)}</b></li>`; }).join('')}</ul>${totalsHTML(co.method)}<a href="#/korpa" class="link-arrow">Izmijeni korpu</a>`;
function viewCheckout() {
  if (orderState) {
    const o = orderState;
    return { view: 'checkout', title: 'Porudžbina primljena', noindex: true, html: `<div class="wrap page"><div class="done-box"><span class="done-ic">${icon('check')}</span><h1>Hvala, ${esc(o.name)}!</h1><p>${o.pay === 'ok' ? 'Plaćanje karticom je završeno i porudžbina je primljena.' : o.pay === 'otkazano' ? 'Plaćanje karticom je otkazano, ali porudžbina je primljena. Platićete je pouzećem.' : o.pay === 'greska' ? 'Porudžbina je primljena, ali plaćanje karticom trenutno ne radi. Platićete je pouzećem.' : 'Porudžbina je primljena.'} Javićemo se na <strong>+382 ${esc(o.phone)}</strong> radi potvrde.</p><p class="ord-no">Broj porudžbine: <strong>${o.no}</strong></p><a class="btn btn-lime" href="#/">Nazad u prodavnicu</a></div></div>` };
  }
  if (!cart.length) return { view: 'checkout', title: 'Porudžbina', noindex: true, html: `<div class="wrap page"><h1>Porudžbina</h1>${emptyCartHTML()}</div>` };
  return { view: 'checkout', title: 'Porudžbina', noindex: true, html: `<div class="wrap page"><h1>Porudžbina</h1><ol class="steps" id="co-steps"></ol><div class="cart-layout"><div id="co-main"></div><aside class="summary" id="co-sum" aria-label="Pregled porudžbine"></aside></div></div>`, after: () => renderCO(false) };
}
function renderCO(focus = true) {
  $('#co-steps').innerHTML = ['Podaci', 'Dostava', 'Potvrda'].map((t, i) => `<li class="${co.step === i + 1 ? 'cur' : co.step > i + 1 ? 'done' : ''}"${co.step === i + 1 ? ' aria-current="step"' : ''}><b>${co.step > i + 1 ? icon('check') : i + 1}</b><span>${t}</span></li>`).join('');
  $('#co-main').innerHTML = co.fail ? `<div class="notice" role="alert"><h2 tabindex="-1">Porudžbina nije poslata</h2><p>Pošaljite je na Viber ili WhatsApp – tekst porudžbine je spreman, samo pritisnite „Pošalji“.</p><div class="acts"><a class="btn btn-lime" href="${waLink(co.fail)}" target="_blank" rel="noopener">${icon('msg')}Pošalji na WhatsApp</a><a class="btn btn-indigo" href="${viberLink(co.fail)}">${icon('phone')}Pošalji na Viber</a><button class="btn btn-outline" type="button" data-co-retry>Pokušaj ponovo</button></div><pre>${esc(co.fail)}</pre></div>`
    : `<form class="co-card" id="co-form" novalidate>${stepHTML()}</form>`;
  $('#co-sum').innerHTML = coSumHTML();
  if (co.step === 3 && isCard() && !co.fail) loadFee();
  if (focus) { const inv = $('#co-main [aria-invalid="true"]'); (inv || $('#co-main h2')).focus({ preventScroll: !inv }); if (!inv) window.scrollTo({ top: 0 }); }
}
function orderText(no) {
  const sub = subtotal(), sh = shipping(sub, co.method);
  return [`Porudžbina ${no} – Madagascar Aqua & Pet Shop`, '', `Ime: ${co.name.trim()}`, `Telefon: +382 ${co.phone}`, co.email ? `E-mail: ${co.email.trim()}` : null,
    co.method === 'pickup' ? `Preuzimanje u radnji: ${shopOf(co.shop).name} – ${shopOf(co.shop).addr}` : `Dostava na adresu: ${co.addr.trim()}, ${co.city}`, 'Plaćanje: ' + (isCard() ? 'karticom online (Monri) – provjeriti uplatu' : 'pouzećem'), '', 'Stavke:',
    ...cart.map(i => { const p = BYID[i.id]; return `- ${p.name} × ${i.qty} × ${eur(p.price)} = ${eur(p.price * i.qty)}`; }), '',
    `Međuzbir: ${eur(sub)}`, `Dostava: ${sh ? eur(sh) : 'besplatno'}`, `Ukupno: ${eur(sub + sh)}`, co.note ? `\nNapomena: ${co.note}` : null].filter(x => x !== null).join('\n').replace(/\u00a0/g, ' ');
}
function orderNo() {
  const d = new Date(), ds = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const c = store.get('mdg_ordc', {}), n = (c.d === ds ? c.n : 0) + 1;
  store.set('mdg_ordc', { d: ds, n });
  return `MDG-${ds}-${String(n).padStart(3, '0')}`;
}
// Polja mejla redom kako ih radnja čita; Web3Forms ih šalje kao tabelu "naziv: vrijednost".
const nb = v => String(v).split(String.fromCharCode(160)).join(" ");
function orderFields(no) {
  const sub = subtotal(), sh = shipping(sub, co.method), sp = shopOf(co.shop);
  const f = {
    'Broj porudžbine': no,
    'Kupac': co.name.trim(),
    'Telefon': '+382 ' + co.phone,
    'E-mail kupca': co.email.trim() || 'nije unijet',
    'Preuzimanje': co.method === 'pickup' ? `U radnji ${sp.name}, ${sp.addr}` : 'Dostava na adresu',
    ...(co.method === 'delivery' ? { 'Adresa': `${co.addr.trim()}, ${co.city}` } : {}),
    'Plaćanje': isCard() ? 'Karticom online (Monri) – provjeriti uplatu prije slanja' : 'Pouzećem',
    'Proizvodi': cart.map((i, n) => { const p = BYID[i.id]; return `${n + 1}. ${p.name}${p.sku ? ` (šifra ${p.sku})` : ''} – ${i.qty} kom × ${eur(p.price)} = ${eur(p.price * i.qty)}`; }).join(String.fromCharCode(10)),
    'Broj artikala': cart.reduce((a, i) => a + i.qty, 0),
    'Međuzbir': eur(sub),
    'Dostava': sh ? eur(sh) : 'besplatno',
    'UKUPNO': eur(sub + sh),
    ...(co.note.trim() ? { 'Napomena kupca': co.note.trim() } : {})
  };
  for (const k in f) f[k] = nb(f[k]);
  return f;
}
async function sendWeb3(subject, fields) {
  if (!WEB3FORMS_KEY || WEB3FORMS_KEY === 'OVDJE_KLJUC') return false;
  try {
    const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject, from_name: 'Madagascar web prodavnica', ...fields }) });
    const j = await r.json();
    return !!(j && j.success === true);
  } catch (e) { return false; }
}
function lock(btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.innerHTML = '<span class="spin" aria-hidden="true"></span>Šaljem…'; }
// Provizija se prikazuje kupcu prije prelaska na Monri stranu (uslov Primatech-a).
async function loadFee() {
  const el = $('#co-fee'), btn = $('#co-submit'), sub = subtotal(), total = sub + shipping(sub, co.method);
  try {
    const r = await fetch(`${PAY_PROXY}/fee?amount=${total.toFixed(2)}`), j = await r.json();
    if (!r.ok || !(j.total > 0)) throw 0;
    if (el) el.innerHTML = `Iznos: ${eur(total)}<br>Provizija: ${eur(+j.fee)}<br><strong>Ukupno sa karticom: ${eur(+j.total)}</strong>`;
    if (btn) btn.disabled = false;
  } catch (e) { if (el) el.textContent = 'Plaćanje karticom trenutno nije dostupno. Vratite se korak nazad i izaberite plaćanje pouzećem.'; }
}
async function payByCard(no, total) {
  try {
    const r = await fetch(`${PAY_PROXY}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ FullName: co.name.trim(), Email: co.email.trim(), Phone: '+382' + co.phone.replace(/\D/g, ''), Address: co.method === 'delivery' ? co.addr.trim() : 'Preuzimanje u radnji ' + shopOf(co.shop).name, City: co.method === 'delivery' ? co.city : 'Herceg Novi', OrderNumber: no, Amount: +total.toFixed(2) }) });
    const j = await r.json();
    if (r.ok && /^https:\/\//.test(j.url || '')) { location.href = j.url; return true; }
  } catch (e) { /* ide na poruku ispod */ }
  return false;
}
async function submitOrder() {
  lock($('#co-submit'));
  const no = orderNo(), text = orderText(no), sub = subtotal(), total = sub + shipping(sub, co.method);
  const ok = await sendWeb3(nb(`Porudžbina ${no} – ${co.name.trim()} – ${eur(total)}${isCard() ? ' – KARTICA' : ''}`), { ...orderFields(no), replyto: co.email.trim() || undefined });
  if (ok && isCard()) {
    const p = { no, name: co.name.trim().split(/\s+/)[0], phone: co.phone };
    store.set('mdg_pay', p);
    if (await payByCard(no, total)) return;
    store.set('mdg_pay', null);
    orderState = { ...p, pay: 'greska' };
    cart = []; saveCart(); co.step = 1; co.note = ''; co.agree = false; saveCo();
    updateCart(); rerender(); window.scrollTo(0, 0); app.focus();
  } else if (ok) {
    orderState = { no, name: co.name.trim().split(/\s+/)[0], phone: co.phone };
    cart = []; saveCart(); co.step = 1; co.note = ''; co.agree = false; saveCo();
    updateCart(); rerender(); window.scrollTo(0, 0); app.focus();
  } else { co.fail = text; renderCO(); }
}

/* ---------- RADNJE, VELEPRODAJA, INFO, OMILJENO, 404 ---------- */
function viewStores() {
  return { view: 'stores', title: 'Radnje u Herceg Novom – Meljine, Dubrava, Topla', desc: 'Tri pet shopa Madagascar u Herceg Novom: Meljine (Braće Pedišića 71), Dubrava (Zemunska 9) i Topla (Braće Grbića 5). Radno vrijeme svaki dan 8–21h.', html: `<div class="wrap page"><h1>Tri radnje u Herceg Novom</h1><p class="lead">${HOURS} · Telefon <a href="tel:+${PHONE_WA}">${PHONE}</a></p>${storesHTML()}
<section class="prose" style="margin-top:56px"><h2>Šta imamo u radnji</h2><p>Kompletnu ponudu hrane i opreme iz online prodavnice, uz savjet pri izboru.</p><p>Porudžbinu sa sajta možete preuzeti besplatno u bilo kojoj od tri radnje – izaberite „Preuzimanje u radnji“ u koraku Dostava.</p></section></div>` };
}
const vp = { firma: '', pib: '', osoba: '', tel: '', email: '', poruka: '' };
let vpErrs = {}, vpState = null;
function vpField(k, label, type, ac, extra = '') {
  const input = type === 'textarea' ? `<textarea id="v-${k}" data-vp="${k}" rows="4" aria-describedby="ve-${k}"${vpErrs[k] ? ' aria-invalid="true"' : ''}>${esc(vp[k])}</textarea>` : `<input id="v-${k}" type="${type}" autocomplete="${ac}" data-vp="${k}" value="${esc(vp[k])}" aria-describedby="ve-${k}"${vpErrs[k] ? ' aria-invalid="true"' : ''} ${extra}>`;
  return `<div class="field${vpErrs[k] ? ' has-err' : ''}"><label for="v-${k}">${label}</label>${input}<p class="err" id="ve-${k}"${vpErrs[k] ? '' : ' hidden'}>${esc(vpErrs[k] || '')}</p></div>`;
}
function vpText() { return `Veleprodaja upit\n\nFirma: ${vp.firma}\nPIB: ${vp.pib || '-'}\nKontakt osoba: ${vp.osoba}\nTelefon: ${vp.tel}\nE-mail: ${vp.email || '-'}\n\nŠta vas zanima:\n${vp.poruka}`; }
function vpFormHTML() {
  if (vpState === 'ok') return `<div class="done-box" style="margin:0"><span class="done-ic">${icon('check')}</span><h2>Hvala, upit je primljen.</h2><p>Javićemo se sa veleprodajnim cijenama.</p></div>`;
  if (vpState) return `<div class="notice" role="alert"><h2>Upit nije poslat</h2><p>Pošaljite ga na Viber ili WhatsApp – tekst je spreman.</p><div class="acts"><a class="btn btn-lime" href="${waLink(vpState)}" target="_blank" rel="noopener">${icon('msg')}WhatsApp</a><a class="btn btn-indigo" href="${viberLink(vpState)}">${icon('phone')}Viber</a><button class="btn btn-outline" type="button" data-vp-retry>Pokušaj ponovo</button></div><pre>${esc(vpState)}</pre></div>`;
  return `<form class="co-card" id="vp-form" novalidate><h2>Pošaljite upit</h2>${vpField('firma', 'Naziv firme', 'text', 'organization', 'required')}${vpField('pib', 'PIB <small>(opciono)</small>', 'text', 'off', 'inputmode="numeric"')}${vpField('osoba', 'Kontakt osoba', 'text', 'name', 'required')}${vpField('tel', 'Telefon', 'tel', 'tel', 'inputmode="tel" required')}${vpField('email', 'E-mail <small>(opciono)</small>', 'email', 'email')}${vpField('poruka', 'Šta vas zanima?', 'textarea')}<button class="btn btn-lime" type="submit" id="vp-submit">Pošalji upit</button></form>`;
}
function viewWholesale() {
  return { view: 'vp', title: 'Veleprodaja hrane i opreme za ljubimce – uvoznik SOBO', desc: 'Veleprodaja za pet shopove, salone i uzgajivače u Crnoj Gori: Monge, Royal Canin, Noby i SOBO akvaristika. Glavni uvoznik i distributer SOBO programa.', html: `<div class="wrap page split"><div class="prose"><h1 style="font-size:clamp(30px,4vw,48px);margin-bottom:20px">Veleprodaja</h1><p class="lead">Imate pet shop, salon ili ste uzgajivač? Javite se za veleprodajne cijene.</p><p>Glavni smo uvoznik i distributer SOBO programa za Crnu Goru (akvarijumske pumpe, filteri, grijači i ostala oprema). U veleprodaji su i Monge, Nobby i Royal Canin.</p><p>Telefon: <a href="tel:+${PHONE_WA}">${PHONE}</a> · <a href="https://wa.me/${PHONE_WA}" target="_blank" rel="noopener">WhatsApp</a></p></div><div id="vp-box">${vpFormHTML()}</div></div>` };
}
const LEGAL = '';
const INFO = {
  dostava: ['Dostava', `<p>Vrijeme isporuke je 1–3 radna dana. Dostavu vršimo putem kurirske službe na teritoriji Crne Gore.</p><p>Cijena dostave je ${eur(DELIVERY_PRICE)}, a dostava je besplatna za porudžbine od ${eur(FREE_HN)} u Herceg Novom, odnosno od ${eur(FREE_OTHER)} za ostale gradove.</p><p>Porudžbinu možete i besplatno preuzeti u jednoj od naših radnji: Meljine, Dubrava ili Topla.</p>${LEGAL}`],
  placanje: ['Plaćanje', `<p>Plaćanje je pouzećem – gotovinom kuriru prilikom preuzimanja paketa, ili u radnji.${PAY_PROXY ? ' Možete platiti i karticom online preko Monri; provizija se prikazuje prije plaćanja.' : ''}</p>${LEGAL}`],
  povrat: ['Povrat', `<p>Ako proizvod nije odgovarajući, javite nam se na <a href="tel:+${PHONE_WA}">${PHONE}</a>.</p>${LEGAL}`],
  uslovi: ['Uslovi kupovine', `<p>Porudžbina je obavezujuća nakon telefonske potvrde.</p>${LEGAL}`]
};
function viewInfo(k) {
  const [t, body] = INFO[k];
  return { view: 'info', title: t, desc: `${t} – ${body.replace(/<[^>]+>/g, ' ')}`, html: `<div class="wrap page">${crumbs([['Početna', '#/'], [t]])}<h1>${t}</h1><div class="prose">${body}</div></div>` };
}
function viewFav() {
  const list = [...favs].map(id => BYID[id]).filter(Boolean);
  return { view: 'fav', title: 'Omiljeno', noindex: true, html: `<div class="wrap page"><h1>Omiljeno</h1>${list.length ? `<div class="grid g4">${list.map((p, i) => card(p, i)).join('')}</div>` : `<div class="empty"><div class="empty-ic">${icon('heart')}</div><h2>Još nema omiljenih proizvoda</h2><p>Pritisnite srce na kartici proizvoda da ga sačuvate ovdje.</p><a class="btn btn-lime" href="#/">Nazad u prodavnicu</a></div>`}</div>` };
}
function view404() {
  return { view: '404', title: 'Stranica nije pronađena', noindex: true, html: `<div class="wrap nf"><p class="big">404</p><h1>Ova stranica ne postoji</h1><p>Možda je link zastario. Probajte pretragu:</p><form id="nf-form" role="search"><label class="sr-only" for="nf-q">Pretraga</label><input id="nf-q" type="search" placeholder="npr. Josera, filter, grebalica" enterkeyhint="search"><button class="btn btn-indigo" type="submit">${icon('search')}Traži</button></form><a class="btn btn-lime" href="#/">Nazad u prodavnicu</a></div>` };
}

/* ---------- PRETRAGA (overlay) ---------- */
let sIdx = -1, sT;
function renderSearch(q) {
  const box = $('#sres'), qq = q.trim(); sIdx = -1; $('#sq').removeAttribute('aria-activedescendant');
  if (!qq) {
    box.innerHTML = `<div class="sg" role="group" aria-label="Svjetovi"><h3>Svjetovi</h3><div class="s-quick">${WORLDS.map(w => `<a class="pill" role="option" href="#/kategorija/${w.slug}" style="${wvars(w)}"><span class="wn-ic" style="width:28px;height:28px">${icon(w.icon)}</span>${w.name}</a>`).join('')}<a class="pill sale" role="option" href="#/akcije">${icon('tag')}Akcije</a></div></div><div class="sg" role="group" aria-label="Popularni brendovi"><h3>Popularni brendovi</h3><div class="s-quick">${['Sobo', 'Monge', 'Nobby', 'Royal Canin'].map(b => `<a class="pill" role="option" href="#/brend/${slug(b)}">${b}</a>`).join('')}</div></div>`;
  } else {
    const toks = norm(qq).split(/\s+/).filter(Boolean), prods = searchProducts(qq), cats = [];
    WORLDS.forEach(w => {
      if (toks.every(t => norm(w.name).includes(t))) cats.push({ t: w.name, s: plural(w.total), h: '#/kategorija/' + w.slug, w });
      w.subList.forEach(s => { if (s.count && toks.every(t => norm(s.label + ' ' + w.name).includes(t))) cats.push({ t: s.label, s: `${w.name} · ${plural(s.count)}`, h: `#/kategorija/${w.slug}/${s.slug}`, w }); });
    });
    const brands = BRANDS.filter(b => toks.every(t => norm(b).includes(t)));
    if (!prods.length && !cats.length && !brands.length) {
      const msg = `Zdravo, tražim: ${qq}. Imate li u radnji?`;
      box.innerHTML = `<div class="s-empty"><div class="empty-ic">${icon('searchX')}</div><p><strong>Nemamo to na sajtu – pitajte nas, možda imamo u radnji.</strong></p><div class="acts"><a class="btn btn-lime sm" href="${waLink(msg)}" target="_blank" rel="noopener">${icon('msg')}WhatsApp</a><a class="btn btn-indigo sm" href="${viberLink(msg)}">${icon('phone')}Viber</a></div></div>`;
    } else {
      box.innerHTML = (prods.length ? `<div class="sg" role="group" aria-label="Proizvodi"><h3>Proizvodi <span>· ${prods.length}</span></h3><ul>${prods.slice(0, 6).map(p => `<li><a class="sr" role="option" href="#/proizvod/${p.id}"><span class="sr-img">${imgHTML(p)}</span><span class="sr-name">${esc(p.name)}${p.brand ? `<small>${esc(p.brand)}</small>` : ''}</span><strong>${pTxt(p)}</strong></a></li>`).join('')}</ul>${prods.length > 6 ? `<a class="s-all" role="option" href="#/pretraga?q=${encodeURIComponent(qq)}">Svi rezultati (${prods.length}) ${icon('arrow')}</a>` : ''}</div>` : '')
        + (cats.length ? `<div class="sg" role="group" aria-label="Kategorije"><h3>Kategorije</h3><ul>${cats.slice(0, 6).map(c => `<li><a class="sr" role="option" href="${c.h}"><span class="wn-ic" style="${wvars(c.w)}">${icon(c.w.icon)}</span><span class="sr-name">${esc(c.t)}<small>${esc(c.s)}</small></span></a></li>`).join('')}</ul></div>` : '')
        + (brands.length ? `<div class="sg" role="group" aria-label="Brendovi"><h3>Brendovi</h3><div class="s-quick">${brands.slice(0, 8).map(b => `<a class="pill" role="option" href="#/brend/${slug(b)}">${esc(b)}</a>`).join('')}</div></div>` : '');
    }
  }
  $$('[role="option"]', box).forEach((o, i) => { o.id = 'so-' + i; o.setAttribute('aria-selected', 'false'); });
}
function moveSearch(dir) {
  const opts = $$('#sres [role="option"]'); if (!opts.length) return;
  sIdx = dir > 0 ? (sIdx + 1) % opts.length : (sIdx <= 0 ? opts.length - 1 : sIdx - 1);
  opts.forEach((o, i) => { o.classList.toggle('active', i === sIdx); o.setAttribute('aria-selected', String(i === sIdx)); });
  const a = opts[sIdx], box = $('#sres');
  $('#sq').setAttribute('aria-activedescendant', a.id);
  const top = a.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
  if (top < box.scrollTop) box.scrollTop = top - 8;
  else if (top + a.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top + a.offsetHeight - box.clientHeight + 8;
}
function openSearch() { const q = $('#sq'); renderSearch(q.value); openLayer($('#search'), '#sq'); q.select(); }

/* ---------- MEGA MENI ---------- */
let megaT, megaW = null;
function megaHTML(w) {
  return `<div class="wrap mega-in"><div class="mega-head"><span class="wn-ic">${icon(w.icon)}</span><div><a href="#/kategorija/${w.slug}">Sve: ${w.name}</a><small>${plural(w.total)}</small></div></div><ul class="mega-list">${w.subList.map(s => `<li><a href="#/kategorija/${w.slug}/${s.slug}">${esc(s.label)}<span>${s.count}</span></a></li>`).join('')}</ul></div>`;
}
function openMega(sl) {
  clearTimeout(megaT);
  const w = W(sl), m = $('#mega');
  if (megaW !== sl) { m.innerHTML = megaHTML(w); m.setAttribute('style', wvars(w)); }
  megaW = sl; m.classList.add('open');
  $$('.wn-pill[data-w]').forEach(p => p.setAttribute('aria-expanded', String(p.dataset.w === sl)));
}
function closeMega() {
  clearTimeout(megaT); megaW = null;
  const m = $('#mega'); m && m.classList.remove('open');
  $$('.wn-pill[data-w]').forEach(p => p.setAttribute('aria-expanded', 'false'));
}
const schedClose = () => { clearTimeout(megaT); megaT = setTimeout(closeMega, 160); };

/* ---------- init ---------- */
function buildChrome() {
  $$('[data-i]').forEach(el => { el.outerHTML = icon(el.dataset.i); });
  $('#s-ph').textContent = `Pretraži ${plural(TOTAL)} – npr. Josera, filter, grebalica`;
  $('#sq').placeholder = `Pretraži ${plural(TOTAL)}`;
  $('#wnav').innerHTML = WORLDS.map(w => `<a class="wn-pill" href="#/kategorija/${w.slug}" data-w="${w.slug}" data-path="/kategorija/${w.slug}" aria-haspopup="true" aria-expanded="false" style="${wvars(w)}"><span class="wn-ic">${icon(w.icon)}</span>${w.name}</a>`).join('')
    + `<a class="wn-pill plain wn-sale" href="#/akcije" data-path="/akcije">${icon('tag')}Akcije</a><a class="wn-pill plain" href="#/veleprodaja" data-path="/veleprodaja">Veleprodaja</a>`;
  $('#cats-body').innerHTML = WORLDS.map(w => `<details class="cs" style="${wvars(w)}"><summary><span class="wn-ic">${icon(w.icon)}</span>${w.name}<em>${w.total}</em>${icon('chevD', 'chev')}</summary><ul><li><a href="#/kategorija/${w.slug}">Sve: ${w.name}<span>${w.total}</span></a></li>${w.subList.filter(s => s.count).map(s => `<li><a href="#/kategorija/${w.slug}/${s.slug}">${esc(s.label)}<span>${s.count}</span></a></li>`).join('')}</ul></details>`).join('')
    + `<div class="cs-links"><a class="pill sale" href="#/akcije">${icon('tag')}Akcije</a><a class="pill" href="#/veleprodaja">Veleprodaja</a><a class="pill" href="#/radnje">${icon('store')}Radnje</a></div>`;
  const nav = $('.wnav'), mega = $('#mega');
  $$('.wn-pill').forEach(p => {
    p.addEventListener('mouseenter', () => { if (!FINE.matches) return; if (!p.dataset.w) return schedClose(); clearTimeout(megaT); megaT = setTimeout(() => openMega(p.dataset.w), megaW ? 0 : 90); });
    p.addEventListener('keydown', e => { if (p.dataset.w && e.key === 'ArrowDown') { e.preventDefault(); openMega(p.dataset.w); const f = $('a', mega); f && f.focus(); } });
  });
  nav.addEventListener('mouseleave', schedClose);
  mega.addEventListener('mouseenter', () => clearTimeout(megaT));
  mega.addEventListener('mouseleave', schedClose);
  mega.addEventListener('keydown', e => { if (e.key === 'Escape') { const w = megaW; closeMega(); const p = $(`.wn-pill[data-w="${w}"]`); p && p.focus(); } });
  $('#header').addEventListener('focusout', e => { if (!e.relatedTarget || !mega.contains(e.relatedTarget)) { if (!(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.wn-pill[data-w]'))) closeMega(); } });
  // top traka: rotirajuća poruka na telefonu
  const msgs = $$('#tb-msg > span'); let mi = 0;
  if (msgs.length > 1) setInterval(() => { if (!MOBILE.matches || document.hidden) return; msgs[mi].classList.remove('on'); mi = (mi + 1) % msgs.length; msgs[mi].classList.add('on'); }, 4000);
  const setHH = () => document.documentElement.style.setProperty('--hh', $('#header').offsetHeight + 'px');
  setHH(); 'ResizeObserver' in window && new ResizeObserver(setHH).observe($('#header'));
}

/* ---------- događaji ---------- */
document.addEventListener('click', e => {
  const link = e.target.closest('a[data-h]');
  if (link && !e.defaultPrevented && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) { e.preventDefault(); go(link.dataset.h); return; }
  if (e.target.closest('[data-back]')) { if (navCount > 0) history.back(); else go(cur.back || '#/'); return; }
  const t = e.target.closest('[data-add],[data-fav],[data-open-cart],[data-open-search],[data-open-cats],[data-open-filters],[data-close],[data-inc],[data-dec],[data-remove],[data-pdp],[data-car],[data-more],[data-chip],[data-clear-filters],[data-lightbox],[data-co-go],[data-hd],[data-co-retry],[data-vp-retry]');
  if (!t) return;
  const d = t.dataset;
  if (d.add) {
    const id = +d.add, q = d.qtyFrom ? Math.max(1, parseInt($(d.qtyFrom)?.textContent, 10) || 1) : 1;
    const root = t.closest('[data-pid]') || $(`.pdp[data-pid="${id}"]`) || document;
    const src = $('.card-media img, .card-media .ph, .pdp-zoom img, .pdp-zoom .ph', root);
    addToCart(id, q); flyToCart(src); markAdded(t);
    if (t.closest('.pdp-sticky')) markAdded($('#pdp-add'));
    announce('Proizvod dodat u korpu');
  }
  else if (d.fav) toggleFav(+d.fav);
  else if ('openCart' in d) openLayer($('#drawer'));
  else if ('openSearch' in d) openSearch();
  else if ('openCats' in d) openLayer($('#cats'));
  else if ('openFilters' in d) openLayer($('#fsheet'));
  else if ('close' in d) { const l = t.closest('.layer'); l && closeLayer(l); }
  else if (d.inc) { const it = cart.find(i => i.id === +d.inc); it && setQty(it.id, it.qty + 1); }
  else if (d.dec) { const it = cart.find(i => i.id === +d.dec); it && setQty(it.id, it.qty - 1); }
  else if (d.remove) removeItem(+d.remove);
  else if (d.pdp) { const o = $('#pdp-qty'); o.textContent = Math.min(99, Math.max(1, (+o.textContent || 1) + +d.pdp)); }
  else if (d.car) { const tr = $(`#${d.car} .car-track`); tr && tr.scrollBy({ left: +d.dir * tr.clientWidth * 0.9, behavior: REDUCED.matches ? 'auto' : 'smooth' }); }
  else if ('more' in d) {
    const from = cur.shown; cur.shown += PAGE;
    $('#grid').insertAdjacentHTML('beforeend', cur.list.slice(from, cur.shown).map((p, i) => card(p, from + i)).join(''));
    renderMore();
    const first = $$('#grid .card')[from]; first && $('.card-title a', first).focus({ preventScroll: true });
  }
  else if (d.chip) {
    const k = d.chip, f = cur.f;
    if (k.startsWith('b:')) setF({ b: f.b.filter(b => b !== k.slice(2)) });
    else if (k === 'price') setF({ min: null, max: null });
    else if (k === 'sale') setF({ akcija: null });
  }
  else if ('clearFilters' in d) { const q = cur.r.q.get('q'); go('#' + cur.r.path + (q ? '?q=' + encodeURIComponent(q) : '')); }
  else if ('lightbox' in d) { $('#lb-img').innerHTML = t.innerHTML; const img = $('#lb-img img'); if (img) { img.removeAttribute('loading'); img.style.transform = ''; } openLayer($('#lightbox'), '.lb-close'); }
  else if (d.hd) { hdGo(+d.hd); hdStart(); }
  else if (d.coGo) { co.step = +d.coGo; errs = {}; renderCO(); }
  else if ('coRetry' in d) { co.fail = null; co.step = 3; renderCO(); }
  else if ('vpRetry' in d) { vpState = null; $('#vp-box').innerHTML = vpFormHTML(); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'sq') { clearTimeout(sT); sT = setTimeout(() => renderSearch(el.value), 120); return; }
  if (el.dataset.co) {
    const k = el.dataset.co;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'phone') { v = fmtPhone(v); el.value = v; }
    if (el.type === 'radio' && !el.checked) return;
    co[k] = v; saveCo();
    if (errs[k]) { delete errs[k]; const er = $('#e-' + k); er && (er.hidden = true); el.removeAttribute('aria-invalid'); el.closest('.field') && el.closest('.field').classList.remove('has-err'); }
    if (k === 'method' || k === 'city') { keepFocus(() => { $('#co-main').innerHTML = `<form class="co-card" id="co-form" novalidate>${stepHTML()}</form>`; $('#co-sum').innerHTML = coSumHTML(); }); }
    return;
  }
  if (el.dataset.vp) { vp[el.dataset.vp] = el.value; if (vpErrs[el.dataset.vp]) { delete vpErrs[el.dataset.vp]; const er = $('#ve-' + el.dataset.vp); er && (er.hidden = true); el.removeAttribute('aria-invalid'); } return; }
  if (el.dataset.fR) {
    const box = el.closest('.fg'), mn = $('[data-f-r="min"]', box), mx = $('[data-f-r="max"]', box);
    if (+mn.value > +mx.value) { if (el === mn) mn.value = mx.value; else mx.value = mn.value; }
    $('[data-f-n="min"]', box).value = mn.value; $('[data-f-n="max"]', box).value = mx.value;
    const lo = +mn.min, hi = +mn.max, pct = v => ((v - lo) / (hi - lo) * 100).toFixed(1) + '%';
    const rg = $('.range', box); rg.style.setProperty('--a', pct(mn.value)); rg.style.setProperty('--b', pct(mx.value));
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'sort') setF({ sort: el.value === 'preporuceno' ? null : el.value });
  else if (el.dataset.fBrand !== undefined) setF({ b: $$('[data-f-brand]', el.closest('fieldset')).filter(x => x.checked).map(x => x.dataset.fBrand) });
  else if (el.dataset.fSale !== undefined) setF({ akcija: el.checked });
  else if (el.dataset.fR || el.dataset.fN) commitPrice(el.closest('.fg'));
});
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 's-form') {
    e.preventDefault();
    const opts = $$('#sres [role="option"]'), q = $('#sq').value.trim();
    if (sIdx >= 0 && opts[sIdx]) go(opts[sIdx].dataset.h);
    else if (q) go('#/pretraga?q=' + encodeURIComponent(q));
  } else if (f.id === 'nf-form') {
    e.preventDefault(); const q = $('#nf-q').value.trim(); go(q ? '#/pretraga?q=' + encodeURIComponent(q) : '#/');
  } else if (f.id === 'co-form') {
    e.preventDefault();
    if (!validate(co.step)) return renderCO();
    if (co.step < 3) { co.step++; renderCO(); } else submitOrder();
  } else if (f.id === 'vp-form') {
    e.preventDefault(); vpErrs = {};
    if (vp.firma.trim().length < 2) vpErrs.firma = 'Unesite naziv firme.';
    if (vp.osoba.trim().length < 3) vpErrs.osoba = 'Unesite ime kontakt osobe.';
    if (vp.tel.replace(/\D/g, '').length < 8) vpErrs.tel = 'Unesite broj telefona.';
    if (vp.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vp.email.trim())) vpErrs.email = 'E-mail adresa nije ispravna.';
    if (vp.poruka.trim().length < 5) vpErrs.poruka = 'Napišite šta vas zanima.';
    if (Object.keys(vpErrs).length) { $('#vp-box').innerHTML = vpFormHTML(); $('#vp-box [aria-invalid="true"]').focus(); return; }
    lock($('#vp-submit'));
    sendWeb3(`Veleprodaja upit – ${vp.firma.trim()}`, { 'Firma': vp.firma.trim(), 'PIB': vp.pib.trim() || 'nije unijet', 'Kontakt osoba': vp.osoba.trim(), 'Telefon': vp.tel.trim(), 'E-mail': vp.email.trim() || 'nije unijet', 'Šta ih zanima': vp.poruka.trim(), replyto: vp.email.trim() || undefined })
      .then(ok => { vpState = ok ? 'ok' : vpText(); $('#vp-box').innerHTML = vpFormHTML(); });
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (layers.length) { e.preventDefault(); closeTop(); } else closeMega(); return; }
  if (e.target.id === 'sq' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); moveSearch(e.key === 'ArrowDown' ? 1 : -1); return; }
  if (e.key === '/' && !layers.length && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); return; }
  if (e.key === 'Tab' && layers.length) {
    const el = layers[layers.length - 1].el, f = $$(FOC, el).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!el.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
});
// drag-to-close za bottom sheet
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-drag]'); if (!g || e.target.closest('button')) return;
  const layer = g.closest('.layer'), panel = $('.panel', layer), y0 = e.clientY; let dy = 0;
  if (getComputedStyle(panel).borderTopLeftRadius === '0px') return; // desktop drawer
  panel.style.transition = 'none';
  g.setPointerCapture(e.pointerId);
  const mv = ev => { dy = Math.max(0, ev.clientY - y0); panel.style.transform = `translateY(${dy}px)`; };
  const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); panel.style.transition = ''; panel.style.transform = ''; if (dy > 100) closeLayer(layer); };
  g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
});
// zum slike proizvoda (desktop)
document.addEventListener('mousemove', e => {
  const z = e.target.closest && e.target.closest('.pdp-zoom'); if (!z || !FINE.matches) return;
  const img = $('img', z); if (!img) return;
  const r = z.getBoundingClientRect();
  img.style.transformOrigin = `${((e.clientX - r.left) / r.width * 100).toFixed(1)}% ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`;
  z.classList.add('z');
});
document.addEventListener('mouseout', e => { const z = e.target.closest && e.target.closest('.pdp-zoom'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('z'); });

new MutationObserver(ms => ms.forEach(m => realLinks(m.target))).observe(document.body, { childList: true, subtree: true });
buildChrome(); realLinks(document);
updateCart(); updateFavCount();
// povratak sa Monri strane: ?placanje=ok|otkazano&br=MDG-...
(() => {
  const q = new URLSearchParams(location.search), st = q.get('placanje'), p = store.get('mdg_pay', null);
  if (!st) return;
  history.replaceState(null, '', '/#/porudzbina');
  if (!p || p.no !== q.get('br')) return;
  orderState = { ...p, pay: st === 'ok' ? 'ok' : 'otkazano' };
  store.set('mdg_pay', null);
  cart = []; saveCart(); co.step = 1; co.note = ''; co.agree = false; saveCo(); updateCart();
})();
addEventListener('popstate', () => route(false));
route(true);
