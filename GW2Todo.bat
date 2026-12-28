@echo off
chcp 65001 >nul
rem ============================================================
rem  GW2Todo - Lanceur
rem  Double-cliquez sur ce fichier : il reconstruit le bundle
rem  standalone (compatible file://) puis ouvre la page dans
rem  votre navigateur par defaut. Aucun serveur local requis.
rem ============================================================
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas dans le PATH.
    echo Lancez d'abord : node tools\build-standalone.mjs
    pause
    exit /b 1
)

echo [1/2] Build du bundle standalone...
node tools\build-standalone.mjs
if errorlevel 1 (
    echo [!] Build echoue - ouverture de la version existante si presente...
)

rem Conversion du chemin en URL file:// (backslashs -> slashes)
set "p=%~dp0"
set "p=%p:\=/%"

echo [2/2] Ouverture de la page dans le navigateur...
start "" "file:///%p%index-standalone.html"
