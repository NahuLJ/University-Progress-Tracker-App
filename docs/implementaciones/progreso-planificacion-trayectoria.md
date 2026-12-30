# Progreso del plan desde una planificación de trayectoria — Documento de Implementación

> **Estado:** Implementado (2026-12-17). Backend, frontend, validación de pertenencia y tests automatizados completados. No requiere cambios de base de datos.
>
> **Objetivo:** desde una planificación que pertenece a una trayectoria, poder visualizar cómo quedaría el
> plan de estudios al finalizar esa planificación si se eligiera ese camino. La vista es **solo de lectura**,
> **no muestra notas** y combina el progreso real del usuario con las materias planificadas en los períodos
> anteriores de la cadena de la trayectoria y con las materias de la grilla del período actual.

---

## 1. Resumen del requerimiento

| Punto | Definición |
|---|---|
| Punto de entrada | `PlanificacionPage` de un período que pertenece a una trayectoria, mediante botón **Ver progreso del plan** |
| Destino | Nueva página `/planificacion/:id/progreso` (id = `periodoId` actual) |
| Alcance de la simulación | Cadena de **ancestros** del período actual vía `planificacion_origen_id` + grilla del período actual + progreso real del usuario |
| Fuente de verdad | `progreso_materia` (solo materias realmente `Completada`) + `materia_planificada` de los períodos ancestros + `materia_planificada` del período actual |
| Plan mostrado | Plan de estudios completo de la carrera de la inscripción dueña de la planificación |
| Notas | **Nunca se muestran** en la vista ni se devuelven desde el endpoint |
| Estados | `Completada`, `En Proceso`, `Pendiente`, `Completada en {período}` |
| Colores | `Completada` real: verde existente (`status-success`). `Completada en {período}`: **celeste**. `En Proceso`: ámbar existente (`status-warning`). `Pendiente`: rojo existente (`status-danger`) |
| Persistencia | Ninguna: la simulación se calcula on-demand. No modifica `progreso_materia` ni `periodo_planificacion` |

> **Decisión de color:** el pedido explícito de color celeste aplica al estado
> **`Completada en {período}`**. El estado `Completada` (progreso real del usuario) conserva el verde actual.
> Si en el futuro se quisiera que ambos completados sean celestes, alcanza con reutilizar el mismo token
> `status-celeste` en `StatusBadge`/`NodoMateriaMapa`.

---

## 2. Alcance

### Incluido

- Nuevo endpoint backend de solo lectura para calcular el progreso simulado de una planificación.
- Regla de negocio para los cuatro estados y para la etiqueta de período.
- Extensión del modelo de estados del frontend para soportar `CompletadaEnPeriodo`.
- Nueva página de progreso del plan con vistas árbol, tabla y correlativas (reutilizando componentes existentes).
- Botón de acceso desde `PlanificacionPage` solo si el período pertenece a una trayectoria.
- Estilos celestes para el nuevo estado y su tag de período.
- Leyenda, resumen de conteos y contexto del camino de planificaciones.

### Fuera de alcance

- Crear, modificar o eliminar planificaciones desde la vista de progreso.
- Editar el progreso real de materias (estado, nota o tipo de aprobación) desde esta vista.
- Mostrar notas, tipos de aprobación, promedio o créditos obtenidos reales.
- Persistir estados simulados en base de datos.
- Validar si el camino de planificaciones es académicamente posible (correlativas, choques horarios, etc.):
  la simulación asume que el camino se sigue tal como está planificado.
- Recomendar qué materias agregar o quitar.

---

## 3. Estado actual relevante

### Backend

| Archivo | Rol actual |
|---|---|
| `backend/src/modules/planificacion/planificacion.controller.ts` | Endpoints de períodos, materias planificadas, disponibles, excepción, impacto y desbloqueables |
| `backend/src/modules/planificacion/planificacion.service.ts` | Lógica de períodos, planificación de materias, excepción y cálculo de ancestros/descendientes |
| `backend/src/modules/planificacion/entities/periodo-planificacion.entity.ts` | `PeriodoPlanificacion` con `trayectoriaId`, `planificacionOrigenId`, `anio`, `instancia`, `nombre` y `materiasPlanificadas` |
| `backend/src/modules/planificacion/entities/materia-planificada.entity.ts` | `MateriaPlanificada` (`periodo_id`, `materia_id`, `bloque_id`, `diaSemana`) |
| `backend/src/modules/progreso/entities/progreso-materia.entity.ts` | Progreso real por usuario y materia (`estado`, `nota`, `tipoAprobacion`) |
| `backend/src/modules/carreras/carreras.service.ts` | `obtenerPlanEstudios(carreraId, usuarioId)` es la referencia para armar `carrera`, `materias` y `anios` |
| `backend/src/modules/planificacion/planificacion.service.ts` | `construirContextoDisponibilidad` ya recorre ancestros por `planificacionOrigenId` (sin contar ramas hermanas) |

### Frontend

| Archivo | Rol actual |
|---|---|
| `frontend/src/pages/PlanificacionPage.tsx` | Editor del período; muestra breadcrumb de trayectoria y botón `+ Continuar` solo si `trayectoria` existe |
| `frontend/src/pages/CarreraDetailPage.tsx` | Detalle del plan con `Vista árbol \| Vista tabla \| Vista correlativas` |
| `frontend/src/pages/ProgresoPage.tsx` | Progreso real con `Árbol \| Tabla \| Correlativas` |
| `frontend/src/components/correlativas/MapaCorrelativas.tsx` | Grafo horizontal reutilizable; acepta `mostrarNota`, `onMateriaClick`, `onEditarProgreso` y Focus por card |
| `frontend/src/components/correlativas/NodoMateriaMapa.tsx` | Card del grafo; hoy mapea `Completada`, `En Proceso`, `Pendiente` |
| `frontend/src/components/correlativas/LeyendaMapaCorrelativas.tsx` | Leyenda de estados, arista y contador |
| `frontend/src/components/ui/StatusBadge.tsx` | `StatusBadge`/`StatusDot` para los tres estados actuales |
| `frontend/src/components/carrera/PlanEstudiosTree.tsx` | Árbol Año → Cuatrimestre → Materia; hoy toma `materia.estadoUsuario` |
| `frontend/src/components/carrera/MateriaDetailModal.tsx` | Modal de detalle; acepta `mostrarNota` pero hoy siempre muestra `tipoAprobacion` si existe |
| `frontend/src/types/correlativas.types.ts` | `EstadoMapa = 'Completada' \| 'En Proceso' \| 'Pendiente'` |
| `frontend/src/types/planificacion.types.ts` | Tipos de períodos, materias planificadas y trayectorias |
| `frontend/src/services/planificacion.service.ts` | Llamadas Axios de planificación y trayectorias |
| `frontend/src/routes/index.tsx` y `frontend/src/routes/lazy-pages.tsx` | Rutas privadas y lazy imports |
| `frontend/src/index.css` y `frontend/tailwind.config.ts` | Tokens y clases del mapa (`mapa-nodo--*`) |

