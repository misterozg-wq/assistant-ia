// Serveur d'outils CRM — lecture seule, sans dépendance.
// Permet à l'assistant (ou à un script) d'interroger le CRM sans toucher aux données.
//
// Lancer :  node outils/serveur.mjs [port]
// Routes  :  GET /stats
//            GET /taches[?toutes=1]
//            GET /echeances?jours=60
//            GET /sinistres
//            GET /clients?q=vural
//            GET /client/:id
//            GET /recherche?q=...&n=5   (recherche web sans clé : Bing, puis DuckDuckGo, puis Wikipédia)
import http from 'node:http';
import { charger, chercherClients, ficheClient, taches, echeances, sinistres, statistiques } from './outils.mjs';
import { rechercherWeb } from './recherche-web.mjs';

const PORT = Number(process.argv[2] || process.env.OUTILS_PORT || 8770);
const ORIGINES = (process.env.ALLOWED_ORIGINS || 'https://misterozg-wq.github.io,http://127.0.0.1:8765,http://localhost:8765').split(',');

export function creerServeur(base = charger()) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const json = (code, donnees) => {
      res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': ORIGINES.includes(req.headers.origin) ? req.headers.origin : ORIGINES[0],
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(donnees));
    };

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': ORIGINES.includes(req.headers.origin) ? req.headers.origin : ORIGINES[0],
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      });
      res.end();
      return;
    }
    if (req.method !== 'GET') return json(405, { erreur: 'lecture seule' });

    try {
      switch (url.pathname) {
        case '/stats':
          return json(200, statistiques(base));
        case '/taches':
          return json(200, taches(base, { inclureFaites: url.searchParams.get('toutes') === '1' }));
        case '/echeances':
          return json(200, echeances(base, Number(url.searchParams.get('jours') || 60)));
        case '/sinistres':
          return json(200, sinistres(base));
        case '/clients': {
          const q = url.searchParams.get('q') || '';
          if (!q) return json(400, { erreur: 'paramètre q requis' });
          return json(200, chercherClients(base, q, Number(url.searchParams.get('limite') || 10)));
        }
        case '/recherche': {
          const q = (url.searchParams.get('q') || '').trim();
          if (!q) return json(400, { erreur: 'paramètre q requis' });
          const n = Math.max(1, Math.min(Number(url.searchParams.get('n') || 5), 8));
          return json(200, await rechercherWeb(q, n));
        }
        default: {
          const m = /^\/client\/([^/]+)$/.exec(url.pathname);
          if (m) {
            const f = ficheClient(base, decodeURIComponent(m[1]));
            return f ? json(200, f) : json(404, { erreur: 'client inconnu' });
          }
          return json(404, { erreur: 'route inconnue' });
        }
      }
    } catch (e) {
      return json(500, { erreur: String(e.message || e) });
    }
  });
}

const estLanceDirectement = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('outils/serveur.mjs');
if (estLanceDirectement) {
  const base = charger();
  creerServeur(base).listen(PORT, '127.0.0.1', () => {
    console.log(`outils CRM sur http://127.0.0.1:${PORT} — base : ${base.source}`);
  });
}
