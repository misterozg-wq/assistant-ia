// Test automatique du noyau (filler.js) + profil AMDM (sites.js) sur amdm-test.html.
// Lancer : node extension/tests/run-test.js   (nécessite jsdom : npm i jsdom)
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const dir = path.join(__dirname, '..');
const dom = new JSDOM(fs.readFileSync(path.join(__dirname, 'amdm-test.html'), 'utf8'), { url: 'https://o2.amdm.pro/devis', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.CSS = { escape: (s) => String(s).replace(/"/g, '\\"') };
w.HTMLElement.prototype.getBoundingClientRect = () => ({ width: 100, height: 20, left: 0, top: 0, bottom: 20 });
const fiche = { nom: 'DUPONT', prenom: 'Jean', dateNaissance: '1985-01-15', cp: '75010', permisCategorie: 'A', datePermisMoto: '2010-05-12',
  experienceMotoMois: '26', experienceAutoMois: '19', bonusMoto: '0.60', bonusAuto: '0.50', resilieParAssureur: 'non', alcoolPermis: 'non',
  vehCylindree: '890', vehImmat: 'AA-123-AA',
  sinistresMoto: '0', sinistres36: '1', sinistresAutoResp: '0', vehAntivol: 'Antivol homologué SRA', dateDernierSinistreAuto: '2024-05-26' };
// case apprise par son libellé (l'identifiant de la page a changé depuis l'apprentissage)
// cases mal apprises (cas réel du 09/12) : les séquences du profil doivent l'emporter
const learned = { 'o2.amdm.pro': { '[name="sin1"]': 'sinistres36', '[name="sin2"]': 'sinistres36', '[name="dds1"]': 'sinistresMoto', '[name="dds2"]': 'sinistres36', '#mat-input-11111': 'vehAntivol', '@label:zone xk 7 | zz | mat input 98231': 'vehAntivol' } };
w.chrome = { storage: { local: { get: async () => ({ fiche, learned }) } } };
w.eval(fs.readFileSync(path.join(dir, 'sites.js'), 'utf8'));
w.eval(fs.readFileSync(path.join(dir, 'filler.js'), 'utf8'));
const attendu = { nom: 'DUPONT', prenom: 'Jean', naissance: '15/01/1985', cp: '75010', catPermis: 'A', dPermisMoto: '12/05/2010',
  exp1a: '2', exp1m: '2', bonus1: '0.60', exp2a: '1', exp2m: '7', bonus2: '0.50', cyl: '890', immat: 'AA-123-AA', sin1: '0', sin2: '0', dds1: '', dds2: '26/05/2024', zz: 'Antivol homologué SRA' };
w.__gpcFill().then((r) => {
  let ko = 0;
  for (const [n, v] of Object.entries(attendu)) { const got = w.document.querySelector(`[name="${n}"]`).value; if (got !== v) { ko++; console.log('ÉCHEC', n, 'attendu', v, 'obtenu', got); } }
  for (const n of ['resil', 'alc']) { const c = w.document.querySelector(`[name="${n}"]:checked`); if (!c || c.value !== 'N') { ko++; console.log('ÉCHEC radio', n, c && c.value); } }
  console.log(ko ? `${ko} échec(s)` : `OK : toutes les cases attendues sont remplies (${r.filled} remplies)`);
  process.exit(ko ? 1 : 0);
});
