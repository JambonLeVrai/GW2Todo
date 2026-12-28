/**
 * @module ui/uiManager
 * 
 * Gestion de l'interface utilisateur pour GW2Todo.
 * 
 * Ce module est responsable de :
 * - Le rendu de l'interface (colonnes, cartes, etc.)
 * - La mise à jour de l'UI des tâches
 * - La gestion des compteurs (onglets et colonnes)
 * - Le cache des éléments DOM
 */

import { state } from '../state/stateManager.js';
import { getTasksByFrequencyAndCategory } from '../config/configManager.js';
import { formatLongTimeRemaining, getTimeUntil, getNextResetForFrequency, getNextEventTime } from '../utils/timeUtils.js';

// ============================================
// DOM Elements Cache
// ============================================

/**
 * Cache des éléments DOM
 * @type {Object}
 */
export const elements = {
    tabs: null,
    tabPanes: null,
    dailyColumns: null,
    weeklyColumns: null,
    dailyResetTimer: null,
    dailyResetValue: null,
    weeklyResetTimer: null,
    weeklyResetValue: null,
    btnEditConfig: null
};

/**
 * Met en cache les éléments DOM
 */
export function cacheElements() {
    elements.tabs = document.querySelectorAll('.tabs__tab');
    elements.tabPanes = document.querySelectorAll('.tab-pane');
    elements.dailyColumns = document.getElementById('dailyColumns');
    elements.weeklyColumns = document.getElementById('weeklyColumns');
    elements.dailyResetTimer = document.getElementById('dailyResetTimer');
    elements.dailyResetValue = document.getElementById('dailyResetValue');
    elements.weeklyResetTimer = document.getElementById('weeklyResetTimer');
    elements.weeklyResetValue = document.getElementById('weeklyResetValue');
    elements.btnEditConfig = document.getElementById('btnEditConfig');
}

// ============================================
// UI Rendering
// ============================================

/**
 * Rendre toute l'interface à partir de la configuration
 */
export function renderUI() {
    if (!state.config) return;
    
    // Obtenir les tâches groupées par fréquence et catégorie
    const tasksByFreqAndCat = getTasksByFrequencyAndCategory(state.config);
    
    // Rendre les colonnes Daily
    renderColumns('daily', tasksByFreqAndCat.daily, elements.dailyColumns);
    
    // Rendre les colonnes Weekly
    renderColumns('weekly', tasksByFreqAndCat.weekly, elements.weeklyColumns);
}

/**
 * Rendre les colonnes pour une fréquence donnée
 * 
 * @param {string} frequency - 'daily' ou 'weekly'
 * @param {Object} tasksByCategory - Tâches groupées par catégorie
 * @param {HTMLElement} container - Conteneur où rendre les colonnes
 */
export function renderColumns(frequency, tasksByCategory, container) {
    if (!container) return;
    
    // Effacer le contenu existant
    container.innerHTML = '';
    
    // Définir l'ordre des catégories
    const categories = ['solo', 'overworld_group', 'organized_group'];
    
    for (const category of categories) {
        const tasks = tasksByCategory[category] || [];
        
        // Ne pas rendre les colonnes vides
        if (tasks.length === 0) continue;
        
        // Créer la colonne
        const column = createColumn(category, tasks, frequency);
        container.appendChild(column);
    }
}

/**
 * Crée une colonne avec ses tâches
 * 
 * @param {string} category - La catégorie
 * @param {Array} tasks - Les tâches à afficher
 * @param {string} frequency - La fréquence
 * @returns {HTMLElement} L'élément colonne
 */
export function createColumn(category, tasks, frequency) {
    const column = document.createElement('div');
    column.className = 'column';
    column.dataset.category = category;
    
    // Créer le titre de la colonne
    const title = createColumnTitle(category, frequency, tasks);
    column.appendChild(title);
    
    // Créer le conteneur des tâches
    const tasksContainer = document.createElement('div');
    tasksContainer.className = 'column__tasks';
    tasksContainer.id = `${frequency}${category}Tasks`;
    
    // Créer les cartes pour chaque tâche
    for (const task of tasks) {
        const card = createCard(task, frequency);
        tasksContainer.appendChild(card);
    }
    
    column.appendChild(tasksContainer);
    
    return column;
}

