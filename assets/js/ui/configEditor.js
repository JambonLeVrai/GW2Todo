/**
 * @module ui/configEditor
 * 
 * Éditeur de configuration pour GW2Todo.
 * 
 * Ce module permet de :
 * - Afficher une modal pour éditer la configuration
 * - Modifier, ajouter, supprimer des tâches
 * - Exporter la configuration vers defaultConfig.toml
 */

import { state, saveStateToLocalStorage, loadStateFromLocalStorage } from '../state/stateManager.js';
import { exportConfigToString } from '../config/configManager.js';
import { getApiKey, setApiKey, validateApiKey } from '../api/gw2Api.js';

// ============================================
// State de l'éditeur
// ============================================

/**
 * État de l'éditeur de configuration
 * @type {Object}
 */
const editorState = {
    currentTab: 'daily',
    editingTask: null,
    editingTaskIndex: -1,
    editingFrequency: null
};

// ============================================
// Éléments DOM de l'éditeur
// ============================================

const editorElements = {
    modal: null,
    overlay: null,
    closeBtn: null,
    cancelBtn: null,
    saveBtn: null,
    tabs: null,
    panels: null,
    dailyTaskList: null,
    weeklyTaskList: null,
    dailyResetTime: null,
    weeklyResetTime: null,
    weeklyResetDay: null,
    addDailyTaskBtn: null,
    addWeeklyTaskBtn: null
};

/**
 * Initialise les références aux éléments DOM
 */
export function initEditorElements() {
    editorElements.modal = document.getElementById('configEditorModal');
    editorElements.overlay = document.querySelector('.modal__overlay');
    editorElements.closeBtn = document.getElementById('closeConfigEditor');
    editorElements.cancelBtn = document.getElementById('cancelConfigEdit');
    editorElements.saveBtn = document.getElementById('saveConfigEdit');
    editorElements.tabs = document.querySelectorAll('.config-tab');
    editorElements.panels = document.querySelectorAll('.config-panel');
    editorElements.dailyTaskList = document.getElementById('dailyTaskList');
    editorElements.weeklyTaskList = document.getElementById('weeklyTaskList');
    editorElements.dailyResetTime = document.getElementById('dailyResetTime');
    editorElements.weeklyResetTime = document.getElementById('weeklyResetTime');
    editorElements.weeklyResetDay = document.getElementById('weeklyResetDay');
    editorElements.addDailyTaskBtn = document.getElementById('addDailyTask');
    editorElements.addWeeklyTaskBtn = document.getElementById('addWeeklyTask');
}

// ============================================
// Ouverture/Fermeture de la modal
// ============================================

/**
 * Ouvre l'éditeur de configuration
 */
export function openConfigEditor() {
    if (!state.config || !editorElements.modal) return;
    
    // Charger la configuration actuelle
    loadConfigToEditor();

    // Pré-remplir la clé API enregistrée
    const apiKeyInput = document.getElementById('apiKeyInput');
    if (apiKeyInput) apiKeyInput.value = getApiKey();
    const apiKeyStatus = document.getElementById('apiKeyStatus');
    if (apiKeyStatus) apiKeyStatus.textContent = getApiKey() ? 'Une clé est enregistrée localement.' : '';

    // Afficher la modal
    editorElements.modal.classList.add('modal--active');
    document.body.style.overflow = 'hidden';
}

/**
 * Ferme l'éditeur de configuration
 */
export function closeConfigEditor() {
    if (!editorElements.modal) return;
    
    editorElements.modal.classList.remove('modal--active');
    document.body.style.overflow = '';
    editorState.editingTask = null;
    editorState.editingTaskIndex = -1;
}

// ============================================
// Chargement de la configuration
// ============================================

/**
 * Charge la configuration actuelle dans l'éditeur
 */
function loadConfigToEditor() {
    if (!state.config) return;
    
    // Charger les temps de reset
    if (editorElements.dailyResetTime) {
        editorElements.dailyResetTime.value = state.config.Daily.reset_time || '00:00';
    }
    
    if (editorElements.weeklyResetTime) {
        editorElements.weeklyResetTime.value = state.config.Weekly.reset_time || '00:00';
    }
    
    if (editorElements.weeklyResetDay) {
        editorElements.weeklyResetDay.value = state.config.Weekly.reset_day || 'monday';
    }
    
    // Charger les tâches
    renderTaskList('daily', state.config.Daily.tasks || []);
    renderTaskList('weekly', state.config.Weekly.tasks || []);
    
    // Sélectionner le premier onglet
    switchEditorTab('daily');
}

