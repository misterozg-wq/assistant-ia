// Outils CRM — fonctions pures, lecture seule sur la base du CRM.
// Servent au serveur HTTP local (outils/serveur.mjs) et aux tests.
import fs from 'node:fs';

const LIVE = 'D:/OneDrive - Garanties Protections Conseils/CRM_GPC/crm-data.json';
const LOCAL = 'crm/crm-data.json';

const ACTIFS = new Set(['En cours', 'Actif', 'Suspendu']);

export function cheminBase(force = null) {
  if (force) return force;
  return fs.existsSync(LIVE) ? LIVE : LOCAL;
}

export function charger(chemin = null) {
  const p = cheminBase(chemin);
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  const clients = new Map((d.clients || []).map((c) => [c.id, c]));
  const contratsParClient = new Map();
  for (const k of d.contrats || []) {
    if (!contratsParClient.has(k.clientId)) contratsParClient.set(k.clientId, []);
    contratsParClient.get(k.clientId).push(k);
  }
  return { source: p, brut: d, clients, contrats: d.contrats || [], contratsParClient };
}

const SANS_ACCENT = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function norm(s) {
  return SANS_ACCENT(s).replace(/[^a-z0-9]+/g, ' ').trim();
}

export function nomComplet(c) {
  if (!c) return '';
  return `${c.nom || ''} ${c.prenom || ''}`.trim();
}

export function chercherClients(base, requete, limite = 10) {
  const q = norm(requete);
  if (!q) return [];
  const resultats = [];
  for (const c of base.clients.values()) {
    const champs = [nomComplet(c), c.reference, c.email, c.tel, c.ville, c.siret, c.siren].filter(Boolean);
    const cible = norm(champs.join(' '));
    if (!cible.includes(q)) continue;
    const contrats = base.contratsParClient.get(c.id) || [];
    const score = norm(nomComplet(c)).startsWith(q) ? 0 : norm(nomComplet(c)).includes(q) ? 1 : 2;
    resultats.push({ score, client: ficheClient(base, c.id), nbContrats: contrats.length });
  }
  resultats.sort((a, b) => a.score - b.score || a.client.nom.localeCompare(b.client.nom));
  return resultats.slice(0, limite).map((r) => r.client);
}

export function ficheClient(base, id) {
  const c = base.clients.get(id);
  if (!c) return null;
  const contrats = base.contratsParClient.get(id) || [];
  return {
    id: c.id,
    nom: nomComplet(c),
    statut: c.statut || '',
    email: c.email || '',
    telephone: c.tel || '',
    ville: c.ville || '',
    contrats: contrats.map((k) => ({
      numero: k.numero || '',
      compagnie: k.compagnie || '',
      produit: k.produit || '',
      statut: k.statut || '',
      prime: k.primeTTC || '',
      echeance: k.echeance || '',
    })),
    contratsActifs: contrats.filter((k) => ACTIFS.has(k.statut)).length,
  };
}

function jour(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
}

export function taches(base, { inclureFaites = false } = {}) {
  const maintenant = Date.now();
  return (base.brut.taches || [])
    .filter((t) => inclureFaites || !t.fait)
    .map((t) => {
      const echeance = jour(t.echeance);
      const jours = echeance ? Math.round((echeance.getTime() - maintenant) / 86400000) : null;
      return {
        titre: t.titre || '',
        echeance: t.echeance || '',
        joursRestants: jours,
        enRetard: jours !== null && jours < 0,
        priorite: t.priorite || '',
        type: t.type || '',
        client: nomComplet(base.clients.get(t.clientId)),
        fait: !!t.fait,
      };
    })
    .sort((a, b) => (a.echeance || '9999').localeCompare(b.echeance || '9999'));
}

export function echeances(base, jours = 60) {
  const limite = Date.now() + jours * 86400000;
  return base.contrats
    .filter((k) => ACTIFS.has(k.statut))
    .map((k) => ({ contrat: k, date: jour(k.echeance) }))
    .filter((x) => x.date && x.date.getTime() >= Date.now() && x.date.getTime() <= limite)
    .sort((a, b) => a.date - b.date)
    .map((x) => ({
      date: x.contrat.echeance,
      client: nomComplet(base.clients.get(x.contrat.clientId)),
      compagnie: x.contrat.compagnie || '',
      numero: x.contrat.numero || '',
      prime: x.contrat.primeTTC || '',
    }));
}

export function sinistres(base) {
  return (base.brut.sinistres || []).map((s) => ({
    numero: s.numero || '',
    client: nomComplet(base.clients.get(s.clientId)),
    nature: s.nature || '',
    statut: s.statut || '',
    dateSurvenance: s.dateSurvenance || '',
  }));
}

export function statistiques(base) {
  const contrats = base.contrats;
  const actifs = contrats.filter((k) => ACTIFS.has(k.statut));
  const primes = actifs.reduce((s, k) => s + (parseFloat(String(k.primeTTC).replace(',', '.')) || 0), 0);
  return {
    clients: base.clients.size,
    clientsActifs: [...base.clients.values()].filter((c) => c.statut === 'Client').length,
    contrats: contrats.length,
    contratsActifs: actifs.length,
    primesActives: Math.round(primes),
    sinistres: (base.brut.sinistres || []).length,
    tachesOuvertes: (base.brut.taches || []).filter((t) => !t.fait).length,
    source: base.source,
  };
}