### Reglas ya existentes que se reutilizan

- Un período pertenece a una trayectoria si `trayectoria_id IS NOT NULL`.
- Los **ancestros** de un período son los períodos que se obtienen siguiendo `planificacion_origen_id` hacia
  atrás hasta llegar a `NULL`.
- Los **descendientes** y las **ramas hermanas (forks)** no forman parte del camino del período actual y no
  deben aportar materias a esta simulación.
- El progreso real es compartido por usuario entre carreras, pero esta vista filtra el plan a la carrera de
  la inscripción dueña de la planificación.
- El backend usa `JwtAuthGuard` global (`APP_GUARD`). El endpoint nuevo queda protegido sin agregar guards
  adicionales.

---

## 4. Modelo de estados y reglas de negocio

### 4.1 Los cuatro estados

| Estado interno | Texto visible | Condición | Color |
|---|---|---|---|
| `Completada` | `Completada` | La materia está `Completada` en `progreso_materia` del usuario y tiene `nota` asignada | Verde (`status-success`, existente) |
| `CompletadaEnPeriodo` | `Completada en {etiquetaPeríodo}` | No está completada realmente, pero está planificada en un período **ancestro** del período actual | **Celeste** (`status-celeste`) |
| `En Proceso` | `En Proceso` | No está completada realmente ni en un ancestro, pero aparece en la grilla de `materia_planificada` del período actual | Ámbar (`status-warning`, existente) |
| `Pendiente` | `Pendiente` | No cumple ninguna de las condiciones anteriores | Rojo (`status-danger`, existente) |

### 4.2 Precedencia (regla determinista)

Para cada materia del plan de estudios, calcular el estado en este orden exacto:

1. **`Completada`** si `materiaId` pertenece a las materias realmente completadas del usuario
   (`progreso_materia.estado.nombre = 'Completada'` y `nota IS NOT NULL`).
2. **`CompletadaEnPeriodo`** si no cumple (1) y la materia aparece en al menos un período ancestro de la
   cadena del período actual.
3. **`En Proceso`** si no cumple (1) ni (2) y la materia aparece al menos una vez en
   `materia_planificada` del período actual.
4. **`Pendiente`** en cualquier otro caso.

Consecuencias importantes:

- El progreso real manda: si una materia ya está completada por el usuario, se muestra `Completada` aunque
  también aparezca en la planificación actual o en un ancestro.
- Si una materia se repite en un ancestro y en el período actual por datos legados, gana el ancestro
  (`CompletadaEnPeriodo`) porque en el camino simulado ya habría sido completada antes de llegar al actual.
- El estado real `En Proceso` de `progreso_materia` **no** se usa en esta vista: solo se considera el estado
  real `Completada`. Si una materia está `En Proceso` en el progreso real pero no está en la grilla del período
  actual ni en un ancestro, se muestra `Pendiente`.
- Alcanza con que una materia aparezca en **al menos una** `materia_planificada` del período actual para
  considerarla `En Proceso`, independientemente de cuántos bloques horarios tenga asignados en la grilla.
- Las materias planificadas repetidas en varios bloques del mismo período cuentan una sola vez para el estado
  y para los totales.

### 4.3 Definición exacta de los conjuntos

Sea `P` el período actual (`periodoId` del endpoint) y `U` el usuario de la inscripción
`P.usuarioCarrera`:

- `plan`: entradas de `carrera_materia` de la carrera de `P.usuarioCarrera.carrera`, con sus materias,
  correlativas y `esCorrelativaDe` filtradas por `carreraId` (mismo criterio que
  `CarrerasService.obtenerPlanEstudios`).
- `ancestros`: cadena de `PeriodoPlanificacion` que se obtiene desde `P.planificacionOrigenId` siguiendo
  `planificacionOrigenId` hasta `NULL`, ordenada cronológicamente de la raíz al padre directo de `P`.
  - Solo se incluyen períodos de la misma `trayectoriaId`.
  - Se usa un `Set<number>` de visitados para cortar ciclos o datos corruptos.
  - Los hermanos y descendientes de `P` no se recorren.
- `completadasReales`: `materiaId` de `progreso_materia` del usuario `U` con
  `estado.nombre === 'Completada'` y `nota !== null`.
- `planificadasPrevias`: `Map<materiaId, PeriodoPlanificacion>`. Se recorre `ancestros` en orden
  cronológico (raíz → padre) y se guarda la **primera** aparición de cada `materiaId`. Si una materia
  aparece en más de un ancestro, la etiqueta de período corresponde al ancestro más antiguo.
- `planificadasActuales`: `Set<materiaId>` de las `materia_planificada` de `P` (únicas).

### 4.4 Etiqueta de período

La etiqueta se arma con el año y la abreviatura de la instancia:

| `instancia` en BD | Abreviatura en tag |
|---|---|
| `Verano` | `Verano` |
| `1er Cuatrimestre` | `C1` |
| `2do Cuatrimestre` | `C2` |

Formato: `"{anio} {abreviatura}"`.

Ejemplos:

- `2025` + `2do Cuatrimestre` → `2025 C2` → tag `Completada en 2025 C2`
- `2026` + `Verano` → `2026 Verano` → tag `Completada en 2026 Verano`
- `2024` + `1er Cuatrimestre` → `2024 C1` → tag `Completada en 2024 C1`

El tag visible debe mostrar `Completada en {etiqueta}` completo. El `/` del ejemplo del requerimiento
(`2025 C2 / 2026 Verano`) representa etiquetas alternativas; cada materia completada en un ancestro muestra
un único período (el primero de la cadena en el que aparece).

### 4.5 Sin notas

- El endpoint **no debe incluir** `nota`, `tipoAprobacion` ni `estadoUsuario` con datos reales de aprobación
  en la respuesta.
- El frontend no debe renderizar notas en las cards del grafo, en el árbol, en la tabla ni en el modal de
  detalle.
- La página no debe permitir editar estados ni abrir `EditarProgresoModal`/acciones de borrado.
- La ausencia de `nota` en el contrato del endpoint es intencional: evita que un componente futuro la muestre
  por accidente.

### 4.6 Ejemplo de simulación

Trayectoria `Camino IA`: `2025 C1 → 2025 C2 → 2026 Verano (actual)`.

- `Programación I`: `Completada` real en `progreso_materia` → **`Completada`** (verde).
- `Base de Datos`: planificada en `2025 C2` (ancestro) → **`Completada en 2025 C2`** (celeste).
- `Inteligencia Artificial`: planificada en `2026 Verano` (actual) → **`En Proceso`** (ámbar).
- `Sistemas Operativos`: planificada solo en una rama hermana de la trayectoria → **`Pendiente`** (rojo),
  porque las ramas hermanas no son ancestros.
