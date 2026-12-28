# GW2Todo

A local web app — a *todo list* designed for **Guild Wars 2** players — to track daily and weekly in-game activities, with an **automatic content suggestion engine** based on your account inventory (via the official GW2 API).

No framework, no build step required to run: vanilla HTML/CSS/JS (ES modules, bundled to a single classic script for `file://` use).

## Features

- **Daily / Weekly task tracking** with categories (solo, overworld group, organized group), progress counters, waypoint links, event countdowns on cards
- **Config-driven**: tasks are defined in a TOML file (`assets/js/config/defaultConfig.toml`) with an **integrated editor** (gear icon ⚙️)
- **Event timers**: each task can declare `event_times` (interpreted as **UTC**, like GW2 event timers) and an optional `event_day` for weekly events
- **Auto reset** of daily/weekly tasks at configurable times
- **Persistence** in `localStorage`, with **JSON export/import** of the full state (config + progress) — useful to migrate between origins (`file://` vs `http://localhost`) or back up
- **Suggestions tab** 💡: enter your GW2 API key once (stored only in this browser's localStorage) and the app reads your inventory (material storage, wallet, shared inventory, bank, character bags) via `https://api.guildwars2.com/v2`, then suggests what to do **by priority**:
  - **P1** — Drakkar and Hammerhart Rumble whenever the event is up (±5 min), regardless of any threshold
  - **P2** — imminent meta events (±5 min) whose currency is below its threshold (EoD writs < 100, Curious Mursaat Remnants < 100, Static Charge < 1000, Pinch of Stardust < 1000, Lump of Aurillium < 1000, Ley Line Crystal < 1000); if no meta is imminent, solo zone activities move up to P2
  - **P3** — solo zone activities below threshold while a meta is imminent (Janthir zones, Inner Nayos, Rifts)
  - **P4** — metas whose currency is lacking but not imminent (with next start time)
  - **P5** — Airship Part farming (Verdant Brink loop events)
  - Inventory cache is persisted in `localStorage` and refreshed from the API only every 30 min

## Quick start

### One-file launcher (recommended)

Double-click **`GW2Todo.bat`**: it rebuilds the standalone bundle and opens the app in your default browser. **No local server needed.**

### Manual standalone mode (`file://`)

```bash
node tools/build-standalone.mjs
```

then open `index-standalone.html` directly. ES modules are blocked on `file://` (CORS), so the build bundles all JS into a single classic script (`assets/js/bundle.js`) and embeds the real `defaultConfig.toml` (since `fetch` is blocked on `file://`).

### Local server (development)

```bash
python -m http.server 8000
# then open http://localhost:8000
```

or right-click `index.html` → "Open with Live Server" (VS Code).

## GW2 API key (for the Suggestions tab)

1. Create a key at https://account.arena.net/applications with permissions **`account`**, **`wallet`**, **`characters`**, **`inventories`**
2. ⚙️ → **Global Settings** → paste the key → "Enregistrer la clé" → "Tester la clé"
3. Open the **Suggestions** tab → Refresh

The key is sent as `?access_token=` (the GW2 API sends `Access-Control-Allow-Origin: *`), so it works from `file://` too.

## Project layout

```
index.html                  app shell
assets/css/styles.css       styles (light theme)
assets/js/main.js           entry point
assets/js/config/           TOML parsing, config load/export (defaultConfig.toml)
assets/js/state/            global state + localStorage
assets/js/ui/               rendering, config editor, suggestions panel
assets/js/handlers/         event handlers, tab switching
assets/js/tasks/            task state, reset logic
assets/js/utils/            time utils (UTC event timers)
assets/js/api/gw2Api.js     GW2 API client
assets/js/suggestions/      suggestion engine (rules + priorities)
tools/build-standalone.mjs  file:// build (esbuild bundle + embedded TOML)
context/                    project documentation (French)
GW2Todo.bat                 one-file launcher (rebuild + open browser)
```

## Notes

- After editing the config in the editor ("Save & Export to defaultConfig.toml"), replace `assets/js/config/defaultConfig.toml` with the downloaded file; the next `GW2Todo.bat` run re-embeds it.
- `file://` and `http://localhost:8000` are different `localStorage` origins — use the JSON export/import in Global Settings to migrate your progress.

## License

[MIT](LICENSE) © 2026 Denis Ronteix
