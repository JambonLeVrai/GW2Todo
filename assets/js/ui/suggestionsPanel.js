/**
 * @module ui/suggestionsPanel
 *
 * Onglet "Suggestions" : affiche les contenus à faire en priorité, calculés
 * depuis l'inventaire du compte GW2 (clé API) et les timers d'events.
 */

import { state } from '../state/stateManager.js';
import { hasApiKey, fetchItemCounts } from '../api/gw2Api.js';
import { SUGGESTION_RULES, computeSuggestions } from '../suggestions/suggestionEngine.js';

const REFRESH_INTERVAL_MS = 60000;      // recalcul de l'affichage (timers) chaque minute
const INVENTORY_TTL_MS = 30 * 60 * 1000; // re-fetch de l'inventaire toutes les 30 min
const CACHE_KEY = 'gw2todo_inventory_cache'; // cache persisté dans localStorage

const els = {
    list: null,
    meta: null,
    refreshBtn: null
};

// Cache inventaire : évite de recharger l'API à chaque affichage
let inventoryCache = { counts: {}, fetchedAt: 0, scannedAt: null };

function loadCacheFromLocalStorage() {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
            const c = JSON.parse(raw);
            if (c && c.counts && c.fetchedAt) inventoryCache = c;
        }
    } catch (e) {
        console.warn('Cache inventaire illisible:', e);
    }
}

function saveCacheToLocalStorage() {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(inventoryCache));
    } catch (e) {
        console.warn('Cache inventaire non sauvegardé:', e);
    }
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
}

function formatMin(min) {
    if (min === null || min === undefined) return '';
    const m = Math.floor(min);
    const s = Math.floor((min - m) * 60);
    return m > 0 ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`;
}

function formatClock(date) {
    if (!date) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Initialise le panneau (bouton refresh + auto-refresh toutes les 60 s
 * quand l'onglet est visible).
 */
export function initSuggestionsPanel() {
    els.list = document.getElementById('suggestionsList');
    els.meta = document.getElementById('suggestionsMeta');
    els.refreshBtn = document.getElementById('btnRefreshSuggestions');

    if (els.refreshBtn) {
        els.refreshBtn.addEventListener('click', () => refreshSuggestions(true));
    }

    state.timers.suggestionsInterval = setInterval(() => {
        const pane = document.getElementById('suggestionsPane');
        if (pane && pane.classList.contains('tab-pane--active')) {
            refreshSuggestions(false);
        }
    }, REFRESH_INTERVAL_MS);

    // Premier chargement (affiche le message "Chargement…" une seule fois)
    refreshSuggestions(false);
}

/**
 * Recalcule les suggestions depuis le cache inventaire.
 * Ne re-fetch l'API GW2 que si le cache a plus de 30 min (ou forceFetch),
 * et n'affiche le message de chargement que lors du tout premier fetch.
 *
 * @param {boolean} forceFetch - true = recharger l'inventaire maintenant (bouton Refresh)
 */
export async function refreshSuggestions(forceFetch = false) {
    if (!els.list) return;

    if (!hasApiKey()) {
        renderMessage('Aucune clé API GW2 enregistrée. Renseignez-la dans ⚙️ → Global Settings (permissions requises : account, wallet, characters, inventories).');
        return;
    }

    // Restaure le dernier cache persisté (localStorage) si on n'a rien en mémoire
    if (!inventoryCache.fetchedAt) loadCacheFromLocalStorage();

    // Affiche immédiatement les dernières valeurs connues (cache mémoire ou localStorage)
    if (inventoryCache.fetchedAt) {
        renderSuggestions(
            computeSuggestions({ counts: inventoryCache.counts, config: state.config, now: new Date() }),
            inventoryCache.scannedAt
        );
    }

    // Re-fetch en background si le cache est trop vieux (ou forcé) ; le message
    // « Chargement… » n'apparaît que s'il n'existe aucun cache du tout
    const stale = !inventoryCache.fetchedAt || (Date.now() - inventoryCache.fetchedAt > INVENTORY_TTL_MS);
    if (stale || forceFetch) {
        const firstTime = !inventoryCache.fetchedAt;
        if (firstTime) renderMessage('Chargement de l\'inventaire via l\'API GW2…');
        try {
            const ids = SUGGESTION_RULES.flatMap(r => [r.currencyId, ...(r.extraIds || [])].filter(Boolean));
            const { counts, scannedAt } = await fetchItemCounts(ids);
            inventoryCache = { counts, fetchedAt: Date.now(), scannedAt };
            saveCacheToLocalStorage();
            renderSuggestions(
                computeSuggestions({ counts: inventoryCache.counts, config: state.config, now: new Date() }),
                scannedAt
            );
        } catch (error) {
            console.error('refreshSuggestions:', error);
            if (firstTime) renderMessage('Erreur API GW2 : ' + escapeHtml(error.message), true);
        }
    }
}

function renderMessage(html, isError = false) {
    if (els.list) {
        els.list.innerHTML = `<p class="suggestions__message${isError ? ' suggestions__message--error' : ''}">${html}</p>`;
    }
    if (els.meta) els.meta.textContent = '';
}

function reasonText(s) {
    switch (s.ruleType) {
        case 'always_event': return 'Event up maintenant (rentabilité) — sans condition de monnaie';
        case 'meta':
            return s.soon
                ? `Meta imminente et ${s.currencyName} sous le seuil (${s.current}/${s.threshold})`
                : `${s.currencyName} sous le seuil (${s.current}/${s.threshold}) — meta à prévoir`;
        case 'zone_loop': return `${s.currencyName} sous le seuil (${s.current}/${s.threshold}) — farm d'events en boucle dans la zone`;
        case 'low': return `${s.currencyName} sous le seuil (${s.current}/${s.threshold})`;
        default: return '';
    }
}

