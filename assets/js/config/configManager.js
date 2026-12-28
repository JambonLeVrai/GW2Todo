/**
 * @module config/configManager
 * 
 * Gestion de la configuration TOML pour GW2Todo.
 * 
 * Ce module est responsable de :
 * - Le parsing des fichiers TOML (avec un parseur minimal custom)
 * - Le chargement de la configuration par défaut
 * - La validation de la configuration
 * - La fourniture des tâches organisées par fréquence et catégorie
 */

// ============================================
// Parseur TOML Minimal
// ============================================

/**
 * Parseur TOML minimal pour GW2Todo
 * Supporte seulement la structure spécifique dont on a besoin :
 * - [Daily] et [Weekly] sections
 * - [[Daily.tasks]] et [[Weekly.tasks]] tableaux
 * - Propriétés : title, description, max_count, category, waypoint, event_times, event_day
 * 
 * @param {string} tomlString - La chaîne TOML à parser
 * @returns {Object} L'objet configuration parsé
 * @throws {Error} Si la syntaxe TOML est invalide
 */
export function parseToml(tomlString) {
    const result = {
        Daily: { tasks: [] },
        Weekly: { tasks: [], reset_day: 'monday' }
    };
    
    let currentSection = null;
    let currentTask = null;
    let currentArray = null;
    let currentArrayKey = null;
    
    const lines = tomlString.split('\n');
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        // Ignorer les lignes vides et commentaires
        if (!line || line.startsWith('#')) {
            continue;
        }
        
        // Détection d'une section [Daily] ou [Weekly]
        const sectionMatch = line.match(/^\[(\w+)\]$/);
        if (sectionMatch) {
            const sectionName = sectionMatch[1];
            if (sectionName === 'Daily' || sectionName === 'Weekly') {
                currentSection = sectionName;
                currentTask = null;
                currentArray = null;
                currentArrayKey = null;
                
                // Initialiser la section si elle n'existe pas
                if (!result[sectionName]) {
                    result[sectionName] = { tasks: [] };
                }
                continue;
            }
        }
        
        // Détection d'un tableau [[Daily.tasks]] ou [[Weekly.tasks]]
        const taskMatch = line.match(/^\[\[(\w+)\.tasks\]\]$/);
        if (taskMatch) {
            const sectionName = taskMatch[1];
            // Sauvegarder la tâche précédente si elle existe
            if (currentTask !== null && currentTask.title) {
                currentTask.max_count = currentTask.max_count || 1;
                currentTask.category = currentTask.category || 'solo';
                currentTask.event_times = currentTask.event_times || [];
                result[currentSection].tasks.push(currentTask);
            }
            currentSection = sectionName;
            currentTask = {};
            currentArray = null;
            currentArrayKey = null;
            continue;
        }
        
        // Détection d'un tableau d'array [[task.event_times]]
        // Note: Dans notre structure, event_times est un array inline : event_times = ["00:00", "12:00"]
        // Donc on n'a pas besoin de gérer les [[task.event_times]] séparément
        
        // Parsing des propriétés simples : key = value
        const propMatch = line.match(/^(\w+)\s*=\s*(.+)$/);
        if (propMatch && currentSection) {
            const key = propMatch[1];
            let value = propMatch[2].trim();
            
            // Gérer les arrays inline : ["val1", "val2"]
            if (value.startsWith('[') && value.endsWith(']')) {
                // Extraire les éléments entre crochets
                const arrayContent = value.slice(1, -1).trim();
                // Split par virgule et nettoyer les quotes
                const items = arrayContent.split(',').map(item => {
                    const trimmed = item.trim();
                    if ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
                        (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
                        return trimmed.slice(1, -1);
                    }
                    return trimmed;
                }).filter(item => item !== '');
                
                value = items;
            }
            // Gérer les strings avec quotes
            else if ((value.startsWith('"') && value.endsWith('"')) ||
                     (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }
            // Gérer les numbers
            else if (!isNaN(value)) {
                value = Number(value);
            }
            // Gérer les booleans
            else if (value === 'true') {
                value = true;
            } else if (value === 'false') {
                value = false;
            }
            
            // Si on est dans une tâche
            if (currentTask !== null) {
                currentTask[key] = value;
                
                // Vérifier si c'est la fin de la tâche (la ligne suivante indique une nouvelle section/tâche)
                if (i === lines.length - 1 || 
                    lines[i + 1].trim() === '' || 
                    lines[i + 1].trim().startsWith('#') ||
                    lines[i + 1].trim().startsWith('[')) {
                    // Sauvegarder la tâche
                    if (currentTask.title) {
                        currentTask.max_count = currentTask.max_count || 1;
                        currentTask.category = currentTask.category || 'solo';
                        currentTask.event_times = currentTask.event_times || [];
                        result[currentSection].tasks.push(currentTask);
                        currentTask = null;
                    }
                }
            } else {
                // Sinon, c'est une propriété de section
                if (!result[currentSection]) {
                    result[currentSection] = {};
                }
                result[currentSection][key] = value;
            }
            continue;
        }
    }
    
    // Ajouter la dernière tâche si elle existe
    if (currentTask !== null && currentTask.title) {
        currentTask.max_count = currentTask.max_count || 1;
        currentTask.category = currentTask.category || 'solo';
        currentTask.event_times = currentTask.event_times || [];
        result[currentSection].tasks.push(currentTask);
    }
    
    return result;
}