- `Álgebra`: `En Proceso` en el progreso real pero no está en ningún ancestro ni en la grilla actual →
  **`Pendiente`** (rojo), porque la simulación solo toma el progreso real `Completada`.

---

## 5. Contrato de API

### 5.1 Endpoint

```http
GET /api/planificacion/periodos/:id/progreso-plan
Authorization: Bearer <token>
```

- `:id` = `periodoId` del período actual de la trayectoria.
- Sin query params: el usuario y la carrera se derivan de
  `periodo_planificacion.usuario_carrera_id → usuario_carrera.usuario/carrera`.
- Solo lectura; no modifica ninguna tabla.

### 5.2 Errores

| HTTP | Cuándo | Respuesta |
|---|---|---|
| `401` | Sin token válido o usuario inactivo | Manejado por `JwtAuthGuard` global |
| `404` | No existe el período `:id` | `{ "statusCode": 404, "message": "Planificación no encontrada" }` |
| `403` | El período pertenece a otro usuario | `{ "statusCode": 403, "message": "No tenés acceso a esta planificación" }` |
| `400` | El período existe pero `trayectoria_id IS NULL` | `{ "statusCode": 400, "message": "La planificación no pertenece a una trayectoria" }` |
| `500` | Error de integridad no recuperable | Manejado por el filtro de excepciones de NestJS |

### 5.3 Respuesta

```jsonc
{
  "planificacion": {
    "periodoId": 42,
    "anio": 2026,
    "instancia": "Verano",
    "nombre": "Variante IA",
    "etiqueta": "2026 Verano",
    "trayectoria": {
      "trayectoriaId": 7,
      "nombre": "Camino IA"
    }
  },
  "camino": [
    {
      "periodoId": 40,
      "anio": 2025,
      "instancia": "2do Cuatrimestre",
      "nombre": "Base",
      "etiqueta": "2025 C2",
      "esActual": false
    },
    {
      "periodoId": 42,
      "anio": 2026,
      "instancia": "Verano",
      "nombre": "Variante IA",
      "etiqueta": "2026 Verano",
      "esActual": true
    }
  ],
  "carrera": {
    "carreraId": 3,
    "nombre": "Licenciatura en Ciencias de la Computación",
    "descripcion": "…",
    "duracionAnios": 5
  },
  "resumen": {
    "totalMaterias": 36,
    "completadas": 10,
    "completadasEnPeriodo": 4,
    "enProceso": 3,
    "pendientes": 19
  },
  "materias": [
    {
      "materiaId": 1,
      "carreraMateriaId": 101,
      "nombre": "Álgebra",
      "codigo": "MAT101",
      "descripcion": "…",
      "cargaHoraria": 6,
      "creditos": 8,
      "anio": 1,
      "cuatrimestre": 1,
      "orden": 1,
      "estado": "Completada",
      "periodoCompletado": null,
      "correlativas": [],
      "esCorrelativaDe": []
    },
    {
      "materiaId": 12,
      "carreraMateriaId": 112,
      "nombre": "Base de Datos",
      "codigo": "BD201",
      "descripcion": "…",
      "cargaHoraria": 6,
      "creditos": 8,
      "anio": 2,
      "cuatrimestre": 2,
      "orden": 2,
      "estado": "CompletadaEnPeriodo",
      "periodoCompletado": {
        "periodoId": 40,
        "anio": 2025,
        "instancia": "2do Cuatrimestre",
        "etiqueta": "2025 C2"
      },
      "correlativas": [
        {
          "correlativaId": 55,
          "materiaId": 12,
          "materiaCorrelativaId": 10,
          "materiaCorrelativa": {
            "materiaId": 10,
            "nombre": "Algoritmos",
            "codigo": "ALG201"
          },
          "estado": "Completada",
          "periodoCompletado": null
        }
      ],
      "esCorrelativaDe": []
    }
  ],
  "anios": [
    {
      "anio": 1,
      "cuatrimestres": [
        {
          "cuatrimestre": 1,
          "materias": [
            {
              "materiaId": 1,
              "carreraMateriaId": 101,
              "nombre": "Álgebra",
              "codigo": "MAT101",
              "descripcion": "…",
              "cargaHoraria": 6,
              "creditos": 8,
              "anio": 1,
              "cuatrimestre": 1,
              "orden": 1,
              "estado": "Completada",
              "periodoCompletado": null,
              "correlativas": [],
              "esCorrelativaDe": []
            }
          ]
        }
      ]
    }
  ]
}
```

> En `materias` y en `anios[].cuatrimestres[].materias` va la misma información completa por materia.
> `correlativas` y `esCorrelativaDe` son opcionales en la implementación si el modal de detalle no se va a
> mostrar, pero se recomienda incluirlos con estado simulado para mantener el modal de detalle sin notas.
> Si se incluyen, **tampoco** deben contener `nota` ni `tipoAprobacion`.

### 5.4 Tipos TypeScript del contrato

```typescript
export type EstadoProgresoPlanificacion =
  | 'Completada'
  | 'CompletadaEnPeriodo'
  | 'En Proceso'
  | 'Pendiente';

export interface PeriodoCompletadoSimulado {
  periodoId: number;
  anio: number;
  instancia: 'Verano' | '1er Cuatrimestre' | '2do Cuatrimestre';
  etiqueta: string;
}

export interface PeriodoResumenSimulacion {
  periodoId: number;
  anio: number;
  instancia: 'Verano' | '1er Cuatrimestre' | '2do Cuatrimestre';
  nombre: string;
  etiqueta: string;
}

export interface CorrelativaProgresoPlanificacion {
  correlativaId: number;
  materiaId: number;
  materiaCorrelativaId: number;
  materiaCorrelativa: {
    materiaId: number;
    nombre: string;
    codigo: string;
  };
  estado: EstadoProgresoPlanificacion;
  periodoCompletado: PeriodoCompletadoSimulado | null;
}

export interface MateriaProgresoPlanificacion {
  materiaId: number;
  carreraMateriaId: number;
  nombre: string;
  codigo: string;
  descripcion: string | null;
  cargaHoraria: number;
  creditos: number;
  anio: number;
  cuatrimestre: number;
  orden: number;
  estado: EstadoProgresoPlanificacion;
  periodoCompletado: PeriodoCompletadoSimulado | null;
  correlativas: CorrelativaProgresoPlanificacion[];
  esCorrelativaDe: {
    materiaId: number;
    nombre: string;
    codigo: string;
    creditos: number;
    estado: EstadoProgresoPlanificacion;
    periodoCompletado: PeriodoCompletadoSimulado | null;
  }[];
}

export interface ProgresoPlanificacionResponse {
  planificacion: PeriodoResumenSimulacion & {
    trayectoria: { trayectoriaId: number; nombre: string };
  };
  camino: (PeriodoResumenSimulacion & { esActual: boolean })[];
  carrera: {
    carreraId: number;
    nombre: string;
    descripcion: string | null;
    duracionAnios?: number;
  };
  resumen: {
    totalMaterias: number;
    completadas: number;
    completadasEnPeriodo: number;
    enProceso: number;
    pendientes: number;
  };
  materias: MateriaProgresoPlanificacion[];
  anios: {
    anio: number;
    cuatrimestres: {
      cuatrimestre: number;
      materias: MateriaProgresoPlanificacion[];
    }[];
  }[];
}
```

