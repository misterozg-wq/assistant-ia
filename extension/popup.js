const LABELS = {
  civilite: 'Civilité', nom: 'Nom', prenom: 'Prénom', dateNaissance: 'Date de naissance', lieuNaissance: 'Lieu de naissance',
  profession: 'Profession', situationFamiliale: 'Situation familiale', adresse: 'Adresse', cp: 'Code postal', ville: 'Ville',
  tel: 'Téléphone', tel2: 'Téléphone 2', email: 'Email', siret: 'SIRET', naf: 'NAF', activite: 'Activité', formeJuridique: 'Forme juridique',
  gerant: 'Gérant', dateCreation: 'Date de création', iban: 'IBAN', bic: 'BIC', datePermis: 'Date du permis', bonusMalus: 'Bonus/malus',
  assureurActuel: 'Assureur actuel', contratActuel: 'N° contrat actuel', echeanceActuelle: 'Échéance actuelle', vehAutreAssure: 'Autre véhicule',
  moisAssure36: 'Mois assuré (36)', sinistres36: 'Sinistres (36 mois)', vehMarque: 'Marque', vehModele: 'Modèle', vehEnergie: 'Énergie',
  vehCarrosserie: 'Carrosserie', vehCV: 'CV', vehImmat: 'Immatriculation', vehMEC: '1re mise en circulation', vehDateAchat: "Date d'achat",
  vehFinancement: 'Financement', vehUsage: 'Usage', vehKm: 'Km/an', vehStationnement: 'Stationnement', vehCPGarage: 'CP stationnement',
  formuleSouhaitee: 'Formule', dateEffetSouhaitee: "Date d'effet",
  vehType2R: 'Type de deux-roues', vehCylindree: 'Cylindrée (cm3)', permisCategorie: 'Catégorie de permis', datePermisMoto: 'Date du permis moto',
  bonusMoto: 'Bonus deux-roues', bonusAuto: 'Bonus auto', expMotoAnnees: 'Exp. moto (années)', expMotoMois: 'Exp. moto (mois)',
  expAutoAnnees: 'Exp. auto (années)', expAutoMois: 'Exp. auto (mois)', resilieParAssureur: 'Résilié par assureur', alcoolPermis: 'Alcoolémie / suspension',
  vehAntivol: 'Antivol', sinistresMoto: 'Sinistres 2R', sinistresMotoResp: 'Sinistres 2R responsables', sinistresAutoResp: 'Sinistres auto responsables', dateDernierSinistreMoto: 'Dernier sinistre 2R', dateDernierSinistreAuto: 'Dernier sinistre auto', moisSansAssurance2R: 'Mois sans assur. 2R', moisSansAssuranceAuto: 'Mois sans assur. auto',
  habType: 'Logement', habStatut: 'Statut occupation', habResidence: 'Résidence', habSurface: 'Surface (m²)', habPieces: 'Pièces', habEtage: 'Étage',
  habAnneeConstruction: 'Année construction', habValeurMobilier: 'Valeur mobilier', habAlarme: 'Alarme', habPiscine: 'Piscine',
  proCA: "Chiffre d'affaires", proEffectif: 'Effectif', proSurfaceLocaux: 'Surface locaux', proStatutLocaux: 'Statut locaux', proValeurContenu: 'Valeur contenu'
};
const fr = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split('-').reverse().join('/') : v;
let tab;

async function init() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const st = await chrome.storage.local.get(['fiche', 'ficheDate', 'learned']);
  const host = tab && tab.url ? new URL(tab.url).hostname.replace(/^www\./, '') : '';
  const nb = st.learned && st.learned[host] ? Object.keys(st.learned[host]).length : 0;
  document.getElementById('site').textContent = host ? `Site : ${host} — ${nb} case(s) apprise(s)` : '';
  if (!st.fiche) {
    document.getElementById('fiche').textContent = 'Aucune fiche — cliquez « Copier la fiche » dans le CRM';
    document.getElementById('fill').disabled = true;
    return;
  }
  const f = { ...st.fiche };
  for (const [src, a, m] of [['experienceMotoMois', 'expMotoAnnees', 'expMotoMois'], ['experienceAutoMois', 'expAutoAnnees', 'expAutoMois']]) {
    const n = parseInt(String(f[src] || '').replace(/[^\d]/g, ''), 10); if (!isNaN(n)) { f[a] = String(Math.floor(n / 12)); f[m] = String(n % 12); }
  }
  document.getElementById('fiche').textContent = `${f.nomComplet || f.nom} — copiée le ${new Date(st.ficheDate).toLocaleString('fr-FR')}`;
  const box = document.getElementById('vals');
  for (const [k, l] of Object.entries(LABELS)) {
    if (!f[k]) continue;
    const d = document.createElement('div');
    d.innerHTML = `<span></span><b></b>`; d.firstChild.textContent = l; d.lastChild.textContent = fr(f[k]);
    d.onclick = () => { navigator.clipboard.writeText(fr(f[k])); d.style.background = '#dcfce7'; };
    box.appendChild(d);
  }
}
async function inject(fnName) {
  await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ['sites.js', 'filler.js'] });
  await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: (n) => window[n] && window[n](), args: [fnName] });
}
document.getElementById('fill').onclick = async () => { await inject('__gpcFill').catch(e => alert('Page non accessible : ' + e.message)); window.close(); };
document.getElementById('capture').onclick = async () => { await inject('__gpcCapture').catch(e => alert('Page non accessible : ' + e.message)); window.close(); };
document.getElementById('learn').onclick = async () => { await inject('__gpcLearn').catch(e => alert('Page non accessible : ' + e.message)); window.close(); };
// Exporte les cases apprises de ce site au format d'un profil sites.js (rien n'est envoyé : presse-papiers seulement)
document.getElementById('export').onclick = async () => {
  const host = new URL(tab.url).hostname.replace(/^www\./, '');
  const st = await chrome.storage.local.get('learned'); const champs = (st.learned || {})[host] || {};
  const txt = `  '${host}': {\n    nom: '${host}',\n    champs: ${JSON.stringify(champs, null, 6).replace(/\n}/, '\n    }')}\n  },`;
  await navigator.clipboard.writeText(txt);
  document.getElementById('site').textContent = `${Object.keys(champs).length} case(s) copiée(s) : collez-les dans sites.js`;
};
document.getElementById('reset').onclick = async () => {
  const host = new URL(tab.url).hostname.replace(/^www\./, '');
  const st = await chrome.storage.local.get('learned'); const l = st.learned || {};
  if (!l[host] || !confirm(`Effacer les ${Object.keys(l[host]).length} case(s) apprise(s) pour ${host} ?`)) return;
  delete l[host]; await chrome.storage.local.set({ learned: l }); init();
};
init();
