# Animaciones UI con Motion

> **Estado:** Implementada (Tasks 1–12 completas; `npm run lint` y `npm run build` OK; QA manual de la sección 6 pendiente de validación del usuario).
> **Objetivo:** incorporar animaciones de retroalimentación con `motion` en todas las páginas del frontend para las diez situaciones de interacción definidas, manteniendo accesibilidad, rendimiento y la estética sobria del rediseño «expediente académico vivo».

## 1. Alcance

Las animaciones cubren diez situaciones en toda la aplicación:

1. **Carga de datos**: skeleton → contenido y contenido ya cacheado, con stagger de secciones principales.
2. **Filtros y búsquedas**: re-animación de resultados al cambiar filtros o término de búsqueda.
3. **Cambios de tab**: indicador/píldora activa y transición del panel.
4. **Menús desplegables**: `DropdownMenu`, `Select` y `CarreraSelector`.
5. **Checkboxes**: marca y desmarca en todos los checkboxes de la app.
6. **Gráficos del Dashboard**: animación en cada montaje y al cambiar los datos.
7. **Entrada de Snackbar**.
8. **Salida de Snackbar** (auto-cierre, cierre manual y acción).
9. **Colapso/expansión de árboles y sidebar**: `Accordion`, árboles de plan/progreso y navegación lateral.
10. **Errores de campos de formulario**: mensaje, borde y sacudón al aparecer.

También se animan `Modal` (apertura/cierre), la transición de ruta al montar contenido nuevo y el drawer móvil. `TrayectoriaPage`/`ArbolTrayectoria` no cambian: su lienzo pan/zoom queda intacto.

## 2. Decisiones de diseño

| # | Decisión |
|---|---|
| D1 | Usar la librería `motion` (`motion@^15.0.4`, compatible con React 19) importando desde `motion/react`. |
| D2 | Centralizar tokens y primitivas para aplicar las animaciones en todas las páginas sin duplicar lógica por pantalla. |
| D3 | Estilo expresivo pero sobrio: fade + desplazamientos cortos (4–10 px), duraciones 240–500 ms con easing suave, springs suaves sin rebotes bruscos, stagger de 60 ms. |
| D4 | La animación de carga se reproduce en cada montaje/navegación aunque los datos vengan de caché; skeleton → contenido se anima al resolver la carga. |
| D5 | En filtros solo hay animación de entrada con fade/rise (~240 ms); no se animan ítems salientes ni reacomodos de layout. |
| D6 | Tabs y `SegmentedControl` animan el indicador/píldora activa y la transición del panel. |
| D7 | `DropdownMenu`, `Select`, `CarreraSelector` y `Modal` tienen apertura y cierre animados. |
| D8 | Todos los checkboxes animan la marca al marcar/desmarcar; los deshabilitados no animan. |
| D9 | Los gráficos animan en cada montaje y cuando cambian los datos; se elimina la restricción de una sola animación por sesión (`sessionStorage`). No se agregan refetchs ni queries nuevas. |
| D10 | El Snackbar anima entrada y salida conservando `aria-live`, roles y acciones. |
| D11 | Todos los plegables usan `Accordion` o heredan su animación; el sidebar de escritorio y el drawer móvil se animan con etiquetas que no saltan. |
| D12 | Los errores de formulario animan mensaje, borde rojo y un sacudón horizontal (~6 px, ~260 ms) al aparecer el error, incluido el campo enfocado, y el sacudón se repite en cada nuevo envío del formulario aunque el error ya esté visible; no se sacude mientras se escribe. |
| D13 | La transición de ruta es un fade/rise corto al montar el contenido; no hay animación de salida que demore la navegación. |
| D14 | Por decisión explícita del usuario (2026-12-30), la app no sigue `prefers-reduced-motion`: usa `MotionConfig reducedMotion="never"`, sin chequeos de reduced motion en componentes ni regla CSS global que anule transiciones. Las animaciones se ven aunque Windows tenga desactivados los «Efectos de animación» (`ClientAreaAnimation = False`). |
| D15 | No se agrega infraestructura de tests (Vitest/Testing Library). La verificación es `npm run lint`, `npm run build` y QA manual guiada. |

