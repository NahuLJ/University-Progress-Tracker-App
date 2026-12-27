# Revisión de UI contra Web Interface Guidelines

> **Estado:** Implementado (2026-12-26). Revisión aplicada sobre `frontend/` (`npm run lint` sin warnings y `npm run build` OK). Sin cambios de backend ni de base de datos.
>
> **Resumen de implementación:** `<Tabs>` accesible reutilizable con sincronización en URL (`tab`, `vista`, `creditosTab`, `page`, `limit`, `estado`, `q`); `Select` combobox/listbox con teclado; `Modal`/`MainLayout` con focus trap, scroll lock, skip-link y drawer accesible; `Icon` con `aria-hidden` por defecto; `formato.ts` con `Intl` y locale del navegador; tablas de datos accesibles (`sr-only`) y `prefers-reduced-motion` en gráficos y animaciones; botones icon-only con `aria-label` y `focus-visible`; búsquedas con `label`/`name`/`type="search"`; planificación con alternativa click/teclado al drag & drop; copy con `…` y `tabular-nums`.
>
> **Fuente:** `Web Interface Guidelines` (Vercel Labs) — snapshot `434b7f91364665f2f733b310ec54809bf8f37937`.

## 1. Objetivo

Listar todas las correcciones necesarias para que la UI de `frontend/` cumpla con los Web Interface Guidelines: accesibilidad, foco, formularios, animaciones, tipografía, manejo de contenido, performance, navegación/estado, interacción táctil, safe areas, dark mode, locale, hover y copy.

Prioridades sugeridas: **Alta** = bloquea uso con teclado/lector de pantalla o viola reglas duras; **Media** = UX/i18n/estado; **Baja** = pulido.

---

## 2. Global (config, CSS, iconos, formato)

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/index.html:2` | `lang="en"` con UI en español → cambiar a `lang="es"`. |
| Media | `frontend/index.html:6` | Agregar `<meta name="theme-color" content="#0a0c12">`. |
| Baja | `frontend/index.html:10-13` | Fuentes críticas sin `<link rel="preload" as="font">` (ya hay preconnect y `display=swap`). |
| Alta | `frontend/src/index.css` | Agregar `@media (prefers-reduced-motion: reduce)` global que desactive animaciones/transiciones. |
| Media | `frontend/src/index.css:37,46,55,64,73,159` | Reemplazar `transition-all` por propiedades explícitas. |
| Media | `frontend/src/index.css:39,48,57,66,75` | Usar `focus-visible:` en lugar de `focus:` en los botones base. |
| Media | `frontend/src/index.css:14` | Agregar `touch-action: manipulation` y definir `-webkit-tap-highlight-color` intencionalmente. |
| Baja | `frontend/src/index.css:17-19` | Aplicar `text-wrap: balance` (o `pretty`) en headings. |
| Media | `frontend/src/index.css:80-98` | `.input` y `.select` solo cambian el color del borde al enfocar; agregar un anillo visible con `focus-visible:ring`. |
| Media | `frontend/src/utils/formato.ts:3` | Locale `'es-AR'` hardcodeado → detectar con `navigator.language`/`Intl`. |
| Media | `frontend/src/utils/formato.ts:12` | `toFixed(2)` → `Intl.NumberFormat`. |
| Media | `frontend/src/utils/formato.ts:39-46` | Números interpolados en plantillas → `Intl.NumberFormat`. |
| Alta | `frontend/src/components/ui/Icon.tsx:14` | Todos los iconos lucide se renderizan sin `aria-hidden="true"`; los decorativos deben ocultarse a AT (agregar prop y `aria-hidden` por defecto). |
| Alta | SVG inline sin `aria-hidden` | `Snackbar.tsx:5,10,15,49`, `Alert.tsx:20,25,30,35,58`, `PasswordInput.tsx:44,48`, `Select.tsx:90`, `Button.tsx:50`, `TrayectoriasPage.tsx:79`, `PlanificacionPage.tsx:239`, `TrayectoriaPage.tsx:180`, `PlanificacionesPage.tsx:97`. |

---

## 3. Layout y navegación principal

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/layouts/MainLayout.tsx:50` | Botón icon-only de colapsar sidebar sin `aria-label` (solo `title`). |
| Alta | `frontend/src/layouts/MainLayout.tsx:115,154` | Falta skip-link a `<main>`; `<main>` necesita `id`. |
| Media | `frontend/src/layouts/MainLayout.tsx:132-138` | Drawer móvil sin `overscroll-behavior: contain`, sin bloqueo de scroll del body ni focus trap. |
| Media | `frontend/src/layouts/MainLayout.tsx:141-152` | Botón de menú móvil sin `aria-label` ni `aria-expanded`; header fijo sin `env(safe-area-inset-*)`. |
| Baja | `frontend/src/layouts/MainLayout.tsx:90-96` | Avatar de iniciales decorativo sin `aria-hidden`. |

