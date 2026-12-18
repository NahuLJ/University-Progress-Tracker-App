# Frontend Guide — Sistema de Seguimiento de Carreras Universitarias

> Documentación actualizada para reflejar el código implementado en `frontend/`.
> Las versiones y la estructura de archivos coinciden con lo que existe hoy en el repositorio.

## Stack Tecnológico

| Tecnología | Versión | Propósito |
|---|---|---|
| Node.js | 20 LTS | Entorno de ejecución |
| npm | 10+ | Gestor de paquetes |
| React | 19.x | Librería de interfaz de usuario |
| Vite | 8.x | Bundler y dev server (`npm run dev` en el puerto 5173) |
| TypeScript | 6.x (con `tsc -b`) | Tipado estático |
| Tailwind CSS | 3.x | Framework de estilos utilitario (config en `tailwind.config.ts`) |
| React Router DOM | 7.x | Enrutamiento SPA (`createBrowserRouter`) |
| Axios | 1.x | Cliente HTTP para consumir la API |
| React Hook Form | 7.x | Manejo de formularios |
| Zod | 4.x | Esquemas de validación (wrap con `@hookform/resolvers`) |
| @tanstack/react-query | 5.x | Caching y estado del servidor |
| zustand | 5.x | Estado global liviano |

**Linting:** se usa `oxlint` (`npm run lint`), no ESLint. Build: `npm run build` (`tsc -b && vite build`).
No hay script `typecheck` dedicado; la verificación de tipos ocurre dentro de `build`.

---

## Arquitectura y Estructura de Archivos

### Principios Arquitectónicos

- **Separación de capas**: páginas (`pages/`) → hooks (`hooks/`) + services (`services/`) → API.
- **Estado global mínimo**: zustand se usa solo para sesión (`auth.store`) y para la planificación en edición (`planificacion.store`). Los datos del servidor se manejan con React Query (caching, refetch, loading states).
- **Componentes puros y reutilizables**: la carpeta `components/` contiene piezas atómicas (`ui/`) y por dominio (`auth/`, `carrera/`, `progreso/`, `planificacion/`, `dashboard/`, `common/`).
- **Tipado compartido**: los tipos de entidades y DTOs se definen en `types/` y se consumen en services y componentes.
- **Rutas lazy-loaded**: cada página se carga con `React.lazy()` declaradas en `routes/lazy-pages.tsx` y consumidas por `routes/index.tsx` (separadas para respetar la regla `react/only-export-components` de oxlint).
- **Contexto de auth**: `context/AuthProvider` (`AuthContext.tsx`) envuelve la app; el context vive en `context/auth-context.ts` y el hook en `context/useAuth.ts` (archivos separados por la regla `only-export-components`).

### Estructura de Archivos (real)

