# Assistant IA GPC — chatbot multi-IA (PWA + APK) et CRM GPC

## Ce que contient le dépôt

| Chemin | Rôle |
|---|---|
| `www/index.html` | **CRM GPC** (tableau de bord, clients, contrats, sinistres, tâches, import/export) |
| `www/crm/index.html` | CRM GPC (version complète, avec pièces de conformité) |
| `www/assistant/index.html` | **Assistant IA** — le chatbot (un seul fichier) |
| `capacitor.config.json` / `package.json` | empaquetage APK via Capacitor |
| `.github/workflows/build-apk.yml` | compilation automatique de l'APK |
| `.github/workflows/pages.yml` | publication GitHub Pages (`www/`) |
| `outils/` | serveur d'outils local (CRM + recherche web), sans dépendance |

**En ligne** : https://misterozg-wq.github.io/assistant-ia/assistant/
**CRM** : https://misterozg-wq.github.io/assistant-ia/

## L'assistant en ligne

Ouvrir l'adresse ci-dessus (ou l'installer comme PWA : Chrome → « Installer »), puis
⚙ Réglages → saisir la clé **DeepSeek**.

| Fonction | Détail |
|---|---|
| 🤖 Modèles | **DeepSeek (flash)** par défaut ; **DeepSeek Pro (v4-pro)** en second fournisseur (même clé) |
| 🌐 Recherche web | bouton — serveur d'outils local `http://127.0.0.1:8770` |
| 📧 Boîte Gmail | bouton — serveur e-mail local `http://127.0.0.1:8000` (lecture des derniers messages non lus) |
| 📇 Contexte CRM | bouton — chiffres et clients réels du CRM (serveur d'outils, port 8770) |
| 🔒 Verrou données clients | seul DeepSeek répond |
| 📊 Fichiers | PDF, Word, texte, images et **classeurs Excel (xlsx, xls, ods)** |
| 🧠 Mémoire | l'assistant retient ce qu'on lui dit (`[MÉMO: …]`) et sait oublier (`[OUBLI: …]`) |
| ✉️ Envoi | bouton ✉️ sur chaque réponse : ouvre un brouillon Gmail pré-rempli |
| 🎤 Voix, 8 langues | reconnaissance et lecture vocales |

### Les deux serveurs locaux

L'assistant en ligne ne peut pas lire votre PC directement (CORS) : ces deux serveurs, lancés sur le poste,
exposent les données en lecture seule, avec CORS autorisé pour `https://misterozg-wq.github.io`.

```powershell
node outils\serveur.mjs                                  # port 8770 : /stats /clients /taches /recherche …
python -m uvicorn server:app --port 8000                 # dans mail\serveur : /emails /draft /send
```

## Obtenir l'APK — méthode simple (sans rien installer)

1. Onglet **Actions** → le workflow « Build APK » se lance (sinon : « Run workflow »).
2. Après ~5 min, ouvrir l'exécution terminée → section **Artifacts** → télécharger `assistant-ia-apk`.
3. Copier `app-debug.apk` sur le téléphone et l'installer (autoriser « sources inconnues »).

## Méthode locale (PC avec Node.js 20+ et Android Studio)

```
npm install
npx cap add android
npm run apk
```
APK produit : `android/app/build/outputs/apk/debug/app-debug.apk`

## Fournisseurs

| IA | Gratuit ? | Clé |
|---|---|---|
| **DeepSeek** (flash / Pro) | non | platform.deepseek.com/api_keys |
| OpenRouter (modèles gratuits, auto) | Oui | openrouter.ai/keys |
| LLM7.io | Oui, fonctionne sans clé | facultative : token.llm7.io |
| Pollinations | Oui, fonctionne sans clé | facultative : enter.pollinations.ai |
| Cohere | Oui, 1000 messages/mois | dashboard.cohere.com |
| NVIDIA NIM | Oui (vérification SMS) | build.nvidia.com |

Bascule : en cas de quota atteint (429), crédit épuisé (402), clé refusée, panne ou erreur réseau, l'app
passe à l'IA suivante et met la précédente en pause (15 min pour un quota, 6 h pour un crédit épuisé).
