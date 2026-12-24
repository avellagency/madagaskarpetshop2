// Povlači cene i stanje iz Primatech kase i upisuje ih u data/primatech.json.
// Pokreće ga .github/workflows/primatech-sync.yml svakih sat vremena. Node 20, bez paketa.
// Token dolazi samo iz GitHub secret-a PRIMATECH_TOKEN i nikad se ne ispisuje.
import { writeFile, mkdir, readFile } from "node:fs/promises";

const API = "https://sync.primatech.me/api/codes/artikli/882?showOnline=1";
const OUT = "data/primatech.json";

// polja iz Primatech odgovora (Id, Naziv, Sifra, Barkod, Pdv, Cijena, Kolicina, Grupa, Online)
const FIELD_MAP = {
  sifra: "Sifra",      // šifra artikla, ista kao sku na sajtu (npr. PD26183)
  cena: "Cijena",      // prodajna cena u evrima
  kolicina: "Kolicina" // stanje; na sajt ide samo da/ne, nikad tačna količina
};

const done = msg => { console.log(msg); process.exit(0); };

// secret ponekad bude zalepljen sa "Bearer " ili novim redom na kraju
const token = (process.env.PRIMATECH_TOKEN || "").trim().replace(/^["']|["']$/g, "").replace(/^Bearer\s+/i, "");
if (!token) done("prazno/greška, ništa nije promenjeno (nema PRIMATECH_TOKEN)");
// samo dužina tokena, nikad vrednost (da uporedimo sa onim od Vlade)
console.log(`token: ${token.length} znakova`);

// formati prijave redom; u log ide samo ime formata i status
const AUTH = [
  ["Bearer", { Authorization: `Bearer ${token}` }],
  ["Authorization bez Bearer", { Authorization: token }],
  ["header token", { token }],
];
let body, status = [];
for (const [ime, h] of AUTH) {
  try {
    const r = await fetch(API, { headers: { ...h, Accept: "application/json" } });
    status.push(`${ime}: ${r.status}`);
    if (r.status !== 200) continue;
    body = await r.json();
    console.log(`prijava radi: ${ime}`);
    break;
  } catch {
    status.push(`${ime}: mreža/JSON`);
  }
}
if (body === undefined) done(`prazno/greška, ništa nije promenjeno (${status.join("; ")})`);

const list = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : null;
if (!list || list.length === 0) done("prazno/greška, ništa nije promenjeno (prazan niz)");

// samo broj i imena ključeva, nikad vrednosti
console.log(`artikala: ${list.length}; ključevi prvog: ${Object.keys(list[0] || {}).join(", ")}`);

// u javni fajl idu samo artikli koji postoje na sajtu
const key = x => String(x || "").replace(/\s+/g, "").toLowerCase();
const site = new Map();
const linked = []; // proizvodi bez sku, vezani za Id artikla u kasi (polje kasa)
try {
  const src = await readFile("data/products.js", "utf8");
  const { runInNewContext } = await import("node:vm");
  for (const p of runInNewContext(src + "\n;PRODUCTS", {})) {
    if (p && p.sku) site.set(key(p.sku), p.price);
    else if (p && Array.isArray(p.kasa)) linked.push(p);
  }
} catch {}
if (site.size === 0) done("prazno/greška, ništa nije promenjeno (ne mogu da pročitam šifre iz data/products.js)");

const num = v => { const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : Number(v); return Number.isFinite(n) ? n : null; };
// ista šifra u kasi može da stoji na više artikala (pakovanja/veličine): spoji ih u jedan
const bySifra = new Map();
for (const a of list) {
  const sifra = String(a?.[FIELD_MAP.sifra] ?? "").trim();
  const cena = num(a?.[FIELD_MAP.cena]);
  const kol = num(a?.[FIELD_MAP.kolicina]);
  if (!sifra || cena == null || !site.has(key(sifra))) continue; // whitelist: samo šifra, cena i da/ne stanje
  const c = Math.round(cena * 100) / 100, na = kol == null ? true : kol > 0;
  const prev = bySifra.get(key(sifra));
  if (!prev) { bySifra.set(key(sifra), { sifra, cena: c, naStanju: na }); continue; }
  if (prev.cena !== c) prev.cena = null; // različite cene: cena na sajtu ostaje kakva jeste
  prev.naStanju = prev.naStanju || na;   // na stanju ako je bilo koja varijanta na stanju
}
const out = [...bySifra.values()];
if (out.length === 0) done("prazno/greška, ništa nije promenjeno (nijedan artikal se ne poklapa sa sajtom – proveri FIELD_MAP)");
console.log(`poklopljeno sa sajtom: ${out.length} od ${site.size}; na stanju: ${out.filter(a => a.naStanju).length}; ista šifra sa više cena: ${out.filter(a => a.cena == null).length}`);

out.sort((x, y) => x.sifra.localeCompare(y.sifra));

// vezani preko Id: samo stanje (cena na sajtu ostaje). kasaMin = kg za celu vreću kad se u kasi vodi na meru.
const kolPoId = new Map(list.map(a => [Number(a?.Id), num(a?.[FIELD_MAP.kolicina]) ?? 0]));
let vezano = 0;
for (const p of linked) {
  const ids = p.kasa.filter(id => kolPoId.has(id));
  if (!ids.length) continue; // artikla više nema u kasi: sajt ostaje kakav jeste
  const kol = ids.reduce((s, id) => s + kolPoId.get(id), 0);
  out.push({ pid: p.id, naStanju: p.kasaMin ? kol >= p.kasaMin : kol > 0 });
  vezano++;
}
console.log(`vezano preko Id: ${vezano} od ${linked.length}`);
const json = JSON.stringify(out, null, 0) + "\n";
await mkdir("data", { recursive: true });
let old = "";
try { old = await readFile(OUT, "utf8"); } catch {}
if (old === json) done(`bez promene (${out.length} artikala)`);
await writeFile(OUT, json);
console.log(`upisano ${out.length} artikala u ${OUT}`);