---

## 6. Implementación Backend

### 6.1 Archivos a modificar

| Archivo | Cambio |
|---|---|
| `backend/src/modules/planificacion/planificacion.controller.ts` | Agregar `@Get('periodos/:id/progreso-plan')` con `ParseIntPipe` y pasar `req.user.usuarioId` |
| `backend/src/modules/planificacion/planificacion.service.ts` | Agregar `obtenerProgresoPlanificacion(periodoId, usuarioIdAutenticado)` y helpers privados |
| `backend/src/modules/planificacion/planificacion.service.spec.ts` (nuevo) | Tests unitarios de precedencia, ancestros, resumen, 403, 404 y 400 |
| `backend/src/modules/planificacion/dto/progreso-planificacion-response.dto.ts` (nuevo, opcional pero recomendado) | Interfaces/DTO de respuesta y Swagger (`ApiProperty`) |
| `backend/src/modules/planificacion/planificacion.module.ts` | **Sin cambios**: ya registra `PeriodoPlanificacion`, `MateriaPlanificada`, `ProgresoMateria`, `CarreraMateria`, `Trayectoria`, `UsuarioCarrera`, `Materia` y `Correlativa` |

No hay migración ni nueva tabla/columna. Todo se calcula en memoria por request.

### 6.2 Firma en el controller

```typescript
@Get('periodos/:id/progreso-plan')
@ApiOperation({
  summary:
    'Obtener el plan de estudios con el progreso simulado al finalizar una planificación de una trayectoria',
})
@ApiResponse({ status: 200, description: 'Progreso del plan simulado' })
@ApiResponse({ status: 400, description: 'La planificación no pertenece a una trayectoria' })
@ApiResponse({ status: 403, description: 'La planificación pertenece a otro usuario' })
@ApiResponse({ status: 404, description: 'Planificación no encontrada' })
async obtenerProgresoPlanificacion(
  @Param('id', ParseIntPipe) id: number,
  @Request() req: { user: { usuarioId: number } },
) {
  return this.planificacionService.obtenerProgresoPlanificacion(
    id,
    req.user.usuarioId,
  );
}
```

### 6.3 Algoritmo en `PlanificacionService`

Usar los repositorios ya inyectados (`periodoRepo`, `materiaPlanificadaRepo`, `progresoRepo`,
`carreraMateriaRepo`, `trayectoriaRepo`). No es necesario consultar `Trayectoria` por separado si se carga
`trayectoria` como relación del período.

Pseudocódigo:

```typescript
async obtenerProgresoPlanificacion(
  periodoId: number,
  usuarioIdAutenticado: number,
) {
  // 1. Período actual + inscripción + usuario + carrera + trayectoria
  const periodo = await this.periodoRepo.findOne({
    where: { periodoId },
    relations: {
      usuarioCarrera: { usuario: true, carrera: true },
      trayectoria: true,
      materiasPlanificadas: { materia: true },
    },
  });
  if (!periodo) throw new NotFoundException('Planificación no encontrada');
  if (periodo.usuarioCarrera.usuario.usuarioId !== usuarioIdAutenticado) {
    throw new ForbiddenException(
      'No tenés acceso a esta planificación',
    );
  }
  if (periodo.trayectoriaId == null || !periodo.trayectoria) {
    throw new BadRequestException(
      'La planificación no pertenece a una trayectoria',
    );
  }

  // 2. Camino de la trayectoria: todos los períodos de la misma trayectoria
  //    (necesarios para poder seguir planificacionOrigenId aunque no sea una
  //    cadena lineal; sirve para mapear rápido sin N+1).
  const periodosTrayectoria = await this.periodoRepo.find({
    where: { trayectoriaId: periodo.trayectoriaId },
    relations: { materiasPlanificadas: { materia: true } },
  });
  const periodosPorId = new Map(
    periodosTrayectoria.map((p) => [p.periodoId, p]),
  );

  // 3. Solo ancestros del período actual, de raíz a padre. No incluye
  //    descendientes ni ramas hermanas.
  const ancestros: PeriodoPlanificacion[] = [];
  const visitados = new Set<number>([periodo.periodoId]);
  let actual = periodo;
  while (actual.planificacionOrigenId != null) {
    if (visitados.has(actual.planificacionOrigenId)) break;
    const padre = periodosPorId.get(actual.planificacionOrigenId);
    if (!padre || padre.trayectoriaId !== periodo.trayectoriaId) break;
    visitados.add(padre.periodoId);
    ancestros.push(padre);
    actual = padre;
  }
  ancestros.reverse(); // cronológico: raíz -> padre

  // 4. Plan de estudios de la carrera de la inscripción
  const carreraId = periodo.usuarioCarrera.carrera.carreraId;
  const planEntries = await this.carreraMateriaRepo.find({
    where: { carrera: { carreraId } },
    relations: {
      materia: {
        correlativasRequeridas: { materiaCorrelativa: true, carrera: true },
        esCorrelativaDe: { materia: true, carrera: true },
      },
    },
    order: { anio: 'ASC', cuatrimestre: 'ASC', orden: 'ASC' },
  });

  // 5. Progreso real del usuario (solo Completada con nota)
  const usuarioId = periodo.usuarioCarrera.usuario.usuarioId;
  const materiaIdsPlan = planEntries
    .map((cm) => cm.materia?.materiaId)
    .filter((id): id is number => id !== undefined);

  const progresos = await this.progresoRepo.find({
    where: {
      usuario: { usuarioId },
      materia: { materiaId: In(materiaIdsPlan) },
    },
    relations: { materia: true, estado: true },
  });

  const completadasReales = new Set(
    progresos
      .filter(
        (p) => p.estado.nombre === 'Completada' && p.nota !== null,
      )
      .map((p) => p.materia.materiaId),
  );

  // 6. Materias planificadas en ancestros: primera aparición cronológica
  const planificadasPrevias = new Map<number, PeriodoCompletadoSimulado>();
  for (const ancestro of ancestros) {
    for (const mp of ancestro.materiasPlanificadas ?? []) {
      const id = mp.materia.materiaId;
      if (!planificadasPrevias.has(id)) {
        planificadasPrevias.set(id, {
          periodoId: ancestro.periodoId,
          anio: ancestro.anio,
          instancia: ancestro.instancia,
          etiqueta: formatearEtiquetaPeriodo(ancestro.anio, ancestro.instancia),
        });
      }
    }
  }

  // 7. Materias de la grilla actual (únicas)
  const planificadasActuales = new Set(
    (periodo.materiasPlanificadas ?? []).map((mp) => mp.materia.materiaId),
  );

  // 8. Resolver estado por materia con precedencia de la sección 4.2
  const resolverEstado = (materiaId: number) => {
    if (completadasReales.has(materiaId)) {
      return { estado: 'Completada' as const, periodoCompletado: null };
    }
    const periodoPrevio = planificadasPrevias.get(materiaId);
    if (periodoPrevio) {
      return {
        estado: 'CompletadaEnPeriodo' as const,
        periodoCompletado: periodoPrevio,
      };
    }
    if (planificadasActuales.has(materiaId)) {
      return { estado: 'En Proceso' as const, periodoCompletado: null };
    }
    return { estado: 'Pendiente' as const, periodoCompletado: null };
  };

  // 9. Armar materias, correlativas y esCorrelativaDe sin notas ni tipos
  //    (misma agrupación que CarrerasService.obtenerPlanEstudios)
  //    ...
  // 10. Construir resumen, camino (ancestros + actual) y respuesta
}
```

