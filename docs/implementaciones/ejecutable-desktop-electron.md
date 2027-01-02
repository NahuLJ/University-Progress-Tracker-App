# Generar un ejecutable de la aplicación (Desktop con Electron + pkg)

> Objetivo: empaquetar el frontend (React/Vite) y el backend (NestJS) en **un único ejecutable de Windows** que, al abrirse, muestre la app y arranque la API automáticamente.

---

## 0. Requisitos previos (en la máquina que compila)

- **Node.js 20 LTS** y npm (coincide con `node20-win-x64` del target de `pkg`).
- **MariaDB 11.5** corriendo (o acceso a una instancia remota) para probar el backend.
- **Windows** (el documento apunta a `.exe`; para otros SO cambiar el target de `pkg`/`electron-builder`).
- Haber hecho `npm install` en `backend/` y `frontend/`.

> La máquina donde **se ejecuta** el `.exe` NO necesita Node.js: el runtime va embebido. Sí necesita acceso a MariaDB (ver sección 8).

---

## 1. Aclaración importante: ¿una sola biblioteca alcanza?

| Enfoque | Bibliotecas | Resultado |
|---|---|---|
| **`@yao-pkg/pkg` (solo backend)** | 1 | Un `.exe` que corre la API NestJS. El frontend se sigue sirviendo aparte (Vite o build estático). |
| **Electron + electron-builder (+ pkg)** | 2-3 | **Un único `.exe`** que abre la ventana con el frontend y arranca el backend como proceso hijo. |

El fork mantenido de `pkg` es **`@yao-pkg/pkg`** (el `pkg` original de Vercel está archivado/deprecado).

Si lo que querés es "un solo `.exe` que al abrirlo inicia todo", el camino correcto es **Electron** empaquetando el frontend y lanzando el backend (empaquetado con `pkg`) como proceso hijo. Este documento cubre ese camino completo, y al final deja el alternativo (solo `pkg`).

**La base de datos NO se empaqueta.** MariaDB sigue siendo externa (ver sección 8). Ningún recompilado del `.exe` borra datos.

---

## 2. Arquitectura del ejecutable

```
AppUniversitaria.exe (Electron)
    │
    ├── BrowserWindow  ── carga el build de React (frontend/dist)
    │
    └── spawn()  ── inicia backend.exe (pkg) en http://localhost:3000
                          │
                          └── se conecta a MariaDB (localhost:3306) vía .env
```

- El frontend ya apunta a `http://localhost:3000/api` (`frontend/.env`), que es donde correrá el backend empaquetado. **No hay que cambiar la URL.**
- El backend escucha en `process.env.PORT ?? 3000` (`backend/src/main.ts`).

---

## 3. Estructura agregada al repo

```
desktop/                      ← nuevo proyecto Electron
├── package.json
├── main.js                   ← proceso principal: arranca backend + abre ventana
├── preload.js
├── scripts/
│   └── dist.cjs              ← build portable con plantilla NSIS propia
└── build/
    ├── icon.ico              ← ícono del .exe (multi-tamaño 16..256)
    ├── icon.png              ← fuente 1024x1024 del ícono
    ├── splash.bmp            ← splash nativo 720x405 (24 bits) para NSIS
    └── portable.nsi          ← plantilla portable: splash nativo hasta splash HTML listo
```

Se agrega como un tercer paquete (junto a `backend/` y `frontend/`).

> **Splash:** `desktop/splash.html` + `desktop/splash.jpg` se incluyen en `build.files`. Electron abre una ventana sin marco 720x405 mientras arranca el backend y la cierra cuando la ventana principal está lista (`ready-to-show`). Antes, al ejecutar el `.exe` portable, el wrapper NSIS muestra `desktop/build/splash.bmp` (splash nativo con `BgImage`, visible durante extracción y arranque de Electron). Electron escribe el archivo indicado por `APP_SPLASH_READY_FILE` cuando su splash HTML está visible; NSIS recién ahí destruye el splash nativo. `desktop/scripts/dist.cjs` reemplaza temporalmente `portable.nsi` de electron-builder por `desktop/build/portable.nsi` durante `npm run dist` y restaura el original al terminar.