// ============================================
// Configuration par défaut
// ============================================

/**
 * Configuration par défaut sous forme de chaîne TOML
 * @type {string}
 */
const DEFAULT_CONFIG_TOML = `# GW2Todo Configuration File
# Default configuration for Guild Wars 2 daily and weekly tasks

[Daily]
# Daily tasks - all reset at midnight (00:00)
reset_time="16:00"

[[Daily.tasks]]
title = "Daily Login Reward"
description = "Log in to claim daily rewards"
max_count = 1
category = "solo"
waypoint = "[&BBBAAAA=]"
event_times = ["00:00"]

[[Daily.tasks]]
title = "Jumping Puzzle"
description = "Complete any jumping puzzle"
max_count = 1
category = "solo"

[[Daily.tasks]]
title = "Story Dungeon"
description = "Complete the daily story dungeon"
max_count = 1
category = "solo"
waypoint = "[&BDQFAAA=]"
event_times = ["00:00", "12:00"]

[[Daily.tasks]]
title = "WvW Daily Objectives"
description = "Complete WvW daily objectives"
max_count = 3
category = "overworld_group"
waypoint = "[&BEYAAAA=]"
event_times = ["00:00", "08:00", "16:00"]

[[Daily.tasks]]
title = "Fractal Dailies"
description = "Complete daily fractal tiers"
max_count = 4
category = "overworld_group"

[[Daily.tasks]]
title = "Bounty Hunter"
description = "Complete daily bounties"
max_count = 10
category = "overworld_group"
event_times = ["02:00", "10:00", "14:00", "22:00"]

[[Daily.tasks]]
title = "Strike Mission CM"
description = "Complete daily strike challenge mode"
max_count = 1
category = "organized_group"
waypoint = "[&BHYFAAA=]"
event_times = ["00:00"]

[[Daily.tasks]]
title = "Daily Raid Training"
description = "Participate in raid training"
max_count = 1
category = "organized_group"

[Weekly]
# Weekly tasks - all reset on Monday at midnight
reset_day = "monday"

[[Weekly.tasks]]
title = "Weekly Achievements"
description = "Complete weekly achievement categories"
max_count = 15
category = "solo"

[[Weekly.tasks]]
title = "Resource Gathering"
description = "Gather weekly resource nodes"
max_count = 50
category = "solo"

[[Weekly.tasks]]
title = "World Bosses"
description = "Defeat weekly world bosses"
max_count = 12
category = "overworld_group"
waypoint = "[&BHMAAAA=]"
event_times = ["10:00", "14:00", "18:00", "22:00"]

[[Weekly.tasks]]
title = "Meta Events"
description = "Participate in meta events across Tyria"
max_count = 8
category = "overworld_group"
event_times = ["12:00", "16:00", "20:00"]

[[Weekly.tasks]]
title = "Raid Wings Clears"
description = "Complete raid wings for weekly rewards"
max_count = 7
category = "organized_group"

[[Weekly.tasks]]
title = "Strike Missions"
description = "Complete all strike missions"
max_count = 5
category = "organized_group"
waypoint = "[&BK8AAAA=]"
event_times = ["09:00", "15:00"]

[[Weekly.tasks]]
title = "Fractal Challenge Modes"
description = "Complete fractal CMs for weekly rewards"
max_count = 6
category = "organized_group"
waypoint = "[&BKMAAAA=]"
event_times = ["11:00", "17:00", "23:00"]`;

/**
 * Retourne la configuration par défaut
 * 
 * @returns {Promise<Object>} La configuration par défaut parsée
 */
export async function getDefaultConfig() {
    // 1) Config TOML embarquée par le build standalone (mode file://, où fetch est bloqué)
    if (typeof window !== 'undefined' && window.GW2TODO_EMBEDDED_CONFIG_TOML) {
        return parseToml(window.GW2TODO_EMBEDDED_CONFIG_TOML);
    }
    try {
        // 2) Charger depuis le fichier defaultConfig.toml (mode serveur HTTP)
        const response = await fetch('./assets/js/config/defaultConfig.toml');
        if (response.ok) {
            const tomlString = await response.text();
            return parseToml(tomlString);
        }
    } catch (error) {
        console.warn('Could not load defaultConfig.toml, using fallback:', error);
    }
    
    // 3) Fallback sur la config hardcodée
    return parseToml(DEFAULT_CONFIG_TOML);
}

