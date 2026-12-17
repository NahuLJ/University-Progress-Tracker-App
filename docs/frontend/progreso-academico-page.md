# Página Progreso Académico — Especificación Técnica (implementada)

> **Estado de implementación:** ✅ Completa. `ProgresoPage` resuelve la carrera activa con
> `useCarreraActiva()`, muestra `CarrerasResumenList` (selector con 1+ carrera), filtros con debounce,
> y toggle `Vista lista | Vista correlativas` persistido con `useLocalStorage`. La vista lista
> (`ProgresoTree`) agrupa por año → cuatrimestre; cada fila usa pencil para abrir `EditarProgresoModal`
> (con validación 4/7 según tipo). La vista correlativas (`MapaCorrelativas`) muestra el grafo horizontal
> con edición desde las cards, notas visibles y Focus por card. **Si la carrera seleccionada está inactiva,
> se muestra un aviso y se ocultan los controles de edición**. Sin datos mockeados.

## Estructura de Componentes (real)

```
pages/
└── ProgresoPage.tsx            # orquesta filtros + vistas lista/correlativas (carrera activa vía useCarreraActiva())

components/correlativas/
├── MapaCorrelativas.tsx        # grafo horizontal con edición, notas y Focus
├── NodoMateriaMapa.tsx         # card de materia
└── LeyendaMapaCorrelativas.tsx # leyenda y contador de materias visibles

components/progreso/
├── ProgresoTree.tsx            # árbol Año → Cuatrimestre con header de columnas + filas
├── MateriaProgresoRow.tsx      # fila con chip de estado + pencil (editar modal) + trash (reset)
├── EditarProgresoModal.tsx     # modal para cambiar estado/nota/tipo con validación
├── Filtros.tsx                 # FiltroEstado + FiltroBusqueda (debounce 300ms)
├── CarrerasResumenList.tsx     # tarjetas por carrera; selector de carrera activa (1+ carrera)
└── index.tsx                   # barrel export

components/ui/
├── Card.tsx · Skeleton.tsx · Button.tsx · Accordion.tsx · Icon.tsx · Select.tsx

hooks/
├── useProgreso.ts              # useQuery + useMutation + auto-init + filtros (estado/búsqueda)
└── useCarrerasResumen.ts       # resumen por carrera (GET /estadisticas/carreras-resumen)

services/progreso.service.ts     # obtenerProgreso (GET /progreso?usuarioCarreraId=),
                                  # actualizarProgreso (PATCH /progreso/:id, envía { ...data, carreraId }),
                                  # inicializarProgreso (POST /progreso/inicializar)
```

> **Estado:** `ProgresoPage` resuelve la carrera activa con `useCarreraActiva()` (empty state si no hay
> carreras). Usa `Filtros` (`FiltroEstado`/`FiltroBusqueda` con debounce), el toggle
> `Vista lista | Vista correlativas` (`SegmentedControl`), `ProgresoTree` para la vista lista
> (árbol Año → Cuatrimestre), `MapaCorrelativas` para la vista correlativas y `CarrerasResumenList`
> (selector de carrera activa con 1+ carrera; se muestra aunque haya una sola). `ProgresoTree` tiene
> botones **Expandir todo / Contraer todo** alineados a la derecha. La vista correlativas recibe
> `progresosTodos` (sin filtros), muestra notas y usa Focus por card (materia + vecinos directos).
> Maneja error de la query con `QueryError` + botón reintentar.
> `ProgresoPage` se exporta como `export default` (para el lazy import en `routes/lazy-pages.tsx`).
> La inicialización de registros de progreso es automática al entrar sin datos previos.

### Árbol de Composición

```
MainLayout
└── ProgresoPage
    ├── Header "Progreso Académico"
    ├── CarrerasResumenList (con 1+ carrera: tarjetas + selector de activa)
    ├── Card: Badges de totales (completadas / en proceso / pendientes)
    ├── Barra de filtros: FiltroEstado (pills) + FiltroBusqueda (input debounce)
    ├── SegmentedControl: Vista lista | Vista correlativas
    └── {carreraInactiva ? (
            Card de aviso: "Carrera inactiva - No se pueden modificar progresos"
          ) : vista === 'lista' ? (
            ProgresoTree (árbol por año y cuatrimestre)
                ├── Accordion "N° Año"
                │   └── Accordion "N° Cuatrimestre"
                │       ├── Header: Nro | Materia | Código | Créd. | Estado | Nota | Tipo | (acciones)
                │       └── MateriaProgresoRow (por cada materia)
          ) : (
            MapaCorrelativas (grafo horizontal, edición, notas, Focus)
          )}
```

