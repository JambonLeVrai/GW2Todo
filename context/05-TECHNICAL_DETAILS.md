# GW2Todo - Détails techniques

## Choix technologiques justifiés

---

## 1. Format de configuration : TOML

### Pourquoi TOML ?

| Critère | TOML | JSON | YAML |
|---------|------|------|------|
| Lisibilité humaine | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐⭐ |
| Simplicité | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| Commentaires | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐⭐⭐ |
| Typage fort | ⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ |
| Support natif navigateur | ❌ | ⭐⭐⭐⭐⭐ | ❌ |
| Taille du parseur | ~10KB | 0 | ~50KB |

**Avantages TOML** :
- Syntaxe claire et lisible pour les humains
- Support des commentaires (utile pour documenter la config)
- Typage fort (strings, numbers, booleans, dates)
- Structure claire avec les tables et tableaux de tables

**Inconvénients TOML** :
- Nécessite un parseur externe (pas natif dans les navigateurs)

### Parseurs TOML disponibles

#### Option 1 : toml-js (Recommandé)
```javascript
// Via CDN
import { parse } from 'https://cdn.jsdelivr.net/npm/toml@0.5.0/+esm';

// Parsing
const config = parse(tomlString);

// Stringify (nécessite toml-js pour l'instant)
import { stringify } from 'https://cdn.jsdelivr.net/npm/@iarna/toml@2.2.5/+esm';
const tomlString = stringify(config);
```

**Taille** : ~10KB (minifié + gzippé)
**Avantages** : Implémentation complète, bien testé

#### Option 2 : Parseur custom minimal
Si on veut éviter la dépendance externe, on peut implémenter un parseur minimal pour notre cas d'usage spécifique (seulement les fonctionnalités dont on a besoin) :

```javascript
/**
 * Parseur TOML minimal pour GW2Todo
 * Supporte seulement :
 * - [[tasks]]
 * - clés simples (string, number, boolean)
 * - commentaires
 */
export function parseMinimalToml(tomlString) {
  const result = { tasks: [] };
  const lines = tomlString.split('\n');
  let currentTask = null;
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Ignorer les lignes vides et commentaires
    if (!trimmed || trimmed.startsWith('#')) continue;
    
    // Détection d'une nouvelle tâche
    if (trimmed === '[[tasks]]') {
      currentTask = {};
      result.tasks.push(currentTask);
      continue;
    }
    
    // Parsing des propriétés
    if (currentTask) {
      const match = trimmed.match(/^(\w+)\s*=\s*(.+)$/);
      if (match) {
        const key = match[1];
        let value = match[2].trim();
        
        // Supprimer les quotes pour les strings
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.slice(1, -1);
        } else if (value.startsWith("'") && value.endsWith("'")) {
          value = value.slice(1, -1);
        } else if (value === 'true') {
          value = true;
        } else if (value === 'false') {
          value = false;
        } else if (!isNaN(value)) {
          value = Number(value);
        }
        
        currentTask[key] = value;
      }
    }
  }
  
  return result;
}
```

**Avantages** : Zéro dépendance, ~2KB de code
**Inconvénients** : Ne supporte pas toute la syntaxe TOML

---

## 2. Persistance : LocalStorage

### Pourquoi LocalStorage ?

| Critère | LocalStorage | SessionStorage | IndexedDB | Cookies |
|---------|--------------|----------------|-----------|---------|
| Persistance | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐⭐⭐⭐ | ⭐⭐ |
| Simplicité | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐ | ⭐⭐⭐ |
| Taille | ~5MB | ~5MB | ~50MB+ | ~4KB |
| Sync entre onglets | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| Accessible en JS | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

### Implémentation LocalStorage

