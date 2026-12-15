# Outils CRM — API locale en lecture seule

But : donner à l'assistant (et à mes scripts) un accès **structuré** au CRM, sans jamais écrire dans la base.

## Lancer

```bat
node outils\serveur.mjs
```

→ `http://127.0.0.1:8770` — lit `D:\OneDrive - Garanties Protections Conseils\CRM_GPC\crm-data.json` (ou `crm/crm-data.json` en secours).

## Routes

| Route | Renvoie |
|---|---|
| `GET /stats` | volumes : clients, clients actifs, contrats, contrats en cours, primes actives, sinistres, tâches ouvertes, chemin de la base |
| `GET /taches?toutes=1` | tâches ouvertes avec `joursRestants` et `enRetard`, triées par échéance |
| `GET /echeances?jours=60` | contrats en cours arrivant à échéance dans la fenêtre |
| `GET /sinistres` | sinistres avec client, nature, statut |
| `GET /clients?q=vural` | recherche par nom, référence, e-mail, téléphone, ville, SIREN — classée par pertinence |
| `GET /client/:id` | fiche complète : coordonnées, contrats avec compagnie, produit, prime, échéance |

## Garde-fous

- **Aucune route d'écriture.** Le serveur ne peut pas modifier le CRM, même en cas de bug côté client.
- Écoute sur `127.0.0.1` uniquement : pas d'accès depuis le réseau local.
- CORS limité à votre site GitHub Pages et au serveur local de test.
- La base est relue à chaque démarrage ; relancez le serveur après une modification dans le CRM.

## Vérifications

```bat
node outils\test.mjs
```

**11/11** sur la base réelle : volumes cohérents (563 clients, 798 contrats, 362 en cours), 6 tâches ouvertes dont la plus proche à 3 jours (SARL AZM), 111 échéances sous 60 jours, 3 sinistres, recherche, fiche, erreurs 404/400, en-tête CORS.

## Ce que ça débloque

L'assistant sur téléphone tourne dans une page web : il ne peut pas lire vos fichiers. Cette API lui donne, en une requête, la réponse à « combien de contrats MALJ ? », « quelles tâches cette semaine ? », « la fiche de M. Vural ». C'est le chaînon manquant entre le chat et vos données.

Il reste à l'appeler depuis l'application (une requête `fetch` au moment de la question) — c'est un changement à faire dans `assistant/index.html`.

## Recherche web

La route `GET /recherche?q=...&n=5` interroge Bing (puis DuckDuckGo, puis Wikipédia) et renvoie
`{query, source, date, results:[{title, url, snippet}]}`. Utilisée par le bouton 🌐 de l'assistant.
