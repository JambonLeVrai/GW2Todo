/**
 * @module tasks/taskManager
 * 
 * Gestion complète des tâches pour GW2Todo.
 * 
 * Ce module est responsable de :
 * - La gestion de l'état des tâches
 * - Les actions sur les tâches (toggle, increment, decrement, reset, complete)
 * - La vérification et réinitialisation automatique des tâches
 * - L'initialisation de l'état des tâches
 */

import { state, saveStateToLocalStorage } from '../state/stateManager.js';
import { getNextResetTime, getLastResetTime } from '../utils/timeUtils.js';
import { updateCardUI, updateTabCounts } from '../ui/uiManager.js';

// ============================================
// Task Reset Management
// ============================================

/**
 * Vérifie si une tâche doit être réinitialisée
 * 
 * @param {Object} task - La tâche avec ses métadonnées
 * @returns {boolean} True si la tâche doit être réinitialisée
 */
export function shouldResetTask(task) {
    // S'assurer que la tâche a les métadonnées de reset
    if (!task.frequency) return false;
    
    // Pour les tâches weekly, s'assurer que reset_day existe
    if (task.frequency === 'weekly' && !task.reset_day) {
        task.reset_day = state.config?.Weekly?.reset_day || 'monday';
    }
    
    // Pour toutes les tâches, s'assurer que reset_time existe
    if (!task.reset_time) {
        task.reset_time = '00:00';
    }
    
    const now = new Date();
    const nextReset = getNextResetTime(task.frequency, task);
    
    // Si la prochaine réinitialisation est dans le passé ou maintenant, la tâche doit être réinitialisée
    return now >= nextReset;
}

/**
 * Réinitialise une tâche si nécessaire
 * 
 * @param {string} taskId - L'ID de la tâche
 * @returns {boolean} True si la tâche a été réinitialisée
 */
export function resetTaskIfNeeded(taskId) {
    const task = state.tasks[taskId];
    if (!task) return false;
    
    if (shouldResetTask(task)) {
        task.count = 0;
        task.completed = false;
        return true;
    }
    return false;
}

/**
 * Vérifie et réinitialise toutes les tâches qui doivent l'être
 * 
 * @returns {number} Le nombre de tâches réinitialisées
 */
export function checkAndResetAllTasks() {
    const now = new Date();
    let resetCount = 0;
    const taskIds = Object.keys(state.tasks);
    console.log('checking task reset');
    
    // Initialiser lastResetPeriods si nécessaire
    if (!state.lastResetPeriods) {
        state.lastResetPeriods = {};
    }
    
    // Regrouper les tâches par fréquence
    const tasksByFrequency = {
        daily: [],
        weekly: []
    };
    
    for (const taskId of taskIds) {
        const task = state.tasks[taskId];
        
        // S'assurer que la tâche a les propriétés nécessaires
        if (!task || !task.frequency) continue;
        
        // Ajouter les métadonnées de reset si manquantes
        if (task.frequency === 'weekly' && !task.reset_day) {
            task.reset_day = state.config?.Weekly?.reset_day || 'monday';
        }
        if (!task.reset_time) {
            task.reset_time = state.config?.[task.frequency]?.reset_time || '00:00';
        }
        
        tasksByFrequency[task.frequency].push({ taskId, task });
    }
    
    // Traiter chaque fréquence séparément
    for (const frequency of Object.keys(tasksByFrequency)) {
        const frequencyTasks = tasksByFrequency[frequency];
        if (frequencyTasks.length === 0) continue;
        
        // Utiliser la première tâche comme référence pour les métadonnées de reset
        const referenceTask = frequencyTasks[0].task;
        const lastResetTime = getLastResetTime(frequency, referenceTask);
        const lastPeriod = state.lastResetPeriods[frequency] || 0;
        
        // Vérifier si cette fréquence doit être réinitialisée
        if (now >= lastResetTime && lastPeriod < lastResetTime.getTime()) {
            
            // Réinitialiser TOUTES les tâches de cette fréquence
            for (const { taskId, task } of frequencyTasks) {
                task.count = 0;
                task.completed = false;
                console.log('resetting task', task);
                resetCount++;
                
                // Mettre à jour l'UI
                const card = document.querySelector(`[data-task-id="${taskId}"]`);
                if (card) {
                    updateCardUI(card, task);
                }
            }
            
            // Mettre à jour la période de reset pour cette fréquence (UNE SEULE FOIS)
            state.lastResetPeriods[frequency] = lastResetTime.getTime();
        }
    }
    
    // Mettre à jour le timestamp de la dernière vérification
    state.lastResetCheckTime = now.getTime();
    
    if (resetCount > 0) {
        saveStateToLocalStorage();
        updateTabCounts();
    }
    
    return resetCount;
}

/**
 * Démarre la vérification périodique des réinitialisations
 */
export function startResetChecker() {
    // Vérifier immédiatement au démarrage
    checkAndResetAllTasks(false);
    
    // Puis vérifier toutes les minutes
    if (state.timers.resetInterval) {
        clearInterval(state.timers.resetInterval);
    }
    
    state.timers.resetInterval = setInterval(() => {
        checkAndResetAllTasks(true);
    }, 1000); // Toutes les secondes
}

/**
 * Arrête la vérification périodique des réinitialisations
 */
export function stopResetChecker() {
    if (state.timers.resetInterval) {
        clearInterval(state.timers.resetInterval);
        state.timers.resetInterval = null;
    }
}

// ============================================
// Task State Management
// ============================================

/**
 * Nettoie les tâches orphelines de state.tasks
 * (tâches qui n'existent plus dans la configuration actuelle)
 */
