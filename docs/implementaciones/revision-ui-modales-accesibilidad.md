# Revisión de UI, modales accesibles y consistencia de navegación

> **Estado:** Implementado (2026-12-18). Solo cambios de frontend y documentación. Sin cambios de backend, base de datos ni API.

## 1. Objetivo

Unificar la experiencia visual y de navegación de la aplicación y mejorar la accesibilidad de los controles reutilizables:

- Reemplazar flechas de volver ad-hoc por un componente `BackButton` con destino explícito.
- Unificar colores/variantes de acciones y estados activos.
- Hacer accesibles los modales, el bloqueo del scroll de fondo y los componentes de UI.
- Corregir el layout de controles y los estados vacíos de `ProgresoPage`.
- Mantener los botones **Expandir todo / Contraer todo** únicamente en páginas con vista árbol real.

## 2. Navegación y colores

### 2.1 `BackButton`

Nuevo componente `frontend/src/components/ui/BackButton.tsx`:

- Usa `Link` de React Router (no `navigate(-1)`), con icono `arrowLeft`.
- Props: `to` (ruta destino obligatoria), `label` (por defecto `Volver`) y `className`.
- Aplica `aria-label` y `title`, tamaño `h-9 w-9` y foco visible mediante `focus-visible:ring-1 focus-visible:ring-accent-primary`.

Destinos implementados:

| Página | Destino | Etiqueta |
|---|---|---|
| `CarreraDetailPage` | `/carreras` | `Volver a carreras` |
| `PlanificacionPage` | `/trayectoria/:id` si pertenece a una trayectoria; si no `/planificaciones` | `Volver a la trayectoria` / `Volver a planificaciones` |
| `ProgresoPlanificacionPage` | `/planificacion/:id` | `Volver a la planificación` |
| `TrayectoriaPage` | `/trayectorias` | `Volver a trayectorias` |
| `CarreraEditPage`, `MateriaDetailPage`, `UsuarioDetailPage` | `/admin` | `Volver a administración` |
| `MateriaEditPage` | `/admin/materias/:materiaId` | `Volver al detalle de la materia` |

Al eliminar un período desde `PlanificacionPage`, se invalida la caché y se navega a `destinoVolver` con `{ replace: true }`. Al eliminar una trayectoria desde `TrayectoriaPage`, se navega a `/trayectorias` con `{ replace: true }`.

### 2.2 Variantes de botones

- `Button` define `type="button"` por defecto para evitar envíos accidentales de formularios.
- Acciones `Cancelar` / `Cerrar` de modales usan `variant="ghost"`, incluido `ExcepcionCorrelativasModal`.
- Acciones de edición (`Editar período`, `Editar trayectoria`) usan `variant="outline"`.
- El botón `Excepción` usa `variant="warning"`; cuando la excepción está activa conserva un estilo ámbar persistente (`border-status-warning/40`, `bg-status-warning/10`, texto warning) y muestra `Excepción activa`.
- Se agregaron `.btn-warning` y `.btn-success` en `frontend/src/index.css`; el foco de `.btn-danger` se unificó con `accent-primary`.

## 3. Modales accesibles y scroll de fondo

`frontend/src/components/ui/Modal.tsx`:

- Identificador de título con `useId`; `role="dialog"`, `aria-modal="true"` y `aria-labelledby`.
- Al abrir toma el foco (primer elemento enfocable o el diálogo) y al cerrar restaura el foco anterior.
- Focus trap con `Tab` / `Shift+Tab`.
- `Escape` cierra únicamente el modal superior cuando hay modales anidados.
- Pila global de modales abiertos (`openModalIds`) para compartir el bloqueo de scroll.
- Bloquea el scroll vertical y horizontal de la página de fondo con `overflow: hidden` en `document.documentElement` y `document.body`.
- Compensa el ancho de la scrollbar con `paddingRight` y, al cerrar el último modal, restaura estilos, `paddingRight` y la posición `scrollX`/`scrollY`.
- El panel del modal es enfocable (`tabIndex={-1}`), con `overscroll-contain` y foco visible en el botón de cierre.

Migrados al `Modal` compartido:

- `CompletarMateriaModal`
- `EditarProgresoModal` (además sincroniza sus campos al reabrir o cambiar props)
- El modal de confirmación de reinicio en `MateriaProgresoRow` (antes era un overlay custom)

## 4. Controles accesibles y filtros

