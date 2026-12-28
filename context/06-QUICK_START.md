# GW2Todo - Guide de démarrage rapide

## Pour commencer immédiatement

Ce dossier contient toute la documentation nécessaire pour développer l'application GW2Todo. Voici comment l'utiliser efficacement avec Mistral Vibe.

---

## Structure du dossier de contexte

```
context/
├── 00-OVERVIEW.md              # Vue d'ensemble du projet + historique des versions
├── 01-REQUIREMENTS.md           # Spécifications fonctionnelles détaillées
├── 02-ARCHITECTURE.md           # Architecture technique et structure des fichiers
├── 03-DESIGN_GUIDELINES.md      # Guidelines de design (UI/UX, couleurs, typographie)
├── 04-DEVELOPMENT_GUIDELINES.md # Bonnes pratiques de développement
├── 05-TECHNICAL_DETAILS.md      # Détails techniques (TOML, LocalStorage, dates)
└── 06-QUICK_START.md            # Ce fichier - Guide de démarrage
```

**Nouveautés documentées** :
- Version 3.0 : Event Day pour les tâches weekly (jour spécifique + heure)
- Version 2.0 : Architecture modulaire, éditeur de configuration intégré, générateur d'event times
- Retrait des anciens boutons import/export au profit d'un éditeur unifié
- Format 24h pour tous les champs d'heure

---

## Étapes pour démarrer le développement

### Étape 1 : Lire la documentation dans l'ordre

1. **00-OVERVIEW.md** → Comprendre le projet, ses objectifs, philosophie + historique des versions
2. **01-REQUIREMENTS.md** → Connaître les fonctionnalités **implémentées** (TOML, gestion des tâches, etc.)
3. **02-ARCHITECTURE.md** → Comprendre la structure technique **actuelle** (modules ES6)
4. **03-DESIGN_GUIDELINES.md** → Connaître l'UI/UX actuelle (header simplifié, éditeur modal)
5. **04-DEVELOPMENT_GUIDELINES.md** → Apprendre les conventions de code
6. **05-TECHNICAL_DETAILS.md** → Comprendre les implémentations spécifiques (TOML, dates)

### Étape 2 : Créer la structure de base

```bash
# Créer la structure de fichiers
mkdir -p GW2Todo/assets/css
mkdir -p GW2Todo/assets/js/config
mkdir -p GW2Todo/assets/js/tasks
mkdir -p GW2Todo/assets/js/storage
mkdir -p GW2Todo/assets/js/ui
mkdir -p GW2Todo/assets/js/utils
```

### Étape 3 : Implémenter par modules (ordre recommandé)

1. **Utils** (ne dépend de rien)
   - `assets/js/utils/dateUtils.js`
   - `assets/js/utils/domUtils.js`

2. **Config** (dépend de utils)
   - `assets/js/config/configManager.js`
   - `assets/js/config/defaultConfig.toml`

3. **Storage** (ne dépend de rien)
   - `assets/js/storage/storageManager.js`

4. **Tasks** (dépend de utils, storage)
   - `assets/js/tasks/taskModel.js`
   - `assets/js/tasks/taskManager.js`

5. **UI** (dépend de tout le reste)
   - `assets/js/ui/filters.js`
   - `assets/js/ui/sorter.js`
   - `assets/js/ui/taskRenderer.js`
   - `assets/js/ui/uiController.js`

