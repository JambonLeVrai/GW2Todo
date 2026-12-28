# GW2Todo - Spécifications fonctionnelles

## Modèle de données

### Configuration TOML

La configuration est définie dans un fichier TOML (par défaut `defaultConfig.toml`) avec la structure suivante :

```toml
# GW2Todo Configuration File
# Fichier de configuration pour les tâches GW2

[Daily]
# Tâches quotidiennes - toutes se réinitialisent à l'heure configurée
reset_time = "16:00"

[[Daily.tasks]]
title = "Daily Login Reward"
description = "Log in to claim daily rewards"
max_count = 1
category = "solo"
waypoint = "[&BBBAAAA=]"
event_times = ["00:00"]

[[Daily.tasks]]
title = "Fractal Dailies"
description = "Complete daily fractal tiers"
max_count = 4
category = "overworld_group"

[Weekly]
# Tâches hebdomadaires - toutes se réinitialisent le jour configuré
reset_day = "monday"
reset_time = "00:00"

[[Weekly.tasks]]
title = "Weekly Achievements"
description = "Complete weekly achievement categories"
max_count = 15
category = "solo"

[[Weekly.tasks]]
title = "Raid Wings Clears"
description = "Complete raid wings for weekly rewards"
max_count = 7
category = "organized_group"
```

### Propriétés des tâches

| Propriété | Type | Valeurs possibles | Obligatoire | Description | Défaut |
|-----------|------|-------------------|-------------|-------------|--------|
| title | string | - | Oui | Titre affiché de la tâche | - |
| description | string | - | Non | Description détaillée | "" |
| max_count | number | >= 1 | Non | Nombre maximal de complétions avant réinitialisation | 1 |
| category | string | solo, overworld_group, organized_group | Non | Type de groupe requis | solo |
| waypoint | string | Format GW2 `[&XXXX=]` | Non | Code de waypoint pour la localisation | null |
| event_times | Array<string> | Tableau de HH:MM | Non | Horaires des events pour cette tâche | [] |
| event_day | string | sunday, monday, tuesday, wednesday, thursday, friday, saturday, null | Non | **Weekly uniquement** : Jour spécifique pour les events (null = tous les jours) | null |

### Paramètres globaux

**Section [Daily]** :
- `reset_time` : Heure de réinitialisation des tâches quotidiennes (format HH:MM, défaut: "00:00")

**Section [Weekly]** :
- `reset_day` : Jour de réinitialisation (monday, tuesday, ..., sunday, défaut: "monday")
- `reset_time` : Heure de réinitialisation (format HH:MM, défaut: "00:00")

## État des tâches

L'état de chaque tâche est stocké dans LocalStorage :

```javascript
{
  id: "daily_login_reward",           // ID généré automatiquement
  frequency: "daily",                // daily ou weekly
  category: "solo",                   // Catégorie de la tâche
  count: 1,                           // Compteur actuel
  maxCount: 1,                        // Compteur maximal (depuis la config)
  completed: false,                   // Vrai si count >= maxCount
  waypoint: "[&BBBAAAA=]",           // Waypoint (depuis la config)
  event_times: ["00:00"],            // Event times (depuis la config)
  reset_day: null,                    // Pour weekly seulement
  reset_time: "16:00"                // Heure de reset (depuis la config)
}
```

## Comportements fonctionnels

### 1. Réinitialisation automatique
- Les tâches quotidiennes se réinitialisent à l'heure configurée dans `[Daily].reset_time`
- Les tâches hebdomadaires se réinitialisent le jour et à l'heure configurés dans `[Weekly]`
- La réinitialisation est basée sur l'heure locale du navigateur
- Vérification effectuée toutes les secondes

### 2. Affichage des tâches
- **Organisation** : Tâches groupées par fréquence (Daily/Weekly), puis par catégorie (solo, overworld_group, organized_group)
- **Colonnes** : Une colonne par catégorie, affichée seulement si la catégorie a des tâches
- **Cartes** : Chaque tâche est affichée sous forme de carte avec :
  - Titre et description
  - Bouton waypoint (si présent) pour copier dans le presse-papier
  - Compteur de progression (count/maxCount)
  - Boutons d'action pour les tâches avec max_count > 1 (decrement, reset, complete)
- **États visuels** :
  - `card--completed` : Tâche terminée (count >= maxCount)
  - `card--due-today` : Tâche due aujourd'hui
  - Bordure colorée selon la catégorie

### 3. Actions utilisateur
- **Cliquer sur une carte** : Incrémente le compteur (toggle si déjà à maxCount)
- **Bouton waypoint** : Copie le code waypoint dans le presse-papier
- **Bouton decrement** : Décrémente le compteur (désactivé si count = 0)
- **Bouton reset** : Réinitialise le compteur à 0
- **Bouton complete** : Met le compteur à maxCount
- **Changement d'onglet** : Passe entre Daily et Weekly