// ============================================
// Rendu des listes de tâches
// ============================================

/**
 * Rend une liste de tâches dans l'éditeur
 * @param {string} frequency - 'daily' ou 'weekly'
 * @param {Array} tasks - Liste des tâches
 */
function renderTaskList(frequency, tasks) {
    const container = frequency === 'daily' ? editorElements.dailyTaskList : editorElements.weeklyTaskList;
    if (!container) return;
    
    container.innerHTML = '';
    
    tasks.forEach((task, index) => {
        const taskElement = createTaskEditorElement(task, frequency, index);
        container.appendChild(taskElement);
    });
}

/**
 * Crée un élément d'édition pour une tâche
 * @param {Object} task - La tâche
 * @param {string} frequency - La fréquence
 * @param {number} index - L'index
 * @returns {HTMLElement}
 */
function createTaskEditorElement(task, frequency, index) {
    const taskDiv = document.createElement('div');
    taskDiv.className = 'config-task';
    taskDiv.dataset.frequency = frequency;
    taskDiv.dataset.index = index;
    
    const categories = ['solo', 'overworld_group', 'organized_group'];
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    // Formater le nom du jour pour l'affichage
    const formatDay = (day) => {
        return day.charAt(0).toUpperCase() + day.slice(1);
    };
    
    // Construire les options pour event_day
    const dayOptions = days.map(day => 
        `<option value="${day}" ${task.event_day === day ? 'selected' : ''}>${formatDay(day)}</option>`
    ).join('');
    
    // Ajouter une option "Every day" (null)
    const eventDaySelect = task.event_day ? 
        `<select class="config-task__eventday config-input">
            <option value="">Every day</option>
            ${dayOptions}
        </select>` :
        `<select class="config-task__eventday config-input">
            <option value="" selected>Every day</option>
            ${dayOptions}
        </select>`;
    
    // Afficher le sélecteur event_day seulement pour les tâches weekly
    const eventDayRow = frequency === 'weekly' ? `
            <div class="config-row">
                <label class="config-label">
                    Event Day:
                    ${eventDaySelect}
                </label>
            </div>
    ` : '';
    
    taskDiv.innerHTML = `
        <div class="config-task__header">
            <input type="text" class="config-task__title config-input" value="${escapeHtml(task.title || '')}" placeholder="Task title">
            <div class="config-task__actions">
                <button class="btn--tiny btn--danger config-task__delete" title="Delete">&#10005;</button>
            </div>
        </div>
        <div class="config-task__body">
            <div class="config-row">
                <label class="config-label">
                    Description:
                    <input type="text" class="config-task__description config-input" value="${escapeHtml(task.description || '')}" placeholder="Description">
                </label>
            </div>
            <div class="config-row">
                <label class="config-label">
                    Category:
                    <select class="config-task__category config-input">
                        ${categories.map(cat => `<option value="${cat}" ${task.category === cat ? 'selected' : ''}>${formatCategory(cat)}</option>`).join('')}
                    </select>
                </label>
                <label class="config-label">
                    Max Count:
                    <input type="number" class="config-task__maxcount config-input" value="${task.max_count || 1}" min="1">
                </label>
            </div>
            <div class="config-row">
                <label class="config-label">
                    Waypoint:
                    <input type="text" class="config-task__waypoint config-input" value="${escapeHtml(task.waypoint || '')}" placeholder="[&XXXX=]">
                </label>
            </div>
            <div class="config-row">
                <label class="config-label">
                    Event Times (comma separated, HH:MM):
                    <input type="text" class="config-task__eventtimes config-input" value="${task.event_times ? task.event_times.join(', ') : ''}" placeholder="00:00, 12:00">
                </label>
            </div>
            ${eventDayRow}
            <div class="config-row event-generator-row">
                <span class="config-label">Auto-generate:</span>
                <div class="event-generator-controls">
                    <input type="text" class="config-task__eventstart config-input config-input--time" value="00:00" placeholder="HH:MM" pattern="[0-9]{2}:[0-9]{2}" maxlength="5" title="Sample time">
                    <input type="text" class="config-task__eventinterval config-input config-input--time" value="03:00" placeholder="HH:MM" pattern="[0-9]{2}:[0-9]{2}" maxlength="5" title="Interval">
                    <button class="btn--tiny btn--primary config-task__generate" title="Generate event times">Generate</button>
                </div>
            </div>
        </div>
    `;
    
    // Ajouter les écouteurs
    const deleteBtn = taskDiv.querySelector('.config-task__delete');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => deleteTask(frequency, index));
    }
    
    // Ajouter l'écouteur pour le bouton Generate
    const generateBtn = taskDiv.querySelector('.config-task__generate');
    if (generateBtn) {
        generateBtn.addEventListener('click', () => {
            generateEventTimes(taskDiv);
        });
    }
    
    return taskDiv;
}

