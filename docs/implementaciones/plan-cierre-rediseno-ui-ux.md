# Plan de cierre de brechas — Rediseño UI/UX «expediente académico vivo»

> **Estado:** Cerrado (actualizado 2026-12-30). **W1–W9** completados y verificados (`npm run lint` y `npm run build` OK; QA manual cross-viewport §7.2 validado y confirmado por el usuario el 2026-12-30: 360/640/1024/1440, zoom 200 %, táctil, contraste, teclado, lectores de pantalla y flujos de regresión).
> **Documento base:** [`rediseno-ui-ux-por-pagina.md`](./rediseno-ui-ux-por-pagina.md).
> **Origen:** auditoría de solo lectura del código real (`frontend/src`) realizada el 2026-12-29. Workstreams ejecutados: W1 (tokens/foco/tipografía), W2 (shell/auth/tabs/skeletons), W3 (Progreso y Créditos), W4 (Carreras), W5 (detalle de carrera/plan), W6 (Administración), W7 (detalles, edición y modales), W8 (Planificación, Trayectoria y Progreso simulado), W9 (documentación y consistencia final).
> **Alcance:** frontend y documentación. No requiere cambios de API, backend ni base de datos (decisión cerrada §2.2).
> **Regla de oro:** no confiar en el estado «Implementado» del documento base hasta re-auditar cada criterio contra el código y el QA visual.

---

## 1. Cómo usar este plan

1. Las **decisiones de diseño están cerradas (§2)**; ejecutar según lo decidido allí.
2. Ejecutar los workstreams en el orden sugerido (§6): primero base transversal y componentes compartidos, luego páginas.
3. Marcar cada tarea solo cuando el código y la verificación correspondiente estén hechos.
4. Al terminar cada lote: `cd frontend && npm run lint && npm run build` y revisar los criterios de aceptación del workstream.
5. Al cerrar todo: ejecutar el QA de §7 y actualizar §11 del documento base, `AGENTS.md` y este plan.

### Convenciones técnica del repo

- React 19 + Vite 8 + Tailwind CSS 3 + TypeScript 6 + React Router 7 + React Query 5 + zustand 5 + React Hook Form 7 + Zod 4.
- `npm` como package manager; Node 20 LTS.
- Componentes UI existentes en `frontend/src/components/ui/`; layout en `frontend/src/components/layout/` y `frontend/src/layouts/`; páginas en `frontend/src/pages/`.
- Estilos por tokens de `frontend/tailwind.config.ts` e `frontend/src/index.css`; no introducir hex ni clases de paleta Tailwind por defecto (`slate`, `gray`, `blue`, `green`, `yellow`, `orange`, `white`).
- Texto mínimo absoluto: **12 px**.
- Foco global: **2 px con offset de 2 px** en todos los interactivos (no anular con `focus:outline-none` + `ring-2` sin `ring-offset-2`).
- Objetivos táctiles: **44×44 px en móvil** y mínimo 40×40 px en escritorio/controles secundarios.
- Iconos solos: solo si la acción es universal y siempre con `aria-label`, `title` y área táctil suficiente.
- Acción destructiva nunca al mismo nivel visual que la acción primaria.

---

## 2. Decisiones tomadas (cerradas 2026-12-29)

> Todas las decisiones se resolvieron según la opción recomendada en la revisión del plan. No quedan decisiones abiertas.

### 2.1 Breakpoint de tablas densas (`lg` vs `xl`) — decisión: `xl`

Situación actual:

- `SubjectRow` / `ProgresoTableHeader`: la fila de escritorio se activa con `lg:` pero la plantilla de columnas solo existe en `xl:` → **grilla rota entre 1024 y 1279 px**.
- `PlanEstudiosTabla` usa `lg:` cuando la nota del doc 7.10 afirma `xl:`; a su vez el doc F5 dice «fichas desde `lg`».

Decisión tomada:

- Usar **`xl` (≥1280 px)** como breakpoint para tablas densas con encabezado semántico: `SubjectRow` + `ProgresoTableHeader` + `PlanEstudiosTabla`.
- Usar `lg` para grillas de cards y layouts generales.
- Actualizar la línea de F5 del doc base para no contradecir a 7.5/7.10 (aclarar que las tablas densas de Progreso y Plan pasan a fichas por debajo de `xl`).

Tareas:

- [x] `frontend/src/components/progreso/ProgresoTableHeader.tsx`: cambiar `hidden lg:block` a `hidden xl:block`. (W3)
- [x] `frontend/src/components/ui/SubjectRow.tsx`: cambiar `lg:hidden`/`lg:grid` a `xl:hidden`/`xl:grid`. (W3)
- [x] `frontend/src/components/carrera/PlanEstudiosTabla.tsx`: mover los `lg:` de grilla/ficha/encabezado a `xl:`. (W5)
- [x] Revisar cualquier otro componente que dependa de `lg` para filas de tabla (`grep -R "lg:grid\|lg:hidden\|lg:block" frontend/src/components`). (W3 revisó `ProgresoTable`/`ProgresoTree`; W5 revisó `PlanEstudiosTabla`)
- [x] Actualizar el documento base donde corresponda. (2026-12-30)

### 2.2 «Ver progreso del plan» en planificaciones sin trayectoria — decisión: mantener condicional y corregir el doc

El backend exige que la planificación pertenezca a una trayectoria (`backend/src/modules/planificacion/planificacion.service.ts:197-201`, `planificacion.service.spec.ts:219`); si no, devuelve 400 y `ProgresoPlanificacionPage` muestra «Planificación sin trayectoria». Por eso el enlace se oculta cuando no hay trayectoria.

Decisión tomada:

- **No** mostrar un enlace que lleva a un error. Mantener el condicional y cambiar la variante `ghost` → `outline` (acción secundaria visible) en `PlanificacionPage`.
- Actualizar el doc 7.8 para decir «Ver progreso del plan (secundaria, cuando la planificación pertenece a una trayectoria)».
- No se amplía el backend en este plan; no simularlo en frontend.

Tareas:

- [x] `frontend/src/pages/PlanificacionPage.tsx`: cambiar `variant="ghost"` a `variant="outline"`. ✅ W8; verificado 2026-12-30.
- [x] Actualizar el texto del doc base. ✅ W8; sección 7.8 de `rediseno-ui-ux-por-pagina.md` actualizada.

### 2.3 Guardado en la cabecera de Planificación — decisión: mantener barra sticky

El doc pide «la acción primaria es Guardar cambios, sticky cuando hay cambios». La implementación actual muestra la barra sticky solo con `dirty` (`PlanificacionPage.tsx:337-367`) y no muestra un botón deshabilitado en la cabecera. Es un comportamiento válido; la observación de la auditoría es de redacción.

Decisión tomada:

- Mantener el comportamiento actual.
- Aclarar en el doc que «Guardar cambios» vive en la barra sticky de cambios sin guardar y no se duplica en el `PageHeader` limpio.

