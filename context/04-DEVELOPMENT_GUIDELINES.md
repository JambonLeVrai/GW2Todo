# GW2Todo - Guidelines de développement

## Bonnes pratiques générales

### Philosophie
- **Code lisible avant code optimisé** : La maintenabilité prime sur la performance micro-optimisée
- **Simplicité > Complexité** : Si une solution simple existe, utilisez-la
- **Consistance** : Même style, même pattern dans tout le codebase
- **Documentation** : Toute fonction, tout module doit être documenté

---

## Structure du code et organisation

### Règles de nommage

| Type | Convention | Exemple |
|------|------------|---------|
| Variables | camelCase | `taskConfig`, `isCompleted` |
| Constantes | UPPER_SNAKE_CASE | `DEFAULT_RESET_TIME`, `MAX_PRIORITY` |
| Fonctions | camelCase | `getTaskById()`, `toggleTaskCompletion()` |
| Classes | PascalCase | `TaskManager`, `UIController` |
| Fichiers | kebab-case | `task-manager.js`, `config-manager.js` |
| Dossiers | kebab-case | `assets/js/tasks/` |

**Exceptions** :
- Les noms de propriétés dans les objets de configuration peuvent utiliser snake_case pour correspondre au format TOML : `reset_time`, `reset_day`

### Organisation des imports

```javascript
// 1. Imports tiers (si utilisé)
// 2. Imports locaux - par niveau de profondeur
// 3. Imports relative au même niveau

// BON
import { parse } from 'https://cdn.jsdelivr.net/npm/toml@0.5.0/+esm';
import { dateUtils } from '../utils/dateUtils.js';
import { storageManager } from './storageManager.js';

// MAUVAIS (mélangé)
import { storageManager } from './storageManager.js';
import { parse } from 'https://cdn.jsdelivr.net/npm/toml@0.5.0/+esm';
import { dateUtils } from '../utils/dateUtils.js';
```

---

## Documentation du code

### JSDoc - Règles strictes

**Toute fonction doit avoir un commentaire JSDoc complet** :

```javascript
/**
 * Calcule la prochaine date de réinitialisation pour une tâche
 * 
 * @param {Object} task - La configuration de la tâche
 * @param {string} task.frequency - 'daily' ou 'weekly'
 * @param {string} [task.reset_time] - Heure de réinitialisation au format HH:MM
 * @param {string} [task.reset_day] - Jour de réinitialisation pour les tâches hebdomadaires
 * @returns {Date} La prochaine date de réinitialisation
 * 
 * @example
 * // Retourne la date de minuit suivant
 * getNextResetTime({ frequency: 'daily' });
 * 
 * @example
 * // Retourne le lundi suivant à 06:00
 * getNextResetTime({ frequency: 'weekly', reset_time: '06:00', reset_day: 'monday' });
 */
function getNextResetTime(task) {
  // ... implémentation
}
```

### Documentation des paramètres

- **Toujours** documenter le type et la description
- **Si applicable** : indiquer si le paramètre est optionnel avec `[]`
- **Valeurs possibles** : lister les valeurs possibles pour les strings/enums

```javascript
/**
 * @param {string} taskId - L'identifiant unique de la tâche
 * @param {boolean} [force=false] - Si true, force la réinitialisation même si non nécessaire
 * @param {Object} [options] - Options supplémentaires
 * @param {boolean} [options.silent=false] - Si true, ne notifie pas les callbacks
 */
```

### Documentation des retours

- **Toujours** indiquer le type de retour
- **Si multiple** : documenter chaque cas possible

```javascript
/**
 * @returns {Task|null} La tâche trouvée, ou null si non existante
 */

/**
 * @returns {Promise<Config>} Une promesse qui résout avec la configuration chargée
 * @throws {Error} Si le fichier est invalide
 */
```

### Documentation des modules

Chaque fichier doit commencer par un en-tête de module :