### 6.4 Helper de etiqueta de período

```typescript
const ABREVIATURA_INSTANCIA: Record<string, string> = {
  Verano: 'Verano',
  '1er Cuatrimestre': 'C1',
  '2do Cuatrimestre': 'C2',
};

private formatearEtiquetaPeriodo(anio: number, instancia: string): string {
  const sufijo = ABREVIATURA_INSTANCIA[instancia] ?? instancia;
  return `${anio} ${sufijo}`;
}
```

Usar este helper tanto para `planificacion.etiqueta`, `camino[].etiqueta` como para
`periodoCompletado.etiqueta`. No duplicar el formato en el frontend.

### 6.5 Armado de `materias`, `correlativas`, `esCorrelativaDe`, `anios`

Seguir la misma estructura que `CarrerasService.obtenerPlanEstudios`:

- Para cada `CarreraMateria`:
  - `materia = entry.materia`.
  - Armar `estado`/`periodoCompletado` de la materia con `resolverEstado(materia.materiaId)`.
  - `correlativas`: filtrar `materia.correlativasRequeridas` por
    `c.carrera?.carreraId === carreraId` (mismo criterio actual). Para cada una:
    - `correlativaId`, `materiaId: materia.materiaId`, `materiaCorrelativaId`,
      `materiaCorrelativa: { materiaId, nombre, codigo }`.
    - `estado` y `periodoCompletado` de la correlativa usando `resolverEstado(materiaCorrelativaId)`.
  - `esCorrelativaDe`: filtrar `materia.esCorrelativaDe` por carrera; para cada una incluir
    `materiaId`, `nombre`, `codigo`, `creditos`, `estado` y `periodoCompletado` simulados.
  - **No copiar** `nota`, `tipoAprobacion` ni `estadoUsuario`.
- `materias`: ordenar igual que el plan actual (`anio`, `cuatrimestre`, `orden`, o el orden que devuelva la
  consulta).
- `anios`: agrupar por `anio` y luego por `cuatrimestre`, orden ascendente, con la misma forma que
  `PlanEstudios` para poder reutilizar `PlanEstudiosTree`/tabla.
- `resumen`: calcular sobre las materias del plan:
  - `totalMaterias = materias.length`.
  - `completadas = count(estado === 'Completada')`.
  - `completadasEnPeriodo = count(estado === 'CompletadaEnPeriodo')`.
  - `enProceso = count(estado === 'En Proceso')`.
  - `pendientes = count(estado === 'Pendiente')`.
  - Verificar en tests/verificación manual que la suma de los cuatro sea `totalMaterias`.
- `camino`: `ancestros.map(periodoResumen(esActual: false))` seguido de
  `periodoResumen(periodo, esActual: true)`.
- `planificacion`: `periodoId`, `anio`, `instancia`, `nombre`, `etiqueta`, `trayectoria: { trayectoriaId, nombre }`.
- `carrera`: `carreraId`, `nombre`, `descripcion`, `duracionAnios` (si está en la entidad `Carrera`).

### 6.6 Performance y consistencia

- Una consulta para el período actual, una para todos los períodos de la trayectoria, una para el plan y una
  para los progresos del usuario. Evitar consultas dentro de bucles (N+1).
- No escribir nada: no llamar a `save`, `update`, `delete` ni a `ProgresoService`.
- Mantener el orden de los períodos por `anio`/instancia no es necesario para el cálculo de estados porque
  la cadena se sigue por `planificacionOrigenId`, pero el orden cronológico del `Map` de ancestros debe ser
  raíz → padre para que el primer ancestro encontrado sea el más antiguo.
- Si el período actual no tiene ancestros (`planificacionOrigenId = null`), `ancestros = []` y nunca se emite
  `CompletadaEnPeriodo`; las materias de la grilla actual son `En Proceso`, las reales `Completada` y el
  resto `Pendiente`.

---

## 7. Implementación Frontend

### 7.1 Archivos nuevos y modificados

| Archivo | Cambio |
|---|---|
| `frontend/src/pages/ProgresoPlanificacionPage.tsx` (nuevo) | Página de progreso simulado del plan |
| `frontend/src/hooks/useProgresoPlanificacion.ts` (nuevo, o agregar al hook de planificación) | `useQuery` para el endpoint |
| `frontend/src/services/planificacion.service.ts` | Método `obtenerProgresoPlanificacion(periodoId)` |
| `frontend/src/types/planificacion.types.ts` (o `progresoPlanificacion.types.ts`) | Tipos de la sección 5.4 |
| `frontend/src/pages/PlanificacionPage.tsx` | Botón **Ver progreso del plan** si `trayectoria` existe |
| `frontend/src/routes/lazy-pages.tsx` | Lazy export `ProgresoPlanificacionPage` |
| `frontend/src/routes/index.tsx` | Ruta privada `/planificacion/:id/progreso` |
| `frontend/src/components/carrera/PlanEstudiosTree.tsx` | Soporte para estado `CompletadaEnPeriodo` + etiqueta de período y estado simulado |
| `frontend/src/components/carrera/PlanEstudiosTabla.tsx` (nuevo recomendado) | Extraer la tabla inline de `CarreraDetailPage` para reutilizarla en ambas páginas |
| `frontend/src/pages/CarreraDetailPage.tsx` | Usar `PlanEstudiosTabla` si se extrae (sin cambio funcional) |
| `frontend/src/components/correlativas/MapaCorrelativas.tsx` | Soportar estado `CompletadaEnPeriodo` y modo sin nota/sin edición |
| `frontend/src/components/correlativas/NodoMateriaMapa.tsx` | Clase celeste para `CompletadaEnPeriodo`, tag `Completada en {período}`, `StatusDot` celeste |
| `frontend/src/components/correlativas/LeyendaMapaCorrelativas.tsx` | Ítem de leyenda celeste `Completada en período` cuando corresponda |
| `frontend/src/components/ui/StatusBadge.tsx` | Nuevo estado `CompletadaEnPeriodo` → celeste (`badge-celeste`/`bg-status-celeste`) |
| `frontend/src/components/carrera/MateriaDetailModal.tsx` | En modo simulación: no mostrar nota ni tipo de aprobación; mostrar estado/etiqueta simulado |
| `frontend/src/types/correlativas.types.ts` | Extender `EstadoMapa`/`NodoMapa` con `CompletadaEnPeriodo` y `periodoCompletado` |
| `frontend/src/utils/grafoCorrelativas.ts` | `normalizarEstado`/`construirGrafo` deben preservar el nuevo estado y `periodoCompletado` |
| `frontend/src/index.css` | `.badge-celeste`, `.mapa-nodo--completada-periodo` y hover |
| `frontend/tailwind.config.ts` | Agregar `status.celeste` (por ejemplo `#38bdf8`) |

