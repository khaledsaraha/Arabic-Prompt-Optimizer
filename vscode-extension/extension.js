// Arabic Prompt Bridge — VS Code extension
// Multi-instance aware: each VS Code window grabs its own port from a range,
// publishes itself to a shared registry, and exposes a /health endpoint that
// reports its workspace so the web page can pick a target.

const vscode = require('vscode');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const PORT_RANGE_START = 39871;
const PORT_RANGE_END   = 39880;
const REGISTRY_FILE    = path.join(os.tmpdir(), 'arabic-prompt-bridge-instances.json');
const HEARTBEAT_MS     = 30_000;
const STALE_AFTER_MS   = 90_000;

let server = null;
let activePort = null;
let statusItem = null;
let heartbeatTimer = null;
const instanceId = crypto.randomBytes(6).toString('hex');

function activate(context) {
  statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusItem.command = 'arabicPromptBridge.start';
  context.subscriptions.push(statusItem);
  updateStatus(false);

  context.subscriptions.push(
    vscode.commands.registerCommand('arabicPromptBridge.start', () => startServer(context)),
    vscode.commands.registerCommand('arabicPromptBridge.stop', () => stopServer()),
    vscode.commands.registerCommand('arabicPromptBridge.newChat', () => openNewChat()),
    vscode.commands.registerCommand('arabicPromptBridge.sendToChat', async () => {
      const text = await vscode.env.clipboard.readText();
      if (!text) {
        vscode.window.showWarningMessage('Clipboard is empty.');
        return;
      }
      await openCopilotChat(text, 'chat');
    })
  );

  const cfg = vscode.workspace.getConfiguration('arabicPromptBridge');
  if (cfg.get('autoStart', true)) startServer(context);
}

function deactivate() {
  stopServer();
}

// =========================================================
//  Workspace identity
// =========================================================
function getWorkspaceLabel() {
  const folders = vscode.workspace.workspaceFolders;
  if (folders && folders.length) return folders[0].name;
  if (vscode.workspace.name) return vscode.workspace.name;
  return '(no workspace)';
}

function getWorkspacePath() {
  const folders = vscode.workspace.workspaceFolders;
  if (folders && folders.length) return folders[0].uri.fsPath;
  return '';
}

// =========================================================
//  Multi-instance registry (shared file in OS temp)
// =========================================================
function readRegistry() {
  try {
    const raw = fs.readFileSync(REGISTRY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) { return []; }
}

function writeRegistry(list) {
  try { fs.writeFileSync(REGISTRY_FILE, JSON.stringify(list, null, 2)); } catch (_) {}
}

function pruneStale(list) {
  const now = Date.now();
  return list.filter(e => (now - (e.heartbeat || 0)) < STALE_AFTER_MS);
}

function publishInstance() {
  if (!activePort) return;
  const list = pruneStale(readRegistry()).filter(e => e.id !== instanceId);
  list.push({
    id: instanceId,
    pid: process.pid,
    port: activePort,
    workspace: getWorkspaceLabel(),
    workspacePath: getWorkspacePath(),
    heartbeat: Date.now()
  });
  writeRegistry(list);
}

function unpublishInstance() {
  const list = readRegistry().filter(e => e.id !== instanceId);
  writeRegistry(list);
}

// =========================================================
//  HTTP BRIDGE
// =========================================================
function tryListen(port, allowedOrigins) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => handleRequest(req, res, allowedOrigins));
    srv.once('error', (err) => {
      if (err.code === 'EADDRINUSE') resolve(null);
      else resolve({ error: err });
    });
    srv.listen(port, '127.0.0.1', () => resolve({ server: srv, port }));
  });
}

