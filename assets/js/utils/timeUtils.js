/**
 * @module utils/timeUtils
 * 
 * Utilitaires de gestion du temps pour GW2Todo.
 * 
 * Ce module fournit des fonctions pour :
 * - Parser les heures au format HH:MM
 * - Calculer le temps restant jusqu'à une date
 * - Déterminer les dates de réinitialisation (prochaine et dernière)
 * - Formater le temps restant
 */

import { state, capitalizeFirstLetter } from '../state/stateManager.js';

// ============================================
// Time Parsing
// ============================================

/**
 * Parse une heure au format HH:MM
 * 
 * @param {string} timeString - L'heure au format HH:MM
 * @returns {Array<number>} [heures, minutes]
 */
export function parseTime(timeString) {
    const [hours, minutes] = timeString.split(':').map(Number);
    return [hours, minutes || 0];
}

// ============================================
// Time Remaining Calculation
// ============================================

/**
 * Calcule le temps restant jusqu'à une date
 * 
 * @param {Date} targetDate - La date cible
 * @returns {Object} Temps restant en jours, heures, minutes, secondes
 */
export function getTimeUntil(targetDate) {
    const now = new Date();
    const diff = targetDate - now;
    
    if (diff < 0) {
        // Si la date est déjà passée, retourner 0
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    }
    
    return {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor(diff / (1000 * 60 * 60)) % 24,
        minutes: Math.floor(diff / (1000 * 60)) % 60,
        seconds: Math.floor(diff / 1000) % 60
    };
}

// ============================================
// Reset Time Calculations
// ============================================

/**
 * Retourne la date de la prochaine réinitialisation
 * 
 * @param {string} frequency - La fréquence (daily/weekly)
 * @param {Object} task - La tâche
 * @returns {Date} La date de la prochaine réinitialisation
 */
export function getNextResetTime(frequency, task) {
    const now = new Date();
    
    // Extraire l'heure de reset : tâche > config globale > défaut
    let resetHour = 0;
    let resetMinute = 0;
    
    if (task.reset_time) {
        const [hour, minute] = parseTime(task.reset_time);
        resetHour = hour;
        resetMinute = minute;
    } else if (state.config?.[capitalizeFirstLetter(frequency)]?.reset_time) {
        const [hour, minute] = parseTime(state.config[capitalizeFirstLetter(frequency)].reset_time);
        resetHour = hour;
        resetMinute = minute;
    }
    
    if (frequency === 'daily') {
        const resetDate = new Date(now);
        resetDate.setHours(resetHour, resetMinute, 0, 0);
        
        if (resetDate <= now) {
            resetDate.setDate(resetDate.getDate() + 1);
        }
        
        return resetDate;
    } else {
        // Weekly
        const targetDay = task.reset_day || state.config?.Weekly?.reset_day || 'monday';
        const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const targetDayIndex = DAYS.indexOf(targetDay.toLowerCase());
        
        const resetDate = new Date(now);
        resetDate.setHours(resetHour, resetMinute, 0, 0);
        
        const currentDayIndex = resetDate.getDay();
        let daysToAdd = (targetDayIndex - currentDayIndex + 7) % 7;
        
        if (daysToAdd === 0 && resetDate < now) {
            daysToAdd = 7;
        }
        
        resetDate.setDate(resetDate.getDate() + daysToAdd);
        
        return resetDate;
    }
}

/**
 * Retourne la date de la dernière réinitialisation (dans le passé ou présent)
 * C'est la date à laquelle les tâches devraient être resetées
 * 
 * @param {string} frequency - La fréquence (daily/weekly)
 * @param {Object} task - La tâche
 * @returns {Date} La date de la dernière réinitialisation
 */
