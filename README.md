# 🚀 Arabic Prompt Optimizer — محسّن البرومبت العربي

> Transform your Arabic development requests into professional English prompts for GitHub Copilot, Cursor, Claude Code, and more — with direct VS Code integration.

<div align="center">

![Version](https://img.shields.io/badge/version-0.5.0-6366f1?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-16a34a?style=flat-square)
![No Server](https://img.shields.io/badge/server-none%20required-16a34a?style=flat-square)
![VS Code](https://img.shields.io/badge/VS%20Code-≥%201.90-007ACC?style=flat-square&logo=visualstudiocode)
![Stack](https://img.shields.io/badge/stack-Vanilla%20HTML%20%2F%20CSS%20%2F%20JS-f59e0b?style=flat-square)

</div>

---

## ✨ What is this?

Arabic-speaking developers often struggle to write effective AI prompts in English. This tool bridges that gap — write your request in Arabic, and get a structured, context-aware English prompt ready to paste into your AI coding assistant.

**No frameworks. No build step. No server. Just open `index.html`.**

---

## 📸 Key Features

| Feature | Description |
|---|---|
| 🔐 **Local Encryption** | API keys encrypted with AES-GCM 256-bit + PBKDF2 (200K iterations). Nothing leaves your machine. |
| 🌐 **3 AI Providers** | Anthropic Claude · OpenRouter (20+ models) · OpenAI GPT-4o |
| 📐 **8 Smart Templates** | Bug Fix · Feature · API CRUD · UI Component · Refactor · Tests · DB Migration · Code Review |
| 🖥️ **VS Code Bridge** | Sends prompts directly to GitHub Copilot Chat in any open VS Code window |
| 📂 **File Browser** | Browse your project files and reference them as `#filename` hashtags |
| 📜 **Full History** | Last 50 conversations — filterable by VS Code window/project |
| ⚡ **Smart Cache** | Last 20 results cached — same request never hits the API twice |
| 💰 **Cost Tracking** | Daily token usage (input + output) per provider |
| 🏗️ **Project Profiles** | Razor Pages · ASP.NET API · Angular · Flutter · Generic — presets auto-fill tech context |
| 🌙 **Dark Mode** | Automatic via `prefers-color-scheme` |

---

## 🗂️ Project Structure

```
tools/
├── index.html              # Main web app (single file — all HTML + CSS + JS)
├── docs.html               # Full documentation page
└── vscode-extension/
    ├── extension.js        # VS Code extension (Node.js, no dependencies)
    ├── package.json        # Extension manifest (v0.5.0)
    └── arabic-prompt-bridge-0.5.0.vsix   # Pre-built extension
```

---

## ⚙️ Architecture

```
┌─────────────────────────────────────────────┐
│           index.html  (Web App)              │
│  ┌────────────┐  ┌───────────┐  ┌─────────┐ │
│  │  Sidebar   │  │  Input /  │  │ History │ │
│  │  Filters   │  │  Output   │  │  Panel  │ │
│  └────────────┘  └───────────┘  └─────────┘ │
└────────────────────┬────────────────────────┘
                     │ HTTP (loopback 127.0.0.1 only)
┌────────────────────▼────────────────────────┐
│     arabic-prompt-bridge (VS Code Extension) │
│  Ports: 39871–39880  │  Supports 10 windows  │
│  /health  /context  /files  /file  /prompt   │
└────────────────────┬────────────────────────┘
                     │ VS Code API
┌────────────────────▼────────────────────────┐
│              GitHub Copilot Chat             │
└─────────────────────────────────────────────┘
```

The VS Code extension runs a **loopback-only HTTP bridge** — it is completely inaccessible from the internet.

---

## 🛠️ First-Time Setup

### Prerequisites

| Requirement | Version | Purpose |
|---|---|---|
| VS Code | ≥ 1.90 | Core environment |
| GitHub Copilot | Any | Receive prompts in chat |
| Node.js | ≥ 18 LTS | Build the extension (one-time only) |
| Modern browser | Chrome / Edge / Firefox | Run the web app |
| API Key | — | Anthropic, OpenRouter, or OpenAI |

---

### Step 1 — Install Node.js

Download the **LTS** installer from [nodejs.org](https://nodejs.org) and run it with default options.

Verify:
```powershell
node --version   # v18.x.x or higher
npm --version    # 9.x.x or higher
```

---

### Step 2 — Install `vsce` (VS Code Extension packager)

```powershell
npm install -g @vscode/vsce
```

Verify:
```powershell
vsce --version
```

---

### Step 3 — Build & Install the Extension

```powershell
# Navigate to the extension folder
cd "c:\path\to\tools\vscode-extension"

# Package the extension (press Y on any prompts)
vsce package --allow-missing-repository

# Install into VS Code
code --install-extension arabic-prompt-bridge-0.5.0.vsix --force
```

> **Expected output:** `Extension 'arabic-prompt-bridge-0.5.0.vsix' was successfully installed.`

---

### Step 4 — Reload VS Code

Open **Command Palette** (`Ctrl+Shift+P`) and run:
```
Developer: Reload Window
```

✅ **Success indicator:** The status bar at the bottom of VS Code shows `🌐 Arabic Bridge :39871`

---

### Step 5 — Open the Web App

Open `index.html` directly in your browser. No server needed.

On **first launch**, the Settings screen appears:
1. Choose your AI provider (Anthropic recommended for Arabic)
2. Enter your API key
3. Set a strong passphrase (used to encrypt your key locally)
4. Click **Save & Continue**

> 💡 Bookmark `index.html` for quick daily access. Your API key is stored encrypted in `localStorage` — only you can unlock it with your passphrase.

---

## 🔑 Getting an API Key

| Provider | Best For | Get Key |
|---|---|---|
| **Anthropic** | Best Arabic understanding, Claude Sonnet 4 | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| **OpenRouter** | Access 20+ models with one key | [openrouter.ai/keys](https://openrouter.ai/keys) |
| **OpenAI** | GPT-4o, o4-mini | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |

---

## 📋 Daily Usage

```
1. Select your project type    →  Sidebar › 🏗️ Project Type
2. Select task type            →  Sidebar › 📋 Task Type
3. Choose a template           →  Sidebar › 📐 Template
4. Add tech context (optional) →  Sidebar › ⚙️ Context
5. Write your request          →  Center text area (Arabic)
6. Click ✨ Optimize           →  English prompt appears
7. Send to VS Code             →  Sidebar › 🖥️ VS Code › ↗ Send
```

---

## 🖥️ VS Code Bridge API Reference

All endpoints are on `http://127.0.0.1:PORT` (loopback only — not accessible from internet).

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Instance identity (name, port, workspace) |
| GET | `/instances` | All active VS Code windows |
| GET | `/context` | Active file + selection + cursor position |
| GET | `/files` | All workspace files (excludes node_modules, dist, .git) |
| GET | `/file?p=path` | Single file content (32 KB cap, path-traversal protected) |
| POST | `/prompt` | Send prompt to Copilot Chat (modes: `chat`, `new-chat`, `edits`) |

---

## 🔐 Security & Privacy

- **API keys never leave your machine** — stored encrypted with AES-GCM 256-bit
- **Key derivation:** PBKDF2-SHA256 with 200,000 iterations
- **Passphrase:** never stored — used only in memory for decryption
- **Bridge server:** binds to `127.0.0.1` only — zero internet exposure
- **Path traversal protection:** `/file` endpoint validates all paths stay within the workspace folder
- **Export backup:** use the **Export .enc** button to save an encrypted backup of your vault

---

## 🐛 Troubleshooting

<details>
<summary><b>Extension doesn't appear in status bar</b></summary>

1. Check it's installed: `Ctrl+Shift+X` → search "Arabic Prompt Bridge"
2. Run from Command Palette: `Arabic Prompt Bridge: Start local server`
3. If still missing, fully restart VS Code

</details>

<details>
<summary><b>Web app doesn't detect VS Code</b></summary>

1. Confirm status bar shows `🌐 Arabic Bridge :PORT`
2. Click the ⟳ refresh button in the VS Code sidebar section
3. The app auto-refreshes every 15 seconds

</details>

<details>
<summary><b>"Wrong passphrase" error</b></summary>

The passphrase is case-sensitive. If forgotten, click **Reset vault** on the lock screen — this clears the vault so you can start fresh. Make sure you have an `.enc` backup first.

</details>

<details>
<summary><b>Failed to load project files</b></summary>

1. Ensure extension **v0.5.0** is installed (v0.4.x doesn't support `/files`)
2. Run `Developer: Reload Window` in VS Code after installing/updating
3. Make sure a **workspace folder** is open in VS Code (not just a single file)

</details>

<details>
<summary><b>Error 429 — Rate Limited</b></summary>

The app applies a 30-second cooldown after 2 consecutive 429 errors. Wait for the countdown. To reduce frequency: use **Concise** verbosity mode.

</details>

---

## 📦 localStorage Keys

| Key | Contents |
|---|---|
| `apo_vault_v1` | Encrypted API settings |
| `apo_history_v1` | Last 50 conversations |
| `apo_cache_v1` | Last 20 cached results |
| `apo_cost_v1` | Daily token usage stats |
| `apo_projects_selected` | Selected project types |
| `apo_tasks_selected` | Selected task types |

---

## 📝 Changelog

### v0.5.0 — May 2026
- 📂 File Browser — browse workspace files, multi-select, insert as `#hashtag` references
- 👁 Full conversation viewer modal (per history entry)
- 🔌 New `/files` and `/file` endpoints in the VS Code extension
- 🖥️ History now filterable by VS Code window/project
- 📐 Template prefix replacement (changing template swaps the prefix cleanly)
- 📖 Professional documentation page (`docs.html`)

### v0.4.0
- Multi-instance VS Code support (ports 39871–39880, up to 10 windows)
- Auto-context from active editor file and text selection
- Instance registry with 15-second auto-refresh

### v0.3.0
- 8 prompt templates
- Diff mode
- Re-optimize with notes
- Conversation history (50 entries)
- Daily cost tracking
- Smart cache (20 entries)
- Rate-limit guard

### v0.2.0
- Multi-select sidebar filters (project type + task type)
- Custom filter additions
- 5 project profiles (Razor, ASP.NET API, Angular, Flutter, Generic)
- Few-shot examples in detailed verbosity mode

### v0.1.0
- AES-GCM 256-bit encryption + PBKDF2
- 3 AI providers: Anthropic, OpenRouter, OpenAI
- Encrypted settings export/import (`.enc`)
- Basic VS Code bridge

---

## 📄 License

MIT © 2026

---

<div align="center">
<sub>Built for Arabic-speaking developers · بُني لمطوري اللغة العربية</sub>
</div>