```
frontend/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── .env                          # VITE_API_URL=http://localhost:3000/api
│
└── src/
    ├── main.tsx                  # Punto de entrada, monta <App />
    ├── App.tsx                   # QueryClientProvider + AuthProvider + RouterProvider
    ├── index.css                 # @tailwind + componentes @layer (.btn-primary, .card, .badge-*, ...)
    │
    ├── routes/
    │   ├── index.tsx             # createBrowserRouter (importa las páginas lazy)
    │   ├── lazy-pages.tsx        # React.lazy() de cada página + SuspenseWrapper
    │   └── PrivateRoute.tsx      # redirige a /login si no hay token
    │
    ├── layouts/
    │   ├── AuthLayout.tsx        # layout centrado para login/registro
    │   └── MainLayout.tsx        # layout con sidebar/header y <Outlet />
    │
    ├── context/
    │   ├── AuthContext.tsx       # AuthProvider (efecto de init de sesión)
    │   ├── auth-context.ts       # createContext + AuthContextType
    │   └── useAuth.ts            # hook useAuth()
    │
    ├── pages/                    # una página por ruta (delegación delgada a components/)
    │   ├── LoginPage.tsx
    │   ├── RegisterPage.tsx
    │   ├── DashboardPage.tsx
    │   ├── CarrerasPage.tsx      # delega a components/carrera/CarrerasPage
    │   ├── CarreraDetailPage.tsx # plan de estudios de una carrera
    │   ├── ProgresoPage.tsx
    │   ├── PlanificacionesPage.tsx # lista de planificaciones independientes
    │   ├── PlanificacionPage.tsx   # detalle de una planificación (calendario)
    │   ├── TrayectoriasPage.tsx    # lista de trayectorias
    │   ├── TrayectoriaPage.tsx     # detalle de una trayectoria (timeline + árbol)
    │   ├── CreditosPage.tsx        # seguimiento del sistema de créditos por actividades
    │   └── AdminPage.tsx          # tabs Carreras | Materias | Plan | Correlativas (uso admin)
    │
    ├── components/
    │   ├── ui/                   # atómicos (sin dependencia de rutas)
    │   │   ├── Button.tsx          # type="button" por defecto; variantes primary/outline/ghost/danger/warning/success
    │   │   ├── BackButton.tsx      # link de volver con destino explícito (reemplaza navigate(-1))
    │   │   ├── Card.tsx
    │   │   ├── Modal.tsx           # portal accesible: focus trap, Escape, restauración de foco y bloqueo de scroll de fondo
    │   │   ├── Badge.tsx
│   │   ├── Select.tsx         # dropdown personalizado (reemplaza <select> nativo)
│   │   ├── Input.tsx          # soporta textarea auto-creciente + maxLength
    │   │   ├── Alert.tsx
    │   │   ├── ProgressBar.tsx
    │   │   ├── Skeleton.tsx
    │   │   ├── Accordion.tsx      # altura dinámica con grid, aria-controls/aria-hidden/inert
    │   │   ├── SegmentedControl.tsx # navegación por flechas/Home/End.
    │   │   ├── PasswordInput.tsx # input con toggle de visibilidad (definido, ver nota abajo)
    │   │   └── Snackbar.tsx      # notificaciones flotantes globales (success/error/info)
    │   │
    │   ├── auth/
    │   │   ├── LoginForm.tsx
    │   │   └── RegisterForm.tsx
    │   │
    │   ├── dashboard/
    │   │   ├── StatCards.tsx       # StatCard genérico, MateriasAprobadasCard, PromedioCard, CreditosCard, MateriasDisponiblesCard, ProgresoBarCard
    │   │   ├── Charts.tsx          # MateriasPorEstadoChart (pastel), NotasDistribucionChart, ProgresoPorAnioChart, EstadisticasSkeleton
    │   │   ├── CreditosProgresoChart.tsx # bar chart del sistema de créditos por actividades
    │   │   ├── ChartTooltip.tsx    # tooltip que sigue el cursor (position: fixed; barras con useTooltipPosition, pastel con usePieTooltip)
    │   │   └── CarrerasResumenList.tsx
    │   │
    │   ├── carrera/
    │   │   ├── CarrerasPage.tsx      # lista inscripciones + disponibles; solo "Ver plan de estudios"
    │   │   ├── CarreraCard.tsx       # card con badge Inscripto/Desinscripto + botón "Ver plan de estudios"
    │   │   ├── PlanEstudiosTree.tsx  # árbol Año → Cuatrimestre → Materia (usa Accordion)
    │   │   ├── MateriaDetailModal.tsx
    │   │   ├── CorrelativasList.tsx
    │   │   ├── InscribirCarreraModal.tsx
    │   │   └── DesinscribirCarreraModal.tsx # confirmación simple (sin escribir texto)
    │   │
    │   ├── correlativas/
    │   │   ├── MapaCorrelativas.tsx        # grafo horizontal, layout dinámico, Focus y edición
    │   │   ├── NodoMateriaMapa.tsx         # card de materia (estado, código, nota, Focus)
    │   │   └── LeyendaMapaCorrelativas.tsx # leyenda de estados y correlativas
    │   │
    │   ├── progreso/
    │   │   ├── ProgresoGrid.tsx
    │   │   ├── MateriaProgresoRow.tsx
    │   │   ├── Filtros.tsx           # FiltroEstado (SegmentedControl) + FiltroBusqueda (debounce cancelable + limpiar)
    │   │   ├── CompletarMateriaModal.tsx
    │   │   └── index.tsx             # barrel export
    │   │
    │   ├── planificacion/
    │   │   ├── CalendarioSemanal.tsx     # grilla 7 bloques × 6 días
    │   │   ├── BloqueHorarioCelda.tsx    # celda drop zone (HTML5 drag & drop)
    │   │   ├── MateriaPlanificadaChip.tsx
    │   │   ├── MateriaDisponibleList.tsx
    │   │   ├── NuevoPeriodoModal.tsx     # creación de períodos (también sucesivos con trayectoriaId/planificacionOrigenId)
    │   │   ├── PlanificacionTabs.tsx
    │   │   ├── ArbolTrayectoria.tsx      # árbol de bifurcaciones de una trayectoria
    │   │   ├── PeriodoSelector.tsx      # (definido, no usado en PlanificacionPage)
    │   │   └── Extras.tsx               # LeyendaHorarios, VistaSemanalHeader, VistaHorariosHeader, MateriasDesbloqueablesList
    │   │
    │   ├── creditos/
    │   │   ├── CreditosResumenCard.tsx   # "Créditos obtenidos" + barra a todo el ancho con % (sin faltantes)
    │   │   ├── CategoriaCreditosCard.tsx # card por categoría (mínimo/obtenidos + actividades)
    │   │   ├── ActividadCreditoRow.tsx   # fila de actividad con toggle, chip "+X créditos" y requisitos
    │   │   └── SistemaCreditosCard.tsx   # card compacta para el detalle de carrera
    │   │
    │   └── common/
    │       ├── LoadingSpinner.tsx
    │       └── EmptyState.tsx
    │
    ├── hooks/
    │   ├── useLocalStorage.ts     # hook genérico para persistir estado en localStorage
    │   ├── useAuthForm.ts        # useLoginForm + useRegisterForm (RHF + Zod + mutation)
    │   ├── useCarreras.ts        # useCarreras() + useInscribir/Desinscribir/Reactivar/EliminarCarrera() + useCarreraActiva()
    │   ├── usePlanEstudios.ts    # useQuery del plan de una carrera
    │   ├── useProgreso.ts        # useQuery + useMutation + filtros (estado/búsqueda)
    │   ├── useDashboard.ts       # carreras + resumen/distribucion/evolucion
    │   ├── usePlanificacion.ts   # períodos, materias del período, desbloqueables, guardar
    │   ├── useTrayectoria.ts     # trayectorias list + mutations + useArbolTrayectoria
    │   ├── useCreditos.ts        # página /creditos: query de progreso + marcar/desmarcar
    │   ├── useAdminCreditos.ts   # editor de carrera: config del sistema + requisitos por carrera
    │   ├── useAdminCarreras.ts   # crearCarrera + agregarMateriaAlPlan (mutations)
    │   └── useAdminMaterias.ts   # listar/crear materias, asignar/quitar correlativas
    │
    ├── services/
    │   ├── api.ts                # instancia Axios + interceptor JWT
    │   ├── auth.service.ts       # login, register, obtenerPerfil
    │   ├── carreras.service.ts   # carreras del usuario (con y sin paginación), activas (paginado),
    │   │                        #   inactivas (paginado), disponibles (paginado), plan, inscribir,
    │   │                        #   desinscribir, reactivar, eliminar definitivamente
    │   │                        #   + admin: crearCarrera, agregarMateriaAlPlan, actualizarMateriaEnPlan
    │   │                        #   + materiasAdminService: listar, obtenerMateria, crear,
    │   │                        #     asignarCorrelativa, eliminarCorrelativa
    │   ├── creditos.service.ts   # catálogo (categorías/actividades) + config por carrera
    │   │                        #   (sistema, categorías, actividades, requisitos) + progreso
    │   ├── materias.service.ts   # (eliminado) → reemplazado por materiasAdminService en carreras.service.ts
    │   ├── progreso.service.ts   # obtener, actualizar, inicializar progreso
    │   ├── estadisticas.service.ts # resumen, distribución, evolución, carreras-resumen, creditos-progreso
    │   └── planificacion.service.ts # períodos, bloques, materias, desbloqueables
    │
    ├── store/
    │   ├── auth.store.ts         # zustand + persist: token, usuario, setAuth, logout, isAuthenticated
    │   ├── sidebar.store.ts      # zustand + persist: sidebar collapsed
    │   ├── carrera.store.ts      # zustand + persist: usuarioCarreraId seleccionado
    │   ├── notification.store.ts # zustand: notificaciones del snackbar (add/remove + auto-dismiss)
    │   ├── planificacion.store.ts# zustand + devtools: período activo, celdas, materias, dirty
    │   └── trayectoria.store.ts  # zustand: trayectoriaActiva, arbol
    │
    ├── types/
    │   ├── api.types.ts
    │   ├── auth.types.ts
    │   ├── carrera.types.ts
    │   ├── materia.types.ts
    │   ├── progreso.types.ts
    │   ├── creditos.types.ts
    │   ├── estadisticas.types.ts
    │   └── planificacion.types.ts
    │
    └── utils/
        ├── cn.ts                # clsx + tailwind-merge
        ├── constants.ts         # BLOQUES_HORARIOS, DIAS_SEMANA, ESTADOS
        ├── formato.ts
        ├── fortaleza.ts         # calcularFortaleza (definido, ver nota)
        └── debounce.ts          # useDebounce: { run, cancel }, limpia timeout al desmontar
```