// ============================================
// Chargement de la configuration
// ============================================

/**
 * Charge une configuration depuis une chaîne TOML
 * 
 * @param {string} tomlString - La chaîne TOML
 * @returns {Object} La configuration parsée
 * @throws {Error} Si le parsing échoue
 */
export function loadConfigFromString(tomlString) {
    try {
        const config = parseToml(tomlString);
        validateConfig(config);
        return normalizeConfig(config);
    } catch (error) {
        throw new Error(`Failed to parse TOML: ${error.message}`);
    }
}

/**
 * Charge la configuration par défaut
 * 
 * @returns {Promise<Object>} La configuration par défaut
 */
export async function loadDefaultConfig() {
    return await getDefaultConfig();
}

// ============================================
// Validation
// ============================================

const VALID_CATEGORIES = ['solo', 'overworld_group', 'organized_group'];
const VALID_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Valide une configuration
 * 
 * @param {Object} config - La configuration à valider
 * @throws {Error} Si la configuration est invalide
 */
function validateConfig(config) {
    if (!config.Daily || !config.Daily.tasks) {
        throw new Error('Missing [Daily] section with tasks');
    }
    
    if (!config.Weekly || !config.Weekly.tasks) {
        throw new Error('Missing [Weekly] section with tasks');
    }
    
    // Valider les tâches Daily
    for (const task of config.Daily.tasks) {
        validateTask(task, 'Daily');
    }
    
    // Valider les tâches Weekly
    for (const task of config.Weekly.tasks) {
        validateTask(task, 'Weekly');
    }
    
    // Valider reset_day pour Weekly
    if (config.Weekly.reset_day && !VALID_DAYS.includes(config.Weekly.reset_day.toLowerCase())) {
        throw new Error(`Invalid reset_day: ${config.Weekly.reset_day}. Must be one of: ${VALID_DAYS.join(', ')}`);
    }
}

/**
 * Valide une tâche individuelle
 * 
 * @param {Object} task - La tâche à valider
 * @param {string} section - La section (Daily/Weekly)
 * @throws {Error} Si la tâche est invalide
 */
function validateTask(task, section) {
    if (!task.title || typeof task.title !== 'string') {
        throw new Error(`${section} task missing or invalid 'title'`);
    }
    
    if (!task.category || !VALID_CATEGORIES.includes(task.category)) {
        throw new Error(`${section} task '${task.title}' has invalid or missing category. Must be one of: ${VALID_CATEGORIES.join(', ')}`);
    }
    
    if (task.max_count !== undefined && (typeof task.max_count !== 'number' || task.max_count < 1)) {
        throw new Error(`${section} task '${task.title}' has invalid max_count. Must be a number >= 1`);
    }
    
    if (task.event_times && !Array.isArray(task.event_times)) {
        throw new Error(`${section} task '${task.title}' has invalid event_times. Must be an array`);
    }
    
    // Valider event_day pour les tâches weekly (optionnel, mais doit être un jour valide si présent)
    if (section === 'Weekly' && task.event_day && !VALID_DAYS.includes(task.event_day.toLowerCase())) {
        throw new Error(`${section} task '${task.title}' has invalid event_day. Must be one of: ${VALID_DAYS.join(', ')} or null`);
    }
}

// ============================================
// Normalisation
// ============================================

/**
 * Normalise une configuration (ajoute les valeurs par défaut)
 * 
 * @param {Object} config - La configuration à normaliser
 * @returns {Object} La configuration normalisée
 */
function normalizeConfig(config) {
    const normalized = {
        Daily: {
            tasks: [],
            reset_time: '00:00'
        },
        Weekly: {
            tasks: [],
            reset_day: config.Weekly.reset_day || 'monday',
            reset_time: '00:00'
        }
    };
    
    // Normaliser les tâches Daily
    for (const task of config.Daily.tasks || []) {
        normalized.Daily.tasks.push(normalizeTask(task));
    }
    
    // Normaliser les tâches Weekly
    for (const task of config.Weekly.tasks || []) {
        normalized.Weekly.tasks.push(normalizeTask(task));
    }
    
    return normalized;
}

/**
 * Normalise une tâche individuelle
 * 
 * @param {Object} task - La tâche à normaliser
 * @returns {Object} La tâche normalisée
 */
function normalizeTask(task) {
    return {
        title: task.title || '',
        description: task.description || '',
        max_count: task.max_count || 1,
        category: task.category || 'solo',
        waypoint: task.waypoint || null,
        event_times: task.event_times || [],
        event_day: task.event_day || null
    };
}

// ============================================
// Export de la configuration
// ============================================