> **Taskbar:** wrapper NSIS y Electron usan como AppUserModelID la ruta del `.exe` portable (`$EXEPATH` / `PORTABLE_EXECUTABLE_FILE`, fallback `com.lauty.appuniversitaria`). Así el icono fijado directo desde el `.exe` y la ventana que corre desde `%TEMP%` se agrupan en un solo botón para cualquier usuario. Además el wrapper crea/actualiza `Inicio\Programas\App Universitaria.lnk` apuntando al portable con ese mismo AUMID, para fijar desde Inicio.

> **Ícono:** se genera a partir del logo del frontend `frontend/src/assets/unifrontend-logo.jpg` (2000x2000). Ya quedó generado en `desktop/build/icon.ico` (con tamaños 16, 32, 48, 64, 128 y 256) y `desktop/build/icon.png` (1024x1024). Si querés regenerarlo tras cambiar el logo, ver el paso 4.3-bis.

---

## 4. Paso a paso

### 4.1 Compilar el backend a un `.exe` con `pkg`

1. En `backend/`, instalar el fork mantenido:

   ```bash
   npm install --save-dev @yao-pkg/pkg
   ```

2. Agregar el bloque `pkg` en `backend/package.json` (para incluir assets y fijar el entrypoint):

   ```jsonc
   "bin": "dist/src/main.js",
   "pkg": {
     "scripts": [
       "dist/**/*.js"
     ],
     "assets": [
       "node_modules/**/*.node",
       "node_modules/bcrypt/**/*"
     ],
     "outputPath": "release"
   }
   ```

   > `bcrypt` trae binarios nativos (`.node`): por eso se listan como assets. Si al ejecutar aparece "Cannot find module ... .node", agregar ese paquete a `assets`.

3. Compilar primero, luego empaquetar:

   ```bash
   npm run build
   npm run package:exe
   ```

   Genera `backend/release/backend.exe` (~40-90 MB, incluye runtime de Node).

4. Verificación rápida (con MariaDB corriendo):

   ```bash
   ./release/backend.exe
   # Debe levantar en http://localhost:3000 y servir /api y /api/docs
   ```

   > Si el proceso empaquetado no encuentra el `.env`, copiarlo junto al `.exe` (`backend/release/.env`) o pasarlo por variables de entorno al lanzarlo desde Electron (ver 4.4).

---

### 4.2 Compilar el frontend

1. En `frontend/`, generar el build estático:

   ```bash
   npm run build
   ```

   Genera `frontend/dist/` (HTML/CSS/JS).

2. **Gotcha de rutas (importante):** el router usa historial de navegador (`createBrowserRouter`). Bajo `file://` un refresh o un deep link falla. Solución recomendada: en Electron registrar un **protocolo custom** (`app://`) que siempre resuelva a `index.html` para rutas desconocidas (ver 4.4). Alternativa: servir el `dist/` desde el propio NestJS con `@nestjs/serve-static` y cargar `http://localhost:3000` (evita el problema, pero agrega una lib al backend).

---

### 4.3 Crear el proyecto `desktop/`

1. Crear carpeta y `package.json`:

   ```bash
   mkdir desktop
   cd desktop
   npm init -y
   ```

2. Instalar Electron y el empaquetador:

   ```bash
   npm install --save-dev electron electron-builder
   ```

3. `desktop/package.json` (campos clave):

   ```jsonc
   {
     "name": "app-universitaria",
     "version": "1.0.0",
     "main": "main.js",
     "scripts": {
       "start": "electron .",
       "dist": "electron-builder --win"
     },
     "build": {
       "appId": "com.lauty.appuniversitaria",
       "productName": "App Universitaria",
       "files": ["main.js", "preload.js"],
       "extraResources": [
         { "from": "../frontend/dist",       "to": "frontend" },
         { "from": "../backend/release/backend.exe", "to": "backend/backend.exe" },
         { "from": "../backend/.env",        "to": "backend/.env" }
       ],
       "win": {
         "target": ["portable"],
         "icon": "build/icon.ico"
       }
     }
   }
   ```

   > `portable` genera un único `.exe` autocontenido; `nsis` genera un instalador (`"target": ["nsis"]`).
   > `icon` apunta a `build/icon.ico`, que **ya está generado** a partir del logo del frontend (ver sección 3 y paso 4.3-bis). El `.ico` debe tener al menos 256x256; el actual incluye hasta 256.
   > `files` solo lista el código del proceso principal: `main.js` no depende de paquetes externos (usa solo módulos nativos + `electron`), por eso funciona sin empaquetar `node_modules`.

