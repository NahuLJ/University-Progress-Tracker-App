# Animaciones UI con Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Agregar animaciones de retroalimentación con `motion` en todas las páginas y componentes compartidos: carga de datos, filtros, tabs, menús, checkboxes, gráficos, snackbar, acordeones/árboles, sidebar y errores de formulario.

**Architecture:** `motion` (React) centraliza tokens y primitivas de animación (`PageReveal`, `RevealSection`, `FilterReveal`, `ViewTransition`). Los componentes compartidos (`Tabs`, `SegmentedControl`, `DropdownMenu`, `Select`, `Modal`, `Checkbox`, `Accordion`, `Snackbar`, `Input`, etc.) concentran las animaciones para cubrir todas las pantallas sin duplicar lógica. No se respeta `prefers-reduced-motion` (decisión D14 actualizada 2026-12-30: animaciones siempre visibles) y no se agregan refetchs ni tests automatizados.

**Tech Stack:** React 19, Vite 8, TypeScript 6, Tailwind CSS 3.4, `motion@^15.0.4`, Zustand 5, React Query 5, Recharts 3, oxlint.

**Spec:** Requisitos acordados en la conversación de planificación (2026-12-30) y decisiones D1–D15 resumidas en este documento. No hay spec separado.

## Decisiones acordadas

- **D1:** Usar `motion` (`motion@^15.0.4`, compatible con React 19).
- **D2:** Aplicar en todas las páginas mediante componentes compartidos.
- **D3:** Estilo expresivo pero sobrio: fade + desplazamiento corto (3–8 px), duraciones 140–320 ms, springs suaves sin rebotes bruscos, stagger de 30–40 ms.
- **D4:** Animación de carga siempre en cada montaje/navegación, aunque los datos vengan de caché; skeleton → contenido animado tras la carga real.
- **D5:** Filtros: solo entrada con fade/rise corto (~140 ms) al cambiar resultados; no animar ítems salientes ni reacomodos complejos.
- **D6:** Tabs y `SegmentedControl`: animar indicador/píldora activa y transición del panel.
- **D7:** Dropdowns: `DropdownMenu`, `Select`, `CarreraSelector` y `Modal` con apertura y cierre animados.
- **D8:** Checkboxes: todos los de la app, con marca que se dibuja y escala/feedback al marcar y desmarcar.
- **D9:** Gráficos: animar en cada montaje y cuando cambian los datos; eliminar la regla de una sola vez por sesión. No provocar refetch adicional.
- **D10:** Snackbar: animación de entrada y de salida; conservar `aria-live`, roles y acciones.
- **D11:** Árboles y sidebar: todos los plegables (`Accordion`, `PlanEstudiosTree`, `ProgresoTree`, años/cuatrimestres y «Expandir todo»/«Contraer todo») más sidebar de escritorio y drawer móvil. `TrayectoriaPage`/`ArbolTrayectoria` no cambian (no tienen colapso; su lienzo pan/zoom queda igual).
- **D12:** Errores de formulario: mensaje con fade/slide, borde rojo animado y sacudón horizontal corto al aparecer por envío/blur; no sacudir mientras se escribe. Aplicar a `Input`, `PasswordInput`, `Select` y al campo nota de `EditarProgresoModal`.
- **D13:** Transición de ruta: fade/rise corto al montar el contenido de cada página al navegar, sin animación de salida que demore la navegación.
- **D14:** Ignorar `prefers-reduced-motion`: la app usa `<MotionConfig reducedMotion="never">`, sin chequeos en hooks ni regla CSS global, para que las animaciones se vean siempre aunque Windows tenga desactivados los efectos de animación (decisión actualizada 2026-12-30).
- **D15:** No agregar tests automatizados ni framework de tests. Verificación: `npm run lint`, `npm run build` y checklist manual por tarea.

## Global Constraints

- Sin tests nuevos ni configuración de Vitest/Testing Library.
- No agregar dependencias además de `motion@^15.0.4`.
- No cambiar contratos de API, queries ni lógica de negocio; no forzar refetch de estadísticas/gráficos.
- Conservar accesibilidad existente: `aria-expanded`, `aria-controls`, `aria-hidden`, `inert`, focus trap de `Modal`, restauración de foco, bloqueo de scroll, roles `menu`/`listbox`/`dialog`/`alert`.
- Preservar tamaños táctiles actuales (44 px en checkboxes de actividades y controles móviles) y no romper layouts móviles ni `LayoutBleed`.
- Textos y comentarios existentes se mantienen; los nuevos comentarios van en español y solo donde aporten.
- Comandos de verificación frontend (desde `frontend/`): `npm run lint` y `npm run build`.

## Review Focus

1. **Foco y scroll durante salidas animadas** (`Modal`, `DropdownMenu`, `Snackbar`, drawer): el foco vuelve al disparador, no queda contenido interactivo fantasma durante el exit y el scroll se restaura una sola vez.
2. **Reduced motion del sistema**: la app ignora `prefers-reduced-motion`; incluso con la preferencia activada las animaciones (transforms, sacudones, gráficos) se reproducen y el contenido, modales y listas siguen operativos.
3. **Filtros que remontan listas**: la animación de resultados no debe remontar árboles/inputs ni perder foco del buscador o el estado de acordeones abiertos (`ProgresoTree`, `PlanEstudiosTree`, tablas).
4. **Layout/overflow**: sidebar animado, acordeones con altura automática, paneles de tabs y `MapaCorrelativas` con bleed no deben generar scroll horizontal ni saltos de layout en 360/425/1440 px.
5. **Sin refetch extra y replay correcto**: los gráficos animan al montar o cuando cambian sus datos, no por un refetch silencioso ni por abrir/cerrar un acordeón que no remonta datos; las páginas con caché sí animan en cada montaje.

---

### Task 1: Base de Motion y primitivas compartidas

**Files:**
- Modify: `frontend/package.json`, `frontend/package-lock.json`
- Create: `frontend/src/lib/motion.ts`
- Create: `frontend/src/components/motion/PageReveal.tsx`
- Create: `frontend/src/components/motion/RevealSection.tsx`
- Create: `frontend/src/components/motion/FilterReveal.tsx`
- Create: `frontend/src/components/motion/ViewTransition.tsx`
- Modify: `frontend/src/App.tsx`

**Interfaces:**
- Consumes: nada.
- Produces: constantes `MOTION_DURATION`, `MOTION_EASE`, `MOTION_SPRING`, `pageVariants`, `sectionVariants`; componentes `PageReveal`, `RevealSection`, `FilterReveal`, `ViewTransition` con las firmas exactas de abajo.

- [x] **Step 1: Instalar `motion`**

Run: `cd frontend && npm install motion@^15.0.4`
Expected: `package.json` incluye `"motion": "^15.0.4"` y el lockfile se actualiza. Importar siempre desde `motion/react`.

- [x] **Step 2: Crear `frontend/src/lib/motion.ts`**

