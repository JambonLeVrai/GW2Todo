/**
 * @module main
 * 
 * GW2Todo - Main Application Logic
 * 
 * Point d'entrée principal de l'application.
 * Charge la configuration TOML et génère dynamiquement l'interface.
 */

// ============================================
// Imports
// ============================================
import { loadDefaultConfig } from './config/configManager.js';
import { state, saveStateToLocalStorage, loadStateFromLocalStorage } from './state/stateManager.js';
import { cacheElements, elements, renderUI, startTimers, addProgressAnimationCSS } from './ui/uiManager.js';
import { setupEventListeners } from './handlers/eventHandlers.js';
import { setupEditorEventListeners } from './ui/configEditor.js';
import { initSuggestionsPanel } from './ui/suggestionsPanel.js';
import { startResetChecker, initializeTaskState, cleanupOrphanTasks } from './tasks/taskManager.js';

// ============================================
// Initialization
// ============================================

/**
 * Initialise l'application
 */
async function init() {
    try {
        cacheElements();
        setupEventListeners();
        setupEditorEventListeners();
        initSuggestionsPanel();
        
        // Charger la configuration par défaut
        state.config = await loadDefaultConfig();
        
        // Normaliser la configuration pour s'assurer que reset_time existe
        if (!state.config.Daily) state.config.Daily = { tasks: [] };
        if (!state.config.Weekly) state.config.Weekly = { tasks: [] };
        state.config.Daily.reset_time = state.config.Daily.reset_time || '00:00';
        console.log(state.config.Daily.reset_time);
        state.config.Weekly.reset_day = state.config.Weekly.reset_day || 'monday';
        state.config.Weekly.reset_time = state.config.Weekly.reset_time || '00:00';
        
        // Générer l'interface à partir de la configuration
        renderUI();
        
        // Charger l'état sauvegardé depuis localStorage
        const savedState = loadStateFromLocalStorage();
        if (savedState) {
            state.tasks = savedState.tasks || {};
            state.currentTab = savedState.currentTab || 'daily';
            state.lastResetCheckTime = savedState.lastResetCheckTime || 0;
            state.lastResetPeriods = savedState.lastResetPeriods || {};
        }
        
        // Nettoyer les tâches orphelines (qui n'existent plus dans la config actuelle)
        cleanupOrphanTasks();
        
        // Initialiser l'état des tâches (remplira les tâches manquantes)
        initializeTaskState();
        
        // Mettre à jour les compteurs des onglets (daily/weekly)
        const { updateTabCounts } = await import('./ui/uiManager.js');
        updateTabCounts();
        
        // Sélectionner l'onglet sauvegardé
        if (state.currentTab !== 'daily') {
            // Importer switchTab dynamiquement pour éviter la dépendance circulaire
            const { switchTab } = await import('./handlers/tabHandlers.js');
            switchTab(state.currentTab);
        }
        
        // Démarrer les timers
        startTimers();
        
        // Démarrer la vérification des réinitialisations
        startResetChecker();
        
        console.log('GW2Todo initialized successfully');
    } catch (error) {
        console.error('Initialization error:', error);
    }
}

// ============================================
// Initialization
// ============================================

// Ajouter l'animation CSS
addProgressAnimationCSS();

// Démarrer l'application quand le DOM est prêt
document.addEventListener('DOMContentLoaded', init);

// Nettoyer les timers quand la page est déchargée
window.addEventListener('beforeunload', () => {
    if (state.timers.interval) {
        clearInterval(state.timers.interval);
    }
    if (state.timers.resetInterval) {
        clearInterval(state.timers.resetInterval);
    }
    if (state.timers.suggestionsInterval) {
        clearInterval(state.timers.suggestionsInterval);
    }
    // Sauvegarder une dernière fois avant de quitter
    saveStateToLocalStorage();
});

export default {
    init
};
