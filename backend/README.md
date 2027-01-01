# Backend — University Progress Tracker App

![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=flat&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)
![TypeORM](https://img.shields.io/badge/TypeORM-1.1-FE0902?style=flat)
![MariaDB](https://img.shields.io/badge/MariaDB-11.5-003545?style=flat&logo=mariadb&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-339933?style=flat&logo=nodedotjs&logoColor=white)

API REST y lógica de negocio de la aplicación de seguimiento académico universitario. Construido con **NestJS 11**, **TypeScript**, **TypeORM** y **MariaDB 11.5**.

## Responsabilidades

- Autenticación y autorización con JWT.
- Gestión de usuarios, inscripciones a carreras y catálogo académico.
- Planes de estudio, materias y correlativas.
- Registro y validación del progreso académico.
- Planificación de cuatrimestres, bloques horarios y trayectorias.
- Sistemas de créditos por actividades.
- Estadísticas académicas.
- Empaquetado del servidor como `backend.exe` para la app de escritorio.

## Stack técnico

| Componente | Tecnología |
|---|---|
| Framework | ![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=flat&logo=nestjs&logoColor=white) |
| Lenguaje | ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white) |
| ORM | ![TypeORM](https://img.shields.io/badge/TypeORM-1.1-FE0902?style=flat) `synchronize: true` |
| Base de datos | ![MariaDB](https://img.shields.io/badge/MariaDB-11.5-003545?style=flat&logo=mariadb&logoColor=white) ![mysql2](https://img.shields.io/badge/mysql2-driver-4479A1?style=flat&logo=mysql&logoColor=white) |
| Autenticación | ![JWT](https://img.shields.io/badge/JWT-Bearer-000000?style=flat&logo=jsonwebtokens&logoColor=white) `@nestjs/jwt` + Passport |
| Hash de contraseñas | ![bcrypt](https://img.shields.io/badge/bcrypt-12%20rondas-338033?style=flat) |
| Validación | ![class-validator](https://img.shields.io/badge/class--validator-DTOs-6E56CF?style=flat) + `ValidationPipe` |
| Documentación | ![Swagger](https://img.shields.io/badge/Swagger-OpenAPI-85EA2D?style=flat&logo=swagger&logoColor=black) |
| Tests | ![Jest](https://img.shields.io/badge/Jest-unit%20tests-C21325?style=flat&logo=jest&logoColor=white) ![Supertest](https://img.shields.io/badge/Supertest-e2e-2B2E3A?style=flat) |
| Empaquetado | ![pkg](https://img.shields.io/badge/@yao--pkg/pkg-Node%2020%20x64-2B2E3A?style=flat) |

## Estructura del proyecto

```text
backend/
├── scripts/
│   ├── init-db.ts               # Crea la base de datos
│   └── seed.ts                  # Ejecuta seeds de datos de ejemplo
├── src/
│   ├── main.ts                  # Bootstrap: prefijo /api, CORS, validación, Swagger
│   ├── app.module.ts            # Módulos y guard global JWT
│   ├── common/
│   │   ├── constants/           # Constantes de estados de materia
│   │   ├── filters/             # HttpExceptionFilter
│   │   └── validators/          # Validadores personalizados
│   ├── config/
│   │   ├── database.config.ts   # Configuración TypeORM
│   │   └── swagger.config.ts    # Configuración Swagger
│   ├── database/seeds/          # Seeds ordenados 01..08
│   └── modules/
│       ├── auth/
│       ├── usuarios/
│       ├── carreras/
│       ├── materias/
│       ├── progreso/
│       ├── planificacion/
│       ├── trayectoria/
│       ├── estadisticas/
│       └── creditos/
└── test/                        # Configuración Jest e2e
```

Cada módulo sigue la organización `controller`, `service`, `module`, `dto/` y `entities/`.

## Arquitectura y funcionamiento

### Bootstrap

`src/main.ts` configura:

1. Prefijo global `api` para todas las rutas.
2. CORS habilitado (`app.enableCors()`).
3. `ValidationPipe` global con `whitelist: true`, `forbidNonWhitelisted: true` y `transform: true`.
4. Filtro global `HttpExceptionFilter` con formato de error `{ message, statusCode }`.
5. Swagger en `http://localhost:3000/api/docs`.
6. Escucha en `process.env.PORT ?? 3000`.

### Módulos registrados

`AppModule` importa `ConfigModule.forRoot()`, `TypeOrmModule.forRoot(databaseConfig)` y los módulos de dominio:

| Módulo | Ruta base | Responsabilidad |
|---|---|---|
| `AuthModule` | `/api/auth` | Registro, login y perfil |
| `UsuariosModule` | `/api/usuarios` | Usuarios, inscripciones y administración |
| `CarrerasModule` | `/api/carreras` | Carreras, plan de estudios y configuración de créditos |
| `MateriasModule` | `/api/materias` | Materias y correlativas |
| `ProgresoModule` | `/api/progreso` | Estados, notas y aprobación de materias |
| `PlanificacionModule` | `/api/planificacion` | Períodos, bloques, planificación y excepciones |
| `TrayectoriaModule` | `/api/trayectorias` | Trayectorias y árbol de planificaciones |
| `EstadisticasModule` | `/api/estadisticas` | Métricas y resúmenes académicos |
| `CreditosModule` | `/api/creditos` y `/api/carreras/:id/creditos` | Créditos por actividades |

La referencia completa de endpoints está en [`../docs/api-endpoints.md`](../docs/api-endpoints.md).

### Autenticación y autorización

- `JwtAuthGuard` se registra como `APP_GUARD` global: todas las rutas requieren `Authorization: Bearer <token>` salvo las decoradas con `@Public()`.
- `JwtStrategy` valida el token y consulta al usuario en cada request. Si el usuario no existe o está inactivo, responde `401`.
- El payload contiene `sub` (ID de usuario) y `email`.
- El registro valida contraseña de 8 a 50 caracteres con mayúscula, minúscula, dígito y carácter especial, y confirmación coincidente.
- El email es único (`409` si ya existe).
- Las contraseñas se almacenan con hash bcrypt (12 rondas) y nunca se devuelven en las respuestas.
- El login rechaza usuarios inactivos con `403`.
- La expiración efectiva del token es de 7 días, configurada en `AuthModule`/`AuthService`. `JWT_EXPIRES_IN` figura en `.env.example`, pero el valor activo es `7d`.
- `JWT_SECRET` debe estar definido en el entorno; sin él la firma y validación JWT no funcionan.

> **Limitación actual:** el módulo de administración no tiene `RolesGuard`. Cualquier usuario autenticado puede llamar a endpoints de escritura de carreras, materias, créditos y usuarios.

### Base de datos

- Configuración en `src/config/database.config.ts`.
- Entidades cargadas por patrón y `autoLoadEntities: true`.
- `synchronize: true`: TypeORM crea y ajusta el esquema al iniciar. Es cómodo en desarrollo; en producción se recomienda migraciones y `synchronize: false`.
- Entidades principales:
  - Usuarios y catálogo: `Usuario`, `Carrera`, `Materia`, `CarreraMateria`, `UsuarioCarrera`, `Correlativa`.
  - Progreso: `EstadoMateria`, `ProgresoMateria`.
  - Planificación: `BloqueHorario`, `PeriodoPlanificacion`, `MateriaPlanificada`, `Trayectoria`.
  - Créditos: `SistemaCreditos`, `CategoriaCredito`, `ActividadCredito`, `CarreraCategoriaCredito`, `CarreraActividadCredito`, `CarreraActividadRequisitoMateria`, `ProgresoActividad`.

El modelo completo está en [`../docs/database-design.md`](../docs/database-design.md).

## Configuración e instalación

### Requisitos

- ![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-339933?style=flat&logo=nodedotjs&logoColor=white)
- ![npm](https://img.shields.io/badge/npm-10%2B-CB3837?style=flat&logo=npm&logoColor=white)
- ![MariaDB](https://img.shields.io/badge/MariaDB-11.5%2B-003545?style=flat&logo=mariadb&logoColor=white) accesible.

### Variables de entorno

Crear `backend/.env` a partir de `.env.example`:

| Variable | Default en código | Descripción |
|---|---|---|
| `DB_HOST` | `localhost` | Host de MariaDB |
| `DB_PORT` | `3306` | Puerto de MariaDB |
| `DB_USERNAME` | `root` | Usuario de base de datos |
| `DB_PASSWORD` | `root` | Contraseña de base de datos |
| `DB_DATABASE` | `seguimiento_universitario` | Nombre de la base |
| `JWT_SECRET` | — | Clave de firma JWT (obligatoria) |
| `JWT_EXPIRES_IN` | `7d` | Presente en `.env.example`; no se usa actualmente (expiración fija de 7 días) |
| `PORT` | `3000` | Puerto HTTP opcional del backend |

### Pasos

```bash
cd backend
npm install
cp .env.example .env      # completar credenciales reales
```

Crear la base de datos:

```bash
npm run db:init
```

> `db:init` (script `scripts/init-db.ts`) usa `C:\Program Files\MariaDB 11.5\bin\mysql.exe` y toma las variables del entorno del proceso; si no están definidas aplica valores por defecto (`root`/`root`, puerto `3306`, base `seguimiento_universitario`). No lee `backend/.env` por sí solo. Alternativa manual:

```sql
CREATE DATABASE IF NOT EXISTS `seguimiento_universitario`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Cargar seeds (estos sí usan `ConfigModule` y leen `backend/.env`):

```bash
npm run db:seed
```

O ambos pasos juntos:

```bash
npm run db:setup
```

Iniciar:

```bash
npm run start:dev
```

## Scripts disponibles

| Script | Descripción |
|---|---|
| `npm run start` | Inicia NestJS sin watch |
| `npm run start:dev` | Inicia en modo watch |
| `npm run start:debug` | Inicia en modo debug con watch |
| `npm run build` | Compila a `dist/` |
| `npm run dev` | Alternativa con nodemon y ts-node |
| `npm run lint` | ESLint con autofix |
| `npm run format` | Prettier sobre `src/` y `test/` |
| `npm test` | Tests unitarios Jest |
| `npm run test:watch` | Jest en modo watch |
| `npm run test:cov` | Cobertura de tests |
| `npm run test:e2e` | Tests end-to-end (`test/jest-e2e.json`) |
| `npm run db:init` | Crea la base de datos |
| `npm run db:seed` | Ejecuta los seeds |
| `npm run db:setup` | `db:init` + `db:seed` |
| `npm run package:exe` | Genera `release/backend.exe` con `@yao-pkg/pkg` |

> `start:prod` ejecuta `node dist/main`; el entrypoint compilado real es `dist/src/main.js` (porque `tsconfig` incluye también `scripts/`). Para producción local usar `node dist/src/main.js`.

## Reglas de negocio

### Usuarios e inscripciones

- El listado de usuarios (`GET /usuarios`) devuelve paginados, con búsqueda por nombre/email, ordenamiento, filtro de inactivos y `totalCarreras`. Nunca expone `passwordHash`.
- La baja de usuario es lógica (`activo = false`), conserva inscripciones, progreso, planificaciones y trayectorias.
- No se puede desactivar la propia cuenta (`400`).
- La baja es efectiva de inmediato: login rechaza inactivos (`403`) y los tokens ya emitidos fallan en `JwtStrategy` (`401`).
- Las inscripciones (`usuario_carrera`) también tienen baja lógica y reactivación.
- La eliminación definitiva de una inscripción borra en cascada sus planificaciones y trayectorias, pero **no borra el progreso**: `progreso_materia` pertenece al usuario y es compartido entre carreras.

### Carreras, materias y planes

- Las carreras y materias usan baja lógica (`activo = false`). Los listados públicos muestran solo activos; los listados admin aceptan `incluirInactivos`.
- `duracionAnios` de una carrera admite valores de 1 a 10, múltiplos de 0.5.
- Una materia tiene código único y nombre único.
- Cada entrada del plan (`carrera_materia`) define `anio`, `cuatrimestre` (1 o 2) y `orden`.
- El `orden` es único dentro de todo el plan de una carrera.
- Una correlativa puede ser global o específica de una carrera (`carreraId` opcional).
- No se permite una correlativa auto-referencial ni duplicada.
- Al agregar o mover una materia en el plan, sus correlativas deben estar en un período estrictamente anterior y las materias dependientes en un período estrictamente posterior.
- Quitar una materia del plan elimina en transacción: materias planificadas de esa materia en períodos de la carrera, progresos de usuarios inscriptos en la carrera, correlativas relacionadas y la entrada del plan.
- Eliminar una materia del catálogo aplica baja lógica y purga registros asociados.

### Progreso académico

- Estados disponibles: `Pendiente`, `En Proceso`, `Completada`.
- `Completada` exige `nota` y `tipoAprobacion`.
- `Final`: nota entre 4 y 10.
- `Promocion`: nota mínima 7, máximo 10.
- Para pasar a `En Proceso` o `Completada` todas las correlativas de la materia para la carrera indicada deben estar en estado `Completada`.
- `PATCH /progreso/:id` requiere `carreraId` para resolver las correlativas de esa carrera.
- Al pasar a un estado distinto de `Completada`, se limpian `nota`, `tipoAprobacion` y `fechaCompletado`; al completar se registra la fecha actual.
- `POST /progreso/inicializar` crea registros `Pendiente` para todas las materias activas del plan que el usuario aún no tenga registradas (sin duplicar).

### Planificación y horarios

- Instancias de período: `Verano`, `1er Cuatrimestre`, `2do Cuatrimestre`. El campo `nombre` permite distinguir variantes.
- Bloques horarios fijos: 7 bloques de 2 horas (08-10, 10-12, 12-14, 14-16, 16-18, 18-20, 20-22), días lunes a sábado.
- Un bloque/día solo puede tener una materia planificada por período (`400` si está ocupado).
- Una materia puede ocupar como máximo `ceil(cargaHoraria / 2)` bloques en el período.
- Solo se pueden planificar materias disponibles según correlativas reales y planificaciones previas.
- Dentro de una trayectoria:
  - Las planificaciones forman una cadena mediante `planificacionOrigenId`.
  - Un nuevo período en una trayectoria debe ser cronológicamente posterior al último período de la trayectoria (según año e instancia).
  - Las materias planificadas en períodos **ancestros** de la misma cadena cuentan como correlativas cumplidas.
  - Las materias planificadas en períodos posteriores de la cadena no se pueden volver a planificar, pero no desbloquean correlativas.
  - Las bifurcaciones hermanas son cadenas paralelas independientes: sus materias no cuentan como cumplidas en otra rama.
- `GET /planificacion/disponibles` excluye materias completadas y ya ubicadas en la cadena actual, e incluye las desbloqueadas por planificaciones previas.
- **Excepción de correlativas:**
  - Solo aplica a materias con **dos o más** correlativas y exactamente **una** faltante (las de una sola correlativa no se habilitan).
  - Se activa por período (`excepcionCorrelativas = true`) y es idempotente.
  - Al desactivarla se quitan las materias del período que dependían de la excepción y se informa el impacto en planificaciones descendientes.
  - No modifica el progreso real ni la validación de `ProgresoService`.
- Eliminar una materia planificada admite `modo=simple` (solo esa) o `modo=cascade` (también dependientes en planes hijos).
- `GET /planificacion/periodos/:id/progreso-plan`:
  - Solo lectura, sin notas ni tipos de aprobación.
  - Requiere que la planificación pertenezca a una trayectoria (`400` si no).
  - Valida pertenencia al usuario autenticado (`403` si es de otro usuario).
  - Calcula estados simulados: `Completada` (real), `CompletadaEnPeriodo` (planificada en ancestros), `En Proceso` (planificada en el período), `Pendiente`.

### Trayectorias

- Una trayectoria pertenece a una inscripción (`usuarioCarreraId`) y tiene nombre único por inscripción.
- Eliminar una trayectoria elimina sus planificaciones en transacción.
- El árbol de una trayectoria se arma con `planificacionOrigenId`, partiendo de la raíz sin origen.

### Créditos por actividades

- Catálogo global de categorías y actividades, con borrado lógico (`activo`).
- Una categoría inactiva y sus actividades no se muestran a usuarios, pero nunca se borra el progreso.
- Restaurar una categoría permite decidir si se restauran también sus actividades.
- Configuración por carrera:
  - Activa o desactiva el sistema de créditos y define `totalCreditos`.
  - Cada categoría incluida define `minimoCreditos`.
  - La suma de mínimos por categoría no puede superar el total de créditos de la carrera.
- Cada actividad se asocia a una categoría de la carrera y puede tener materias requeridas específicas de esa carrera (`carrera_actividad_requisito_materia`). Los requisitos del catálogo global no se manejan: son por carrera.
- El progreso (`progreso_actividad`) pertenece al usuario y es único por usuario y actividad.
- Para marcar una actividad como completada: debe existir la actividad, estar activa y el usuario debe tener aprobadas todas las materias requeridas de esa carrera. Si faltan, el error lista las materias pendientes.
- Desmarcar una actividad elimina su registro de progreso.
- Cálculo del resumen:
  - `creditosObtenidos`: suma de créditos de actividades completadas del catálogo activo de la carrera.
  - `creditosFaltantes`: máximo entre faltante para el total y faltante agregado por categorías.
  - `completado`: alcanza el total y todas las categorías cumplen su mínimo.
  - `progresoPorcentaje`: porcentaje redondeado y limitado a 100.
- Los mínimos de categoría y créditos de materias se muestran por separado en el dashboard.

### Estadísticas

- Promedio general: promedio de notas de materias completadas con nota, redondeado a 2 decimales (`0` si no hay notas).
- `materiasPendientes` incluye las registradas como `Pendiente` y las materias activas del plan sin registro de progreso.
- Créditos obtenidos de materias: suma de créditos de materias completadas del plan activo.
- `materiasDisponibles`: materias activas del plan no completadas cuyas correlativas de la carrera están completadas.
- `cuatrimestresRestantes`: estimación según materias pendientes y carga del plan.
- Endpoints: resumen, distribución de estados, evolución de promedios, distribución de notas, progreso por año, resumen por carrera del usuario y progreso de créditos.

## Seeds

`npm run db:seed` ejecuta en orden:

1. `01-estados-materia.ts`: estados `Pendiente`, `En Proceso`, `Completada`.
2. `02-bloques-horarios.ts`: 7 bloques de 2 horas.
3. `03-licenciatura-informatica.ts`
4. `04-licenciatura-ciberseguridad.ts`
5. `05-licenciatura-videojuegos.ts`
6. `06-tecnicatura-ia.ts`
7. `07-creditos-informatica.ts`
8. `08-creditos-videojuegos.ts`

Los seeds son idempotentes por lógica de búsqueda/creación y están pensados para desarrollo y demostración.

## Tests

```bash
npm test
```

Actualmente existe test unitario de `PlanificacionService` (`src/modules/planificacion/planificacion.service.spec.ts`). La configuración e2e está en `test/jest-e2e.json`.

## Empaquetado como ejecutable

El backend se empaqueta con `@yao-pkg/pkg` para Windows x64:

```bash
npm run build
npm run package:exe
```

- Entrypoint: `dist/src/main.js`.
- Salida: `release/backend.exe`.
- Incluye runtime Node 20 embebido y los binarios nativos necesarios (`bcrypt`).
- Se empaquetan `dist/**/*.js` y assets de `node_modules` (`.node`, `bcrypt`).
- El `.env` no va dentro de `backend.exe`: lo inyecta Electron al lanzarlo como proceso hijo (o debe copiarse junto al ejecutable).
- El empaquetado no incluye la base de datos; MariaDB sigue siendo externa.

El ejecutable final de escritorio se arma en `desktop/` con `npm run dist`. Ver [`../docs/implementaciones/ejecutable-desktop-electron.md`](../docs/implementaciones/ejecutable-desktop-electron.md).

## Documentación relacionada

- [`../docs/database-design.md`](../docs/database-design.md)
- [`../docs/api-endpoints.md`](../docs/api-endpoints.md)
- [`../docs/backend-guide.md`](../docs/backend-guide.md)
- [`../docs/backend/auth-module.md`](../docs/backend/auth-module.md)
- [`../docs/backend/users-module.md`](../docs/backend/users-module.md)
- [`../docs/backend/carreras-materias-module.md`](../docs/backend/carreras-materias-module.md)
- [`../docs/backend/progreso-module.md`](../docs/backend/progreso-module.md)
- [`../docs/backend/planificacion-horarios-module.md`](../docs/backend/planificacion-horarios-module.md)
- [`../docs/backend/trayectoria-module.md`](../docs/backend/trayectoria-module.md)
- [`../docs/backend/estadisticas-module.md`](../docs/backend/estadisticas-module.md)
- [`../docs/implementaciones/sistema-de-creditos.md`](../docs/implementaciones/sistema-de-creditos.md)
- [`../docs/implementaciones/excepciones-de-correlativas.md`](../docs/implementaciones/excepciones-de-correlativas.md)
- [`../docs/implementaciones/progreso-planificacion-trayectoria.md`](../docs/implementaciones/progreso-planificacion-trayectoria.md)