## 3. Arquitectura

### 3.1 Configuración global

- `frontend/src/App.tsx`: envolver el contenido de la aplicación con `<MotionConfig reducedMotion="never">` para que las animaciones de `motion` se reproduzcan siempre, sin depender de `prefers-reduced-motion` del sistema.
- `frontend/src/index.css`: se eliminó la regla global `@media (prefers-reduced-motion: reduce)` para que también se vean las transiciones CSS.
- `frontend/src/hooks/usePrefersReducedMotion.ts`: eliminado (ya no se usa).
- `Skeleton` y los skeletons de `Charts` usan `animate-pulse` (sin prefijo `motion-safe:`).
- Dependencia nueva: `motion@^15.0.4` en `frontend/package.json`.

### 3.2 Tokens

En `frontend/src/lib/motion.ts`:

```ts
export const MOTION_DURATION = { fast: 0.24, base: 0.38, exit: 0.24, slow: 0.5 } as const;
export const MOTION_EASE = [0.22, 0.61, 0.36, 1] as const;
export const MOTION_SPRING = { type: 'spring', stiffness: 280, damping: 32, mass: 0.9 } as const;
```

- `pageVariants`: entrada de página (`opacity: 0, y: 10` → `opacity: 1, y: 0`) con `staggerChildren: 0.06` y `delayChildren: 0.03`.
- `sectionVariants`: entrada de sección (`opacity: 0, y: 8` → `opacity: 1, y: 0`).

### 3.3 Primitivas compartidas

En `frontend/src/components/motion/`:

| Componente | Uso |
|---|---|
| `PageReveal` | Envuelve el retorno no-skeleton de cada página; dispara el fade/rise y el stagger de sus `RevealSection`. Se remonta al pasar de skeleton a contenido, por lo que anima también con datos en caché. |
| `RevealSection` | Bloque de primer nivel dentro de `PageReveal`; hereda la animación y el stagger por variantes. No debe quedar dentro de un `motion` con `animate` explícito (`FilterReveal`/`ViewTransition`) porque pierde la propagación. |
| `FilterReveal` | Re-anima resultados ante cambios de `triggerKey` con `useAnimationControls`, sin remontar children (preserva foco, estado de árboles y acordeones). |
| `ViewTransition` | Transición direccional entre vistas/tabs con `AnimatePresence mode="wait"` e `initial={false}`; recibe `viewKey` y un `order` opcional para decidir la dirección. |

### 3.4 Patrón de carga por página

- El branch de `isLoading`/skeleton se mantiene sin envolver.
- Cada retorno posterior (contenido, error, vacío) se envuelve en `PageReveal` conservando las clases de layout.
- Los bloques principales de primer nivel se envuelven en `RevealSection`.
- `MainLayout` envuelve `<Outlet />` con un fade corto keyed por `location.pathname`; el rise lo aporta `PageReveal`, evitando duplicar desplazamientos. `AuthLayout` usa fade + rise porque sus páginas no tienen `PageReveal`.
- No hay animación de salida de ruta.

## 4. Detalle por componente y situación

### 4.1 Filtros y búsquedas

- `ProgresoPage`: `FilterReveal` envuelve el bloque de `ProgresoTree`/`ProgresoTable` con `triggerKey` de vista + búsqueda + filtro de estado. No se envuelve `MapaCorrelativas`.
- `CarrerasPage` (Explorar): `FilterReveal` en el grid de resultados o `EmptyState` de sin resultados.
- Admin (`TablaCarreras`, `TablaMaterias`, `TablaUsuarios`, `CreditosCatalogoCategoriasTab`, `CreditosCatalogoActividadesTab`): `FilterReveal` envuelve tabla/grupos + paginador; el `triggerKey` combina búsqueda debounced, filtros/orden, página y firma de IDs de las filas. El spinner y los errores quedan fuera.