Valores exactos:
```ts
export const MOTION_DURATION = { fast: 0.14, base: 0.22, exit: 0.16, slow: 0.3 } as const;
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;
export const MOTION_SPRING = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 } as const;
```
`pageVariants`: `hidden: { opacity: 0, y: 8 }`; `visible: { opacity: 1, y: 0, transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE, staggerChildren: 0.04, delayChildren: 0.02 } }`.
`sectionVariants`: `hidden: { opacity: 0, y: 6 }`; `visible: { opacity: 1, y: 0, transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE } }`.
Exportar con tipos `Variants` de `motion/react`.

- [x] **Step 3: Crear las cuatro primitivas**

Firmas exactas:
```tsx
import type { ReactElement, ReactNode, Key } from 'react';

// PageReveal.tsx
export function PageReveal({ children, className }: { children: ReactNode; className?: string }): ReactElement;
// motion.div variants={pageVariants} initial="hidden" animate="visible" className={className}

// RevealSection.tsx
export function RevealSection({ children, className }: { children: ReactNode; className?: string }): ReactElement;
// motion.div variants={sectionVariants} className={className}

// FilterReveal.tsx
export function FilterReveal({ children, className, triggerKey }: { children: ReactNode; className?: string; triggerKey: Key }): ReactElement;
// Usa useAnimationControls. En cada cambio de triggerKey inicia
// { opacity: [0, 1], y: [5, 0] } con MOTION_DURATION.fast y MOTION_EASE.
// NO cambia la key de React ni remonta children (preserva foco/estado).
// No consulta reduced motion: siempre anima.

// ViewTransition.tsx
export function ViewTransition({ children, viewKey, order, className }: { children: ReactNode; viewKey: string; order?: readonly string[]; className?: string }): ReactElement;
// AnimatePresence mode="wait" initial={false}; motion.div key={viewKey}.
// Si order incluye ambos keys, calcula dirección con índices: siguiente +1, anterior -1.
// hidden: { opacity: 0, x: 6 * direction }; visible: { opacity: 1, x: 0 };
// exit: { opacity: 0, x: -4 * direction }; transiciones MOTION_DURATION.fast/base, ease MOTION_EASE.
```
`ViewTransition` debe aceptar un solo hijo; `initial={false}` evita duplicar la animación de carga de página.

- [x] **Step 4: Envolver la app con `MotionConfig`**

En `App.tsx`, importar `MotionConfig` de `motion/react` y envolver el contenido de `QueryClientProvider` (dentro de `ErrorBoundary`/`AuthProvider`) con `<MotionConfig reducedMotion="never">...</MotionConfig>`.

- [x] **Step 5: Verificar**

Run: `cd frontend && npm run lint && npm run build`
Expected: ambos comandos terminan sin errores ni warnings de oxlint.

- [x] **Step 6: Commit**

```bash
git add frontend/package.json frontend/package-lock.json frontend/src/lib/motion.ts frontend/src/components/motion frontend/src/App.tsx
git commit -m "feat(frontend): add motion foundation and reveal primitives"
```

---

### Task 2: Transiciones de ruta y carga del Dashboard

**Files:**
- Modify: `frontend/src/layouts/MainLayout.tsx`
- Modify: `frontend/src/layouts/AuthLayout.tsx`
- Modify: `frontend/src/pages/DashboardPage.tsx`

**Interfaces:**
- Consumes: `PageReveal`, `RevealSection`, `MOTION_DURATION`, `MOTION_EASE` (Task 1).
- Produces: patrón de montaje de página reutilizado por Tasks 3 y 10.

- [x] **Step 1: Transición de ruta en `MainLayout` y `AuthLayout`**

En `MainLayout`, dentro de `<main><PageContainer>...`, envolver `<Outlet />` con:
```tsx
<motion.div
    key={location.pathname}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.16, ease: MOTION_EASE }}
    className="min-w-0"
>
    <Outlet />
</motion.div>
```
Solo fade en el layout: el rise lo aporta `PageReveal` en cada página (Task 3), así no se suman dos desplazamientos al navegar a una página cacheada. Sin `AnimatePresence` de salida: la ruta nueva monta de inmediato. `location` ya existe en `MainLayout`. En `AuthLayout`, usar `useLocation()` y un wrapper con fade + rise (`initial={{ opacity: 0, y: 6 }}`, `animate={{ opacity: 1, y: 0 }}`, `duration: 0.18`), porque las páginas de auth no usan `PageReveal`. `AuthLayout` no tiene `layout bleed` ni que afectar focus.

- [x] **Step 2: Aplicar `PageReveal` + `RevealSection` en `DashboardPage`**

- Mantener `if (isLoading) return <EstadisticasSkeleton />;`.
- Envolver cada retorno no-skeleton (error, vacío y contenido cargado) en `<PageReveal className="space-y-6">` reemplazando el `<div className="space-y-6">` actual. El contenido cargado se monta al resolver la carga, por lo que anima también con datos en caché.
- Dentro del retorno principal, envolver con `RevealSection` los bloques de primer nivel: el grid principal de cards (el `div.grid` con «Podés cursar ahora» y créditos), la franja de métricas (`section[aria-label="Avance del plan"]`), cada `Accordion` («Avance por año» y «Análisis») y la sección «Mis carreras». Conservar las clases de layout (`lg:col-span-2`, `flex flex-col gap-5`, `space-y-6`) en los wrappers o en los hijos sin alterar la grilla.
- No tocar el `key` de los charts ni la lógica de `anioAbierto`/`analisisAbierto`; los gráficos se animan en Task 8.

- [x] **Step 3: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 4: QA manual**

Con backend/frontend dev: navegar entre Dashboard y otra página; el contenido entra con fade/rise y las secciones del Dashboard lo hacen escalonadas. Recargar Dashboard y comprobar que con caché/datos instantáneos la animación igual se reproduce. Con `prefers-reduced-motion: reduce` (DevTools → Rendering) la animación igual se reproduce y el contenido aparece visible.

- [x] **Step 5: Commit**

```bash
git add frontend/src/layouts/MainLayout.tsx frontend/src/layouts/AuthLayout.tsx frontend/src/pages/DashboardPage.tsx
git commit -m "feat(frontend): animate route changes and dashboard load"
```

---

### Task 3: Carga animada en todas las páginas restantes

**Files:**
- Modify: `frontend/src/components/carrera/CarrerasPage.tsx`
- Modify: `frontend/src/pages/CarreraDetailPage.tsx`
- Modify: `frontend/src/pages/ProgresoPage.tsx`
- Modify: `frontend/src/pages/CreditosPage.tsx`
- Modify: `frontend/src/pages/PlanificacionesPage.tsx`
- Modify: `frontend/src/pages/PlanificacionPage.tsx`
- Modify: `frontend/src/pages/ProgresoPlanificacionPage.tsx`
- Modify: `frontend/src/pages/TrayectoriaPage.tsx`
- Modify: `frontend/src/pages/AdminPage.tsx`
- Modify: `frontend/src/pages/CarreraEditPage.tsx`
- Modify: `frontend/src/pages/MateriaDetailPage.tsx`
- Modify: `frontend/src/pages/MateriaEditPage.tsx`
- Modify: `frontend/src/pages/UsuarioDetailPage.tsx`
- Modify: `frontend/src/pages/NotFoundPage.tsx`