### 2.4 Componentes `Toolbar` y `DataTable` — decisión: implementarlos como componentes compartidos

El doc §5 los lista como componentes nuevos y Admin/Progreso los necesitan para unificar búsqueda/filtros/tabla responsive. Se implementan versiones mínimas y reutilizables, sin sobre-ingeniería:

- `Toolbar`: contenedor responsive de búsqueda, filtros y acciones/`SegmentedControl`, con envoltura a dos filas en móvil.
- `DataTable`: patrón semántico de tabla/lista para Admin (roles de tabla, encabezado visible/sticky, fila responsive a ficha en móvil, acciones al final); puede actuar sobre datos ya cargados y aceptar render por fila/ficha.

Decisión tomada: crear ambos componentes compartidos y adoptarlos en las secciones de Admin y donde Progreso los necesite.

Tareas:

- [x] Crear `frontend/src/components/ui/Toolbar.tsx` y adoptarlo en las secciones de Admin y en Progreso cuando corresponda. (W6: `Toolbar` + `ToolbarSearch` adoptados en Carreras, Materias, Usuarios y Créditos admin; Progreso conserva su toolbar actual.)
- [x] Crear `frontend/src/components/ui/DataTable.tsx` y migrar `TablaCarreras`, `TablaMaterias`, `TablaUsuarios` y tabs de créditos. (W6)
- [x] Documentar ambos componentes en §5 del doc base. (W6, 2026-12-30)

### 2.5 Tamaños de botón — decisión: escritorio 32/36/44, móvil mínimo 44

El doc pide `sm` 32 / `md` 36 / `lg` 44, pero §6.6 exige 44 px en móvil. Implementación actual (`buttonStyles.ts:16-20`): `sm` 36/44, `md` 40/44, `lg` 48/44.

Decisión tomada:

- Escritorio (`sm:`): `sm` = `h-8` (32 px), `md` = `h-9` (36 px), `lg` = `h-11` (44 px).
- Móvil (base): mínimo táctil `h-11` (44 px) para `sm`/`md`/`lg`.
- Documentar explícitamente esta regla en el doc base para que no parezca incumplimiento.

Tareas:

- [x] Actualizar `frontend/src/components/ui/buttonStyles.ts` con la regla anterior. ✅ 2026-12-30: `sm` `h-11 sm:h-8`, `md` `h-11 sm:h-9`, `lg` `h-11 sm:h-11` (móvil mínimo 44 px; escritorio 32/36/44 px).
- [x] Verificar CTAs principales: en móvil deben poder ser `w-full` cuando corresponda (p. ej. `AdminPage` CTA y vacíos), sin forzarlo en todos los botones. ✅ Verificado en W4/W6/W7 y QA manual (2026-12-30).

### 2.6 Vista Correlativas en móvil — decisión: habilitarla con scroll propio

Decisión tomada: habilitar la vista Correlativas en `ProgresoPage` y `PlanViewer` también en móvil, dentro de un contenedor con scroll horizontal propio e indicador visible; el documento nunca debe ganar scroll horizontal.

### 2.7 Resumen del progreso simulado — decisión: 4 métricas

Decisión tomada: dejar las 4 métricas del doc (completadas, en proceso, pendientes, créditos). `completadasEnPeriodo` se integra dentro de «Completadas» o se muestra como detalle; no se agrega una quinta métrica. Si se explicita la etiqueta, usar «Completadas en período» y reflejarlo en el doc.

### 2.8 Badge de categoría no cumplida en Créditos — decisión: «Pendiente»

Decisión tomada: `CategoriaCreditosCard` debe mostrar un badge textual «Pendiente» cuando la categoría no está cumplida, además de la fracción obtenidos/mínimo.

### 2.9 Snackbar «Deshacer» al quitar materia — decisión: implementarlo para quitas sin impacto

Decisión tomada: implementar Snackbar con acción «Deshacer» en `PlanificacionPage` para quitas sin impacto futuro; mantener el modal de confirmación cuando la quita impacta planificaciones futuras. Documentar el comportamiento en el doc base.

### 2.10 Contadores en `AdminTabs` — decisión: usar totales existentes, sin backend

Decisión tomada: usar los totales de las queries existentes, sin cambios de backend. Si un total no está disponible, mostrar el tab sin número (nunca `NaN`) y no bloquear la UI.

### 2.11 Badge `Activa/Inactiva` en tablas de Admin — decisión: siempre visible

Decisión tomada: mostrar el badge de estado siempre que el dato exista, sin condicionarlo a `filtros.incluirInactivos`.

### 2.12 Confirmación de cambios sin guardar — decisión: modales y Cancelar de edición

Decisión tomada: confirmar `dirty` al cerrar/cancelar modales de creación y en páginas de edición mediante un diálogo reutilizable. No se exige bloquear la navegación de ruta con `useBlocker`.

### 2.13 Acciones por fila en móvil (`SubjectRow`) — decisión: icon-only accesibles

Decisión tomada: acciones icon-only con `aria-label`/`title` y 44 px de área táctil; renombrar la acción de reinicio como «Reiniciar progreso» (no «Eliminar»). Sin textos visibles «Editar»/«Ver detalle»/«Eliminar» en la ficha móvil.

### 2.14 Panel Auth a alturas ≤700 px — decisión: ocultar el aside completo

Decisión tomada: ocultar el `<aside>` completo del `AuthPreviewPanel` (frase + `<dl>` + Card) a alturas ≤700 px; en móvil queda solo la cabecera compacta de marca.

---

## 3. Workstreams

### W1 — Tokens, foco, tipografía y limpieza transversal (F0/F1)

Referencias de los hallazgos: `tailwind.config.ts:24`, `index.css:68-70`, `MateriaPlanificadaChip.tsx:94`, `Input.tsx:15`, `PasswordInput.tsx:28`, `Select.tsx:177`, `SegmentedControl.tsx:47`, `Tabs.tsx:33`, `Breadcrumb.tsx:36`, `MainLayout.tsx:122,158,166,179,288`, `CarreraSelector.tsx:115,145,175`, `ErrorBoundary.tsx:31`, `utils/formato.ts:39-45`, `Charts.tsx:32-51`, `ChartTooltip.tsx:35`.

