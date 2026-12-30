# Página Plan de Estudios — Especificación Técnica (implementada)

> **Estado de implementación:** ✅ Completa. `CarrerasPage` delega a `components/carrera/CarrerasPage`,
> que lista las inscripciones del usuario (activas e inactivas por separado, cada una con `useInfiniteQuery`
> y botón "Ver más") y las carreras disponibles del catálogo (también paginadas con "Ver más").
> Cada `CarreraCard` solo tiene el botón **Ver plan de estudios** que navega a `/carreras/:id`.
> Las acciones de inscripción/desinscripción/eliminación están en `CarreraDetailPage`.
> `CarreraDetailPage` muestra el plan vía `usePlanEstudios`. El progreso del usuario (estado, nota, tipo)
> se mergea por la **inscripción de la carrera que está en la URL**, no por la carrera activa del navbar.
> Vistas árbol/tabla/correlativas: el toggle `Vista árbol | Vista tabla | Vista correlativas` vive en la
> **misma fila del encabezado de la card "Plan de estudios"** (junto al título y conteo de materias, con
> `flex-wrap` en móvil); en vista árbol esa fila muestra además **Expandir todo / Contraer todo**. En vista
> tabla, se muestra como **grid semántico desde `xl`** agrupado por Año → Cuatrimestre, con columnas
> N.º | Código | Materia | Créditos | Carga | Nota | Tipo | Estado; la fila completa es clickeable (foco visible
> y Enter/Espacio) y por debajo de `xl` cada materia es una ficha con materia, código, estado y nota, más un
> control accesible que expande orden, créditos, carga y tipo. En vista correlativas se muestra el grafo
> horizontal (`MapaCorrelativas`) con todas las materias y flechas entre correlativas, también en móvil con
> scroll propio e indicador (el documento no gana scroll horizontal); cada card tiene botón
> **Focus** (materia + vecinos directos) y abre `MateriaDetailModal`.
> El código de materia se muestra como `<Badge variant="info">` (badge info) en las vistas árbol y tabla.
> Incluye botón **Volver a carreras** arriba del todo. Abre `MateriaDetailModal` (info + `CorrelativasList`,
> sin nota ni tipo en el detalle del plan) al click en una materia. **Las correlativas muestran su estado real
> (Pendiente/En Proceso/Completada) en cards de un grid de 2 columnas**. Sin datos mockeados. Snackbar global para notificaciones de éxito/error.

## Estructura de Componentes (real)

```
pages/
├── CarrerasPage.tsx            # delega a components/carrera/CarrerasPage
└── CarreraDetailPage.tsx       # plan de estudios de una carrera (árbol/tabla/correlativas)

components/correlativas/
├── MapaCorrelativas.tsx        # grafo horizontal, layout dinámico, Focus y edición
├── NodoMateriaMapa.tsx         # card de materia (estado, código, nota, botón Focus)
└── LeyendaMapaCorrelativas.tsx # leyenda de estados y correlativas

components/carrera/
├── CarrerasPage.tsx            # lista inscripciones activas/inactivas + disponibles; solo "Ver plan de estudios"
├── CarreraCard.tsx             # card con badge Inscripto/Desinscripto + botón "Ver plan de estudios"
├── PlanEstudiosTree.tsx        # árbol Año → Cuatrimestre → Materia (usa Accordion)
├── MateriaDetailModal.tsx      # detalle de materia + CorrelativasList
├── CorrelativasList.tsx        # correlativas y "es correlativa de"
├── InscribirCarreraModal.tsx   # formulario de inscripción (carreras disponibles reales)
└── DesinscribirCarreraModal.tsx# modal de confirmación simple para desinscribirse

components/ui/
├── Card.tsx · Modal.tsx · Badge.tsx · Accordion.tsx · Button.tsx · Input.tsx · Select.tsx · Skeleton.tsx
├── Snackbar.tsx                # notificaciones flotantes globales

components/layout/
└── CarreraSelector.tsx         # selector de carrera activa en sidebar

hooks/
├── useCarreras.ts              # useCarreras() + useInscribirCarrera() + useDesinscribirCarrera()
│                               #   + useReactivarCarrera() + useEliminarCarreraDefinitivamente()
│                               #   + useCarreraActiva()
└── usePlanEstudios.ts          # useQuery del plan de una carrera

services/carreras.service.ts    # obtenerCarrerasDelUsuario, obtenerCarrerasDelUsuarioPaginado,
                                # obtenerCarrerasActivasDelUsuario, obtenerCarrerasActivasDelUsuarioPaginado,
                                # obtenerCarrerasInactivasDelUsuarioPaginado,
                                # obtenerCarrerasDisponiblesParaUsuario (paginado),
                                # obtenerPlanEstudios, inscribirCarrera, desinscribirCarrera,
                                # reactivarCarrera, eliminarCarreraDefinitivamente

store/
├── auth.store.ts               # sesión del usuario
├── sidebar.store.ts            # colapso del sidebar
├── carrera.store.ts            # carrera activa seleccionada (se resetea al desinscribir/eliminar)
├── planificacion.store.ts      # planificación en edición
└── notification.store.ts       # notificaciones del snackbar
```