### 4.2 Tabs y `SegmentedControl`

- `Tabs`: indicador inferior con `layoutId` único por instancia (`useId` a nivel de componente), animado con `MOTION_SPRING`; se conserva `role="tab"`, `aria-selected`, `tabIndex`, `aria-controls` y navegación por teclado.
- `SegmentedControl`: píldora activa con `layoutId` único y texto en capa superior; se conservan `aria-pressed`, teclado y `flex-wrap`.
- Paneles: `ViewTransition` envuelve el contenido condicional en `AdminPage`, `CarreraEditPage`, `CreditosCatalogoTabs`, `CarrerasPage`, `PlanViewer`, `ProgresoPage` y `PlanificacionesPage`, con `order` para la dirección. Se preserva el bleed de `MapaCorrelativas`.

### 4.3 Menús, Select y Modal

- `DropdownMenu`: `AnimatePresence` + `motion.div` para el menú (`opacity`, `y`, `scale`) con `transformOrigin` según alineación; se mantienen refs, navegación por teclado, `role="menu"` y restauración de foco.
- `Select`: listbox animado con `AnimatePresence`; chevron con rotación suave; se mantienen `combobox`/`listbox`, `aria-activedescendant`, teclado y cierre por Escape/clic externo.
- `Modal`: se elimina el `return null` temprano y se usa `AnimatePresence` dentro del portal; overlay con fade y diálogo con fade/scale/desplazamiento. Los `useEffect` de foco, Escape, focus trap y bloqueo de scroll deben tener guard `if (!isOpen) return;`. Durante la salida el overlay/diálogo quedan con `pointer-events-none`.
- `CarreraSelector`: mismo patrón en variante normal y colapsada, con distinto origen de transformación.

### 4.4 Checkboxes

- Nuevo componente `frontend/src/components/ui/Checkbox.tsx`: input real transparente superpuesto (accesible, con foco visible vía `peer`) + caja visual `motion.span` con tick SVG animado por `pathLength`. Controlado por prop `checked`; no usa estado local.
- Se reemplazan los checkboxes existentes en `ActividadCreditoRow`, `CreditosEditor` (dos) y `CreditosCatalogoCategoriasTab` (modal de restauración). Se conserva el área táctil de 44 px en actividades y los estados deshabilitados no animan.

### 4.5 Gráficos del Dashboard

- `useChartAnimation(key)` ya no usa `sessionStorage`: devuelve `true` en cada montaje y al cambiar la firma de datos, y pasa a `false` tras `CHART_ANIMATION_DURATION + 100` ms.
- `CHART_ANIMATION_DURATION` = 600 ms, `animationEasing="ease-out"`.
- `Charts.tsx` calcula una firma estable de datos (`JSON.stringify(data)`) y la incorpora al `key` del hook, de modo que la animación se repite al cambiar de carrera, al reabrir el acordeón o tras una mutación que renueve datos, sin agregar refetchs.

### 4.6 Snackbar

- `notification.store.ts`: las notificaciones tienen `exiting?: boolean`; `removeNotification` marca `exiting` y elimina la notificación tras `NOTIFICATION_EXIT_MS = 240` ms. El auto-cierre llama a `removeNotification` en lugar de filtrar de inmediato. Las firmas públicas y duraciones de auto-cierre no cambian.
- `Snackbar.tsx`: cada notificación es un `motion.div` con layout; anima entrada y, cuando `exiting`, sale deslizándose y desvaneciéndose. Durante la salida el ítem tiene `pointer-events-none`. Se conservan `aria-live`, roles y posicionamiento `aboveStickyBar`.

### 4.7 Acordeones, árboles y sidebar

