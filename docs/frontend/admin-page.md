# Página Administración (Admin) — Especificación Técnica (implementada)

> **Estado de implementación:** ✅ Completa. Módulo para gestión del catálogo académico
> accedido vía nav `Admin` (ruta `/admin`, privada). `AdminPage` orquesta 4 tabs (Carreras /
> Materias / Créditos / Usuarios) con `CrearCarreraModal`, `CrearMateriaModal`. El tab activo
> persiste en `localStorage` (`admin-tab`) y la página/límite en la URL (`page`, `limit`).
> Cada sección usa un panel `Card padding="none"` + `CardBody padding="none"` con el componente
> compartido `Toolbar` (`Toolbar` + `ToolbarSearch`) con la búsqueda a la izquierda, filtros y CTA
> a la derecha (sin títulos de sección redundantes con los tabs), y `DataTable`
> (`components/ui/DataTable.tsx`) para el listado: tabla semántica (`role="table"` +
> `aria-label`, encabezado `sticky top-0` en `lg+`, cabecera de acciones `sr-only`) con filas
> hover y acciones al final en `DropdownMenu`; por debajo de `lg` cada fila se convierte en ficha
> apilada con `flex-wrap`/`break-words`. Las listas incluyen inactivas por defecto
> (`incluirInactivos: true`) y el badge de estado `Activa/Inactiva` (o `Activo/Inactivo` en
> Usuarios) se muestra siempre que el dato exista. `FiltrosModal` solo gestiona ordenamiento. Los
> estados vacíos usan `EmptyState` compacto con CTA contextual y los errores mantienen `QueryError`
> + reintento.
> El código de materia usa `<Badge variant="info">` (badge info).
> El nombre de la fila **no es clickeable**; la navegación al detalle es solo desde el menú de acciones ("Ver detalle").
> Usa `useAdminCarreras`/`useAdminMaterias` (React Query) sobre los servicios
> `carrerasService`/`materiasAdminService`. Verificado end-to-end contra el backend.
> El tab **Créditos** gestiona el catálogo global de categorías y actividades con borrado lógico
> (ver `docs/implementaciones/creditos-admin-tabs-borrado-logico.md`).
> El tab **Usuarios** lista usuarios con búsqueda/filtros/paginación, edición de nombre y
> baja/restauración lógica con modal de confirmación (no permite desactivar la propia cuenta);
> el botón "Ver" abre la página de detalle `/admin/usuarios/:id` con gestión de inscripciones
> (ver `docs/implementaciones/tab-usuarios-admin.md`).
> ⚠️ El backend aún no aplica `RolesGuard`: cualquier usuario autenticado puede entrar
> (pendiente de seguridad).

## Estructura de Componentes (real)