---

## 4. Autenticación y formularios

| Prioridad | Archivo | Corrección |
|---|---|---|
| Media | `frontend/src/components/auth/LoginForm.tsx:17-23` | Email sin `autoComplete="email"` ni `spellCheck={false}`. |
| Media | `frontend/src/components/auth/LoginForm.tsx:25-30` | Contraseña sin `autoComplete="current-password"`. |
| Media | `frontend/src/components/auth/RegisterForm.tsx:26-46` | Inputs sin `autoComplete` (`name`/`email`/`new-password`); email sin `spellCheck={false}`. |
| Media | `frontend/src/components/auth/RegisterForm.tsx:52` | `transition-all`. |
| Media | `frontend/src/components/ui/PasswordInput.tsx:22-36` | Sin `autoComplete` por defecto. |
| Media | `frontend/src/components/ui/PasswordInput.tsx:37-41` | Toggle sin hover/focus-visible ni `aria-pressed`; SVGs en `:44,48` sin `aria-hidden`. |
| Alta | `frontend/src/components/admin/FiltrosModal.tsx:51` | `<label>` sin `htmlFor` asociado al `Select`. |
| Alta | `frontend/src/components/admin/FiltrosModal.tsx:52-65` | `Select` sin `label`/`aria-label`. |
| Alta | `frontend/src/components/progreso/EditarProgresoModal.tsx:82-87,93-108,111-124` | Labels sin `htmlFor`/`id`; inputs sin `name`/`autoComplete="off"`; errores (`:107,123`) sin `role="alert"` ni `aria-describedby`; falta foco al primer error. |
| Alta | `frontend/src/components/progreso/CompletarMateriaModal.tsx:34-52` | Labels sin asociación con input/Select; controles sin `name`/`autocomplete="off"`. |
| Media | `frontend/src/pages/UsuarioDetailPage.tsx:206-223` | `Input type="date"` sin `name`/`autoComplete="off"`. |

---

## 5. Componentes reutilizables (`components/ui`)

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/components/ui/Card.tsx:12-20` | Card interactiva es `<div onClick>` sin `role`, `tabIndex` ni `onKeyDown`. |
| Alta | `frontend/src/components/ui/Select.tsx:95-113` | Opciones son `<div>` clickeables sin `role="listbox"/"option"`, sin teclado (flechas/Escape/Enter) ni manejo de foco. |
| Alta | `frontend/src/components/ui/Select.tsx:84-87` | Sin `aria-controls`/semántica de combobox. |
| Media | `frontend/src/components/ui/Accordion.tsx:60` | `transition-all` (grid-rows/opacity) sin `prefers-reduced-motion`. |
| Baja | `frontend/src/components/ui/Modal.tsx:185` | `focus:outline-none` en el diálogo para foco programático; considerar ring visible. |
| Media | `frontend/src/components/ui/Alert.tsx:53-57` | Botón cerrar sin `type="button"` ni focus-visible; SVG `:58` sin `aria-hidden`. |
| Media | `frontend/src/components/ui/Snackbar.tsx:43-47` | Botón cerrar sin focus-visible; SVGs sin `aria-hidden`. |
| Media | `frontend/src/components/ui/Button.tsx:39` | `transition-all` y `focus:` en vez de `focus-visible:`. |
| Baja | `frontend/src/components/ui/Button.tsx:49-54` | Spinner de loading sin `aria-hidden` ni `aria-busy`. |
| Media | `frontend/src/components/ui/Paginador.tsx:41` | `"..."` → `"…"`. |
| Alta | `frontend/src/components/ui/Paginador.tsx:43-54` | Botones de página sin `aria-current="page"`, sin `aria-label="Página N"` ni focus-visible. |
| Media | `frontend/src/components/ui/Paginador.tsx:57-64` | Select de tamaño de página sin label/`aria-label`. |

---

## 6. Tabs y estado en URL

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/components/admin/AdminTabs.tsx:20-34` | Tabs sin `role="tablist"/"tab"`, `aria-selected`, flechas ni focus-visible. |
| Alta | `frontend/src/components/admin/CarreraEditTabs.tsx:20-34` | Mismo caso. |
| Alta | `frontend/src/components/admin/CreditosCatalogoTabs.tsx:18-33` | Mismo caso; tab guardado en localStorage. |
| Media | `frontend/src/pages/AdminPage.tsx:14` | Tab activo en localStorage (no query param). |
| Media | `frontend/src/pages/CarreraDetailPage.tsx:28` | Vista activa en localStorage (no URL). |
| Media | `frontend/src/components/admin/TablaUsuarios.tsx:34-35` | `page`/`limit` en localStorage (no URL). |
| Media | `frontend/src/components/progreso/Filtros.tsx:35-63` | Búsqueda/estado en estado local sin sincronizar a URL. |

