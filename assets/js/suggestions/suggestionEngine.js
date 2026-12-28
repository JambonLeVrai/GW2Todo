/**
 * @module suggestions/suggestionEngine
 *
 * Moteur de suggestions de contenu basé sur l'inventaire (API GW2).
 *
 * Règles (seuils de monnaies -> activité conseillée) :
 * - Metas End of Dragons (writs, seuil 100) : Aetherblade Assault (Seitung),
 *   Kaineng Blackout (Néo-Kaineng), Aspenwood + Gang War (Echovald),
 *   Battle for the Jade Sea (Dragon's End)
 * - Curious Mursaat Remnants (seuil 100) -> meta Bava Nisos "A Titanic Voyage"
 * - 3 autres monnaies de Janthir (shards, seuil 100) -> activités de zone en
 *   boucle, prioritaires s'il n'y a pas de meta imminente
 * - SotO : Static Charge (1000) -> Unlocking the Wizard's Tower quand up ;
 *   Pinch of Stardust (1000) -> Defense of Amnytas quand up
 * - Inner Nayos (3e zone, meta PAS sur timer) : Calcified Gasp (1000) et
 *   Fine Rift Essence (4000) : activités solo, même priorité que les zones
 *   Janthir (zone_loop)
 * - Drakkar et Hammerhart Rumble : toujours prioritaires quand l'event est up
 *   (démarre dans < 5 min ou démarré depuis < 5 min), sans condition de seuil.
 *
 * Les timers d'events viennent des event_times des tâches de la config,
 * interprétés en UTC (comme getNextEventTime de timeUtils).
 */

// ============================================
// Règles
// ============================================

/**
 * @typedef {Object} SuggestionRule
 * @property {string} id
 * @property {number} [currencyId] - item ID de la monnaie (si applicable)
 * @property {number[]} [extraIds] - item IDs additionnels à cumuler
 * @property {string} [currencyName]
 * @property {number} [threshold] - seuil "il en faut" sur la monnaie
 * @property {'meta'|'zone_loop'|'always_event'|'low'} type
 * @property {string[]} activities - titres (ou extraits) des tâches de la config
 */
export const SUGGESTION_RULES = [
    // --- Metas End of Dragons (writs, seuil 100) ---
    { id: 'writ-seitung', currencyId: 96680, currencyName: 'Writ of Seitung Province', threshold: 100, type: 'meta', activities: ['Aetherblade Assault'] },
    { id: 'writ-kaineng', currencyId: 96533, currencyName: 'Writ of New Kaineng', threshold: 100, type: 'meta', activities: ['Kaineng Blackout'] },
    { id: 'writ-echovald', currencyId: 96561, currencyName: 'Writ of Echovald Wilds', threshold: 100, type: 'meta', activities: ['Aspenwood', 'Gang war of Echovald'] },
    { id: 'writ-dragonsend', currencyId: 95692, currencyName: "Writ of Dragon's End", threshold: 100, type: 'meta', activities: ['The Battle for the Jade Sea'] },
    // --- Janthir : meta Bava Nisos ---
    { id: 'mursaat-remnants', currencyId: 104829, currencyName: 'Curious Mursaat Remnants', threshold: 100, type: 'meta', activities: ['A Titanic Voyage'] },
    // --- Janthir : 3 autres zones (matériaux "curious", events en boucle, pas de meta timer) ---
    { id: 'curious-lowland-honeycomb', currencyId: 103038, currencyName: 'Curious Lowland Honeycomb', threshold: 100, type: 'zone_loop', activities: ['Lowland Shore'] },
    { id: 'curious-mursaat-currency', currencyId: 102494, currencyName: 'Curious Mursaat Currency', threshold: 100, type: 'zone_loop', activities: ['Janthir Syntri'] },
    { id: 'curious-mursaat-ruin-shard', currencyId: 104331, currencyName: 'Curious Mursaat Ruin Shard', threshold: 100, type: 'zone_loop', activities: ['Mistburned Barrens'] },
    // --- SotO (seuil 1000, meta quand up). Static Charge & Stardust = monnaies wallet ---
    { id: 'static-charge', currencyId: 72, currencyName: 'Static Charge', threshold: 1000, type: 'meta', activities: ["Unlocking the Wizard's Tower"] },
    { id: 'stardust', currencyId: 73, currencyName: 'Pinch of Stardust', threshold: 1000, type: 'meta', activities: ['Defense of Amnytas'] },
    // --- HoT (seuil 1000). Aurillium & Ley Line Crystal = monnaies wallet ---
    { id: 'aurillium', currencyId: 22, currencyName: 'Lump of Aurillium', threshold: 1000, type: 'meta', activities: ['Battle in Tarir'] },
    { id: 'ley-line-crystal', currencyId: 20, currencyName: 'Ley Line Crystal', threshold: 1000, type: 'meta', activities: ['Chak Gerent'] },
    // Airship Parts = events en boucle dans Verdant Brink -> priorité basse (pas de meta timer)
    { id: 'airship-part', currencyId: 19, currencyName: 'Airship Part', threshold: 1000, type: 'low', activities: ['Verdant Brink (events en boucle)'] },
    // --- Inner Nayos 3e zone (meta pas sur timer) : même priorité que les zones Janthir (solo). Calcified Gasp = wallet id 75 ---
    { id: 'calcified-gasp', currencyId: 75, currencyName: 'Calcified Gasp', threshold: 1000, type: 'zone_loop', activities: ['Inner Nayos'] },
    // --- Rifts (seuil 4000) : même priorité que les zones (solo). Fine Rift Essence = wallet id 78 ---
    { id: 'fine-rift-essence', currencyId: 78, currencyName: 'Fine Rift Essence', threshold: 4000, type: 'zone_loop', activities: ['Rifts'] },
    // --- Events toujours prioritaires quand up (pas de seuil) ---
    { id: 'drakkar', type: 'always_event', activities: ['Drakkar'] },
    { id: 'hammerhart-rumble', type: 'always_event', activities: ['Hammerhart Rumble'] },
];