---

## Detalles Críticos para la Implementación

### 1. Manejo del Estado Global

#### zustand — Sesión de Usuario (`store/auth.store.ts`)

`auth.store` usa el middleware `persist` (clave `auth-storage`) guardando solo `token` y `usuario`.
Incluye un helper `isAuthenticated()` que decodifica el payload JWT y comprueba `exp`.

```typescript
interface AuthState {
    token: string | null;
    usuario: { id: number; nombre: string; email: string } | null;
    setAuth: (token: string, usuario: Usuario) => void;
    logout: () => void;
    isAuthenticated: () => boolean;
}
```

`context/AuthContext.tsx` envuelve la app con `AuthProvider`; el hook `useAuth()` (en `context/useAuth.ts`) lee el context definido en `context/auth-context.ts`.

#### zustand — Planificación en Edición (`store/planificacion.store.ts`)

Usa el middleware `devtools`. Mantiene el período activo, un mapa de celdas (`"BLOQUE_ID-DIA" → MateriaEnCelda | null`),
la lista de materias disponibles, el flag `dirty` (cambios sin guardar), y un array `removidas` con
IDs a eliminar. Ver detalle en `docs/frontend/planificador-horarios-page.md`.

#### React Query — Datos del Servidor

Cada dominio tiene su propio hook (`useCarreras`, `useProgreso`, `useDashboard`, `usePlanificacion`, ...).
El `QueryClient` se configura en `App.tsx` con `staleTime: 5 min` y `retry: 1`. Las mutaciones invalidan
las query keys correspondientes (`['progreso']`, `['estadisticas']`, `['plan-estudios']`, `['planificacion']`, `['carreras', usuarioId]`, etc.). El progreso es compartido entre carreras, por eso las mutaciones de progreso invalidan globalmente `['progreso']` y las queries dependientes (`estadisticas`, `plan-estudios`, `planificacion`).
y muestran notificaciones vía `useNotificationStore.addNotification()` (success en `onSuccess`, error en `onError`).

