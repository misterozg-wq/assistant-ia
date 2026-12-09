// =====================================================================
//  RÉGLAGES PAR PARTENAIRE / COMPAGNIE  — GPC Remplissage
// ---------------------------------------------------------------------
//  Trois mécanismes, à combiner :
//
//   1. champs     { 'sélecteur CSS': 'cléFiche' }
//      Force la correspondance case → donnée quand la reconnaissance
//      automatique se trompe. C'est ce que fait « Apprendre une case ».
//
//   2. synonymes  { 'valeur de la fiche': ['libellé sur ce site', …] }
//      Adapte la valeur du CRM aux options réellement proposées par la
//      compagnie (« Garage individuel fermé » → « Box » chez l'un,
//      « Garage » chez l'autre, etc.).
//
//   3. fixes      { 'motif du libellé': 'valeur à choisir' }
//      Remplit les cases qui n'ont pas d'équivalent dans la fiche
//      (type d'immatriculation, attelage…).
//
//  Clés de fiche : civilite, nom, prenom, nomComplet, dateNaissance,
//  lieuNaissance, profession, situationFamiliale, adresse, cp, ville,
//  adresseComplete, tel, email, siret, naf, activite, dateCreation, iban,
//  bic, datePermis, bonusMalus, moisAssure36, sinistres36, vehMarque,
//  vehModele, vehEnergie, vehCarrosserie, vehCV, vehImmat, vehMEC,
//  vehDateAchat, vehFinancement, vehUsage, vehKm, vehStationnement,
//  vehCPGarage, formuleSouhaitee, dateEffetSouhaitee, assureurActuel,
//  contratActuel, echeanceActuelle, vehAutreAssure
// =====================================================================
window.GPC_SITES = {

  // ------------------------------------------------------------------
  // Kereis / E.NOV AUTO  —  myextranet.kereis-solutions.com
  // ------------------------------------------------------------------
  'kereis-solutions.com': {
    nom: 'Kereis (E.NOV AUTO)',
    synonymes: {
      'garage individuel fermé': ['box', 'box fermé', 'garage fermé', 'garage'],
      'garage collectif fermé': ['parking collectif', 'garage collectif', 'parking'],
      'privé + trajet travail': ['trajet', 'trajet travail', 'domicile-travail', 'privé et trajet'],
      'privé': ['privé', 'promenade', 'loisirs'],
      'diesel': ['diesel', 'gazole'],
      'tous risques': ['tous risques', 'tout risque'],
      'tiers + vol/incendie': ['tiers étendu', 'tiers + vol', 'vol incendie'],
      'comptant': ['comptant', 'propriétaire'],
      'loa / leasing': ['loa', 'leasing', 'lld']
    },
    fixes: {
      'type immatriculation': 'SIV'
    }
  }

  // ------------------------------------------------------------------
  // Modèle à copier pour une nouvelle compagnie :
  // ------------------------------------------------------------------
  // , 'exemple.fr': {
  //   nom: 'Exemple',
  //   champs: { '#nom': 'nom', '#prenom': 'prenom' },
  //   synonymes: { 'garage individuel fermé': ['box', 'garage'] },
  //   fixes: { 'type immatriculation': 'SIV' },
  //   dates: 'jj/mm/aaaa'
  // }

  // ------------------------------------------------------------------
  // Solly Azar Pro — www.sollyazarpro.com / courtier.sollyazar.com
  // Le formulaire commence par l'immatriculation ; la recherche par
  // immatriculation ne fonctionne pas : saisir le vehicule a la main.
  // ------------------------------------------------------------------
  , 'sollyazarpro.com': {
    nom: 'Solly Azar',
    synonymes: {
      'hybride': ['hybride', 'hybride essence', 'essence / hybride', 'hybride non rechargeable'],
      'break': ['break', 'break (sw)', 'break / sw'],
      'professionnel': ['professionnel', 'vtc', 'tournees', 'tous deplacements', 'usage professionnel'],
      'tous risques': ['tous risques', 'tout risque', 'formule complete'],
      'comptant': ['comptant', 'proprietaire', 'achat comptant'],
      'garage individuel ferme': ['garage', 'box', 'garage ferme'],
      'diesel': ['diesel', 'gazole'],
      'essence': ['essence', 'sp95', 'sp98']
    },
    fixes: {
      'type immatriculation': 'SIV'
    },
    dates: 'jj/mm/aaaa'
  },
  'sollyazar.com': {
    nom: 'Solly Azar (courtier)',
    synonymes: {
      'hybride': ['hybride', 'hybride essence', 'essence / hybride'],
      'break': ['break', 'break (sw)'],
      'professionnel': ['professionnel', 'vtc', 'tournees', 'tous deplacements'],
      'tous risques': ['tous risques', 'tout risque'],
      'comptant': ['comptant', 'proprietaire']
    },
    dates: 'jj/mm/aaaa'
  }
,

  // ------------------------------------------------------------------
  // AMDM — Le Courtier du Motard / Mutuelle des Motards (Prima Insure)
  // Extranet courtier : o2.amdm.pro  (JAMAIS d identifiant ni de mot de passe ici)
  // Le formulaire a deux blocs « Années / Mois » sans libellé distinct :
  // le 1er bloc = expérience deux-roues, le 2e = expérience auto (constat DeepSeek 09/12).
  // Les « sequences » attribuent les cases dans l'ordre de la page.
  // À compléter avec les sélecteurs exacts relevés sur la page (champs) si besoin.
  // ------------------------------------------------------------------
  'amdm.pro': {
    nom: 'AMDM (Courtier du Motard)',
    sequences: [
      { motif: /\bannees?\b|\bans\b/, sauf: /naissance|permis|circulation|effet|achat|date|sinistre/, cles: ['expMotoAnnees', 'expAutoAnnees'] },
      { motif: /\bmois\b/, sauf: /naissance|permis|circulation|effet|achat|date|sinistre/, cles: ['expMotoMois', 'expAutoMois'] },
      { motif: /bonus|malus|coefficient|\bcrm\b/, cles: ['bonusMoto', 'bonusAuto'] },
      // « Nombre sinistre responsable (24 mois) » : bloc moto puis bloc auto
      { motif: /sinistre.*respons/, cles: ['sinistresMotoResp', 'sinistresAutoResp'] },
      { motif: /sinistre/, sauf: /respons|date|dernier/, cles: ['sinistresMoto', 'sinistres36'] },
      { motif: /date.*sinistre|dernier sinistre/, cles: ['dateDernierSinistreMoto', 'dateDernierSinistreAuto'] }
    ],
    synonymes: {
      'moto': ['moto', 'motocyclette', '2 roues', 'deux roues', 'mtl'],
      'scooter': ['scooter', 'maxi scooter'],
      '125 cm3': ['125', '125 cm3', 'moto 125', 'scooter 125', 'mtl 125'],
      'cyclomoteur 50': ['50', 'cyclo', 'cyclomoteur', '50 cm3'],
      'trottinette / edpm': ['edpm', 'trottinette', 'engin de deplacement'],
      'a': ['a', 'permis a'], 'a2': ['a2', 'permis a2'], 'a1': ['a1', 'permis a1'],
      'b + formation 125': ['b', 'permis b', 'formation 7h', 'b + 7h'],
      'garage individuel ferme': ['garage', 'box', 'garage ferme'],
      'voie publique': ['rue', 'voie publique', 'exterieur'],
      'oui': ['oui', 'yes'], 'non': ['non', 'no', 'aucun', 'aucune']
    },
    dates: 'jj/mm/aaaa'
  }

};