> **Estado:** Las cards en `CarrerasPage` solo tienen el botón "Ver plan de estudios".
> Las listas de activas, inactivas y disponibles cargan con `useInfiniteQuery` paginado (12 por página)
> y muestran un botón **"Ver más"** / **"Ver más activas"** / **"Ver más desinscriptas"** al final
> cuando hay más páginas.
> Las inactivas (soft delete) muestran badge "Desinscripto" pero sin botones de acción.
> En `CarreraDetailPage`, si el usuario está inscripto se muestran dos botones:
> "Desinscribirse" (abre `DesinscribirCarreraModal` simplificado, sin escribir texto) y
> "Eliminar" (hard delete con confirmación). Si está desinscripto: "Volver a inscribirse"
> (con modal de confirmación) y "Eliminar definitivamente". Toda acción muestra notificación
> snackbar con resultado. Al desinscribir/eliminar, la carrera activa del store se resetea
> a la primera disponible o null.
> El progreso mostrado en el plan de estudios es el del **usuario autenticado** (progreso compartido
> por `usuario`, independiente de la inscripción). Se muestra siempre, incluso si el usuario no está
> inscripto en la carrera que se visualiza (p. ej. por materias compartidas entre carreras).

### Árbol de Composición

```
Ruta /carreras
└── CarrerasPage (componente)
    ├── Header "Carreras"
    ├── Mis carreras
    │   ├── Activas → CarreraCard (badge "Inscripto" + "Ver plan de estudios")
    │   │   └── [si hay más] "Ver más activas"
    │   └── Desinscriptas → CarreraCard (badge "Desinscripto" + "Ver plan de estudios")
    │       └── [si hay más] "Ver más desinscriptas"
    └── Carreras disponibles → CarreraCard (solo "Ver plan de estudios")
        └── [si hay más] "Ver más"

 Ruta /carreras/:id
└── CarreraDetailPage
    ├── PageHeader hero: BackButton (to="/carreras") + nombre + descripción + badge de estado + metadatos
    │   (años, materias, créditos totales, fecha de inscripción)
    │   ├── Si inscripto: primaria "Continuar progreso" (setea usuarioCarreraId) + DropdownMenu ("Desinscribirse", "Eliminar definitivamente")
    │   ├── Si desinscripto: primaria "Volver a inscribirse" + DropdownMenu ("Eliminar definitivamente")
    │   └── Si no inscripto: primaria "Inscribirse a esta carrera"
    ├── SistemaCreditosCard (Accordion plegable con enlace a /creditos)
    ├── Plan de estudios (card con título + conteo + Toggle de vistas en el header; Expandir/Contraer solo vista árbol)
    │   ├── Vista árbol: Accordion Año → Cuatrimestre → MateriaRow (con StatusBadge)
    │   ├── Vista tabla: grid semántico desde xl agrupado por Año → Cuatrimestre. Columnas: N.º | Código | Materia | Créditos | Carga | Nota | Tipo | Estado; en móvil ficha con expansión accesible
    │   └── Vista correlativas: MapaCorrelativas (grafo, Focus por card, modal sin nota; también en móvil con scroll propio)
    ├── InscribirCarreraModal
    ├── DesinscribirCarreraModal (confirmación simple)
    ├── Modal hard delete + Modal reactivar
    └── MateriaDetailModal

Global
└── Snackbar (notificaciones success/error/info con auto-dismiss)
```

---

## Manejo del Estado Local

### `useCarreras` (`hooks/useCarreras.ts`)

`CarrerasPage` usa `useInfiniteQuery` directamente (tres queries separadas para activas, inactivas y disponibles).
El hook `useCarreras` ya no existe como query; los hooks exportados son mutaciones:

```typescript
export function useInscribirCarrera() {
    const queryClient = useQueryClient();
    const usuario = useAuthStore((s) => s.usuario);
    const usuarioId = usuario?.id ?? usuario?.usuarioId;
    return useMutation({
        mutationFn: (data: InscribirCarreraDto) => carrerasService.inscribirCarrera(usuarioId!, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['carreras', 'activas', usuarioId] });
            queryClient.invalidateQueries({ queryKey: ['carreras', 'inactivas', usuarioId] });
            queryClient.invalidateQueries({ queryKey: ['carreras', 'disponibles', usuarioId] });
        },
    });
}
```

Cada lista en CarrerasPage se maneja con `useInfiniteQuery`:

```typescript
const activas = useInfiniteQuery({
    queryKey: ['carreras', 'activas', usuarioId],
    queryFn: ({ pageParam }) => carrerasService.obtenerCarrerasActivasDelUsuarioPaginado(usuarioId!, pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled: !!usuarioId,
});
```

