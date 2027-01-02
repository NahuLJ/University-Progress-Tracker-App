const { app, BrowserWindow, protocol, dialog } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// El portable corre Electron desde %TEMP%; usar la ruta del .exe original
// como AUMID hace que la ventana se agrupe con el icono fijado en la taskbar.
app.setAppUserModelId(process.env.PORTABLE_EXECUTABLE_FILE || 'com.lauty.appuniversitaria');

let backendProc = null;
let mainWindow = null;
let splashWindow = null;

// Avisa al wrapper portable (NSIS) que el splash HTML ya está visible,
// para que destruya el splash nativo que mostró al iniciar el .exe.
function notifySplashReady() {
  const marker = process.env.APP_SPLASH_READY_FILE;
  if (!marker) return;
  try {
    fs.writeFileSync(marker, '1');
  } catch {
    /* el splash nativo se cierra igual por timeout */
  }
}

// Parseo manual de .env (evita depender de dotenv en el paquete)
function parseEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
    if (m) out[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

function resolveBackendDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'backend')
    : path.join(__dirname, '..', 'backend', 'release');
}

function startBackend() {
  const backendDir = resolveBackendDir();
  const exe = path.join(backendDir, 'backend.exe');

  let envFile = path.join(backendDir, '.env');
  if (!fs.existsSync(envFile) && !app.isPackaged) {
    envFile = path.join(__dirname, '..', 'backend', '.env');
  }
  const envVars = parseEnv(envFile);

  if (!fs.existsSync(exe)) {
    dialog.showErrorBox(
      'No se encontró el backend',
      `No existe:\n${exe}\n\nCompilá el backend primero (npm run build y npm run package:exe en backend/).`,
    );
    return;
  }

  backendProc = spawn(exe, [], {
    cwd: backendDir,
    env: { ...process.env, ...envVars, PORT: envVars.PORT || '3000' },
    windowsHide: true,
  });

  backendProc.stdout.on('data', (d) => console.log('[backend]', d.toString().trimEnd()));
  backendProc.stderr.on('data', (d) => console.error('[backend]', d.toString().trimEnd()));
  backendProc.on('error', (e) => console.error('[backend] no inició:', e));
  backendProc.on('exit', (code) => console.log('[backend] terminó con código', code));
}

// Protocolo custom para que React Router (historial) funcione bajo file:// con MIME correcto
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.map': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

function registerAppProtocol() {
  const root = app.isPackaged
    ? path.join(process.resourcesPath, 'frontend')
    : path.join(__dirname, '..', 'frontend', 'dist');

  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    let filePath = path.join(root, decodeURIComponent(pathname));
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(root, 'index.html'); // fallback SPA
    }
    const data = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    return new Response(data, {
      headers: { 'content-type': MIME[ext] || 'application/octet-stream' },
    });
  });
}

async function waitForBackend(url, attempts = 80, delayMs = 250) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return true;
    } catch {
      /* aún no arrancó */
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

function createSplashWindow() {
  const win = new BrowserWindow({
    width: 720,
    height: 405,
    frame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    show: false,
    center: true,
    skipTaskbar: true,
    backgroundColor: '#0B0E14',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) win.show();
    notifySplashReady();
  });
  win.on('closed', () => {
    if (splashWindow === win) splashWindow = null;
  });
  win.loadFile(path.join(__dirname, 'splash.html'));
  return win;
}

function closeSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
  splashWindow = null;
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    notifySplashReady();
    closeSplash();
    mainWindow.show();
  });
  await waitForBackend('http://localhost:3000/api/docs');
  mainWindow.loadURL('app://bundle/');
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  notifySplashReady();
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    splashWindow = createSplashWindow();
    const splashFallback = setTimeout(notifySplashReady, 10000);
    splashFallback.unref();
    startBackend();
    registerAppProtocol();
    await createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

function killBackend() {
  if (backendProc && !backendProc.killed) {
    backendProc.kill();
    backendProc = null;
  }
}

app.on('window-all-closed', () => {
  killBackend();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  closeSplash();
  killBackend();
});
process.on('exit', killBackend);