**Interfaces:**
- Consumes: `PageReveal`, `RevealSection` (Task 1).
- Produces: todos los retornos no-skeleton envueltos en `PageReveal`; secciones principales en `RevealSection`.

- [x] **Step 1: Envolver retornos no-skeleton**

Regla por página: mantener exactamente el branch de `isLoading`/skeleton existente sin envolver; envolver cada retorno posterior (contenido, error, vacío) en `<PageReveal className="space-y-6">` (o el `space-y`/clase raíz que use la página). Si un retorno ya es un `<div className="space-y-6">`, reemplazar el tag por `PageReveal` conservando clases; si devuelve directamente un `QueryError`/`EmptyState`, envolverlo en `PageReveal`.

Aplicar en:
- `CarrerasPage`: retorno de error y retorno principal.
- `CarreraDetailPage`, `ProgresoPage`, `CreditosPage`, `PlanificacionesPage`, `PlanificacionPage`, `ProgresoPlanificacionPage`, `TrayectoriaPage`, `AdminPage`, `CarreraEditPage`, `MateriaDetailPage`, `MateriaEditPage`, `UsuarioDetailPage`: todos los retornos no-skeleton (incluidos errores/vacíos tempranos).
- `NotFoundPage`: envolver su contenido en `PageReveal`.

- [x] **Step 2: Stagger de secciones**

En las páginas con más de un bloque de primer nivel, envolver con `RevealSection` los bloques principales (no `PageHeader`): por ejemplo en `CarrerasPage` el `SegmentedControl`/contenido de tab; en `ProgresoPage` `ResumenProgreso`, la barra de filtros/vista y el bloque de resultados; en `CreditosPage` resumen y lista de categorías; en `PlanificacionesPage` el selector de modo y el bloque de cards/empty; en `PlanificacionPage` la barra de datos/resumen y el panel principal; en `AdminPage` el `Card` del panel activo (el `PageHeader` y `AdminTabs` pueden animarse con el root); en `CarreraEditPage` el `Card` de la tab activa; en las páginas de detalle/edición el bloque de contenido principal y secundario. Conservar `className` de layout en el wrapper (`space-y-*`, `min-w-0`, grid/flex) sin cambiar jerarquía visual.

**Importante:** `RevealSection` anima por propagación de variantes desde `PageReveal`; no debe quedar dentro de un `motion` con `animate` explícito (`ViewTransition`, `FilterReveal`) porque perdería la animación. Si un bloque se envuelve luego en esas primitivas (Tasks 4 y 5), el `RevealSection` va por fuera y `FilterReveal`/`ViewTransition` por dentro.

- [x] **Step 3: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 4: QA manual**

Entrar a cada página desde el sidebar y desde una recarga directa; verificar que skeleton → contenido y contenido con caché animan en cada visita, sin layout shift ni scroll horizontal en móvil 360/425 px. En `CarreraEditPage`, `MateriaEditPage` y `UsuarioDetailPage` confirmar que formularios y botones siguen operativos.

- [x] **Step 5: Commit**

```bash
git add frontend/src/components/carrera/CarrerasPage.tsx frontend/src/pages
git commit -m "feat(frontend): animate page content load across pages"
```

---

### Task 4: Animación de filtros y resultados

**Files:**
- Modify: `frontend/src/pages/ProgresoPage.tsx`
- Modify: `frontend/src/components/carrera/CarrerasPage.tsx`
- Modify: `frontend/src/components/admin/TablaCarreras.tsx`
- Modify: `frontend/src/components/admin/TablaMaterias.tsx`
- Modify: `frontend/src/components/admin/TablaUsuarios.tsx`
- Modify: `frontend/src/components/admin/CreditosCatalogoCategoriasTab.tsx`
- Modify: `frontend/src/components/admin/CreditosCatalogoActividadesTab.tsx`

**Interfaces:**
- Consumes: `FilterReveal` (Task 1).
- Produces: resultados de filtros/búsqueda se re-animan con fade/rise de 140 ms sin remontar children.

- [x] **Step 1: Aplicar `FilterReveal` a listas filtradas en cliente**

Envolver únicamente el contenedor de resultados (no el toolbar/buscador ni los controles) con `<FilterReveal triggerKey={...} className="...">`:
- `ProgresoPage`: envolver el bloque de vista activa no-correlativas (`ProgresoTree` / `ProgresoTable`) con `triggerKey={`${vista}|${busqueda.trim().toLowerCase()}|${filtroEstado}`}`. No envolver `MapaCorrelativas` (no usa búsqueda/filtro de estado). El estado de acordeones debe conservarse: verificar que `ProgresoTree` no se remonta al cambiar el texto.
- `CarrerasPage`: en la tab `Explorar`, envolver el bloque de resultados (grid de `CarreraCard` o el `EmptyState` de sin resultados) con `triggerKey={terminoBusqueda}`. No envolver la paginación «Ver más» ni el input de búsqueda.
- `CreditosCatalogoCategoriasTab` y `CreditosCatalogoActividadesTab`: usar `triggerKey` derivado de la búsqueda debounced + IDs/cantidad de filas renderizadas: categorías `${search}|${filas.map(f => f.categoriaCreditoId).join(',')}`; actividades `${search}|${grupos.flatMap(g => g.actividades.map(a => a.actividadCreditoId)).join(',')}` (adaptar al nombre real de la variable agrupada), para que la animación coincida con la nueva tabla/grupos y no con el spinner.

- [x] **Step 2: Aplicar `FilterReveal` a tablas administrativas con filtros de servidor**

En `TablaCarreras`, `TablaMaterias`, `TablaUsuarios`: el bloque que contiene `DataTable` + `Paginador` (cuando hay `data`) debe ir dentro de `FilterReveal`; `triggerKey` debe combinar búsqueda debounced, filtros/orden de la URL, página, límite y una firma de los IDs de `data.data`: `${search}|${searchParams.toString()}|${data.data.map(r => r.carreraId / r.materiaId / r.usuarioId).join(',')}` según la tabla. El spinner `isLoading` y el `QueryError` quedan fuera. No cambiar la paginación ni los parámetros de URL.

- [x] **Step 3: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 4: QA manual**

- En `ProgresoPage` escribir en el buscador (debounce 300 ms) y cambiar filtro de estado: la lista hace fade/rise, el foco del input permanece y los acordeones abiertos conservan su estado.
- En `CarrerasPage` → Explorar, buscar y limpiar: resultados y vacío animan.
- En Admin (Carreras/Materias/Usuarios/Créditos) buscar, ordenar, cambiar página y aplicar filtros: la tabla se re-anima con los nuevos datos; el spinner de carga no anima falsamente.

- [x] **Step 5: Commit**

```bash
git add frontend/src/pages/ProgresoPage.tsx frontend/src/components/carrera/CarrerasPage.tsx frontend/src/components/admin
git commit -m "feat(frontend): animate filtered results and lists"
```

---

