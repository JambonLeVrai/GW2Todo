# GW2Todo - Architecture technique

## Schéma global

```
┌─────────────────────────────────────────────────────────────┐
│                        NAVIGATEUR WEB                           │
├─────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────┐  │
│  │   index.html     │    │   styles.css     │    │  main.js │  │
│  └─────────────────┘    └─────────────────┘    └─────────┘  │
│          │                   │                    │         │
│          ▼                   ▼                    ▼         │
│  ┌────────────────────────────────────────────────────────┐  │
│  │                    APPLICATION                           │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │  │
│  │  │   config    │  │    state    │  │    handlers     │  │  │
│  │  │   Manager   │  │   Manager   │  │                 │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────────┘  │  │
│  │          │              │                  │          │  │
│  │          ▼              ▼                  ▼          │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │   tasks     │  │    ui       │  │   utils     │  │  │
│  │  │   Manager   │  │   Manager   │  │  timeUtils  │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  └────────────────────────────────────────────────────────┘  │
│                        │  │  │                                   │
│                        ▼  ▼  ▼                                   │
│                 ┌─────────────────┐                            │
│                 │   LocalStorage   │                            │
│                 │   (Browser API) │                            │
│                 └─────────────────┘                            │
└─────────────────────────────────────────────────────────────┘
```

## Structure des fichiers

Structure actuelle implémentée :

```
GW2Todo/
├── index.html              # Point d'entrée unique - structure HTML complète
├── assets/
│   ├── css/
│   │   └── styles.css      # Styles principaux (800+ lignes)
│   │                       # Inclut : variables, reset, layout, cards, modal, editor
│   └── js/
│       ├── main.js         # Initialisation de l'application (100 lignes)
│       ├── config/
│       │   └── configManager.js    # Gestion TOML : parsing, validation, export (620 lignes)
│       ├── state/
│       │   └── stateManager.js     # État global, LocalStorage (127 lignes)
│       ├── tasks/
│       │   └── taskManager.js       # Logique des tâches : état, reset, actions (356 lignes)
│       ├── ui/
│       │   ├── uiManager.js         # Rendu UI : colonnes, cartes, timers (486 lignes)
│       │   └── configEditor.js      # Éditeur modal : tâches, générateur, export (684 lignes)
│       ├── utils/
│       │   └── timeUtils.js         # Calculs de temps : réinitialisations, timers (non séparé actuellement)
│       └── handlers/
│           ├── eventHandlers.js     # Événements DOM : clics, actions (148 lignes)
│           └── tabHandlers.js       # Changement d'onglet (38 lignes)
└── context/                # Documentation du projet (6 fichiers)
```

**Note** : Le code a été complètement restructuré depuis la version initiale. Le fichier `main.js` original (volumineux) a été séparé en modules fonctionnels distincts, chacun avec une responsabilité unique (Single Responsibility Principle).

**Anciens boutons retirés** :
- Les trois boutons engrenage, import/export dans le header ont été **supprimés**
- Remplacés par un **seul bouton engrenage** (⚙️) qui ouvre l'éditeur de configuration
- L'éditeur intègre maintenant toutes les fonctionnalités : édition, ajout/suppression, génération, export

## Modules détaillés

### 1. ConfigManager

**Responsabilités** :
- Charger la configuration depuis un fichier TOML
- Valider la configuration
- Fournir une configuration par défaut
- Exporter la configuration vers TOML
- Parser TOML (implémentation custom légère)

**Fichiers** : `assets/js/config/configManager.js`

**Exports principaux** :
```javascript
{
  loadDefaultConfig: () => Promise<Object>,
  loadConfigFromString: (tomlString) => Object,
  exportConfigToString: (config) => string,
  getTasksByFrequencyAndCategory: (config) => Object
}
```

---

### 2. StateManager

