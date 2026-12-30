# Página Progreso Académico — Especificación Técnica (implementada)

> **Estado de implementación:** Completa. `ProgresoPage` resuelve la carrera activa con
> `useCarreraActiva()`, muestra `CarrerasResumenList` (selector con 1+ carrera), filtros con debounce,
> y toggle `Árbol | Tabla | Correlativas` persistido con `useLocalStorage` (el valor interno de la vista
> árbol sigue siendo `lista` por compatibilidad). La vista árbol
> (`ProgresoTree`) agrupa por año → cuatrimestre; cada fila usa pencil para abrir `EditarProgresoModal`
> (con validación 4/7 según tipo). La vista tabla usa `ProgresoTable` (grid semántico desde `xl`).
> La vista correlativas (`MapaCorrelativas`) muestra el grafo horizontal
> con edición desde las cards, notas visibles y Focus por card. **Si la carrera seleccionada está inactiva,
> se muestra un aviso y se deshabilita la edición: la vista árbol usa `readOnly` para ocultar las acciones
> por fila y la vista correlativas no recibe `onEditarProgreso`.** Los filtros y las vistas permanecen
> visibles. Sin datos mockeados.

## Estructura de Componentes (real)

```
pages/
└── ProgresoPage.tsx            # orquesta filtros, vistas y modales (carrera activa vía useCarreraActiva())

components/progreso/
├── ProgresoTree.tsx            # árbol Año → Cuatrimestre con header de columnas + filas; recibe readOnly
├── MateriaProgresoRow.tsx      # fila con chips, nombre como botón + pencil + trash; reset con Modal compartido
├── EditarProgresoModal.tsx     # modal para cambiar estado/nota/tipo con validación; usa el Modal común
├── CompletarMateriaModal.tsx   # modal para completar nota/tipo; usa el Modal común
├── Filtros.tsx                 # FiltroEstado (SegmentedControl) + FiltroBusqueda (debounce 300ms, limpieza nativa del input search)
├── CarrerasResumenList.tsx     # tarjetas por carrera accesibles por teclado; selector de carrera activa
└── index.tsx                   # barrel export

components/correlativas/
├── MapaCorrelativas.tsx        # grafo horizontal con edición opcional, notas y Focus
├── NodoMateriaMapa.tsx         # card de materia
└── LeyendaMapaCorrelativas.tsx # leyenda y contador de materias visibles

components/correlativas/
└── MateriaDetailModal.tsx      # detalle de materia y correlativas reales

components/ui/
├── Card.tsx · Skeleton.tsx · Button.tsx · Accordion.tsx · Icon.tsx · Select.tsx · SegmentedControl.tsx · Modal.tsx

components/common/
└── EmptyState.tsx · QueryError.tsx

hooks/
├── useProgreso.ts              # useQuery + useMutation + auto-init + filtros (estado/búsqueda)
├── useCarrerasResumen.ts       # resumen por carrera (GET /estadisticas/carreras-resumen)
├── usePlanEstudios.ts          # plan de estudios (para la vista correlativas)
└── useLocalStorage.ts          # persistencia de la vista ('progreso-vista')

services/progreso.service.ts     # obtenerProgreso (GET /progreso?usuarioCarreraId=),
                                  # actualizarProgreso (PATCH /progreso/:id, envía { ...data, carreraId }),
                                  # inicializarProgreso (POST /progreso/inicializar)
```

> `ProgresoPage` usa `Filtros` (`FiltroEstado` es un `SegmentedControl`; `FiltroBusqueda` tiene debounce
> de 300ms, sincroniza con el estado externo y usa la X nativa de `<input type="search">` para limpiar,
> sin botón custom duplicado), el toggle `Árbol | Tabla | Correlativas` (`SegmentedControl` con navegación
> por teclado) y `CarrerasResumenList` (se muestra aunque haya una sola carrera). Los controles se organizan en dos
> filas: búsqueda + selector de vista, y en vista árbol filtro de estado + botones **Expandir todo /
> Contraer todo**. La vista correlativas recibe `progresosTodos` (sin filtros), muestra notas y usa Focus
> por card (materia + vecinos directos). Maneja error de la query con `QueryError` + botón reintentar.
> `ProgresoPage` se exporta como `export default` (para el lazy import en `routes/lazy-pages.tsx`).
> La inicialización de registros de progreso es automática al entrar sin datos previos.

### Árbol de Composición

```
MainLayout
└── ProgresoPage
    ├── Header "Progreso Académico" (título text-2xl)
    ├── CarrerasResumenList (tarjetas seleccionables con teclado + carrera activa)
    ├── Card "Distribución de Estados" + ProgresoStatsBar (totales)
    ├── Fila 1 de controles: [FiltroBusqueda si vista árbol/tabla] + SegmentedControl Árbol | Tabla | Correlativas
    ├── Fila 2 (solo vista árbol): FiltroEstado (SegmentedControl) + Expandir todo / Contraer todo
    ├── Si carreraInactiva: Card de aviso (rojo)
    └── vista === 'lista' ? (
            ProgresoTree (árbol por año y cuatrimestre; readOnly si carrera inactiva)
                ├── Accordion "N° Año"
                │   └── Accordion "N° Cuatrimestre"
                │       ├── Header: Nro | Materia | Código | Créd. | Estado | Nota | Tipo | (acciones)
                │       └── MateriaProgresoRow (por cada materia)
        ) : (
            Card con estados de carga/error + MapaCorrelativas (grafo horizontal, notas, Focus,
            edición solo si la carrera está activa)
        )
```

