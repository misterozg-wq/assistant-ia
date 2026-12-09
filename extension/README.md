# GPC Remplissage — extension Chrome multi-compagnies

**Principe (comme Duplix, en mieux)** : une seule saisie, la fiche client/conducteur du CRM GPC, pré-remplit les
formulaires de devis de plusieurs extranets compagnies, en un raccourci (Alt+Shift+G).
- **Plus fluide** : un clic, remplissage complet, cases non reconnues signalées en orange, apprentissage par site.
- **Plus sûr** : tout reste dans le navigateur du poste GPC (`chrome.storage.local`). Aucune donnée client n'est
  envoyée à un serveur, aucun journal ne contient de données personnelles, aucun mot de passe ni code extranet
  n'est stocké.

L'extension **remplit seulement** : elle ne clique jamais « Valider », « Souscrire » ou « Envoyer ».

## Utilisation
1. CRM GPC → fiche client → **Copier la fiche** : la fiche part dans l'extension.
2. Extranet de la compagnie → **Alt+Shift+G** (ou bouton « Remplir cette page »).
3. Cases vertes = remplies ; cases orange = non reconnues → « Apprendre une case » ou réglage dans `sites.js`.

## Sens inverse : extranet → CRM (09/12/2026)
1. Sur l'extranet (formulaire rempli ou saisi à la main) : bouton **« Capturer cette page → CRM »**.
2. Dans le CRM : bouton **« ⇩ Depuis l'extranet »** (barre du haut). Fiche trouvée (même nom + prénom) : les cases vides
   sont cochées, les valeurs différentes proposées décochées. Sinon : création d'une fiche « Prospect ». Rien n'est écrit
   sans confirmation ; une ligne est ajoutée au journal de la fiche. Tout reste dans le navigateur.

## Architecture (un noyau commun, un profil par compagnie)
| Fichier | Rôle |
|---|---|
| `crm-bridge.js` | reçoit la fiche envoyée par la page CRM (`GPC_FICHE`) et la range dans `chrome.storage.local` |
| `background.js` | raccourci clavier : injecte `sites.js` + `filler.js` dans l'onglet |
| `filler.js` | **noyau commun** : reconnaissance des cases par libellé (`KEYS`), conversions (dates, oui/non, années/mois), remplissage |
| `sites.js` | **un profil par extranet** (clé = nom de domaine) |
| `popup.html/js` | fenêtre de l'extension, valeurs cliquables à copier |
| `tests/` | page de test hors ligne + test automatique |

## Ajouter une compagnie (un profil dans `sites.js`)
```js
'domaine-extranet.fr': {
  nom: 'Compagnie',
  champs:    { '#selecteurCSS': 'cleFiche' },            // correspondance forcée case -> donnée
  synonymes: { 'valeur CRM': ['libellé du site'] },      // listes déroulantes / boutons radio
  fixes:     { 'motif du libellé': 'valeur imposée' },    // cases sans équivalent dans la fiche
  sequences: [ { motif: /annees?/, sauf: /naissance/, cles: ['expMotoAnnees', 'expAutoAnnees'] } ], // n-ième case au même libellé -> n-ième clé
  dates: 'jj/mm/aaaa'
}
```
Profils actuels : Kereis (E.NOV AUTO), Solly Azar (pro et courtier), **AMDM / Courtier du Motard (`amdm.pro`)**.

## Clés de fiche
- Identité : civilite, nom, prenom, nomComplet, dateNaissance, lieuNaissance, profession, situationFamiliale, adresse, cp, ville, tel, email, siret, naf, activite, iban, bic.
- Auto : datePermis, bonusMalus, moisAssure36, sinistres36, vehMarque, vehModele, vehEnergie, vehCarrosserie, vehCV, vehImmat, vehMEC, vehDateAchat, vehFinancement, vehUsage, vehKm, vehStationnement, vehCPGarage, formuleSouhaitee, dateEffetSouhaitee, assureurActuel, contratActuel, echeanceActuelle.
- Deux-roues et antécédents (09/12/2026) : vehType2R, vehCylindree, vehAntivol, permisCategorie, datePermisMoto, bonusMoto, bonusAuto, experienceMotoMois, experienceAutoMois (années/mois calculés : expMotoAnnees, expMotoMois, expAutoAnnees, expAutoMois), resilieParAssureur, alcoolPermis (oui/non).

## Tests
```
npm i jsdom
node tests/run-test.js
node tests/run-test-habitation-pro.js
node tests/run-test-capture.js
```
Le test ouvre `tests/amdm-test.html` comme si c'était `o2.amdm.pro`, remplit avec une fiche **fictive** et vérifie
chaque case. Un test par profil : `tests/<compagnie>-test.html`. Jamais de vraie donnée client dans les tests.

## Sécurité
Jamais de mot de passe, code d'accès ou identifiant extranet dans ce code, `sites.js`, le CRM ou un fichier.
Pas de `console.log` de la fiche. Pas d'appel réseau (`fetch`, `XMLHttpRequest`) dans l'extension.