### 7.2 Ruta y acceso

En `frontend/src/routes/lazy-pages.tsx`:

```typescript
export const ProgresoPlanificacionPage = lazy(() =>
  import('../pages/ProgresoPlanificacionPage').then((m) => ({
    default: m.ProgresoPlanificacionPage,
  })),
);
```

En `frontend/src/routes/index.tsx`, dentro del bloque privado de `MainLayout`:

```typescript
{
  path: '/planificacion/:id/progreso',
  element: (
    <SuspenseWrapper>
      <ProgresoPlanificacionPage />
    </SuspenseWrapper>
  ),
},
```

En `PlanificacionPage`:

- Detectar `trayectoria` igual que hoy: `const trayectoria = periodoFull?.trayectoria ?? null`.
- Si `trayectoria && periodoId`, mostrar en el header un botón (por ejemplo `variant="outline"`):
  **Ver progreso del plan** → `navigate(`/planificacion/${periodoId}/progreso`)`.
- No mostrarlo en planificaciones independientes (`trayectoriaId = null`).
- Mantener los botones existentes (`+ Continuar`, `Excepción`, `Editar período`, `Eliminar período`) sin
  cambios de comportamiento.

### 7.3 Servicio y hook

En `planificacion.service.ts`:

```typescript
async obtenerProgresoPlanificacion(
  periodoId: number,
): Promise<ProgresoPlanificacionResponse> {
  const response = await api.get(
    `/planificacion/periodos/${periodoId}/progreso-plan`,
  );
  return response.data;
}
```

Hook recomendado (`useProgresoPlanificacion.ts`):

```typescript
export function useProgresoPlanificacion(periodoId: number | null) {
  return useQuery({
    queryKey: ['planificacion', 'progreso-plan', periodoId],
    queryFn: () =>
      planificacionService.obtenerProgresoPlanificacion(periodoId!),
    enabled: !!periodoId,
  });
}
```

La query es de solo lectura. Si se actualiza el progreso real o se modifica la planificación y se vuelve a
entrar a la ruta, la query se vuelve a pedir por el montaje de la página. Además, las mutaciones de progreso,
planificación y catálogo ya invalidan la clave padre `['planificacion']`, que cubre la clave anidada
`['planificacion', 'progreso-plan', periodoId]`.

### 7.4 Estructura de la página `/planificacion/:id/progreso`

```
MainLayout
└── ProgresoPlanificacionPage
    ├── Header
    │   ├── BackButton (to={`/planificacion/${periodoId}`}, label="Volver a la planificación")
    │   ├── Breadcrumb: Trayectorias / {trayectoria.nombre} / {planificacion.etiqueta} / Progreso
    │   ├── Título: "Progreso del plan"
    │   ├── Subtítulo: "Al finalizar {planificacion.etiqueta} - {planificacion.nombre}"
    │   └── Badge/aviso: "Simulación de trayectoria" + texto "No modifica tu progreso real"
    ├── Card resumen
    │   ├── Camino de planificaciones (ancestros → actual), con la actual resaltada
    │   └── Métricas (4): Completadas (detalle «Completadas en período: N») | En proceso | Pendientes | Créditos
    ├── SegmentedControl (entre cards, alineado a la derecha)
    │   └── Vista árbol | Vista tabla | Vista correlativas
    └── Card "Plan de estudios"
        ├── Vista árbol: PlanEstudiosTree (solo lectura, con botones Expandir todo / Contraer todo en el header)
        ├── Vista tabla: PlanEstudiosTabla / grid agrupado Año → Cuatrimestre
        └── Vista correlativas: MapaCorrelativas (solo lectura, Focus, sin notas)
    └── MateriaDetailModal (solo si se implementa click en materia; sin nota ni tipo)
```

Comportamiento:

- **Estado de carga:** skeleton similar a `PlanificacionSkeleton`/`CarreraDetailSkeleton`.
- **Error 404 o de red:** `QueryError` con botón reintentar / volver.
- **Error 400 (`no pertenece a una trayectoria`):** mensaje amigable con botón **Volver a la planificación**;
  no debería alcanzarse desde el botón, pero cubre navegación manual por URL.
- **Vacío:** si la carrera no tiene materias, mostrar el mismo mensaje que `CarreraDetailPage`.
- **Persistencia de vista:** `useLocalStorage<'arbol' | 'tabla' | 'correlativas'>('planificacion-progreso-vista', 'correlativas')` (o el valor por defecto que se prefiera; lo importante es que el usuario pueda cambiar entre las tres).
- **Solo lectura:** no renderizar botones de edición/borrado, no pasar `onEditarProgreso` a `MapaCorrelativas`, no mostrar formularios ni drag & drop.
- **Botones de árbol:** en vista árbol, el header de la card "Plan de estudios" muestra **Expandir todo / Contraer todo** (`Button variant="outline" size="sm"`) solo si hay años; pasan `expandirSignal`/`contraerSignal` a `PlanEstudiosTree`. El resto de las vistas no los muestra.
- **Modales:** `MateriaDetailModal` y los modales de confirmación usan el `Modal` accesible compartido (focus trap, `Escape`, restauración de foco y bloqueo/restauración del scroll de fondo).
- **Focus:** conservar el botón Focus del grafo con la misma semántica actual: materia enfocada + vecinos
  directos (1 salto), sin cierre transitivo, y sin botón en materias aisladas.
- **Click en materia:** opcional; si se mantiene, abrir `MateriaDetailModal` en modo sin notas/tipo y con
  el estado simulado (incluido el tag de período si aplica). Si no se implementa, las cards pueden no ser
  clickeables fuera del Focus.
- **Resumen (decisión W8):** mostrar exactamente **4 métricas** en una franja compacta, sin una quinta métrica:
  - `Completadas` (verde): suma de `resumen.completadas` + `resumen.completadasEnPeriodo`; debajo, como detalle, la etiqueta `Completadas en período: {completadasEnPeriodo}`.
  - `En proceso` (ámbar): `resumen.enProceso`.
  - `Pendientes` (neutro): `resumen.pendientes`.
  - `Créditos`: créditos completados (reales + completados en período) sobre créditos totales, con detalle «al finalizar el período».

