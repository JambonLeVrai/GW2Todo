# GW2Todo - Guidelines de Design

## Philosophie de design

### Principes clés
1. **Clarté avant tout** : L'interface doit être immédiatement compréhensible
2. **Efficacité** : Le joueur doit pouvoir voir l'état de ses tâches en un coup d'œil
3. **Esthétique GW2** : Inspiration des couleurs et du style de Guild Wars 2
4. **Responsive** : Fonctionne sur mobile et desktop
5. **Accessible** : Respect des normes WCAG 2.1 AA

### Inspiration visuelle
- Couleurs principales de GW2 : or, bleu, vert, noir
- Design épuré mais avec des accents "fantasy"
- Icônes inspirées de l'univers du jeu

---

## Palette de couleurs

```
Couleurs principales :
├── Primaire :     #C09C7B  (Or GW2 - pour les accents)
├── Secondaire :   #2A2A3A  (Bleu nuit GW2 - fond principal)
├── Accent 1 :     #4A6B8A  (Bleu - tâches solo)
├── Accent 2 :     #5E8C61  (Vert - tâches groupe désorganisé)
├── Accent 3 :     #B85C3E  (Orange/rouge - tâches groupe organisé)
├── Succès :       #4CAF50  (Vert - tâches complétées)
├── Danger :       #F44336  (Rouge - tâches en retard)
├── Avertissement: #FF9800  (Orange - tâche due aujourd'hui)
└── Neutre :       #E0E0E0  (Gris clair - fond secondaires)

Couleurs de texte :
├── Principal :    #FFFFFF  (Blanc sur fonds sombres)
├── Secondaire :   #B0B0B0  (Gris clair - texte secondaire)
└── Inverse :      #212121  (Noir sur fonds clairs)

Fonds :
├── Principal :    #1A1A2E  (Bleu très foncé - fond de page)
├── Carte :        #16213E  (Bleu foncé - fond des cartes)
└── Élévé :        #0F3460  (Bleu - surfaces élevées)
```

### Exemple de couleurs par catégorie

| Catégorie | Couleur principale | Couleur de bordure | Couleur de texte |
|-----------|-------------------|-------------------|------------------|
| Solo | #4A6B8A | #3A5B7A | #FFFFFF |
| Groupe désorganisé | #5E8C61 | #4E7B51 | #FFFFFF |
| Groupe organisé | #B85C3E | #A84C2E | #FFFFFF |

---

## Typographie

### Polices recommandées