/**
 * Crée le titre d'une colonne
 * 
 * @param {string} category - La catégorie
 * @param {string} frequency - La fréquence
 * @param {Array} tasks - Les tâches de la colonne
 * @returns {HTMLElement} L'élément titre
 */
export function createColumnTitle(category, frequency, tasks) {
    const title = document.createElement('h2');
    title.className = 'column__title';
    
    // Icônes par catégorie
    const icons = {
        solo: '&#128100;',
        overworld_group: '&#127759;',
        organized_group: '&#127968;'
    };
    
    // Noms affichés
    const displayNames = {
        solo: 'Solo',
        overworld_group: 'Overworld Group',
        organized_group: 'Organized Group'
    };
    
    const total = tasks.length;
    const completed = tasks.filter(t => {
        const taskId = `${frequency}_${t.title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}`;
        const taskState = state.tasks[taskId];
        return taskState && taskState.count >= taskState.maxCount;
    }).length;
    
    title.innerHTML = `
        <span class="column__icon">${icons[category] || ''}</span>
        <span class="column__name">${displayNames[category] || category}</span>
        <span class="column__badge" id="${frequency}${capitalizeFirstLetter(category)}Count">${completed}/${total}</span>
    `;
    
    return title;
}

/**
 * Met en majuscule la première lettre d'un mot
 * @param {string} str - Le mot à transformer
 * @returns {string} Le mot avec la première lettre en majuscule
 */
function capitalizeFirstLetter(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Crée une carte de tâche
 * 
 * @param {Object} task - La tâche
 * @param {string} frequency - La fréquence
 * @returns {HTMLElement} L'élément carte
 */
export function createCard(task, frequency) {
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.taskId = `${frequency}_${task.title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}`;
    card.dataset.frequency = frequency;
    card.dataset.category = task.category;
    card.dataset.maxCount = task.max_count || 1;
    
    // Ajouter data-event-times si la tâche a des event_times
    if (task.event_times && task.event_times.length > 0) {
        card.dataset.eventTimes = 'true';
    }
    
    // Créer le header
    const header = createCardHeader(task);
    card.appendChild(header);
    
    // Créer le body
    const body = createCardBody(task);
    card.appendChild(body);
    
    // Créer le footer (seulement si max_count > 1)
    if (task.max_count > 1) {
        const footer = createCardFooter(task);
        card.appendChild(footer);
    }
    
    return card;
}

/**
 * Crée le header d'une carte
 * 
 * @param {Object} task - La tâche
 * @returns {HTMLElement} L'élément header
 */
export function createCardHeader(task) {
    const header = document.createElement('div');
    header.className = 'card__header';
    
    const title = document.createElement('h3');
    title.className = 'card__title';
    title.textContent = task.title;
    header.appendChild(title);
    
    // Ajouter le bouton waypoint si présent
    if (task.waypoint) {
        const waypointBtn = document.createElement('button');
        waypointBtn.type = 'button';
        waypointBtn.className = 'card__waypoint btn--tiny';
        waypointBtn.title = `Copy Waypoint: ${task.waypoint}`;
        waypointBtn.dataset.waypoint = task.waypoint;
        waypointBtn.innerHTML = '&#128161;';
        header.appendChild(waypointBtn);
    }
    
    return header;
}

/**
 * Crée le body d'une carte
 * 
 * @param {Object} task - La tâche
 * @returns {HTMLElement} L'élément body
 */
export function createCardBody(task) {
    const body = document.createElement('div');
    body.className = 'card__body';
    
    // Ajouter la description si elle existe
    if (task.description) {
        const description = document.createElement('p');
        description.className = 'card__description';
        description.textContent = task.description;
        body.appendChild(description);
    }
    
    // Ajouter le progress
    const progress = document.createElement('div');
    progress.className = 'card__progress';
    
    const progressLabel = document.createElement('span');
    progressLabel.className = 'card__progress-label';
    progressLabel.textContent = task.max_count > 1 ? 'Progress:' : 'Status:';
    
    const progressValue = document.createElement('span');
    progressValue.className = 'card__progress-value';
    progressValue.id = `${task.id}_progress`;
    progressValue.textContent = `0/${task.max_count || 1}`;
    
    progress.appendChild(progressLabel);
    progress.appendChild(progressValue);
    body.appendChild(progress);
    
    // Ajouter le timer d'event si la tâche a des event_times
    if (task.event_times && task.event_times.length > 0) {
        const eventTimer = document.createElement('div');
        eventTimer.className = 'card__event-timer';
        eventTimer.id = `${task.id}_event_timer`;
        eventTimer.innerHTML = '<span class="card__event-timer-icon">&#128337;</span><span class="card__event-timer-text">Loading...</span>';
        body.appendChild(eventTimer);
    }
    
    return body;
}

/**
 * Crée le footer d'une carte (boutons d'action)
 * 
 * @param {Object} task - La tâche
 * @returns {HTMLElement} L'élément footer
 */
export function createCardFooter(task) {
    const footer = document.createElement('div');
    footer.className = 'card__footer';
    
    const actions = [
        { type: 'decrement', icon: '&#8722;', title: 'Decrement' },
        { type: 'reset', icon: '&#8634;', title: 'Reset' },
        { type: 'complete', icon: '&#10003;', title: 'Complete', primary: true }
    ];
    
    for (const action of actions) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `card__action card__action--${action.type} btn--tiny`;
        if (action.primary) {
            button.classList.add('btn--primary');
        }
        button.title = action.title;
        button.innerHTML = action.icon;
        footer.appendChild(button);
    }
    
    return footer;
}