async function startServer(context) {
  if (server) {
    vscode.window.showInformationMessage(
      'Arabic Bridge already running on :' + activePort + ' (' + getWorkspaceLabel() + ')'
    );
    return;
  }
  const cfg = vscode.workspace.getConfiguration('arabicPromptBridge');
  const allowedOrigins = cfg.get('allowedOrigins', ['*']);
  const preferred = cfg.get('port', PORT_RANGE_START);

  // Try preferred first, then the rest of the range.
  const ports = [preferred];
  for (let p = PORT_RANGE_START; p <= PORT_RANGE_END; p++) {
    if (p !== preferred) ports.push(p);
  }

  for (const port of ports) {
    const result = await tryListen(port, allowedOrigins);
    if (result && result.server) {
      server = result.server;
      activePort = result.port;
      updateStatus(true, activePort);
      publishInstance();
      heartbeatTimer = setInterval(publishInstance, HEARTBEAT_MS);
      if (context) context.subscriptions.push({ dispose: stopServer });
      vscode.window.showInformationMessage(
        'Arabic Bridge: ' + getWorkspaceLabel() + ' → http://127.0.0.1:' + activePort
      );
      return;
    }
  }
  vscode.window.showErrorMessage(
    'Arabic Bridge: no free port in ' + PORT_RANGE_START + '-' + PORT_RANGE_END
  );
}

function stopServer() {
  if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
  unpublishInstance();
  if (server) {
    server.close();
    server = null;
    activePort = null;
    updateStatus(false);
  }
}

function updateStatus(running, port) {
  if (!statusItem) return;
  if (running) {
    statusItem.text = '$(globe) Arabic Bridge :' + port;
    statusItem.tooltip = 'Bridge for ' + getWorkspaceLabel() + ' (port ' + port + '). Click to restart.';
  } else {
    statusItem.text = '$(circle-slash) Arabic Bridge';
    statusItem.tooltip = 'Click to start the Arabic Prompt Bridge.';
  }
  statusItem.show();
}

// =========================================================
//  Request handler
// =========================================================
function handleRequest(req, res, allowedOrigins) {
  const origin = req.headers.origin || '*';
  const allow = allowedOrigins.includes('*') || allowedOrigins.includes(origin);
  res.setHeader('Access-Control-Allow-Origin', allow ? origin : 'null');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }

  // /health — identify this instance
  if (req.method === 'GET' && req.url === '/health') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      ok: true,
      name: 'arabic-prompt-bridge',
      instanceId,
      pid: process.pid,
      port: activePort,
      workspace: getWorkspaceLabel(),
      workspacePath: getWorkspacePath()
    }));
    return;
  }

  // /instances — list all known live instances (from shared registry)
  if (req.method === 'GET' && req.url === '/instances') {
    const live = pruneStale(readRegistry());
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ instances: live, self: instanceId }));
    return;
  }

  // /context — active editor file + selection + language
  if (req.method === 'GET' && req.url === '/context') {
    const editor = vscode.window.activeTextEditor;
    let payload = { workspace: getWorkspaceLabel() };
    if (editor) {
      const doc = editor.document;
      const sel = editor.selection;
      const selectedText = sel && !sel.isEmpty ? doc.getText(sel) : '';
      payload.file = vscode.workspace.asRelativePath(doc.uri);
      payload.language = doc.languageId;
      payload.selection = selectedText.slice(0, 4000); // cap
      payload.selectionLines = sel && !sel.isEmpty
        ? (sel.start.line + 1) + '-' + (sel.end.line + 1) : '';
      payload.cursorLine = sel ? (sel.active.line + 1) : null;
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(payload));
    return;
  }

  // /files — list all workspace files (excludes node_modules, dist, .git, bin, obj)
  if (req.method === 'GET' && req.url === '/files') {
    const EXCLUDE = '**/{node_modules,dist,out,build,bin,obj,.git,.vscode,.vs,__pycache__,coverage,packages}/**';
    vscode.workspace.findFiles('**/*', EXCLUDE, 2000).then(uris => {
      const files = uris.map(u => {
        const relPath = vscode.workspace.asRelativePath(u);
        const ext = path.extname(relPath).slice(1).toLowerCase();
        const langMap = {
          ts:'typescript', tsx:'typescript', js:'javascript', jsx:'javascript',
          cs:'csharp', cshtml:'razor', py:'python', dart:'dart', go:'go',
          java:'java', kt:'kotlin', rs:'rust', cpp:'cpp', c:'c',
          html:'html', css:'css', scss:'scss', json:'json', yaml:'yaml',
          yml:'yaml', md:'markdown', sql:'sql', sh:'shell', xml:'xml'
        };
        return { path: relPath, lang: langMap[ext] || ext || 'text' };
      }).sort((a, b) => a.path.localeCompare(b.path));
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ workspace: getWorkspaceLabel(), files }));
    }).catch(err => {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: String(err.message || err) }));
    });
    return;
  }

  // /file?p=relative/path — read a single file (capped at 32 KB)
  if (req.method === 'GET' && req.url.startsWith('/file?')) {
    const qs = new URLSearchParams(req.url.slice(req.url.indexOf('?')));
    const relPath = qs.get('p') || '';
    if (!relPath) { res.statusCode = 400; res.end(JSON.stringify({ error: 'Missing ?p= param' })); return; }
    const folders = vscode.workspace.workspaceFolders;
    if (!folders || !folders.length) { res.statusCode = 404; res.end(JSON.stringify({ error: 'No workspace' })); return; }
    const abs = path.join(folders[0].uri.fsPath, relPath);
    // Security: ensure the resolved path is inside the workspace folder
    const wsRoot = folders[0].uri.fsPath + path.sep;
    if (!abs.startsWith(wsRoot)) { res.statusCode = 403; res.end(JSON.stringify({ error: 'Path outside workspace' })); return; }
    try {
      const content = fs.readFileSync(abs, 'utf8').slice(0, 32768); // 32 KB cap
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ path: relPath, content }));
    } catch (err) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Cannot read file: ' + String(err.message || err) }));
    }
    return;
  }

  if (req.method !== 'POST' || !req.url.startsWith('/prompt')) {
    res.statusCode = 404; res.end('Not found'); return;
  }
  if (!allow) { res.statusCode = 403; res.end('Origin not allowed'); return; }

  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 200_000) { req.destroy(); }
  });
  req.on('end', async () => {
    try {
      const data = JSON.parse(body || '{}');
      const prompt = String(data.prompt || '').trim();
      const rawMode = String(data.mode || 'chat');
      // Supported modes: chat, edits, new-chat
      const mode = ['edits', 'new-chat'].includes(rawMode) ? rawMode : 'chat';
      if (!prompt) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Missing "prompt" field' }));
        return;
      }
      const ok = await openCopilotChat(prompt, mode);
      // Bring this VS Code window to the front so the user sees the chat.
      try { await vscode.commands.executeCommand('workbench.action.focusActiveEditorGroup'); } catch (_) {}
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        ok,
        sentChars: prompt.length,
        mode,
        workspace: getWorkspaceLabel(),
        instanceId
      }));
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: String(err.message || err) }));
    }
  });
}