### 2. Consumo de la API con Axios

`services/api.ts` crea una instancia Axios con `baseURL = import.meta.env.VITE_API_URL`.
Un interceptor de request inyecta `Authorization: Bearer <token>` desde `auth.store`.
El interceptor de response, ante un `401`, limpia el store y redirige a `/login`.

### 3. Formularios (React Hook Form + Zod)

Se usa RHF + Zod en: `useAuthForm` (login/registro), `CrearCarreraModal`, `CrearMateriaModal`,
`InscribirCarreraModal`, `NuevoPeriodoModal`, `EditarPeriodoModal`, `CarreraEditPage`,
`MateriaEditPage`, `TrayectoriasPage` y `TrayectoriaPage`. El schema de progreso en
`EditarProgresoModal` valida manualmente que al estar "Completada" existan `nota` (4–10) y
`tipoAprobacion` (Final/Promocion).

**`Input` componente** (`components/ui/Input.tsx`): soporta `textarea` para `<textarea>`
auto-creciente (ajusta altura al `scrollHeight` en cada `onInput`) y `maxLength` para
mostrar límite de caracteres.

**`Select` componente** (`components/ui/Select.tsx`): reemplaza el `<select>` nativo por un
dropdown personalizado con lista de opciones de altura fija (`max-h-48 overflow-y-auto`)
y scrollbar estilizado.

### 4. Calendario de Bloques Horarios

`CalendarioSemanal` renderiza una grilla CSS `grid-cols-[auto_repeat(6,1fr)]` con 7 bloques
(08-10 … 20-22) × 6 días (Lunes–Sábado). El drag & drop usa la API nativa HTML5
(`draggable` + `dataTransfer.setData('materiaId', ...)`); las celdas son drop zones que llaman
`asignarMateria` del store. Ver detalle en `docs/frontend/planificador-horarios-page.md`.

---

## Rutas de la Aplicación

Definidas en `routes/index.tsx` con `createBrowserRouter` (React Router 7).

