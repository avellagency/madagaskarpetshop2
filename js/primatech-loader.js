/* Spaja cene i stanje iz kase (data/primatech.json) sa katalogom na sajtu.
   Poseban fajl da ga izvoz iz Claude Design-a ne pregazi. Učitava se PRE glavne skripte,
   a radi posle učitavanja stranice, kad PRODUCTS, P i route() već postoje.
   Ako fajla nema ili je prazan, sajt radi potpuno isto kao bez njega. */
(function () {
  const key = s => String(s || "").replace(/\s+/g, "").toLowerCase();
  function merge(list) {
    if (!Array.isArray(list) || !list.length || typeof PRODUCTS === "undefined") return;
    const bySku = new Map(list.filter(a => a.sifra).map(a => [key(a.sifra), a]));
    const byPid = new Map(list.filter(a => a.pid).map(a => [a.pid, a])); // bez sku: samo stanje, bez cene
    let n = 0;
    const apply = p => {
      const a = !p ? null : p.sku ? bySku.get(key(p.sku)) : byPid.get(p.id);
      if (!a) return false;
      if (typeof a.cena === "number") p.price = a.cena;
      p.stock = a.naStanju ? 1 : 0;
      return true;
    };
    PRODUCTS.forEach(p => { if (apply(p)) n++; });
    // izvedeni katalog P (cena, na stanju, pretraga) koristi isti sku
    if (typeof P !== "undefined" && Array.isArray(P)) P.forEach(p => {
      if (!apply(p)) return;
      p.na = p.price == null; if (p.na) p.stock = 0;
      if (p.oldPrice != null && !(p.oldPrice > p.price)) p.oldPrice = null;
    });
    if (n && typeof route === "function") { try { route(true); } catch (e) { /* prikaz ostaje kakav je */ } }
  }
  function run() {
    fetch("data/primatech.json", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(merge)
      .catch(() => {});
  }
  if (document.readyState === "complete") run(); else addEventListener("load", run);
})();