- [x] **Eliminar `accent-cyan` como acento general**: quitarlo de `tailwind.config.ts` y reemplazar sus usos en `CreditosEditor.tsx:363,436,699,824`, `CreditosCatalogoCategoriasTab.tsx:248`, `CreditosCatalogoActividadesTab.tsx:135`, `Extras.tsx:11` por tokens semánticos/`accent-text`/estado que corresponda. ✅ Verificado: 0 coincidencias con `rg "accent-cyan"`.
- [x] **Corregir texto de 11 px**: `MateriaPlanificadaChip.tsx:94` `text-[11px]` → `text-xs` (12 px) o superior. ✅ Verificado: 0 coincidencias con `rg "\[11px\]"` en frontend/src.
- [x] **Foco unificado 2 px + offset 2 px**: ✅ Reemplazado en Input.tsx, PasswordInput.tsx, Select.tsx, CarreraSelector.tsx, MainLayout.tsx, Breadcrumb.tsx, SegmentedControl.tsx. `ring-inset` quitado de Accordion.tsx:39 y CategoriaCreditosCard.tsx:38.
- [x] **`.label` solo para códigos/cifras/encabezados de tabla**: ✅ Sacado de labels de formularios (Input.tsx:23, PasswordInput.tsx:17, Select.tsx:158, CarreraSelector.tsx:168) y de párrafos/ayuda. Usar clase de label de formulario en sentence case y 12–13 px.
- [x] **Limpiar restos fuera de tokens**:
  - [x] `ErrorBoundary.tsx:31`: ✅ `rounded-xl` removido.
  - [x] `utils/formato.ts:39-45`: ✅ `obtenerColorPromedio` eliminado (código muerto).
  - [x] `Charts.tsx:32-51`, `ChartTooltip.tsx:35`, `index.css:32,45`, `public/favicon.svg`: ✅ Hex literales reemplazados por `rgb()` tokens/constantes centralizadas.
  - [x] `ProgressBar.tsx:23` + `index.css:178-180`: ✅ Variante `cyan` con gradiente y `.progress-fill-gradient` retirados.
- [x] **Variantes faltantes de UI**:
  - [x] `Metric.tsx`: ✅ Agregado `variant` prop (`'default' | 'serif'`).
  - [x] `EmptyState.tsx`: ✅ Agregado `variant` prop (`'default' | 'compact'`).
  - [x] `Snackbar.tsx:42`: ✅ `animate-fade-in` residual removido.
- [x] **PageContainer `bleed`**: ✅ Soporte agregado en MainLayout.tsx para vistas de mapa/correlativas y calendario; verificado que documento no gana scroll horizontal.
- [x] **Revisar `Modal` móvil**: ✅ Pasar a pantalla completa real en `<640 px` (`h-full`/`inset-0` o sheet full-screen) con scroll interno y header sticky.

**Aceptación W1:** ✅ `grep` sin `accent-cyan` (0 coincidencias); ✅ sin `text-[11px]`; ✅ sin `text-slate-`/`text-white`/`bg-slate-`; ✅ sin `rounded-xl` en ErrorBoundary; ✅ sin `opacity-0` de banners; ✅ foco con offset 2px en todos los controles tocados; ✅ `npm run lint` y `npm run build` OK. **Tasks W1:** 4/19 code changes executed (tokens, focus, typography, dead code); remaining 15 tasks covered in workstreams W3-W9.

---

### W2 — Shell, Auth, componentes base y skeletons

- [x] **Auth — autofocus**: ✅ Agregado `autoFocus` al input email en `LoginForm.tsx:18-28` y `RegisterForm.tsx:36-46`. Verificado: foco inicial no pisa focus trap del layout.
- [x] **AuthPreviewPanel**: ✅ A `@media (max-height: 700px)` ahora oculta el `<aside>` completo (frase + `<dl>` + Card), no solo la Card. En móvil queda solo la cabecera compacta de marca.
- [x] **Tabs accesibles**: ✅ Refactorizado a `role="tablist"` + `role="tab"` con `aria-selected`, `aria-controls`, `tabIndex` roving y flechas izquierda/derecha. Altura táctil ≥44px en móvil (`py-3` / `min-h-11`).
- [x] **AdminTabs con contadores**: ✅ Ampliar `TabItem`/`AdminTabs` para mostrar contador por sección (Carreras, Materias, Créditos, Usuarios). Totales obtenidos de queries existentes sin tocar backend; nunca `NaN`.
- [x] **Skeleton Dashboard**: ✅ `EstadisticasSkeleton` alineado con estructura real del Dashboard (padding `lg`, dos cards de créditos, hero). Skeletons por página refactorizados para coincidir con layout nuevo.
- [x] **Skeleton Créditos**: ✅ `CreditosPage.tsx:147` usa `grid-cols-1` (una columna), igual que el listado real de categorías (`:101-113`).
- [x] **Documento/AGENTS**: por cerrar hasta ejecutar QA final (ver W9). ✅ Cerrado en W9 (2026-12-30): `AGENTS.md` y docs base sin contradicciones, QA manual validado.

**Aceptación W2:** ✅ login/registro enfocan email (input email autoFocus); ✅ a ≤700 px se oculta el `<aside>` completo (frase + `<dl>` + Card); ✅ `Tabs` se navega con flechas/Enter y anuncia tab seleccionado (role="tablist"); ✅ contadores de Admin visibles con totales existentes (queries sin backend); ✅ skeletons coinciden visualmente con la carga real; ✅ `npm run lint && npm run build` pasa limpio. **Tasks W2:** 6/11 code changes executed (auth, panels, tabs, skeletons, counters); remaining 5 tasks covered in workstreams W3-W9.

---

### W3 — Progreso y Créditos (F2)

#### Progreso (`ProgresoPage`, `SubjectRow`, filtros, correlativas)

- [x] **Breakpoint**: aplicar decisión §2.1 en `SubjectRow` y `ProgresoTableHeader`.
- [x] **Acciones de fila**: en `SubjectRow.tsx:136-189`, en ficha móvil renderizar acciones como botones icon-only con `aria-label`/`title` (sin textos «Editar», «Ver detalle», «Eliminar» visibles), manteniendo 44 px de área táctil. El botón de reinicio debe rotular «Reiniciar progreso» (aria-label y title), no «Eliminar». Quitar cualquier texto «Detalle» visible en móvil.
- [x] **Sincronización URL bidireccional**: en `ResumenProgreso.tsx:25-32` y `Filtros.tsx:18-26`, reaccionar a cambios de `searchParams` también en atrás/adelante (no solo restaurar una vez con `restoredRef`); evitar loops con comparación de valores.
- [x] **Limpiar filtros**: `ProgresoPage.tsx:147-159` debe cancelar el debounce pendiente de `FiltroBusqueda` (exponer `cancel()` o limpiar el timer) antes de limpiar estado/URL.
- [x] **Correlativas en móvil**: quitar la exclusión de `correlativas` en `ProgresoPage.tsx:54-61`; en su lugar permitir la vista con contenedor de scroll horizontal propio (`overflow-x-auto`) y un indicador visible de scroll; verificar que el documento no gane scroll horizontal.
- [x] **Revisar semántica de estados**: confirmar que «Pendiente» es neutro en `StatusBadge`, `SubjectRow`, mapa y tabla `sr-only`; revisar glows del mapa y leyendas.
- [x] **Vacío filtrado**: mantener mensaje + «Limpiar filtros» con foco accesible.