---

## Manejo del Estado Local — `useProgreso`

```typescript
export function useProgreso(usuarioCarreraId: number | null, carreraId?: number | null) {
    const [filtroEstado, setFiltroEstado] = useState<string>('todas');
    const [busqueda, setBusqueda] = useState('');
    const queryClient = useQueryClient();
    const initializedRef = useRef<Set<number>>(new Set());

    const { data: progresos, isLoading, error } = useQuery({
        queryKey: ['progreso', usuarioCarreraId],
        queryFn: () => progresoService.obtenerProgreso(usuarioCarreraId!),
        enabled: !!usuarioCarreraId,
    });

    // Auto-init: crea registros Pendiente cuando la consulta devuelve vacío.
    // Invalida las queries globales porque el progreso es compartido entre carreras.
    useEffect(() => {
        if (!usuarioCarreraId || isLoading || error || !progresos) return;
        if (initializedRef.current.has(usuarioCarreraId)) return;
        initializedRef.current.add(usuarioCarreraId);
        progresoService.inicializarProgreso(usuarioCarreraId).then(() => {
            queryClient.invalidateQueries({ queryKey: ['progreso'] });
            queryClient.invalidateQueries({ queryKey: ['estadisticas'] });
            queryClient.invalidateQueries({ queryKey: ['plan-estudios'] });
            queryClient.invalidateQueries({ queryKey: ['planificacion'] });
        });
    }, [usuarioCarreraId, progresos, isLoading, error, queryClient]);

    // mutation y deleteMutation invalidan ['progreso'], ['estadisticas'], ['plan-estudios'] y
    // ['planificacion']; notifican éxito o error vía notification.store.
    // progresosTodos conserva la lista completa sin filtrar (para la vista correlativas).
    // progresosFiltrados aplica filtroEstado y búsqueda por nombre.
    // totales cuenta Completada / En Proceso / Pendiente sobre la lista completa.

    return {
        progresos: progresosFiltrados,
        progresosTodos,
        totales,
        filtroEstado,
        setFiltroEstado,
        busqueda,
        setBusqueda,
        actualizar: (id, data) => mutation.mutate({ id, data }),
        eliminar: (id) => deleteMutation.mutate(id),
        isLoading,
        isSaving: mutation.isPending || deleteMutation.isPending,
        error,
    };
}
```

`isLoading` refleja solo la carga inicial de datos (no incluye `mutation.isPending`), y `isSaving`
se usa para deshabilitar botones durante la mutación sin mostrar el skeleton ni colapsar los acordeones.

### Fila Individual — `MateriaProgresoRow`

Cada fila no edita en línea. Usa:

- **Chip de estado** con color (verde/amarillo/rojo), punto de color y nombre.
- **Chip de código** (`.codigo-chip`): mono, uppercase, fondo `bg-bg-surface-secondary`, borde `hairline` y texto acento primario.
- **Chip de nota** (`.nota-chip`) con color según rango: rojo (4-6), ámbar (7-8), verde (9-10).
- **Chip de tipo de aprobación** (`.tipo-chip-final`/`.tipo-chip-promo`): badge "Final" (acento primario) o "Promoción" (cyan).
- **Nombre de materia como `<button>`** (foco visible) → abre `MateriaDetailModal` con correlativas filtradas por `carreraId`. Las correlativas muestran su estado real (`estadoUsuario`) consultado desde el `progresoMap` (materiaId → estado) construido en `ProgresoPage`.
- **Pencil icon** (si `!readOnly`) → abre `EditarProgresoModal` para cambiar estado/nota/tipo.
- **Trash icon** (si `!readOnly` y la materia no está Pendiente) → `Modal` de confirmación para resetear a Pendiente.
- El modal de reset usa el componente `Modal` compartido (focus trap, `Escape`, bloqueo de scroll y restauración de foco).

> **Estilos (CSS Suizo):** las clases `.nota-chip`, `.nota-baja|media|alta`, `.tipo-chip-final|promo` y
> `.codigo-chip` están definidas en `src/index.css` (capa `components`). Los chips de nota usan
> `border` + fondo al 15% + texto de acento, consistente con los badges del tema.

Columnas: Nro (1) | Materia (3) | Código (2) | Créd. (1) | Estado (2) | Nota (1) | Tipo (1) | acciones (1).

### EditarProgresoModal