### Task 5: Tabs, SegmentedControl y transición de paneles

**Files:**
- Modify: `frontend/src/components/ui/Tabs.tsx`
- Modify: `frontend/src/components/ui/SegmentedControl.tsx`
- Modify: `frontend/src/pages/AdminPage.tsx`
- Modify: `frontend/src/pages/CarreraEditPage.tsx`
- Modify: `frontend/src/components/admin/CreditosCatalogoTabs.tsx`
- Modify: `frontend/src/components/carrera/CarrerasPage.tsx`
- Modify: `frontend/src/components/carrera/PlanViewer.tsx`
- Modify: `frontend/src/pages/ProgresoPage.tsx`
- Modify: `frontend/src/pages/PlanificacionesPage.tsx`

**Interfaces:**
- Consumes: `ViewTransition`, `MOTION_DURATION`, `MOTION_EASE`, `MOTION_SPRING` (Task 1).
- Produces: `Tabs`/`SegmentedControl` con indicador activo animado; paneles con `ViewTransition` keyed por tab/vista.

- [x] **Step 1: Indicador activo en `Tabs.tsx`**

Llamar `const indicatorId = useId();` una sola vez al inicio del componente (nunca dentro del `map`). En cada botón (`relative`), agregar un `<motion.span aria-hidden="true" layoutId={indicatorId} className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent-primary" transition={MOTION_SPRING} />` solo cuando `activo`; quitar el `border-b-2 border-accent-primary` del botón activo (mantener `text-accent-text` y fondo). Mantener `role="tab"`, `aria-selected`, `tabIndex`, `aria-controls` y navegación existente. Si hay más de 4 tabs, conservar las flechas actuales.

- [x] **Step 2: Píldora activa en `SegmentedControl.tsx`**

Llamar `const indicatorId = useId();` una sola vez al inicio del componente y usar `layoutId={`segmented-${indicatorId}`}` en el fondo activo: `<motion.span aria-hidden="true" ... className="absolute inset-0 rounded bg-accent-primary" transition={MOTION_SPRING} />` dentro de cada botón `relative overflow-hidden` con `z-0`; el texto del botón va en un `<span className="relative z-10">`. El botón activo conserva `aria-pressed`, texto `text-accent-foreground`; los inactivos `text-text-muted hover:text-text-default`. No cambiar el manejo de teclado `ArrowLeft`/`ArrowRight` ni el `flex-wrap`.

- [x] **Step 3: `ViewTransition` en paneles**

Envolver el panel condicional con `<ViewTransition viewKey={...} order={...} className="min-w-0">`:
- `AdminPage`: `viewKey={tab}`, `order={ADMIN_TAB_KEYS}`, envolver el `Card` de la tab activa (un solo bloque condicional en vez de cuatro hermanos; conservar los modales fuera).
- `CarreraEditPage`: `viewKey={tab}`, `order={['datos','plan','correlativas','creditos']}`, envolver el contenido condicional de la tab.
- `CreditosCatalogoTabs`: `viewKey={tab}`, `order={['categorias','actividades']}`,envolver el componente de la tab activa.
- `CarrerasPage` (componente): `viewKey={tab}`, `order={['mis-carreras','explorar']}`, envolver las `<section>` condicionales.
- `PlanViewer`: `viewKey={vistaActiva}`, `order={['arbol','tabla','correlativas']}`, envolver el bloque de vistas (`PlanEstudiosTree`/`PlanEstudiosTabla`/`MapaCorrelativas`) sin alterar `useLayoutBleed`; el wrapper debe conservar `min-w-0` y el layout del `Card` para que el mapa con bleed siga funcionando.
- `ProgresoPage`: `viewKey={vista}`, `order={['lista','tabla','correlativas']}`, envolver el bloque de resultados de la vista. Mantener el `FilterReveal` de Task 4 dentro o fuera de forma coherente: el `ViewTransition` cambia al cambiar de vista; `FilterReveal` anima cambios de búsqueda/filtro dentro de la misma vista.
- `PlanificacionesPage`: `viewKey={modo}`, `order={['periodos','trayectorias']}`, envolver el bloque de cards/empty de cada modo.

Usar `initial={false}` (ya definido en `ViewTransition`) para que la carga inicial no se duplique. No cambiar la persistencia en URL/`localStorage`.

- [x] **Step 4: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 5: QA manual**

Cambiar todas las tabs de Admin, tabs de edición de carrera, tabs de créditos, tabs de carreras, vistas de plan/progreso y modos de planificación: indicador/píldora se desliza y el panel hace fade/slide direccional. Verificar foco/teclado en `Tabs` y `SegmentedControl` (flechas), `aria-selected`/`aria-pressed` correctos y que `MapaCorrelativas` conserve su ancho completo/bleed y scroll móvil.

- [x] **Step 6: Commit**

```bash
git add frontend/src/components/ui/Tabs.tsx frontend/src/components/ui/SegmentedControl.tsx frontend/src/pages/AdminPage.tsx frontend/src/pages/CarreraEditPage.tsx frontend/src/components/admin/CreditosCatalogoTabs.tsx frontend/src/components/carrera/CarrerasPage.tsx frontend/src/components/carrera/PlanViewer.tsx frontend/src/pages/ProgresoPage.tsx frontend/src/pages/PlanificacionesPage.tsx
git commit -m "feat(frontend): animate tabs and view transitions"
```

---

### Task 6: Dropdowns, Select y Modal

**Files:**
- Modify: `frontend/src/components/ui/DropdownMenu.tsx`
- Modify: `frontend/src/components/ui/Select.tsx`
- Modify: `frontend/src/components/ui/Modal.tsx`
- Modify: `frontend/src/components/layout/CarreraSelector.tsx`

**Interfaces:**
- Consumes: `AnimatePresence`, `motion` (`motion/react`), `MOTION_DURATION`, `MOTION_EASE` (Task 1).
- Produces: apertura/cierre animados conservando teclado, foco y bloqueo de scroll.

- [x] **Step 1: `DropdownMenu`**

Envolver el menú desplegable (`{open && <div role="menu" ...>}`) con `<AnimatePresence>` y reemplazar el `div` por `motion.div` con:
- `initial={{ opacity: 0, y: -4, scale: 0.98 }}`
- `animate={{ opacity: 1, y: 0, scale: 1 }}`
- `exit={{ opacity: 0, y: -4, scale: 0.98 }}`
- `transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }}`
- `style={{ transformOrigin: align === 'right' ? 'top right' : 'top left' }}`
Mantener `id={menuId}`, `role="menu"`, `aria-label`, `onKeyDown={handleMenuKeyDown}`, refs de ítems y clases de posición. Durante el exit el menú no debe capturar foco: el foco vuelve al trigger solo cuando `devolverFoco=true` (comportamiento actual); los listeners de clic externo se limpian al cerrar `open`.

- [x] **Step 2: `Select`**