```
pages/
└── AdminPage.tsx               # orquesta tabs + modales de creación; persiste tab activo en localStorage

components/admin/
├── AdminTabs.tsx               # tabs: Carreras | Materias | Créditos | Usuarios (exporta TabKey)
├── TablaCarreras.tsx           # Toolbar + DataTable paginados; page/limit en URL
├── TablaMaterias.tsx           # Toolbar + DataTable paginados; page/limit en URL
├── TablaUsuarios.tsx           # usuarios paginados: avatar inicial, email, fecha de registro,
│                               #   totalCarreras, edición de nombre (modal), baja/restauración
│                               #   con confirmación; deshabilita baja de la propia cuenta
├── CrearCarreraModal.tsx       # formulario CrearCarreraDto (RHF + Zod); confirma cambios sin guardar
├── CrearMateriaModal.tsx       # formulario CrearMateriaDto (RHF + Zod); confirma cambios sin guardar
├── CreditosCatalogoTabs.tsx    # sub-tabs del catálogo global: Categorías | Actividades
│                               # (tab activo en localStorage `admin-creditos-tab`)
├── CreditosCatalogoCategoriasTab.tsx  # cards de categorías: badge Activa/Inactiva, conteo de
│                               # actividades, editar + baja/restauración con modal de confirmación
├── CreditosCatalogoActividadesTab.tsx # lista agrupada por categoría (inactivas al final),
│                               # filtro por categoría, editar + baja/restauración
├── CreditoCategoriaModal.tsx   # crear/editar categoría del catálogo (useState local)
├── CreditoActividadModal.tsx   # crear/editar actividad del catálogo (categoría fija al editar)
├── PlanEstudiosEditor.tsx      # gestión de plan de estudios: lista con chip de código,
│                                 # modal para agregar materia, modal de edición de posición
│                                 # (año/cuatrimestre/nro), modal de confirmación para quitar,
│                                 # modal de errores de validación
├── CorrelativasEditor.tsx      # gestión de correlativas: selector de materia con chip,
│                                 # modal para asignar correlativa, modal de confirmación para eliminar
├── CreditosEditor.tsx          # sistema de créditos por actividades: total, categorías con mínimo,
│                                 # actividades y requisitos por carrera (ver §Créditos más abajo)
├── CarreraEditTabs.tsx         # tabs: Datos generales | Plan de estudios | Correlativas | Créditos
└── FiltrosModal.tsx            # filtros y ordenamiento (usa Select personalizado)

components/ui/
├── Card.tsx · Modal.tsx · ConfirmDialog.tsx · Select.tsx · Input.tsx · Button.tsx · Alert.tsx · Badge.tsx
├── Toolbar.tsx · DataTable.tsx

hooks/
├── useLocalStorage.ts           # hook genérico para persistir estado en localStorage
├── useAdminCarreras.ts          # crearCarrera + agregarMateriaAlPlan (mutations)
├── useAdminMaterias.ts         # listar/crear materias + asignar/quitar correlativas
├── useAdminCreditos.ts         # config del sistema de créditos de la carrera (incl. actualizarRequisitos)
├── useAdminUsuarios.ts         # listar/editar/desactivar/restaurar usuarios (admin)
├── useUsuarioDetalle.ts        # detalle de usuario: perfil + carreras activas/inactivas/disponibles
│                               #   + mutations de inscripciones (inscribir, desactivar, reactivar, eliminar)
└── useAdminCreditosCatalogo.ts # catálogo global con inactivas: queries + 8 mutations
                                # (claves propias ['creditos','catalogo',...] para no chocar con useAdminCreditos)

pages/
└── UsuarioDetailPage.tsx       # ruta /admin/usuarios/:id: perfil, badges, cards de carreras activas
                                #   e inactivas, modal de inscripción (Select + fecha), modales de
                                #   confirmación de desactivar/eliminar definitivo
services/
├── carreras.service.ts         # carrerasService.* (admin + inscripciones) + materiasAdminService.*
└── usuarios.service.ts         # usuariosAdminService.* (listarUsuariosAdmin, obtenerUsuario,
                                #   actualizarUsuario, eliminarUsuario, restaurarUsuario)
services/creditos.service.ts    # creditosService.* (catálogo + config por carrera + progreso)
types/
├── carrera.types.ts            # CrearCarreraDto, AgregarMateriaPlanDto, ActualizarMateriaPlanDto, PlanEstudios, MateriaPlanEstudios
├── materia.types.ts            # CrearMateriaDto, AsignarCorrelativaDto, MateriaDetalle
├── usuario.types.ts            # UsuarioAdminRow, UsuarioAdminFilters
└── creditos.types.ts           # CategoriaCredito, ActividadCredito, CarreraCreditosConfig, CarreraActividadConfig (con materiasRequeridas), CreditosProgreso
```

### Árbol de Composición