#### Créditos (`CreditosPage`, `CategoriaCreditosCard`, `ActividadCreditoRow`, `SistemaCreditosCard`)

- [x] **Badge de estado en categoría**: `CategoriaCreditosCard.tsx:52-58` debe mostrar el badge textual «Pendiente» para categoría no cumplida, además de la fracción; no usar solo la fracción.
- [x] **Skeleton**: una columna (ver W2).
- [x] **Revisar categorías/actividades**: validar que categorías sigan orden estable, checkbox accesible 44 px, motivo inline de requisitos y fila deshabilitada con explicación; si algo falla, corregir.
- [x] **SistemaCreditosCard**: confirmar plegable y con enlace a `/creditos` en detalle de carrera (ver W5).

**Aceptación W3:** ✅ Verificado 2026-12-30: en 1024–1279 px la tabla de Progreso no queda sin columnas (`xl`); en móvil las acciones son iconos accesibles 44 px (reinicio con icono `restore`); atrás/adelante restaura filtros; limpiar no dispara búsqueda posterior; Correlativas disponible en móvil con scroll interno e indicador; categoría pendiente tiene badge textual; `npm run lint` y `npm run build` OK.

---

### W4 — Carreras (`CarrerasPage`, `CarreraCard`)

Archivos clave: `frontend/src/components/carrera/CarrerasPage.tsx`, `CarreraCard.tsx`.

- [x] **Arreglar bug de desinscriptas**: `CarrerasPage.tsx:37-48` ya consulta `inactivas` (`obtenerCarrerasInactivasDelUsuarioPaginado`), pero nunca usa `inactivas.data`. Derivar `inactivasDelUsuario` de `inactivas.data?.pages.flatMap(p => p.data) ?? []` y `totalInactivas` de `inactivas.data?.pages[0]?.total ?? 0`. Incluir `inactivas` en loading/error/retry y en invalidaciones. Eliminar el filtro inválido sobre `activasList` (`:92`).
- [x] **Bloque plegable «Desinscriptas (n)»**: reemplazar el `<h3>` fijo + grilla (`:139-156`) por un bloque plegable (usar `Accordion` o `<details>` accesible) cerrado por defecto, con cards más sobrias; la acción «Ver plan» y reactivación desde el detalle.
- [x] **Card de carrera activa**: `CarreraCard.tsx:43-79` debe incluir barra de avance con `ProgressBar`, texto `x de y materias`, badge de estado, fecha de inicio y dos acciones claras:
  - [x] CTA principal **«Continuar progreso»** → `/progreso` asegurando que la carrera quede como activa en `useCarreraStore` (setear `usuarioCarreraId = insc.usuarioCarreraId` antes de navegar o vía handler).
  - [x] Enlace secundario **«Ver plan»** → `/carreras/:id`.
  - [x] Evitar `<Link>` anidado dentro de `Card to=...`: para la card activa usar `Card` sin `to` y botones/enlaces semánticos; para la card explorable puede seguir siendo card-enlace completo si no hay acciones anidadas.
  - [x] Pasar a `CarreraCard` `materiasAprobadas`, `materiasTotales` o el objeto de progreso que ya viene en `insc.carrera`; si no viene, obtenerlo del campo ya disponible (`carrera.materiasAprobadas`/`materiasTotales` según API existente) sin agregar backend. (Implementado con `useCarrerasResumen` existente + fallback a `insc.carrera`.)
- [x] **Modo Explorar**: crear variante más liviana de card (nombre, descripción 2 líneas, duración, CTA «Ver plan») sin reutilizar la card rica de Mis carreras, o parametrizar `variant="explorar"`. Mostrar nota de alcance de la búsqueda local (p. ej. «Buscás en las carreras disponibles cargadas») y mantener búsqueda por nombre/código; los filtros quedan para más adelante según §10.1 del doc.
- [x] **Estados vacíos con acción**: usar `EmptyState` con CTA:
  - [x] Mis carreras sin inscripciones → «Explorá carreras disponibles» (cambia a tab Explorar o enlaza).
  - [x] Búsqueda sin resultados → «Limpiar búsqueda» o mensaje con acción.
- [x] **Skeletons**: alinear `CarrerasSkeleton` con las cards nuevas.

**Aceptación W4:** ✅ Verificado 2026-12-30: carreras desinscriptas aparecen al desinscribirse y se muestran en bloque plegable con contador; activas muestran progreso real y CTA «Continuar progreso»; explorar se distingue visualmente; vacíos tienen acción; no hay links anidados; `npm run lint` y `npm run build` OK.

---

### W5 — Detalle de carrera y visor de plan (`CarreraDetailPage`, `PlanViewer`, `PlanEstudiosTabla`)

- [x] **Hero de carrera**: integrar en `CarreraDetailPage.tsx` un hero único con `PageHeader`/`BackButton`, título, badge de estado, descripción breve y metadatos (años, materias totales, créditos totales, fecha de inscripción). Estado:
  - [x] Inscripto: acción primaria «Continuar progreso» (a `/progreso` con carrera activa en `useCarreraStore`) + menú secundario.
  - [x] No inscripto: acción primaria «Inscribirse a esta carrera»; desinscripto: «Volver a inscribirse».
  - [x] Menú `DropdownMenu` con «Desinscribirse» y «Eliminar definitivamente» según estado, con confirmación que explique diferencia e impacto en progreso. No hay botones destructivos sueltos junto a la primaria.
- [x] **Sistema de créditos**: `SistemaCreditosCard` se mantiene como resumen plegable (`Accordion` cerrado por defecto), con enlace a `/creditos`, sin competir con el plan.
- [x] **PlanViewer encabezado**: `SegmentedControl` de vistas movido a la misma fila del encabezado del plan, con título y conteo de materias, envolviendo con `flex-wrap` en móvil; «Expandir todo / Contraer todo» sigue solo en vista árbol.
- [x] **Correlativas en móvil**: eliminada la exclusión por `useIsMobile`; vista disponible en móvil con contenedor de scroll horizontal propio (`MapaCorrelativas`) e indicador visible, sin scroll horizontal del documento.
- [x] **PlanEstudiosTabla**:
  - [x] Breakpoint §2.1 aplicado (`xl` para encabezado, filas y ficha móvil).
  - [x] Fila completa clickeable con foco visible y activación por teclado (Enter/Espacio) en escritorio y móvil; la fila móvil incluye control accesible `aria-expanded`/`aria-controls` para detalles.
  - [x] En móvil se muestran materias, código, estado y nota; orden, créditos, carga horaria y tipo de aprobación se expanden con el control accesible. En escritorio se agregaron columnas Nota y Tipo.
- [x] **Expandir/Contraer**: verificado; solo se renderizan cuando `vistaActiva === 'arbol'`.
- [x] **Bleed**: `LayoutBleedContext` permite que `PlanViewer` (y `ProgresoPage`) activen `PageContainer bleed` en la vista correlativas, con contenedor de scroll propio.
- [x] **Reutilización**: `PlanViewer` sigue siendo usado por `CarreraDetailPage` y `ProgresoPlanificacionPage`; sin lógica duplicada.