/**
 * Exporte une configuration en chaîne TOML
 * 
 * @param {Object} config - La configuration à exporter
 * @returns {string} La chaîne TOML
 */
export function exportConfigToString(config) {
    const lines = [];
    
    // Section Daily
    lines.push('[Daily]');
    lines.push('# Daily tasks - all reset at midnight (00:00)');
    lines.push(`reset_time = "${config.Daily.reset_time || '00:00'}"`);
    lines.push('');
    
    for (const task of config.Daily.tasks || []) {
        lines.push('[[Daily.tasks]]');
        lines.push(`title = "${escapeTomlString(task.title)}"`);
        if (task.description) {
            lines.push(`description = "${escapeTomlString(task.description)}"`);
        }
        lines.push(`max_count = ${task.max_count}`);
        lines.push(`category = "${task.category}"`);
        if (task.waypoint) {
            lines.push(`waypoint = "${escapeTomlString(task.waypoint)}"`);
        }
        if (task.event_times && task.event_times.length > 0) {
            lines.push(`event_times = [${task.event_times.map(t => `"${t}"`).join(', ')}]`);
        }
        if (task.event_day) {
            lines.push(`event_day = "${task.event_day}"`);
        }
        lines.push('');
    }
    
    // Section Weekly
    lines.push('[Weekly]');
    lines.push('# Weekly tasks - all reset on Monday at midnight');
    lines.push(`reset_day = "${config.Weekly.reset_day || 'monday'}"`);
    lines.push(`reset_time = "${config.Weekly.reset_time || '00:00'}"`);
    lines.push('');
    
    for (const task of config.Weekly.tasks || []) {
        lines.push('[[Weekly.tasks]]');
        lines.push(`title = "${escapeTomlString(task.title)}"`);
        if (task.description) {
            lines.push(`description = "${escapeTomlString(task.description)}"`);
        }
        lines.push(`max_count = ${task.max_count}`);
        lines.push(`category = "${task.category}"`);
        if (task.waypoint) {
            lines.push(`waypoint = "${escapeTomlString(task.waypoint)}"`);
        }
        if (task.event_times && task.event_times.length > 0) {
            lines.push(`event_times = [${task.event_times.map(t => `"${t}"`).join(', ')}]`);
        }
        if (task.event_day) {
            lines.push(`event_day = "${task.event_day}"`);
        }
        lines.push('');
    }
    
    return lines.join('\n');
}

/**
 * Échappe une chaîne pour TOML
 * 
 * @param {string} str - La chaîne à échapper
 * @returns {string} La chaîne échappée
 */
function escapeTomlString(str) {
    return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

// ============================================
// Conversion pour l'application
// ============================================

/**
 * Convertit la configuration en une liste plate de tâches avec metadata
 * 
 * @param {Object} config - La configuration parsée
 * @returns {Array} Liste de tâches avec leurs métadonnées
 */
export function getAllTasks(config) {
    const tasks = [];
    
    // Ajouter les tâches Daily
    for (const task of config.Daily.tasks || []) {
        tasks.push({
            ...task,
            id: generateTaskId('daily', task.title),
            frequency: 'daily',
            reset_time: config.Daily.reset_time || '00:00'
        });
    }
    
    // Ajouter les tâches Weekly
    for (const task of config.Weekly.tasks || []) {
        tasks.push({
            ...task,
            id: generateTaskId('weekly', task.title),
            frequency: 'weekly',
            reset_day: config.Weekly.reset_day || 'monday',
            reset_time: config.Weekly.reset_time || '00:00',
            event_day: task.event_day || null
        });
    }
    
    return tasks;
}

/**
 * Génère un ID unique pour une tâche
 * 
 * @param {string} frequency - La fréquence (daily/weekly)
 * @param {string} title - Le titre de la tâche
 * @returns {string} L'ID unique
 */
function generateTaskId(frequency, title) {
    return `${frequency}_${title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}`;
}

/**
 * Retourne les tâches groupées par fréquence et catégorie
 * 
 * @param {Object} config - La configuration parsée
 * @returns {Object} Les tâches groupées
 */
export function getTasksByFrequencyAndCategory(config) {
    const normalizedConfig = normalizeConfig(config);
    const allTasks = getAllTasks(normalizedConfig);
    
    const result = {
        daily: {
            solo: [],
            overworld_group: [],
            organized_group: []
        },
        weekly: {
            solo: [],
            overworld_group: [],
            organized_group: []
        }
    };
    
    for (const task of allTasks) {
        if (task.category in result[task.frequency]) {
            result[task.frequency][task.category].push(task);
        }
    }
    
    return result;
}

export default {
    parseToml,
    getDefaultConfig,
    loadConfigFromString,
    loadDefaultConfig,
    exportConfigToString,
    getAllTasks,
    getTasksByFrequencyAndCategory
};
