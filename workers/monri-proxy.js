// Cloudflare Worker: posrednik između sajta i Primatech/Monri plaćanja.
// Sajt je statičan (GitHub Pages), pa token ne sme biti u js/app.js. Stoji SAMO ovde kao secret:
//   wrangler secret put PRIMATECH_TOKEN
// Promenljive (wrangler.toml [vars] ili Cloudflare panel):
//   PRIMATECH_URL = osnova API-ja koju pošalje Vlado (bez /makePayment na kraju)
//   SITE_URL      = adresa sajta, npr. https://avellagency.github.io/madagaskarpetshop2/
// Rute: GET /fee?amount=12.50 -> { fee, total }   POST /pay -> { url } (adresa Monri strane)
// [PROVERITI sa Vladom] ime headera za token ("Token") i oblik odgovora makePayment.

export default {
  async fetch(req, env) {
    const origin = new URL(env.SITE_URL).origin;
    const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.headers.get('Origin') !== origin) return json({ error: 'origin' }, 403);

    const url = new URL(req.url), token = env.PRIMATECH_TOKEN, base = String(env.PRIMATECH_URL || '').replace(/\/$/, '');
    if (!token || !base) return json({ error: 'nije podešeno' }, 503);
    const amount = v => { const n = Math.round(Number(v) * 100) / 100; return n > 0 && n <= 5000 ? n : null; };
    const s = (v, n = 120) => String(v || '').trim().slice(0, n);

    try {
      if (url.pathname === '/fee' && req.method === 'GET') {
        const a = amount(url.searchParams.get('amount'));
        if (!a) return json({ error: 'iznos' }, 400);
        const r = await fetch(`${base}/calculateTransactionFee?amount=${a}`, { headers: { Token: token, Accept: 'application/json' } });
        if (!r.ok) return json({ error: 'provizija' }, 502);
        const j = await r.json();
        return json({ fee: j.TransactionFee, total: j.TotalAmount });
      }

      if (url.pathname === '/pay' && req.method === 'POST') {
        const b = await req.json(), a = amount(b.Amount), no = s(b.OrderNumber, 40);
        if (!a || !/^MDG-\d{8}-\d{3}$/.test(no)) return json({ error: 'podaci' }, 400);
        const back = st => `${env.SITE_URL}?placanje=${st}&br=${no}`;
        const body = {
          Token: token,
          FullName: s(b.FullName), Email: s(b.Email), Phone: s(b.Phone, 20) || '+382',
          Address: s(b.Address), City: s(b.City, 40),
          OrderNumber: no, OrderInfo: `Porudzbina ${no} - Madagascar Pet Shop`, Amount: a,
          SuccessUrl: back('ok'), CancelUrl: back('otkazano')
        };
        const r = await fetch(`${base}/makePayment`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Token: token }, body: JSON.stringify(body) });
        if (!r.ok) return json({ error: 'placanje' }, 502);
        const t = await r.text();
        let j; try { j = JSON.parse(t); } catch { j = t; }
        const link = typeof j === 'string' ? j.trim() : (j.url || j.Url || j.URL || j.redirectUrl || j.RedirectUrl || j.paymentUrl || j.PaymentUrl);
        if (!/^https:\/\//.test(link || '')) return json({ error: 'odgovor' }, 502);
        return json({ url: link });
      }
    } catch {
      return json({ error: 'mreza' }, 502);
    }
    return json({ error: 'ruta' }, 404);
  }
};