**Responsabilités** :
- Gérer l'état global de l'application
- Sauvegarder et charger l'état depuis LocalStorage
- Gérer la configuration des heures de réinitialisation
- Fournir des utilitaires (capitalizeFirstLetter)

**Fichiers** : `assets/js/state/stateManager.js`

**Exports principaux** :
```javascript
{
  state: Object,           // État global
  RESET_TIMES: Object,     // Configuration des heures de reset
  saveStateToLocalStorage: () => void,
  loadStateFromLocalStorage: () => Object|null,
  clearStateFromLocalStorage: () => void,
  capitalizeFirstLetter: (str) => string
}
```

---

### 3. TaskManager

**Responsabilités** :
- Gérer l'état des tâches (complétion, compteur)
- Vérifier et réinitialiser les tâches automatiquement
- Initialiser l'état des tâches à partir du DOM
- **Nettoyer les tâches orphelines** (qui n'existent plus dans la config)
- Gérer les actions sur les tâches (toggle, increment, decrement, reset, complete)

**Fichiers** : `assets/js/tasks/taskManager.js`

**Exports principaux** :
```javascript
{
  shouldResetTask: (task) => boolean,
  resetTaskIfNeeded: (taskId) => boolean,
  checkAndResetAllTasks: () => number,
  startResetChecker: () => void,
  stopResetChecker: () => void,
  cleanupOrphanTasks: () => void,  // NEW: Nettoie les tâches orphelines
  initializeTaskState: () => void,
  toggleTask: (taskId) => void,
  decrementTask: (taskId) => void,
  resetTask: (taskId) => void,
  completeTask: (taskId) => void,
  updateTaskUI: (taskId) => void,
  getTaskTitle: (taskId) => string
}
```

**cleanupOrphanTasks()** :
- Supprime de `state.tasks` toutes les tâches qui n'existent plus dans la configuration actuelle
- Appelée à l'initialisation pour éviter d'afficher des compteurs incorrects (ex: "0/7" pour weekly alors qu'il n'y a plus de tâches weekly)

---

### 4. UIManager

**Responsabilités** :
- Rendre l'interface utilisateur (colonnes, cartes)
- Mettre à jour l'UI des tâches
- Gérer les compteurs (onglets et colonnes)
- Gérer les timers de réinitialisation
- **Gérer les timers d'event sur les cartes**
- Cache des éléments DOM

**Fichiers** : `assets/js/ui/uiManager.js`

**Exports principaux** :
```javascript
{
  elements: Object,        // Cache des éléments DOM
  cacheElements: () => void,
  renderUI: () => void,
  renderColumns: (frequency, tasksByCategory, container) => void,
  createColumn: (category, tasks, frequency) => HTMLElement,
  createCard: (task, frequency) => HTMLElement,
  updateCardUI: (card, taskState) => void,
  updateTabCounts: () => void,
  updateColumnCounts: () => void,
  startTimers: () => void,
  updateResetTimers: () => void,
  updateAllEventTimers: () => void,    // NEW: Met à jour tous les timers d'event
  updateEventTimer: (card, task) => void, // NEW: Met à jour un timer d'event
  addProgressAnimationCSS: () => void
}
```

**Nouveautés timers d'event** :
- `createCard()` : Ajoute l'attribut `data-event-times` et un élément timer dans le body si la tâche a des event_times
- `updateAllEventTimers()` : Parcourt toutes les cartes avec event_times et met à jour leurs timers
- `updateEventTimer()` : Calcule et affiche le prochain event avec le format `Next: HH:MM in Xd HH:MM:SS` ou `Next: Day, HH:MM in Xd HH:MM:SS` si event_day est défini
- `startTimers()` : Appelle `updateAllEventTimers()` toutes les secondes
- `updateCardUI()` : Met aussi à jour le timer d'event si présent

---

### 5. ConfigEditor

**Responsabilités** :
- Fournir une interface modale pour éditer la configuration
- Permettre d'ajouter, modifier, supprimer des tâches
- Générer automatiquement les event times pour les tâches
- Exporter la configuration vers defaultConfig.toml
- Valider tous les champs d'heure au format 24h

**Fichiers** : `assets/js/ui/configEditor.js` (684 lignes)

**Exports principaux** :
```javascript
{
  openConfigEditor: () => void,        // Ouvre la modal d'édition
  closeConfigEditor: () => void,       // Ferme la modal
  setupEditorEventListeners: () => void // Configure les écouteurs DOM
}
```

**Fonctionnalités clés** :
- **Édition des tâches** : Daily et Weekly, avec tous les champs (title, description, category, max_count, waypoint, event_times, **event_day pour Weekly**)
- **Gestion des tâches** : Ajout avec valeurs par défaut, suppression avec confirmation visuelle, réindexation automatique
- **Paramètres globaux** : Configuration de `Daily.reset_time`, `Weekly.reset_day`, `Weekly.reset_time`
- **Sélecteur event_day** : **Nouveau** - Pour les tâches Weekly, possibilité de choisir un jour spécifique de la semaine
- **Générateur d'event times** :
  - Prend une **heure exemple** (ex: `04:20`) pour extraire les minutes
  - Prend un **intervalle** (ex: `02:00`)
  - Génère **tous les horaires de la journée** en conservant les minutes de l'exemple et en appliquant l'intervalle
  - Résultat : `00:20, 02:20, 04:20, 06:20, 08:20, 10:20, 12:20, 14:20, 16:20, 18:20, 20:20, 22:20`
  - **Format garanti** : Toujours en 24h (HH:MM), sans AM/PM
- **Validation des temps** : Tous les champs d'heure (reset_time, event_times, générateur) utilisent la validation automatique avec correction
- **Export** : Téléchargement direct du fichier `defaultConfig.toml` avec la configuration complète

**State de l'éditeur** :
- Gère `editorState.currentTab` pour naviguer entre Daily/Weekly/Settings
- Conserve les modifications en cours jusqu'à la sauvegarde
- Lit et applique les modifications avant chaque ajout de tâche (pour éviter le rollback)

---

### 6. TimeUtils

**Responsabilités** :
- Parser les heures au format HH:MM
- Calculer le temps restant jusqu'à une date
- Déterminer les dates de réinitialisation (prochaine et dernière)
- Formater le temps restant
- **Calculer le prochain event time** pour les tâches avec horaires récurrents

**Fichiers** : `assets/js/utils/timeUtils.js`

**Exports principaux** :
```javascript
{
  parseTime: (timeString) => Array<number>,
  getTimeUntil: (targetDate) => Object,
  getNextResetTime: (frequency, task) => Date,
  getLastResetTime: (frequency, task) => Date,
  formatTimeRemaining: (time) => string,
  formatLongTimeRemaining: (time) => string,
  getNextResetForFrequency: (frequency) => Date,
  getNextEventTime: (eventTimes, eventDay) => Object|null  // Calcule le prochain event
}
```

**Fonction getNextEventTime** :
- **Entrée** : Tableau d'heures au format HH:MM (ex: ["00:00", "08:00", "16:00"]), jour de la semaine optionnel (ex: "friday")
- **Sortie** : Objet `{nextTime: Date, timeString: string, dayName: string, timeUntil: Object}` ou null
- **Comportement** : Trouve le prochain événement et calcule le temps restant
- **Avec eventDay** : Ne considère que les événements qui tombent ce jour spécifique
- **Sans eventDay** : Considère les événements tous les jours (comportement original)

---

### 7. EventHandlers

**Responsabilités** :
- Configurer tous les écouteurs d'événements DOM
- Gérer les clics sur les cartes et boutons d'action
- Gérer le changement d'onglet
- Ouvrir l'éditeur de configuration

**Fichiers** : `assets/js/handlers/eventHandlers.js`

**Exports principaux** :
```javascript
{
  setupEventListeners: () => void,
  handleDocumentClick: (event) => void,
  handleCardClick: (event, card) => void,
  handleWaypointClick: (waypointBtn) => void,
  handleActionClick: (event, actionBtn) => void
}
```

---

### 8. TabHandlers

**Responsabilités** :
- Gérer le changement d'onglet (Daily/Weekly)
- Mettre à jour l'UI des onglets
- Sauvegarder l'onglet courant

**Fichiers** : `assets/js/handlers/tabHandlers.js`

**Exports principaux** :
```javascript
{
  switchTab: (tabId) => void
}
```

---

## Flux de données

```
┌─────────────┐     ┌─────────────┐     ┌─────────────────┐
│   TOML      │────▶│  Config     │     │                 │
│   Config    │     │  Manager    │     │                 │
└─────────────┘     └─────────────┘     │  Application    │
                                          │  Initialization  │
┌─────────────┐     ┌─────────────┐     │                 │
│  Local      │◀────│  State      │◀────│                 │
│  Storage    │     │  Manager    │     │                 │
└─────────────┘     └─────────────┘     ▼                 ▼
┌─────────────────────────────────────────────────────────────┐
│                        Task Manager                              │
│  - Gère l'état des tâches (complétion, compteur)           │
│  - Vérifie et réinitialise les tâches automatiquement      │
│  - Initialise l'état à partir du DOM                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                        UI Manager                               │
│  - Rend l'interface (colonnes, cartes)                        │
│  - Met à jour l'UI des tâches                                  │
│  - Gère les compteurs et timers                               │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌───────────────┐
                    │    Rendered    │
                    │     HTML      │
                    └───────────────┘
```

## Choix d'architecture

### Pourquoi pas de framework ?
- **Simplicité** : Pas besoin de build step, pas de dépendances
- **Portabilité** : Un seul fichier HTML peut suffire
- **Maintenabilité** : Le code est direct et compréhensible
- **Performance** : Pas de surcharge de framework

### Séparation des responsabilités
Chaque module a une responsabilité unique (Single Responsibility Principle) :
- **ConfigManager** : Configuration TOML
- **StateManager** : État global et persistance
- **TaskManager** : Logique métier des tâches
- **UIManager** : Rendu de l'interface
- **ConfigEditor** : Édition de la configuration
- **TimeUtils** : Utilitaires de temps
- **EventHandlers** : Gestion des événements
- **TabHandlers** : Changement d'onglet

### Communication entre modules
- **Import/Export ES6** : Modules natifs du navigateur
- **Pas de dépendances circulaires** : Hiérarchie claire
- **Fonctions pures** : Quand possible, pour faciliter les tests

### Gestion d'état
- **State centralisé** : L'état est géré dans `state/stateManager.js`
- **Persistance automatique** : Sauvegarde dans LocalStorage
- **Réinitialisation automatique** : Vérification périodique des tâches à réinitialiser

## Initialisation de l'application

```javascript
// main.js
import { loadDefaultConfig } from './config/configManager.js';
import { state, saveStateToLocalStorage, loadStateFromLocalStorage } from './state/stateManager.js';
import { cacheElements, renderUI, startTimers, addProgressAnimationCSS } from './ui/uiManager.js';
import { setupEventListeners } from './handlers/eventHandlers.js';
import { setupEditorEventListeners } from './ui/configEditor.js';
import { startResetChecker, initializeTaskState } from './tasks/taskManager.js';

// Initialisation
async function init() {
  cacheElements();
  setupEventListeners();
  setupEditorEventListeners();
  
  state.config = await loadDefaultConfig();
  renderUI();
  
  const savedState = loadStateFromLocalStorage();
  if (savedState) {
    state.tasks = savedState.tasks || {};
    state.currentTab = savedState.currentTab || 'daily';
  }
  
  initializeTaskState();
  startTimers();
  startResetChecker();
}

document.addEventListener('DOMContentLoaded', init);
```