Envolver el listbox (`{open && <div id={listboxId} role="listbox" ...>}`) con `AnimatePresence` y `motion.div`: `initial={{ opacity: 0, y: -4, scale: 0.98 }}`, `animate={{ opacity: 1, y: 0, scale: 1 }}`, `exit={{ opacity: 0, y: -4, scale: 0.98 }}`, duración `fast`, `transformOrigin: 'top'`. El chevron del botón puede rotar con `motion.svg` (`animate={{ rotate: open ? 180 : 0 }}`, spring suave) conservando las clases. Mantener `role="combobox"`, `role="option"`, `aria-expanded`, `aria-activedescendant`, navegación por teclado y cierre por Escape/clic externo.

- [x] **Step 3: `Modal`**

- Quitar `if (!isOpen) return null;`.
- En `createPortal`, retornar `<AnimatePresence>{isOpen && (...)}</AnimatePresence>` con el overlay y el diálogo actuales.
- Overlay: `motion.button` con `initial={{ opacity: 0 }}`, `animate={{ opacity: 1 }}`, `exit={{ opacity: 0 }}`, transición `MOTION_DURATION.exit`/`base` con `MOTION_EASE`.
- Diálogo: `motion.div` (mantener `ref={dialogRef}`, `role="dialog"`, `aria-modal`, `aria-labelledby`, `tabIndex={-1}` y clases). Animación: `initial={{ opacity: 0, scale: 0.97, y: 12 }}`, `animate={{ opacity: 1, scale: 1, y: 0 }}`, `exit={{ opacity: 0, scale: 0.97, y: 8 }}`, `transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE }}`; en móvil el `y` inicial 24 puede usarse con `useIsMobile()` si se quiere efecto bottom-sheet, pero no es obligatorio. Mantener el `useEffect` de foco/Escape/Tab y `lockPageScroll`/`unlockPageScroll` sin cambios de comportamiento; el efecto se limpia al cerrar igual que hoy.
- Verificar que todos los `useEffect` de foco/Escape/Tab/scroll tengan guard `if (!isOpen) return;` antes de tocar refs o listeners (agregarlo si falta), ya que el componente ahora sigue montado cerrado.
- Marcar overlay y diálogo con `style={{ pointerEvents: isOpen ? 'auto' : 'none' }}` (o `className` condicional `pointer-events-none`) durante el exit para que no capturen clics ni foco mientras se desvanecen.
- Verificar que el `aria-hidden` del backdrop y el `onClick={onClose}` sigan funcionando.

- [x] **Step 4: `CarreraSelector`**

Aplicar el mismo patrón que `DropdownMenu` a los dos menús (variante `collapsed` y normal), con `AnimatePresence`:
- Colapsado: `initial={{ opacity: 0, x: -6, scale: 0.98 }}`, `animate={{ opacity: 1, x: 0, scale: 1 }}`, `exit={{ opacity: 0, x: -6, scale: 0.98 }}`, `transformOrigin: 'left top'`.
- Normal: `initial={{ opacity: 0, y: -4, scale: 0.98 }}`, `animate={{ opacity: 1, y: 0, scale: 1 }}`, `exit={{ opacity: 0, y: -4, scale: 0.98 }}`, `transformOrigin: 'top'`.
Mantener `role="menu"`, `menuitemradio`, foco inicial en la carrera activa, Escape y clic externo. El chevron existente puede usar `motion` con rotor suave.

- [x] **Step 5: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 6: QA manual**

Abrir/cerrar con clic, teclado (Enter, Space, ArrowDown/Up, Home/End, Escape, Tab) `DropdownMenu`, `Select`, `CarreraSelector` y `Modal`/`ConfirmDialog`. Verificar foco al cerrar, que Escape cierre solo el modal superior, que el scroll de página se bloquee/restaure y que durante la animación de cierre no se pueda tabular a contenido saliente.

- [x] **Step 7: Commit**

```bash
git add frontend/src/components/ui/DropdownMenu.tsx frontend/src/components/ui/Select.tsx frontend/src/components/ui/Modal.tsx frontend/src/components/layout/CarreraSelector.tsx
git commit -m "feat(frontend): animate dropdowns, select and modal"
```

---

### Task 7: Checkboxes animados en toda la app

**Files:**
- Create: `frontend/src/components/ui/Checkbox.tsx`
- Modify: `frontend/src/components/creditos/ActividadCreditoRow.tsx`
- Modify: `frontend/src/components/admin/CreditosEditor.tsx`
- Modify: `frontend/src/components/admin/CreditosCatalogoCategoriasTab.tsx`

**Interfaces:**
- Consumes: `motion`, `MOTION_DURATION`, `MOTION_EASE` (Task 1).
- Produces: `Checkbox` reutilizable:
```tsx
interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
    checked: boolean;
    className?: string; // clases del contenedor raíz (tamaño/hit area)
}
export function Checkbox(props: CheckboxProps): JSX.Element;
```
(El `onChange`, `disabled`, `aria-label`, `aria-describedby`, `name`, `value` se pasan al `<input type="checkbox">`).

- [x] **Step 1: Crear `Checkbox.tsx`**

Renderizar un `<span className={cn('relative inline-flex shrink-0 items-center justify-center', className)}>` con:
- `<input type="checkbox" ... className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />` (mantener props y `disabled`).
- Caja visual `motion.span` `aria-hidden="true"` `className="pointer-events-none flex h-5 w-5 items-center justify-center rounded border ... peer-focus-visible:ring-2 peer-focus-visible:ring-accent-text peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg-surface"` con las clases condicionales actuales (`border-status-success bg-status-success text-bg-page` vs `border-text-muted/60 bg-transparent text-transparent`), `key={checked ? 'checked' : 'unchecked'}`, `initial={{ scale: 0.88 }}`, `animate={{ scale: 1 }}`, `whileTap={{ scale: 0.92 }}` y `transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }}`; el tick se anima con `pathLength`.
- SVG tick con `<motion.path d="M5 13l4 4L19 7" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }} />`.
- El estado deshabilitado conserva `opacity` reducida y sin hover.
No introducir estado local para `checked`; usar siempre la prop controlada.

- [x] **Step 2: Reemplazar los cuatro checkboxes existentes**

- `ActividadCreditoRow.tsx`: reemplazar el `<span>` con `<input>` + `<span>` visual actual por `<Checkbox checked={actividad.completada} onChange={toggle} disabled={!puedeCompletar || pendiente} aria-label={etiquetaCheckbox} aria-describedby={...} className="mt-0.5 h-11 w-11" />`. Conservar el layout `flex items-start gap-2.5`, la etiqueta `<label>` contenedora y el área táctil 44 px (`h-11 w-11`).
- `CreditosEditor.tsx`: reemplazar los dos `<input type="checkbox" className="text-status-celeste">` (lista de requisitos de actividad y de selección) por `<Checkbox ... className="h-5 w-5" />` con los mismos `checked`/`onChange`.
- `CreditosCatalogoCategoriasTab.tsx`: reemplazar el `input type="checkbox"` del modal de restauración por `<Checkbox ... className="mt-0.5 h-5 w-5" />`, conservando `checked={restaurarActividades}`, `onChange` y el texto del label.

- [x] **Step 3: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 4: QA manual**