**Option 1 : System fonts (pas de dépendance)**
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
```

**Option 2 : Google Fonts (si on accepte une dépendance externe)**
- **Titre** : "MedievalSharp" ou "Cinzel" (pour l'ambiance fantasy)
- **Corps** : "Open Sans" ou "Roboto" (lisibilité)
- **Code** : "Fira Code" ou "Source Code Pro"

**Option 3 : Polices locales uniquement** (recommandé pour le offline)
```css
:root {
  --font-title: Georgia, 'Times New Roman', serif;
  --font-body: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: 'Courier New', monospace;
}
```

### Hiérarchie typographique

| Élément | Taille | Poids | Couleur |
|---------|--------|-------|---------|
| Titre principal | 2.5rem | 700 | #C09C7B |
| Sous-titre | 1.5rem | 600 | #FFFFFF |
| Titre de section | 1.25rem | 600 | #B0B0B0 |
| Texte principal | 1rem | 400 | #FFFFFF |
| Texte secondaire | 0.875rem | 400 | #8A8A9A |
| Petit texte | 0.75rem | 400 | #6A6A7A |

---

## Composants UI

### 1. En-tête (Header)

```
┌─────────────────────────────────────────────────────────────┐
│  GW2TODO                              [⚙️]                   │
├─────────────────────────────────────────────────────────────┤
└─────────────────────────────────────────────────────────────┘
```

**Éléments** :
- Logo/Titre "GW2Todo" avec icône ⚡
- Bouton d'action (⚙️ = Éditeur de configuration)
- Note : Les anciens boutons d'import/export ont été retirés et remplacés par l'éditeur intégré

---

### 2. Carte de tâche (Task Card)

```
┌─────────────────────────────────────────────────────────────┐
│  [🗺️]  Fractales quotidiennes                          [✓]  │
│  ──────────────────────────────────────────────────────────  │
│  Compléter les fractales du jour pour les récompenses         │
│                                                                  │
│  👥 Groupe organisé    ⭐⭐⭐                       │
│  ⏰ Next: 14:30 in 2h 15m 30s                              │
│                                                                  │
│  [Notes : "Fait avec le groupe ABC"]                         │
│  ──────────────────────────────────────────────────────────  │
│  ✅ Complétée 42 fois    ⚡ Dernière : 08:30 aujourd'hui       │
└─────────────────────────────────────────────────────────────┘
```

**États visuels** :
- **À faire** : Fond normal, case à cocher vide
- **Complétée** : Fond vert clair (#2E4A3A), case à cocher validée
- **En retard** : Fond rouge sombre (#4A2E2E), bordure rouge clignotante
- **Due aujourd'hui** : Fond orange clair (#5A3E2B), bordure orange

**Élément interactifs** :
- Case à cocher (toggle complétion)
- Bouton "Notes" (ouvre un champ de texte)
- Bouton "Réinitialiser" (réinitialise la tâche manuellement)

---

### 3. Statistiques (Statistics Panel)

```
┌─────────────────────────────────┐
│  📊 Statistiques                    │
├─────────────────────────────────┤
│  Aujourd'hui : 5/8 tâches ✅      │
│  Cette semaine : 12/15 tâches ✅   │
│  Complétion globale : 78%         │
│                                     │
│  🏆 Streak : 14 jours ✨            │
└─────────────────────────────────┘
```

---

### 4. Barre de progression globale

```
┌─────────────────────────────────────────────────────────────┐
│  Progression quotidienne : [■■■■■■■□□□] 70%              │
└─────────────────────────────────────────────────────────────┘
```

---

### 5. Modal Éditeur de Configuration

L'éditeur de configuration a remplacé les modals d'import/export séparés :

```
┌─────────────────────────────────────────────────────────────┐
│  Edit Configuration                         [✕]              │
├─────────────────────────────────────────────────────────────┤
│  [Daily Tasks] [Weekly Tasks] [Global Settings]               │
├─────────────────────────────────────────────────────────────┤
│                                                                  │
│  Daily Tasks                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Reset Time: [00:00    ]                             │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🗺️  Daily Login Reward                              │   │
│  │ Description: Log in to claim...                    │   │
│  │ Category: [solo▼]  Max Count: [1]                 │   │
│  │ Waypoint: [&BBBAAAA=]                              │   │
│  │ Event Times: 00:00                                │   │
│  │ Event Day: [Every day▼]                           │   │
│  │ Auto-generate: [00:00] [03:00] [Generate]        │   │
│  │                                                  [🗑️] │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                                  │
│  [+ Add Daily Task]                                       │
│                                                                  │
├─────────────────────────────────────────────────────────────┤
│                          [Cancel] [Save & Export]        │
└─────────────────────────────────────────────────────────────┘
```

**Fonctionnalités de l'éditeur** :
- Onglets pour basculer entre Daily, Weekly et paramètres globaux
- Liste des tâches avec tous les champs éditables
- **Sélecteur Event Day** : Pour les tâches Weekly, choix du jour spécifique (Every day, Monday, Tuesday, etc.)
- Générateur d'event times intégré dans chaque tâche
- Bouton "Save & Export to defaultConfig.toml" pour sauvegarder

---

## Framework CSS recommandés

### Option 1 : **Picocss** (Recommandé)
- **Pourquoi** : Ultra-léger (~10KB), moderne, zero-config
- **Avantages** : Design clean, classes utilitaires, responsive
- **Lien** : https://picocss.com/

**Exemple d'utilisation** :
```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="https://unpkg.com/@picocss/pico@latest/css/pico.min.css">
  <link rel="stylesheet" href="styles.css">
</head>
</html>
```

### Option 2 : **Water.css**
- **Pourquoi** : Simple, léger, bon pour les prototypes
- **Avantages** : Pas de classes à ajouter, design automatique
- **Lien** : https://watercss.kognise.dev/

### Option 3 : **Custom CSS seulement**
- **Pourquoi** : Zéro dépendance, contrôle total
- **Inconvénients** : Plus de code à écrire

### Option 4 : **Bootstrap (version lightweight)**
- **Pourquoi** : Très connu, bien documenté
- **Inconvénients** : Plus lourd (~25KB), peut être overkill

**Recommandation** : **Picocss** pour son équilibre parfait entre simplicité, design moderne et légèreté.

---

## Spacing et Layout

### Système de spacing

Utiliser un système basé sur `rem` avec des valeurs cohérentes :

```css
:root {
  --space-xxs: 0.25rem;
  --space-xs: 0.5rem;
  --space-sm: 0.75rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;
  --space-xl: 2rem;
  --space-xxl: 3rem;
}
```

### Marges et paddings

| Élément | Marge externe | Marge interne |
|---------|---------------|---------------|
| Page | - | var(--space-lg) |
| Carte | var(--space-md) | var(--space-md) |
| Élément de liste | var(--space-sm) | var(--space-sm) |
| Bouton | var(--space-xs) | var(--space-sm) var(--space-md) |

### Grille de base

```css
.task-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: var(--space-md);
}