### 7.5 Extensión de tipos y componentes reutilizables

#### `EstadoMapa` y `NodoMapa`

```typescript
// frontend/src/types/correlativas.types.ts
export type EstadoMapa =
  | 'Completada'
  | 'CompletadaEnPeriodo'
  | 'En Proceso'
  | 'Pendiente';

export interface NodoMapa {
  // ...campos existentes
  estado: EstadoMapa;
  periodoCompletado?: PeriodoCompletadoSimulado | null;
}
```

En `frontend/src/utils/grafoCorrelativas.ts`:

- `normalizarEstado` debe aceptar también `'CompletadaEnPeriodo'` (y devolverlo tal cual).
- `construirGrafo` debe preservar `periodoCompletado` desde la materia. Para no romper las vistas actuales,
  aceptar primero `materia.estadoSimulado` (si existe) y caer a `normalizarEstado(materia.estadoUsuario)`.
  En la página nueva, adaptar cada `MateriaProgresoPlanificacion` a un objeto compatible con
  `MateriaPlanEstudios` agregando `estadoSimulado` y `periodoCompletado` (o ampliar el tipo de entrada del
  componente).
- `nota` puede quedar `null` en la vista simulada; igualmente no debe renderizarse porque
  `mostrarNota={false}`.

#### `StatusBadge` / `StatusDot`

Agregar al mapa de estilos:

```typescript
type EstadoMateria =
  | 'Completada'
  | 'CompletadaEnPeriodo'
  | 'En Proceso'
  | 'Pendiente';

const ESTILOS = {
  // ...estilos actuales
  CompletadaEnPeriodo: {
    dot: 'bg-status-celeste',
    badge: 'badge badge-celeste',
    label: 'Completada en período',
  },
};
```

El texto por defecto puede ser `Completada en período`; las vistas que conozcan la etiqueta deben pasar
`children` con el texto completo:

```tsx
<StatusBadge estado="CompletadaEnPeriodo">
  {`Completada en ${materia.periodoCompletado?.etiqueta}`}
</StatusBadge>
```

`StatusDot` también debe reconocer `CompletadaEnPeriodo` para mostrar el punto celeste.

#### `NodoMateriaMapa`

- `claseVariante('CompletadaEnPeriodo')` → `'mapa-nodo--completada-periodo'`.
- Renderizar un tag/badge celeste con el texto `Completada en {periodoCompletado.etiqueta}` cuando
  `nodo.estado === 'CompletadaEnPeriodo'` y `periodoCompletado` exista.
- No renderizar el chip de nota (`mostrarNota` ya es `false` en la vista simulada).
- El tag debe estar dentro de la card para que `ResizeObserver` mida la altura real y el layout se recalcule;
  evitar `line-clamp` o alturas fijas.
- Mantener el botón Focus con el mismo comportamiento actual.

#### `LeyendaMapaCorrelativas`

- Agregar ítem celeste `Completada en período` (con `StatusBadge estado="CompletadaEnPeriodo"` o un badge
  equivalente).
- Mostrarlo solo en la vista simulada (por ejemplo prop `mostrarCompletadaEnPeriodo?: boolean` en
  `MapaCorrelativas`/leyenda, o detectar si hay nodos con `estado === 'CompletadaEnPeriodo'`), para no
  agregar un estado inexistente a las vistas actuales de detalle/progreso real.
- Mantener el contador de materias y el contador de correlativas.
- El botón Focus sigue viviendo en cada card, no en la leyenda.

#### `PlanEstudiosTree` y `PlanEstudiosTabla`

- `MateriaRow` debe usar `estado = materia.estadoSimulado ?? materia.estadoUsuario ?? 'Pendiente'`.
- Si el estado es `CompletadaEnPeriodo`, renderizar:
  ```tsx
  <StatusBadge estado="CompletadaEnPeriodo">
    {`Completada en ${materia.periodoCompletado?.etiqueta}`}
  </StatusBadge>
  ```
- No mostrar notas ni tipo de aprobación; el árbol ya muestra código, carga y créditos.
- La tabla debe reutilizar el mismo badge en la columna Estado; no agregar columna Nota ni Tipo. La columna Estado usa ancho fijo (`16rem`) en todas las filas y en el encabezado para que las etiquetas largas («Completada en 2027 Verano») no desplacen las demás columnas.
- `MateriaDetailModal` con `mostrarNota={false}` y sin `tipoAprobacion` en los datos simulados; si se quiere
  asegurar también ocultar el tipo en el modal, agregar prop `mostrarTipoAprobacion?: boolean` (default
  `true`) o `modoSimulacion?: boolean` y usar `false` en esta página.

### 7.6 Colores celestes

Agregar token en `frontend/tailwind.config.ts` dentro de `colors`:

```typescript
status: {
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  locked: '#374151',
  celeste: '#38bdf8',
},
```

En `frontend/src/index.css` (capa `components`):

```css
.badge-celeste {
    @apply badge bg-status-celeste/15 text-status-celeste;
}

.mapa-nodo--completada-periodo {
    @apply border-status-celeste/50 bg-status-celeste/[0.07]
        shadow-[0_0_0_1px_rgba(56,189,248,0.20),0_0_18px_-6px_rgba(56,189,248,0.55)];
}

.mapa-nodo--completada-periodo:hover {
    @apply border-status-celeste/80;
}
```

- El tag de la card y el badge de estado deben usar `badge-celeste`.
- El punto de estado (`StatusDot`) debe usar `bg-status-celeste`.
- Las clases Tailwind deben ser estáticas para que el purge de contenido las detecte.
- Verificar contraste del celeste sobre `bg-bg-surface`/`bg-bg-page` (el `#38bdf8` es suficientemente claro
  sobre fondo oscuro; si se quiere más luminoso, usar `#7dd3fc`, pero mantener un único token).

---

## 8. Archivos y responsabilidades (resumen)

### Backend

- `backend/src/modules/planificacion/planificacion.controller.ts`: endpoint GET.
- `backend/src/modules/planificacion/planificacion.service.ts`: cálculo de la simulación sin escrituras.
- `backend/src/modules/planificacion/dto/progreso-planificacion-response.dto.ts`: contrato/Swagger (opcional).
- Sin cambios en entidades, módulos ni base de datos.

### Frontend