---

#### 4.3-bis Regenerar el ícono desde el logo del frontend

El ícono sale de `frontend/src/assets/unifrontend-logo.jpg`. Si cambiás el logo, regenerá `desktop/build/icon.ico` y `desktop/build/icon.png` recortando el isotipo (648,480)-(1368,1200) para excluir el wordmark, con este script de PowerShell (usa `System.Drawing`, sin dependencias externas):

```powershell
Add-Type -AssemblyName System.Drawing
$source = "frontend/src/assets/unifrontend-logo.jpg"
$outDir = "desktop/build"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$full = [System.Drawing.Image]::FromFile((Resolve-Path $source))
$src = New-Object System.Drawing.Bitmap(720, 720)
$gCrop = [System.Drawing.Graphics]::FromImage($src)
$gCrop.DrawImage($full, (New-Object System.Drawing.Rectangle(0, 0, 720, 720)), (New-Object System.Drawing.Rectangle(648, 480, 720, 720)), [System.Drawing.GraphicsUnit]::Pixel)
$gCrop.Dispose(); $full.Dispose()

function Resize-ToPngBytes([System.Drawing.Image]$img, [int]$size) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.DrawImage($img, 0, 0, $size, $size)
  $g.Dispose()
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  return ,$ms.ToArray()
}

[System.IO.File]::WriteAllBytes((Join-Path $outDir 'icon.png'), (Resize-ToPngBytes $src 1024))

$sizes = @(16, 32, 48, 64, 128, 256)
$images = @(); foreach ($s in $sizes) { $images += ,(Resize-ToPngBytes $src $s) }
$count = $sizes.Count
$offset = 6 + (16 * $count)

$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($ms)
$bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]$count)
for ($i = 0; $i -lt $count; $i++) {
  $s = $sizes[$i]; $len = $images[$i].Length
  $dim = if ($s -ge 256) { 0 } else { $s }
  $bw.Write([byte]$dim); $bw.Write([byte]$dim); $bw.Write([byte]0); $bw.Write([byte]0)
  $bw.Write([uint16]1); $bw.Write([uint16]32)
  $bw.Write([uint32]$len); $bw.Write([uint32]$offset)
  $offset += $len
}
foreach ($img in $images) { $bw.Write($img) }
$bw.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $outDir 'icon.ico'), $ms.ToArray())
$bw.Dispose(); $ms.Dispose(); $src.Dispose()
```

> Alternativa rápida con ImageMagick (si está instalado):
> `magick frontend/src/assets/unifrontend-logo.jpg -crop 720x720+648+480 +repage -define icon:auto-resize=256,128,64,48,32,16 desktop/build/icon.ico`

---

### 4.4 `desktop/main.js` (arrancar backend + carga segura del frontend)