export function getLastResetTime(frequency, task) {
    const now = new Date();
    
    // Extraire l'heure de reset : tâche > config globale > défaut
    let resetHour = 0;
    let resetMinute = 0;
    
    if (task.reset_time) {
        const [hour, minute] = parseTime(task.reset_time);
        resetHour = hour;
        resetMinute = minute;
    } else if (state.config?.[capitalizeFirstLetter(frequency)]?.reset_time) {
        const [hour, minute] = parseTime(state.config[capitalizeFirstLetter(frequency)].reset_time);
        resetHour = hour;
        resetMinute = minute;
    }
    
    if (frequency === 'daily') {
        const resetDate = new Date(now);
        resetDate.setHours(resetHour, resetMinute, 0, 0);
        
        // Si on n'a pas encore atteint l'heure de reset aujourd'hui
        if (resetDate > now) {
            // La dernière réinitialisation était hier
            resetDate.setDate(resetDate.getDate() - 1);
        }
        
        return resetDate;
    } else {
        // Weekly
        const targetDay = task.reset_day || state.config?.Weekly?.reset_day || 'monday';
        const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const targetDayIndex = DAYS.indexOf(targetDay.toLowerCase());
        
        const resetDate = new Date(now);
        resetDate.setHours(resetHour, resetMinute, 0, 0);
        
        const currentDayIndex = resetDate.getDay();
        let daysToSubtract = (currentDayIndex - targetDayIndex + 7) % 7;
        
        // Si on est après l'heure de reset aujourd'hui
        if (daysToSubtract === 0 && resetDate > now) {
            // On n'a pas encore atteint l'heure de reset aujourd'hui, reculer de 7 jours
            daysToSubtract = 7;
        }
        
        resetDate.setDate(resetDate.getDate() - daysToSubtract);
        
        return resetDate;
    }
}

// ============================================
// Time Formatting
// ============================================

/**
 * Formate le temps restant en HH:MM:SS
 * 
 * @param {Object} time - Temps restant
 * @returns {string} Temps formaté
 */
export function formatTimeRemaining(time) {
    const hours = String(time.hours).padStart(2, '0');
    const minutes = String(time.minutes).padStart(2, '0');
    const seconds = String(time.seconds).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
}

/**
 * Formate le temps restant avec les jours
 * 
 * @param {Object} time - Temps restant
 * @returns {string} Temps formaté (ex: "2d 05:30:15")
 */
export function formatLongTimeRemaining(time) {
    const parts = [];
    
    if (time.days > 0) {
        parts.push(`${time.days}d`);
    }
    
    parts.push(`${String(time.hours).padStart(2, '0')}:${String(time.minutes).padStart(2, '0')}:${String(time.seconds).padStart(2, '0')}`);
    
    return parts.join(' ');
}

// ============================================
// Event Time Calculations
// ============================================

/**
 * Calcule le prochain event time pour une tâche
 * Si eventDay est spécifié, ne considère que les events qui tombent ce jour-là
 * 
 * @param {Array<string>} eventTimes - Tableau d'heures au format HH:MM
 * @param {string|null} eventDay - Jour de la semaine (ex: 'monday') ou null pour tous les jours
 * @returns {Object|null} Objet avec {nextTime: Date, timeString: string, dayName: string, timeUntil: Object} ou null
 */