```javascript
/**
 * @module tasks/taskManager
 * 
 * Gère l'état et la logique métier des tâches.
 * 
 * Ce module est responsable de :
 * - Le suivi de l'état de complétion des tâches
 * - Le calcul des réinitialisations
 * - La notification des changements d'état
 * 
 * @example
 * import { initialize, toggleTaskCompletion } from './tasks/taskManager.js';
 * 
 * const taskManager = initialize(taskConfigs);
 * taskManager.toggleTaskCompletion('daily_fractals');
 */
```

---

## Conventions de code

### Taille des fonctions

- **Maximum** : 30 lignes de code (hors commentaires)
- **Idéal** : 10-20 lignes
- **Si plus long** : Diviser en sous-fonctions

```javascript
// BON - Fonctions courtes et ciblées
function getTaskState(taskId) {
  return states[taskId];
}

function isTaskCompleted(taskId) {
  const state = getTaskState(taskId);
  return state ? state.isCompleted : false;
}

// MAUVAIS - Trop long
function checkTaskAndDoManyThings(taskId) {
  // 50 lignes de code qui font 10 choses différentes
}
```

### Noms de fonctions évocateurs

Privilégier des noms longs mais clairs plutôt que courts mais ambiguës :

```javascript
// BON
function getNextDailyResetDateForTask() { }
function calculateWeeklyTaskResetTime() { }
function markTaskAsCompletedAndUpdateStatistics() { }

// MAUVAIS (trop vague)
function getDate() { }
function update() { }
function process() { }

// ACCEPTABLE (si contexte très clair)
function getNextReset() { }  // Dans un module taskManager
```

### Paramètres de fonction

- **Maximum** : 4 paramètres
- **Si plus** : Utiliser un objet de configuration

```javascript
// BON - 4 paramètres max
function createTask(id, name, frequency, category) { }

// BON - Objet de configuration pour beaucoup de paramètres
function createTask(options) {
  // options: { id, name, frequency, category, description, icon, priority, ... }
}

// MAUVAIS - Trop de paramètres
function createTask(id, name, frequency, category, description, icon, priority, resetTime, resetDay, notes) { }
```

### Éviter la mutabilité

- **Préférer** : Créer de nouveaux objets plutôt que de muter
- **Si mutation nécessaire** : Documenter clairement l'effet de bord

```javascript
// BON - Immuable
function updateTaskState(state, updates) {
  return { ...state, ...updates };
}

// MAUVAIS - Mutation cachée
function updateTaskState(state, updates) {
  Object.assign(state, updates);
  return state;
}

// ACCEPTABLE - Mutation explicite et documentée
/**
 * Met à jour l'état de la tâche en place
 * @param {Object} state - L'état à muter
 * @param {Object} updates - Les propriétés à mettre à jour
 * @returns {Object} Le même objet state, muté
 */
function mutateTaskState(state, updates) {
  Object.assign(state, updates);
  return state;
}
```

---

## Gestion des erreurs

### Ne jamais ignorer les erreurs

```javascript
// BON
try {
  const config = loadConfig();
} catch (error) {
  console.error('Échec du chargement de la configuration:', error);
  // Utiliser la configuration par défaut
  config = getDefaultConfig();
}

// MAUVAIS
try {
  const config = loadConfig();
} catch (error) {
  // Rien... l'erreur est silencieusement ignorée
}
```

### Utiliser des erreurs personnalisées

```javascript
class ConfigValidationError extends Error {
  constructor(message, validationErrors) {
    super(message);
    this.name = 'ConfigValidationError';
    this.validationErrors = validationErrors;
  }
}

class TaskNotFoundError extends Error {
  constructor(taskId) {
    super(`Task with id "${taskId}" not found`);
    this.name = 'TaskNotFoundError';
    this.taskId = taskId;
  }
}
```

### Validation des entrées

Toujours valider les entrées des fonctions publiques :

```javascript
/**
 * @param {string} taskId - Doit être une string non vide
 * @throws {Error} Si taskId est invalide
 */
function getTaskById(taskId) {
  if (typeof taskId !== 'string' || taskId.trim() === '') {
    throw new Error(`Invalid taskId: "${taskId}"`);
  }
  // ...
}
```

---

## Manipulation du DOM

### Sécurité XSS