6. **Main** (point d'entrée)
   - `assets/js/main.js`
   - `index.html`
   - `assets/css/styles.css`

---

## Commandes Vibe pour développer

### Créer un fichier avec documentation

```
Prompt pour Vibe :
"Crée le fichier assets/js/utils/dateUtils.js avec :
1. Un en-tête de module JSDoc
2. La constante DAYS comme dans 05-TECHNICAL_DETAILS.md
3. Les fonctions getNextResetTime, getNextDailyReset, getNextWeeklyReset, parseTime
4. Les fonctions isTaskOverdue et isTaskDueToday
5. La fonction getPreviousResetTime (private)
6. Toute fonction doit être documentée avec JSDoc complet
7. Respecter les conventions de 04-DEVELOPMENT_GUIDELINES.md"
```

### Créer le HTML de base

```
Prompt pour Vibe :
"Crée index.html avec :
1. Structure HTML5 sémantique
2. Le titre 'GW2Todo - Todolist pour Guild Wars 2'
3. Un header avec le logo GW2Todo et les boutons d'action (paramètres, import, export)
4. Une section controls avec les filtres et le sélecteur de tri
5. Une section pour la barre de progression
6. Une section task-grid pour les cartes de tâches
7. Un aside pour les statistiques
8. Les modals pour import/export/notes
9. Le script main.js en type=module
10. Respecter la structure HTML de 03-DESIGN_GUIDELINES.md"
```

### Créer le CSS

```
Prompt pour Vibe :
"Crée assets/css/styles.css avec :
1. Les variables CSS pour la palette de couleurs de 03-DESIGN_GUIDELINES.md
2. Le système de spacing en variables CSS
3. Le reset de base
4. Les styles pour le header
5. Les styles pour les cartes de tâches selon leur état (normal, complétée, en retard, due aujourd'hui)
6. Les styles pour les boutons
7. Les styles pour les modals
8. Les media queries pour le responsive design
9. Les animations (pulse pour en retard, checkmark pour complétion)
10. Respecter BEM pour le nommage des classes"
```

---

## Exemple de session de développement

### Session 1 : Module dateUtils

```
Toi : "Crée le fichier assets/js/utils/dateUtils.js selon les spécifications dans 05-TECHNICAL_DETAILS.md"

Vibe :
- Lit 05-TECHNICAL_DETAILS.md section 3
- Lit 04-DEVELOPMENT_GUIDELINES.md pour les conventions
- Crée le fichier avec toute la documentation JSDoc
- Respecte le format exact du code dans les exemples
```

### Session 2 : Configuration par défaut

```
Toi : "Crée le fichier assets/js/config/defaultConfig.toml avec les tâches par défaut de 05-TECHNICAL_DETAILS.md section 5"

Vibe :
- Copie le contenu TOML exact
- Ajoute un commentaire en haut expliquant que c'est la config par défaut
```

### Session 3 : ConfigManager

```
Toi : "Crée assets/js/config/configManager.js avec :
- loadConfig(tomlString) qui parse et valide
- getDefaultConfig() qui retourne la config par défaut
- validateConfig(config) qui valide selon 05-TECHNICAL_DETAILS.md
- exportConfig(config) qui retourne une string TOML
Utilise le parseur toml-js depuis CDN comme montré dans 05-TECHNICAL_DETAILS.md"
```

---

## Raccourcis pour Vibe

### Pour les fonctions
- **Toujours inclure** : `@param`, `@returns`, `@throws` (si applicable), `@example`
- **Format** : Utiliser le style de documentation de 04-DEVELOPMENT_GUIDELINES.md
- **Longueur** : Maximum 30 lignes par fonction

### Pour le CSS
- **Variables** : Toujours utiliser des variables CSS pour les couleurs et spacing
- **BEM** : Utiliser la convention BEM pour les classes
- **Commentaires** : Diviser en sections logiques

### Pour le HTML
- **Sémantique** : Utiliser les bonnes balises (`<button>`, `<nav>`, `<main>`, `<article>`, etc.)
- **Accessibilité** : Toujours inclure `aria-label`, `alt`, etc.
- **Structure** : Suivre l'exemple dans 03-DESIGN_GUIDELINES.md

---

## Checklist pour valider un module

Avant de passer au module suivant, vérifiez :

- [ ] Toutes les fonctions ont un JSDoc complet
- [ ] Les noms suivent les conventions (camelCase, PascalCase, etc.)
- [ ] Aucune fonction ne dépasse 30 lignes
- [ ] Les erreurs sont correctement gérées
- [ ] Le code passe le linting (si ESLint est configuré)
- [ ] Le module est testable indépendamment
- [ ] Les dépendances sont clairement documentées

---

## Order de développement recommandé

### MVP (Minimum Viable Product)

1. **dateUtils.js** - Gestion des dates
2. **domUtils.js** - Utilitaires DOM
3. **storageManager.js** - Persistance
4. **defaultConfig.toml** - Configuration par défaut
5. **configManager.js** - Gestion de la config
6. **taskModel.js** - Modèle de données Task
7. **taskManager.js** - Logique métier
8. **filters.js + sorter.js** - Filtrage et tri
9. **taskRenderer.js** - Rendu des tâches
10. **uiController.js** - Contrôleur UI
11. **main.js** - Initialisation
12. **index.html** - Structure HTML
13. **styles.css** - Styles CSS

### Améliorations

14. Import/Export de configuration
15. Import/Export de l'état
16. Statistiques avancées
17. Streaks (série de jours)
18. Thème sombre/clair

---

## Astuces pour Vibe

### Pour de meilleurs résultats

1. **Soyez spécifique** : "Crée la fonction X avec les paramètres Y qui fait Z"
2. **Referencez les fichiers de contexte** : "Comme décrit dans 02-ARCHITECTURE.md section..."
3. **Demandez des sous-parties** : Plutôt que "créer tout le module", demandez "créer la fonction A", puis "créer la fonction B"
4. **Validez chaque étape** : Vérifiez que le code généré correspond à vos attentes avant de passer à la suite

### Exemple de prompt efficace

```
"Crée la fonction getNextResetTime dans assets/js/utils/dateUtils.js.

Requirements :
- Signature : export function getNextResetTime(task)
- Paramètres : task avec {frequency, reset_time, reset_day}
- Retour : Date de la prochaine réinitialisation
- Utilise les fonctions privées getNextDailyReset et getNextWeeklyReset
- Doit gérer les tâches daily et weekly
- Default : daily à minuit si frequency non reconnue
- Documentation JSDoc complète avec @param, @returns, @example
- Respecter le code exact de 05-TECHNICAL_DETAILS.md section 3

Note : Ne crée pas les autres fonctions pour l'instant, juste getNextResetTime."
```

### Exemple de prompt moins efficace

```
"Fais moi dateUtils.js"
```

---

## Dépendances externes

### TOML Parser (si vous choisissez de l'utiliser)

```javascript
// Dans votre code
import { parse } from 'https://cdn.jsdelivr.net/npm/toml@0.5.0/+esm';
import { stringify } from 'https://cdn.jsdelivr.net/npm/@iarna/toml@2.2.5/+esm';
```

**Alternative** : Utiliser le parseur minimal custom de 05-TECHNICAL_DETAILS.md

### Framework CSS (optionnel)

```html
<!-- PicoCSS -->
<link rel="stylesheet" href="https://unpkg.com/@picocss/pico@latest/css/pico.min.css">
```

---

## Testing rapide

### Lanceur unique (recommandé) : double-clic sur `GW2Todo.bat`
À la racine du projet, **double-cliquez sur `GW2Todo.bat`** : il reconstruit le bundle standalone puis ouvre la page dans votre navigateur par défaut. Aucun serveur requis, toujours à jour.

### Mode standalone manuel (sans serveur, file://)
Les modules ES sont bloqués en `file://` (CORS, origin `null`), donc on génère un bundle unique en **script classique**, que `file://` sait charger :

```bash
cd C:\Dev\GW2Todo
node tools/build-standalone.mjs
```

Puis **double-clic sur `index-standalone.html`** — aucun serveur requis.
- Génère `assets/js/bundle.js` + `index-standalone.html` (gitignorés, artefacts de build)
- La config TOML est embarquée en fallback (le `fetch` de `defaultConfig.toml` échoue en `file://`, `getDefaultConfig()` retombe sur la config hardcodée)
- À relancer après chaque modification des fichiers dans `assets/js/`

### ⚠ file:// vs http://localhost : deux origines localStorage différentes
`localStorage` est cloisonné par origine : l'état (progression des tâches) enregistré en `http://localhost:8000` n'est PAS visible en `file://` (et inversement). Idem pour la config : en `file://`, le `fetch` de `defaultConfig.toml` est bloqué, mais le build standalone **embarque le vrai `defaultConfig.toml`** dans `index-standalone.html` (`window.GW2TODO_EMBEDDED_CONFIG_TOML`), donc la config est correcte.

**Pour migrer ta progression** (une fois) : ouvrir `http://localhost:8000` → ⚙️ → onglet « Global Settings » → **Export state (JSON)** ; puis ouvrir via `GW2Todo.bat` (file://) → ⚙️ → « Global Settings » → **Import state (JSON)** avec le fichier exporté.

Après chaque édition de la config dans l'éditeur (« Save & Export to defaultConfig.toml »), remplace `assets/js/config/defaultConfig.toml` par le fichier téléchargé : le prochain `GW2Todo.bat` ré-embarquera la nouvelle config.

### Suggestions automatiques (clé API GW2)
L'onglet **Suggestions** croise votre inventaire GW2 (via l'API officielle) avec les timers d'events de la config pour proposer quoi faire en priorité :

1. Créez une clé API sur https://account.arena.net/applications avec les permissions **`account`**, **`wallet`**, **`characters`**, **`inventories`** (les 4 sont nécessaires — `wallet` sert à lire Ley Line Crystal / Airship Part).
2. ⚙️ → onglet **Global Settings** → collez la clé → « Enregistrer la clé » (stockée en localStorage uniquement) → « Tester la clé » pour valider.
3. Ouvrez l'onglet **Suggestions** → « Refresh » (auto-refresh toutes les 60 s quand l'onglet est visible).