// ============================================
// UI Updates
// ============================================

/**
 * Met à jour l'UI d'une carte
 * 
 * @param {HTMLElement} card - La carte
 * @param {Object} taskState - L'état de la tâche
 */
export function updateCardUI(card, taskState) {
    // Mettre à jour le progress
    const progressElement = card.querySelector('.card__progress-value');
    if (progressElement) {
        progressElement.textContent = `${taskState.count}/${taskState.maxCount}`;
    }
    
    // Mettre à jour l'état visuel
    const isCompleted = taskState.count >= taskState.maxCount;
    card.classList.toggle('card--completed', isCompleted);
    card.classList.toggle('card--due-today', taskState.frequency === 'daily');
    
    // Mettre à jour l'état du bouton decrement (désactivé si count = 0)
    const decrementButton = card.querySelector('.card__action--decrement');
    if (decrementButton) {
        decrementButton.disabled = taskState.count === 0;
    }
    
    // Animation du compteur
    const progressValue = card.querySelector('.card__progress-value');
    if (progressValue && taskState.count > 0 && taskState.count < taskState.maxCount) {
        progressValue.classList.add('card__progress-value--animated');
        setTimeout(() => {
            progressValue.classList.remove('card__progress-value--animated');
        }, 300);
    }
    
    // Mettre à jour le timer d'event si la tâche a des event_times
    if (taskState.event_times && taskState.event_times.length > 0) {
        updateEventTimer(card, taskState);
    }
    
    // Mettre à jour les compteurs
    updateTabCounts();
}

// ============================================
// Tab Counts
// ============================================

/**
 * Met à jour les compteurs des onglets et colonnes
 */
export function updateTabCounts() {
    const allTasks = Object.values(state.tasks);
    
    // Compter les tâches daily
    const dailyTasks = allTasks.filter(t => t.frequency === 'daily');
    const dailyTotal = dailyTasks.length;
    const dailyCompleted = dailyTasks.filter(t => t.count >= t.maxCount).length;
    
    const dailyCountElement = document.getElementById('dailyCount');
    if (dailyCountElement) {
        dailyCountElement.textContent = `${dailyCompleted}/${dailyTotal}`;
    }
    
    // Compter les tâches weekly
    const weeklyTasks = allTasks.filter(t => t.frequency === 'weekly');
    const weeklyTotal = weeklyTasks.length;
    const weeklyCompleted = weeklyTasks.filter(t => t.count >= t.maxCount).length;
    
    const weeklyCountElement = document.getElementById('weeklyCount');
    if (weeklyCountElement) {
        weeklyCountElement.textContent = `${weeklyCompleted}/${weeklyTotal}`;
    }
    
    // Mettre à jour les compteurs de colonne
    updateColumnCounts();
}

