// Test du sens inverse : on remplit la page habitation/pro, puis « Capturer cette page » doit relire les mêmes valeurs.
// Lancer : node tests/run-test-capture.js
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const dir = path.join(__dirname, '..');
const dom = new JSDOM(fs.readFileSync(path.join(__dirname, 'habitation-pro-test.html'), 'utf8'), { url: 'https://extranet-exemple.fr/devis', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.CSS = { escape: (s) => String(s).replace(/"/g, '\\"') };
w.HTMLElement.prototype.getBoundingClientRect = () => ({ width: 100, height: 20, left: 0, top: 0, bottom: 20 });
const fiche = { civilite: 'Mme', nom: 'MARTIN', prenom: 'Claire', cp: '75010', ville: 'Paris', habType: 'Maison', habSurface: '90', proCA: '50000' };
const store = { fiche, learned: {} };
w.chrome = { storage: { local: { get: async (k) => { const ks = Array.isArray(k) ? k : [k]; return Object.fromEntries(ks.map(x => [x, store[x]])); }, set: async (o) => Object.assign(store, o) } } };
w.eval(fs.readFileSync(path.join(dir, 'sites.js'), 'utf8'));
w.eval(fs.readFileSync(path.join(dir, 'filler.js'), 'utf8'));
(async () => {
  await w.__gpcFill();
  await w.__gpcCapture();
  const c = store.capture || {}; let ko = 0;
  for (const [k, v] of Object.entries({ nom: 'MARTIN', prenom: 'Claire', cp: '75010', ville: 'Paris', habType: 'Maison', habSurface: '90', proCA: '50000', civilite: 'Mme' })) {
    if (c[k] !== v) { ko++; console.log('ÉCHEC', k, 'attendu', v, 'capturé', c[k]); }
  }
  console.log(ko ? `${ko} échec(s)` : `OK : capture complète (${Object.keys(c).length} informations)`);
  process.exit(ko ? 1 : 0);
})();