Règles implémentées (seuils de monnaies, `assets/js/suggestions/suggestionEngine.js`) :
- **P1** : Drakkar et Hammerhart Rumble quand l'event est up (±5 min), sans condition de monnaie.
- **P2** : meta imminente (±5 min) dont la monnaie est sous le seuil — writs EoD (100) → Aetherblade Assault / Kaineng Blackout / Aspenwood + Gang War / Battle for the Jade Sea ; Curious Mursaat Remnants (100, material) → A Titanic Voyage ; Static Charge (1000, **wallet id 72**) → Unlocking the Wizard's Tower ; Pinch of Stardust (1000, **wallet id 73**) → Defense of Amnytas. Si aucune meta n'est imminente, les zones Janthir (matériaux curious < 100) passent P2.
- **P3** : activités « solo » en dessous du seuil quand une meta est imminente — zones Janthir (matériaux « curious » < 100 : Curious Lowland Honeycomb 103038 → Lowland Shore, Curious Mursaat Currency 102494 → Janthir Syntri, Curious Mursaat Ruin Shard 104331 → Mistburned Barrens), **Inner Nayos** (Calcified Gasp < 1000, wallet id 75) et **Rifts** (Fine Rift Essence < 4000, wallet id 78). Sans meta imminente, elles passent P2.
- **P4** : metas dont la monnaie manque mais event pas imminente (à prévoir, avec prochain horaire).
- **P5** : **Airship Part** (< 1000, wallet id 19, Verdant Brink — events en boucle, pas de meta timer).