/**
 * Génère automatiquement les event times à partir d'une heure exemple et d'un intervalle
 * Exemple: heure=04:20, interval=02:00 → 00:20, 02:20, 04:20, 06:20, ..., 22:20
 * @param {HTMLElement} taskElement - L'élément de tâche
 */
function generateEventTimes(taskElement) {
    const sampleInput = taskElement.querySelector('.config-task__eventstart');
    const intervalInput = taskElement.querySelector('.config-task__eventinterval');
    const eventTimesInput = taskElement.querySelector('.config-task__eventtimes');
    
    if (!sampleInput || !intervalInput || !eventTimesInput) return;
    
    const sampleTime = sampleInput.value || '00:00';
    const intervalTime = intervalInput.value || '03:00';
    
    // Parser les heures
    const [sampleHours, sampleMinutes] = parseTimeString(sampleTime);
    const [intervalHours, intervalMinutes] = parseTimeString(intervalTime);
    
    // Convertir l'intervalle en minutes
    const intervalTotalMinutes = intervalHours * 60 + intervalMinutes;
    if (intervalTotalMinutes === 0) return;
    
    const times = [];
    const seen = new Set();
    
    // Commencer à l'heure exemple complète
    let currentMinutes = sampleHours * 60 + sampleMinutes;
    
    // Générer tous les horaires de la journée avec l'intervalle
    // en faisant le tour de la journée (modulo 24h)
    while (!seen.has(currentMinutes)) {
        seen.add(currentMinutes);
        
        const hours = Math.floor(currentMinutes / 60) % 24;
        const minutes = currentMinutes % 60;
        const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
        times.push(timeStr);
        
        // Passer à l'heure suivante (modulo 24h pour faire le tour)
        currentMinutes = (currentMinutes + intervalTotalMinutes) % (24 * 60);
    }
    
    // Mettre à jour le champ event times
    eventTimesInput.value = times.join(', ');
}

/**
 * Parse une chaîne de temps HH:MM
 * @param {string} timeString
 * @returns {Array<number>} [heures, minutes]
 */
function parseTimeString(timeString) {
    const [hours, minutes] = timeString.split(':').map(Number);
    return [hours || 0, minutes || 0];
}

/**
 * Formate une chaîne de temps au format HH:MM (24h)
 * @param {string} input - La saisie utilisateur
 * @returns {string} Le temps formaté HH:MM
 */
function formatTimeString(input) {
    // Retirer tout ce qui n'est pas un chiffre
    const cleaned = input.replace(/[^0-9]/g, '');
    
    if (cleaned.length === 0) return '';
    if (cleaned.length === 1) return cleaned + ':00';
    if (cleaned.length === 2) return cleaned + ':00';
    if (cleaned.length === 3) return cleaned.slice(0, 2) + ':' + cleaned.slice(2);
    if (cleaned.length >= 4) return cleaned.slice(0, 2) + ':' + cleaned.slice(2, 4);
    
    return cleaned.slice(0, 2) + ':' + cleaned.slice(2, 4);
}

/**
 * Valide et formate un input de temps
 * @param {HTMLInputElement} input
 */
function validateTimeInput(input) {
    const cursorPosition = input.selectionStart;
    const oldValue = input.value;
    
    // Formater la valeur
    let formatted = formatTimeString(input.value);
    
    // Valider le format HH:MM
    const timeRegex = /^([01]?[0-9]|2[0-3]):([0-5][0-9])?$/;
    const isValid = timeRegex.test(formatted);
    
    if (!isValid && formatted.length > 0) {
        // Si invalide, essayer de corriger
        const parts = formatted.split(':');
        let hours = parseInt(parts[0]) || 0;
        let minutes = parseInt(parts[1]) || 0;
        
        // Corriger les valeurs invalides
        hours = Math.min(Math.max(hours, 0), 23);
        minutes = Math.min(Math.max(minutes, 0), 59);
        
        formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }
    
    // Mettre à jour la valeur
    if (formatted !== oldValue) {
        input.value = formatted;
        // Repositionner le curseur
        const newCursorPosition = Math.min(cursorPosition + (formatted.length - oldValue.length), formatted.length);
        input.setSelectionRange(newCursorPosition, newCursorPosition);
    }
}

