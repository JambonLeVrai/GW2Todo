/**
 * @module handlers/tabHandlers
 * 
 * Gestion du changement d'onglet pour GW2Todo.
 */

import { state, saveStateToLocalStorage } from '../state/stateManager.js';
import { elements } from '../ui/uiManager.js';

/**
 * Change d'onglet
 * 
 * @param {string} tabId - L'ID de l'onglet
 */
export async function switchTab(tabId) {
    state.currentTab = tabId;
    
    // Mettre à jour les onglets
    if (elements.tabs) {
        elements.tabs.forEach(tab => {
            tab.classList.toggle('tabs__tab--active', tab.dataset.tab === tabId);
        });
    }
    
    // Mettre à jour les panes
    if (elements.tabPanes) {
        elements.tabPanes.forEach(pane => {
            pane.classList.toggle('tab-pane--active', pane.id === `${tabId}Pane`);
        });
    }
    
    // Rafraîchir les suggestions quand on ouvre l'onglet
    if (tabId === 'suggestions') {
        const { refreshSuggestions } = await import('../ui/suggestionsPanel.js');
        refreshSuggestions();
    }
    
    // Sauvegarder l'onglet courant
    saveStateToLocalStorage();
}

export default {
    switchTab
};