@media (max-width: 768px) {
  .task-grid {
    grid-template-columns: 1fr;
  }
}
```

---

## Animations et transitions

### Transitions de base

```css
* {
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

button, input, select {
  transition: all 0.2s ease;
}
```

### Animations spécifiques

**Effet de complétion** :
```css
@keyframes checkmark {
  0% { opacity: 0; transform: scale(0); }
  50% { opacity: 1; transform: scale(1.2); }
  100% { opacity: 1; transform: scale(1); }
}

.task-complete-icon {
  animation: checkmark 0.3s ease-out;
}
```

**Clignotement pour tâches en retard** :
```css
@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(244, 67, 54, 0.4); }
  50% { box-shadow: 0 0 0 8px rgba(244, 67, 54, 0); }
}

.task-overdue {
  animation: pulse 2s infinite;
}
```

---

## Styles des éléments de carte

### Timer d'événement

Les cartes de tâche avec des événements récurrents affichent un timer indiquant l'heure du prochain événement et le temps restant.

**Classes CSS** :
```css
/* Conteneur du timer d'événement - utilise le schéma orange/warning */
.card__event-timer {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  color: #FF8C42;
  font-size: 0.875rem;
  margin-top: var(--space-xs);
  padding: var(--space-xxs) var(--space-sm);
  background-color: rgba(255, 140, 66, 0.1);
  border-radius: var(--space-xxs);
}

/* Icône du timer (horloge) */
.card__event-timer-icon {
  font-size: 1rem;
  color: #FF8C42;
}

/* Texte du timer - police monospace pour les valeurs de temps */
.card__event-timer-text {
  font-family: monospace;
  font-weight: 500;
}
```

**Exemple d'affichage** :
```
⏰ Next: 14:30 in 2h 15m 30s
```

**Avec event_day spécifié** (pour les tâches weekly) :
```
⏰ Next: Friday, 20:00 in 2d 05:30:15
```

**Couleurs** :
- Icône et texte : `#FF8C42` (orange GW2)
- Fond : `rgba(255, 140, 66, 0.1)` (orange transparent)
- Police : monospace pour les valeurs temporelles

---

## Icons

### Options pour les icônes

**Option 1 : Font Awesome (Free)**
```html
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
<i class="fas fa-check"></i>
```

**Option 2 : Google Material Icons**
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons">
<i class="material-icons">check</i>
```

**Option 3 : Icônes custom SVG** (Recommandé pour l'offline)
```html
<svg class="icon" viewBox="0 0 24 24" width="24" height="24">
  <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
</svg>
```

**Option 4 : Emoji** (Simple mais limité)
```html
<span>✅</span>
<span>🗺️</span>
<span>👥</span>
```

**Recommandation** : 
- Utiliser **Emoji** pour la simplicité maximale
- Ou créer des **SVG custom** pour les icônes spécifiques à GW2

---

## Accessibilité

### Checklist WCAG 2.1 AA

- [ ] Tous les éléments interactifs sont accessibles au clavier
- [ ] Tous les images/icônes ont des attributs `alt` ou `aria-label`
- [ ] Suffisant contraste de couleurs (ratio minimum 4.5:1)
- [ ] Texte reste lisible avec zoom à 200%
- [ ] Focus visible pour tous les éléments interactifs
- [ ] Structure HTML sémantique (`<button>`, `<nav>`, `<main>`, etc.)
- [ ] ARIA labels pour les éléments complexes

### Bonnes pratiques

```css
/* Focus visible */
*:focus-visible {
  outline: 2px solid #C09C7B;
  outline-offset: 2px;
}