⏰ **Fuseau horaire** : les `event_times` de la config sont interprétés en **UTC** (fuseau des event timers GW2), pas en heure locale — c'est corrigé dans `timeUtils.getNextEventTime` (cartes) et `suggestionEngine.getEventWindow` (suggestions). Les heures de reset daily/weekly restent en heure locale.

L'inventaire est lu depuis le **material storage** (`/account/materials` : writs, remnants, curious…), le **wallet** (`/account/wallet` : Aurillium 22, Ley Line Crystal 20, Airship Part 19, Calcified Gasp 75, Static Charge 72, Stardust 73, Fine Rift Essence 78…), l'inventaire partagé, la banque et les sacs des personnages. Le cache inventaire est **persisté en localStorage** (`gw2todo_inventory_cache`) : on affiche toujours les dernières valeurs connues immédiatement, et l'API GW2 n'est re-querçue en background que si le cache a plus de 30 min (le message « Chargement… » n'apparaît qu'au tout premier chargement, s'il n'y a aucun cache). Le recalcul des timers se fait chaque minute depuis le cache.
- **HoT** (seuil 1000, monnaies **wallet**) : Lump of Aurillium (id 22) → Battle in Tarir ; Ley Line Crystal (id 20) → Chak Gerent. Airship Part (id 19) en P5.

Note : Ley Line Crystal et Airship Part sont des monnaies du **wallet** (`/v2/account/wallet`, scope `wallet` ajouté), pas des items d'inventaire — l'app lit donc aussi le wallet.