- `frontend/src/pages/ProgresoPlanificacionPage.tsx`: nueva página de solo lectura.
- `frontend/src/pages/PlanificacionPage.tsx`: acceso condicional al botón.
- `frontend/src/routes/index.tsx` y `lazy-pages.tsx`: nueva ruta y lazy import.
- `frontend/src/services/planificacion.service.ts`: llamada GET.
- `frontend/src/hooks/useProgresoPlanificacion.ts` (o dentro de `usePlanificacion.ts`): query.
- `frontend/src/types/planificacion.types.ts` / `correlativas.types.ts`: contratos y estados.
- `frontend/src/utils/grafoCorrelativas.ts`: soporte del nuevo estado en nodos.
- `frontend/src/components/carrera/PlanEstudiosTree.tsx`, `PlanEstudiosTabla.tsx` (si se extrae),
  `MateriaDetailModal.tsx`: render sin notas y con badge simulado.
- `frontend/src/components/correlativas/MapaCorrelativas.tsx`, `NodoMateriaMapa.tsx`,
  `LeyendaMapaCorrelativas.tsx`: estado celeste, tag de período y leyenda.
- `frontend/src/components/ui/StatusBadge.tsx`: estado celeste.
- `frontend/src/index.css` y `frontend/tailwind.config.ts`: token y clases celestes.

---

## 9. Criterios de aceptación

1. En `PlanificacionPage`, una planificación con `trayectoriaId` muestra **Ver progreso del plan** y navega
   a `/planificacion/:id/progreso`; una planificación independiente no muestra el botón.
2. El endpoint `GET /planificacion/periodos/:id/progreso-plan`:
   - devuelve `404` si el período no existe;
   - devuelve `403` si el período pertenece a otro usuario;
   - devuelve `400` si el período no pertenece a una trayectoria;
   - devuelve el plan completo de la carrera de la inscripción del período;
   - calcula estados solo con los **ancestros** de la cadena, la grilla actual y el progreso real
     `Completada` del usuario.
3. Una materia realmente `Completada` (con nota) se muestra `Completada` (verde), aunque aparezca en la
   planificación actual o en un ancestro.
4. Una materia planificada en un ancestro y no completada realmente se muestra
   `Completada en {período}` en celeste, con etiqueta `2025 C2`, `2026 Verano`, etc.
5. Una materia de la grilla del período actual y no completada realmente/ancestro se muestra `En Proceso`
   (ámbar).
6. El resto de las materias se muestra `Pendiente` (rojo).
7. Las materias planificadas en ramas hermanas, descendientes u otros períodos de la trayectoria no afectan
   la simulación. Las materias repetidas en varios bloques de la grilla actual cuentan una sola vez.
8. Si una materia aparece en varios ancestros, se muestra el período del ancestro más antiguo (primera
   aparición en la cadena raíz → padre).
9. La respuesta del endpoint y toda la UI **no contienen notas ni tipos de aprobación**; la tabla no tiene
   columna Nota y el grafo no muestra chip de nota. La vista no permite editar progreso ni planificación.
10. La página muestra el resumen de conteos y el camino de planificaciones: `Completadas` incluye reales y
    completadas en período (con detalle «Completadas en período»), más `En proceso`, `Pendientes` y `Créditos`;
    `Completadas + En proceso + Pendientes` equivale a `totalMaterias`.
11. Las vistas árbol, tabla y correlativas renderizan el nuevo estado con el tag de período y la leyenda del
    grafo incluye `Completada en período` en celeste.
12. El botón Focus del grafo sigue funcionando con la semántica actual (materia + vecinos directos; sin
    botón en aisladas; toggle al pulsar nuevamente).
13. `frontend`: `npm run lint` y `npm run build` pasan sin errores. `backend`: `npm run build` compila,
    `npm test` ejecuta los tests unitarios de la simulación y el endpoint responde según el contrato
    (probar con Swagger/curl).

---

## 10. Casos de prueba manual sugeridos

| Caso | Preparación | Resultado esperado |
|---|---|---|
| Planificación sin trayectoria | Llamar el endpoint con un `periodoId` independiente | `400` con mensaje claro |
| Planificación de otro usuario | Autenticarse con un usuario distinto al dueño de la inscripción | `403` con mensaje claro |
| Período inexistente | `/planificacion/periodos/999999/progreso-plan` | `404` |
| Primera planificación de trayectoria | Planificación raíz sin `planificacionOrigenId`; con materias reales completadas y materias en la grilla | Sin `CompletadaEnPeriodo`; estados reales, `En Proceso` para la grilla y `Pendiente` para el resto |
| Cadena con ancestros | `2025 C1 → 2025 C2 → 2026 Verano`; materias en `2025 C2` y `2026 Verano` | Las de `2025 C2` con `Completada en 2025 C2` celeste; las de `2026 Verano` con `En Proceso` |
| Fork hermano | Misma trayectoria con dos hijos de la raíz; materia solo en la rama hermana | No se muestra como completada en la rama actual; queda `Pendiente` |
| Materia real completada | Completar materia en progreso real y también agregarla a la grilla/ancestro | Precedencia: `Completada` verde |
| Progreso real `En Proceso` | Materia en progreso real sin nota, fuera de ancestros/grilla actual | `Pendiente` (no se usa el estado real `En Proceso`) |
| Duplicado en bloque | Misma materia en dos bloques de la grilla actual | Un solo estado `En Proceso`, un solo conteo |
| Notas | Verificar JSON y UI de todas las vistas | No aparece `nota`, `tipoAprobacion`, chip de nota ni columna Nota |
| Focus | Activar Focus en materia con correlativas | Muestra solo materia + vecinos directos; sin aisladas; vuelve al grafo completo al desactivar |
| Carrera sin materias | Período de una carrera sin plan cargado | Estado vacío, sin errores |
| Estilos | Inspeccionar `Completada en {período}` en grafo, árbol, tabla y leyenda | Borde/fondo/texto/punto celestes (`#38bdf8`) consistentes |

---

## 11. Supuestos y decisiones abiertas

- El color celeste aplica al estado `Completada en {período}`. `Completada` real mantiene el verde actual;
  si se prefiere unificar ambos en celeste, cambiar `ESTILOS.Completada` en `StatusBadge` y
  `claseVariante('Completada')` en `NodoMateriaMapa` para usar `status-celeste`.
- El estado real `En Proceso` de `progreso_materia` no se considera en la simulación; solo cuenta
  `Completada` real. Si se quisiera mostrar el progreso real `En Proceso` como estado adicional o como
  `Pendiente`, es una regla a confirmar antes de implementar.
- En caso de datos legados con la misma materia planificada en varios ancestros, se elige el ancestro más
  antiguo. En datos normales la UI de planificación ya impide volver a planificar una materia de un ancestro.
- El endpoint valida que el usuario autenticado sea el dueño de la planificación comparando
  `req.user.usuarioId` con `periodo.usuarioCarrera.usuario.usuarioId`; si no coincide devuelve `403`.
  El resto de los endpoints de planificación conserva el criterio anterior (solo JWT).
- Las correlativas y `esCorrelativaDe` del detalle simulado se filtran por la carrera de la inscripción,
  igual que `CarrerasService.obtenerPlanEstudios`.