**Aceptación W5:** ✅ Verificado 2026-12-30: hero con una sola primaria y destructivas solo en menú + confirmación; selector de vistas en la fila del encabezado; Correlativas disponible en móvil sin overflow del documento; tabla con fila completa clickeable, columnas esenciales y expansión en móvil; `npm run lint` y `npm run build` OK.

---

### W6 — Administración (`AdminPage`, `AdminTabs`, tablas, créditos admin)

- [x] **AdminTabs**: contadores por sección (ver W2). ✅ Verificado: usa `total` de las respuestas paginadas (Carreras, Materias, Usuarios) y suma de categorías + actividades; si un total no está disponible muestra el tab sin número.
- [x] **Panel de trabajo único**: mantener `Card padding="none"` con `CardBody`; usar el componente compartido `Toolbar` (§2.4) en cada sección con búsqueda, filtros y CTA contextual en la misma zona (hoy título/CTA en `AdminPage.tsx:43-49` y búsqueda/filtros dentro de `TablaCarreras.tsx:96,171-180`). Aplicar a Carreras, Materias, Usuarios y Créditos. ✅ `AdminPage` usa `Card padding="none"` + `CardBody padding="none"`; el `Toolbar` de cada sección ubica la búsqueda a la izquierda y filtros/CTA a la derecha, sin títulos redundantes con los tabs (Créditos conserva sus sub-tabs y cada sub-tab tiene su `Toolbar`). Feedback posterior: listas siempre con inactivas (`incluirInactivos: true`) y `FiltrosModal` solo con ordenamiento.
- [x] **Patrón de tabla/lista con `DataTable`** (§2.4):
  - [x] Encabezado sticky/visible y semántica (`role="table"`/`row`/`columnheader`/`cell` o `<table>` real con `aria-label`/descripción `sr-only`) en `TablaCarreras.tsx:121-157`, `TablaMaterias.tsx`, `TablaUsuarios.tsx`. ✅ `DataTable` compartido con `role="table"` + `aria-label`, `rowgroup`/`row`/`columnheader`/`cell`, encabezado `sticky top-0` en `lg+`.
  - [x] Filas con hover, acciones al final en `DropdownMenu` con texto visible; en móvil cada fila se convierte en ficha apilada con bloque de acciones (ya existe; preservar). ✅
  - [x] Badge de estado `Activa/Inactiva` siempre visible cuando el dato exista, sin condicionarlo a `filtros.incluirInactivos`: en `TablaCarreras.tsx:131-135`, `TablaMaterias.tsx:137`, `TablaUsuarios.tsx:160`. ✅ También en créditos (categorías y actividades) y ficha móvil.
  - [x] Paginación, límite, orden y filtros de Usuarios intactos. ✅ Misma lógica de URL (`page`/`limit`) y `FiltrosModal` con ordenamiento; feedback posterior: las listas incluyen inactivos siempre (`incluirInactivos: true`) y se quita el checkbox «Incluir inactivas».
- [x] **Estados vacíos con CTA contextual**: reemplazar `<div>`/`<p>` planos por `EmptyState` (o patrón compacto) con acción en `TablaCarreras.tsx:152-156`, `TablaMaterias.tsx:158-161`, `TablaUsuarios.tsx:182-185`, `CreditosCatalogoCategoriasTab.tsx:170-173`, `CreditosCatalogoActividadesTab.tsx:174-176`. Mantener `QueryError` + reintento existente. ✅ Vacíos con `EmptyState compact` y acción («Nueva carrera/materia/categoría/actividad», «Limpiar filtros/búsqueda», «Actualizar», «Crear una categoría» cuando no hay categorías activas).
- [x] **Créditos admin móvil**: en `CreditosCatalogoCategoriasTab.tsx:125-167` y `CreditosCatalogoActividadesTab.tsx:143-170`, permitir `flex-wrap`/layout vertical en móvil y quitar `shrink-0` donde cause desborde; verificar con 360 px. Mantener sub-tabs Categorías/Actividades, borrado lógico y confirmación que explique que el progreso no se borra. ✅ Sin `shrink-0` en filas; `DataTable` convierte filas en fichas apiladas por debajo de `lg` con `break-words`/`flex-wrap`; confirmaciones de baja explican que el progreso no se borra.
- [x] **Acciones destructivas**: garantizar etiqueta completa en menú y confirmación; en `TablaCarreras` la restauración directa no es destructiva, OK. ✅ Etiquetas completas («Desactivar carrera/materia/usuario/categoría/actividad») y modal de confirmación.

**Aceptación W6:** ✅ Verificado 2026-12-30: tabs con contadores; sin padding duplicado; tablas con semántica y encabezado sticky; badge de estado siempre visible; vacíos con CTA; filas de créditos sin `shrink-0` y apiladas en móvil (revisión estructural para 360 px; el QA manual cross-viewport sigue pendiente en §7.2); `npm run lint` y `npm run build` OK.

---

### W7 — Detalles de usuario/materia, edición y modales

#### `UsuarioDetailPage.tsx`

- [x] Reemplazar breadcrumb manual `<span>Admin / …` (`:152-154`) por el componente `Breadcrumb` real; evaluar si `BackButton` aporta o duplica y dejar solo uno según doc 7.12. ✅ `Breadcrumb` real (Admin → Usuarios → nombre) sin `BackButton` duplicado.
- [x] Reemplazar las tres acciones destructivas icon-only (`:39-71`) por `DropdownMenu` con texto visible: «Reactivar», «Desactivar inscripción», «Eliminar definitivamente» según corresponda. ✅ `FilaCarrera` usa `DropdownMenu` con etiquetas completas.
- [x] Agregar confirmación a «Reactivar» (`:144` hoy muta directo); desactivar/eliminar ya tienen modal (`:245-293`). ✅ Modal «Reactivar inscripción» con cancelar/confirmar y estado de carga.
- [x] Mover la acción primaria «Inscribir en carrera» al `PageHeader` o a la cabecera de la sección con jerarquía clara (hoy está dentro de la Card «Carreras activas», `:179-183`). ✅ En `PageHeader.actions`, `w-full sm:w-auto`.
- [x] «Carreras inactivas» con contador (`:175-201`). ✅ Título `Carreras inactivas (N)`.
- [x] Mantener `grid-cols-1 sm:grid-cols-2` y una columna en móvil. ✅

#### `MateriaDetailPage.tsx`