/**
 * Échappe le HTML pour éviter les injections
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * Formate le nom de la catégorie pour l'affichage
 * @param {string} category
 * @returns {string}
 */
function formatCategory(category) {
    const displayNames = {
        solo: 'Solo',
        overworld_group: 'Overworld Group',
        organized_group: 'Organized Group'
    };
    return displayNames[category] || category;
}

// ============================================
// Gestion des onglets de l'éditeur
// ============================================

/**
 * Change d'onglet dans l'éditeur
 * @param {string} tabId
 */
export function switchEditorTab(tabId) {
    editorState.currentTab = tabId;
    
    if (editorElements.tabs) {
        editorElements.tabs.forEach(tab => {
            tab.classList.toggle('config-tab--active', tab.dataset.configTab === tabId);
        });
    }
    
    if (editorElements.panels) {
        editorElements.panels.forEach((panel, index) => {
            const panelTabs = ['daily', 'weekly', 'settings'];
            panel.classList.toggle('config-panel--active', panelTabs[index] === tabId);
        });
    }
}

// ============================================
// Gestion des tâches
// ============================================

/**
 * Supprime une tâche
 * @param {string} frequency
 * @param {number} index
 */
function deleteTask(frequency, index) {
    if (!state.config || !state.config[capitalizeFirstLetter(frequency)]) return;
    
    const configKey = capitalizeFirstLetter(frequency);
    const container = frequency === 'daily' ? editorElements.dailyTaskList : editorElements.weeklyTaskList;
    
    // Supprimer de la config
    if (state.config[configKey].tasks.length > index) {
        state.config[configKey].tasks.splice(index, 1);
    }
    
    // Supprimer l'élément du DOM
    if (container) {
        const taskElements = container.querySelectorAll('.config-task');
        if (taskElements.length > index) {
            container.removeChild(taskElements[index]);
        }
        // Re-indexer les éléments restants (pour que delete fonctionne correctement après)
        reindexTaskElements(container, frequency);
    }
}

/**
 * Re-indexe les éléments de tâche après une suppression
 * @param {HTMLElement} container
 * @param {string} frequency
 */
function reindexTaskElements(container, frequency) {
    if (!container) return;
    const taskElements = container.querySelectorAll('.config-task');
    taskElements.forEach((element, newIndex) => {
        element.dataset.index = newIndex;
        // Mettre à jour l'écouteur du bouton delete avec le nouvel index
        const deleteBtn = element.querySelector('.config-task__delete');
        if (deleteBtn) {
            // Enlever l'ancien écouteur et en ajouter un nouveau
            const newDeleteHandler = () => deleteTask(frequency, newIndex);
            deleteBtn.onclick = null;
            deleteBtn.addEventListener('click', newDeleteHandler);
        }
    });
}

/**
 * Ajoute une nouvelle tâche
 * @param {string} frequency
 */
function addTask(frequency) {
    if (!state.config) return;
    
    const configKey = capitalizeFirstLetter(frequency);
    const container = frequency === 'daily' ? editorElements.dailyTaskList : editorElements.weeklyTaskList;
    
    if (!state.config[configKey]) {
        state.config[configKey] = { tasks: [] };
    }
    
    const newTask = {
        title: 'New Task',
        description: '',
        max_count: 1,
        category: 'solo',
        waypoint: null,
        event_times: []
    };
    
    // Ajouter à la config
    const newIndex = state.config[configKey].tasks.length;
    state.config[configKey].tasks.push(newTask);
    
    // Créer et ajouter l'élément au DOM directement
    if (container) {
        const taskElement = createTaskEditorElement(newTask, frequency, newIndex);
        container.appendChild(taskElement);
    }
}

/**
 * Met en majuscule la première lettre
 * @param {string} str
 * @returns {string}
 */