Modal con `Select` de estado (dropdown personalizado), y condicionalmente nota (input numérico) y tipo
(`Select` Final/Promoción). Valida que la nota cumpla el mínimo según el tipo seleccionado (7 para
Promoción, 4 para Final). Sincroniza su estado interno al abrir/cambiar props y usa el `Modal`
compartido con `Escape`, focus trap y bloqueo de scroll de fondo. Los `Select` usan el componente
personalizado con dropdown de altura fija y scroll.

---

## Comportamiento UX/UI

### ProgresoTree — Vista Árbol

Vista árbol con acordeones Año → Cuatrimestre (controlados vía props `open`/`onOpenChange`).
Cada cuatrimestre tiene un header de columnas:
Nro | Materia | Código | Créd. | Estado | Nota | Tipo | (acciones). Los datos vienen del backend
con `anio`, `cuatrimestre` y `orden` incluidos en la respuesta de `GET /progreso`.

Los botones **Expandir todo / Contraer todo** viven en la segunda fila de controles de `ProgresoPage`
(solo vista árbol), no dentro de `ProgresoTree`; incrementan `expandirSignal`/`contraerSignal` que el
árbol observa con `useRef` del agrupamiento para abrir/cerrar todos los años y cuatrimestres a la vez
sin reabrir por cambios de filtros.

- **Estado vacío real:** `No hay materias para mostrar`.
- **Estado vacío por filtros** (`hayFiltros`: búsqueda no vacía o filtro distinto de `todas`): mensaje
  `No hay materias que coincidan con la búsqueda o los filtros aplicados.` + botón **Limpiar filtros**
  que limpia búsqueda y estado.
- El `Accordion` usa altura dinámica (`grid-template-rows`), `aria-controls`, `aria-expanded`,
  `aria-hidden` e `inert` al colapsar.

> **Fix:** Los acordeones de cuatrimestre usan clave compuesta `${anio}-${cuatrimestre}`
> en lugar de solo el número de cuatrimestre, evitando que al abrir "1° Cuatrimestre" de un año
> se abra también en otros años.

### Vista Correlativas — `MapaCorrelativas`

Grafo horizontal de todas las materias del plan agrupadas por año/cuatrimestre, con flechas ortogonales
desde cada correlativa hacia su dependiente. Cada card muestra estado, código y nota (colores por rango)
y permite editar el progreso desde el propio grafo (salvo carrera inactiva); también abre
`MateriaDetailModal` al pulsar el nombre. Cada card con al menos una correlativa tiene botón **Focus**,
que deja visible la materia enfocada y únicamente sus vecinos directos (sin cierre transitivo); volver a
pulsarlo muestra el grafo completo. La vista no aplica los filtros de la vista árbol y se persiste en
`localStorage`. El botón **Focus** y el de editar progreso usan botones compactos de 28 px con área
táctil extendida invisible de ~44 px, para no superponerse con el nombre de la materia en móvil.

### CarrerasResumenList

Las tarjetas de carrera son seleccionables con `role="button"`, `tabIndex={0}`, `aria-pressed` y
`aria-label` (nombre, estado activo/inactivo y porcentaje). Se activan con click, `Enter` o `Espacio`.
La tarjeta activa se resalta con acento primario.

### Validaciones del Lado del Cliente

| Regla | Comportamiento |
|---|---|
| Promoción con nota < 7 | Error en el modal (borde rojo) |
| Final con nota < 4 | Error en el modal (borde rojo) |
| Resetear materia | Modal de confirmación compartido; llama a `onSave({ estado: 'Pendiente' })` |
| Error de correlativas del backend | El backend rechaza; el snackbar muestra el mensaje exacto del error |
| Búsqueda | `Filtros.FiltroBusqueda` aplica debounce de 300ms cancelable y sincroniza con `busqueda`; limpiar usa la X nativa de `<input type="search">` (sin botón custom duplicado) |
| Filtro de estado | `FiltroEstado` usa `SegmentedControl` con navegación por flechas, `Home`/`End` |
| Limpiar filtros | Disponible desde el control nativo del input y desde el estado vacío filtrado |

### Estados de la Página

| Estado | Comportamiento |
|---|---|
| Cargando | `ProgresoSkeleton`: header, card de totales y dos filas de controles simuladas + 10 filas |
| Sin resultados tras filtrar | `ProgresoTree` muestra "No hay materias que coincidan..." y botón **Limpiar filtros** |
| Sin materias (sin filtros) | `ProgresoTree` muestra "No hay materias para mostrar" |
| Cambio de carrera | `useProgreso` refetch por `queryKey` (mismo progreso compartido, filtrado al plan de la carrera nueva) + auto-init si es necesario; `carreraId` se actualiza para los envíos del modal |
| Sin carrera activa | `EmptyState` con enlace a "Ver carreras" |
| Carrera inactiva | Se muestra card de aviso (rojo) indicando que no se pueden modificar progresos. Las vistas y filtros permanecen visibles; `ProgresoTree` recibe `readOnly` (oculta lápiz/borrar por fila) y `MapaCorrelativas` no recibe `onEditarProgreso` |