- `Accordion`: el contenido permanece montado y anima `height` (`0` ↔ `auto`) y `opacity` con `MOTION_DURATION.slow`/`MOTION_EASE`; el chevron rota con spring. Se conservan `aria-expanded`, `aria-controls`, `aria-hidden` e `inert`. `PlanEstudiosTree` y `ProgresoTree` heredan la animación, incluidos «Expandir todo»/«Contraer todo».
- Sidebar de escritorio: `motion.aside` anima ancho (80 ↔ 224 px) con tween de 500 ms y la misma curva que el margen del `<main>` (`cubic-bezier(0.22, 0.61, 0.36, 1)`), para que queden sincronizados. Las etiquetas usan `AnimatePresence` + `motion.span` (fade y ancho) para no saltar.
- Drawer móvil: `motion.aside` anima `x` (`-100%` ↔ `0`); overlay con `AnimatePresence` y fade. Se conserva el bloqueo de scroll, foco atrapado/restaurado y cierre por Escape.
- `TrayectoriaPage` y `ArbolTrayectoria` no se modifican.

### 4.8 Errores de formulario

- `FieldError`: `AnimatePresence initial={false}` con `motion.p` (`opacity`, `y`, `height`) y `role="alert"`; acepta `className` y mantiene el `id` usado por `aria-describedby`.
- `useFieldErrorShake(error, controlRef)`: dispara `{ x: [0, -6, 6, -5, 3, 0] }` durante 260 ms cuando el error pasa de ausente a presente (sin excluir el campo enfocado), y al limpiar el error hace `stop()` y vuelve `x` a 0. Además escucha el evento `submit` del `<form>` que contiene al control (`controlRef.current?.closest('form')`): si el campo ya tiene error, vuelve a disparar el sacudón en cada envío. El borde rojo se transiciona por las clases de error existentes.
- Se integra en `Input`, `PasswordInput`, `Select` y en el campo nota de `EditarProgresoModal` (sus campos se envuelven en un `<form>` para que «Guardar» dispare `submit`). Los campos con error sacuden al aparecer y en cada reintento de envío; no sacuden mientras se escribe con un error ya visible.

## 5. Archivos principales

- **Nuevos:** `frontend/src/lib/motion.ts`, `frontend/src/components/motion/{PageReveal,RevealSection,FilterReveal,ViewTransition}.tsx`, `frontend/src/components/ui/{Checkbox,FieldError}.tsx`, `frontend/src/hooks/useFieldErrorShake.ts`.
- **Modificados:** `frontend/package.json`, `frontend/src/App.tsx`, layouts (`MainLayout`, `AuthLayout`), páginas (`DashboardPage`, `CarrerasPage`, `CarreraDetailPage`, `ProgresoPage`, `CreditosPage`, `PlanificacionesPage`, `PlanificacionPage`, `ProgresoPlanificacionPage`, `TrayectoriaPage`, `AdminPage`, `CarreraEditPage`, `MateriaDetailPage`, `MateriaEditPage`, `UsuarioDetailPage`, `NotFoundPage`), componentes UI (`Tabs`, `SegmentedControl`, `DropdownMenu`, `Select`, `Modal`, `Accordion`, `Snackbar`, `Input`, `PasswordInput`), componentes de admin/progreso/carrera/créditos/dashboard detallados en el plan, `useChartAnimation.ts`, `notification.store.ts` y `Charts.tsx`.

## 6. Verificación

Desde `frontend/`:

```bash
npm run lint
npm run build
```

No hay tests automatizados nuevos (decisión D15).

### Checklist manual