/** Fenêtre de 5 minutes avant/après le début d'un event */
export const SOON_MINUTES = 5;

// ============================================
// Helpers temps
// ============================================

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function parseTimeStr(t) {
    const [h, m] = String(t).split(':').map(Number);
    return [h || 0, m || 0];
}

/**
 * Calcule la prochaine occurrence et la dernière occurrence d'un event.
 * Les event_times sont interprétés en UTC (fuseau des event timers GW2),
 * comme getNextEventTime de timeUtils — sinon décalage en heure locale (Paris).
 * @param {string[]} eventTimes - ex: ["01:30", "03:30"]
 * @param {string|null} eventDay - ex: "saturday" (null = tous les jours)
 * @param {Date} now
 * @returns {{nextInMin: number|null, lastAgoMin: number|null, nextAt: Date|null, lastAt: Date|null}}
 */
export function getEventWindow(eventTimes, eventDay, now) {
    const times = (eventTimes || []).map(parseTimeStr);
    if (!times.length) return { nextInMin: null, lastAgoMin: null, nextAt: null, lastAt: null };
    const nowMs = now.getTime();
    const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const candidates = [];
    for (let d = 0; d < 8; d++) {
        const dayStart = todayUTC + d * 86400000;
        const dayDate = new Date(dayStart);
        if (eventDay && DAYS[dayDate.getUTCDay()] !== String(eventDay).toLowerCase()) continue;
        for (const [h, m] of times) {
            candidates.push(new Date(dayStart + h * 3600000 + m * 60000));
        }
    }
    const future = candidates.filter(c => c.getTime() > nowMs).sort((a, b) => a - b);
    const past = candidates.filter(c => c.getTime() <= nowMs).sort((a, b) => b - a);
    const nextAt = future.length ? future[0] : null;
    const lastAt = past.length ? past[0] : null;
    return {
        nextInMin: nextAt ? (nextAt.getTime() - nowMs) / 60000 : null,
        lastAgoMin: lastAt ? (nowMs - lastAt.getTime()) / 60000 : null,
        nextAt,
        lastAt
    };
}