En `/creditos` marcar/desmarcar actividades (incluidas deshabilitadas por requisitos): tick se dibuja y hay feedback de escala; en admin editar créditos y restaurar categoría: todos los checkboxes animan. Probar teclado (Tab/Space) y lector (`aria-label`), foco visible y área táctil 44 px en móvil.

- [x] **Step 5: Commit**

```bash
git add frontend/src/components/ui/Checkbox.tsx frontend/src/components/creditos/ActividadCreditoRow.tsx frontend/src/components/admin/CreditosEditor.tsx frontend/src/components/admin/CreditosCatalogoCategoriasTab.tsx
git commit -m "feat(frontend): add animated checkbox component"
```

---

### Task 8: Gráficos del Dashboard siempre animados al montar o cambiar datos

**Files:**
- Modify: `frontend/src/hooks/useChartAnimation.ts`
- Modify: `frontend/src/components/dashboard/Charts.tsx`

**Interfaces:**
- Consumes: `CHART_ANIMATION_DURATION`.
- Produces: `useChartAnimation(key: string): boolean` que devuelve `true` en cada montaje y al cambiar `key`, y `false` tras `CHART_ANIMATION_DURATION + 100` ms.

- [x] **Step 1: Quitar `sessionStorage` de `useChartAnimation`**

Eliminar `PREFIX` y todo uso de `window.sessionStorage`. Ajustar `CHART_ANIMATION_DURATION` a `600` (rango acordado 450–600 ms). Implementación:
```ts
export function useChartAnimation(key: string): boolean {
    const [animar, setAnimar] = useState(true);
    useEffect(() => {
        setAnimar(true);
        const timer = window.setTimeout(() => setAnimar(false), CHART_ANIMATION_DURATION + 100);
        return () => window.clearTimeout(timer);
    }, [key]);
    return animar;
}
```
No tocar el resto de la lógica de Recharts.

- [x] **Step 2: Clave de animación dependiente de los datos en `Charts.tsx`**

En `MateriasPorEstadoChart`, `NotasDistribucionChart` y `ProgresoPorAnioChart`, construir una firma estable de datos (por ejemplo `JSON.stringify(data)` o map de campos numéricos) y pasarla al hook:
```ts
const datosKey = JSON.stringify(data);
const animar = useChartAnimation(`anio-${animacionKey}-${datosKey}`);
```
Aplicar el equivalente a los otros dos gráficos (`estado-...`, `notas-...`). Mantener `isAnimationActive={animar}`, `animationDuration={CHART_ANIMATION_DURATION}` y `animationEasing="ease-out"`; en el gráfico circular/línea existente usar las mismas props de animación que ya tenga. No agregar `queryClient.invalidateQueries` ni nuevas queries: la firma solo reacciona a los datos que ya recibe la prop.

- [x] **Step 3: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 4: QA manual**

- Abrir «Avance por año» y «Análisis» en Dashboard: cada gráfico anima al montar; cerrar y reabrir el acordeón: anima de nuevo aunque no haya datos nuevos.
- Cambiar de carrera y volver: anima; navegar fuera y volver a Dashboard: anima.
- Dejar Dashboard abierto y esperar: no hay re-animación ni refetch en Network sin una acción que cambie datos. Tras una mutación que invalide datos (por ejemplo marcar una materia), el gráfico anima cuando cambian sus datos.
- Con `prefers-reduced-motion: reduce` los gráficos igual se animan.

- [x] **Step 5: Commit**

```bash
git add frontend/src/hooks/useChartAnimation.ts frontend/src/components/dashboard/Charts.tsx
git commit -m "feat(frontend): replay chart animations on mount and data change"
```

---

### Task 9: Snackbar con entrada y salida animadas

**Files:**
- Modify: `frontend/src/store/notification.store.ts`
- Modify: `frontend/src/components/ui/Snackbar.tsx`

**Interfaces:**
- Consumes: `motion`, `MOTION_DURATION`, `MOTION_EASE` (Task 1).
- Produces: `Notification` interna con `exiting?: boolean`; `removeNotification(id)` marca `exiting` y elimina tras `NOTIFICATION_EXIT_MS = 160` ms; `addNotification` usa el mismo camino para el auto-cierre.

- [x] **Step 1: Ciclo de salida en `notification.store.ts`**

- Agregar `exiting?: boolean` al tipo interno `Notification`.
- En `create`, usar también `get`:
  - `removeNotification(id)`: si la notificación no existe o ya está `exiting`, no hacer nada; marcarla `exiting: true`; programar con `setTimeout` la eliminación del array a los `160` ms (guardar un `Map<string, number>` o comprobar `exiting` para no duplicar timers). No usar `setTimeout` del auto-cierre para eliminar directamente.
  - `addNotification`: al vencer `duration`, llamar a `get().removeNotification(id)` en lugar de filtrar de inmediato.
- Mantener las firmas públicas (`addNotification`, `removeNotification`, `NotificationOptions`) y los tiempos de auto-cierre actuales (3000/5000/6000 ms).

- [x] **Step 2: Animar entrada/salida en `Snackbar.tsx`**

- Mantener `aria-live="polite"`, `aria-atomic="false"`, roles `alert`/`status`, botones y clases de color.
- Convertir cada notificación en `motion.div` con `layout` y:
```tsx
initial={{ opacity: 0, y: 12, scale: 0.98 }}
animate={
  n.exiting
    ? { opacity: 0, x: 24, scale: 0.98 }
    : { opacity: 1, x: 0, y: 0, scale: 1 }
}
transition={{ duration: n.exiting ? MOTION_DURATION.exit : MOTION_DURATION.base, ease: MOTION_EASE }}
```
- Mientras `n.exiting`, aplicar `pointer-events-none` al ítem y deshabilitar visualmente sus botones (el clic ya no debe disparar acciones durante la salida). El contenedor mantiene `pointer-events-none` y cada ítem `pointer-events-auto`.
- No cambiar la posición `aboveStickyBar` (`bottom-24` vs `bottom-4 sm:bottom-6`).

- [x] **Step 3: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 4: QA manual**

Disparar snackbars de éxito/error/info (por ejemplo guardar/eliminar en admin o planificación): entrada animada y salida animada al vencer el tiempo o al pulsar cerrar/acción. Con varias notificaciones, el reacomodo es suave; el contenedor no bloquea clics; `aria-live` sigue anunciando. Verificar que «Deshacer» ejecuta la acción antes de la salida.

- [x] **Step 5: Commit**

```bash
git add frontend/src/store/notification.store.ts frontend/src/components/ui/Snackbar.tsx
git commit -m "feat(frontend): animate snackbar enter and exit"
```

---

### Task 10: Acordeones, árboles y sidebar

**Files:**
- Modify: `frontend/src/components/ui/Accordion.tsx`
- Modify: `frontend/src/layouts/MainLayout.tsx`
- Verify (sin cambios de lógica): `frontend/src/components/carrera/PlanEstudiosTree.tsx`, `frontend/src/components/progreso/ProgresoTree.tsx`