```javascript
// storageManager.js
const STORAGE_KEY = 'GW2TODO_V1';
const STORAGE_VERSION = '1.0';

/**
 * Sauvegarde l'état dans LocalStorage
 * @param {Object} state - L'état à sauvegarder
 */
export function saveState(state) {
  try {
    const data = {
      version: STORAGE_VERSION,
      timestamp: new Date().toISOString(),
      ...state
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Échec de la sauvegarde dans LocalStorage:', error);
    // Gérer le cas où LocalStorage est plein
    if (error.name === 'QuotaExceededError') {
      // Nettoyer les anciennes données
      cleanupOldData();
      // Réessayer
      saveState(state);
    }
  }
}

/**
 * Charge l'état depuis LocalStorage
 * @returns {Object|null} L'état chargé, ou null si non existant/invalide
 */
export function loadState() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;
    
    const parsed = JSON.parse(data);
    
    // Vérifier la version
    if (parsed.version !== STORAGE_VERSION) {
      // Migration si nécessaire
      return migrateState(parsed);
    }
    
    return parsed;
  } catch (error) {
    console.error('Échec du chargement depuis LocalStorage:', error);
    return null;
  }
}

/**
 * Nettoie LocalStorage
 */
export function clearState() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Nettoie toutes les données GW2Todo (pour libérér de l'espace)
 */
function cleanupOldData() {
  // Garder seulement la dernière version
  Object.keys(localStorage).forEach(key => {
    if (key.startsWith('GW2TODO_')) {
      if (key !== STORAGE_KEY) {
        localStorage.removeItem(key);
      }
    }
  });
}

/**
 * Migration des anciennes versions
 * @param {Object} oldState - L'ancien état
 * @returns {Object} L'état migré
 */
function migrateState(oldState) {
  // Exemple de migration de V0 à V1
  if (oldState.version === '0.1') {
    return {
      ...oldState,
      version: STORAGE_VERSION,
      tasks: Object.entries(oldState.tasks || {}).reduce((acc, [id, state]) => {
        acc[id] = {
          ...state,
          notes: state.notes || ''
        };
        return acc;
      }, {})
    };
  }
  
  // Version non reconnue, retourner null pour utiliser les défauts
  return null;
}
```

### Structure des données stockées

```javascript
{
  "version": "1.0",
  "timestamp": "2026-07-07T10:30:00.000Z",
  "tasks": {
    "daily_fractals": {
      "isCompleted": true,
      "lastCompleted": "2026-07-07T08:00:00.000Z",
      "completionCount": 42,
      "notes": "Fait avec le groupe ABC"
    },
    "weekly_raid": {
      "isCompleted": false,
      "lastCompleted": "2026-06-30T10:00:00.000Z",
      "completionCount": 12,
      "notes": ""
    }
  },
  "stats": {
    "dailyStreak": 14,
    "weeklyStreak": 5,
    "totalCompleted": 546
  },
  "preferences": {
    "filter": "all",
    "sort": "priority",
    "sortAscending": false
  }
}
```

### Limites et solutions

**Problème : Limite de 5MB par origine**
- **Solution** : 
  - Compresser les données avant stockage (JSON.stringify + compression)
  - Limiter l'historique (garder seulement les dernières données)
  - Nettoyer les anciennes clés

**Problème : Synchronisation entre onglets**
- **Solution** : Écouter les événements `storage` :

```javascript
// Dans main.js
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) {
    // Recharger l'état depuis LocalStorage
    const state = loadState();
    if (state) {
      taskManager.restoreState(state);
      uiController.refresh();
    }
  }
});
```

---

## 3. Gestion des dates et réinitialisations

### Calcul des réinitialisations