```
MainLayout
└── AdminPage
    ├── Header "Administración académica" + descripción
    ├── AdminTabs (Carreras | Materias | Créditos | Usuarios) — tab activo persistido en localStorage
    ├── [Tab Carreras]      Card padding="none" → CardBody padding="none"
    │                        └── TablaCarreras: Toolbar (búsqueda, Filtrar a la izquierda, CTA "Nueva carrera"
    │                            → CrearCarreraModal) + DataTable + Paginador (page/limit en URL)
    ├── [Tab Materias]      Card padding="none" → CardBody padding="none"
    │                        └── TablaMaterias: Toolbar (búsqueda, Filtrar a la izquierda, CTA "Nueva materia"
    │                            → CrearMateriaModal) + DataTable + Paginador (page/limit en URL)
    ├── [Tab Créditos]      Card padding="none" → CardBody padding="none"
    │                        └── CreditosCatalogoTabs (sub-tab en localStorage `admin-creditos-tab`)
    │                            ├── [Categorías] CreditosCatalogoCategoriasTab: Toolbar + DataTable
    │                            │                  ├── CreditoCategoriaModal (crear/editar)
    │                            │                  └── Modales de confirmación de baja/restauración
    │                            └── [Actividades] CreditosCatalogoActividadesTab: Toolbar + DataTable
    │                                               ├── CreditoActividadModal (crear/editar)
    │                                               └── Modal de confirmación de baja
    ├── [Tab Usuarios]      Card padding="none" → CardBody padding="none"
    │                        └── TablaUsuarios: Toolbar (búsqueda, Filtrar a la izquierda) + DataTable + Paginador
    │                            ├── FiltrosModal (ordenamiento; inactivos siempre incluidos)
    │                            ├── Fila: avatar inicial, nombre, email, fecha de registro, totalCarreras,
    │                            │          badge Activo/Inactivo siempre visible
    │                            ├── Acciones: Ver detalle → /admin/usuarios/:id · Editar nombre (modal)
    │                            │              Desactivar (modal confirmación) / Restaurar
    │                            └── Modal de edición de nombre (Input, minLength 2)
    ├── CrearCarreraModal · CrearMateriaModal
```

> **Página de detalle `/admin/usuarios/:id`** (`UsuarioDetailPage`): header con breadcrumb y badge
> de estado, Card "Información general" (email + fecha de registro), Card "Carreras activas" con
> botón "Inscribir en carrera" (modal con Select + fecha) y acciones de desactivar/eliminar
> definitivo (modales de confirmación), Card "Carreras inactivas" con acción de reactivar. Usa
> `useUsuarioDetalle` (queries perfil/activas/inactivas/disponibles + mutations de inscripciones).

> **Persistencia:** `AdminPage` lee/escribe el tab activo en `localStorage` bajo clave
> `admin-tab` (y el parámetro `tab` de la URL). `TablaCarreras`, `TablaMaterias` y
> `TablaUsuarios` persisten `page` y `limit` en los search params de la URL (`page`, `limit`;
> defaults 1 y 20). Al volver de una página de detalle, la última página y el tamaño de página
> se restauran automáticamente.
> `CarreraEditPage` persiste su tab activo en `localStorage` bajo clave `carrera-edit-tab`
> (validado contra `TabKey`, se guarda al cambiar).
> El debounce de búsqueda usa `search === debouncedSearch` (en lugar del patrón `isFirstRender`)
> para evitar reseteo de página al montar el componente en `<StrictMode>`.

---

## Endpoints consumidos

| Método | Ruta | Origen |
|---|---|---|
| `POST` | `/api/carreras` | `carrerasService.crearCarrera` |
| `POST` | `/api/materias` | `materiasAdminService.crearMateria` |
| `GET` | `/api/materias` | `materiasAdminService.listarMaterias` |
| `GET` | `/api/materias/:id` | `materiasAdminService.obtenerMateria` |
| `POST` | `/api/carreras/:id/materias` | `carrerasService.agregarMateriaAlPlan` |
| `PUT` | `/api/carreras/:id/materias/:carreraMateriaId` | `carrerasService.actualizarMateriaEnPlan` |
| `POST` | `/api/materias/:id/correlativas` | `materiasAdminService.asignarCorrelativa` |
| `DELETE` | `/api/materias/:id/correlativas/:correlativaId` | `materiasAdminService.eliminarCorrelativa` |
| `GET` | `/api/carreras/:id/plan-estudios` | `carrerasService.obtenerPlanEstudios` (para el árbol del plan) |

---

## Comportamiento UX/UI

### CrearCarreraModal
RHF + Zod (`nombre` 3–200, `descripcion` opcional ≤500, `duracionAnios` 1–10 con `step 0.5` y
`refine` de múltiplo de 0.5). Al guardar invoca
`useAdminCarreras().crearCarrera` → invalida `['carreras','disponibles']` (el catálogo de carreras se
refresca en el selector del plan). El campo descripción es un `<textarea>` auto-creciente con
contador de caracteres. Los formularios usan `noValidate` y muestran errores inline debajo de cada campo.

