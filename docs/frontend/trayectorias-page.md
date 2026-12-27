# Planificación y Trayectorias — Especificación Técnica

> ✅ **Implementado en `frontend/` (rediseño F3)**

## Rutas

| Ruta | Página | Descripción |
|---|---|---|
| `/planificaciones` | `PlanificacionesPage` | Hub único de planificación con modos «Período a período» y «Trayectoria a largo plazo» |
| `/trayectorias` | — | Redirige a `/planificaciones?modo=trayectorias` (`TrayectoriasPage` fue eliminada) |
| `/trayectoria/:id` | `TrayectoriaPage` | Detalle de una trayectoria (árbol/línea de tiempo sin scroll de página) |

## Estructura de Componentes

```
pages/
├── PlanificacionesPage.tsx  # hub: modos por ?modo= + modales de creación
└── TrayectoriaPage.tsx      # detalle: página fija sin scroll + árbol con zoom

components/planificacion/
├── PlanificacionCard.tsx    # card clickeable de planificación independiente
├── TrayectoriaCard.tsx      # card clickeable de trayectoria
├── ArbolTrayectoria.tsx     # timeline horizontal/vertical con pan y zoom
└── NuevoPeriodoModal.tsx    # modal de creación (admite trayectoriaId y planificacionOrigenId)

hooks/
├── useTrayectoria.ts        # trayectorias list + mutations + árbol (useArbolTrayectoria)
└── useArbolTrayectoria.ts   # query del árbol (dentro de useTrayectoria.ts, con refetchOnMount: 'always')

store/
└── trayectoria.store.ts     # zustand: trayectoriaActiva, arbol
```

## Hub de Planificación (`PlanificacionesPage`)

### Comportamiento

- `SegmentedControl` con dos modos sincronizados con la URL: sin parámetro → «Período a período»; `?modo=trayectorias` → «Trayectoria a largo plazo». El cambio usa `setSearchParams(..., { replace: true })`.
- Debajo del control hay una sola línea de explicación a todo el ancho disponible.
- El CTA de creación vive en el `PageHeader` («Nueva planificación» o «Nueva trayectoria» según el modo). Los estados vacíos muestran título y descripción sin repetir el botón.
- Cards (`PlanificacionCard` y `TrayectoriaCard`) son `Card interactive` enteramente clickeables, con «Abrir» como affordance y sin botones falsos dentro.
- En modo períodos se pagina con «Ver más» (`useInfiniteQuery`, 12 por página).
- Crear una planificación independiente invalida `['planificacion', 'periodos-paginado', usuarioCarreraId]` y `['planificacion', 'periodos', usuarioCarreraId]`, notifica y navega a `/planificacion/:id`.
- Crear una trayectoria (modal RHF + Zod) invalida `['trayectorias', usuarioCarreraId]`.

### Query keys

| Key | Propósito |
|---|---|
| `['planificacion', 'periodos-paginado', usuarioCarreraId]` | Planificaciones independientes paginadas |
| `['trayectorias', usuarioCarreraId]` | Lista de trayectorias |
| `['planificacion']` | Planificaciones (se invalida al eliminar trayectoria o período) |

## TrayectoriaPage (detalle)

### Layout

- La página **no genera scroll del documento**: al montar agrega `scrollbar-none` y `overflow: hidden` a `html` y `body` (guardando y restaurando los valores previos al desmontar). El root ocupa exactamente el alto visible: `100dvh` menos el padding del layout (`7rem` + `env(safe-area-inset-top)` en móvil, `4rem` desde `md`), en columna y con `overflow-hidden`.
- El `PageHeader` es `shrink-0`; el árbol se envuelve en `min-h-0 flex-1` y su `Card` es `flex h-full min-h-0 flex-col`, de modo que el encabezado del árbol queda fijo y solo el lienzo se desplaza.
- No hay botón global «Nueva planificación» en el header. Las planificaciones se crean desde «Continuar desde acá» en los conectores del árbol o desde «Crear primera planificación» en el estado vacío. El menú de acciones contiene «Editar trayectoria» y «Eliminar trayectoria».

### Componentes

- **Árbol / línea de tiempo** (`ArbolTrayectoria`) que renderiza el árbol de `GET /trayectorias/:id/arbol`. Cada nodo es una card `Card interactive` con badge año/instancia, excepción si aplica, nombre, cantidad de materias, horas semanales si están disponibles, **todas** las materias planificadas (sin recorte) y «Abrir».
- **Continuar desde acá** vive en el conector entre nodos (botón accesible con `aria-label="Continuar desde …"`), no dentro de cada card.
- **Responsive:** en escritorio (`md+`) el árbol es horizontal con pan en ambos ejes dentro de un lienzo `overflow-auto`; en móvil es una secuencia vertical con scroll interno propio (`overflow-y-auto`).

### Manejo de cambio de carrera

- `useEffect` que observa `trayectoriasList`. Si al cargar la lista filtrada por `usuarioCarreraId` la trayectoria actual no existe, redirige a `/planificaciones?modo=trayectorias` con `replace: true`.

### Refetch del árbol

`useArbolTrayectoria` usa `refetchOnMount: 'always'` para que cada vez que se monta la página (por ejemplo al volver de `PlanificacionPage` tras editar materias), el árbol se refetchea automáticamente y muestra datos actualizados.

### Creación de período sucesivo

