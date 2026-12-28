#!/usr/bin/env node
/**
 * build-standalone.mjs
 *
 * Génère une version "standalone" de GW2Todo utilisable en file:// (double-clic
 * sur index-standalone.html, sans serveur local).
 *
 * Pourquoi : les modules ES (<script type="module">) sont bloqués par la
 * politique CORS en file:// (origin "null"). On bundle donc tout le JS en un
 * seul fichier classique (assets/js/bundle.js), que file:// sait charger.
 * La feuille de style <link> fonctionne déjà en file://, elle est conservée.
 * Le fetch de defaultConfig.toml échoue en file:// mais getDefaultConfig()
 * retombe déjà sur la config TOML hardcodée (fallback intégré).
 *
 * Sorties (gitignorées) :
 *   - assets/js/bundle.js
 *   - index-standalone.html
 *
 * Usage :  node tools/build-standalone.mjs
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const entry = join(root, 'assets/js/main.js');
const bundleOut = join(root, 'assets/js/bundle.js');
const indexIn = join(root, 'index.html');
const standaloneOut = join(root, 'index-standalone.html');

console.log('• Bundling assets/js/main.js -> assets/js/bundle.js (esbuild, format=iife)');
// esbuild via npx (mis en cache au premier appel) ; --bundle résout les imports ES
// et produit un script classique autonome.
execFileSync(
    `npx --yes esbuild "${entry}" --bundle --format=iife --outfile="${bundleOut}"`,
    { cwd: root, stdio: 'inherit', shell: true } // shell:true requis sous Windows (npx.cmd)
);

console.log('• Génération de index-standalone.html');
const html = readFileSync(indexIn, 'utf8');
const moduleTag = /<script\s+type="module"\s+src="assets\/js\/main\.js"><\/script>/;
if (!moduleTag.test(html)) {
    console.error('ERREUR : la balise <script type="module" src="assets/js/main.js"> est introuvable dans index.html');
    process.exit(1);
}

// En file://, fetch('./assets/js/config/defaultConfig.toml') est bloqué par CORS :
// on embarque donc le VRAI fichier TOML du projet dans la page standalone.
const tomlPath = join(root, 'assets/js/config/defaultConfig.toml');
const tomlContent = readFileSync(tomlPath, 'utf8');
// JSON.stringify neutralise quotes/backticks ; on échappe en plus </script>
const embedScript = '<script>window.GW2TODO_EMBEDDED_CONFIG_TOML = '
    + JSON.stringify(tomlContent).replace(/<\/script/gi, '<\\/script')
    + ';</script>';
console.log(`• Embedding de ${tomlPath.replace(root, '.')} (${tomlContent.length} octets)`);

const standalone = html.replace(
    moduleTag,
    '<!-- config TOML embarquée (file:// bloque le fetch) -->\n'
    + '    ' + embedScript + '\n'
    + '<!-- bundle standalone (script classique, compatible file://) -->\n'
    + '    <script src="assets/js/bundle.js" defer></script>'
);
writeFileSync(standaloneOut, standalone);

console.log('✔ OK : ouvre index-standalone.html directement dans le navigateur (file://), sans serveur.');