### CrearMateriaModal
RHF + Zod (`nombre`, `codigo` ≤20, `cargaHoraria` ≥1 entero, `creditos` ≥1 entero, `descripcion`
opcional ≤500). Al guardar invoca `useAdminMaterias().crearMateria` → invalida `['materias','catalogo']`.
El campo descripción es un `<textarea>` auto-creciente con contador de caracteres.

### PlanEstudiosEditor (en CarreraEditPage, tab "Plan de estudios")
1. **Lista de materias** en el plan organizada por Año → Cuatrimestre. Cada materia se muestra como
    `{nro} - {nombre}` con `<Badge variant="info">` (badge info) para el código (no muestra
   "A/C" porque ya está agrupada por año y cuatrimestre). Botones de acción por fila: lápiz
   (editar posición) y "Quitar" (modal de confirmación con advertencia de irreversibilidad).
2. **Botón "Agregar materia"** abre un `<Modal>` con:
   - `Select` del catálogo de materias disponibles (dropdown personalizado con scroll, max 192px)
   - Campos `Año`, `Cuatrimestre`, `Nro` (input numéricos con `min`/`max`)
   - Botones Cancelar / Agregar al plan
3. **Edición de posición (lápiz)** abre un `<Modal>` "Editar posición de la materia" con la materia
   seleccionada y campos `Año`, `Cuatrimestre`, `Nro` **precargados** con sus valores actuales y
   botones Cancelar / Guardar. Al guardar llama `carrerasService.actualizarMateriaEnPlan`.
4. **Validación de números (cliente)**: antes de enviar (agregar y editar) se valida que `año` y
   `nro` sean enteros > 0 y que `cuatrimestre` sea 1 o 2. Si falla, se muestra una notificación de
   error y no se envía la petición.
5. **Modal de errores de validación**: si el backend rechaza la edición (orden duplicado, correlativas
   en periodos inválidos), se abre un modal que lista cada error con viñetas y botón "Cerrar".
6. Al agregar/editar exitosamente, se invalidan las queries de plan, progreso y planificación.

### CorrelativasEditor (en CarreraEditPage, tab "Correlativas")
1. **Seleccionar materia** — `Select` del plan. Al seleccionar, muestra las correlativas actuales
   con `<Badge variant="info">` para el código de cada correlativa. Botón "Eliminar" abre modal
   de confirmación.
2. **Botón "Agregar correlativa"** (habilitado solo con materia seleccionada) abre un `<Modal>` con:
   - `Select` de materias posibles (excluye la materia actual y las ya asignadas)
   - Botones Cancelar / Asignar correlativa
3. Al asignar/eliminar exitosamente, se invalidan las queries relevantes.

### CreditosEditor (en CarreraEditPage, tab "Créditos")

Editor del **sistema de créditos por actividades** de la carrera. Usa `useAdminCreditos`
(query `['creditos', 'carrera', carreraId]` sobre `creditosService.obtenerConfiguracionCarrera`).
Especificación completa en `docs/implementaciones/sistema-de-creditos.md` §5.4. Resumen del comportamiento:

1. **Estado del sistema:** toggle "Activar sistema de créditos" + input "Total de créditos requeridos"
   + botón "Guardar total". Si el toggle está activado pero no hay total guardado, `Alert` warning:
   "Ingresá el total de créditos requeridos y presioná **Guardar total** para activar el sistema".
   Nota final separada con borde con `sum(mínimos) <= total` (error si no cumple). Sin mensajes inline
   de error/éxito del total.
2. **Desactivación:** el **modal de advertencia** al apagar el toggle solo aparece cuando el sistema ya
   existe en el backend. Si se está creando por primera vez (toggle activado, sistema aún no guardado),
   apagar el toggle vuelve al estado desactivado sin modal. El modal lista el impacto (se eliminan total,
   categorías/mínimos y actividades/requisitos de la carrera; el catálogo global no se borra; el progreso
   de usuarios se conserva). Confirmar llama `actualizarSistema`.