```javascript
// dateUtils.js
/**
 * Jours de la semaine
 */
export const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Retourne la date de la prochaine réinitialisation pour une tâche
 * 
 * @param {Object} task - Configuration de la tâche
 * @param {string} task.frequency - 'daily' ou 'weekly'
 * @param {string} [task.reset_time='00:00'] - Heure de réinitialisation
 * @param {string} [task.reset_day='monday'] - Jour de réinitialisation pour weekly
 * @returns {Date} Date de la prochaine réinitialisation
 */
export function getNextResetTime(task) {
  const now = new Date();
  const { frequency, reset_time = '00:00', reset_day = 'monday' } = task;
  
  if (frequency === 'daily') {
    return getNextDailyReset(now, reset_time);
  }
  
  if (frequency === 'weekly') {
    return getNextWeeklyReset(now, reset_time, reset_day);
  }
  
  // Default : daily à minuit
  return getNextDailyReset(now, '00:00');
}

/**
 * Calcule la prochaine réinitialisation quotidienne
 * @private
 */
function getNextDailyReset(now, resetTime) {
  const [hours, minutes] = parseTime(resetTime);
  const resetDate = new Date(now);
  
  resetDate.setHours(hours, minutes, 0, 0);
  
  // Si on a déjà passé l'heure de réinitialisation aujourd'hui
  if (resetDate <= now) {
    resetDate.setDate(resetDate.getDate() + 1);
  }
  
  return resetDate;
}

/**
 * Calcule la prochaine réinitialisation hebdomadaire
 * @private
 */
function getNextWeeklyReset(now, resetTime, resetDay) {
  const [hours, minutes] = parseTime(resetTime);
  const targetDayIndex = DAYS.indexOf(resetDay);
  
  const resetDate = new Date(now);
  resetDate.setHours(hours, minutes, 0, 0);
  
  const currentDayIndex = resetDate.getDay();
  
  // Calculer le nombre de jours jusqu'au prochain jour cible
  let daysToAdd = (targetDayIndex - currentDayIndex + 7) % 7;
  
  // Si on est déjà passé l'heure le jour cible
  if (daysToAdd === 0 && resetDate < now) {
    daysToAdd = 7;
  }
  
  resetDate.setDate(resetDate.getDate() + daysToAdd);
  
  return resetDate;
}

/**
 * Parse une chaîne HH:MM en [hours, minutes]
 * @private
 * @param {string} timeString - Chaîne au format HH:MM
 * @returns {[number, number]} Tableau [heures, minutes]
 */
function parseTime(timeString) {
  const [hours, minutes] = timeString.split(':').map(Number);
  return [hours, minutes || 0];
}

/**
 * Vérifie si une tâche est en retard
 * 
 * @param {Object} task - Configuration de la tâche
 * @param {Object} state - État de la tâche
 * @returns {boolean} Vrai si la tâche est en retard
 */
export function isTaskOverdue(task, state) {
  if (!state || state.isCompleted) return false;
  
  const nextReset = getNextResetTime(task);
  const lastCompleted = state.lastCompleted ? new Date(state.lastCompleted) : null;
  
  // Si jamais complétée, elle est en retard
  if (!lastCompleted) return true;
  
  // Si la date de complétion est avant la dernière réinitialisation
  return lastCompleted < getPreviousResetTime(task, nextReset);
}

/**
 * Retourne la date de la dernière réinitialisation
 * @private
 */
function getPreviousResetTime(task, nextReset) {
  const previousReset = new Date(nextReset);
  
  if (task.frequency === 'daily') {
    previousReset.setDate(previousReset.getDate() - 1);
  } else {
    previousReset.setDate(previousReset.getDate() - 7);
  }
  
  return previousReset;
}

/**
 * Vérifie si une tâche est due aujourd'hui
 * 
 * @param {Object} task - Configuration de la tâche
 * @param {Object} state - État de la tâche
 * @returns {boolean} Vrai si la tâche doit être faite aujourd'hui
 */
export function isTaskDueToday(task, state) {
  if (state && state.isCompleted) return false;
  
  const nextReset = getNextResetTime(task);
  const now = new Date();
  
  // Comparer les dates (sans les heures)
  return (
    nextReset.getFullYear() === now.getFullYear() &&
    nextReset.getMonth() === now.getMonth() &&
    nextReset.getDate() === now.getDate()
  );
}
```

---

## 4. Format TOML complet pour GW2Todo

### Schéma complet