- **`SegmentedControl`**: navegación con `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`, `Home` y `End`, roving `tabIndex` y foco visible. `FiltroEstado` ahora lo reutiliza.
- **`Accordion`**: altura dinámica mediante grid `grid-rows-[0fr]` / `grid-rows-[1fr]` en lugar de `max-height: 3000px`; `useId` para `aria-controls`; `aria-hidden` e `inert` en el contenido cerrado; foco visible.
- **`Card`**: acepta atributos HTML nativos (`HTMLAttributes<HTMLDivElement>`); cuando es clickeable incluye foco visible.
- **`CarrerasResumenList`** (progreso): tarjetas seleccionables con `role="button"`, `tabIndex`, `aria-pressed`, `aria-label` y activación con `Enter`/`Espacio`.
- **`MateriaProgresoRow`**: el nombre de la materia es un `<button>` con foco visible; el reset usa el `Modal` compartido.
- **`FiltroBusqueda`**:
  - sincroniza el valor local cuando cambia `busqueda` externa;
  - el botón de búsqueda limpia el input y el filtro aplicado, cancela el debounce pendiente y devuelve el foco al input;
  - incluye icono de limpieza con `aria-label="Limpiar búsqueda"`.
- **`useDebounce`**: ahora devuelve `{ run, cancel }`, cancela el timeout pendiente antes de programar uno nuevo y limpia el timeout al desmontar.
- **`ProgresoTree`**: distingue el estado vacío real (`No hay materias para mostrar`) del vacío causado por filtros (`No hay materias que coincidan con la búsqueda o los filtros aplicados.`), con botón **Limpiar filtros** cuando corresponde.

## 5. `ProgresoPage`

- Título normalizado a `text-2xl font-bold`.
- Distribución de controles en filas:
  1. `FiltroBusqueda` (solo en vista lista) + `SegmentedControl` de vista (lista/correlativas).
  2. En vista lista: `FiltroEstado` (pills tipo `SegmentedControl`) + botones **Expandir todo / Contraer todo**.
- La vista activa se persiste con `useLocalStorage` (`progreso-vista`).
- La vista correlativas no aplica filtros y muestra notas; la edición desde el grafo se deshabilita si la carrera está inactiva.
- Si la carrera está inactiva se muestra el aviso de solo lectura; la vista árbol recibe `readOnly` y oculta lápiz/borrado por fila. Los filtros y las vistas permanecen visibles.
- El skeleton se actualizó al nuevo layout de dos filas de controles.

## 6. Expandir/Contraer árbol

Botones **Expandir todo / Contraer todo** (`Button` con `variant="outline"`, `size="sm"`):

| Página / vista | Ubicación |
|---|---|
| `CarreraDetailPage` — vista árbol (`PlanEstudiosTree`) | Header de la card "Plan de estudios"; visibles solo con vista árbol y años cargados |
| `ProgresoPage` — vista lista (`ProgresoTree`) | Segunda fila de controles, junto a `FiltroEstado` |
| `ProgresoPlanificacionPage` — vista árbol (`PlanEstudiosTree`) | Header de la card "Plan de estudios"; visibles solo con vista árbol y años cargados |
| `TrayectoriaPage` / `ArbolTrayectoria` | **Sin botones**: el árbol de trayectoria no usa `PlanEstudiosTree` |

Las señales `expandirSignal` / `contraerSignal` se propagan a `ProgresoTree` y `PlanEstudiosTree`; los efectos usan una referencia al agrupamiento actual para evitar que un cambio de filtros reabra/reinicie el colapso.

## 7. Otros fixes

- `NotFoundPage`: se eliminó un `Link` que envolvía un `Button`, evitando anidar controles interactivos.
- `ProgresoPage`: los modales de detalle/edición y el reset de progreso comparten el comportamiento accesible del `Modal`.

## 8. Archivos principales

- `frontend/src/components/ui/BackButton.tsx` (nuevo)
- `frontend/src/components/ui/Modal.tsx`
- `frontend/src/components/ui/Button.tsx`
- `frontend/src/components/ui/Accordion.tsx`
- `frontend/src/components/ui/Card.tsx`
- `frontend/src/components/ui/SegmentedControl.tsx`
- `frontend/src/utils/debounce.ts`
- `frontend/src/components/progreso/Filtros.tsx`
- `frontend/src/components/progreso/CarrerasResumenList.tsx`
- `frontend/src/components/progreso/MateriaProgresoRow.tsx`
- `frontend/src/components/progreso/ProgresoTree.tsx`
- `frontend/src/components/progreso/CompletarMateriaModal.tsx`
- `frontend/src/components/progreso/EditarProgresoModal.tsx`
- `frontend/src/components/planificacion/ExcepcionCorrelativasModal.tsx`
- `frontend/src/components/carrera/PlanEstudiosTree.tsx`
- `frontend/src/pages/ProgresoPage.tsx`
- `frontend/src/pages/ProgresoPlanificacionPage.tsx`
- `frontend/src/pages/CarreraDetailPage.tsx`
- `frontend/src/pages/PlanificacionPage.tsx`
- `frontend/src/pages/TrayectoriaPage.tsx`
- `frontend/src/pages/CarreraEditPage.tsx`, `MateriaDetailPage.tsx`, `MateriaEditPage.tsx`, `UsuarioDetailPage.tsx`
- `frontend/src/pages/NotFoundPage.tsx`
- `frontend/src/index.css`

## 9. Verificación

- `cd frontend && npm run lint` (oxlint sin warnings)
- `cd frontend && npm run build` (`tsc -b && vite build` OK)