**Interfaces:**
- Consumes: `motion`, `AnimatePresence`, `MOTION_DURATION`, `MOTION_EASE`, `MOTION_SPRING` (Task 1).
- Produces: `Accordion` con apertura/cierre por altura animada y chevron con spring; sidebar escritorio/móvil animados.

- [x] **Step 1: Animar `Accordion.tsx`**

- Mantener el botón y sus atributos (`aria-expanded`, `aria-controls`, focus ring).
- Reemplazar el `div` interno con clases `grid transition-[grid-template-rows,opacity]` por un `motion.div` siempre montado (para conservar estado interno de los children) con:
  - `initial={false}`
  - `animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}`
  - `transition={{ duration: MOTION_DURATION.slow, ease: MOTION_EASE }}`
  - `style={{ overflow: 'hidden' }}`
  - `id={contentId}`, `aria-hidden={isOpen ? undefined : true}`, `inert={isOpen ? undefined : true}`.
  El hijo interior conserva `min-h-0 overflow-hidden` y `<div className="p-4">{children}</div>`.
- Reemplazar el SVG del chevron por `motion.svg` con `animate={{ rotate: isOpen ? 180 : 0 }}` y `transition={MOTION_SPRING}` (conservar tamaño/color/clases y `aria-hidden="true"`).
- Como `PlanEstudiosTree` y `ProgresoTree` delegan en `Accordion`, sus años/cuatrimestres y los botones «Expandir todo»/«Contraer todo» heredan la animación sin cambios adicionales; verificar que el estado controlado `open` actualice correctamente la animación.

- [x] **Step 2: Sidebar de escritorio en `MainLayout.tsx`**

- Cambiar el `<aside>` fijo de escritorio a `motion.aside` con `initial={false}`, `animate={{ width: collapsed ? 80 : 224 }}`, `transition={{ duration: MOTION_DURATION.slow, ease: MOTION_EASE }}` (tween con la misma curva que el margen del main; no spring, para que ambos queden sincronizados), `className` con `fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden border-r ... md:flex` (quitar `transition-[width]` y las clases `w-20`/`w-56`; conservar `hidden md:flex`).
- En el `<main>`, sincronizar el margen con la misma animación: conservar `md:ml-20`/`md:ml-56` y cambiar la transición a `transition-[margin] duration-300 md:transition-[margin]` (eliminar `md:transition-none`) con `ease-[cubic-bezier(0.22,1,0.36,1)]`.
- Etiquetas/logo/usuario: usar `AnimatePresence initial={false}` + `motion.span` (`initial={{ opacity: 0, width: 0 }}`, `animate={{ opacity: 1, width: 'auto' }}`, `exit={{ opacity: 0, width: 0 }}`, `overflow-hidden whitespace-nowrap`) para el texto del logo, los labels de nav y el bloque de usuario; conservar `title`/`aria-label` en collapsed, los iconos y las clases de los links. En collapsed, los links deben seguir centrados (`justify-center px-0`) sin saltos bruscos.

- [x] **Step 3: Drawer móvil y overlay en `MainLayout.tsx`**

- Mantener el `<aside id="sidebar-movil">` montado con `inert={!mobileOpen}` y convertirlo en `motion.aside` con `initial={false}`, `animate={{ x: mobileOpen ? 0 : '-100%' }}`, `transition={{ duration: MOTION_DURATION.slow, ease: MOTION_EASE }}`; quitar `transition-transform duration-300` y las clases `translate-x-0`/`-translate-x-full`.
- Envolver el botón overlay (`{mobileOpen && <button ...>}`) en `AnimatePresence` y usar `motion.button` con `initial={{ opacity: 0 }}`, `animate={{ opacity: 1 }}`, `exit={{ opacity: 0 }}`, `transition={{ duration: MOTION_DURATION.exit, ease: MOTION_EASE }}`. Mantener `onClick`, `aria-label`, `z-40`, `md:hidden`.
- No modificar el `useEffect` de bloqueo de scroll/foco/Escape ni la barra superior móvil.

- [x] **Step 4: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 5: QA manual**

- Alternar acordeones en Dashboard, Carreras («Desinscriptas»), PlanEstudiosTree, ProgresoTree, créditos y SistemaCreditosCard; abrir/cerrar anidados y usar «Expandir todo»/«Contraer todo» (árbol de progreso y de plan): altura y flecha animan, `aria-expanded` correcto, children no reciben foco cerrados.
- En escritorio contraer/expandir sidebar: ancho, margen del main y etiquetas se mueven suavemente; estado persistido en `localStorage` no provoca animación al cargar.
- En móvil abrir/cerrar drawer con botón, overlay, Escape y cambio de ruta: slide/fade, foco atrapado y restaurado, scroll bloqueado y restaurado.
- `TrayectoriaPage` no muestra cambios de layout/animación en su árbol.

- [x] **Step 6: Commit**

```bash
git add frontend/src/components/ui/Accordion.tsx frontend/src/layouts/MainLayout.tsx
git commit -m "feat(frontend): animate accordions, trees and sidebar collapse"
```

---

### Task 11: Errores de formulario animados

**Files:**
- Create: `frontend/src/components/ui/FieldError.tsx`
- Create: `frontend/src/hooks/useFieldErrorShake.ts`
- Modify: `frontend/src/components/ui/Input.tsx`
- Modify: `frontend/src/components/ui/PasswordInput.tsx`
- Modify: `frontend/src/components/ui/Select.tsx`
- Modify: `frontend/src/components/progreso/EditarProgresoModal.tsx`

**Interfaces:**
- Consumes: `AnimatePresence`, `motion`, `useAnimationControls`, `MOTION_DURATION`, `MOTION_EASE` (Task 1).
- Produces:
```tsx
import type { ReactElement, RefObject } from 'react';

export function FieldError({ id, message, className }: { id: string; message?: string; className?: string }): ReactElement;
export function useFieldErrorShake<T extends HTMLElement>(error: string | undefined, controlRef: RefObject<T | null>): ReturnType<typeof useAnimationControls>;
```

- [x] **Step 1: Crear `FieldError.tsx`**

Usar `<AnimatePresence initial={false}>`: si `message` existe, renderizar `<motion.p id={id} role="alert" initial={{ opacity: 0, y: -4, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -4, height: 0 }} transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }} className={`${className ?? 'mt-1'} overflow-hidden text-xs text-status-danger`}>{message}</motion.p>`. Para `Select`/campos sin margen superior, pasar `className="mt-0"` cuando corresponda; mantener el `id` exacto usado en `aria-describedby` (`${inputId}-error`, `${selectId}-error`, `editar-progreso-nota-error`).

- [x] **Step 2: Crear hook `useFieldErrorShake.ts`**