```js
const { app, BrowserWindow, protocol } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

let backendProc = null;

// Parseo manual de .env (evita depender de `dotenv` en el paquete)
function parseEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

function startBackend() {
  const backendDir = app.isPackaged
    ? path.join(process.resourcesPath, 'backend')
    : path.join(__dirname, '../backend/release');

  const exe = path.join(backendDir, 'backend.exe');
  const envVars = parseEnv(path.join(backendDir, '.env'));

  backendProc = spawn(exe, [], {
    cwd: backendDir,
    env: { ...process.env, ...envVars, PORT: envVars.PORT || '3000' },
    windowsHide: true,
  });

  backendProc.stdout.on('data', (d) => console.log('[backend]', d.toString()));
  backendProc.stderr.on('data', (d) => console.error('[backend]', d.toString()));
  backendProc.on('error', (e) => console.error('[backend] no inició:', e));
}

// Protocolo custom para que React Router funcione bajo file:// y con MIME correcto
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
    : path.join(__dirname, '../frontend/dist');

  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    let filePath = path.join(root, decodeURIComponent(pathname));
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(root, 'index.html'); // fallback SPA (deep links / refresh)
    }
    const data = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    return new Response(data, {
      headers: { 'content-type': MIME[ext] || 'application/octet-stream' },
    });
  });
}

// Espera a que Nest esté escuchando antes de abrir la ventana
async function waitForBackend(url, attempts = 40, delayMs = 250) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return true;
    } catch { /* aún no arrancó */ }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  await waitForBackend('http://localhost:3000/api/docs');
  win.loadURL('app://bundle/');
}

app.whenReady().then(async () => {
  startBackend();
  registerAppProtocol();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (backendProc) backendProc.kill();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (backendProc) backendProc.kill();
});
```

> `main.js` usa solo módulos nativos (`child_process`, `path`, `fs`, `url` implícito en `URL`) y `electron`; por eso no se empaqueta `node_modules`. El `.env` se inyecta al `spawn` con un parser manual.
> `preload.js` puede quedar vacío: `// sin APIs expuestas por ahora`.

---

### 4.5 Generar el ejecutable final

1. Compilar backend y frontend y empaquetar el backend:

   ```bash
   cd backend
   npm run build
   npm run package:exe

   cd ../frontend
   npm run build
   ```

2. Empaquetar la app de escritorio:

   ```bash
   cd ../desktop
   npm run dist
   ```

3. Resultado: un `.exe` portable en `desktop/dist/` (o el instalador NSIS). Ese es **el único archivo a distribuir**.

---

### 4.6 Probar en modo desarrollo y `.gitignore`

- Para probar sin empaquetar (`cd desktop && npm start`), **primero** deben existir `backend/release/backend.exe` (paso 4.1) y `frontend/dist/` (paso 4.2); el `main.js` en modo dev los toma de esas rutas.
- Agregar al `.gitignore` de la raíz lo generado:

  ```gitignore
  backend/release/
  desktop/dist/
  desktop/node_modules/
  ```

- **Seguridad:** `extraResources` copia `backend/.env` dentro del `.exe`. Ese archivo tiene `DB_PASSWORD` y `JWT_SECRET`. Para distribuir, usá un `.env` con credenciales de despliegue (no las de desarrollo `root/root`) y recordá que el `.exe` es inspeccionable: **el `JWT_SECRET` y la password de BD viajan en el binario**. Si eso es un problema, apuntá a una BD/API remota administrada y no embebas secretos sensibles.

---

## 5. Flujo de actualización (agregaste una funcionalidad)

Cada cambio de código requiere **regenerar el `.exe`** (no hay hot-update):

```bash
# 1. Backend
cd backend
npm run build
npm run package:exe

# 2. Frontend
cd ../frontend
npm run build

# 3. Ejecutable final
cd ../desktop
npm run dist
```

Recomendado: subir `version` en `desktop/package.json` (p. ej. `1.0.1`) para distinguir builds. Distribuís el nuevo `.exe` y el usuario reemplaza el anterior.

- Cambios solo de frontend → igual hay que re-empaquetar (el frontend va embebido en `extraResources`).
- Nuevas dependencias del backend → `pkg` las incluye automáticamente en el nuevo `backend.exe`.

---

## 6. Tamaño y arranque

- `backend.exe` ≈ 40-90 MB (runtime Node incluido).
- Electron agrega Chromium ≈ 150-200 MB.
- `.exe` final portable ≈ 200-300 MB (normal en apps Electron).
- Al abrir el `.exe`: se inicia el backend en `localhost:3000`, aparece la ventana y el frontend consume la API.

---

## 7. Alternativa simple: solo `pkg` (sin Electron)