Toujours échapper le contenu utilisateur avant insertion dans le DOM :

```javascript
// BON - Échappement explicite
function createTaskElement(task) {
  const div = document.createElement('div');
  div.textContent = task.name;  // textContent est sûr
  return div;
}

// MAUVAIS - Vulnérable à XSS
function createTaskElement(task) {
  const div = document.createElement('div');
  div.innerHTML = task.name;  // Dangereux si task.name contient du HTML
  return div;
}

// Utilitaire recommandé
export function safeText(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
```

### Performance DOM

- **Minimiser** les opérations de reflow/repaint
- **Utiliser** DocumentFragment pour les insertions multiples
- **Éviter** les requêtes de style forcé dans la boucle

```javascript
// BON - Utilisation de DocumentFragment
function renderTaskList(tasks) {
  const fragment = document.createDocumentFragment();
  
  tasks.forEach(task => {
    const element = createTaskElement(task);
    fragment.appendChild(element);
  });
  
  container.appendChild(fragment);
}

// MAUVAIS - Reflow à chaque append
function renderTaskList(tasks) {
  tasks.forEach(task => {
    const element = createTaskElement(task);
    container.appendChild(element);  // Reflow à chaque fois
  });
}
```

---

## Gestion d'état et réactivité

### Pattern Observer pour les mises à jour

```javascript
// Dans taskManager.js
const listeners = new Set();

export function onStateChange(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function notifyStateChange() {
  listeners.forEach(callback => callback());
}

// Dans le code qui modifie l'état
export function toggleTaskCompletion(taskId) {
  // ... modifier l'état
  notifyStateChange();
}
```

### Debounce pour les sauvegardes automatiques

```javascript
let saveTimeout;

function onStateChange() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    storageManager.saveState(taskManager.getState());
  }, 500);
}
```

---

## Code CSS

### Organisation

- **Un fichier CSS principal** : `styles.css`
- **Variables CSS** : Pour les couleurs, spacing, etc.
- **Commentaires** : Diviser en sections logiques

```css
/* ============================================
   Variables et Reset
   ============================================ */
:root {
  --color-primary: #C09C7B;
  --color-bg: #1A1A2E;
  /* ... */
}

* {
  box-sizing: border-box;
}

/* ============================================
   Typographie
   ============================================ */
body {
  font-family: var(--font-body);
  /* ... */
}

/* ============================================
   Composants - Task Card
   ============================================ */
.task-card {
  /* ... */
}
```

### Nommage des classes

Utiliser BEM (Block Element Modifier) ou une convention similaire :

```css
/* Block */
.task-card { }

/* Element */
.task-card__title { }
.task-card__description { }
.task-card__checkbox { }

/* Modifier */
.task-card--completed { }
.task-card--overdue { }
.task-card--today { }
```

### Validation des inputs de temps (format 24h)

**Toutes les heures dans l'application doivent utiliser le format 24h (HH:MM)** :

- **Ne JAMAIS utiliser** de type `time` HTML5 (affiche AM/PM dans certains navigateurs)
- **Toujours utiliser** `type="text"` avec `pattern="[0-9]{2}:[0-9]{2}"`
- **Validation automatique** : Écouteurs sur `input` et `blur` pour corriger les valeurs