```tsx
export function useFieldErrorShake<T extends HTMLElement>(
    error: string | undefined,
    controlRef: RefObject<T | null>,
) {
    const controls = useAnimationControls();
    const hadError = useRef(Boolean(error));
    const errorRef = useRef(error);
    errorRef.current = error;
    useEffect(() => {
        const hasError = Boolean(error);
        if (hasError && !hadError.current) {
            controls.start({ x: [0, -6, 6, -5, 3, 0] }, { duration: 0.26, ease: 'easeInOut' });
            hadError.current = true;
        } else if (!hasError && hadError.current) {
            controls.stop();
            controls.set({ x: 0 });
            hadError.current = false;
        }
    }, [error, controls]);
    useEffect(() => {
        const form = controlRef.current?.closest('form');
        if (!form) return;
        const handleSubmit = () => {
            if (errorRef.current) {
                controls.start({ x: [0, -6, 6, -5, 3, 0] }, { duration: 0.26, ease: 'easeInOut' });
            }
        };
        form.addEventListener('submit', handleSubmit);
        return () => form.removeEventListener('submit', handleSubmit);
    }, [controlRef, controls]);
    return controls;
}
```
El sacudón corre una vez cuando el error aparece (incluido el campo enfocado, que React Hook Form enfoca al enviar) y vuelve a correr en cada `submit` del formulario si el campo ya tenía error; se detiene y vuelve a `x: 0` al limpiar el error.

- [x] **Step 3: Integrar en `Input`, `PasswordInput` y `Select`**

- En `Input`: agregar `controlRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null)` y pasarlo al input/textarea, obtener `shakeControls = useFieldErrorShake(error)`, envolver el control (input/textarea) en `<motion.div animate={shakeControls}>` sin alterar el layout (`w-full`), y reemplazar el `<p>` de error por `<FieldError id={`${inputId}-error`} message={error} />`. Mantener `aria-invalid`, `aria-describedby`, helper/maxLength y el autoajuste de textarea.
- En `PasswordInput`: mismo patrón con `inputRef` (tipar `useRef<HTMLInputElement>(null)`); conservar el botón de mostrar/ocultar contraseña y su posicionamiento `absolute` dentro del `relative` (animar solo el input o el contenedor interno sin mover el botón de forma incorrecta; si se envuelve el `div.relative` completo, el botón acompaña el sacudón, lo cual es aceptable). Reemplazar el `<p>` de error por `FieldError`.
- En `Select`: usar `shakeControls = useFieldErrorShake(error)`, envolver el botón trigger en `<motion.div animate={shakeControls}>` (conservar ancho completo), y reemplazar el `<p>` de error por `FieldError` con `className="mt-0"` si es necesario conservar el spacing actual (`space-y-1` del contenedor). Mantener chevron/rotación de Task 6, `aria-invalid`, `role="combobox"`, listbox y teclado.
- Asegurar que los errores de `Input`/`Select` disparados por React Hook Form al enviar produzcan sacudón al aparecer y lo vuelvan a producir en cada envío posterior si el error sigue presente, incluso en el campo enfocado.

- [x] **Step 4: Campo nota de `EditarProgresoModal`**

Importar `FieldError` y `useFieldErrorShake`; crear `notaRef = useRef<HTMLInputElement>(null)`, pasarlo al `<input>` de nota y calcular `shakeControls = useFieldErrorShake(errorNota, notaRef)`, envolverlo en `<motion.div animate={shakeControls}>`, y reemplazar el `<p id="editar-progreso-nota-error">` condicional por `<FieldError id="editar-progreso-nota-error" message={errorNota} />`. Envolver los campos del modal en un `<form onSubmit={...}>` con «Guardar» como `type="submit"` para que el sacudón se repita en cada intento de guardado con error. Mantener `aria-invalid`, `aria-describedby`, `className="input ..."`, `min/max/step/maxLength` y la limpieza de error al escribir.

- [x] **Step 5: Verificar lint/build**

Run: `cd frontend && npm run lint && npm run build`
Expected: sin errores.

- [x] **Step 6: QA manual**

- En Login/Registro (email/password), formularios de Admin (crear/editar carrera, materia, usuario, créditos), `InscribirCarreraModal` y `EditarProgresoModal`: enviar vacío/inválido → mensaje aparece con fade/slide y el campo sacude una vez; volver a enviar con el error presente → el campo vuelve a sacudir; al corregir → el error desaparece suavemente.
- Verificar borde rojo, `aria-invalid` y `aria-describedby`; con `prefers-reduced-motion: reduce` el sacudón y el despliegue igual se ven.

- [x] **Step 7: Commit**

```bash
git add frontend/src/components/ui/FieldError.tsx frontend/src/hooks/useFieldErrorShake.ts frontend/src/components/ui/Input.tsx frontend/src/components/ui/PasswordInput.tsx frontend/src/components/ui/Select.tsx frontend/src/components/progreso/EditarProgresoModal.tsx
git commit -m "feat(frontend): animate form field errors"
```

---

### Task 12: Documentación y QA final

**Files:**
- Create: `docs/implementaciones/animaciones-ui-motion.md`
- Modify: `AGENTS.md` (agregar entrada breve en «Documentación referenciada» y estado del proyecto)

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: documentación de tokens, componentes y checklist QA; verificación final.

- [x] **Step 1: Documentar implementación**

Crear `docs/implementaciones/animaciones-ui-motion.md` con: motivo, dependencia `motion@^15.0.4`, tokens de `frontend/src/lib/motion.ts`, primitivas `frontend/src/components/motion/`, componentes tocados, decisiones por situación (1–10), decisión sobre `prefers-reduced-motion` (la app lo ignora), que no hay tests automatizados y checklist manual. Agregar una fila en la tabla de documentación de `AGENTS.md`.

- [x] **Step 2: Verificación final**

Run: `cd frontend && npm run lint && npm run build`
Expected: lint sin warnings y build OK.

Checklist manual final (todas las situaciones):
1. Carga de datos: skeleton → contenido y contenido cacheado animan en Dashboard, Carreras, Progreso, Créditos, Planificación, Trayectoria, Admin y detalles.
2. Filtros: búsqueda/filtros animan resultados en Progreso, Carreras y Admin sin perder foco ni estado de árboles.
3. Tabs/SegmentedControl: indicador/píldora y panel animan en todas las tabs.
4. Dropdowns/menús: `DropdownMenu`, `Select`, `CarreraSelector` abren y cierran animados.
5. Checkboxes: `/creditos`, `CreditosEditor` y restauración de categoría animan al marcar/desmarcar.
6. Gráficos Dashboard: animan al abrir acordeones, cambiar de carrera y volver a montar; sin refetch extra.
7. Snackbar aparece animado.
8. Snackbar desaparece animado (auto-cierre, cerrar, acción).
9. Acordeones/árboles y sidebar escritorio/móvil animan; `TrayectoriaPage` sin cambios.
10. Errores de formulario: mensaje/borde/sacudón al aparecer por envío/blur; sin sacudón al escribir.

Además: móvil 360/425 px y escritorio 1440 px, teclado (Tab/Escape/flechas), foco visible y sin scroll horizontal; probar también con `prefers-reduced-motion: reduce` activado (las animaciones deben verse igual).

- [x] **Step 3: Commit**

```bash
git add docs/implementaciones/animaciones-ui-motion.md AGENTS.md
git commit -m "docs: document UI motion implementation and QA checklist"
```
