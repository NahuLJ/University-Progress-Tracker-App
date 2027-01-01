# University Progress Tracker App

![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=flat&logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat&logo=typescript&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-11.5-003545?style=flat&logo=mariadb&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-33-47848F?style=flat&logo=electron&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-339933?style=flat&logo=nodedotjs&logoColor=white)

Aplicación de seguimiento académico universitario. Permite administrar carreras y planes de estudio, registrar el progreso de materias, planificar cuatrimestres y trayectorias, gestionar créditos por actividades y consultar estadísticas del avance.

El repositorio se organiza en tres paquetes:

| Paquete | Rol | Tecnología principal |
|---|---|---|
| `backend/` | API REST, lógica de negocio y acceso a datos | NestJS 11 + TypeORM + MariaDB |
| `frontend/` | Interfaz web de la aplicación | React 19 + Vite 8 + TypeScript 6 |
| `desktop/` | Empaquetado de escritorio para Windows | Electron + electron-builder |

## Funcionalidades principales

- Autenticación con registro, inicio de sesión y sesión JWT persistida.
- Catálogo de carreras, materias y planes de estudio con correlativas.
- Inscripción, baja lógica, reactivación y eliminación definitiva de carreras por usuario.
- Seguimiento de materias con estados, notas, tipo de aprobación y correlativas.
- Progreso compartido entre carreras del mismo usuario.
- Créditos por actividades: catálogo global, configuración por carrera y progreso del usuario.
- Planificación de cuatrimestres con calendario semanal, bloques horarios y control de conflictos.
- Trayectorias con planificaciones encadenadas y bifurcaciones.
- Excepción de correlativas por período (habilita materias con una sola correlativa faltante cuando tienen dos o más).
- Progreso simulado del plan a partir de una planificación.
- Estadísticas: promedio, créditos, distribución de estados, notas, avance por año y resumen por carrera.
- Módulo de administración de carreras, materias, créditos y usuarios.

## Arquitectura general

```text
frontend (React + Vite)
        │  HTTP /api (Axios + JWT)
        ▼
backend (NestJS) ── TypeORM ──► MariaDB externa
        ▲
desktop (Electron)
   ├─ Sirve frontend/dist con protocolo app://
   └─ Lanza backend.exe (API en localhost:3000)
```

- **Desarrollo web:** el frontend corre en `http://localhost:5173` y Vite redirige `/api` al backend en `http://localhost:3000`.
- **Ejecutable de escritorio:** Electron embebe el build del frontend y `backend.exe`; la base MariaDB sigue siendo externa.
- La base de datos no se empaqueta. Recompilar el ejecutable no borra ni modifica datos.

## Stack