function capitalizeFirstLetter(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ============================================
// Sauvegarde et export
// ============================================

/**
 * Sauvegarde la configuration et l'exporte
 */
export function saveConfig() {
    if (!state.config) return;
    
    // Lire les valeurs de la modal
    readEditorValues();
    
    // Exporter vers defaultConfig.toml
    exportToDefaultConfig();
    
    // Fermer l'éditeur
    closeConfigEditor();
}

/**
 * Lit les valeurs de l'éditeur et les applique à la config
 */
function readEditorValues() {
    if (!state.config) {
        state.config = { Daily: { tasks: [] }, Weekly: { tasks: [] } };
    }
    
    // Lire les temps de reset
    if (editorElements.dailyResetTime) {
        state.config.Daily.reset_time = editorElements.dailyResetTime.value || '00:00';
    }
    
    if (editorElements.weeklyResetTime) {
        state.config.Weekly.reset_time = editorElements.weeklyResetTime.value || '00:00';
    }
    
    if (editorElements.weeklyResetDay) {
        state.config.Weekly.reset_day = editorElements.weeklyResetDay.value || 'monday';
    }
    
    // Lire les tâches modifiées
    readTasksFromEditor('daily', editorElements.dailyTaskList);
    readTasksFromEditor('weekly', editorElements.weeklyTaskList);
}

/**
 * Lit les tâches depuis l'éditeur
 * @param {string} frequency
 * @param {HTMLElement} container
 */
function readTasksFromEditor(frequency, container) {
    if (!container || !state.config) return;
    
    const configKey = capitalizeFirstLetter(frequency);
    if (!state.config[configKey]) {
        state.config[configKey] = { tasks: [] };
    }
    
    const taskElements = container.querySelectorAll('.config-task');
    state.config[configKey].tasks = [];
    
    taskElements.forEach(taskElement => {
        const task = {
            title: taskElement.querySelector('.config-task__title')?.value || '',
            description: taskElement.querySelector('.config-task__description')?.value || '',
            category: taskElement.querySelector('.config-task__category')?.value || 'solo',
            max_count: parseInt(taskElement.querySelector('.config-task__maxcount')?.value) || 1,
            waypoint: taskElement.querySelector('.config-task__waypoint')?.value || null,
            event_times: [],
            event_day: null
        };
        
        const eventTimesInput = taskElement.querySelector('.config-task__eventtimes')?.value;
        if (eventTimesInput) {
            task.event_times = eventTimesInput.split(',')
                .map(t => t.trim())
                .filter(t => t && /^\d{1,2}:\d{2}$/.test(t));
        }
        
        // Lire event_day pour les tâches weekly
        if (frequency === 'weekly') {
            const eventDaySelect = taskElement.querySelector('.config-task__eventday')?.value;
            if (eventDaySelect && eventDaySelect !== '') {
                task.event_day = eventDaySelect;
            }
        }
        
        if (task.title) {
            state.config[configKey].tasks.push(task);
        }
    });
}

/**
 * Exporte la configuration vers defaultConfig.toml
 */
function exportToDefaultConfig() {
    if (!state.config) return;
    
    try {
        const tomlString = exportConfigToString(state.config);
        
        // Créer un blob et télécharger
        const blob = new Blob([tomlString], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'defaultConfig.toml';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log('Configuration exported to defaultConfig.toml');
    } catch (error) {
        console.error('Failed to export configuration:', error);
    }
}

// ============================================
// Export / Import de l'état complet (JSON)
// ============================================

/**
 * Exporte la configuration + la progression des tâches en fichier JSON téléchargeable
 */
function exportStateToJson() {
    try {
        const data = {
            app: 'GW2Todo',
            version: 1,
            exportedAt: new Date().toISOString(),
            config: state.config,
            tasksState: loadStateFromLocalStorage()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'gw2todo-etat.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        console.log('State exported to gw2todo-etat.json');
    } catch (error) {
        console.error('Failed to export state:', error);
        alert('Export failed: ' + error.message);
    }
}

/**
 * Importe un état JSON (config + progression), le persiste, puis recharge la page
 * @param {File} file
 */
function importStateFromJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            if (!data || typeof data !== 'object') throw new Error('not an object');
            if (data.tasksState) {
                state.tasks = data.tasksState.tasks || {};
                state.currentTab = data.tasksState.currentTab || 'daily';
                state.lastResetCheckTime = data.tasksState.lastResetCheckTime || 0;
                state.lastResetPeriods = data.tasksState.lastResetPeriods || {};
            }
            if (data.config) {
                state.config = data.config;
            }
            saveStateToLocalStorage();
            console.log('State imported, reloading...');
            location.reload();
        } catch (error) {
            console.error('Failed to import state:', error);
            alert('Invalid state file: ' + error.message);
        }
    };
    reader.readAsText(file);
}