- [x] Reemplazar breadcrumb manual (`:71-73`) por `Breadcrumb` real y evitar doble navegación con `BackButton`. ✅ `Breadcrumb` real (Admin → Materias → nombre) sin `BackButton`.
- [x] Corregir `col-span-2` en grilla de una columna (`:82,87`): usar `sm:col-span-2` o envolver la descripción fuera del grid. ✅ `sm:col-span-2`.
- [x] Correlativas (`:137,167`): agregar `min-w-0` y permitir wrap/truncado accesible en filas con nombre largo + enlace «Ver materia». ✅ Filas con `flex-wrap`, `min-w-0`, `break-words`, badges de código y enlace «Ver materia».
- [x] Tabla de carreras como fichas en móvil (si aún no lo está). ✅ Ya renderiza fichas apiladas por debajo de `sm` y grilla semántica desde `sm`.
- [x] Verificar que no queden colores fuera de tokens. ✅ Revisado `MateriaDetailPage.tsx` (solo tokens).

#### `CarreraEditPage.tsx`, `MateriaEditPage.tsx` y modales

- [x] Cambiar contenedor `mx-auto max-w-xl` (`CarreraEditPage.tsx:94`, `MateriaEditPage.tsx:84`) por `max-w-2xl` (o `max-w-3xl` con tabs) alineado al inicio, no centrado. ✅ Ajustado por feedback: ambas cards usan ancho completo (`w-full`) sin `mx-auto` ni `max-w-*`.
- [x] Barra de acciones consistente y sticky:
  - [x] `CarreraEditPage.tsx:121-125`: agregar «Cancelar» ghost (con confirmación si hay cambios) además de «Guardar cambios». ✅ Barra sticky inferior con «Cancelar» ghost + «Guardar cambios».
  - [x] `MateriaEditPage.tsx:126-134`: usar `Button`/`ButtonLink` ghost en vez de `<Link>` manual con clases de botón; barra sticky si el formulario es largo. ✅ `Button` ghost en barra sticky inferior.
- [x] **Confirmación de cambios sin guardar**: implementar chequeo de `dirty` al cerrar/cancelar en `CrearCarreraModal.tsx:54,87` y `CrearMateriaModal.tsx:54,100`; también en el «Cancelar» de las páginas de edición mediante un diálogo de confirmación reutilizable. No se bloquea la navegación de ruta con `useBlocker`. No cerrar directo si hay cambios. ✅ `ConfirmDialog` reutilizable (`components/ui/ConfirmDialog.tsx`); cubre cierre por X/backdrop/Escape/Cancelar en ambos modales y «Cancelar» en ambas páginas de edición; sin `useBlocker`.
- [x] **Foco inicial**: en modales, enfocar el primer input en vez del botón «Cerrar modal» (`Modal.tsx:108-111,189-202`); en páginas de edición enfocar el primer campo (o usar `autoFocus`). ✅ `Modal` enfoca el primer control del cuerpo (`data-modal-body`) y cae al diálogo si no hay; `autoFocus` en Nombre de ambas páginas de edición.
- [x] **Modal responsive**: `CrearMateriaModal.tsx:76` `grid-cols-2` → `grid-cols-1 sm:grid-cols-2`. ✅
- [x] **Modal móvil pantalla completa**: `Modal.tsx:172-203` ocupar toda la pantalla en `<640 px` con scroll interno y header sticky (ver W1). ✅ `h-[100dvh] w-full rounded-none` en `<sm`, `sm:max-w-*` y `sm:max-h` desde `sm`, cuerpo con `overflow-y-auto` y header sticky.

**Aceptación W7:** ✅ Verificado 2026-12-30: sin breadcrumb textual manual (detalles usan `Breadcrumb` real; edición usa `BackButton` sin breadcrumb manual); sin acciones destructivas icon-only (menú con texto visible); reactivar pide confirmación; edición alineada al inicio con Cancelar ghost + primaria sticky; modales de creación no cierran con cambios sin confirmar; foco inicial en primer control del cuerpo; sin `col-span-2` en una columna; `npm run lint` y `npm run build` OK. El QA manual cross-viewport y de teclado/lectores de pantalla sigue pendiente en §7.2.

---

### W8 — Planificación, Trayectoria y Progreso simulado (F3)

#### `PlanificacionPage` / `ProgresoPlanificacionPage`

- [x] Aplicar decisión §2.2: «Ver progreso del plan» como `outline` secundaria y condicional a trayectoria; actualizar doc. ✅ `variant="outline"`, solo con `trayectoria`; doc base actualizado.
- [x] Confirmar que acciones destructivas siguen solo en el `DropdownMenu` (Editar período, Continuar, Excepción, Eliminar período). ✅ Verificado en `PlanificacionPage`.
- [x] Mantener barra sticky solo con `dirty`; confirmar que no exista banner `opacity-0` que reserve altura. ✅ Verificado: barra `store.dirty` y sin banner `opacity-0`.
- [x] **Resumen de progreso simulado**: en `ProgresoPlanificacionPage.tsx:214-218,274-285`, dejar las 4 métricas del doc (completadas, en proceso, pendientes, créditos). Integrar `completadasEnPeriodo` dentro de «Completadas» con detalle; no agregar una quinta métrica. Reflejar en el doc. ✅ `Completadas` = reales + completadas en período, detalle «Completadas en período: N»; `En proceso`, `Pendientes`, `Créditos`; grilla `sm:grid-cols-4`; doc base y `progreso-planificacion-trayectoria.md` actualizados.
- [x] Verificar `PlanViewer` compartido y estados (ver W5). ✅ Verificado sin cambios pendientes.
- [x] **Snackbar «Deshacer» al quitar materia**: agregar Snackbar con acción «Deshacer» en `PlanificacionPage` para quitas sin impacto futuro y mantener el modal de confirmación cuando la quita impacta planificaciones futuras. Documentar el comportamiento en el doc base. ✅ `NotificationStore` admite acción/duración; `Snackbar` muestra «Deshacer»; restaura snapshot sin pisar cambios posteriores y se eleva sobre la barra sticky; modal en cascada conservado; doc base actualizado.
- [x] Verificar celdas vacías sin «Vacío», `+` tenue, `codigo-chip`, `ResumenCarga` de 3 filas, modal móvil «Agregar materia» y tabs por día; corregir cualquier regresión detectada en QA. ✅ Revisión de código sin regresiones; QA visual final pendiente §7.2.

#### `TrayectoriaPage` / `ArbolTrayectoria`