1. **Carga de datos**: skeleton → contenido y contenido cacheado animan en Dashboard, Carreras, Progreso, Créditos, Planificación, Trayectoria, Admin y páginas de detalle/edición; sin layout shift ni scroll horizontal en 360/425/1440 px.
2. **Filtros**: en Progreso, Carreras y Admin la lista hace fade/rise al buscar/filtrar/cambiar página, sin perder foco del buscador ni el estado de acordeones abiertos; el spinner no anima falsamente.
3. **Tabs/SegmentedControl**: indicador y píldora se deslizan y el panel transiciona en todas las tabs y vistas; teclado y `aria-selected`/`aria-pressed` correctos; `MapaCorrelativas` conserva bleed y scroll móvil.
4. **Menús/Select/Modal**: apertura y cierre animados con clic y teclado; foco restaurado, Escape cierra, scroll bloqueado/restaurado y no se tabula a contenido saliente.
5. **Checkboxes**: `/creditos` (incluidos deshabilitados), `CreditosEditor` y restauración de categoría animan al marcar/desmarcar; foco visible y área táctil de 44 px en actividades.
6. **Gráficos**: animan al abrir «Avance por año»/«Análisis», al cambiar de carrera y al volver a Dashboard; sin refetch extra en Network; con datos sin cambios no se re-animan solos.
7. **Snackbar**: entrada animada al aparecer y salida animada por auto-cierre, cierre o acción; «Deshacer» ejecuta la acción antes de salir y no bloquea clics.
8. **Árboles/sidebar**: acordeones, `PlanEstudiosTree`, `ProgresoTree`, «Expandir todo»/«Contraer todo» y sidebar escritorio/móvil animan; etiquetas no saltan; `TrayectoriaPage` queda igual.
9. **Errores de formulario**: en Login/Registro y formularios de Admin, Carreras, Materias, Usuarios, Créditos, `InscribirCarreraModal` y `EditarProgresoModal`, el mensaje aparece con fade/slide, el campo sacude al aparecer el error (incluido el enfocado) y vuelve a sacudir en cada envío aunque el error ya esté visible; al corregir deja de sacudir; `aria-invalid`/`aria-describedby` correctos.
10. **Reduced motion del sistema**: con `prefers-reduced-motion: reduce` (DevTools → Rendering o Windows sin «Efectos de animación») las animaciones igual se reproducen: shake y despliegue del error, gráficos, pulses y transiciones CSS; la app no depende de esa preferencia.

## 7. Tareas de implementación (12)

Cada tarea cierra con `cd frontend && npm run lint && npm run build` (más QA manual donde aplica) y su commit. El detalle paso a paso completo está en [animaciones-ui-motion-paso-a-paso.md](./animaciones-ui-motion-paso-a-paso.md); este es el desglose para seguimiento.

- [x] **Task 1 — Base de Motion y primitivas compartidas**
  - Instalar `motion@^15.0.4` en `frontend/package.json` y lockfile.
  - Crear `frontend/src/lib/motion.ts` (duraciones, easings, spring, variantes).
  - Crear `frontend/src/components/motion/{PageReveal,RevealSection,FilterReveal,ViewTransition}.tsx`.
  - Envolver la app con `<MotionConfig reducedMotion="never">` en `App.tsx` (decisión D14 actualizada: animaciones siempre visibles).

- [x] **Task 2 — Transición de ruta y carga del Dashboard**
  - `MainLayout`: fade del `<Outlet />` keyed por `location.pathname` (sin `AnimatePresence` de salida).
  - `AuthLayout`: fade + rise del `<Outlet />` keyed por ruta.
  - `DashboardPage`: `PageReveal` en retornos no-skeleton y `RevealSection` en bloques principales (grid, franja, acordeones, «Mis carreras»).

- [x] **Task 3 — Carga animada en todas las páginas restantes**
  - `CarrerasPage`, `CarreraDetailPage`, `ProgresoPage`, `CreditosPage`, `PlanificacionesPage`, `PlanificacionPage`, `ProgresoPlanificacionPage`, `TrayectoriaPage`, `AdminPage`, `CarreraEditPage`, `MateriaDetailPage`, `MateriaEditPage`, `UsuarioDetailPage`, `NotFoundPage`.
  - Mantener el branch de skeleton sin envolver; envolver retornos posteriores en `PageReveal`; secciones principales en `RevealSection` (sin anidarlas dentro de `FilterReveal`/`ViewTransition`).