3. **Categorías:** lista con input de mínimo editable + botón "Actualizar" + botón de quitar.
   "Agregar categoría" (habilitado solo cuando el sistema ya existe guardado, no solo con el toggle
   activado) abre modal con default "Crear nueva" (crea vía `POST /creditos/categorias`) o
   seleccionar existente.
4. **Actividades:** lista agrupada por categoría (nombre en `normal-case`, "+n creditos", requisitos,
   botón quitar). "Agregar actividad" (habilitado solo cuando el sistema ya existe guardado y hay
   categorías) abre modal (elegir categoría de la carrera, crear nueva o
   seleccionar existente, y opcionalmente materias requisito de la carrera).
5. **Requisitos por carrera:** cada actividad con botón **"Editar requisitos"** abre un modal con
   checkboxes de materias del plan de estudios y guarda vía `actualizarRequisitos`
   (`PUT /carreras/:id/creditos/actividades/:carreraActividadCreditoId/requisitos`). Al agregar una
   actividad también se pueden pasar `materiasRequeridas` opcionales.
6. Mensajes vacíos centrados (`py-8 text-center`). Al guardar, `invalidarConfig` invalida
   `['creditos','carrera']`, `['creditos','progreso']` y `['estadisticas']`.
7. Endpoints: `PUT /carreras/:id/creditos`, `GET/POST/DELETE /carreras/:id/creditos/categorias*`,
   `POST/DELETE /carreras/:id/creditos/actividades*`, `PUT .../requisitos`, `GET/POST /creditos/*`
   (catálogo).

### Select personalizado (reemplaza `<select>` nativo)
El componente `Select` (`components/ui/Select.tsx`) reemplaza el `<select>` nativo por un dropdown
personalizado con:
- Trigger button estilizado con tema oscuro (bg-bg-surface-secondary, border-hairline, focus ring accent-primary)
- Lista de opciones con `max-h-48 overflow-y-auto scrollbar-none` (altura máxima fija de ~192px)
- Opciones resaltadas al hover (bg-bg-surface-secondary) y seleccionadas (bg-accent-primary/10 text-accent-primary)
- Flecha caret SVG personalizada
- Compatible con `label`, `error`, `placeholder`, `disabled`, `maxLength`

### Input con textarea auto-creciente
El componente `Input` (`components/ui/Input.tsx`) soporta un prop `textarea` que renderiza un
`<textarea>` en lugar de `<input>`:
- Auto-crecimiento vertical: ajusta `height` al `scrollHeight` en cada `onInput`
- `maxLength` opcional: muestra contador "Límite: X caracteres" debajo del campo
- Cuando `textarea` no está activo, se comporta como `<input>` estándar

### Validaciones del Lado del Cliente (Zod)

| DTO | Reglas |
|---|---|
| `CrearCarreraDto` | nombre 3–200, duracionAnios 1–10 (coerce a number, múltiplo de 0.5) |
| `CrearMateriaDto` | nombre ≤200, codigo ≤20, cargaHoraria ≥1 (int), creditos ≥1 (int) |
| `AgregarMateriaPlanDto` | materiaId, anio ≥1, cuatrimestre 1–2, orden ≥1 |
| `ActualizarMateriaPlanDto` | anio ≥1, cuatrimestre 1–2, orden ≥1 (al menos un campo) |
| `AsignarCorrelativaDto` | materiaCorrelativaId entero, distinto de la materia origen |

---

## Estados de la Página

| Estado | Comportamiento |
|---|---|
| Cargando catálogo | `LoadingSpinner` en la sección correspondiente |
| Error de carga | `QueryError` con botón "Reintentar" (invalida la query) |
| Error de mutación | `Alert` rojo sobre el formulario/panel |
| Carrera sin materias en plan | Mensaje "Esta carrera aún no tiene materias en su plan" |
| Materia sin correlativas | Mensaje "Esta materia no tiene correlativas" |

---

## Pendiente (seguridad)

- Backend: agregar `@Roles('admin')` + `RolesGuard` en los endpoints de escritura.
- Frontend: ocultar el nav `Admin` cuando el usuario no sea admin.