| Ruta | Página | Descripción | Acceso |
|---|---|---|---|---|
| `/login` | `LoginPage` | Email + password. Redirige a `/dashboard` si ya hay sesión. | Público |
| `/registro` | `RegisterPage` | Registro de usuario (RHF + Zod). | Público |
| `/dashboard` | `DashboardPage` | Tarjetas de resumen + gráficos + carreras. | Privado |
| `/carreras` | `CarrerasPage` | Catálogo de carreras; solo "Ver plan de estudios" por card. | Privado |
| `/carreras/:id` | `CarreraDetailPage` | Plan de estudios con vistas árbol/tabla/correlativas (toggle entre cards; Expandir/Contraer todo en vista árbol; grafo con Focus y modal sin nota) + acciones inscribir/desinscribir/eliminar. | Privado |
| `/progreso` | `ProgresoPage` | Progreso académico con vista lista (edición de estado/nota/tipo) y vista correlativas (grafo editable con Focus y notas). | Privado |
| `/planificaciones` | `PlanificacionesPage` | Listado de planificaciones independientes (sin trayectoria). | Privado |
| `/planificacion/:id` | `PlanificacionPage` | Planificación cuatrimestral con calendario semanal. | Privado |
| `/trayectorias` | `TrayectoriasPage` | Listado de trayectorias de la carrera activa. | Privado |
| `/trayectoria/:id` | `TrayectoriaPage` | Detalle de trayectoria: timeline + árbol de bifurcaciones. | Privado |
| `/creditos` | `CreditosPage` | Seguimiento del sistema de créditos por actividades (categorías, actividades, requisitos). | Privado |
| `/admin` | `AdminPage` | Administración: crear carreras, materias y correlativas. | Privado |

> Nota: `/admin` no aplica aún guard de rol (backend aún sin `RolesGuard`); cualquier usuario autenticado puede acceder.

`PrivateRoute` lee `token` del `auth.store` y redirige a `/login` si no existe.

---

## Componentes documentados pero NO implementados (brecha conocida)

Para mantener la documentación honesta respecto al código actual, estos componentes aparecen en
las especificaciones originales pero **no existen** en `src/`:

- `components/auth/AuthCard.tsx` → el layout de auth lo hace directamente `LoginPage`/`RegisterPage`.
- `components/ui/PasswordStrengthBar.tsx` → `RegisterForm` muestra una barra de fortaleza inline simple (no usa `utils/fortaleza.ts`).
- `components/ui/StatCard.tsx` (genérico) → existe `StatCard` interno en `StatCards.tsx` (dashboard) con las 5 tarjetas nombradas.
- `components/ui/Tabs.tsx`, `ScrollArea.tsx`, `ConfirmDialog.tsx` → no existen; se usan `Button`/`Modal`/HTML nativo.
- `components/carrera/CarreraList.tsx`, `PlanEstudiosTable.tsx`, `MateriaBadge.tsx` → no existen; el árbol usa `Accordion` + `Badge`.
- `components/progreso/ConfirmarCambioModal.tsx`, `ProgresoBulkActions.tsx` → no existen; `ProgresoStatsBar` está exportado desde `components/progreso/index.tsx`.
- `components/planificacion/MateriaDisponibleItem.tsx`, `VistaSemanalHeader.tsx`, `VistaHorariosHeader.tsx` → `VistaSemanalHeader`/`VistaHorariosHeader` fueron eliminados (código muerto); el header está embebido en `CalendarioSemanal` y `Extras.tsx` solo tiene `MateriasDesbloqueablesList`.

### Notas de implementación actual

- **Todas las páginas consumen datos reales** vía React Query sobre los servicios Axios (base URL
  `http://localhost:3000/api`). No hay datos mockeados en el frontend.
- **Carrera activa:** `ProgresoPage`, `PlanificacionPage` y `DashboardPage` resuelven la carrera activa
  con `useCarreraActiva()` (del `auth.store`/inscripciones), no un id fijo. `ProgresoPage` además permite
  cambiar de carrera con `CarrerasResumenList` (visible aunque haya una sola).
- **Dashboard** cablea `StatCards`/`Charts`/`CarrerasResumenList` con `useEstadisticas` (wrapper de `useDashboard`
  que agrega `notas-distribucion` y `progreso-por-anio`). Gráficos con `recharts@^3.10.1` y `ChartTooltip`.
  Los tooltips siguen el cursor: en barras con `useTooltipPosition` (`position: fixed` en `clientX/clientY`);
  en el pastel con `usePieTooltip` (hit-test por ángulo/radio del cursor, `Math.atan2(-dy, dx)`).
