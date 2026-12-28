/**
 * @module state/stateManager
 * 
 * Gestion de l'état global de l'application GW2Todo.
 * 
 * Ce module est responsable de :
 * - La gestion de l'état global
 * - La sauvegarde et le chargement depuis localStorage
 * - La configuration des heures de réinitialisation
 */

// ============================================
// Configuration Globale
// ============================================

/**
 * Configuration des heures de réinitialisation
 * @type {Object}
 */
export const RESET_TIMES = {
    daily: {
        hour: 15,
        minute: 57
    },
    weekly: {
        hour: 0,
        minute: 0
    }
};

// ============================================
// State Management
// ============================================

/**
 * État de l'application
 * @type {Object}
 */
export const state = {
    currentTab: 'daily',
    config: null,
    tasks: {},
    timers: {},
    lastResetCheckTime: 0,  // Dernière fois que checkAndResetAllTasks a été exécuté
    lastResetPeriods: {}     // {daily: timestamp, weekly: timestamp} - dernière période reset vérifiée
};

// ============================================
// LocalStorage Management
// ============================================

/**
 * Clé pour le stockage de l'état dans localStorage
 * @type {string}
 */
const STORAGE_KEY = 'gw2todo_tasks_state';

/**
 * Sauvegarde l'état des tâches dans localStorage
 */
export function saveStateToLocalStorage() {
    try {
        const stateToSave = {
            tasks: state.tasks,
            currentTab: state.currentTab,
            lastResetCheckTime: state.lastResetCheckTime,
            lastResetPeriods: state.lastResetPeriods
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
        console.log('State saved to localStorage');
    } catch (error) {
        console.error('Failed to save state to localStorage:', error);
    }
}

/**
 * Charge l'état des tâches depuis localStorage
 * @returns {Object|null} L'état sauvegardé ou null si non trouvé
 */
export function loadStateFromLocalStorage() {
    try {
        const savedState = localStorage.getItem(STORAGE_KEY);
        if (savedState) {
            const parsed = JSON.parse(savedState);
            // Convertir lastResetCheckTime de timestamp à Date si nécessaire
            // (il est stocké comme number timestamp)
            return parsed;
        }
    } catch (error) {
        console.error('Failed to load state from localStorage:', error);
    }
    return null;
}

/**
 * Efface l'état sauvegardé dans localStorage
 */
export function clearStateFromLocalStorage() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        console.log('State cleared from localStorage');
    } catch (error) {
        console.error('Failed to clear state from localStorage:', error);
    }
}

// ============================================
// Utility Functions
// ============================================

/**
 * Met en majuscule la première lettre d'un mot
 * @param {string} str - Le mot à transformer
 * @returns {string} Le mot avec la première lettre en majuscule
 */
export function capitalizeFirstLetter(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export default {
    RESET_TIMES,
    state,
    saveStateToLocalStorage,
    loadStateFromLocalStorage,
    clearStateFromLocalStorage,
    capitalizeFirstLetter
};