export function getNextEventTime(eventTimes, eventDay = null) {
    if (!eventTimes || eventTimes.length === 0) return null;
    
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    // Parser toutes les heures d'event
    const eventDates = [];
    
    // Calculer à partir d'aujourd'hui
    let currentDate = new Date(today);
    
    // Si eventDay est spécifié, trouver le prochain jour correspondant
    if (eventDay) {
        const targetDayIndex = DAYS.indexOf(eventDay.toLowerCase());
        if (targetDayIndex === -1) return null; // Jour invalide
        
        const currentDayIndex = currentDate.getDay();
        let daysToAdd = (targetDayIndex - currentDayIndex + 7) % 7;
        
        // Si on est déjà passé l'heure aujourd'hui pour ce jour
        if (daysToAdd === 0) {
            // Vérifier si on peut encore avoir un event aujourd'hui
            const todayEvents = [];
            for (const timeStr of eventTimes) {
                const [hours, minutes] = parseTime(timeStr);
                const eventDate = new Date(today);
                eventDate.setHours(hours, minutes, 0, 0);
                todayEvents.push(eventDate);
            }
            
            // Vérifier si un event aujourd'hui est encore dans le futur
            const futureTodayEvent = todayEvents.find(ed => ed >= now);
            if (futureTodayEvent) {
                // On a un event aujourd'hui qui est encore dans le futur
                currentDate = today;
            } else {
                // Tous les events d'aujourd'hui sont passés, prendre la semaine prochaine
                daysToAdd = 7;
            }
        }
        
        currentDate.setDate(currentDate.getDate() + daysToAdd);
    }
    
    // Générer les dates d'event pour la date calculée
    for (const timeStr of eventTimes) {
        const [hours, minutes] = parseTime(timeStr);
        const eventDate = new Date(currentDate);
        eventDate.setHours(hours, minutes, 0, 0);
        eventDates.push(eventDate);
    }
    
    // Si eventDay n'est pas spécifié, aussi vérifier aujourd'hui et demain
    if (!eventDay) {
        // Ajouter aujourd'hui
        for (const timeStr of eventTimes) {
            const [hours, minutes] = parseTime(timeStr);
            const eventDate = new Date(today);
            eventDate.setHours(hours, minutes, 0, 0);
            eventDates.push(eventDate);
        }
        
        // Ajouter demain
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        for (const timeStr of eventTimes) {
            const [hours, minutes] = parseTime(timeStr);
            const eventDate = new Date(tomorrow);
            eventDate.setHours(hours, minutes, 0, 0);
            eventDates.push(eventDate);
        }
    }
    
    // Trouver le prochain event
    let nextEvent = null;
    let minDiff = Infinity;
    
    for (const eventDate of eventDates) {
        const diff = eventDate - now;
        
        if (diff >= 0 && diff < minDiff) {
            minDiff = diff;
            nextEvent = eventDate;
        }
    }
    
    if (nextEvent) {
        const timeString = `${String(nextEvent.getHours()).padStart(2, '0')}:${String(nextEvent.getMinutes()).padStart(2, '0')}`;
        const dayName = nextEvent.toLocaleDateString('en-US', { weekday: 'long' });
        const timeUntil = getTimeUntil(nextEvent);
        return { nextTime: nextEvent, timeString, dayName, timeUntil };
    }
    
    return null;
}

// ============================================
// Frequency Reset Calculations
// ============================================

/**
 * Calcule le temps jusqu'au prochain reset pour une fréquence
 * 
 * @param {string} frequency - La fréquence (daily/weekly)
 * @returns {Date} La date du prochain reset
 */
export function getNextResetForFrequency(frequency) {
    if (!state.config) return new Date();
    
    const configFrequency = frequency === 'daily' ? state.config.Daily : state.config.Weekly;
    if (!configFrequency) return new Date();
    
    const resetTime = configFrequency.reset_time || '00:00';
    const [hours, minutes] = parseTime(resetTime);
    
    const now = new Date();
    
    if (frequency === 'daily') {
        const resetDate = new Date(now);
        resetDate.setHours(hours, minutes, 0, 0);
        
        if (resetDate <= now) {
            resetDate.setDate(resetDate.getDate() + 1);
        }
        return resetDate;
    } else {
        // Weekly
        const resetDay = configFrequency.reset_day || 'monday';
        const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const targetDayIndex = DAYS.indexOf(resetDay.toLowerCase());
        
        const resetDate = new Date(now);
        resetDate.setHours(hours, minutes, 0, 0);
        
        const currentDayIndex = resetDate.getDay();
        let daysToAdd = (targetDayIndex - currentDayIndex + 7) % 7;
        
        if (daysToAdd === 0 && resetDate < now) {
            daysToAdd = 7;
        }
        
        resetDate.setDate(resetDate.getDate() + daysToAdd);
        return resetDate;
    }
}

export default {
    parseTime,
    getTimeUntil,
    getNextResetTime,
    getLastResetTime,
    formatTimeRemaining,
    formatLongTimeRemaining,
    getNextResetForFrequency,
    getNextEventTime
};