- **Inscripción/desinscripción:** `CarrerasPage` lista inscripciones (activas e inactivas) y disponibles.
Cada `CarreraCard` solo tiene "Ver plan de estudios". Las listas de activas, inactivas y disponibles
usan `useInfiniteQuery` con botón "Ver más" para paginación.
Las acciones de inscribir/desinscribir/reactivar/
eliminar están en `CarreraDetailPage`. `DesinscribirCarreraModal` es confirmación simple (sin escribir texto).
Toda mutación muestra snackbar de éxito/error y resetea la carrera activa del store si corresponde.
- **Progreso:** vista lista (`ProgresoTree` + `MateriaProgresoRow` con edición vía `EditarProgresoModal`),
  vista correlativas (`MapaCorrelativas` con edición desde las cards, notas visibles y Focus por card) y
  `Filtros` (debounce + limpieza) integrados en `ProgresoPage`; la vista activa se persiste con `useLocalStorage`.
  Los controles van en dos filas: búsqueda + selector de vista, y filtro de estado + **Expandir todo / Contraer todo**
  (solo vista lista). Si la carrera está inactiva se muestra el aviso y la edición queda deshabilitada (`readOnly`
  en el árbol y sin `onEditarProgreso` en el grafo), pero las vistas y filtros siguen visibles. El estado vacío
  filtrado muestra **Limpiar filtros**.
- **UI reutilizable y accesibilidad:** `BackButton` usa destinos explícitos en lugar de `navigate(-1)`. Los
  `Cancelar`/`Cerrar` de modales usan `ghost` y las acciones de edición `outline`; la excepción activa conserva
  un estilo ámbar persistente. `Modal` atrapa el foco, cierra con `Escape`, restaura el foco y bloquea/restaura
  el scroll vertical y horizontal de la página de fondo (incluye modales anidados). `Accordion` usa altura
  dinámica y atributos ARIA/inert; `SegmentedControl` se opera con flechas/Home/End; `Card` y
  `CarrerasResumenList` exponen interacción por teclado. Ver `docs/implementaciones/revision-ui-modales-accesibilidad.md`.
- **Plan de estudios:** `CarreraDetailPage` ofrece `Vista árbol | Vista tabla | Vista correlativas`.
  La vista correlativas usa `MapaCorrelativas` con cards de altura dinámica, flechas ortogonales
  redondeadas con carriles en huecos variables, Focus por card (materia + vecinos directos) y notas
  ocultas en el detalle del plan; el toggle se ubica entre las cards de info y de plan de estudios.
- **Admin:** módulo `/admin` (tabs Carreras/Materias/Plan/Correlativas) implementado y verificado E2E.
   Las tablas usan filas **card-based** (no `<table>`) con `badge badge-info` para códigos, `badge`
   para metadatos y botones de acción con `hover:bg-bg-surface-secondary`. El nombre no es
  clickeable; la navegación al detalle es solo por botón "Ver". El código de materia usa
  `<Badge variant="info">` en tabla admin y en las vistas árbol y tabla del plan de estudios
  (en el grafo de correlativas usa `.codigo-chip`).
  La página de edición de carrera (`/admin/carreras/:id/editar`) usa tabs independientes
  (Datos generales / Plan de estudios / Correlativas). Los formularios de descripción usan
  `<textarea>` auto-creciente con límite de 500 caracteres. Los selects usan el componente
  `Select` personalizado con dropdown de altura fija y scroll.
  El debounce de búsqueda evita el patrón `isFirstRender` para ser compatible con `<StrictMode>`.
  El backend aún no aplica `RolesGuard`, por lo que cualquier usuario autenticado puede accederlo.
- **Código muerto eliminado:** `PeriodoSelector`, `VistaSemanalHeader`, `VistaHorariosHeader`,
  `components/ui/PasswordStrengthBar.tsx`, `services/materias.service.ts`. `utils/fortaleza.ts` existe
  pero no se usa (la barra de fortaleza del registro es inline en `RegisterForm`).

---

## Comandos

```bash
cd frontend
npm install
npm run dev        # dev server en http://localhost:5173
npm run build      # tsc -b && vite build
npm run lint       # oxlint
npm run preview    # sirve el build de producción
```

El backend debe estar corriendo en `http://localhost:3000` (ver `backend/README.md`) y `VITE_API_URL`
apuntando a `http://localhost:3000/api`.
