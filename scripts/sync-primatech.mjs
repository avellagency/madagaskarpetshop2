// Povlači cene i stanje iz Primatech kase i upisuje ih u data/primatech.json.
// Pokreće ga .github/workflows/primatech-sync.yml svakih sat vremena. Node 20, bez paketa.
// Token dolazi samo iz GitHub secret-a PRIMATECH_TOKEN i nikad se ne ispisuje.
import { writeFile, mkdir, readFile } from "node:fs/promises";

const API = "https://sync.primatech.me/api/codes/artikli/882?showOnline=1";
const OUT = "data/primatech.json";

// popuniti kad API vrati podatke: ime polja u odgovoru Primatech-a za svaku vrednost
const FIELD_MAP = {
  sifra: "sifra",      // šifra artikla, mora da se poklopi sa sku na sajtu (npr. PD26183)
  cena: "cena",        // prodajna cena sa PDV-om, u evrima
  kolicina: "kolicina" // stanje; na sajt ide samo da/ne, nikad tačna količina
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

const num = v => { const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : Number(v); return Number.isFinite(n) ? n : null; };
const out = [];
for (const a of list) {
  const sifra = String(a?.[FIELD_MAP.sifra] ?? "").trim();
  const cena = num(a?.[FIELD_MAP.cena]);
  const kol = num(a?.[FIELD_MAP.kolicina]);
  if (!sifra || cena == null) continue; // whitelist: samo šifra, cena i da/ne stanje
  out.push({ sifra, cena: Math.round(cena * 100) / 100, naStanju: kol == null ? true : kol > 0 });
}
if (out.length === 0) done("prazno/greška, ništa nije promenjeno (nijedan artikal nema šifru i cenu – proveri FIELD_MAP)");

out.sort((x, y) => x.sifra.localeCompare(y.sifra));
const json = JSON.stringify(out, null, 0) + "\n";
await mkdir("data", { recursive: true });
let old = "";
try { old = await readFile(OUT, "utf8"); } catch {}
if (old === json) done(`bez promene (${out.length} artikala)`);
await writeFile(OUT, json);
console.log(`upisano ${out.length} artikala u ${OUT}`);