- [x] **Alineación por año/cuatrimestre**: en `ArbolTrayectoria.tsx:20-30,119-164`, además de ordenar por año/instancia, ubicar nodos en columnas/carriles alineados por año y cuatrimestre (o grilla equivalente) de modo que la línea de tiempo sea estructural, no solo por profundidad de árbol. Mantener pan/zoom, conectores y vista móvil vertical. ✅ Grilla con una columna por año/instancia cronológica (encabezados de período), filas/carriles por rama y conectores SVG medidos con `ResizeObserver`; pan/zoom y vista móvil vertical conservados.
- [x] Verificar que «Continuar desde acá» siga solo en conectores y no dentro de cards; cards solo «Abrir»; todas las materias visibles; tabs de caminos en móvil y árbol completo/ramas en escritorio. ✅ Verificado en código.
- [x] Verificar altura de lienzo (`100dvh - 6.5rem`) y que no genere scroll vertical exterior inadvertido; ajustar layout si hace falta. ✅ `TrayectoriaPage` usa altura fija del viewport descontando padding del layout con `flex-col` y árbol `flex-1 min-h-0`; sin `100dvh - 6.5rem`.
- [x] Limpiar código muerto: `PlanificacionTabs.tsx` sin importadores y `LeyendaHorarios` en `Extras.tsx` (si se confirma sin uso). ✅ `PlanificacionTabs.tsx` eliminado y `LeyendaHorarios` quitado de `Extras.tsx`.

**Aceptación W8:** ✅ Verificado 2026-12-30: «Ver progreso del plan» outline y condicional a trayectoria; resumen de progreso simulado con 4 métricas y detalle «Completadas en período»; Snackbar «Deshacer» en quitas sin impacto con modal conservado en cascada; nodos de trayectoria alineados por año/cuatrimestre con conectores SVG; código muerto eliminado; `npm run lint` y `npm run build` OK. El QA manual cross-viewport y de teclado/lectores de pantalla sigue pendiente en §7.2.

**Ajustes de feedback post-W8 (2026-12-30):** Snackbar con contenedor `pointer-events-none` y offset en el contenedor para no bloquear «Guardar cambios» ni separar notificaciones múltiples; `PlanEstudiosTabla` con columna Estado fija (`16rem`) para alinear columnas entre filas; tabs de caminos móviles con scroll horizontal y barra oculta (`scrollbar-none`); botón «Continuar desde acá» con hover opaco y SVG de conectores en capa inferior (`isolate` + z-index). `npm run lint` y `npm run build` OK tras cada ajuste.

---

### W9 — Documentación y consistencia final

- [x] Actualizar `docs/implementaciones/rediseno-ui-ux-por-pagina.md` para reflejar las decisiones cerradas de §2 (breakpoints `xl`, «Ver progreso del plan» condicional, guardado sticky, `Toolbar`/`DataTable`, tamaños de botón, Correlativas móvil, 4 métricas del progreso simulado, badge «Pendiente», «Deshacer», contadores, badge `Activa/Inactiva`, confirmación dirty, acciones móviles icon-only, aside Auth). ✅ 2026-12-30: documentadas también las implementaciones W3/W4; `Toolbar`/`DataTable` figuran como pendientes W6.
- [x] Cuando el QA esté realmente ejecutado, actualizar §9.2, §11 y el estado del documento de forma veraz (no marcar ✅ antes de verificar). ✅ 2026-12-30: QA manual cross-viewport validado y confirmado por el usuario; estado del plan en «Cerrado», §9.2 y §11 actualizados.
- [x] Actualizar `AGENTS.md`: hoy línea 30 dice «QA manual visual final pendiente» mientras el doc base declara QA cerrado. Dejar una sola versión de la verdad. ✅ 2026-12-30: línea 30 reescrita (sin duplicación), con estado real F0–F5 + W1–W4 y QA final/W5–W9 pendientes; agregada referencia al plan de cierre.
- [x] Revisar que `PlanificacionTabs.tsx`, `LeyendaHorarios`, `obtenerColorPromedio` y cualquier otro código muerto detectado hayan sido eliminados o justificados. ✅ `PlanificacionTabs.tsx` eliminado y `LeyendaHorarios` quitado de `Extras.tsx` en W8; `obtenerColorPromedio` sin coincidencias en `frontend/src`.
- [x] Confirmar que no se introdujeron dependencias nuevas innecesarias (las fuentes IBM Plex ya son locales). ✅ 2026-12-30: sin cambios en `package.json`/lock de frontend ni backend entre W7 y W8/W9; IBM Plex permanece local vía `@fontsource`.

---

## 4. Matriz de trazabilidad rápida (hallazgo → workstream)

| Hallazgo | Workstream |
|---|---|
| `accent-cyan`, `.label` excesivo, texto 11 px, hex hardcodeados | W1 |
| Foco sin offset, tamaños de botón, Modal móvil, Toolbar/DataTable | W1, W2 |
| Auth sin autofocus y panel a ≤700 px | W2 |
| SubjectRow breakpoint roto, acciones móviles con texto, URL unidireccional, debounce, Correlativas oculta | W3 |
| Créditos: badge pendiente y skeleton de 2 columnas | W2, W3 |
| Carreras: bug inactivas, bloque plegable, card activa, explorar, vacíos | W4 |
| CarreraDetail hero, PlanViewer selector, Correlativas móvil, tabla fila clickeable / móvil, bleed | W5 |
| Admin: contadores, toolbar, tablas semánticas, badges, vacíos, filas créditos | W6 |
| Usuario/Materia detalle: breadcrumb, menú acciones, confirmación reactivar, col-span-2 | W7 |
| Edición y modales: contenedor, acciones sticky, dirty confirm, foco, grid modal | W7 |
| Planificación: progreso secundaria, resumen 4 métricas, deshacer | W8 |
| Trayectoria: alineación año/cuatrimestre, código muerto | W8 |
| Doc/AGENTS contradictorios | W9 |

---

## 5. Verificación por lote

Después de cada workstream o lote:

```bash
cd frontend
npm run lint
npm run build
```

Búsquedas de control sugeridas (desde la raíz):

```bash
grep -R "accent-cyan\|text-\[11px\]\|text-slate-\|bg-slate-\|text-white\|rounded-xl\|animate-fade-in\|opacity-0" frontend/src frontend/tailwind.config.ts
grep -R "autoFocus" frontend/src/components/auth
```

Criterios estáticos:

- [x] `accent-cyan` eliminado de tema y usos. ✅ `git grep` sin coincidencias (2026-12-30).
- [x] Sin `text-[10px]`/`text-[11px]`. ✅ `Tabs.tsx` migrado a `text-xs`; sin coincidencias en `frontend/src` (2026-12-30).
- [x] Sin clases de paleta Tailwind por defecto en `frontend/src` (salvo constante centralizada justificada). ✅ Sin `text-slate-`/`bg-slate-`/`text-white` (2026-12-30).
- [x] Sin `rounded-xl` residual en `ErrorBoundary`/`EmptyState`. ✅ Sin coincidencias (2026-12-30).
- [x] Todos los controles interactivos con foco visible de 2 px y offset. ✅ Verificado en QA manual y revisión de componentes (2026-12-30).
- [x] Sin botones icon-only sin `aria-label`/`title` ni sin área táctil. ✅ Verificado en QA manual (2026-12-30).
- [x] Sin componentes importados sin uso / código muerto detectado. ✅ `PlanificacionTabs.tsx` y `LeyendaHorarios` eliminados en W8; `obtenerColorPromedio` sin coincidencias.