/** L'event démarre dans < SOON_MINUTES ou a démarré depuis < SOON_MINUTES */
export function isEventSoonOrActive(win) {
    return (win.nextInMin !== null && win.nextInMin <= SOON_MINUTES)
        || (win.lastAgoMin !== null && win.lastAgoMin <= SOON_MINUTES);
}

/**
 * Cherche une tâche de la config par titre (correspondance partielle, insensible à la casse).
 */
export function findTaskByTitle(config, title) {
    if (!config) return null;
    const needle = String(title).toLowerCase();
    for (const freq of ['Daily', 'Weekly']) {
        const tasks = config[freq] && config[freq].tasks || [];
        for (const t of tasks) {
            if (t.title && t.title.toLowerCase().includes(needle)) return t;
        }
    }
    return null;
}

// ============================================
// Moteur
// ============================================

/**
 * Calcule les suggestions de contenu.
 *
 * @param {Object} params
 * @param {Object<number, number>} params.counts - itemId -> quantité possédée
 * @param {Object} params.config - config de l'app (state.config)
 * @param {Date} [params.now]
 * @returns {Array<Object>} suggestions triées par priorité (1 = plus prioritaire)
 */
export function computeSuggestions({ counts = {}, config = null, now = new Date() }) {
    const results = [];
    let anyMetaSoon = false;

    for (const rule of SUGGESTION_RULES) {
        const task = findTaskByTitle(config, rule.activities[0]);
        const win = task && task.event_times
            ? getEventWindow(task.event_times, task.event_day, now)
            : { nextInMin: null, lastAgoMin: null, nextAt: null, lastAt: null };
        const soon = isEventSoonOrActive(win);

        // Events toujours prioritaires quand up (pas de condition de monnaie)
        if (rule.type === 'always_event') {
            if (soon) {
                results.push(makeSuggestion(rule, task, win, null, 1, soon, now));
            }
            continue;
        }

        // Monnaie : quantité actuelle (cumul des IDs)
        const current = (rule.currencyId ? (counts[rule.currencyId] || 0) : 0)
            + (rule.extraIds || []).reduce((s, id) => s + (counts[id] || 0), 0);

        // Au-dessus du seuil : on n'a pas besoin de cette monnaie
        if (current >= rule.threshold) continue;

        if (rule.type === 'meta') {
            if (soon) {
                anyMetaSoon = true;
                results.push(makeSuggestion(rule, task, win, current, 2, soon, now));
            } else {
                // Meta à prévoir (pas imminente) : priorité après les zones
                results.push(makeSuggestion(rule, task, win, current, 4, soon, now));
            }
        } else if (rule.type === 'zone_loop') {
            // Prioritaires s'il n'y a pas de meta imminente (ajusté plus bas)
            results.push(makeSuggestion(rule, task, win, current, 3, soon, now));
        } else {
            // low : priorité inférieure aux events
            results.push(makeSuggestion(rule, task, win, current, 5, soon, now));
        }
    }

    // Si aucune meta imminente, les activités de zone Janthir passent prioritaires
    if (!anyMetaSoon) {
        for (const r of results) {
            if (r.ruleType === 'zone_loop') r.priority = 2;
        }
    }

    results.sort((a, b) => a.priority - b.priority || (a.nextInMin ?? 9999) - (b.nextInMin ?? 9999));
    return results;
}

function makeSuggestion(rule, task, win, current, priority, soon, now) {
    return {
        ruleId: rule.id,
        ruleType: rule.type,
        activity: rule.activities[0],
        activityLabel: task ? task.title : rule.activities[0],
        currencyName: rule.currencyName || null,
        current: current,
        threshold: rule.threshold || null,
        priority,
        soon,
        startedAgoMin: win.lastAgoMin !== null && win.lastAgoMin <= SOON_MINUTES ? win.lastAgoMin : null,
        nextInMin: win.nextInMin,
        nextAt: win.nextAt,
        lastAt: win.lastAt,
        hasTimer: !!(task && task.event_times && task.event_times.length)
    };
}

export default {
    SUGGESTION_RULES,
    SOON_MINUTES,
    getEventWindow,
    isEventSoonOrActive,
    findTaskByTitle,
    computeSuggestions
};
