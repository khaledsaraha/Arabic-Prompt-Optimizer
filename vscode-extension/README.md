# Arabic Prompt Bridge

Connects the Arabic Prompt Optimizer (`index.html`) to GitHub Copilot Chat inside VS Code.

## What it does
1. **Local HTTP bridge** on `http://127.0.0.1:39871` — the web app POSTs the optimized prompt and the extension opens it directly in Copilot Chat.
2. **`@arabic` chat participant** — type `@arabic <طلب بالعربية>` inside Copilot Chat and the extension translates/optimizes it (using your Copilot model) and forwards it.

## Install (dev mode)
1. Open the parent folder `tools/` in VS Code.
2. Press <kbd>F5</kbd> → an Extension Development Host window opens with the bridge already running.
3. You will see `🌐 Arabic Bridge :39871` in the status bar.

## Install (packaged)
```powershell
cd vscode-extension
npm install -g @vscode/vsce
vsce package
code --install-extension arabic-prompt-bridge-0.1.0.vsix
```

## Settings
| Key | Default | Notes |
|---|---|---|
| `arabicPromptBridge.port` | `39871` | Loopback only (`127.0.0.1`). |
| `arabicPromptBridge.allowedOrigins` | `["*"]` | Restrict to specific origins for tighter security. |
| `arabicPromptBridge.autoStart` | `true` | Start with VS Code. |

## Bridge protocol
`POST /prompt`
```json
{ "prompt": "Build a login page...", "mode": "chat" }
```
`mode` can be `"chat"` (default) or `"edits"`.

`GET /health` → `{ "ok": true }`