export function cleanupOrphanTasks() {
    if (!state.config || !state.tasks) return;
    
    const validTaskIds = new Set();
    
    // Collecter tous les IDs de tâches valides depuis la config
    const allConfigTasks = [
        ...(state.config.Daily?.tasks || []),
        ...(state.config.Weekly?.tasks || [])
    ];
    
    for (const task of allConfigTasks) {
        const taskId = `${task.frequency || 'daily'}_${task.title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}`;
        validTaskIds.add(taskId);
    }
    
    // Supprimer les tâches orphelines
    for (const taskId of Object.keys(state.tasks)) {
        if (!validTaskIds.has(taskId)) {
            delete state.tasks[taskId];
        }
    }
}

/**
 * Initialise l'état des tâches à partir du DOM
 */
export function initializeTaskState() {
    const cards = document.querySelectorAll('.card');
    
    cards.forEach(card => {
        const taskId = card.dataset.taskId;
        const frequency = card.dataset.frequency;
        const category = card.dataset.category;
        const maxCount = parseInt(card.dataset.maxCount) || 1;
        
        // Trouver la tâche dans la config
        const configTasks = state.config?.[frequency.charAt(0).toUpperCase() + frequency.slice(1)]?.tasks || [];
        const configTask = configTasks.find(t => 
            `${frequency}_${t.title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}` === taskId
        );
        
        // Initialiser l'état de la tâche
        if (!state.tasks[taskId]) {
            // Obtenir les paramètres de reset depuis la config
            let resetDay = null;
            let resetTime = '00:00';
            
            if (frequency === 'weekly') {
                resetDay = state.config?.Weekly?.reset_day || 'monday';
                resetTime = state.config?.Weekly?.reset_time || '00:00';
            } else if (frequency === 'daily') {
                resetTime = state.config?.Daily?.reset_time || '00:00';
            }
            
            state.tasks[taskId] = {
                id: taskId,
                frequency: frequency,
                category: category,
                count: 0,
                maxCount: maxCount,
                completed: false,
                waypoint: configTask?.waypoint || null,
                event_times: configTask?.event_times || [],
                event_day: configTask?.event_day || null,
                reset_day: resetDay,
                reset_time: resetTime
            };
        } else {
            // Mettre à jour les métadonnées de reset pour les tâches existantes (chargées depuis localStorage)
            // Toujours mettre à jour pour prendre en compte les changements de configuration
            if (frequency === 'weekly') {
                state.tasks[taskId].reset_day = state.config?.Weekly?.reset_day || 'monday';
                state.tasks[taskId].reset_time = state.config?.Weekly?.reset_time || '00:00';
                state.tasks[taskId].event_day = configTask?.event_day || null;
            } else if (frequency === 'daily') {
                state.tasks[taskId].reset_day = null;
                state.tasks[taskId].reset_time = state.config?.Daily?.reset_time || '00:00';
                state.tasks[taskId].event_day = null;
            }
        }
        
        // Mettre à jour l'UI de la carte
        updateCardUI(card, state.tasks[taskId]);
    });
}

// ============================================
// Task Actions
// ============================================

/**
 * Toggle une tâche
 * 
 * @param {string} taskId - L'ID de la tâche
 */
export function toggleTask(taskId) {
    const task = state.tasks[taskId];
    if (!task) return;
    
    if (task.count >= task.maxCount) {
        task.count = 0;
        task.completed = false;
    } else {
        task.count = Math.min(task.count + 1, task.maxCount);
        task.completed = task.count >= task.maxCount;
    }
    
    updateTaskUI(taskId);
    saveStateToLocalStorage();
}

/**
 * Décrémente une tâche
 * 
 * @param {string} taskId - L'ID de la tâche
 */
export function decrementTask(taskId) {
    const task = state.tasks[taskId];
    if (!task) return;
    
    if (task.count > 0) {
        task.count = Math.max(task.count - 1, 0);
        task.completed = task.count >= task.maxCount;
        updateTaskUI(taskId);
        saveStateToLocalStorage();
    }
}

/**
 * Réinitialise une tâche
 * 
 * @param {string} taskId - L'ID de la tâche
 */
export function resetTask(taskId) {
    const task = state.tasks[taskId];
    if (!task) return;
    
    task.count = 0;
    task.completed = false;
    updateTaskUI(taskId);
    saveStateToLocalStorage();
}

/**
 * Complète une tâche
 * 
 * @param {string} taskId - L'ID de la tâche
 */
export function completeTask(taskId) {
    const task = state.tasks[taskId];
    if (!task) return;
    
    task.count = task.maxCount;
    task.completed = true;
    updateTaskUI(taskId);
    saveStateToLocalStorage();
}

/**
 * Met à jour l'UI d'une tâche
 * 
 * @param {string} taskId - L'ID de la tâche
 */
export function updateTaskUI(taskId) {
    const task = state.tasks[taskId];
    if (!task) return;
    
    const card = document.querySelector(`[data-task-id="${taskId}"]`);
    if (card) {
        updateCardUI(card, task);
    }
}

/**
 * Retourne le titre d'une tâche
 * 
 * @param {string} taskId - L'ID de la tâche
 * @returns {string} Le titre
 */
export function getTaskTitle(taskId) {
    const card = document.querySelector(`[data-task-id="${taskId}"]`);
    if (card) {
        const titleElement = card.querySelector('.card__title');
        if (titleElement) {
            return titleElement.textContent.trim();
        }
    }
    return taskId;
}

export default {
    shouldResetTask,
    resetTaskIfNeeded,
    checkAndResetAllTasks,
    startResetChecker,
    stopResetChecker,
    cleanupOrphanTasks,
    initializeTaskState,
    toggleTask,
    decrementTask,
    resetTask,
    completeTask,
    updateTaskUI,
    getTaskTitle
};