---

## 7. Navegación, semántica y botones icon-only

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/pages/TrayectoriasPage.tsx:153-156` | Card clickeable para navegar (div onClick) → usar `<Link>`. |
| Alta | `frontend/src/components/dashboard/CarrerasResumenList.tsx:27-36` | `<div onClick>` sin `role`/`tabIndex`/teclado (la versión de progreso sí lo cumple en `:25-49`). |
| Media | `frontend/src/pages/MateriaDetailPage.tsx:116` | `<button onClick={navigate}>` en vez de `<Link>`. |
| Media | `frontend/src/pages/PlanificacionesPage.tsx:106` | `<button onClick={navigate}>` en vez de `<Link>`. |
| Media | `frontend/src/pages/PlanificacionPage.tsx:186,201,219,227,251` | Botones que navegan con `navigate()` en vez de `<Link>`. |
| Media | `frontend/src/pages/TrayectoriasPage.tsx:57,101,112` | Igual. |
| Media | `frontend/src/pages/MateriaEditPage.tsx:123` | Botón Cancelar con `navigate()` en vez de `<Link>`. |
| Alta | `frontend/src/components/progreso/MateriaProgresoRow.tsx:130-137,139-147` | Botones edit/reset solo con `title`, sin `aria-label` ni focus-visible. |
| Alta | `frontend/src/components/admin/TablaUsuarios.tsx:139-169` | 4 botones icon-only solo `title`, sin `aria-label` ni focus-visible. |
| Alta | `frontend/src/components/admin/TablaMaterias.tsx:119-144` | Botones icon-only solo `title`. |
| Alta | `frontend/src/components/admin/TablaCarreras.tsx:113-138` | Botones icon-only solo `title`. |
| Alta | `frontend/src/components/admin/CreditosCatalogoCategoriasTab.tsx:152-170` | Botones icon-only solo `title`. |
| Alta | `frontend/src/components/admin/CreditosCatalogoActividadesTab.tsx:155-158` | Botón icon-only solo `title`. |
| Alta | `frontend/src/pages/UsuarioDetailPage.tsx:40-64` | 3 botones icon-only solo `title`. |
| Alta | `frontend/src/components/admin/PlanEstudiosEditor.tsx:200-209` | Botones icon-only solo `title`, sin focus-visible. |

---

## 8. Inputs de búsqueda sin label

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/components/admin/TablaUsuarios.tsx:94-100` | Input sin `label`/`aria-label`/`name`/`type="search"`; placeholder con `"..."`. |
| Alta | `frontend/src/components/admin/TablaMaterias.tsx:73-79` | Input sin label; placeholder `"..."`. |
| Alta | `frontend/src/components/admin/TablaCarreras.tsx:72-78` | Input sin label; placeholder `"..."`. |
| Alta | `frontend/src/components/admin/CreditosCatalogoCategoriasTab.tsx:91-97` | Input sin label; placeholder `"..."`. |
| Alta | `frontend/src/components/admin/CreditosCatalogoActividadesTab.tsx:86-92` | Input sin label; placeholder `"..."`. |
| Baja | `frontend/src/components/progreso/Filtros.tsx:53-65` | Tiene `aria-label` (OK); placeholder `"..."` → `"…"`. |

---

