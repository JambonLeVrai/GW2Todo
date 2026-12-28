/**
 * @module ui/suggestionsPanel
 *
 * Onglet "Suggestions" : affiche les contenus à faire en priorité, calculés
 * depuis l'inventaire du compte GW2 (clé API) et les timers d'events.
 */

import { state } from '../state/stateManager.js';
import { hasApiKey, fetchItemCounts } from '../api/gw2Api.js';
import { SUGGESTION_RULES, computeSuggestions } from '../suggestions/suggestionEngine.js';

const REFRESH_INTERVAL_MS = 60000;

const els = {
    list: null,
    meta: null,
    refreshBtn: null
};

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
        els.refreshBtn.addEventListener('click', refreshSuggestions);
    }

    state.timers.suggestionsInterval = setInterval(() => {
        const pane = document.getElementById('suggestionsPane');
        if (pane && pane.classList.contains('tab-pane--active')) {
            refreshSuggestions();
        }
    }, REFRESH_INTERVAL_MS);

    renderMessage('Cliquez sur « Refresh » (ou changez d\'onglet) après avoir renseigné votre clé API GW2 dans ⚙️ → Global Settings.');
}

/**
 * Recharge l'inventaire via l'API GW2 et recalcule les suggestions.
 */
export async function refreshSuggestions() {
    if (!els.list) return;

    if (!hasApiKey()) {
        renderMessage('Aucune clé API GW2 enregistrée. Renseignez-la dans ⚙️ → Global Settings (permissions requises : account, wallet, characters, inventories).');
        return;
    }

    renderMessage('Chargement de l\'inventaire via l\'API GW2…');
    try {
        const ids = SUGGESTION_RULES.flatMap(r => [r.currencyId, ...(r.extraIds || [])].filter(Boolean));
        const { counts, scannedAt } = await fetchItemCounts(ids);
        const suggestions = computeSuggestions({ counts, config: state.config, now: new Date() });
        renderSuggestions(suggestions, scannedAt);
    } catch (error) {
        console.error('refreshSuggestions:', error);
        renderMessage('Erreur API GW2 : ' + escapeHtml(error.message), true);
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
        els.meta.textContent = `Inventaire scanné à ${new Date(scannedAt).toLocaleTimeString()} — ${suggestions.length} suggestion(s)`;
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
