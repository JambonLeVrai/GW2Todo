# GW2Todo - Vue d'ensemble du projet

## Description
GW2Todo est une application web locale de type *todo list* spécialement conçue pour les joueurs de MMORPG comme **Guild Wars 2**. Elle permet de suivre les activités quotidiennes et hebdomadaires du jeu, en tenant compte de leur nature (solo, groupe désorganisé, groupe organisé).

## Objectifs principaux
- **Simplicité** : Une application légère, sans dépendances lourdes (pas de React, Angular, etc.)
- **Portabilité** : Fonctionne entièrement dans un navigateur web, sans installation
- **Persistance** : Conservation des données entre les sessions (LocalStorage)
- **Configurabilité** : Définition des tâches via un fichier TOML
- **Clarté** : Interface moderne et intuitive pour les joueurs
- **Éditable** : Interface d'édition intégrée pour modifier la configuration

## Public cible
- Joueurs occasionnels ou réguliers de Guild Wars 2 (ou autres MMORPG similaires)
- Personnes souhaitant optimiser leur temps de jeu en suivant les activités récurrentes
- Utilisateurs recherchant une solution simple, sans compte en ligne ni synchronisation complexe

## Portée du projet
### Inclus
- Gestion de tâches avec fréquence (quotidienne, hebdomadaire)
- Catégorisation par type de groupe (solo, overworld_group, organized_group)
- Configuration via fichier TOML
- Persistance locale des données (état des tâches, onglet actif)
- Interface responsive et moderne
- Éditeur de configuration intégré avec génération automatique des horaires d'events
- Export de la configuration vers defaultConfig.toml
- Timers de réinitialisation globaux (daily et weekly)
- Compteurs de progression par colonne et par onglet

### Exclus
- Synchronisation cloud
- Système de compte/utilisateur
- Notifications push
- Intégration avec l'API de Guild Wars 2
- Version mobile native

## Philosophie technique
- **KISS (Keep It Simple, Stupid)** : Pas de sur-ingénierie
- **Modularité** : Code organisé en modules fonctionnels distincts
- **Offline First** : Tout doit fonctionner hors ligne
- **Zero Dependency** : Aucun framework JavaScript lourd, uniquement des modules ES6 natifs

## Historique des versions

### Version 3.0 - Events avec jour spécifique

#### Nouvelle fonctionnalité : Event Day pour les tâches weekly
- **Event Day** : Possibilité de spécifier un jour spécifique de la semaine pour les événements des tâches hebdomadaires
- **Affichage amélioré** : Les timers affichent maintenant "Jour, HH:MM" (ex: "Monday, 20:00") lorsque un event_day est défini
- **Par défaut** : Toutes les tâches weekly se produisent tous les jours (comportement existant)
- **Personnalisation** : Chaque tâche weekly peut avoir son propre jour d'événement via le sélecteur dans l'éditeur

#### Exemples d'utilisation
- Raid Wing 1 : Event le vendredi à 20:00 → Affiche "Next: Friday, 20:00 in Xd HH:MM:SS"
- Strike Mission : Event le mardi à 15:00 et 18:00 → Affiche "Next: Tuesday, 15:00 in Xd HH:MM:SS"
- Tâche sans event_day : Affiche "Next: HH:MM in Xd HH:MM:SS" (comportement existant)

---

### Version 2.0 - Éditeur de configuration intégré

#### Refactoring complet de l'architecture
Le code a été entièrement restructuré en plusieurs modules ES6 pour une meilleure maintenabilité et séparations des responsabilités :

```
assets/js/
├── main.js                      # Point d'entrée principal
├── config/
│   └── configManager.js         # Gestion de la configuration TOML (parsing, export)
├── state/
│   └── stateManager.js          # Gestion de l'état global et LocalStorage
├── tasks/
│   └── taskManager.js           # Logique complète des tâches
├── ui/
│   ├── uiManager.js             # Rendu et mise à jour de l'interface
│   └── configEditor.js          # Éditeur de configuration modal
├── utils/
│   └── timeUtils.js             # Utilitaires de gestion du temps
└── handlers/
    ├── eventHandlers.js         # Gestion des événements DOM
    └── tabHandlers.js           # Changement d'onglet
```

#### Interface utilisateur améliorée
- **Header simplifié** : Un seul bouton engrenage (⚙️) pour accéder à l'éditeur de configuration
- **Onglets Daily/Weekly** : Navigation entre les tâches quotidiennes et hebdomadaires
- **Colonnes par catégorie** : Organisation visuelle par type de tâche (Solo, Overworld Group, Organized Group)
- **Cartes de tâches** : Affichage clair avec titre, description, waypoint, et compteur de progression
- **Timers de réinitialisation** : Affichage du temps restant avant la prochaine réinitialisation
- **Compteurs globaux** : Suivi du nombre de tâches complétées/totales

#### Éditeur de configuration
Interface modale complète pour éditer la configuration :

- **Accès** : Cliquer sur le bouton ⚙️ dans le header
- **Fonctionnalités** :
  - **Gestion des tâches** : Modifier, ajouter, supprimer des tâches pour chaque fréquence
  - **Édition complète** : Toutes les propriétés des tâches sont éditables (titre, description, catégorie, max_count, waypoint, event_times)
  - **Générateur d'event times** : Outil intégré pour générer automatiquement tous les horaires de la journée
  - **Paramètres globaux** : Configuration des heures de reset pour daily et weekly
  - **Export** : Téléchargement direct vers defaultConfig.toml

#### Générateur automatique d'event times
Outil intégré dans l'éditeur pour générer automatiquement les horaires d'events :

- **Fonctionnement** : 
  1. Définir une **heure exemple** (ex: `04:20`) pour extraire les minutes
  2. Définir un **intervalle** entre les events (ex: `02:00`)
  3. Le générateur produit **tous les horaires de la journée** avec ces minutes et cet intervalle
- **Format** : Tous les champs d'heure utilisent le format 24h (HH:MM), sans AM/PM
- **Exemple** : Heure=04:20, Intervalle=02:00 → `00:20, 02:20, 04:20, 06:20, 08:20, 10:20, 12:20, 14:20, 16:20, 18:20, 20:20, 22:20`

#### Gestion des tâches
- **État persistant** : L'état de chaque tâche (compteur, complétion) est sauvegardé dans LocalStorage
- **Réinitialisation automatique** : Vérification périodique pour réinitialiser les tâches selon leur fréquence
- **Nettoyage des tâches orphelines** : Suppression automatique des tâches qui n'existent plus dans la configuration
- **Actions disponibles** :
  - Cliquer sur une carte pour incrémenter le compteur
  - Boutons decrement/reset/complete dans le footer des cartes (pour max_count > 1)
  - Copie du waypoint dans le presse-papier

#### Timers d'event
- **Affichage sur les cartes** : Les tâches avec des `event_times` configurés affichent un timer
- **Format** : `Next: HH:MM in Xd HH:MM:SS` (ex: "Next: 14:30 in 2h 15m 30s")
- **Mise à jour en temps réel** : Tous les timers sont rafraîchis toutes les secondes
- **Design** : Fond orange clair avec icône d'horloge (⏰)

### Version 1.0 - Initial
- Application monolithique avec main.js unique
- Fonctionnalités de base de suivi de tâches
- Configuration via fichier TOML externe
