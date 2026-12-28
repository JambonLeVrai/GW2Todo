/**
 * @module api/gw2Api
 *
 * Client minimal pour l'API officielle GW2 (https://api.guildwars2.com/v2).
 *
 * Pourquoi ?access_token= en query param : en file:// (origin "null"), une
 * requête avec header Authorization provoquerait un preflight CORS. L'API GW2
 * renvoie Access-Control-Allow-Origin: *, donc un simple GET avec la clé en
 * query param fonctionne depuis file:// sans preflight.
 *
 * Scopes requis sur la clé : account, characters, inventories.
 * Créer une clé : https://account.arena.net/applications
 */

const API_BASE = 'https://api.guildwars2.com/v2';
const API_KEY_STORAGE = 'gw2todo_api_key';

export const REQUIRED_SCOPES = ['account', 'wallet', 'characters', 'inventories'];

export function getApiKey() {
    try {
        return localStorage.getItem(API_KEY_STORAGE) || '';
    } catch (e) {
        return '';
    }
}

export function setApiKey(key) {
    localStorage.setItem(API_KEY_STORAGE, (key || '').trim());
}

export function hasApiKey() {
    return getApiKey().length > 0;
}

/**
 * GET sur l'API v2 avec la clé en query param.
 * @param {string} path - ex: '/account/inventory'
 * @returns {Promise<any>} JSON décodé
 * @throws {Error} si pas de clé, clé invalide (401/403) ou erreur HTTP
 */
export async function apiGet(path) {
    const key = getApiKey();
    if (!key) throw new Error('Aucune clé API enregistrée');
    const sep = path.includes('?') ? '&' : '?';
    const url = `${API_BASE}${path}${sep}access_token=${encodeURIComponent(key)}`;
    const res = await fetch(url);
    if (res.status === 401 || res.status === 403) {
        throw new Error('Clé API invalide ou scopes insuffisants (HTTP ' + res.status + '). Scopes requis : ' + REQUIRED_SCOPES.join(', '));
    }
    if (!res.ok) {
        throw new Error('API GW2 : erreur HTTP ' + res.status + ' pour ' + path);
    }
    return res.json();
}

/**
 * Valide la clé API et retourne le nom du compte + les scopes du token.
 * @returns {Promise<{name: string, scopes: string[], missing: string[]}>}
 */
export async function validateApiKey() {
    const tokeninfo = await apiGet('/tokeninfo');
    const account = await apiGet('/account');
    // /v2/tokeninfo renvoie les permissions dans "permissions" (pas "scopes")
    const scopes = tokeninfo.permissions || tokeninfo.scopes || [];
    const missing = REQUIRED_SCOPES.filter(s => !scopes.includes(s));
    return { name: account.name || '?', scopes, missing };
}

/**
 * Collecte récursivement tous les slots {id, count} d'une structure JSON
 * (inventaire partagé, banque, sacs des personnages...).
 */
function collectSlots(node, out) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
        for (const n of node) collectSlots(n, out);
        return;
    }
    if (typeof node.id === 'number' && typeof node.count === 'number') {
        out.push(node);
    }
    for (const k of Object.keys(node)) {
        if (k !== 'id' && k !== 'count') collectSlots(node[k], out);
    }
}

/**
 * Récupère l'inventaire du compte (partagé + banque + tous les personnages)
 * et compte les quantités pour les item IDs demandés.
 *
 * @param {number[]} itemIds - IDs d'items à compter
 * @returns {Promise<{counts: Object<number, number>, scannedAt: string}>}
 */
export async function fetchItemCounts(itemIds) {
    const wanted = new Set(itemIds);
    const counts = {};
    const add = (id, count) => {
        if (wanted.has(id)) counts[id] = (counts[id] || 0) + count;
    };

    // Wallet du compte (monnaies : Airship Part = 19, Ley Line Crystal = 20, etc.)
    try {
        const wallet = await apiGet('/account/wallet');
        for (const c of wallet) {
            if (typeof c.id === 'number' && typeof c.value === 'number') add(c.id, c.value);
        }
    } catch (e) {
        console.warn('fetchItemCounts: /account/wallet ignoré (scope wallet ?):', e.message);
    }

    // Material storage (c'est là que sont les writs, aurillium, remnants, etc.) + inventaire partagé + banque
    for (const path of ['/account/materials', '/account/inventory', '/account/bank']) {
        try {
            const data = await apiGet(path);
            const slots = [];
            collectSlots(data, slots);
            for (const s of slots) add(s.id, s.count);
        } catch (e) {
            // /account/inventory peut ne pas exister sur les vieux comptes : on ignore
            console.warn('fetchItemCounts: ' + path + ' ignoré:', e.message);
        }
    }

    // Inventaire de chaque personnage
    const characters = await apiGet('/characters');
    for (const name of characters) {
        try {
            const data = await apiGet('/characters/' + encodeURIComponent(name) + '/inventory');
            const slots = [];
            collectSlots(data, slots);
            for (const s of slots) add(s.id, s.count);
        } catch (e) {
            console.warn('fetchItemCounts: perso ' + name + ' ignoré:', e.message);
        }
    }

    return { counts, scannedAt: new Date().toISOString() };
}

export default {
    getApiKey,
    setApiKey,
    hasApiKey,
    apiGet,
    validateApiKey,
    fetchItemCounts,
    REQUIRED_SCOPES
};