```toml
# Configuration GW2Todo
# Ce fichier définit toutes les tâches à suivre dans Guild Wars 2

# ============================================
# Métadonnées (optionnel)
# ============================================
[metadata]
title = "Ma configuration GW2"
version = "1.0"
author = "MonPseudo"
description = "Configuration personnelle pour mes tâches GW2"

# ============================================
# Paramètres globaux (optionnel)
# ============================================
[settings]
# Heure de réinitialisation par défaut pour les tâches quotidiennes
default_daily_reset = "00:00"

# Jour de réinitialisation par défaut pour les tâches hebdomadaires
default_weekly_reset_day = "monday"

# ============================================
# Catégories de tâches
# ============================================
# Chaque tâche doit avoir :
# - id (unique)
# - name
# - frequency (daily|weekly)
# - category (solo|group_unorganized|group_organized)

[[tasks]]
id = "daily_fractals_t1"
name = "Fractales T1"
description = "Compléter les fractales de niveau 1 du jour"
frequency = "daily"
category = "solo"
reset_time = "00:00"
icon = "🗺️"
priority = 3
tags = ["fractal", "daily"]

[[tasks]]
id = "daily_fractals_t2"
name = "Fractales T2"
description = "Compléter les fractales de niveau 2 du jour"
frequency = "daily"
category = "group_unorganized"
reset_time = "00:00"
icon = "🗺️"
priority = 4
tags = ["fractal", "daily", "group"]

[[tasks]]
id = "daily_fractals_t3"
name = "Fractales T3"
description = "Compléter les fractales de niveau 3 du jour"
frequency = "daily"
category = "group_unorganized"
reset_time = "00:00"
icon = "🗺️"
priority = 4
tags = ["fractal", "daily", "group"]

[[tasks]]
id = "daily_fractals_t4"
name = "Fractales T4"
description = "Compléter les fractales de niveau 4 du jour"
frequency = "daily"
category = "group_organized"
reset_time = "00:00"
icon = "🗺️"
priority = 5
tags = ["fractal", "daily", "raid"]

[[tasks]]
id = "daily_fractals_cm"
name = "Fractales CM"
description = "Compléter les défis quotidiens de fractales"
frequency = "daily"
category = "group_organized"
reset_time = "00:00"
icon = "🏆"
priority = 5
tags = ["fractal", "daily", "challenge"]

[[tasks]]
id = "weekly_strike_mission"
name = "Mission de frappe hebdomadaire"
description = "Compléter la mission de frappe de la semaine"
frequency = "weekly"
category = "group_organized"
reset_day = "tuesday"
reset_time = "00:00"
icon = "⚔️"
priority = 5
tags = ["strike", "weekly", "raid"]

[[tasks]]
id = "weekly_raid_wing1"
name = "Aile 1 - Raid"
description = "Terminer l'aile 1 du raid"
frequency = "weekly"
category = "group_organized"
reset_day = "friday"
icon = "🏰"
priority = 5
tags = ["raid", "weekly"]

[[tasks]]
id = "weekly_raid_wing2"
name = "Aile 2 - Raid"
description = "Terminer l'aile 2 du raid"
frequency = "weekly"
category = "group_organized"
reset_day = "friday"
icon = "🏰"
priority = 5
tags = ["raid", "weekly"]

[[tasks]]
id = "daily_wvw"
name = "Objectifs WvW quotidiens"
description = "Compléter les objectifs quotidiens en WvW"
frequency = "daily"
category = "group_unorganized"
reset_time = "00:00"
icon = "🛡️"
priority = 2
tags = ["wvw", "daily"]

[[tasks]]
id = "daily_jumping_puzzle"
name = "Puzzle de saut"
description = "Faire un puzzle de saut quotidien"
frequency = "daily"
category = "solo"
reset_time = "00:00"
icon = "🤸"
priority = 1
tags = ["jumping", "daily"]
```

### Validation du schéma