### 4. Éditeur de configuration
- **Accès** : Bouton ⚙️ dans le header
- **Onglets** : Daily Tasks, Weekly Tasks, Global Settings
- **Gestion des tâches** :
  - **Modifier** : Éditer toutes les propriétés d'une tâche existante
  - **Ajouter** : Ajouter une nouvelle tâche avec valeurs par défaut
  - **Supprimer** : Retirer une tâche de la configuration
- **Générateur d'event times** :
  - Heure exemple : Définir une heure (HH:MM) pour extraire les minutes
  - Intervalle : Définir l'intervalle entre events (HH:MM)
  - Résultat : Génère tous les horaires de la journée avec ces paramètres
  - Format : Toujours en 24h (HH:MM), sans AM/PM
- **Export** : Télécharge la configuration actuelle vers defaultConfig.toml

### 5. Indicateurs visuels
- **Compteurs par colonne** : Affiche X/Y tâches complétées pour chaque catégorie
- **Compteurs par onglet** : Affiche X/Y tâches complétées pour Daily et Weekly
- **Timers de réinitialisation globale** : Affiche le temps restant avant la prochaine réinitialisation globale
- **Timers d'event par tâche** : Pour les tâches avec des `event_times` configurés, affiche l'heure du prochain événement et le temps restant
  - **Avec event_day** : Affiche "Jour, HH:MM" (ex: "Next: Friday, 20:00 in 2d 05:30:15")
  - **Sans event_day** : Affiche "HH:MM" (ex: "Next: 14:00 in 02:15:30")
- **Couleurs par catégorie** :
  - Solo : Bleu (#5DADE2)
  - Overworld Group : Vert (#58D68D)
  - Organized Group : Orange (#F8C471)

## Exigences non-fonctionnelles

1. **Performance** : L'application doit être réactive même avec 100+ tâches et 100+ timers mis à jour chaque seconde
2. **Accessibilité** : Respect des bonnes pratiques WCAG 2.1 (AA minimum)
3. **Compatibilité** : Support des navigateurs modernes (Chrome, Firefox, Edge, Safari)
4. **Stockage** : Utilisation maximale de 5MB dans LocalStorage (limite navigateur)
5. **Sécurité** : Pas de vulnérabilités XSS dans l'affichage des tâches (utilisation de textContent et échappement HTML)
6. **Format des heures** : Toutes les heures sont au format 24h (HH:MM), sans AM/PM
7. **Précision des timers** : Les timers doivent être précis à la seconde près

## User Stories

| ID | En tant que | Je veux | Afin de |
|----|------------|---------|---------|
| US-01 | Joueur de GW2 | Voir toutes mes tâches quotidiennes et hebdomadaires organisées par catégorie | Avoir une vue d'ensemble claire |
| US-02 | Joueur de GW2 | Marquer une tâche comme terminée en cliquant dessus | Suivre ma progression rapidement |
| US-03 | Joueur de GW2 | Configurer mes tâches via l'éditeur intégré | Personnaliser mon expérience sans éditer de fichier |
| US-04 | Joueur de GW2 | Voir le temps restant avant la réinitialisation | Planifier ma session de jeu |
| US-05 | Joueur de GW2 | Exporter ma configuration modifiée | Sauvegarder mes changements |
| US-06 | Joueur de GW2 | Utiliser le générateur d'event times | Définir rapidement les horaires récurrents |
| US-07 | Joueur de GW2 | Copier un waypoint depuis une carte | Aller rapidement à la localisation |
| US-08 | Joueur occasionnel | Comprendre rapidement l'interface | Utiliser l'application immédiatement |
| US-09 | Joueur de GW2 | Voir le prochain event time et le temps restant sur chaque tâche | Ne pas rater les événements récurrents |
| US-10 | Joueur de GW2 | Définir un jour spécifique pour les events weekly | Voir quand exactement l'événement aura lieu (ex: Raid le vendredi) |
| US-11 | Joueur de GW2 | Voir le jour de la semaine dans le timer d'event | Savoir quel jour l'événement se produira |

## Spécifications des champs d'heure

Tous les champs représentant une heure dans l'application utilisent **exclusivement** le format 24h :

- **Format** : `HH:MM` où HH = 00-23 et MM = 00-59
- **Exemples valides** : `00:00`, `04:20`, `16:00`, `23:59`
- **Exemples invalides** : `4:20 AM`, `16:00 PM`, `04:20PM`
- **Validation** : Expression régulière `^([01]?[0-9]|2[0-3]):([0-5][0-9])?$`
- **Correction automatique** : Les valeurs invalides sont corrigées vers des valeurs valides
