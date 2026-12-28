/**
 * @module handlers/eventHandlers
 * 
 * Gestion des événements pour GW2Todo.
 * 
 * Ce module est responsable de :
 * - La configuration de tous les écouteurs d'événements
 * - La gestion des clics sur les cartes et boutons d'action
 * - La gestion du changement d'onglet
 * - L'ouverture de l'éditeur de configuration
 */

import { elements } from '../ui/uiManager.js';
import { openConfigEditor } from '../ui/configEditor.js';
import {
    toggleTask,
    decrementTask,
    resetTask,
    completeTask
} from '../tasks/taskManager.js';

// ============================================
// Event Listeners Setup
// ============================================

/**
 * Configure tous les écouteurs d'événements
 */
export function setupEventListeners() {
    // Tab switching - import dynamique pour éviter les dépendances circulaires
    if (elements.tabs) {
        elements.tabs.forEach(tab => {
            tab.addEventListener('click', async () => {
                const { switchTab } = await import('./tabHandlers.js');
                switchTab(tab.dataset.tab);
            });
        });
    }
    
    // Edit config button
    if (elements.btnEditConfig) {
        elements.btnEditConfig.addEventListener('click', openConfigEditor);
    }
    
    // Card interactions (délegation d'événements)
    document.addEventListener('click', handleDocumentClick);
}

// ============================================
// Card Click Handlers
// ============================================

/**
 * Gère les clics sur le document (délegation)
 */
export function handleDocumentClick(event) {
    // Clic sur un bouton d'action dans une carte (à vérifier en premier)
    const actionBtn = event.target.closest('.card__action');
    if (actionBtn) {
        handleActionClick(event, actionBtn);
        return;
    }
    
    // Clic sur un bouton waypoint
    const waypointBtn = event.target.closest('[data-waypoint]');
    if (waypointBtn) {
        handleWaypointClick(waypointBtn);
        return;
    }
    
    // Clic sur une carte (mais pas sur un bouton enfant)
    const card = event.target.closest('.card');
    if (card) {
        handleCardClick(event, card);
        return;
    }
}

/**
 * Gère le clic sur une carte
 */
export function handleCardClick(event, card) {
    // Vérifier que le clic n'est pas sur un bouton enfant
    const actionButton = event.target.closest('.card__action');
    const waypointButton = event.target.closest('[data-waypoint]');
    if (actionButton || waypointButton) return;
    
    const taskId = card.dataset.taskId;
    if (taskId) {
        toggleTask(taskId);
    }
}

/**
 * Gère le clic sur un bouton waypoint
 */
export function handleWaypointClick(waypointBtn) {
    const waypoint = waypointBtn.dataset.waypoint;
    if (waypoint) {
        // Copie simple dans le presse-papier
        navigator.clipboard.writeText(waypoint).catch(err => {
            console.error('Failed to copy:', err);
        });
        
        // Animation de feedback
        waypointBtn.style.transform = 'scale(0.8)';
        setTimeout(() => {
            waypointBtn.style.transform = '';
        }, 200);
    }
}

/**
 * Gère le clic sur un bouton d'action
 */
export function handleActionClick(event, actionBtn) {
    const card = actionBtn.closest('.card');
    if (!card) return;
    
    const taskId = card.dataset.taskId;
    if (!taskId) return;
    
    const action = actionBtn.classList.contains('card__action--decrement') ? 'decrement' :
                  actionBtn.classList.contains('card__action--reset') ? 'reset' :
                  'complete';
    
    switch (action) {
        case 'decrement':
            decrementTask(taskId);
            break;
        case 'reset':
            resetTask(taskId);
            break;
        case 'complete':
            completeTask(taskId);
            break;
    }
    
    event.stopPropagation();
}

export default {
    setupEventListeners,
    handleDocumentClick,
    handleCardClick,
    handleWaypointClick,
    handleActionClick
};