`handleCrearSucesivo` llama `planificacionService.crearPeriodo` con `trayectoriaId` y opcionalmente `planificacionOrigenId`. Al éxito:

| Query invalidada | Key |
|---|---|
| Periodos de la trayectoria | `['trayectoria', trayectoriaId]` |
| Árbol | `['trayectoria-arbol', trayectoriaId]` |
| Lista de trayectorias | `['trayectorias', usuarioCarreraId]` |
| Planificaciones | `['planificacion']` |

Luego navega a `/planificacion/:nuevoPeriodoId`.

### Eliminación de período (desde `PlanificacionPage`)

El modal de confirmación advierte que, si la planificación pertenece a una trayectoria, también se eliminarán todas las planificaciones que continúan después de esta en la cadena (la FK `planificacion_origen_id` tiene `ON DELETE CASCADE`). Al confirmar:

1. `setPeriodoActivo(null)` — desactiva queries que dependen del período.
2. `planificacionService.eliminarPeriodo(periodoId)` — DELETE HTTP.
3. En `.then()`:
   - `invalidateQueries(['trayectoria'])` — refresca contador y datos de trayectoria.
   - `invalidateQueries(['trayectorias'])` — refresca contador en lista.
   - `invalidateQueries(['trayectoria-arbol'])` — refresca el árbol de bifurcaciones.
   - `invalidateQueries(['planificacion'])` — refresca queries de planificación.
   - `navigate(destinoVolver, { replace: true })` — vuelve a la trayectoria (`/trayectoria/:id`) o a `/planificaciones` según corresponda, sin usar el historial.

Esto funciona sin 404s porque el backend retorna `[]` en vez de error cuando el período no existe.

## ArbolTrayectoria

### Cabecera

- Texto explicativo («Cada nodo es una planificación; las líneas indican qué período continúa a cuál. Arrastrá el lienzo para moverte.»), leyenda «Continuidad» y controles de **zoom**:
  - Botones icon-only de 40×40 px (`zoomOut` / `zoomIn` de Lucide) con `aria-label` «Alejar árbol» / «Acercar árbol», `title`, foco visible y estado `disabled` en los límites.
  - Porcentaje actual en `font-mono tabular-nums` con `aria-live="polite"`.
  - Rango 50 %–200 % en pasos de 25 %; se aplica con la propiedad CSS `zoom` sobre el contenido, tanto en el árbol horizontal como en el vertical, de modo que el scroll interno se recalcula automáticamente.
- El `Card` es `flex h-full min-h-0 flex-col overflow-hidden`; la cabecera es `shrink-0`.

### Pan y scroll

- En escritorio (`md+`) el lienzo es `overflow-auto` con `scrollbar-none` (barras ocultas), `touch-none`, `select-none`, `overscroll-contain` y `cursor-grab` / `cursor-grabbing` según el arrastre.
- El desplazamiento se hace con Pointer Events (botón izquierdo, listeners en `document` para `pointermove`, `pointerup` y `pointercancel`), moviendo `scrollLeft` y `scrollTop` en ambos ejes. Umbral de 4 px para distinguir click de arrastre; si hubo arrastre se suprime el click siguiente con `onClickCapture` para no abrir una card sin querer.
- En móvil el timeline vertical está dentro de un contenedor `overflow-y-auto` con `scrollbar-none`.
- No hay handlers `wheel` custom: la rueda conserva el scroll nativo del contenedor.

### Cards y conectores

Cada card de período (`w-full md:w-72 md:shrink-0`) muestra:

- Badge año/instancia y, si corresponde, badge «Excepción».
- Nombre del período.
- Cantidad de materias y horas semanales (`h/sem`).
- Lista completa de materias planificadas (bullet `accent-primary`).
- «Abrir» con chevron como affordance de la card clickeable.

Los conectores usan líneas finas `bg-accent-primary/35` y el botón «Continuar desde acá» entre padre e hijos.

## NuevoPeriodoModal

Acepta props opcionales `trayectoriaId` y `planificacionOrigenId`. Cuando `trayectoriaId` está presente, el modal sabe que se trata de una planificación sucesiva (no independiente).

### Auto-set de año al continuar

Al abrirse el modal (`useEffect` con `isOpen`), se resetea el formulario con el año adecuado según la planificación de origen:

| Instancia origen | Año por defecto |
|---|---|
| Verano | `origenAnio` (mismo año) |
| 1er Cuatrimestre | `origenAnio` (mismo año) |
| 2do Cuatrimestre | `origenAnio + 1` (año siguiente) |

Esto evita que al continuar una planificación de 2do Cuatrimestre no haya instancias disponibles en el mismo año.

## Cards con chip de contador

| Página/Sección | Chip |
|---|---|
| `PlanificacionesPage` título | `PageHeader` con carrera activa; sin contador |
| `TrayectoriaCard` | cantidad de planificaciones (texto, no chip) |
| `PlanificacionesPage` | total de planificaciones independientes (paginado) |
| `CarreraDetailPage` "Plan de estudios" | total de materias del plan |
| `CarreraDetailPage` cada "N° Año" | materias de ese año |
| `CarreraDetailPage` cada "N° Cuatrimestre" | materias de ese cuatrimestre |
| `PlanEstudiosAdmin` "Materias en el plan" | materias en el plan |
| `MateriaCorrelativasAdmin` "Correlativas actuales" | correlativas actuales |