/**
 * Met à jour les compteurs des colonnes
 */
export function updateColumnCounts() {
    const categories = ['solo', 'overworld_group', 'organized_group'];
    const frequency = state.currentTab;
    
    for (const category of categories) {
        const tasks = Object.values(state.tasks).filter(
            t => t.frequency === frequency && t.category === category
        );
        const total = tasks.length;
        const completed = tasks.filter(t => t.count >= t.maxCount).length;
        
        const elementId = `${frequency}${capitalizeFirstLetter(category)}Count`;
        const countElement = document.getElementById(elementId);
        if (countElement) {
            countElement.textContent = `${completed}/${total}`;
        }
    }
}

// ============================================
// Timers
// ============================================

/**
 * Démarre les timers
 */
export function startTimers() {
    updateResetTimers();
    updateAllEventTimers();
    
    if (state.timers.interval) {
        clearInterval(state.timers.interval);
    }
    
    state.timers.interval = setInterval(() => {
        updateResetTimers();
        updateAllEventTimers();
    }, 1000);
}

/**
 * Met à jour tous les timers d'event sur les cartes
 */
export function updateAllEventTimers() {
    const cards = document.querySelectorAll('.card[data-event-times]');
    
    cards.forEach(card => {
        const taskId = card.dataset.taskId;
        const task = state.tasks[taskId];
        
        if (task && task.event_times && task.event_times.length > 0) {
            updateEventTimer(card, task);
        }
    });
}

/**
 * Met à jour le timer d'event pour une carte spécifique
 * @param {HTMLElement} card - La carte
 * @param {Object} task - La tâche avec event_times et event_day
 */
export function updateEventTimer(card, task) {
    if (!task.event_times || task.event_times.length === 0) return;
    
    const timerElement = card.querySelector('.card__event-timer');
    if (!timerElement) return;
    
    const nextEvent = getNextEventTime(task.event_times, task.event_day);
    
    if (nextEvent) {
        const timeTextElement = timerElement.querySelector('.card__event-timer-text');
        if (timeTextElement) {
            // Afficher le jour et l'heure si event_day est spécifié, sinon juste l'heure
            const displayText = task.event_day 
                ? `Next: ${nextEvent.dayName}, ${nextEvent.timeString} in ${formatLongTimeRemaining(nextEvent.timeUntil)}`
                : `Next: ${nextEvent.timeString} in ${formatLongTimeRemaining(nextEvent.timeUntil)}`;
            timeTextElement.textContent = displayText;
        }
    }
}

/**
 * Met à jour les timers de reset globaux
 */
export function updateResetTimers() {
    // Mettre à jour le timer daily
    if (elements.dailyResetValue) {
        const nextDailyReset = getNextResetForFrequency('daily');
        const timeRemaining = getTimeUntil(nextDailyReset);
        elements.dailyResetValue.textContent = formatLongTimeRemaining(timeRemaining);
    }
    
    // Mettre à jour le timer weekly
    if (elements.weeklyResetValue) {
        const nextWeeklyReset = getNextResetForFrequency('weekly');
        const timeRemaining = getTimeUntil(nextWeeklyReset);
        elements.weeklyResetValue.textContent = formatLongTimeRemaining(timeRemaining);
    }
}

// ============================================
// CSS Animation
// ============================================

/**
 * Ajoute le CSS pour l'animation du progress
 */
export function addProgressAnimationCSS() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes progressPulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.1); }
        }
        .card__progress-value--animated {
            animation: progressPulse 0.3s ease;
            display: inline-block;
        }
    `;
    document.head.appendChild(style);
}

export default {
    elements,
    cacheElements,
    renderUI,
    renderColumns,
    createColumn,
    createCard,
    createCardHeader,
    createCardBody,
    createCardFooter,
    createColumnTitle,
    updateCardUI,
    updateTabCounts,
    updateColumnCounts,
    startTimers,
    updateResetTimers,
    updateAllEventTimers,
    updateEventTimer,
    addProgressAnimationCSS
};