```javascript
// BON - Input text avec validation
<input type="text" 
       class="config-input config-input--time" 
       placeholder="HH:MM" 
       pattern="[0-9]{2}:[0-9]{2}" 
       maxlength="5">

// MAUVAIS - Input time (affiche AM/PM)
<input type="time" class="config-input">  // ❌ À éviter

// Validation dans le code
function validateTimeInput(input) {
  const cursorPosition = input.selectionStart;
  const oldValue = input.value;
  
  // Formater la valeur : retire tout ce qui n'est pas un chiffre
  let formatted = input.value.replace(/[^0-9]/g, '');
  
  // Appliquer le format HH:MM
  if (formatted.length >= 4) {
    formatted = formatted.slice(0, 2) + ':' + formatted.slice(2, 4);
  } else if (formatted.length === 3) {
    formatted = formatted.slice(0, 2) + ':' + formatted.slice(2);
  } else if (formatted.length === 2) {
    formatted = formatted + ':00';
  } else if (formatted.length === 1) {
    formatted = formatted + ':00';
  }
  
  // Valider et corriger HH:MM
  const timeRegex = /^([01]?[0-9]|2[0-3]):([0-5][0-9])?$/;
  if (!timeRegex.test(formatted) && formatted.length > 0) {
    const parts = formatted.split(':');
    let hours = parseInt(parts[0]) || 0;
    let minutes = parseInt(parts[1]) || 0;
    hours = Math.min(Math.max(hours, 0), 23);
    minutes = Math.min(Math.max(minutes, 0), 59);
    formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }
  
  // Appliquer la valeur formatée
  if (formatted !== oldValue) {
    input.value = formatted;
    // Repositionner le curseur
    const newCursorPosition = Math.min(cursorPosition + (formatted.length - oldValue.length), formatted.length);
    input.setSelectionRange(newCursorPosition, newCursorPosition);
  }
}

// Sur blur, si vide, mettre 00:00
input.addEventListener('blur', () => {
  validateTimeInput(input);
  if (input.value === '') {
    input.value = '00:00';
  }
});
```

### Spécificité CSS

- **Éviter** `!important` (sauf pour les styles de reset très spécifiques)
- **Préférer** une spécificité modérée
- **Utiliser** des classes plutôt que des IDs pour le style

---

## Tests

### Stratégie de test

Bien que ce soit une application simple, quelques tests unitaires sont recommandés :

1. **dateUtils** : Tester les calculs de réinitialisation
2. **filters/sorter** : Tester les fonctions de filtrage et tri
3. **configManager** : Tester le parsing et la validation TOML

### Exemple de tests (utilisation de Node.js + assert)

```javascript
// tests/dateUtils.test.js
import assert from 'assert';
import { getNextResetTime, isTaskOverdue } from '../assets/js/utils/dateUtils.js';

describe('dateUtils', () => {
  describe('getNextResetTime', () => {
    it('should return midnight for daily task without reset_time', () => {
      const task = { frequency: 'daily' };
      const nextReset = getNextResetTime(task);
      
      assert(nextReset.getHours() === 0);
      assert(nextReset.getMinutes() === 0);
    });

    it('should return specified time for daily task', () => {
      const task = { frequency: 'daily', reset_time: '06:00' };
      const nextReset = getNextResetTime(task);
      
      assert(nextReset.getHours() === 6);
      assert(nextReset.getMinutes() === 0);
    });
  });

  describe('isTaskOverdue', () => {
    it('should return false for completed today task', () => {
      const task = { frequency: 'daily', reset_time: '00:00' };
      const state = { 
        isCompleted: true,
        lastCompleted: new Date().toISOString() 
      };
      
      assert(isTaskOverdue(task, state) === false);
    });
  });
});
```

### Exécution des tests

```bash
# Avec Node.js
node --experimental-vm-modules tests/dateUtils.test.js

# Ou avec un runner comme mocha
npx mocha tests/*.test.js
```

---

## Performance

### Optimisations recommandées

1. **Lazy loading** : Charger les modules uniquement quand nécessaire
2. **Debounce** : Pour les événements fréquents (scroll, resize, input)
3. **Throttle** : Pour les animations
4. **Éviter les boucles bloquantes** : Utiliser `requestIdleCallback` pour les traitements lourds

### Points de vigilance

- **LocalStorage** : Éviter les écritures fréquentes (utiliser debounce)
- **Rendu** : Limiter le re-rendu à ce qui a changé
- **Écouteurs d'événements** : Toujours les nettoyer quand un composant est détruit

---

## Sécurité

### Points à vérifier

1. **LocalStorage** : Ne pas stocker de données sensibles
2. **Contenu utilisateur** : Toujours échapper avant affichage
3. **Imports externes** : Vérifier les sources CDN (si utilisé)
4. **CSP** : Définir une Content Security Policy si possible

