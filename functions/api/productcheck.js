// Productcheck-aanmelding: filtert bots voordat het verzoek naar Brevo gaat.
// 1. Alleen POST vanaf bolwijzer.nl, kleine verzoeken
// 2. Onzichtbaar veld (bots vullen het in)
// 3. Tijdcheck: formulier minstens 3 seconden open (en korter dan een dag)
// 4. JavaScript-token (simpele bots draaien geen JavaScript)
// 5. E-mailformaat en bekende wegwerpadressen
// 6. Limiet: 1 aanmelding per adres per dag, 3 per verbinding per dag
// 7. Dubbele bevestiging in Brevo (template 38): pas na de klik in de mail op de lijst
// Bots krijgen altijd "gelukt" terug, zodat ze niets leren.
// De Brevo-sleutel staat alleen in het Cloudflare-geheim BREVO_API_KEY.
// Zonder sleutel antwoordt de functie 503 en valt het formulier terug op het Brevo-formulier.

const LIJST = { ja: 7, nee: 8 };   // BolWijzer verkopers / starters
const DOI_TEMPLATE = 38;            // "BolWijzer DOI bevestiging"
const REDIRECT = 'https://bolwijzer.nl/bevestigd';
const WEGWERP = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'sharklasers.com', '10minutemail.com',
  'tempmail.com', 'temp-mail.org', 'yopmail.com', 'trashmail.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'mailnesia.com', 'throwawaymail.com', 'fakeinbox.com', 'mintemail.com', 'mohmal.com',
  'emailondeck.com', 'tempail.com', 'moakt.com', 'burnermail.io', 'spamgourmet.com'
]);

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const stilOk = () => json({ success: true });

async function sha(t) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bw|' + t));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function overLimiet(key, max) {
  const cache = caches.default;
  const req = new Request('https://rl.bolwijzer.nl/' + (await sha(key)));
  const hit = await cache.match(req);
  const n = hit ? parseInt(await hit.text(), 10) || 0 : 0;
  if (n >= max) return true;
  await cache.put(req, new Response(String(n + 1), { headers: { 'cache-control': 'max-age=86400' } }));
  return false;
}

function vanEigenSite(request) {
  const o = request.headers.get('origin') || request.headers.get('referer') || '';
  try {
    const host = new URL(o).hostname.toLowerCase();
    return host === 'bolwijzer.nl' || host.endsWith('.bolwijzer-site.pages.dev');
  } catch (e) { return false; }
}

// Tijdcheck op basis van hoe lang het formulier open stond (el, gemeten in de browser).
// Zo maakt een afwijkende klok op de computer van de bezoeker niets uit.
function tijdOk(fd) {
  const el = parseInt(fd.get('el') || '', 10);
  if (!isNaN(el)) return el >= 3000 && el < 86400000 && fd.get('jse') === 'ok-' + (el % 9973);
  // Oude versie van het formulier (nog in de cache): alleen het token controleren.
  const ts = parseInt(fd.get('ts') || '0', 10);
  const age = Date.now() - ts;
  return !!ts && age > -3600000 && age < 86400000 && fd.get('js') === 'ok-' + (ts % 9973);
}

export async function onRequestPost({ request, env }) {
  if (!env || !env.BREVO_API_KEY) return json({ success: false, fallback: true }, 503);
  if (!vanEigenSite(request)) return json({ success: false }, 403);
  const len = parseInt(request.headers.get('content-length') || '0', 10);
  if (len > 4096) return json({ success: false }, 413);

  let fd;
  try { fd = await request.formData(); } catch (e) { return json({ success: false }, 400); }

  if ((fd.get('email_address_check') || '') !== '') return stilOk();

  if (!tijdOk(fd)) return stilOk();

  const email = String(fd.get('EMAIL') || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) return json({ success: false, message: 'Dit e-mailadres lijkt niet te kloppen. Controleer het even.' });
  if (WEGWERP.has(email.split('@')[1])) return json({ success: false, message: 'Gebruik je gewone e-mailadres.' });

  const v = fd.get('VERKOOPT_AL') === 'ja' ? 'ja' : 'nee';
  const ip = request.headers.get('cf-connecting-ip') || 'onbekend';
  if (await overLimiet('em/' + email, 1)) return stilOk();
  if (await overLimiet('ip/' + ip, 3)) return stilOk();

  const r = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ email, attributes: { VERKOOPT_AL: v }, includeListIds: [LIJST[v]], templateId: DOI_TEMPLATE, redirectionUrl: REDIRECT })
  });
  if (r.ok) return json({ success: true });
  return json({ success: false, message: 'Aanmelden lukte niet. Probeer het later nog eens.' }, 502);
}

export async function onRequest() {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
