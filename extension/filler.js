// GPC Remplissage — reconnaissance des cases et remplissage (injecté dans la page de l'extranet).
// Ne valide et n'envoie jamais rien : il remplit seulement les cases.
(() => {
// Correctif 2026-12-10 : l'ancienne garde « if (window.__gpcLoaded) return » gardait l'ancien code dans les onglets
// déjà ouverts (après mise à jour ou rechargement de l'extension) : les cases apprises ne se remplissaient plus.
// Le code est maintenant redéfini à chaque injection (il ne garde aucun état hormis le mode apprentissage).
window.__gpcLoaded = '2026-12-10';

const N = (s) => String(s || '')
  .replace(/([a-z])([A-Z])/g, '$1 $2')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[_\-.:*()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();

// ---------- Clés de la fiche : libellé + motifs de reconnaissance (ordre = priorité) ----------
const KEYS = [
  // --- Deux-roues et antécédents (ajout 2026-12-09, profil AMDM / motards) ---
  ['moisSansAssurance', 'Mois sans assurance', /sans assurance|non assure|interruption d assurance|periode sans/],
  ['dateDernierSinistreMoto', 'Date dernier sinistre deux-roues', /(date|dernier).*sinistre.*(moto|2 roues|deux roues|cyclo|scooter)|(moto|2 roues|deux roues).*(date|dernier).*sinistre/],
  ['dateDernierSinistreAuto', 'Date dernier sinistre auto', /date.*(dernier )?sinistre|dernier sinistre/],
  ['sinistresMotoResp', 'Sinistres responsables deux-roues', /sinistre.*respons.*(moto|2 roues|deux roues|cyclo|scooter)|(moto|2 roues|deux roues).*sinistre.*respons/],
  ['sinistresMoto', 'Sinistres deux-roues', /sinistre.*(moto|2 roues|deux roues|cyclo|scooter)|(moto|2 roues|deux roues).*sinistre/],
  ['sinistresAutoResp', 'Sinistres responsables auto', /sinistre.*respons/],
  ['resilieParAssureur', 'Résilié par un assureur', /resili\w* (par|a l initiative)|resiliation (par|a l initiative|pour non paiement|pour sinistre)|resilie par/],
  ['alcoolPermis', 'Alcoolémie / suspension de permis', /alcool|stupefiant|suspension|annulation de permis|retrait de permis|condamnation/],
  ['permisCategorie', 'Catégorie de permis', /categorie (de |du )?permis|type de permis|permis (detenu|obtenu)/],
  ['datePermisMoto', 'Date du permis moto', /permis (moto|a2?|a1|deux roues|2 roues)\b/, /\bn(o|um|°)\b|numero|categorie|type de/],
  ['vehCylindree', 'Cylindrée', /cylindr|\bcm3\b|\bcc\b/],
  ['vehAntivol', 'Antivol', /antivol|anti vol|traceur|marquage/],
  // --- Habitation / PNO et multirisque pro (ajout 2026-12-09) ---
  ['formeJuridique', 'Forme juridique', /forme juridique|statut juridique/],
  ['gerant', 'Gérant / dirigeant', /gerant|dirigeant|representant legal/],
  ['proCA', "Chiffre d'affaires", /chiffre d affaires|\bca\b|turnover/],
  ['proEffectif', 'Effectif', /effectif|nombre de salaries|\bsalaries\b/],
  ['proSurfaceLocaux', 'Surface des locaux', /surface.*(local|locaux|professionnel|exploitation)|(local|locaux).*surface/],
  ['habType', 'Type de logement', /type de (logement|bien|habitation|batiment)|nature du (logement|bien)|maison ou appartement/],
  ['habStatut', "Statut d'occupation", /qualite (de l )?(assure|occupant|souscripteur)|statut d occupation|locataire ou proprietaire|vous etes (locataire|proprietaire)|occupant/],
  ['habResidence', 'Résidence', /residence (principale|secondaire)|type de residence|usage du (logement|bien)/],
  ['habSurface', 'Surface habitable', /surface|superficie|\bm2\b/],
  ['habPieces', 'Nombre de pièces', /nombre de pieces|pieces principales|\bpieces\b/],
  ['habEtage', 'Étage', /\betage\b/],
  ['habAnneeConstruction', 'Année de construction', /(annee|date) de construction|construit en/],
  ['valeurContenu', 'Valeur du contenu', /valeur (du |des )?(mobilier|biens|contenu|materiel|marchandises)|capital (mobilier|contenu)/],
  ['habAlarme', 'Alarme', /alarme|telesurveillance/],
  ['habPiscine', 'Piscine', /piscine/],
  ['lieuNaissance', 'Lieu de naissance', /(lieu|ville|commune|pays|departement) (de )?naissance|birth ?place/],
  ['vehCPGarage', 'CP de stationnement', /((code postal|\bcp\b).*(garage|stationnement|parking|remisage))|((garage|stationnement|parking|remisage).*(code postal|\bcp\b))/],
  ['datePermis', 'Date du permis', /permis|licen[cs]e/, /\bn(o|um|°)\b|\bnum|numero|categorie|type de permis|pays|suspen|annul|retrait/],
  ['dateNaissance', 'Date de naissance', /naissance|birth|\bnee? le\b|\bdob\b|\bbday\b/, /nom de naissance/],
  ['vehMEC', '1re mise en circulation', /circulation|\bmec\b|\bpmc\b/],
  ['vehDateAchat', "Date d'achat", /date d? ?(achat|acquisition)|achete le|acquis le/],
  ['echeanceActuelle', 'Échéance actuelle', /derniere echeance|echeance (du )?(contrat )?(actuel|actuelle|precedent|precedente)|date d echeance/],
  ['dateEffetSouhaitee', "Date d'effet", /effet|date de debut|start ?date|date de souscription/],
  ['vehImmat', 'Immatriculation', /immatricul|\bimmat\b|plaque|registration/, /date|type|genre/],
  ['vehStationnement', 'Stationnement', /stationnement|garage|parking|remisage|gare la nuit|lieu de garage/],
  ['vehMarque', 'Marque', /marque|\bbrand\b|\bmake\b/],
  ['vehModele', 'Modèle', /modele|\bmodel\b|version|finition/],
  ['vehEnergie', 'Énergie', /energie|carburant|motorisation|\bfuel\b/],
  ['vehCarrosserie', 'Carrosserie', /carrosserie|categorie de vehicule|type de vehicule|genre/],
  ['vehCV', 'Puissance (CV)', /puissance|chevaux|\bcv\b|fiscal/],
  ['vehKm', 'Kilométrage', /kilomet|\bkms?\b/],
  ['vehFinancement', 'Financement', /financement|leasing|\bloa\b|\blld\b|credit/],
  ['vehUsage', 'Usage', /usage|utilisation du vehicule/],
  ['bonusMalus', 'Bonus / malus', /bonus|malus|\bcrm\b|coefficient/],
  ['assureurActuel', 'Assureur actuel', /assureur (actuel|actuelle|precedent|precedente)|compagnie (actuelle|d assurance)|assurance actuelle|previous insurer|current insurer/],
  ['sinistres36', 'Sinistres 36 mois', /sinistre/],
  ['moisAssure36', 'Mois assuré (36)', /mois.*assur|assur.*mois|antecedent|anciennete/],
  ['formuleSouhaitee', 'Formule', /formule|niveau de garantie/],
  ['civilite', 'Civilité', /civilite|\btitre\b|salutation|gender|\bsexe\b|honorific/],
  ['situationFamiliale', 'Situation familiale', /situation (familiale|matrimoniale)|marital/],
  ['profession', 'Profession', /profession|metier|occupation|\bcsp\b|categorie socio/],
  ['siret', 'SIRET', /siret|siren/],
  ['naf', 'Code NAF', /\bnaf\b|\bape\b/],
  ['dateCreation', 'Date de création', /date de creation|immatriculation (au|rcs)/],
  ['iban', 'IBAN', /iban/],
  ['bic', 'BIC', /\bbic\b|swift/],
  ['email', 'Email', /e ?mail|courriel/],
  ['tel', 'Téléphone', /\btel\b|telephone|phone|portable|mobile|\bgsm\b/],
  ['prenom', 'Prénom', /prenom|first ?name|given ?name|forename/],
  ['cp', 'Code postal', /code postal|postal|\bcp\b|\bzip\b/],
  ['ville', 'Ville', /\bville\b|commune|\bcity\b|localite|address level2/],
  ['adresse', 'Adresse', /adresse|address|\brue\b|\bvoie\b|street/, /mail|complement|\bip\b|\bligne 2\b|line ?2/],
  ['nom', 'Nom', /\bnom\b|last ?name|surname|family ?name|raison sociale|denomination/, /prenom|utilisateur|user|fichier|\bnom de la (voie|rue)/],
  ['activite', 'Activité', /activite/],
];
// Clés sans reconnaissance automatique, proposées dans « Apprendre une case » (ajout 2026-12-09)
const EXTRA_KEYS = [['tel2', 'Téléphone 2'], ['bonusMoto', 'Bonus deux-roues'], ['bonusAuto', 'Bonus auto'],
  ['expMotoAnnees', 'Expérience moto : années'], ['expMotoMois', 'Expérience moto : mois'],
  ['expAutoAnnees', 'Expérience auto : années'], ['expAutoMois', 'Expérience auto : mois'],
  ['vehType2R', 'Type de deux-roues'], ['moisSansAssurance2R', 'Mois sans assurance (2 roues)'], ['moisSansAssuranceAuto', 'Mois sans assurance (auto)'], ['proStatutLocaux', 'Statut des locaux'], ['habValeurMobilier', 'Valeur du mobilier'], ['proValeurContenu', 'Valeur du contenu pro']];
const KEY_LABEL = Object.fromEntries([...KEYS.map(k => [k[0], k[1]]), ...EXTRA_KEYS]);
const AUTOCOMPLETE = { 'given-name': 'prenom', 'family-name': 'nom', 'bday': 'dateNaissance', 'postal-code': 'cp',
  'address-level2': 'ville', 'street-address': 'adresse', 'address-line1': 'adresse', 'tel': 'tel', 'tel-national': 'tel',
  'email': 'email', 'honorific-prefix': 'civilite', 'organization': 'nom', 'name': 'nomComplet' };
const DATE_KEYS = new Set(['dateNaissance', 'datePermis', 'vehMEC', 'vehDateAchat', 'dateEffetSouhaitee', 'dateCreation', 'echeanceActuelle', 'datePermisMoto', 'dateDernierSinistreMoto', 'dateDernierSinistreAuto']);

// ---------- Synonymes pour les listes déroulantes / boutons radio ----------
const SYN = {
  'mme': ['mme', 'madame', 'mrs', 'ms', 'femme', 'f'], 'm': ['m', 'mr', 'monsieur', 'homme', 'h'],
  'mlle': ['mlle', 'mademoiselle'],
  'hybride rechargeable': ['hybride rechargeable', 'phev', 'plug', 'hybride'], 'electrique': ['electrique', 'elec', 'ev'],
  'prive + trajet travail': ['trajet', 'domicile travail', 'prive et trajet', 'prive trajet', 'promenade trajet'],
  'prive': ['prive', 'promenade', 'loisirs'],
  'garage collectif ferme': ['garage collectif', 'parking collectif', 'collectif', 'parking prive ferme', 'garage'],
  'garage individuel ferme': ['garage individuel', 'box', 'garage ferme', 'garage'],
  'voie publique': ['voie publique', 'rue', 'exterieur'],
  'suv / tout chemin': ['suv', 'tout chemin', '4x4', 'tout terrain', 'crossover'],
  'tous risques': ['tous risques', 'tout risque', 'tous accidents', 'premium', 'confort'],
  'tiers + vol/incendie': ['tiers plus', 'intermediaire', 'vol incendie', 'tiers etendu'],
  'tiers': ['tiers', 'au tiers', 'responsabilite civile'],
  'celibataire': ['celibataire'], 'marie(e)': ['marie'], 'pacse(e)': ['pacse', 'pacs'], 'concubin(e)': ['concubin', 'union libre', 'vie maritale'],
};
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
// Synonymes ajoutés par le réglage du site courant (sites.js : « synonymes »)
let SITE_SYN = {};

// ---------- Valeurs dérivées de la fiche ----------
function prepare(f) {
  const v = { ...f };
  // Deux-roues : valeurs de repli pour les clés génériques (ajout 2026-12-09)
  if (!v.vehCarrosserie && v.vehType2R) v.vehCarrosserie = v.vehType2R;
  if (!v.bonusMalus && v.bonusMoto) v.bonusMalus = v.bonusMoto;
  if (!v.moisAssure36 && v.experienceMotoMois) v.moisAssure36 = v.experienceMotoMois;
  if (!v.moisSansAssurance) v.moisSansAssurance = v.moisSansAssurance2R || v.moisSansAssuranceAuto;
  // Sinistres : nombre responsable = 0 si le total est 0 ; auto = champ historique sinistres36
  if (!v.sinistresMotoResp && String(v.sinistresMoto) === '0') v.sinistresMotoResp = '0';
  if (!v.sinistresAutoResp && String(v.sinistres36) === '0') v.sinistresAutoResp = '0';
  // Habitation / pro : clés communes (ajout 2026-12-09)
  if (!v.valeurContenu) v.valeurContenu = v.proValeurContenu || v.habValeurMobilier;
  if (!v.habStatut && v.proStatutLocaux) v.habStatut = v.proStatutLocaux;
  if (!v.habSurface && v.proSurfaceLocaux) v.habSurface = v.proSurfaceLocaux;
  // Expérience en mois -> années + mois restants (formulaires « Années / Mois »)
  for (const [src, a, m] of [['experienceMotoMois', 'expMotoAnnees', 'expMotoMois'], ['experienceAutoMois', 'expAutoAnnees', 'expAutoMois']]) {
    const n = parseInt(String(v[src] || '').replace(/[^\d]/g, ''), 10);
    if (!isNaN(n)) { v[a] = String(Math.floor(n / 12)); v[m] = String(n % 12); }
  }
  if (!v.nomComplet) v.nomComplet = [v.civilite, v.prenom, v.nom].filter(Boolean).join(' ');
  v.adresseComplete = [v.adresse, [v.cp, v.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  if (!v.vehCPGarage && v.cp) v.vehCPGarage = v.cp;
  if (v.tel) v.tel = v.tel.replace(/[^\d+]/g, '').replace(/^\+33/, '0');
  if (v.civilite) v.civilite = v.civilite.replace('.', '');
  return v;
}
function dateParts(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m) return null;
  return { y: m[1], m: m[2], d: m[3] || '01' };
}

// ---------- Description d'une case (libellés autour) ----------
function textOf(el) { return el ? (el.innerText || el.textContent || '').slice(0, 160) : ''; }
// Niveau 1 : libellé propre de la case ; niveau 2 : bloc qui ne contient que cette case ; niveau 3 : texte juste avant.
function describeTiers(el) {
  const t1 = [];
  if (el.id) { try { document.querySelectorAll('label[for="' + CSS.escape(el.id) + '"]').forEach(l => t1.push(textOf(l))); } catch (e) {} }
  const lab = el.closest('label'); if (lab) t1.push(textOf(lab));
  ['aria-label', 'placeholder', 'name', 'id', 'title', 'formcontrolname', 'ng-model', 'v-model', 'data-name', 'data-field', 'data-testid'].forEach(a => {
    const x = el.getAttribute(a); if (x) t1.push(x);
  });
  const lb = el.getAttribute('aria-labelledby');
  if (lb) lb.split(/\s+/).forEach(id => t1.push(textOf(document.getElementById(id))));
  // bloc le plus large ne contenant que cette case
  let box = el, p = el.parentElement;
  while (p && p !== document.body && p.querySelectorAll('input:not([type=hidden]),select,textarea').length === 1) { box = p; p = p.parentElement; }
  const t2 = box !== el ? textOf(box) : '';
  // texte juste avant la case (éléments frères précédents, puis frère précédent du bloc)
  const t3 = [];
  let s = el.previousElementSibling, n = 0;
  while (s && n < 2) { if (!s.matches('input,select,textarea') && !s.querySelector('input,select,textarea')) t3.push(textOf(s)); else break; s = s.previousElementSibling; n++; }
  let prevNode = el.previousSibling; if (prevNode && prevNode.nodeType === 3) t3.push(prevNode.textContent);
  const bs = box.previousElementSibling; if (bs && !bs.querySelector('input,select,textarea') && textOf(bs).length < 120) t3.push(textOf(bs));
  const fs = el.closest('fieldset'); if (fs) { const lg = fs.querySelector('legend'); if (lg) t3.push(textOf(lg)); }
  return [N(t1.join(' | ')), N(t2), N(t3.join(' | '))];
}
function describe(el) { return describeTiers(el).filter(Boolean).join(' | '); }
function ownLabel(el) {
  const parts = [];
  if (el.id) { try { document.querySelectorAll('label[for="' + CSS.escape(el.id) + '"]').forEach(l => parts.push(textOf(l))); } catch (e) {} }
  const lab = el.closest('label'); if (lab) parts.push(textOf(lab));
  parts.push(el.value || '', el.getAttribute('aria-label') || '');
  const nx = el.nextElementSibling; if (nx && !nx.matches('input,select,textarea')) parts.push(textOf(nx));
  return N(parts.join(' '));
}
function groupDescribe(el) {
  const fs = el.closest('fieldset'); if (fs) { const lg = fs.querySelector('legend'); if (lg) return N(textOf(lg)); }
  let p = el.parentElement, d = 0;
  while (p && d < 5) {
    const n = p.querySelectorAll('input[type=radio][name="' + CSS.escape(el.name) + '"]').length;
    if (n > 1) {
      const t = N(textOf(p)); const own = N(Array.from(p.querySelectorAll('label')).map(textOf).join(' '));
      const prev = p.previousElementSibling ? N(textOf(p.previousElementSibling)) : '';
      return (prev + ' ' + t.replace(own, '')).trim() || t;
    }
    p = p.parentElement; d++;
  }
  return describe(el);
}
function matchKey(desc) {
  if (!desc) return null;
  for (const [k, , re, not] of KEYS) if (re.test(desc) && !(not && not.test(desc))) return k;
  return null;
}
function guessKey(tiers, el) {
  const ac = (el.getAttribute('autocomplete') || '').toLowerCase();
  if (AUTOCOMPLETE[ac]) return AUTOCOMPLETE[ac];
  if (el.type === 'email') return 'email';
  if (el.type === 'tel') return 'tel';
  if (typeof tiers === 'string') return matchKey(tiers);
  for (const t of tiers) { const k = matchKey(t); if (k) return k; }
  return null;
}

// ---------- Écriture d'une valeur (compatible React / Angular / Vue) ----------
function setNative(el, val) {
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  el.focus({ preventScroll: true });
  setter.call(el, val);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
  el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
  el.blur();
}
function candidates(val) {
  const n = N(val); const out = [n];
  const syn = Object.assign({}, SYN, SITE_SYN);
  for (const [k, list] of Object.entries(syn)) if (N(k) === n) out.push(...list.map(N));
  return out;
}
function scoreText(text, cands) {
  const t = N(text); if (!t) return 0;
  let best = 0;
  for (const c of cands) {
    if (!c) continue;
    if (t === c) best = Math.max(best, 100);
    else if (c.length > 1 && (t.startsWith(c + ' ') || t.includes(' ' + c + ' ') || t.endsWith(' ' + c))) best = Math.max(best, 70);
    else if (c.length > 3 && t.includes(c)) best = Math.max(best, 50);
    else if (t.length > 3 && c.includes(t)) best = Math.max(best, 40);
  }
  return best;
}
function chooseOption(sel, val, part) {
  const opts = Array.from(sel.options);
  let cands = candidates(val);
  if (part === 'm') { const i = parseInt(val, 10); cands = [String(i), String(i).padStart(2, '0'), MOIS[i - 1]]; }
  else if (part) cands = [String(parseInt(val, 10)), String(val)];
  const num = parseFloat(String(val).replace(',', '.'));
  let best = null, bs = 0;
  for (const o of opts) {
    if (!o.value && !o.text.trim()) continue;
    let s = Math.max(scoreText(o.text, cands), scoreText(o.value, cands));
    if (!s && !isNaN(num)) { const ov = parseFloat(String(o.value || o.text).replace(',', '.')); if (!isNaN(ov) && ov === num) s = 90; }
    if (s > bs) { bs = s; best = o; }
  }
  if (best) { setNative(sel, best.value); return true; }
  return false;
}
function formatDate(iso, el, siteFmt) {
  const p = dateParts(iso); if (!p) return iso;
  if (el.type === 'date') return `${p.y}-${p.m}-${p.d}`;
  if (el.type === 'month') return `${p.y}-${p.m}`;
  const hint = N((el.placeholder || '') + ' ' + (el.getAttribute('pattern') || '') + ' ' + (siteFmt || ''));
  if (/^mm ?\/ ?aaaa$|^mm ?\/ ?yyyy$/.test(N(el.placeholder || '')) || (el.maxLength === 7)) return `${p.m}/${p.y}`;
  if (/aaaa ?- ?mm|yyyy ?- ?mm/.test(hint)) return `${p.y}-${p.m}-${p.d}`;
  return `${p.d}/${p.m}/${p.y}`;
}
function datePart(desc) {
  if (/(jj|dd).*(mm).*(aa|yy)/.test(desc) || /\d\d ?\/ ?\d\d/.test(desc)) return null;
  if (/\b(jour|day|jj|dd)\b/.test(desc)) return 'd';
  if (/\b(mois|month|mm)\b/.test(desc)) return 'm';
  if (/\b(annee|year|aaaa|yyyy|an)\b/.test(desc)) return 'y';
  return null;
}
function mark(el, ok) {
  el.style.outline = ok ? '2px solid #16a34a' : '2px dashed #f59e0b';
  el.style.outlineOffset = '1px';
}
function visible(el) {
  if (el.disabled || el.readOnly) return false;
  if (['hidden', 'submit', 'button', 'reset', 'image', 'file', 'password'].includes(el.type)) return false;
  const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
  return (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none') || el.type === 'radio' || el.type === 'checkbox';
}
function isEmpty(el) {
  if (el.tagName === 'SELECT') return el.selectedIndex <= 0 || !el.value;
  return !el.value;
}

// ---------- Remplir une case avec une clé ----------
function fillOne(el, key, f, siteFmt, force) {
  let val = f[key]; if (!val) return false;
  if (!force && !isEmpty(el) && el.type !== 'radio' && el.type !== 'checkbox') return false;
  if (DATE_KEYS.has(key)) {
    const part = el.type === 'date' || el.type === 'month' ? null : datePart(N(el.name + ' ' + el.id + ' ' + (el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || '')));
    const p = dateParts(val);
    if (part && p) {
      const pv = part === 'd' ? p.d : part === 'm' ? p.m : p.y;
      if (el.tagName === 'SELECT') return chooseOption(el, pv, part);
      setNative(el, pv); return true;
    }
    if (el.tagName === 'SELECT') return false;
    setNative(el, formatDate(val, el, siteFmt)); return true;
  }
  if (el.tagName === 'SELECT') return chooseOption(el, val);
  if (el.type === 'radio') {
    const group = Array.from(document.querySelectorAll('input[type=radio][name="' + CSS.escape(el.name) + '"]'));
    const cands = candidates(val);
    let best = null, bs = 0;
    for (const r of group) { const s = scoreText(ownLabel(r), cands); if (s > bs) { bs = s; best = r; } }
    if (best && !best.checked) { best.click(); best.dispatchEvent(new Event('change', { bubbles: true })); }
    return !!best;
  }
  if (el.type === 'checkbox') return false;
  if (el.type === 'number') val = String(val).replace(',', '.').replace(/[^\d.]/g, '');
  if (key === 'vehKm' || key === 'vehCV' || key === 'sinistres36' || key === 'moisAssure36') val = String(val).replace(/[^\d]/g, '') || val;
  setNative(el, val); return true;
}

// ---------- Réglages du site (fichier sites.js + cases apprises) ----------
function siteConf(learned) {
  const host = location.hostname.replace(/^www\./, '');
  const all = window.GPC_SITES || {};
  let conf = null;
  for (const d of Object.keys(all)) if (host === d || host.endsWith('.' + d)) conf = all[d];
  const champs = Object.assign({}, conf && conf.champs, learned && learned[host]);
  // Correctif 2026-12-09 : synonymes et valeurs imposees etaient perdus, les reglages par site ne s'appliquaient jamais
  return { host, champs, dates: conf && conf.dates, nom: conf && conf.nom,
           synonymes: conf && conf.synonymes, fixes: conf && conf.fixes,
           sequences: conf && conf.sequences };
}
function toastPage(msg) {
  if (window !== window.top) return;
  let t = document.getElementById('__gpc_toast');
  if (!t) { t = document.createElement('div'); t.id = '__gpc_toast'; document.documentElement.appendChild(t); }
  t.style.cssText = 'position:fixed;z-index:2147483647;right:16px;bottom:16px;background:#14213d;color:#fff;padding:10px 14px;border-radius:8px;font:13px Segoe UI,Arial;box-shadow:0 4px 16px rgba(0,0,0,.3);max-width:360px';
  t.textContent = msg; clearTimeout(t._h); t._h = setTimeout(() => t.remove(), 5000);
}

window.__gpcFill = async () => {
  const st = await chrome.storage.local.get(['fiche', 'learned']);
  if (!st.fiche) { toastPage('GPC : aucune fiche. Cliquez « Copier la fiche » dans le CRM.'); return { filled: 0 }; }
  const f = prepare(st.fiche);
  const conf = siteConf(st.learned || {});
  SITE_SYN = conf.synonymes || {};
  const done = new Set(); let filled = 0, unknown = 0; const radiosDone = new Set();
  // 0) séquences du profil (prioritaires sur les cases apprises, qui ne savent pas distinguer deux cases au même libellé) : cases au même libellé répétées (ex. AMDM : « Années / Mois » moto puis auto).
  //        La n-ième case trouvée (ordre de la page) reçoit la n-ième clé de la liste.
  for (const sq of conf.sequences || []) {
    const re = sq.motif instanceof RegExp ? sq.motif : new RegExp(sq.motif);
    const sauf = sq.sauf ? (sq.sauf instanceof RegExp ? sq.sauf : new RegExp(sq.sauf)) : null;
    const found = Array.from(document.querySelectorAll('input, select, textarea'))
      .filter(el => {
        if (done.has(el) || !visible(el) || el.tagName !== 'INPUT' || el.type === 'radio' || el.type === 'checkbox') return false;
        const t = describeTiers(el); const d = t[0] + ' | ' + t[1];
        return re.test(d) && !(sauf && sauf.test(describe(el)));
      });
    found.forEach((el, i) => {
      const key = sq.cles[i]; if (!key) return;
      done.add(el);
      if (fillOne(el, key, f, conf.dates, true)) { mark(el, true); filled++; } else mark(el, false);
    });
  }
  // 1) cases réglées pour ce site
  const parLibelle = {}; const manquantes = new Set();
  for (const [sel, key] of Object.entries(conf.champs)) {
    if (sel.startsWith('@label:')) { parLibelle[sel.slice(7)] = key; continue; }
    let els = []; try { els = Array.from(document.querySelectorAll(sel)); } catch (e) {}
    for (const el of els) {
      if (done.has(el)) continue;
      if (fillOne(el, key, f, conf.dates, true)) { mark(el, true); filled++; }
      else if (!f[key]) { mark(el, false); el.title = 'GPC : donnée absente de la fiche CRM → ' + (KEY_LABEL[key] || key); manquantes.add(KEY_LABEL[key] || key); }
      done.add(el); if (el.type === 'radio') radiosDone.add(el.name);
    }
  }
  // 1 ter) cases apprises retrouvées par leur libellé (quand le site change ses identifiants)
  if (Object.keys(parLibelle).length) {
    for (const el of Array.from(document.querySelectorAll('input, select, textarea'))) {
      if (done.has(el) || !visible(el)) continue;
      const key = parLibelle[describeTiers(el)[0]]; if (!key) continue;
      done.add(el); if (el.type === 'radio') radiosDone.add(el.name);
      if (fillOne(el, key, f, conf.dates, true)) { mark(el, true); filled++; }
      else if (!f[key]) { mark(el, false); manquantes.add(KEY_LABEL[key] || key); }
    }
  }
  // 2) reconnaissance automatique
  const els = Array.from(document.querySelectorAll('input, select, textarea')).filter(el => !done.has(el) && visible(el));
  for (const el of els) {
    if (el.type === 'radio') { if (radiosDone.has(el.name)) continue; radiosDone.add(el.name); }
    if (el.type === 'checkbox') continue;
    const desc = el.type === 'radio' ? groupDescribe(el) : describeTiers(el);
    const key = guessKey(desc, el);
    if (key && f[key]) { if (fillOne(el, key, f, conf.dates, false)) { mark(el, true); filled++; } }
    else if (isEmpty(el)) { mark(el, false); unknown++; }
  }
  // 3) valeurs imposées par le réglage du site (cases sans équivalent dans la fiche)
  for (const [motif, val] of Object.entries(conf.fixes || {})) {
    for (const el of Array.from(document.querySelectorAll('select, input, textarea'))) {
      if (done.has(el) || !visible(el)) continue;
      const d = describe(el);
      if (!d.includes(N(motif))) continue;
      if (el.tagName === 'SELECT') {
        if (chooseOption(el, val)) { mark(el, true); filled++; done.add(el); }
      } else if (el.type !== 'radio' && el.type !== 'checkbox') {
        setNative(el, val); mark(el, true); filled++; done.add(el);
      }
    }
  }
  toastPage(`GPC : ${filled} case(s) remplie(s) pour ${f.nomComplet || f.nom}` + (unknown ? ` — ${unknown} case(s) en orange à compléter (ou « Apprendre une case »)` : '') + '. Vérifiez avant de valider.' + (manquantes.size ? ` ⚠ Cases apprises mais donnée ABSENTE de la fiche CRM : ${[...manquantes].join(', ')} → complétez la fiche puis « Copier la fiche ».` : ''));
  return { filled, unknown };
};

// ---------- Capture : lire la page de l'extranet pour l'envoyer au CRM (sens inverse, ajout 2026-12-09) ----------
// Même reconnaissance que le remplissage (profil du site + libellés). Rien ne part sur Internet :
// la capture est gardée dans chrome.storage.local, puis remise à la page CRM quand on clique « Depuis l'extranet ».
function readValue(el) {
  if (el.tagName === 'SELECT') { const o = el.options[el.selectedIndex]; return o && el.value ? o.text.trim() : ''; }
  if (el.type === 'radio') { const c = document.querySelector('input[type=radio][name="' + CSS.escape(el.name) + '"]:checked'); return c ? (ownLabel(c) || c.value) : ''; }
  return (el.value || '').trim();
}
function toIso(v) {
  const m = String(v).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
}
window.__gpcCapture = async () => {
  const st = await chrome.storage.local.get(['learned']);
  const conf = siteConf(st.learned || {});
  const cap = {}; const seen = new Set();
  const put = (key, val) => {
    if (!key || !val || cap[key]) return;
    if (DATE_KEYS.has(key)) { val = toIso(val); if (!val) return; }
    if (/^(nomComplet|adresseComplete|expMoto|expAuto)/.test(key)) return; // valeurs dérivées : non reprises
    cap[key] = val;
  };
  for (const [sel, key] of Object.entries(conf.champs)) {
    let els = []; try { els = Array.from(document.querySelectorAll(sel)); } catch (e) {}
    for (const el of els) { seen.add(el); put(key, readValue(el)); }
  }
  for (const el of Array.from(document.querySelectorAll('input, select, textarea'))) {
    if (seen.has(el) || el.type === 'password' || el.type === 'hidden' || el.type === 'checkbox') continue;
    if (el.type === 'radio') { if (seen.has(el.name)) continue; seen.add(el.name); }
    const key = guessKey(el.type === 'radio' ? groupDescribe(el) : describeTiers(el), el);
    put(key, readValue(el));
  }
  if (cap.civilite) cap.civilite = /^(mme|madame|mrs|ms)/i.test(cap.civilite) ? 'Mme' : /^(m|mr|monsieur)\b/i.test(cap.civilite) ? 'M.' : cap.civilite;
  if (cap.resilieParAssureur) { cap.resiliationParAssureur = /oui|yes/i.test(cap.resilieParAssureur) ? 'Oui' : 'Non'; delete cap.resilieParAssureur; }
  if (cap.alcoolPermis) { cap.alcoolPermis36Mois = /oui|yes/i.test(cap.alcoolPermis) ? 'Oui' : 'Non'; delete cap.alcoolPermis; }
  if (window === window.top || Object.keys(cap).length) {
    const old = (await chrome.storage.local.get('capture')).capture || {};
    const merged = window === window.top ? cap : Object.assign({}, old, cap);
    await chrome.storage.local.set({ capture: merged, captureHost: conf.host, captureDate: Date.now() });
    toastPage(`GPC : ${Object.keys(cap).length} information(s) capturée(s). Dans le CRM : « ⇩ Depuis l'extranet ».`);
  }
  return { captured: Object.keys(cap).length };
};

// ---------- Mode apprentissage : cliquer une case puis choisir la donnée ----------
function selectorFor(el) {
  if (el.id && !/\d{4,}/.test(el.id)) return '#' + CSS.escape(el.id);
  if (el.name) {
    const s = el.tagName.toLowerCase() + '[name="' + el.name.replace(/"/g, '\\"') + '"]';
    if (el.type === 'radio' || document.querySelectorAll(s).length === 1) return s;
  }
  const fcn = el.getAttribute('formcontrolname'); if (fcn) return '[formcontrolname="' + fcn + '"]';
  const path = []; let e = el;
  while (e && e.nodeType === 1 && e !== document.body) {
    let i = 1, s = e.previousElementSibling; while (s) { if (s.tagName === e.tagName) i++; s = s.previousElementSibling; }
    path.unshift(e.tagName.toLowerCase() + ':nth-of-type(' + i + ')'); e = e.parentElement;
  }
  return 'body > ' + path.join(' > ');
}
window.__gpcLearn = () => {
  if (window.__gpcLearning) return; window.__gpcLearning = true;
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;z-index:2147483647;top:0;left:0;right:0;background:#2563eb;color:#fff;padding:8px 14px;font:13px Segoe UI,Arial;text-align:center';
  bar.textContent = 'GPC — Apprentissage : cliquez une case, choisissez la donnée : elle est ENREGISTRÉE aussitôt. Continuez avec les autres cases. Échap = terminer (rien n\'est annulé).';
  if (window === window.top) document.documentElement.appendChild(bar);
  let picker = null;
  const stop = () => { window.__gpcLearning = false; bar.remove(); picker && picker.remove(); document.removeEventListener('click', onClick, true); document.removeEventListener('keydown', onKey, true); };
  const onKey = (e) => { if (e.key === 'Escape') stop(); };
  const onClick = (e) => {
    const el = e.target.closest('input, select, textarea');
    if (!el || (picker && picker.contains(e.target))) return;
    e.preventDefault(); e.stopPropagation();
    picker && picker.remove();
    picker = document.createElement('select');
    picker.size = 12;
    picker.style.cssText = 'position:fixed;z-index:2147483647;font:13px Segoe UI,Arial;border:2px solid #2563eb;border-radius:6px;background:#fff;color:#000';
    const r = el.getBoundingClientRect();
    picker.style.left = Math.min(r.left, innerWidth - 240) + 'px'; picker.style.top = Math.min(r.bottom + 4, innerHeight - 260) + 'px';
    picker.innerHTML = '<option value="">— Choisir la donnée —</option>' +
      [['nomComplet', 'Nom complet'], ['adresseComplete', 'Adresse complète'], ...KEYS.map(k => [k[0], k[1]]), ...EXTRA_KEYS]
        .sort((a, b) => a[1].localeCompare(b[1])).map(([k, l]) => `<option value="${k}">${l}</option>`).join('') +
      '<option value="__ignore">(Ignorer cette case)</option>';
    document.documentElement.appendChild(picker); picker.focus();
    picker.onchange = async () => {
      const key = picker.value; if (!key) return;
      const st = await chrome.storage.local.get(['learned', 'fiche']);
      const learned = st.learned || {}; const host = location.hostname.replace(/^www\./, '');
      learned[host] = learned[host] || {};
      const sel = selectorFor(el);
      const lab = describeTiers(el)[0];
      if (key === '__ignore') { delete learned[host][sel]; if (lab) delete learned[host]['@label:' + lab]; }
      else { learned[host][sel] = key; if (lab && lab.length > 2) learned[host]['@label:' + lab] = key; }
      await chrome.storage.local.set({ learned });
      if (key !== '__ignore' && st.fiche && fillOne(el, key, prepare(st.fiche), null, true)) mark(el, true);
      picker.remove(); picker = null;
      toastPage(key === '__ignore' ? 'GPC : case ignorée.' : `GPC : case ENREGISTRÉE pour ce site → ${KEY_LABEL[key] || key}. Cliquez la suivante, ou Échap pour terminer.`);
    };
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKey, true);
};
})();