Si no necesitás ventana de escritorio y solo querés distribuir el **backend** como binario:

```bash
cd backend
npm install --save-dev @yao-pkg/pkg
npm run build
npm run package:exe
```

Correr `backend.exe` levanta la API en `http://localhost:3000`. El frontend se sirve aparte (`npm run dev` o el `dist/` con un servidor estático). **No** genera un único `.exe` con la UI.

---

## 8. Base de datos: qué pasa con los datos

- MariaDB es **externa**; `backend/src/config/database.config.ts` se conecta a `localhost:3306`, base `seguimiento_universitario`, usando las variables de `backend/.env`.
- `pkg`/Electron **no tocan la base**: solo empaquetan código + runtime.
- Recompilar el `.exe` N veces **no borra ni modifica** datos. La persistencia vive en MariaDB.
- `synchronize: true` en la config de TypeORM ajusta el **esquema** al iniciar (no borra filas, pero puede alterar columnas). Para producción conviene migraciones y `synchronize: false`.

### Opciones de despliegue de la BD para el `.exe`

| Opción | Descripción |
|---|---|
| **MariaDB local en cada máquina** | El usuario instala MariaDB y se versiona un `.env` con las credenciales. Datos por máquina. |
| **MariaDB remota compartida** | El `.env` apunta al servidor (p. ej. `DB_HOST=mi-servidor`). Todos usan la misma BD. |
| **Empaquetar la BD** | Muy complejo (habría que incluir el motor MariaDB y gestionarlo). No recomendado. |

> El `.env` empaquetado con `extraResources` es el punto para configurar `DB_HOST/PORT/USUARIO/PASSWORD/DATABASE` en el equipo destino.

---

## 9. Notas y problemas comunes

- **`Cannot find module '...node'`** al correr `backend.exe`: agregar el paquete nativo a `pkg.assets` (típico con `bcrypt`).
- **Ventana en blanco o rutas rotas en refresh**: es el router en modo historial bajo `file://`. Usar el protocolo `app://` (4.4) o servir el frontend desde Nest con `@nestjs/serve-static`.
- **CORS**: el backend ya tiene `app.enableCors()` (`backend/src/main.ts`). Al usar `app://` o `http://localhost`, sigue funcionando.
- **Puerto ocupado**: si `3000` está en uso, `spawn` falla. Manejar `EADDRINUSE` o parametrizar `PORT`.
- **Antivirus / SmartScreen**: ejecutables sin firma de código pueden mostrar advertencias. Firmar (code signing) es opcional.
- **`pkg` + dependencias dinámicas**: si Nest usa carga dinámica de módulos, revisar que todo quede en `dist/**/*.js` (el `scripts` de pkg lo cubre).
- **Swagger**: sigue disponible en `http://localhost:3000/api/docs` mientras la app esté abierta.
- **`Cannot create symbolic link ... A required privilege is not held by the client`** durante `electron-builder` (al extraer `winCodeSign`): en Windows, sin privilegios de admin ni Developer Mode, 7-Zip no puede crear los symlinks de `darwin/*.dylib` que trae `winCodeSign` (que NO se usan en el build de Windows). Solución aplicada: pre-extraer la cache omitiendo `darwin`:

  ```powershell
  $za = "desktop/node_modules/7zip-bin/win/x64/7za.exe"
  $base = "$env:LOCALAPPDATA/electron-builder/Cache/winCodeSign"
  $dest = "$base/winCodeSign-2.6.0"
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  & $za x "$base/*.7z" "-o$dest" -y "-xr!darwin"
  ```

  Alternativa: activar **Modo Desarrollador** de Windows o ejecutar la terminal como administrador. Una vez creada la cache, los rebuilds no vuelven a fallar.
- **El entrypoint compilado es `dist/src/main.js`** (no `dist/main.js`) porque `tsconfig` incluye también `scripts/`. Por eso `bin` en `backend/package.json` apunta a `dist/src/main.js`.
- **`npm.cmd dist` cuelga o falla por red**: electron-builder necesita descargar Electron, NSIS y la firma; la primera vez requiere internet.