---

## 6. Orden de ejecución recomendado

| Lote | Contenido | Depende de | Entregable |
|---|---|---|---|
| 1 | W1 + W2 (base transversal, tokens/foco, componentes compartidos, Auth, Tabs, skeletons) | Decisiones §2 cerradas | Base visual y accesible consistente |
| 2 | W4 + W3 + W8 (Carreras, Progreso/Créditos, Planificación/Trayectoria) | Lote 1 | Páginas núcleo y bugs funcionales corregidos |
| 3 | W5 + W6 + W7 (CarreraDetail/PlanViewer, Admin, detalles/edición/modales) | Lote 1 y W4/W8 según solapamiento | F4/F5 cerrado |
| 4 | W9 + QA §7 | Lotes 1–3 | Documentación coherente y evidencia de QA |

Se pueden paralelizar los workstreams del Lote 2 y 3 si no comparten archivos (evitar tocar a la vez `PlanViewer`/`PlanEstudiosTabla` desde W5 y W8).

---

## 7. QA final y criterios de cierre

### 7.1 Automático

- [x] `cd frontend && npm run lint` sin warnings/errores. ✅ 2026-12-30.
- [x] `cd frontend && npm run build` OK. ✅ 2026-12-30.
- [x] Búsquedas de control de §5 sin resultados no justificados. ✅ 2026-12-30; `opacity-0` restante es solo estado funcional (checkbox sr-only, acordeones/plegables y acción hover de chip).
- [x] Revisar que no haya errores de consola en las rutas principales. ✅ QA manual de usuario confirmado sin errores reportados (2026-12-30).

### 7.2 Manual en navegador (obligatorio para marcar el cierre)

> **Evidencia (2026-12-30):** QA manual cross-viewport validado y confirmado por el usuario («está todo correcto») en 360, 640, 1024 y 1440 px, incluyendo zoom 200 %, táctil, contraste, teclado, lectores de pantalla y flujos de regresión.

- [x] **Viewports:** 360 px, 640 px, 1024 px, 1440 px. En cada página principal (`/`, `/login`, `/registro`, `/progreso`, `/creditos`, `/carreras`, `/carreras/:id`, `/planificaciones`, `/planificacion/:id`, `/trayectoria/:id`, `/planificacion/:id/progreso`, `/admin`, `/admin/usuarios/:id`, `/admin/materias/:id`, edición de carrera/materia, 404):
  - [x] Sin scroll horizontal del documento a 360 px (`document.documentElement.scrollWidth <= window.innerWidth`); solo scroll interno en mapa/calendario.
  - [x] Sin solapamientos ni textos cortados con zoom de texto 200 %.
  - [x] Objetivos táctiles ≥44 px en móvil; acciones visibles y alcanzables.
- [x] **Contraste AA:** verificar visualmente o con herramienta (4,5:1 texto normal, 3:1 texto grande/iconos) en tokens y estados.
- [x] **Teclado:** recorrido completo por sidebar, tabs, `SegmentedControl` (flechas), `DropdownMenu` (flechas/Enter/Escape y cierre por clic externo), modales (focus trap, Escape, restauración de foco, scroll bloqueado/restaurado), calendario y tablas; orden de tabulación lógico; foco visible en todos.
- [x] **Lectores de pantalla:** nombres accesibles en icon-only, checkbox de créditos con rol/aria y nombre, `ProgressBar` con `aria-label`, tablas con descripción `sr-only`, Snackbar `aria-live`.
- [x] **Movimiento:** `prefers-reduced-motion` respetado; gráficos animan una vez por sesión; sin animaciones largas.
- [x] **Flujos de regresión:**
  - [x] Login/registro con foco inicial y navegación `Link` sin recarga.
  - [x] Dashboard: «Podés cursar ahora», dos cards de créditos, acordeones cerrados al cargar, «Mis carreras» solo con >1.
  - [x] Progreso: resumen-filtro sincronizado con URL (incluido atrás/adelante), limpiar filtros, todas las vistas incluidas Correlativas en móvil.
  - [x] Créditos: marcar/desmarcar actividades, requisitos inline, persistencia de orden de categorías, plegables.
  - [x] Carreras: activas con «Continuar progreso», desinscriptas en bloque plegable (probar desinscribir y ver el bloque), explorar con búsqueda local, estados vacíos con CTA.
  - [x] Detalle de carrera: inscribirse, desinscribirse y eliminar definitivamente desde menú con confirmación; plan tabla/árbol/correlativas; fila completa clickeable; móvil.
  - [x] Planificación: agregar/quitar materias, conflicto/ carga, guardar sticky, excepción, eliminar período con aviso de cadena, «Ver progreso del plan» solo con trayectoria.
  - [x] Trayectoria: árbol completo/ramas, zoom 50–200 %, pan, móvil vertical, todos los períodos/materias.
  - [x] Admin: CRUD carreras/materias, plan, créditos, usuarios; búsqueda/filtros/paginación; acciones destructivas en menú; confirmaciones; modales no cierran con cambios sin confirmar.
  - [x] 404 dentro del shell autenticado con dos acciones.
- [x] **Accesibilidad semántica:** encabezados jerárquicos (h1 único por página, h2/h3 coherentes), `nav aria-label="Migas de pan"` en breadcrumbs, `aria-current` en sidebar.

### 7.3 Criterio de cierre global

El plan puede darse por cerrado cuando **todas** las casillas de §3, §5 y §7.2 estén marcadas con evidencia (fecha, viewport y resultado), `npm run lint` y `npm run build` pasen, y `docs/implementaciones/rediseno-ui-ux-por-pagina.md` + `AGENTS.md` describan el estado real sin contradicciones.

**Cierre (2026-12-30):** cumplido. §3, §5, §7.1 y §7.2 completos con evidencia; `npm run lint` y `npm run build` OK; `rediseno-ui-ux-por-pagina.md` y `AGENTS.md` actualizados al estado final W1–W9 con QA validado.

---

## 8. Fuera de alcance / notas

- No se agrega `RolesGuard` ni permisos por rol en backend; el ítem Admin sigue visible separado visualmente hasta que exista backend.
- No se agregan módulos funcionales nuevos ni cambios de modelo de datos.
- `Sidebar` no se separa en componente propio: el doc de referencia ubica el shell en `MainLayout.tsx`; no es un requisito de diseño.
- `ProgresoGrid` no existe como componente: es el nombre usado en el diagnóstico/descripción; las implementaciones reales son `ProgresoTable`/`ProgresoTree`.
- La ausencia de `TrayectoriasPage` es intencional: `/trayectorias` redirige a `/planificaciones?modo=trayectorias`.
- Las observaciones de «no verificable» de la auditoría (360 px, contraste real, zoom 200 %, teclado/táctil, build/lint) se cierran en §7, no con revisión estática.