/* Contraste suffisant */
.text-primary { color: #FFFFFF; }
.bg-primary { background-color: #1A1A2E; }

/* Texte lisible */
body {
  font-size: 1rem;
  line-height: 1.5;
}
```

```html
<!-- Boutons accessibles -->
<button aria-label="Marquer comme complétée">
  <span aria-hidden="true">✓</span>
</button>

<!-- Icônes avec label -->
<i class="icon" aria-hidden="true"></i>
<span class="sr-only">Fractales quotidiennes</span>
```

---

## Responsive Design

### Breakpoints

```css
/* Mobile first */
:root {
  --breakpoint-sm: 576px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 992px;
  --breakpoint-xl: 1200px;
}

@media (min-width: 576px) { /* sm */ }
@media (min-width: 768px) { /* md */ }
@media (min-width: 992px) { /* lg */ }
@media (min-width: 1200px) { /* xl */ }
```

### Adaptations par taille d'écran

| Taille | Layout | Adaptations |
|--------|--------|--------------|
| < 576px | 1 colonne | Cartes de tâche en pleine largeur |
| 576-768px | 1 colonne | Cartes légèrement plus larges |
| 768-992px | 2 colonnes | Grille de tâches |
| >= 992px | 3 colonnes | Grille de tâches + sidebar |

---

## Exemple de structure HTML

Structure actuelle simplifiée (implémentation réelle) :

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GW2Todo - Guild Wars 2 Task Tracker</title>
  <link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
  <div class="app-container">
    <header class="header">
      <div class="header__brand">
        <h1 class="header__title">
          <span class="header__icon">⚡</span>
          GW2Todo
        </h1>
      </div>
      <div class="header__controls">
        <button class="btn btn--secondary" id="btnEditConfig" 
                aria-label="Edit configuration" title="Edit Configuration">
          <span class="btn__icon">⚙️</span>
        </button>
      </div>
    </header>

    <main class="main">
      <nav class="tabs" aria-label="Task frequency tabs">
        <button class="tabs__tab tabs__tab--active" data-tab="daily">
          <span class="tabs__icon">🌞</span>
          <span class="tabs__label">Daily</span>
          <span class="tabs__count" id="dailyCount">0/0</span>
        </button>
        <button class="tabs__tab" data-tab="weekly">
          <span class="tabs__icon">⭐</span>
          <span class="tabs__label">Weekly</span>
          <span class="tabs__count" id="weeklyCount">0/0</span>
        </button>
      </nav>

      <div class="tab-content">
        <section class="tab-pane tab-pane--active" id="dailyPane">
          <div class="reset-timer">
            <span class="reset-timer__icon">⏰</span>
            <span class="reset-timer__label">Daily reset in:</span>
            <span class="reset-timer__value" id="dailyResetValue">--:--:--</span>
          </div>
          <div class="columns" id="dailyColumns"></div>
        </section>
        
        <section class="tab-pane" id="weeklyPane">
          <div class="reset-timer">
            <span class="reset-timer__icon">⏰</span>
            <span class="reset-timer__label">Weekly reset in:</span>
            <span class="reset-timer__value" id="weeklyResetValue">--:--:--</span>
          </div>
          <div class="columns" id="weeklyColumns"></div>
        </section>
      </div>
    </main>

    <!-- Config Editor Modal -->
    <div class="modal" id="configEditorModal">
      <div class="modal__overlay"></div>
      <div class="modal__content">
        <div class="modal__header">
          <h2 class="modal__title">Edit Configuration</h2>
          <button class="modal__close" id="closeConfigEditor">&times;</button>
        </div>
        <div class="modal__body">
          <!-- Éditeur de configuration -->
        </div>
        <div class="modal__footer">
          <button class="btn btn--secondary" id="cancelConfigEdit">Cancel</button>
          <button class="btn btn--primary" id="saveConfigEdit">
            Save & Export to defaultConfig.toml
          </button>
        </div>
      </div>
    </div>

    <script type="module" src="assets/js/main.js"></script>
  </div>
</body>
</html>
```

**Évolutions par rapport à la version initiale** :
- Boutons d'import/export retirés du header, remplacés par un seul bouton ⚙️
- Structure simplifiée avec onglets Daily/Weekly
- Modals séparés supprimés, remplacés par un éditeur unifié
- Intégration complète des modules ES6

---

## Checklist de validation du design

- [ ] Toutes les couleurs respectent la palette définie
- [ ] La typographie est cohérente
- [ ] Le layout est responsive sur toutes les tailles d'écran
- [ ] Les états des tâches sont visuellement distincts
- [ ] Les éléments interactifs ont des feedbacks visuels
- [ ] L'interface est utilisable sans souris (clavier)
- [ ] Le contraste de couleurs est suffisant
- [ ] Les animations ne sont pas trop intrusives
- [ ] Le design est cohérent avec l'univers GW2
- [ ] Le code CSS est organisé et commenté