---

## Manejo del Estado Local — `useProgreso`

```typescript
export function useProgreso(usuarioCarreraId: number | null, carreraId?: number | null) {
    const [filtroEstado, setFiltroEstado] = useState('todas');
    const [busqueda, setBusqueda] = useState('');
    const queryClient = useQueryClient();
    const initializedRef = useRef<Set<number>>(new Set());

    const { data: progresos, isLoading, error } = useQuery({
        queryKey: ['progreso', usuarioCarreraId],
        queryFn: () => progresoService.obtenerProgreso(usuarioCarreraId!),
        enabled: !!usuarioCarreraId,
    });

    // Auto-init: crea registros Pendiente cuando la consulta devuelve vacío.
    // Invalida todas las queries globales porque el progreso es compartido entre carreras.
    useEffect(() => {
        if (!usuarioCarreraId || isLoading || error || !progresos || progresos.length > 0) return;
        if (initializedRef.current.has(usuarioCarreraId)) return;
        initializedRef.current.add(usuarioCarreraId);
        progresoService.inicializarProgreso(usuarioCarreraId).then(() => {
            queryClient.invalidateQueries({ queryKey: ['progreso'] });
            queryClient.invalidateQueries({ queryKey: ['estadisticas'] });
            queryClient.invalidateQueries({ queryKey: ['plan-estudios'] });
            queryClient.invalidateQueries({ queryKey: ['planificacion'] });
        });
    }, [usuarioCarreraId, progresos, isLoading, error, queryClient]);

    const mutation = useMutation({
        mutationFn: ({ id, data }: { id: number; data: ActualizarProgresoDto }) => {
            if (carreraId == null) {
                throw new Error('Carrera no disponible para guardar el progreso');
            }
            return progresoService.actualizarProgreso(id, data, carreraId);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['progreso'] });
            queryClient.invalidateQueries({ queryKey: ['estadisticas'] });
            queryClient.invalidateQueries({ queryKey: ['plan-estudios'] });
            queryClient.invalidateQueries({ queryKey: ['planificacion'] });
            addNotification('Progreso actualizado', 'success');
        },
        onError: (error) => {
            const mensaje = error.response?.data?.message ?? 'Error al actualizar el progreso';
            addNotification(mensaje, 'error');
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => progresoService.eliminarProgreso(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['progreso'] });
            queryClient.invalidateQueries({ queryKey: ['estadisticas'] });
            queryClient.invalidateQueries({ queryKey: ['plan-estudios'] });
            queryClient.invalidateQueries({ queryKey: ['planificacion'] });
            addNotification('Registro eliminado', 'success');
        },
    });

    const progresosFiltrados = progresos?.filter((p) =>
        (filtroEstado === 'todas' || p.estado.nombre === filtroEstado) &&
        p.materia.nombre.toLowerCase().includes(busqueda.toLowerCase()),
    );

    const totales = {
        completadas: progresos?.filter(p => p.estado.nombre === 'Completada').length ?? 0,
        enProceso:   progresos?.filter(p => p.estado.nombre === 'En Proceso').length ?? 0,
        pendientes:  progresos?.filter(p => p.estado.nombre === 'Pendiente').length ?? 0,
    };

    return { progresos: progresosFiltrados, totales, filtroEstado, setFiltroEstado,
             busqueda, setBusqueda, actualizar: (id, data) => mutation.mutate({ id, data }),
             eliminar: (id) => deleteMutation.mutate(id),
             isLoading, isSaving: mutation.isPending || deleteMutation.isPending, error };
}
```

`isLoading` refleja solo la carga inicial de datos (no incluye `mutation.isPending`), y `isSaving`
se usa para deshabilitar botones durante la mutación sin mostrar el skeleton ni colapsar los acordeones.

### Fila Individual — `MateriaProgresoRow`