```html
<!-- Exemple de meta tag CSP -->
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; 
               script-src 'self'; 
               style-src 'self' 'unsafe-inline'; 
               img-src 'self' data:">
```

---

## Outils recommandés

### Développement
- **Éditeur** : VS Code avec extensions ESLint, Prettier
- **Serveur local** : `python -m http.server` ou `npx serve`
- **Linting** : ESLint avec configuration standard

### Configuration ESLint (.eslintrc.js)

```javascript
module.exports = {
  env: {
    browser: true,
    es2022: true
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  extends: ['eslint:recommended'],
  rules: {
    'indent': ['error', 2],
    'linebreak-style': ['error', 'unix'],
    'quotes': ['error', 'single'],
    'semi': ['error', 'always'],
    'no-console': 'warn',
    'no-unused-vars': 'error',
    'require-jsdoc': ['error', {
      require: {
        FunctionDeclaration: true,
        MethodDefinition: true,
        ClassDeclaration: true
      }
    }],
    'valid-jsdoc': ['error', {
      requireReturn: true,
      requireReturnType: true,
      requireParamTypes: true
    }]
  }
};
```

### Configuration Prettier (.prettierrc)

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100,
  "arrowParens": "always"
}
```

---

## Checklist avant commit

- [ ] Toutes les nouvelles fonctions sont documentées avec JSDoc
- [ ] Les noms de fonctions/variables suivent les conventions
- [ ] Aucune fonction ne dépasse 30 lignes
- [ ] Les erreurs sont correctement gérées
- [ ] Le code passe le linting (ESLint)
- [ ] Les tests unitaires existent pour la logique complexe
- [ ] L'interface fonctionne sur mobile et desktop
- [ ] Les données sont correctement sauvegardées/restaurées
- [ ] Pas de console.log/console.error en production
- [ ] Le code est formaté avec Prettier

---

## Structure d'un fichier JavaScript type

```javascript
/**
 * @module ui/taskRenderer
 * 
 * Responsable du rendu des éléments de tâche.
 */

// ============================================
// Imports
// ============================================
import { safeText } from '../utils/domUtils.js';
import { isTaskOverdue, isTaskDueToday } from '../utils/dateUtils.js';

// ============================================
// Constantes
// ============================================
const CATEGORY_COLORS = {
  solo: '#4A6B8A',
  group_unorganized: '#5E8C61',
  group_organized: '#B85C3E'
};

const CATEGORY_ICONS = {
  solo: '👤',
  group_unorganized: '👥',
  group_organized: '🏰'
};

// ============================================
// Fonctions utilitaires (privées)
// ============================================
/**
 * Retourne la classe CSS pour l'état de la tâche
 * @private
 * @param {Object} task - La configuration de la tâche
 * @param {Object} state - L'état de la tâche
 * @returns {string} La classe CSS à appliquer
 */
function getTaskStateClass(task, state) {
  if (state.isCompleted) return 'task-card--completed';
  if (isTaskOverdue(task, state)) return 'task-card--overdue';
  if (isTaskDueToday(task, state)) return 'task-card--today';
  return '';
}

// ============================================
// Fonctions publiques
// ============================================
/**
 * Crée un élément DOM pour une tâche
 * 
 * @param {Object} task - La configuration de la tâche
 * @param {Object} state - L'état actuel de la tâche
 * @returns {HTMLElement} L'élément DOM de la tâche
 */
export function renderTask(task, state) {
  const card = document.createElement('article');
  card.className = `task-card ${getTaskStateClass(task, state)}`;
  card.dataset.taskId = task.id;
  
  // ... construire le HTML
  
  return card;
}

/**
 * Met à jour un élément de tâche existant
 * 
 * @param {HTMLElement} element - L'élément DOM à mettre à jour
 * @param {Object} task - La configuration de la tâche
 * @param {Object} state - Le nouvel état de la tâche
 */
export function updateTaskElement(element, task, state) {
  element.className = `task-card ${getTaskStateClass(task, state)}`;
  // ... mettre à jour le contenu
}

// ============================================
// Exports par défaut
// ============================================
export default { renderTask, updateTaskElement };
```
