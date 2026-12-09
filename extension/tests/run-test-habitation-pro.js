// Test : infos client + habitation + pro, reconnaissance automatique (aucun profil). Lancer : node tests/run-test-habitation-pro.js
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const dir = path.join(__dirname, '..');
const dom = new JSDOM(fs.readFileSync(path.join(__dirname, 'habitation-pro-test.html'), 'utf8'), { url: 'https://extranet-exemple.fr/devis', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.CSS = { escape: (s) => String(s).replace(/"/g, '\\"') };
w.HTMLElement.prototype.getBoundingClientRect = () => ({ width: 100, height: 20, left: 0, top: 0, bottom: 20 });
const fiche = { civilite: 'Mme', nom: 'MARTIN', prenom: 'Claire', adresse: '1 rue Exemple', cp: '75010', ville: 'Paris', tel: '06 00 00 00 00', email: 'exemple@exemple.fr',
  habType: 'Appartement', habStatut: 'Locataire', habSurface: '45', habPieces: '2', habEtage: '3', habValeurMobilier: '15000',
  siret: '00000000000000', formeJuridique: 'SAS', proCA: '120000', proEffectif: '2' };
w.chrome = { storage: { local: { get: async () => ({ fiche, learned: {} }) } } };
w.eval(fs.readFileSync(path.join(dir, 'sites.js'), 'utf8'));
w.eval(fs.readFileSync(path.join(dir, 'filler.js'), 'utf8'));
const attendu = { civ: 'MME', nom: 'MARTIN', prenom: 'Claire', adr: '1 rue Exemple', cp: '75010', ville: 'Paris', tel: '0600000000', mail: 'exemple@exemple.fr',
  typeLog: 'Appartement', statut: 'Locataire', surf: '45', pieces: '2', etage: '3', mob: '15000', siret: '00000000000000', fj: 'SAS', ca: '120000', eff: '2' };
w.__gpcFill().then((r) => {
  let ko = 0;
  for (const [n, v] of Object.entries(attendu)) { const got = w.document.querySelector(`[name="${n}"]`).value; if (got !== v) { ko++; console.log('ÉCHEC', n, 'attendu', v, 'obtenu', got); } }
  console.log(ko ? `${ko} échec(s)` : `OK : toutes les cases attendues sont remplies (${r.filled} remplies)`);
  process.exit(ko ? 1 : 0);
});