function renderSuggestions(suggestions, scannedAt) {
    if (!els.list) return;

    if (els.meta) {
        const when = scannedAt ? new Date(scannedAt).toLocaleTimeString() : 'jamais';
        els.meta.textContent = `Inventaire scanné à ${when} (cache 30 min) — ${suggestions.length} suggestion(s)`;
    }

    if (!suggestions.length) {
        els.list.innerHTML = '<p class="suggestions__message">Aucune monnaie sous son seuil : rien à suggérer pour le moment. ✅</p>';
        return;
    }

    const html = suggestions.map(s => {
        let eventLine = '';
        if (s.startedAgoMin !== null && s.startedAgoMin !== undefined) {
            eventLine = `<span class="suggestion__event suggestion__event--active">🔴 EN COURS (démarré il y a ${formatMin(s.startedAgoMin)})</span>`;
        } else if (s.nextInMin !== null && s.nextInMin !== undefined) {
            eventLine = `<span class="suggestion__event">⏰ dans ${formatMin(s.nextInMin)} (${formatClock(s.nextAt)})</span>`;
        } else if (s.hasTimer) {
            eventLine = '<span class="suggestion__event">pas d\'event imminent</span>';
        }
        const currencyLine = s.currencyName
            ? `<span class="suggestion__currency">${escapeHtml(s.currencyName)} : <strong>${s.current}</strong> / ${s.threshold}</span>`
            : '';
        return `
        <div class="suggestion suggestion--p${s.priority}">
            <span class="suggestion__badge">P${s.priority}</span>
            <div class="suggestion__body">
                <span class="suggestion__title">${escapeHtml(s.activityLabel)}</span>
                <span class="suggestion__reason">${escapeHtml(reasonText(s))}</span>
                ${currencyLine}
                ${eventLine}
            </div>
        </div>`;
    }).join('');

    els.list.innerHTML = html;
}

export default {
    initSuggestionsPanel,
    refreshSuggestions
};