```javascript
// configValidator.js
const VALID_FREQUENCIES = ['daily', 'weekly'];
const VALID_CATEGORIES = ['solo', 'group_unorganized', 'group_organized'];
const VALID_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Valide une configuration de tâche
 * 
 * @param {Object} task - La tâche à valider
 * @returns {Array<string>} Liste des erreurs de validation
 */
export function validateTask(task) {
  const errors = [];
  
  // ID obligatoire
  if (!task.id || typeof task.id !== 'string') {
    errors.push('id is required and must be a string');
  }
  
  // Name obligatoire
  if (!task.name || typeof task.name !== 'string') {
    errors.push('name is required and must be a string');
  }
  
  // Frequency obligatoire et valide
  if (!task.frequency || !VALID_FREQUENCIES.includes(task.frequency)) {
    errors.push(`frequency is required and must be one of: ${VALID_FREQUENCIES.join(', ')}`);
  }
  
  // Category obligatoire et valide
  if (!task.category || !VALID_CATEGORIES.includes(task.category)) {
    errors.push(`category is required and must be one of: ${VALID_CATEGORIES.join(', ')}`);
  }
  
  // reset_time doit être au format HH:MM
  if (task.reset_time && !/^\d{2}:\d{2}$/.test(task.reset_time)) {
    errors.push('reset_time must be in HH:MM format');
  }
  
  // reset_day doit être valide
  if (task.reset_day && !VALID_DAYS.includes(task.reset_day)) {
    errors.push(`reset_day must be one of: ${VALID_DAYS.join(', ')}`);
  }
  
  // priority doit être entre 1 et 5
  if (task.priority && (task.priority < 1 || task.priority > 5)) {
    errors.push('priority must be between 1 and 5');
  }
  
  return errors;
}

/**
 * Valide toute la configuration
 * 
 * @param {Object} config - La configuration complète
 * @returns {Array<{taskId: string, errors: string[]}>} Liste des erreurs par tâche
 */
export function validateConfig(config) {
  const allErrors = [];
  
  if (!config.tasks || !Array.isArray(config.tasks)) {
    allErrors.push({ taskId: null, errors: ['tasks array is required'] });
    return allErrors;
  }
  
  const ids = new Set();
  
  for (const task of config.tasks) {
    const errors = validateTask(task);
    
    // Vérifier les IDs dupliqués
    if (task.id && ids.has(task.id)) {
      errors.push(`duplicate id: "${task.id}"`);
    } else if (task.id) {
      ids.add(task.id);
    }
    
    if (errors.length > 0) {
      allErrors.push({ taskId: task.id || '(unnamed)', errors });
    }
  }
  
  return allErrors;
}
```

---

## 5. Configuration par défaut

```toml
# defaultConfig.toml
[[tasks]]
id = "daily_login"
name = "Connexion quotidienne"
description = "Se connecter au jeu pour obtenir les récompenses de connexion"
frequency = "daily"
category = "solo"
reset_time = "00:00"
icon = "🔑"
priority = 5

[[tasks]]
id = "daily_fractals"
name = "Fractales quotidiennes"
description = "Compléter les fractales du jour"
frequency = "daily"
category = "group_unorganized"
reset_time = "00:00"
icon = "🗺️"
priority = 4

[[tasks]]
id = "daily_wvw"
name = "WvW quotidien"
description = "Participer aux activités WvW"
frequency = "daily"
category = "group_unorganized"
reset_time = "00:00"
icon = "🛡️"
priority = 3

[[tasks]]
id = "weekly_raid"
name = "Raid hebdomadaire"
description = "Compléter une aile de raid"
frequency = "weekly"
category = "group_organized"
reset_day = "monday"
reset_time = "00:00"
icon = "🏰"
priority = 5

[[tasks]]
id = "weekly_strike"
name = "Frappe hebdomadaire"
description = "Compléter une mission de frappe"
frequency = "weekly"
category = "group_organized"
reset_day = "tuesday"
reset_time = "00:00"
icon = "⚔️"
priority = 5

[[tasks]]
id = "weekly_dungeon"
name = "Donjon hebdomadaire"
description = "Faire un donjon pour les récompenses hebdomadaires"
frequency = "weekly"
category = "group_unorganized"
reset_day = "wednesday"
reset_time = "00:00"
icon = "🏛️"
priority = 3
```

---

## 6. Import/Export de données

### Import de configuration TOML