L'API est appelée avec `?access_token=` (l'API GW2 renvoie `Access-Control-Allow-Origin: *`), donc ça fonctionne aussi en `file://`. L'inventaire lu = inventaire partagé + banque + sacs de tous les personnages.

### Avec serveur local (développement)
L'application utilise des modules ES (`<script type="module">` + `import`), que les navigateurs **bloquent en `file://`** (erreur CORS, origin `null`). Il faut donc toujours la servir en HTTP :

```bash
# Depuis la racine du projet (C:\Dev\GW2Todo)
cd C:\Dev\GW2Todo
python -m http.server 8000
```

Puis ouvrir **http://localhost:8000** dans le navigateur.

### Alternative : Live Server (VS Code)
Clic droit sur `index.html` → « Open with Live Server » (sert automatiquement en HTTP sur un port local).

---

## Résolution des problèmes courants

### Problème : Les modules ES ne se chargent pas
Erreur typique en ouvrant `index.html` directement (double-clic, `file://`) :
```
Access to script at 'file:///C:/Dev/GW2Todo/assets/js/main.js' from origin 'null'
has been blocked by CORS policy: Cross origin requests are only supported for
protocol schemes: http, https, ...
```
**Solution** : ouvrir `index-standalone.html` (build `node tools/build-standalone.mjs`, voir ci-dessus) qui fonctionne en `file://`, OU lancer un serveur local (`python -m http.server 8000`) et ouvrir `http://localhost:8000`. Les modules ES exigent une origine HTTP(S).
- En mode serveur, vérifier que les `.js` sont servis avec le bon MIME type (`application/javascript`)
- Ne pas lancer Chrome avec `--allow-file-access-from-files` (contournement non sécurisé)

### Problème : LocalStorage ne sauvegarde pas
**Solution** :
- Vérifier qu'il n'y a pas d'erreurs dans la console
- Vérifier que le code est bien exécuté (pas d'erreur avant)
- Tester avec `localStorage.setItem('test', 'value')` dans la console

### Problème : Le parseur TOML ne fonctionne pas
**Solution** :
- Vérifier l'URL du CDN
- Vérifier que le fichier est bien en TOML valide
- Utiliser le parseur custom minimal comme fallback

---

## Ressources utiles

- **TOML** : https://toml.io/
- **LocalStorage** : https://developer.mozilla.org/fr/docs/Web/API/Window/localStorage
- **ES Modules** : https://developer.mozilla.org/fr/docs/Web/JavaScript/Guide/Modules
- **JSDoc** : https://jsdoc.app/
- **Picocss** : https://picocss.com/
- **BEM** : https://getbem.com/

---

## Questions fréquentes

**Q : Puis-je utiliser un autre framework CSS ?**
R : Oui, mais PicoCSS est recommandé pour son équilibre simplicité/design. Vous pouvez aussi faire du CSS custom.

**Q : Puis-je ajouter des dépendances npm ?**
R : Évitez si possible. L'objectif est zéro dépendance pour la simplicité.

**Q : Comment gérer les icônes ?**
R : Utilisez des emoji (recommandé) ou des SVG custom. Voir 03-DESIGN_GUIDELINES.md.

**Q : Comment tester l'application ?**
R : Ouvrez index.html dans un navigateur. Pour les tests unitaires, voir 04-DEVELOPMENT_GUIDELINES.md.

**Q : Où stocker les images ?**
R : Dans `assets/images/` si nécessaire. Mais les emoji devraient suffire.

**Q : Comment gérer plusieurs thèmes ?**
R : Utilisez des variables CSS et changez-les dynamiquement. Voir 03-DESIGN_GUIDELINES.md.

---

## Prochaines étapes après le MVP

Une fois que vous avez implémenté le MVP (toutes les fonctionnalités de base) :

1. **Tester** sur différents navigateurs
2. **Valider** toutes les fonctionnalités
3. **Optimiser** le code si nécessaire
4. **Ajouter** les fonctionnalités avancées (V2, V3)
5. **Documenter** le projet final

---

## Bon développement !

Avec ces fichiers de contexte et ces guidelines, vous avez tout ce qu'il faut pour développer GW2Todo de manière structurée et maintenable. N'hésitez pas à vous référer aux fichiers du dossier `context/` à tout moment pendant le développement.