- [x] **Task 4 — Animación de filtros y resultados**
  - `FilterReveal` en `ProgresoPage` (árbol/tabla), `CarrerasPage` (Explorar) y tablas de admin (`TablaCarreras`, `TablaMaterias`, `TablaUsuarios`, `CreditosCatalogoCategoriasTab`, `CreditosCatalogoActividadesTab`).
  - `triggerKey` con búsqueda debounced, filtros/orden/página y firma de IDs; no remontar children ni envolver spinners/errores.

- [x] **Task 5 — Tabs, SegmentedControl y transición de paneles**
  - Indicador con `layoutId` en `Tabs` y píldora con `layoutId` en `SegmentedControl` (`useId` a nivel de componente).
  - `ViewTransition` en `AdminPage`, `CarreraEditPage`, `CreditosCatalogoTabs`, `CarrerasPage`, `PlanViewer`, `ProgresoPage` y `PlanificacionesPage`.

- [x] **Task 6 — Dropdowns, Select y Modal**
  - `AnimatePresence` + `motion` en `DropdownMenu`, `Select`, `CarreraSelector` (normal/colapsado) y `Modal`/`ConfirmDialog`.
  - `Modal` sin `return null` temprano, guards `if (!isOpen) return;` en efectos y `pointer-events-none` durante el exit.

- [x] **Task 7 — Checkboxes animados en toda la app**
  - Crear `frontend/src/components/ui/Checkbox.tsx` con tick SVG animado (`pathLength`), input real accesible y `whileTap`.
  - Reemplazar checkboxes en `ActividadCreditoRow`, `CreditosEditor` (2) y `CreditosCatalogoCategoriasTab`; conservar 44 px y estados deshabilitados sin animación.

- [x] **Task 8 — Gráficos del Dashboard siempre animados**
  - `useChartAnimation`: quitar `sessionStorage`, duración 600 ms y animar en cada montaje/cambio de `key` (sin condicionar por reduced motion).
  - `Charts.tsx`: `key` del hook con firma `JSON.stringify(data)` para los tres gráficos; sin refetch adicional.

- [x] **Task 9 — Snackbar con entrada y salida animadas**
  - `notification.store.ts`: flag `exiting`, salida de 160 ms y auto-cierre vía `removeNotification`.
  - `Snackbar.tsx`: `motion.div` con layout, entrada y salida, `pointer-events-none` al salir; conservar `aria-live` y roles.

- [x] **Task 10 — Acordeones, árboles y sidebar**
  - `Accordion`: `height` `auto`/`0` + opacidad con `motion.div` y chevron con spring; `PlanEstudiosTree`/`ProgresoTree` heredan.
  - `MainLayout`: `motion.aside` de escritorio con ancho 80/224 sincronizado con margen del main, etiquetas con `AnimatePresence`; drawer móvil con slide y overlay animado.
  - No modificar `TrayectoriaPage`/`ArbolTrayectoria`.

- [x] **Task 11 — Errores de formulario animados**
  - Crear `FieldError.tsx` y `useFieldErrorShake.ts`.
  - Integrar en `Input`, `PasswordInput`, `Select` y campo nota de `EditarProgresoModal`: fade/slide del mensaje, borde rojo y sacudón de ~6 px/260 ms al aparecer el error y en cada envío posterior con el error presente (incluido el campo enfocado).

- [x] **Task 12 — Documentación y QA final**
  - Crear `docs/implementaciones/animaciones-ui-motion.md` (este documento).
  - Agregar fila en la tabla de documentación de `AGENTS.md` y actualizar el estado del proyecto.
  - Ejecutar `npm run lint` + `npm run build` y la checklist manual de la sección 6.