### `usePlanEstudios` (`hooks/usePlanEstudios.ts`)

```typescript
export function usePlanEstudios(carreraId: number | undefined, usuarioId?: number | null) {
    return useQuery({
        queryKey: ['plan-estudios', carreraId, usuarioId],
        queryFn: () => carrerasService.obtenerPlanEstudios(carreraId!, usuarioId),
        enabled: !!carreraId,
    });
}
```

---

## Comportamiento UX/UI

### PlanEstudiosTree — Árbol de Materias

Usa `Accordion` anidados (controlados vía props `open`/`onOpenChange`): `AnioAccordion`
(1° Año, 2° Año, …) → `CuatrimestreAccordion` (1° Cuatrimestre, …) → `MateriaRow`. Cada materia
muestra orden, nombre, código (como `<Badge variant="info">` badge info), créditos y carga
horaria, y un `StatusBadge` con el estado del usuario (`estadoUsuario` como string directo).
El componente recibe `expandirSignal` / `contraerSignal`
(números) que disparan expandir/contraer todo vía `useEffect`. Click en una materia abre
`MateriaDetailModal`. Los botones "Expandir todo / Contraer todo" viven en el header de la card
"Plan de estudios" (en `CarreraDetailPage`), no dentro del árbol.

### MateriaDetailModal — Detalle de Materia

Muestra código, créditos, carga horaria, `StatusBadge` con el texto del estado, descripción y
`CorrelativasList`. `CorrelativasList` renderiza dos secciones: "Correlativas (para cursar esta
materia)" y "Es correlativa de". Cada sección es un **grid de 2 columnas** (`grid-cols-1 sm:grid-cols-2`)
y cada elemento es una card vertical con: nombre de la materia, línea de código + créditos y el
`StatusBadge` con el **estado real del usuario** para esa materia correlativa (Pendiente / En Proceso /
Completada). El backend devuelve `estadoUsuario`, `nota` y `tipoAprobacion` para cada correlativa en
`GET /carreras/:id/plan-estudios` (la nota y el tipo no se muestran en estas cards).

### InscribirCarreraModal

Formulario RHF + Zod (`carreraId`, `fechaInicio`). El `Select` de carrera se llena con las carreras
disponibles reales vía `carrerasService.obtenerCarrerasDisponibles()` (filtra las ya inscriptas). El
`onSubmit` invoca `useInscribirCarrera` (POST `/usuarios/:id/carreras`), invalida las queries de carreras
y disponibles, y cierra el modal.

### Interacciones

| Acción | Comportamiento |
|---|---|
| Click en materia (árbol, tabla o correlativas) | Abre `MateriaDetailModal` con info + correlativas (sin nota) |
| Click "Inscribirse" | Abre `InscribirCarreraModal` → POST + invalidar queries + snackbar success |
| Click "Desinscribirse" (detail) | Abre `DesinscribirCarreraModal` (confirmación simple) → DELETE + snackbar + reset store |
| Click "Eliminar" (detail) | Abre modal de confirmación hard delete → DELETE definitivo + snackbar + reset store |
| Click "Volver a inscribirse" | Abre modal de confirmación → PATCH reactivar + snackbar |
| Click en BackButton | Navega explícitamente a `/carreras` (no usa `navigate(-1)`) |
| Cambio árbol/tabla/correlativas | `SegmentedControl` en el header de "Plan de estudios" (envuelve en móvil) |
| Expandir/Contraer todo | Botones en el header de "Plan de estudios" (solo vista árbol) |
| "Ver más" en CarrerasPage | `fetchNextPage()` de `useInfiniteQuery`, carga siguiente página |
| Vista tabla | Grid semántico (`role="table"`) desde `xl` agrupado por Año → Cuatrimestre; fila completa clickeable con foco y Enter/Espacio; en móvil ficha con control accesible que expande detalles |
| Vista correlativas | Grafo horizontal; Focus deja la materia + vecinos directos |
| Focus en card | Alterna el foco; cards aisladas no muestran el botón |

### Estados

| Estado | Comportamiento |
|---|---|
| Cargando | `Skeleton` con la estructura de tarjetas/acordeones |
| Carrera sin materias | `EmptyState` / mensaje en la vista |
| Usuario sin carreras | Mensaje "Aún no estás inscripto" en la sección Mis carreras |
| Error en mutación | Snackbar tipo `error` con mensaje descriptivo |
| Éxito en mutación | Snackbar tipo `success` (3s auto-dismiss) |

> **Gestión de catálogo (admin):** crear carreras, crear materias en el catálogo global y
> asignar correlativas se especifica en `docs/backend/admin-carreras-materias-module.md`.
> La UI de administración ya está implementada en `/admin` (tabs Carreras / Materias / Plan / Correlativas).