// ============================================
// Setup des écouteurs
// ============================================

/**
 * Configure les écouteurs d'événements pour l'éditeur
 */
export function setupEditorEventListeners() {
    initEditorElements();
    
    // Fermeture de la modal
    if (editorElements.closeBtn) {
        editorElements.closeBtn.addEventListener('click', closeConfigEditor);
    }
    
    if (editorElements.cancelBtn) {
        editorElements.cancelBtn.addEventListener('click', closeConfigEditor);
    }
    
    if (editorElements.overlay) {
        editorElements.overlay.addEventListener('click', closeConfigEditor);
    }
    
    // Sauvegarde
    if (editorElements.saveBtn) {
        editorElements.saveBtn.addEventListener('click', saveConfig);
    }
    
    // Onglets de l'éditeur
    if (editorElements.tabs) {
        editorElements.tabs.forEach(tab => {
            tab.addEventListener('click', () => switchEditorTab(tab.dataset.configTab));
        });
    }
    
    // Boutons d'ajout de tâche
    if (editorElements.addDailyTaskBtn) {
        editorElements.addDailyTaskBtn.addEventListener('click', () => addTask('daily'));
    }
    
    if (editorElements.addWeeklyTaskBtn) {
        editorElements.addWeeklyTaskBtn.addEventListener('click', () => addTask('weekly'));
    }
    
    // Export / import de l'état (onglet Global Settings)
    const exportStateBtn = document.getElementById('btnExportState');
    const importStateBtn = document.getElementById('btnImportState');
    const importStateFile = document.getElementById('importStateFile');
    if (exportStateBtn) {
        exportStateBtn.addEventListener('click', exportStateToJson);
    }
    if (importStateBtn && importStateFile) {
        importStateBtn.addEventListener('click', () => importStateFile.click());
        importStateFile.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                importStateFromJson(e.target.files[0]);
            }
            e.target.value = '';
        });
    }

    // Clé API GW2 (onglet Global Settings)
    const apiKeyInput = document.getElementById('apiKeyInput');
    const apiKeyStatus = document.getElementById('apiKeyStatus');
    const setApiKeyStatus = (msg, isError = false) => {
        if (apiKeyStatus) {
            apiKeyStatus.textContent = msg;
            apiKeyStatus.style.color = isError ? 'var(--danger, #c0392b)' : '';
        }
    };
    const btnSaveApiKey = document.getElementById('btnSaveApiKey');
    const btnTestApiKey = document.getElementById('btnTestApiKey');
    if (btnSaveApiKey && apiKeyInput) {
        btnSaveApiKey.addEventListener('click', () => {
            setApiKey(apiKeyInput.value);
            setApiKeyStatus(getApiKey() ? 'Clé enregistrée localement (localStorage).' : 'Clé vide enregistrée.');
        });
    }
    if (btnTestApiKey && apiKeyInput) {
        btnTestApiKey.addEventListener('click', async () => {
            setApiKey(apiKeyInput.value);
            setApiKeyStatus('Test en cours…');
            try {
                const r = await validateApiKey();
                setApiKeyStatus(r.missing.length
                    ? `Compte ${r.name} — permissions manquantes : ${r.missing.join(', ')}`
                    : `OK — compte ${r.name}, permissions : ${r.scopes.join(', ')}`, r.missing.length > 0);
            } catch (error) {
                setApiKeyStatus('Erreur : ' + error.message, true);
            }
        });
    }
    
    // Validation des inputs de temps (24h format)
    setupTimeInputValidation();
}

/**
 * Configure la validation automatique des inputs de temps
 */
function setupTimeInputValidation() {
    // Sélecteurs pour tous les inputs de temps
    const timeSelectors = [
        '#dailyResetTime',
        '#weeklyResetTime',
        '.config-task__eventstart',
        '.config-task__eventinterval'
    ];
    
    timeSelectors.forEach(selector => {
        const inputs = document.querySelectorAll(selector);
        inputs.forEach(input => {
            // Validation sur input (à chaque changement)
            input.addEventListener('input', () => validateTimeInput(input));
            
            // Validation sur blur (quand on quitte le champ)
            input.addEventListener('blur', () => {
                validateTimeInput(input);
                // Si vide, mettre 00:00
                if (input.value === '') {
                    input.value = '00:00';
                }
            });
            
            // Validation initiale
            validateTimeInput(input);
        });
    });
}

export default {
    openConfigEditor,
    closeConfigEditor,
    setupEditorEventListeners
};