// =========================================================
//  Hand off to Copilot Chat (with "new chat" support)
// =========================================================
async function openNewChat() {
  const candidates = [
    'workbench.action.chat.newChat',
    'workbench.action.chat.new',
    'github.copilot.chat.newChat'
  ];
  for (const cmd of candidates) {
    try { await vscode.commands.executeCommand(cmd); return true; } catch (_) {}
  }
  return false;
}

async function openCopilotChat(prompt, mode) {
  // For new-chat: open a fresh conversation FIRST, then send the prompt.
  if (mode === 'new-chat') {
    // Make sure chat panel is visible.
    try { await vscode.commands.executeCommand('workbench.action.chat.open'); } catch (_) {}
    await openNewChat();
    // Small delay to let the new chat take focus before injecting the query.
    await new Promise(r => setTimeout(r, 150));
  }

  const candidates = mode === 'edits'
    ? [
        { cmd: 'workbench.action.chat.openEditSession', arg: { query: prompt } },
        { cmd: 'github.copilot.chat.edits.focus',        arg: { query: prompt } },
        { cmd: 'workbench.action.chat.open',             arg: { query: prompt, mode: 'edit' } }
      ]
    : [
        { cmd: 'workbench.action.chat.open',             arg: { query: prompt } },
        { cmd: 'workbench.panel.chat.view.copilot.focus' },
        { cmd: 'github.copilot.chat.focus' }
      ];

  for (const c of candidates) {
    try {
      await vscode.commands.executeCommand(c.cmd, c.arg);
      await vscode.env.clipboard.writeText(prompt);
      return true;
    } catch (_) { /* try next */ }
  }
  await vscode.env.clipboard.writeText(prompt);
  vscode.window.showInformationMessage(
    'Copilot Chat command not available. Prompt copied to clipboard — paste it into Copilot Chat.'
  );
  return false;
}

module.exports = { activate, deactivate };