Cada fila ya no edita en línea. Usa:
- **Chip de estado** con color (verde/amarillo/rojo), punto de color y nombre
- **Chip de código** (`.codigo-chip`) para el código de la materia: mono, uppercase, fondo `bg-bg-surface-secondary`, borde `hairline` y texto acento primario
- **Chip de nota** (`.nota-chip`) con color según rango: rojo (4-6), ámbar (7-8), verde (9-10)
- **Chip de tipo de aprobación** (`.tipo-chip-final`/`.tipo-chip-promo`): badge "Final" (acento primario) o "Promoción" (cyan)
- **Click en nombre de materia** → abre `MateriaDetailModal` con correlativas filtradas por `carreraId` (heredado desde `ProgresoPage` → `ProgresoTree` → `MateriaProgresoRow`). Las correlativas muestran su estado real (`estadoUsuario`) consultado desde el `progresoMap` (materiaId → estado) construido en `ProgresoPage`, en lugar del antiguo valor hardcodeado `'Pendiente'`.
- **Pencil icon** → abre `EditarProgresoModal` para cambiar estado/nota/tipo
- **Trash icon** (solo si no es Pendiente) → modal de confirmación para resetear a Pendiente

> **Estilos (CSS Suizo):** las clases `.nota-chip`, `.nota-baja|media|alta`, `.tipo-chip-final|promo` y
> `.codigo-chip` están definidas en `src/index.css` (capa `components`). Los chips de nota usan
> `border` + fondo al 15% + texto de acento, consistente con los badges del tema.

Columnas: Nro (1) | Materia (3) | Código (2) | Créd. (1) | Estado (2) | Nota (1) | Tipo (1) | acciones (1).

### EditarProgresoModal

Modal con `Select` de estado (dropdown personalizado), y condicionalmente nota (input numérico) y tipo (`Select` Final/Promoción).
Valida que la nota cumpla el mínimo según el tipo seleccionado (7 para Promoción, 4 para Final).
Los `Select` usan el componente personalizado con dropdown de altura fija y scroll.

---

## Comportamiento UX/UI

### ProgresoTree — Vista Lista

Vista árbol con acordeones Año → Cuatrimestre (controlados vía props `open`/`onOpenChange`).
Cada cuatrimestre tiene un header de columnas:
Nro | Materia | Código | Créd. | Estado | Nota | Tipo | (acciones). Los datos vienen del backend
con `anio`, `cuatrimestre` y `orden` incluidos en la respuesta de `GET /progreso`. En la parte superior
derecha tiene los botones **Expandir todo / Contraer todo** que abren/cierran todos los años y
cuatrimestres a la vez.

> **Fix:** Los acordeones de cuatrimestre ahora usan clave compuesta `${anio}-${cuatrimestre}`
> en lugar de solo el número de cuatrimestre, evitando que al abrir "1° Cuatrimestre" de un año
> se abra también en otros años.

### Vista Correlativas — `MapaCorrelativas`

Grafo horizontal de todas las materias del plan agrupadas por año/cuatrimestre, con flechas ortogonales
desde cada correlativa hacia su dependiente. Cada card muestra estado, código y nota (colores por rango)
y permite editar el progreso desde el propio grafo; también abre `MateriaDetailModal` al pulsar el nombre.
Cada card con al menos una correlativa tiene botón **Focus**, que deja visible la materia enfocada y
únicamente sus vecinos directos (sin cierre transitivo); volver a pulsarlo muestra el grafo completo.
La vista no aplica los filtros de la vista lista y se persiste en `localStorage`.

### Validaciones del Lado del Cliente

| Regla | Comportamiento |
|---|---|
| Promoción con nota < 7 | Error en el modal (borde rojo) |
| Final con nota < 4 | Error en el modal (borde rojo) |
| Resetear materia | Modal de confirmación; llama a `onSave({ estado: 'Pendiente' })` |
| Error de correlativas del backend | El backend rechaza; el snackbar muestra el mensaje exacto del error |
| Búsqueda | `Filtros.FiltroBusqueda` aplica debounce de 300ms y filtra el árbol |

### Estados de la Página

| Estado | Comportamiento |
|---|---|
| Cargando | `ProgresoSkeleton`: 10 filas simuladas |
| Sin resultados tras filtrar | `ProgresoTree` muestra "No hay materias para mostrar" |
| Cambio de carrera | `useProgreso` refetch por `queryKey` (mismo progreso compartido, filtrado al plan de la carrera nueva) + auto-init si es necesario; `carreraId` se actualiza para los envíos del modal |
| Sin carrera activa | `EmptyState` con enlace a "Ver carreras" |
| Carrera inactiva | Se muestra card de aviso (rojo) indicando que no se pueden editar progresos; botones Expandir/Contraer, filtros y `ProgresoTree` se ocultan |