```javascript
// uiController.js - Gestion de l'import
/**
 * Gère l'import d'un fichier TOML
 */
function setupImportListeners() {
  const importButton = document.getElementById('btn-import');
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.toml,text/plain';
  fileInput.style.display = 'none';
  
  importButton.addEventListener('click', () => {
    fileInput.click();
  });
  
  fileInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
      const content = await file.text();
      const config = parse(content);
      
      // Valider la configuration
      const errors = validateConfig(config);
      if (errors.length > 0) {
        showError(`Erreurs de validation : ${errors.map(e => e.errors.join(', ')).join('; ')}`);
        return;
      }
      
      // Charger la nouvelle configuration
      configManager.loadConfig(content);
      taskManager.initialize(config.tasks);
      storageManager.clearState(); // Réinitialiser l'état
      uiController.refresh();
      
      showSuccess('Configuration importée avec succès !');
    } catch (error) {
      showError(`Échec de l'import : ${error.message}`);
    } finally {
      fileInput.value = ''; // Réinitialiser pour permettre le re-sélection
    }
  });
  
  document.body.appendChild(fileInput);
}
```

### Export de configuration TOML

```javascript
// uiController.js - Gestion de l'export
/**
 * Exporte la configuration actuelle en fichier TOML
 */
function setupExportListeners() {
  const exportButton = document.getElementById('btn-export');
  
  exportButton.addEventListener('click', () => {
    const config = configManager.getCurrentConfig();
    const tomlString = stringify(config);
    
    // Créer un blob et télécharger
    const blob = new Blob([tomlString], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `gw2todo-config-${new Date().toISOString().slice(0, 10)}.toml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}
```

### Export de l'état (progrès)

```javascript
/**
 * Exporte l'état actuel (progrès) en JSON
 */
function exportState() {
  const state = storageManager.loadState() || taskManager.getState();
  const jsonString = JSON.stringify(state, null, 2);
  
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `gw2todo-state-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
```

---

## 7. Cycle de vie de l'application

```
┌─────────────────────────────────────────────────────────────┐
│                    CYCLE DE VIE GW2TODO                          │
└─────────────────────────────────────────────────────────────┘

1. CHARGEMENT INITIAL
   ├─ Charger la configuration (TOML)
   │  ├─ Depuis un fichier importé
   │  ├─ Depuis LocalStorage
   │  └─ Sinon, utiliser la configuration par défaut
   │
   ├─ Initialiser TaskManager avec la config
   │
   └─ Charger l'état depuis LocalStorage
      ├─ Si état existant, le restaurer
      └─ Sinon, créer un état initial vide

2. INITIALISATION UI
   ├─ Créer la structure DOM
   ├─ Rendre toutes les tâches
   ├─ Appliquer les filtres/sort par défaut
   └─ Attacher les écouteurs d'événements

3. BOUCLE PRINCIPALE
   ├─ Écouter les interactions utilisateur
   │  ├─ Toggle complétion
   │  ├─ Ajout de note
   │  ├─ Changement de filtre
   │  ├─ Changement de tri
   │  └─ Actions (import/export)
   │
   ├─ Sur chaque changement d'état :
   │  ├─ Mettre à jour l'UI
   │  └─ Sauvegarder dans LocalStorage (avec debounce)
   │
   └─ Vérifier les réinitialisations (toutes les minutes)
      ├─ Détecter si une tâche doit être réinitialisée
      └─ Réinitialiser et notifier

4. FERMETURE
   └─ Sauvegarder l'état actuel (dernière chance)

5. REOUVERTURE
   └─ Recharger depuis LocalStorage
```

---

## 8. Résumé des choix techniques

| Décision | Choix | Justification |
|----------|-------|---------------|
| **Type d'application** | Web pur local | Simple, portable, zéro installation |
| **Framework JS** | Aucun | Simplicité, zéro dépendance |
| **Framework CSS** | PicoCSS (optionnel) | Léger, moderne, facile à utiliser |
| **Configuration** | TOML | Lisible, commentable, structuré |
| **Parseur TOML** | toml-js (CDN) | Implémentation complète |
| **Persistance** | LocalStorage | Simple, synchronisé entre onglets |
| **Gestion d'état** | Pattern Observer | Réactivité sans framework |
| **Styling** | CSS custom | Contrôle total, zéro dépendance |
| **Icons** | Emoji | Zéro dépendance, universel |
| **Validation** | Schéma custom | Adapté à nos besoins |
| **Build** | Aucun | Fichiers statiques, zéro configuration |

---

## 9. Roadmap technique (pour l'avenir)

### V1 - MVP (Version actuelle)
- [ ] Configuration TOML
- [ ] Gestion des tâches quotidiennes/hebdomadaires
- [ ] Persistance LocalStorage
- [ ] Interface basique
- [ ] Filtres et tri

### V2 - Améliorations
- [ ] Import/Export de configuration
- [ ] Import/Export de l'état
- [ ] Réinitialisation automatique précise
- [ ] Statistiques avancées
- [ ] Thème sombre/clair
- [ ] Personnalisation des couleurs par catégorie

### V3 - Fonctionnalités avancées
- [ ] Streaks (série de jours consécutifs)
- [ ] Rappels (notifications browser)
- [ ] Recherche de tâches
- [ ] Groupes de tâches personnalisés
- [ ] Synchronisation entre appareils (via fichier)

### V4 - Intégrations (si besoin)
- [ ] Intégration avec l'API GW2 (optionnel)
- [ ] PWA (Progressive Web App) pour installation mobile
- [ ] Synchronisation cloud (optionnel, complexe)

---

## 10. Contraintes et limitations

### Contraintes techniques
1. **LocalStorage limite à ~5MB** : Limiter la taille des données
2. **Pas de backend** : Tout doit fonctionner client-side
3. **Zéro dépendance** : Éviter les bibliothèques lourdes
4. **Offline first** : Fonctionne sans connexion internet

### Limitations connues
1. **Pas de synchronisation automatique** entre appareils (nécessite export/import manuel)
2. **LocalStorage partagé** entre tous les onglets du même origine
3. **Pas de backup automatique** (l'utilisateur doit exporter)
4. **Limité à un seul utilisateur** par navigateur

### Solutions envisagées
1. **Export automatique** : Sauvegarder dans Downloads via l'API File System Access
2. **Sync via fichier** : Ouvrir/sauvegarder depuis Google Drive/Dropbox
3. **PWA** : Permettre l'installation comme application native

---

## 11. Fonctionnalité Event Day (Nouveauté V3.0)

### Propriété event_day

La propriété `event_day` permet de spécifier un jour spécifique de la semaine pour les événements des tâches hebdomadaires.

**Propriétés** :
- **Type** : `string` ou `null`
- **Valeurs possibles** : `sunday`, `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`, `null`
- **Applicable** : Uniquement aux tâches de fréquence `weekly`
- **Défaut** : `null` (l'événement se produit tous les jours)

**Comportement** :
- `null` : L'événement se produit tous les jours de la semaine aux heures spécifiées dans `event_times`
- Jour spécifique (ex: `friday`) : L'événement ne se produit que ce jour-là aux heures spécifiées

**Exemple TOML** :
```toml
[[Weekly.tasks]]
title = "Raid Wing 1"
max_count = 1
category = "organized_group"
event_times = ["20:00"]
event_day = "friday"
```

### Implémentation technique

#### Calcul du prochain event
La fonction `getNextEventTime(eventTimes, eventDay)` dans `timeUtils.js` :
- Si `eventDay` est null : recherche le prochain event dans les 48 prochaines heures
- Si `eventDay` est spécifié : recherche le prochain jour correspondant et calcule l'heure

**Retour** :
```javascript
{
  nextTime: Date,      // Date complète du prochain event
  timeString: string,  // Heure au format HH:MM
  dayName: string,     // Nom du jour (ex: "Friday")
  timeUntil: Object    // Temps restant {days, hours, minutes, seconds}
}
```

#### Affichage
L'affichage du timer est différent selon la présence de `event_day` :
- **Avec event_day** : `Next: Friday, 20:00 in 2d 05:30:15`
- **Sans event_day** : `Next: 20:00 in 05:30:15`

Cette distinction permet aux utilisateurs de voir immédiatement quel jour l'événement aura lieu.
