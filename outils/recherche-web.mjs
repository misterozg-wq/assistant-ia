// Recherche web — sans clé, sans dépendance.
// 1) Bing (page HTML) : titres, liens, extraits.
// 2) repli DuckDuckGo Instant Answer (résumé + sujets liés).
// 3) repli Wikipédia (fr) : titres + extraits.
//
// Utilisé par outils/serveur.mjs (route /recherche) pour l'assistant.

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const ENTITES = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };

export function decodeEntites(s) {
  return String(s || '')
    .replace(/&(amp|quot|#39|apos|lt|gt|nbsp);/g, (m) => ENTITES[m] || m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

export function texteBrut(html) {
  return decodeEntites(String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function propre(s, max = 400) {
  return texteBrut(s).slice(0, max);
}

// Bing enveloppe parfois les liens : https://www.bing.com/ck/a?...&u=a1<base64url>... → on décode.
export function decoderLienBing(url) {
  const m = /[?&]u=a1([^&]+)/.exec(url || '');
  if (!m) return url;
  try {
    const b = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const u = Buffer.from(b + '='.repeat((4 - (b.length % 4)) % 4), 'base64').toString('utf8');
    return /^https?:/i.test(u) ? u : url;
  } catch { return url; }
}

// --- Bing ---
export function analyserBing(html, n = 5) {
  const morceaux = String(html || '').split(/class="b_algo"/i).slice(1);
  const out = [];
  for (const m of morceaux) {
    const a = /<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(m);
    if (!a) continue;
    const url = decoderLienBing(decodeEntites(a[1]));
    if (!/^https?:/i.test(url)) continue;
    const p = /<p[^>]*>([\s\S]*?)<\/p>/i.exec(m);
    const titre = propre(a[2], 160);
    if (!titre) continue;
    out.push({ title: titre, url, snippet: p ? propre(p[1]) : '' });
    if (out.length >= n) break;
  }
  return out;
}

export async function chercherBing(query, n = 5) {
  const url = 'https://www.bing.com/search?q=' + encodeURIComponent(query) + '&setlang=fr&cc=FR&count=' + (n + 2);
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9', Accept: 'text/html' },
    signal: AbortSignal.timeout(9000),
  });
  if (!r.ok) return [];
  return analyserBing(await r.text(), n);
}

// --- DuckDuckGo Instant Answer ---
export async function chercherDDG(query, n = 5) {
  const url = 'https://api.duckduckgo.com/?q=' + encodeURIComponent(query) + '&format=json&no_html=1&skip_disambig=1';
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(7000) });
  if (!r.ok) return [];
  const j = await r.json();
  const out = [];
  if (j.AbstractText) out.push({ title: j.Heading || query, url: j.AbstractURL || '', snippet: String(j.AbstractText).slice(0, 400) });
  for (const t of (j.RelatedTopics || [])) {
    if (out.length >= n) break;
    if (t && t.FirstURL && t.Text) out.push({ title: String(t.Text).slice(0, 80), url: t.FirstURL, snippet: String(t.Text).slice(0, 300) });
  }
  return out;
}

// --- Wikipédia (fr) ---
export async function chercherWikipedia(query, n = 5) {
  const url = 'https://fr.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit='
    + n + '&srsearch=' + encodeURIComponent(query);
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(7000) });
  if (!r.ok) return [];
  const j = await r.json();
  const out = [];
  for (const x of (j.query?.search || [])) {
    out.push({
      title: x.title,
      url: 'https://fr.wikipedia.org/wiki/' + encodeURIComponent(x.title.replace(/ /g, '_')),
      snippet: propre(x.snippet || ''),
    });
  }
  return out;
}

// --- point d'entrée ---
export async function rechercherWeb(q, n = 5) {
  const query = String(q || '').trim();
  if (!query) return { query: '', source: 'aucune', date: new Date().toISOString(), results: [] };
  const essais = [
    ['bing', chercherBing],
    ['duckduckgo', chercherDDG],
    ['wikipedia', chercherWikipedia],
  ];
  for (const [source, fn] of essais) {
    try {
      const results = await fn(query, n);
      if (results.length) return { query, source, date: new Date().toISOString(), results };
    } catch { /* essai suivant */ }
  }
  return { query, source: 'aucune', date: new Date().toISOString(), results: [] };
}