## 9. Drag & drop (planificación)

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/components/planificacion/MateriaDisponibleList.tsx:36-49` | Div `draggable` sin alternativa click/teclado; falta `select-none` durante el drag. |
| Alta | `frontend/src/components/planificacion/BloqueHorarioCelda.tsx:69-84` | Celdas solo drag/drop sin alternativa click/teclado. |
| Media | `frontend/src/components/planificacion/MateriaPlanificadaChip.tsx:19-40` | Drag sin `select-none`. |
| Alta | `frontend/src/components/planificacion/MateriaPlanificadaChip.tsx:61-67` | Botón quitar con `opacity-0 group-hover:opacity-100`: inaccesible con teclado/touch; falta `focus-visible:opacity-100` y visibilidad en coarse pointer. |
| Media | `frontend/src/components/planificacion/MateriaPlanificadaChip.tsx:63` | `transition-all`. |

---

## 10. Correlativas

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/components/correlativas/MapaCorrelativas.tsx:265` | `tabIndex={0}` con `focus:outline-none` sin reemplazo → foco de teclado invisible. |
| — | `frontend/src/components/correlativas/MapaCorrelativas.tsx:262-263` | El gesto pan/zoom tiene `onKeyDown` (OK); falta solo el foco visual. |
| — | `frontend/src/components/correlativas/NodoMateriaMapa.tsx:130-163` | `aria-label` y focus-visible correctos (sin cambios). |

---

## 11. Dashboard y gráficos

| Prioridad | Archivo | Corrección |
|---|---|---|
| Alta | `frontend/src/components/dashboard/Charts.tsx:116-120,188,278` | Tooltips solo `onMouseMove` (sin teclado/foco); gráficos sin tabla/descripción accesible. |
| Media | `frontend/src/components/dashboard/Charts.tsx:133-136` | Animaciones de recharts siempre activas (`isAnimationActive`) sin `prefers-reduced-motion`. |
| Media | `frontend/src/components/dashboard/Charts.tsx:342-407` | Skeletons `animate-pulse` sin reduced-motion. |
| Media | `frontend/src/components/dashboard/StatCards.tsx:40` | `toFixed(2)` → `Intl.NumberFormat`. |
| Media | `frontend/src/components/dashboard/CarrerasResumenList.tsx:71` | `toFixed(2)` → `Intl.NumberFormat`. |

---

## 12. Tipografía, contenido y fechas

| Prioridad | Archivo | Corrección |
|---|---|---|
| Baja | `frontend/src/components/common/LoadingSpinner.tsx:20,22` | `"Cargando..."` → `"Cargando…"`. |
| Baja | `frontend/src/pages/UsuarioDetailPage.tsx:174` | `"Cargando..."` → `"…"`. |
| Baja | `frontend/src/pages/PlanificacionesPage.tsx:144` | `"Cargando..."` → `"…"`. |
| Baja | `frontend/src/components/admin/PlanEstudiosEditor.tsx:235` | `"Cargando..."` → `"…"`. |
| Baja | `frontend/src/components/admin/PlanEstudiosEditor.tsx:544,652` | Placeholders sin `…`. |
| Media | `frontend/src/pages/TrayectoriasPage.tsx:162` | `toLocaleDateString()` sin locale. |
| Media | `frontend/src/pages/CarreraDetailPage.tsx:157,166` | `new Date('' ...)` puede producir `Invalid Date`; formateo `'es-AR'` duplicado/hardcodeado. |
| Media | `frontend/src/components/carrera/CarreraCard.tsx:66` | `new Date(fechaInicio).toLocaleDateString('es-AR')` sin guarda de validez. |
| Baja | `frontend/src/components/progreso/MateriaProgresoRow.tsx:81` | Columna numérica sin `tabular-nums`. |

---

## 13. Puntos que ya cumplen

- `Modal`: focus trap, `Escape`, restauración de foco, bloqueo de scroll, `aria-modal`/`aria-labelledby` (`Modal.tsx`).
- Sin `onPaste`, sin `user-scalable=no`, sin `autoFocus`.
- Dark mode: `color-scheme: dark` (`index.css:10`) y `select option` con colores explícitos (`index.css:96-98`).
- Confirmación en acciones destructivas (`CarreraDetailPage`, `TablaUsuarios`, `TablaCarreras`, `TablaMaterias`, modales de planificación).
- `role="alert"` en `Alert`/`Snackbar`; `aria-invalid`/`aria-describedby` en `Input` y `PasswordInput`.
- `SegmentedControl` con teclado (flechas/Home/End) y `aria-label`; `NodoMateriaMapa` y `progreso/CarrerasResumenList` con teclado.
- Sin `<img>` en la app (solo favicon); `truncate`/`min-w-0` usados en listas.
- `Icon`/`BackButton`/`Filtros` con `focus-visible` y `aria-label` donde aplica.