| Capa | Tecnologías |
|---|---|
| Backend | ![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=flat&logo=nestjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white) ![TypeORM](https://img.shields.io/badge/TypeORM-1.1-FE0902?style=flat) ![MariaDB](https://img.shields.io/badge/MariaDB-11.5-003545?style=flat&logo=mariadb&logoColor=white) ![Express](https://img.shields.io/badge/Express-5-000000?style=flat&logo=express&logoColor=white) ![Swagger](https://img.shields.io/badge/Swagger-OpenAPI-85EA2D?style=flat&logo=swagger&logoColor=black) ![JWT](https://img.shields.io/badge/JWT-Bearer-000000?style=flat&logo=jsonwebtokens&logoColor=white) ![bcrypt](https://img.shields.io/badge/bcrypt-12%20rondas-338033?style=flat) ![pkg](https://img.shields.io/badge/pkg-Node%2020%20x64-2B2E3A?style=flat) |
| Frontend | ![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat&logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?style=flat&logo=tailwindcss&logoColor=white) ![React Router](https://img.shields.io/badge/React%20Router-7-CA4245?style=flat&logo=reactrouter&logoColor=white) ![Axios](https://img.shields.io/badge/Axios-HTTP-5A29E4?style=flat&logo=axios&logoColor=white) ![React Query](https://img.shields.io/badge/React%20Query-5-FF4154?style=flat&logo=reactquery&logoColor=white) ![zustand](https://img.shields.io/badge/zustand-5-2C2C2C?style=flat) ![React Hook Form](https://img.shields.io/badge/React%20Hook%20Form-7-EC5990?style=flat) ![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=flat&logo=zod&logoColor=white) ![recharts](https://img.shields.io/badge/recharts-3-22B5BF?style=flat) ![motion](https://img.shields.io/badge/motion-15-0055FF?style=flat) ![oxlint](https://img.shields.io/badge/oxlint-lint-3E8EED?style=flat) |
| Escritorio | ![Electron](https://img.shields.io/badge/Electron-33-47848F?style=flat&logo=electron&logoColor=white) ![electron-builder](https://img.shields.io/badge/electron--builder-25-2B2E3A?style=flat) ![pkg](https://img.shields.io/badge/pkg-Node%2020%20x64-2B2E3A?style=flat) |
| Base de datos | ![MariaDB](https://img.shields.io/badge/MariaDB-11.5%2B-003545?style=flat&logo=mariadb&logoColor=white) ![MySQL](https://img.shields.io/badge/MySQL-compatible-4479A1?style=flat&logo=mysql&logoColor=white) |

## Requisitos previos

- ![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-339933?style=flat&logo=nodedotjs&logoColor=white) y ![npm](https://img.shields.io/badge/npm-10%2B-CB3837?style=flat&logo=npm&logoColor=white)
- ![MariaDB](https://img.shields.io/badge/MariaDB-11.5%2B-003545?style=flat&logo=mariadb&logoColor=white) en ejecución (local o remota).
- ![Windows](https://img.shields.io/badge/Windows-portable%20exe-0078D6?style=flat&logo=windows&logoColor=white) para compilar el ejecutable de escritorio (el backend empaquetado usa target `node20-win-x64`).
- Opcional: Git para clonar el repositorio.

## Instalación y puesta en marcha

### 1. Obtener el código

```bash
git clone <url-del-repositorio>
cd "University Progress Tracker App"
```

### 2. Instalar dependencias

```bash
cd backend
npm install

cd ../frontend
npm install
```

Para el ejecutable de escritorio también se requieren las dependencias del paquete `desktop/`:

```bash
cd ../desktop
npm install
```

### 3. Configurar la base de datos

Crear la base con el nombre definido en `backend/.env` (por defecto `seguimiento_universitario`). Opciones:

**Opción A — script del proyecto (Windows con MariaDB en `C:\Program Files\MariaDB 11.5`):**

```bash
cd backend
npm run db:init
```

El script ejecuta `mysql.exe` desde `C:\Program Files\MariaDB 11.5\bin` y crea la base si no existe. Toma las variables del entorno del proceso; si no están exportadas usa los valores por defecto (`root`/`root`, puerto `3306`, base `seguimiento_universitario`). No lee `backend/.env` por sí solo.

**Opción B — manual con cliente MariaDB/MySQL:**

```sql
CREATE DATABASE IF NOT EXISTS `seguimiento_universitario`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 4. Configurar variables de entorno del backend

Copiar `backend/.env.example` a `backend/.env` y completar los valores reales:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=tu_password
DB_DATABASE=seguimiento_universitario
JWT_SECRET=una_clave_larga_y_segura
JWT_EXPIRES_IN=7d
```

> `JWT_SECRET` es obligatorio. El backend usa `synchronize: true` de TypeORM: al iniciar ajusta el esquema de tablas automáticamente. No elimina filas, pero conviene evitarlo en producción con migraciones.

### 5. Inicializar esquema y datos de ejemplo

El backend debe poder conectarse a MariaDB. Luego ejecutar:

```bash
cd backend
npm run db:setup
```

`db:setup` ejecuta `db:init` y `db:seed`. El seed sí lee `backend/.env` mediante `ConfigModule`. Los seeds cargan:

- Estados de materia: `Pendiente`, `En Proceso`, `Completada`.
- 7 bloques horarios fijos de 2 horas (08-10 a 20-22).
- Carreras de ejemplo con sus planes de estudio.
- Configuración de créditos por actividades para carreras seleccionadas.

### 6. Iniciar el backend

```bash
cd backend
npm run start:dev
```

La API queda disponible en:

- API REST: `http://localhost:3000/api`
- Documentación Swagger: `http://localhost:3000/api/docs`

### 7. Configurar e iniciar el frontend

El frontend ya trae `frontend/.env` con:

```env
VITE_API_URL=/api
```

En desarrollo, Vite hace proxy de `/api` hacia `http://localhost:3000`.

```bash
cd frontend
npm run dev
```

Abrir `http://localhost:5173` en el navegador. Registrar un usuario desde `/registro` o iniciar sesión en `/login`.

## Uso del ejecutable de escritorio

El ejecutable portable se genera en `desktop/dist/AppUniversitaria-<version>.exe`. No requiere Node.js en la máquina donde se ejecuta, pero **sí requiere acceso a MariaDB** (local o remota) con las credenciales que se embebieron al compilar.

Al abrirlo, Electron:

1. Muestra una ventana de inicio (splash).
2. Lanza `backend.exe` en `http://localhost:3000`.
3. Sirve el build del frontend con el protocolo `app://`.
4. Cierra el backend al cerrar la aplicación.

### Compilar el ejecutable (rebuild)

Desde la raíz del repositorio:

```bash
cd backend
npm run build
npm run package:exe

cd ../frontend
npm run build

cd ../desktop
npm run dist
```

Resultado: `desktop/dist/AppUniversitaria-<version>.exe`.

Notas:

- El build del frontend se genera en `frontend/dist`.
- `backend.exe` se genera en `backend/release/backend.exe` con entrypoint `dist/src/main.js`.
- `desktop/package.json` copia al ejecutable `frontend/dist`, `backend/release/backend.exe` y `backend/.env`.
- **Seguridad:** el `.env` embebido contiene `DB_PASSWORD` y `JWT_SECRET`. Usar credenciales de despliegue, no las de desarrollo, y considerar que el `.exe` es inspeccionable.
- En Windows sin permisos de administrador puede fallar la extracción de `winCodeSign` de electron-builder. Ver la sección 9 de [`docs/implementaciones/ejecutable-desktop-electron.md`](docs/implementaciones/ejecutable-desktop-electron.md).

## Scripts útiles

| Ubicación | Comando | Descripción |
|---|---|---|
| `backend/` | `npm run start:dev` | Backend en modo watch |
| `backend/` | `npm run build` | Compilar NestJS a `dist/` |
| `backend/` | `npm run db:init` | Crear base de datos |
| `backend/` | `npm run db:seed` | Cargar datos de ejemplo |
| `backend/` | `npm run db:setup` | `db:init` + `db:seed` |
| `backend/` | `npm test` | Tests unitarios (Jest) |
| `backend/` | `npm run package:exe` | Empaquetar backend como `.exe` |
| `frontend/` | `npm run dev` | Servidor de desarrollo Vite (5173) |
| `frontend/` | `npm run build` | Typecheck + build de producción |
| `frontend/` | `npm run lint` | Lint con oxlint |
| `desktop/` | `npm start` | Probar Electron en modo desarrollo |
| `desktop/` | `npm run dist` | Generar `.exe` portable |

## Rutas principales del frontend

| Ruta | Página |
|---|---|
| `/login`, `/registro` | Autenticación |
| `/dashboard` | Resumen académico y próximo paso |
| `/carreras`, `/carreras/:id` | Carreras, inscripción y plan de estudios |
| `/progreso` | Progreso académico editable |
| `/creditos` | Créditos por actividades |
| `/planificaciones` | Hub de planificaciones y trayectorias |
| `/planificacion/:id` | Calendario y edición de una planificación |
| `/planificacion/:id/progreso` | Progreso simulado del plan |
| `/trayectoria/:id` | Árbol de trayectoria |
| `/admin` y subrutas | Administración de catálogo, créditos y usuarios |

## Reglas de negocio clave

- Una materia `Completada` requiere nota y tipo de aprobación. `Final`: nota 4 a 10. `Promocion`: nota 7 a 10.
- Para pasar a `En Proceso` o `Completada` deben estar aprobadas todas las correlativas aplicables a la carrera.
- El progreso pertenece al usuario, no a la inscripción: es compartido entre sus carreras.
- Los bloques horarios son 7 bloques fijos de 2 horas, de 08-10 a 20-22, de lunes a sábado.
- Una materia no puede superar `ceil(cargaHoraria / 2)` bloques planificados en un período ni ocupar dos veces el mismo bloque/día.
- En una trayectoria, las planificaciones forman una cadena cronológica con bifurcaciones. Las materias planificadas en períodos ancestros desbloquean correlativas; las de bifurcaciones hermanas no cuentan.
- La excepción de correlativas solo habilita materias con **dos o más** correlativas y exactamente una faltante.
- El sistema de créditos exige alcanzar el total y los mínimos por categoría. Las actividades pueden requerir materias aprobadas específicas por carrera.
- Las bajas de carreras, materias y usuarios son lógicas (`activo = false`). El progreso no se borra al desactivar entidades ni inscripciones.
- El módulo de administración todavía no cuenta con `RolesGuard`: cualquier usuario autenticado puede acceder a endpoints de escritura del catálogo.

## Documentación

| Archivo | Contenido |
|---|---|
| [`backend/README.md`](backend/README.md) | Arquitectura del backend, módulos, configuración y reglas de negocio |
| [`frontend/README.md`](frontend/README.md) | Arquitectura del frontend, rutas, estado, componentes y reglas de UI |
| [`docs/database-design.md`](docs/database-design.md) | Modelo de datos, ERD y consultas SQL |
| [`docs/api-endpoints.md`](docs/api-endpoints.md) | Referencia de endpoints REST |
| [`docs/backend-guide.md`](docs/backend-guide.md) | Guía de arquitectura NestJS |
| [`docs/frontend-guide.md`](docs/frontend-guide.md) | Guía de estructura React |
| [`docs/backend/`](docs/backend/) | Especificaciones por módulo del backend |
| [`docs/frontend/`](docs/frontend/) | Especificaciones por página |
| [`docs/security/`](docs/security/) | Especificación de autenticación JWT |
| [`docs/implementaciones/`](docs/implementaciones/) | Documentos de implementación y decisiones técnicas |
| [`AGENTS.md`](AGENTS.md) | Contexto y convenciones para asistentes de IA |

## Resolución de problemas

- **No conecta con la base:** verificar que MariaDB esté activa, que `backend/.env` tenga host, puerto, usuario, contraseña y base correctos, y que la base exista.
- **Puerto 3000 ocupado:** cerrar el proceso que lo usa o definir `PORT` en el entorno del backend.
- **Error de JWT al iniciar:** verificar que `JWT_SECRET` esté definido en `backend/.env`.
- **Frontend sin datos:** confirmar que el backend esté corriendo en `localhost:3000` y que `VITE_API_URL` sea `/api` en desarrollo.
- **Electron falla al empaquetar en Windows:** revisar la sección de `winCodeSign` en la documentación del ejecutable.
