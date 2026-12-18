# Excepciones de correlativas — Documento de implementación

## 1. Objetivo

Permitir que, dentro de una planificación, el usuario pueda habilitar una **excepción de correlativas** para cursar una materia que tiene **dos o más correlativas** y a la que le falta **una única correlativa por aprobar**.

El caso típico:

- El alumno tiene aprobadas `Redes de Computadoras` y `Sistemas Operativos`.
- Para cursar `Laboratorio de Sistemas Operativos y Redes` le falta `Organización de Computadoras 2`.
- Como solo le falta **una** correlativa, la excepción le permite planificarla igual.

La excepción:

- **Solo habilita la planificación/cursada**, no marca nada como aprobado.
- **No modifica** el progreso real (`progreso_materia`).
- **No permite** pasar una materia a `En Proceso` o `Completada` sin las correlativas reales (esa validación sigue en `ProgresoService`).
- Se activa por planificación (`periodo_planificacion`) mediante un botón llamado **Excepción**.
- Cuando está activa, agrega a la lista de materias disponibles aquellas que tienen **dos o más correlativas** y a las que les falta exactamente **una**.
- Las materias con **una sola correlativa** no se pueden habilitar por excepción: esa correlativa debe estar aprobada o planificada en un período ancestro de la trayectoria.

---

## 2. Definiciones y decisiones de diseño

### 2.1 ¿Qué significa "falta una correlativa"?

Para una materia `M`, se consideran correlativas cumplidas:

1. Las materias con `progreso_materia.estado = Completada` para el usuario.
2. Las materias planificadas en **períodos ancestros** de la trayectoria (siguiendo `planificacion_origen_id` hacia la raíz).

Una correlativa está **faltante** cuando no pertenece a ninguno de esos dos conjuntos.

La excepción habilita `M` si y solo si:

```
correlativas_total(M) >= 2
  && correlativas_faltantes(M).length === 1
```

- Si faltan 0, `M` ya es disponible normalmente (no es una excepción).
- Si faltan 2 o más, la excepción **no** la habilita.
- Si `M` tiene una sola correlativa y esa correlativa falta, la excepción **no** la habilita: debe aprobarse o planificarse en un período ancestro.

> Importante: las materias planificadas en el período actual **no** cuentan como correlativas cumplidas para otras materias del mismo período. Se mantiene la misma regla que hoy usa `obtenerMateriasDisponibles`.

### 2.2 Persistencia por planificación

La excepción se guarda como un flag booleano en `periodo_planificacion`:

```
excepcion_correlativas BOOLEAN NOT NULL DEFAULT FALSE
```

Motivos:

- La lista de materias disponibles se calcula por período.
- `planificarMateria` necesita saber si debe aceptar materias con una correlativa faltante.
- Al recargar la página, la excepción debe seguir activa.
- No requiere una tabla nueva ni migración de datos.

### 2.3 Trayectorias

El cálculo ya existente de `obtenerMateriasDisponibles` recorre los **ancestros** de la cadena vía `planificacion_origen_id` y arma `idsPlanificadasPrevias`. Esa misma lógica se reutiliza para la excepción:

- Se verifica en las planificaciones **padre/ancestras** si la correlativa faltante ya fue planificada.
- Las materias de ramas hermanas (forks) **no** cuentan.
- Si después de considerar ancestros + progreso real queda exactamente una faltante y la materia tiene dos o más correlativas, se habilita por excepción.

### 2.4 Sin cambios cuando la excepción está inactiva

Con `excepcion_correlativas = false` (valor por defecto):

- `obtenerMateriasDisponibles` se comporta exactamente igual que hoy.
- `planificarMateria` se comporta exactamente igual que hoy.
- El análisis de impacto en cascada se comporta exactamente igual que hoy.
- Las trayectorias y planificaciones no cambian.

La única diferencia visible es el nuevo botón **Excepción**.

---

## 3. Caso de ejemplo

Plan de estudios:

| Materia | Correlativas |
|---|---|
| Redes de Computadoras | — |
| Sistemas Operativos | — |
| Organización de Computadoras 2 | — |
| Laboratorio de Sistemas Operativos y Redes | Redes, Sistemas Operativos, Organización de Computadoras 2 |

Estado del alumno:

- Redes: Completada.
- Sistemas Operativos: Completada.
- Organización de Computadoras 2: Pendiente.

Sin excepción: `Laboratorio de Sistemas Operativos y Redes` **no** aparece en disponibles (falta 1 de 3).

Con excepción activada: aparece en disponibles e indica que la correlativa faltante es `Organización de Computadoras 2`. El alumno puede planificarla y guardar la planificación.

---

## 4. Modelo de datos

### 4.1 Columna nueva en `periodo_planificacion`

Archivo: `backend/src/modules/planificacion/entities/periodo-planificacion.entity.ts`

Agregar después de `nombre`:

```ts
@Column({ name: 'excepcion_correlativas', type: 'boolean', default: false })
excepcionCorrelativas: boolean;
```

Con `synchronize: true` (configuración actual de TypeORM) la columna se crea automáticamente. Para entornos con migraciones manuales:

```sql
ALTER TABLE periodo_planificacion
  ADD COLUMN excepcion_correlativas TINYINT(1) NOT NULL DEFAULT 0
  AFTER nombre;
```

### 4.2 Sin tabla nueva

No se crea tabla de excepciones por materia. El flag por período alcanza porque:

- La habilitación se calcula dinámicamente con el progreso y los ancestros actuales.
- Si el progreso o las planificaciones ancestras cambian, la lista se recalcula sola.
- No se necesita auditar qué materias se planificaron bajo excepción para que el flujo funcione.

---

## 5. Backend

### 5.1 Archivos afectados

| Archivo | Cambio |
|---|---|
| `backend/src/modules/planificacion/entities/periodo-planificacion.entity.ts` | Nueva columna `excepcionCorrelativas` |
| `backend/src/modules/planificacion/planificacion.service.ts` | Refactor de cálculo, candidatas, activación, impacto |
| `backend/src/modules/planificacion/planificacion.controller.ts` | Endpoints `GET`/`POST` de excepción |
| `backend/src/modules/planificacion/planificacion.module.ts` | Sin cambios (ya tiene todos los repositorios) |
| `backend/src/modules/progreso/*` | Sin cambios |

### 5.2 Refactor interno: contexto de disponibilidad

Para no duplicar la lógica de correlativas/trayectoria entre "disponibles" y "candidatas de excepción", extraer un helper privado.

Un posible contrato:

```ts
interface ContextoDisponibilidad {
  inscripcion: UsuarioCarrera;
  planEstudios: CarreraMateria[];
  idsCompletadas: Set<number>;
  idsPlanificadasPrevias: Set<number>;
  idsPlanificadasEnTrayectoria: Set<number>;
  idsCumplidos: Set<number>;
  excepcionActiva: boolean;
}
```

Pseudocódigo:

```ts
private async construirContextoDisponibilidad(
  usuarioCarreraId: number,
  trayectoriaId?: number,
  periodoId?: number,
): Promise<ContextoDisponibilidad> {
  const inscripcion = await this.usuarioCarreraRepo.findOne({
    where: { usuarioCarreraId },
    relations: { carrera: true, usuario: true },
  });
  if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');

  const planEstudios = await this.carreraMateriaRepo.find({
    where: { carrera: { carreraId: inscripcion.carrera.carreraId } },
    relations: {
      materia: {
        correlativasRequeridas: { materiaCorrelativa: true, carrera: true },
      },
    },
    order: { orden: 'ASC' },
  });

  const progresos = await this.progresoRepo.find({
    where: { usuario: { usuarioId: inscripcion.usuario.usuarioId } },
    relations: { materia: true, estado: true },
  });

  const idsCompletadas = new Set(
    progresos
      .filter((p) => p.estado.nombre === 'Completada')
      .map((p) => p.materia.materiaId),
  );

  const idsPlanificadasPrevias = new Set<number>();
  const idsPlanificadasEnTrayectoria = new Set<number>();
  let excepcionActiva = false;

  if (periodoId !== undefined) {
    const periodoActual = await this.periodoRepo.findOne({
      where: { periodoId },
    });
    excepcionActiva = periodoActual?.excepcionCorrelativas === true;

    if (trayectoriaId !== undefined && periodoActual) {
      // Misma lógica actual: ancestros desbloquean; ancestros + descendientes
      // se excluyen de disponibles. Los forks hermanos no se afectan.
    }
  }

  return {
    inscripcion,
    planEstudios,
    idsCompletadas,
    idsPlanificadasPrevias,
    idsPlanificadasEnTrayectoria,
    idsCumplidos: new Set([...idsCompletadas, ...idsPlanificadasPrevias]),
    excepcionActiva,
  };
}
```

El cuerpo de ancestros/descendientes es **exactamente el actual** (líneas actuales de `obtenerMateriasDisponibles`), movido a este helper sin cambios de comportamiento.

### 5.3 `obtenerMateriasDisponibles`

Cambios:

1. Construir el contexto con el helper.
2. Leer `excepcionActiva`.
3. Por cada materia del plan:

```ts
const correlativas = (materia.correlativasRequeridas || []).filter(
  (c) => c.carrera.carreraId === inscripcion.carrera.carreraId,
);

const faltantes = correlativas.filter(
  (c) => !idsCumplidos.has(c.materiaCorrelativa.materiaId),
);

if (faltantes.length === 0) {
  disponibles.push({ ...materia, excepcionCorrelativa: false });
  continue;
}

if (
  excepcionActiva &&
  correlativas.length > 1 &&
  faltantes.length === 1
) {
  disponibles.push({
    ...materia,
    excepcionCorrelativa: true,
    correlativaFaltante: {
      materiaId: faltantes[0].materiaCorrelativa.materiaId,
      nombre: faltantes[0].materiaCorrelativa.nombre,
      codigo: faltantes[0].materiaCorrelativa.codigo,
      estado: 'Pendiente',
    },
  });
}
```

Las exclusiones previas se mantienen igual:

- `idsCompletadas.has(materiaId)` → excluir.
- `idsPlanificadasEnTrayectoria.has(materiaId)` → excluir.
- `!materia.activo` → excluir.

Tipo de retorno sugerido (aditivo, no rompe el frontend actual):

```ts
export interface CorrelativaFaltanteInfo {
  materiaId: number;
  nombre: string;
  codigo: string;
  estado: 'Pendiente' | 'En Proceso' | 'Completada';
}

export interface MateriaDisponibleResult extends Materia {
  excepcionCorrelativa: boolean;
  correlativaFaltante?: CorrelativaFaltanteInfo;
}
```

### 5.4 Candidatas de excepción (preview del modal)

Nuevo método público:

```ts
async obtenerExcepcionCandidatas(periodoId: number): Promise<{
  activa: boolean;
  materias: MateriaDisponibleResult[];
}>;
```

Implementación:

1. Cargar el período con `usuarioCarrera` y `carrera`.
2. Construir el contexto (la excepción puede estar activa o no).
3. Recorrer el plan y devolver **solo** las materias no completadas, no planificadas en la trayectoria, con `correlativas.length > 1` y `faltantes.length === 1`.
4. Devolver también `activa: periodo.excepcionCorrelativas`.
5. Si el período no existe → `NotFoundException`.

Este endpoint se usa tanto para previsualizar antes de activar como para consultar el estado después.

### 5.5 Activar excepción

Nuevo método:

```ts
async activarExcepcion(periodoId: number): Promise<{
  activa: boolean;
  materias: MateriaDisponibleResult[];
}> {
  const periodo = await this.periodoRepo.findOne({ where: { periodoId } });
  if (!periodo) throw new NotFoundException('Período no encontrado');

  if (!periodo.excepcionCorrelativas) {
    periodo.excepcionCorrelativas = true;
    await this.periodoRepo.save(periodo);
  }

  return this.obtenerExcepcionCandidatas(periodoId);
}
```

La activación es idempotente: si ya estaba activa, no falla y devuelve las candidatas actuales.

### 5.5.1 Desactivar excepción

Nuevo método:

```ts
async desactivarExcepcion(
  periodoId: number,
): Promise<ExcepcionCorrelativasEstado> {
  const periodo = await this.periodoRepo.findOne({
    where: { periodoId },
    relations: { usuarioCarrera: { carrera: true, usuario: true } },
  });
  if (!periodo) throw new NotFoundException('Período no encontrado');

  if (!periodo.excepcionCorrelativas) {
    return this.obtenerExcepcionCandidatas(periodoId);
  }

  periodo.excepcionCorrelativas = false;
  await this.periodoRepo.save(periodo);

  const idsRemovidas =
    await this.obtenerMateriasDependientesDeExcepcion(periodo);

  if (idsRemovidas.size > 0) {
    const planificadas = await this.materiaPlanificadaRepo.find({
      where: { periodo: { periodoId } },
      relations: { materia: true },
    });
    const aEliminar = planificadas.filter((mp) =>
      idsRemovidas.has(mp.materia.materiaId),
    );
    if (aEliminar.length > 0) {
      await this.materiaPlanificadaRepo.remove(aEliminar);
    }
  }

  const impactadas = await this.calcularImpactoDescendientes(
    periodo,
    idsRemovidas,
  );
  const estado = await this.obtenerExcepcionCandidatas(periodoId);

  return {
    ...estado,
    materiasRemovidas: [...idsRemovidas],
    impactadas,
  };
}
```

`obtenerMateriasDependientesDeExcepcion` calcula qué materias planificadas en el período tienen correlativas faltantes usando solo progreso real + períodos ancestros (sin excepción). Como `planificarMateria` no habría permitido esas materias sin la excepción, son exactamente las que se agregaron mediante ella.

```ts
private async obtenerMateriasDependientesDeExcepcion(
  periodo: PeriodoPlanificacion,
): Promise<Set<number>> {
  const ctx = await this.construirContextoDisponibilidad(
    periodo.usuarioCarrera.usuarioCarreraId,
    periodo.trayectoriaId ?? undefined,
    periodo.periodoId,
  );

  const planificadas = await this.materiaPlanificadaRepo.find({
    where: { periodo: { periodoId: periodo.periodoId } },
    relations: {
      materia: {
        correlativasRequeridas: { materiaCorrelativa: true, carrera: true },
      },
    },
  });

  const ids = new Set<number>();
  for (const mp of planificadas) {
    const correlativas = (mp.materia.correlativasRequeridas || []).filter(
      (c) => c.carrera.carreraId === ctx.inscripcion.carrera.carreraId,
    );
    const faltantes = correlativas.filter(
      (c) => !ctx.idsCumplidos.has(c.materiaCorrelativa.materiaId),
    );
    if (faltantes.length > 0) ids.add(mp.materia.materiaId);
  }
  return ids;
}
```

La desactivación también es idempotente. **Sí elimina** las materias planificadas que dependían de la excepción, tanto de la base como de la grilla y la lista de disponibles. Además, en una trayectoria calcula las materias de períodos descendientes que quedan impactadas (las que dependían de las materias removidas como correlativas) y las devuelve en `impactadas` para avisar al usuario y refrescar las vistas.

### 5.6 `planificarMateria`

No requiere cambios funcionales. Ya valida así:

```ts
const disponibles = await this.obtenerMateriasDisponibles(
  periodo.usuarioCarrera.usuarioCarreraId,
  periodo.trayectoriaId ?? undefined,
  periodo.periodoId,
);
const materiaDisponible = disponibles.some(
  (m) => m.materiaId === dto.materiaId,
);
if (!materiaDisponible) {
  throw new BadRequestException(
    'No se puede planificar: existen correlativas pendientes de aprobación',
  );
}
```

Como `obtenerMateriasDisponibles` ahora lee `excepcionCorrelativas` del período, la validación acepta automáticamente las materias habilitadas por excepción.

### 5.7 Análisis de impacto al eliminar materias de un padre

Archivo: `planificacion.service.ts`, método `verificarImpactoDescendientes`.

Hoy marca como impactada una materia hija si no están todas sus correlativas cumplidas. Con excepción activa en el período hijo, debe permitirse que falte exactamente una, siempre que la materia tenga dos o más correlativas.

Cambio acotado (solo aplica a períodos con `excepcionCorrelativas = true`):

```ts
const faltantes = correlativas.filter(
  (c) =>
    !idsCompletadas.has(c.materiaCorrelativa.materiaId) &&
    !previas.has(c.materiaCorrelativa.materiaId),
);

const permitidaPorExcepcion =
  hijo.excepcionCorrelativas === true &&
  correlativas.length > 1 &&
  faltantes.length === 1;

if (faltantes.length > 0 && !permitidaPorExcepcion) {
  // marcar como impactada y agregar a idsExcluidas
}
```

Interpretación:

- Se elimina una correlativa del padre y al hijo le quedan 0 faltantes → sigue válido.
- Le quedan 1 faltante y el hijo tiene excepción activa → sigue válido, no se cascada.
- Le quedan 2 o más faltantes → la excepción ya no alcanza, se marca impactada.

Con `excepcionCorrelativas = false` el resultado es idéntico al actual.

### 5.8 Controlador

Agregar en `planificacion.controller.ts`:

```ts
@Get('periodos/:id/excepcion')
@ApiOperation({
  summary:
    'Estado de la excepción de correlativas y materias que habilita (a una correlativa de aprobar)',
})
@ApiResponse({ status: 200, description: 'Estado y candidatas' })
@ApiResponse({ status: 404, description: 'Período no encontrado' })
async obtenerExcepcion(@Param('id', ParseIntPipe) id: number) {
  return this.planificacionService.obtenerExcepcionCandidatas(id);
}

@Post('periodos/:id/excepcion')
@HttpCode(200)
@ApiOperation({ summary: 'Activar la excepción de correlativas del período' })
@ApiResponse({ status: 200, description: 'Excepción activada' })
@ApiResponse({ status: 404, description: 'Período no encontrado' })
async activarExcepcion(@Param('id', ParseIntPipe) id: number) {
  return this.planificacionService.activarExcepcion(id);
}

@Delete('periodos/:id/excepcion')
@HttpCode(200)
@ApiOperation({ summary: 'Desactivar la excepción de correlativas del período' })
@ApiResponse({ status: 200, description: 'Excepción desactivada' })
@ApiResponse({ status: 404, description: 'Período no encontrado' })
async desactivarExcepcion(@Param('id', ParseIntPipe) id: number) {
  return this.planificacionService.desactivarExcepcion(id);
}
```

Requiere importar `HttpCode` desde `@nestjs/common`.

### 5.9 Módulo

`PlanificacionModule` ya registra `PeriodoPlanificacion`, `ProgresoMateria`, `CarreraMateria`, `Correlativa`, etc. No hay cambios.

---

## 6. API

### 6.1 Endpoints nuevos

| Método | Ruta | Auth | Body | Respuestas |
|---|---|---|---|---|
| `GET` | `/planificacion/periodos/:id/excepcion` | Bearer | — | `200`: `{ activa, materias, materiasRemovidas: [], impactadas: [] }` · `404`: período no encontrado |
| `POST` | `/planificacion/periodos/:id/excepcion` | Bearer | — | `200`: `{ activa: true, materias, materiasRemovidas: [], impactadas: [] }` · `404`: período no encontrado |
| `DELETE` | `/planificacion/periodos/:id/excepcion` | Bearer | — | `200`: `{ activa: false, materias, materiasRemovidas, impactadas }` (quita las materias agregadas por excepción y reporta impacto en descendientes) · `404`: período no encontrado |

### 6.2 Endpoint modificado

`GET /planificacion/disponibles?usuarioCarreraId=...&trayectoriaId=...&periodoId=...`

- Si el período tiene `excepcionCorrelativas = true`, la respuesta incluye las materias habilitadas por excepción.
- Cada materia agrega (de forma opcional) `excepcionCorrelativa: true` y `correlativaFaltante`.
- Si la excepción está inactiva, la respuesta es idéntica a la actual.

### 6.3 Respuesta de excepción

```typescript
interface ExcepcionCorrelativasEstado {
  activa: boolean;
  materias: {
    materiaId: number;
    nombre: string;
    codigo: string;
    creditos: number;
    cargaHoraria: number;
    correlativasCumplidas: number;
    correlativasTotal: number;
    correlativaFaltante: {
      materiaId: number;
      nombre: string;
      codigo: string;
      estado: 'Pendiente' | 'En Proceso' | 'Completada';
    };
  }[];
  materiasRemovidas: number[];
  impactadas: {
    planificacionId: number;
    materiaId: number;
    nombre: string;
    codigo: string;
    periodoId: number;
    periodoNombre: string;
  }[];
}
```

Ejemplo:

```json
{
  "activa": false,
  "materias": [
    {
      "materiaId": 42,
      "nombre": "Laboratorio de Sistemas Operativos y Redes",
      "codigo": "LSOR",
      "creditos": 6,
      "cargaHoraria": 6,
      "correlativasCumplidas": 2,
      "correlativasTotal": 3,
      "correlativaFaltante": {
        "materiaId": 17,
        "nombre": "Organización de Computadoras 2",
        "codigo": "OC2",
        "estado": "Pendiente"
      }
    }
  ],
  "materiasRemovidas": [],
  "impactadas": []
}
```

> En `POST`/`GET` las dos últimas listas siempre vienen vacías. En `DELETE` `materiasRemovidas` contiene los `materiaId` de las materias quitadas del período e `impactadas` las materias de períodos descendientes que quedaron sin correlativas.

---

## 7. Frontend

### 7.1 Tipos

Archivo: `frontend/src/types/planificacion.types.ts`

```ts
export interface CorrelativaFaltanteInfo {
    materiaId: number;
    nombre: string;
    codigo: string;
    estado: 'Pendiente' | 'En Proceso' | 'Completada';
}

export interface MateriaExcepcion {
    materiaId: number;
    nombre: string;
    codigo: string;
    creditos: number;
    cargaHoraria: number;
    correlativasCumplidas: number;
    correlativasTotal: number;
    correlativaFaltante: CorrelativaFaltanteInfo;
}

export interface ExcepcionCorrelativasEstado {
    activa: boolean;
    materias: MateriaExcepcion[];
    materiasRemovidas: number[];
    impactadas: MateriaImpactada[];
}
```

Extender `MateriaEnCelda` (campos opcionales para no romper usos existentes):

```ts
export interface MateriaEnCelda {
    planificacionId: number;
    materiaId: number;
    nombre: string;
    codigo: string;
    creditos: number;
    cargaHoraria: number;
    excepcionCorrelativa?: boolean;
    correlativaFaltante?: CorrelativaFaltanteInfo;
}
```

Extender `PeriodoPlanificacion`:

```ts
export interface PeriodoPlanificacion {
    // ...
    excepcionCorrelativas?: boolean;
}
```

### 7.2 Servicio

Archivo: `frontend/src/services/planificacion.service.ts`

```ts
async obtenerExcepcionCorrelativas(periodoId: number): Promise<ExcepcionCorrelativasEstado> {
    const response = await api.get(`/planificacion/periodos/${periodoId}/excepcion`);
    return response.data;
}

async activarExcepcionCorrelativas(periodoId: number): Promise<ExcepcionCorrelativasEstado> {
    const response = await api.post(`/planificacion/periodos/${periodoId}/excepcion`);
    return response.data;
}

async desactivarExcepcionCorrelativas(periodoId: number): Promise<ExcepcionCorrelativasEstado> {
    const response = await api.delete(`/planificacion/periodos/${periodoId}/excepcion`);
    return response.data;
}
```

También actualizar el mapeo de `obtenerMateriasDisponibles` para conservar los campos nuevos:

```ts
return response.data.map((m: any) => ({
    planificacionId: 0,
    materiaId: m.materiaId,
    nombre: m.nombre,
    codigo: m.codigo,
    creditos: m.creditos,
    cargaHoraria: m.cargaHoraria,
    excepcionCorrelativa: m.excepcionCorrelativa ?? false,
    correlativaFaltante: m.correlativaFaltante,
}));
```

### 7.3 Hook

Extender `frontend/src/hooks/usePlanificacion.ts` con:

```ts
const { data: excepcion, isLoading: excepcionLoading } = useQuery({
    queryKey: ['planificacion', 'excepcion', store.periodoActivo?.periodoId],
    queryFn: () => planificacionService.obtenerExcepcionCorrelativas(
        store.periodoActivo!.periodoId!,
    ),
    enabled: !!store.periodoActivo?.periodoId,
});

const activarExcepcion = useMutation({
    mutationFn: (periodoId: number) =>
        planificacionService.activarExcepcionCorrelativas(periodoId),
    onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['planificacion', 'excepcion'] });
        queryClient.invalidateQueries({ queryKey: ['planificacion', 'disponibles'] });
        queryClient.invalidateQueries({ queryKey: ['planificacion', 'periodos'] });
        addNotification(
            data.materias.length > 0
                ? `Excepción activada: ${data.materias.length} materia(s) habilitada(s)`
                : 'Excepción activada',
            'success',
        );
    },
    onError: () => addNotification('Error al activar la excepción', 'error'),
});

const desactivarExcepcion = useMutation({
    mutationFn: (periodoId: number) =>
        planificacionService.desactivarExcepcionCorrelativas(periodoId),
    onSuccess: (data) => {
        const idsARemover = new Set([
            ...data.materiasRemovidas,
            ...data.materias.map((m) => m.materiaId),
        ]);
        usePlanificacionStore.getState().removerMateriasPorIds([...idsARemover]);

        queryClient.invalidateQueries({ queryKey: ['planificacion'] });
        queryClient.invalidateQueries({ queryKey: ['trayectoria-arbol'] });
        queryClient.invalidateQueries({ queryKey: ['trayectorias'] });

        if (data.materiasRemovidas.length > 0) {
            let mensaje = `Excepción desactivada: ${data.materiasRemovidas.length} materia(s) quitada(s)`;
            if (data.impactadas.length > 0) {
                mensaje += `; ${data.impactadas.length} materia(s) de planificaciones futuras quedaron afectadas`;
            }
            addNotification(mensaje, data.impactadas.length > 0 ? 'error' : 'success');
        } else {
            addNotification('Excepción desactivada', 'success');
        }
    },
    onError: () => addNotification('Error al desactivar la excepción', 'error'),
});
```

Devolver `excepcion`, `excepcionLoading`, `activarExcepcion` y `desactivarExcepcion` en el objeto del hook.

### 7.4 Nuevo componente: modal de excepción

Archivo: `frontend/src/components/planificacion/ExcepcionCorrelativasModal.tsx`

Props:

```ts
interface ExcepcionCorrelativasModalProps {
    isOpen: boolean;
    onClose: () => void;
    estado: ExcepcionCorrelativasEstado | undefined;
    loading?: boolean;
    confirmando?: boolean;
    desactivando?: boolean;
    onConfirmar: () => void;
    onDesactivar: () => void;
}
```

Contenido:

- Título: `Excepción de correlativas`.
- Descripción:

  > La excepción de correlativas permite cursar una materia aunque te falte **una** correlativa por aprobar. Solo se habilitan materias con dos o más correlativas a las que les falta exactamente una, considerando tu progreso aprobado y las materias ya planificadas en las planificaciones anteriores de la trayectoria. Las materias con una sola correlativa no pueden habilitarse por excepción.
  >
  > Esta excepción **no** marca la correlativa como aprobada ni modifica tu progreso. Seguís siendo responsable de regularizar la situación académica.

- Lista de materias habilitadas (`estado.materias`), cada una con:
  - Nombre y código.
  - `Correlativas: X/Y aprobadas`.
  - Chip de advertencia: `Falta: {correlativaFaltante.nombre} ({codigo})`.
- Si `estado.materias.length === 0`:
  - Mensaje: `No hay materias habilitables por excepción en este período.`
  - Botón confirmar deshabilitado.
- Si `estado.activa`:
  - Mensaje: `La excepción está activa en esta planificación.`
  - Advertencia: al desactivarla, se quitarán de la planificación y de la lista de disponibles las materias habilitadas por excepción; las planificaciones futuras de la trayectoria que dependían de ellas también se verán afectadas.
  - Botones: `Cerrar` (`variant="ghost"`) y `Desactivar excepción` (`variant="danger"`).
- Si no está activa:
  - Botones: `Cancelar` (`variant="ghost"`) y `Activar excepción` (`variant="warning"`). El botón de activación se deshabilita si no hay candidatas.

Reutilizar `Modal` (`frontend/src/components/ui/Modal.tsx`) y `Button` (`frontend/src/components/ui/Button.tsx`).

### 7.5 Integración en `PlanificacionPage`

Archivo: `frontend/src/pages/PlanificacionPage.tsx`

1. Desestructurar del hook:

```ts
const {
    // ...
    excepcion,
    excepcionLoading,
    activarExcepcion,
    desactivarExcepcion,
} = usePlanificacion(usuarioCarreraId, carreraId);
```

2. Estado local:

```ts
const [mostrarExcepcion, setMostrarExcepcion] = useState(false);
```

3. En el header, junto a los botones existentes:

```tsx
<Button
    variant="warning"
    onClick={() => setMostrarExcepcion(true)}
    className={
        excepcion?.activa
            ? 'border-status-warning/40 bg-status-warning/10 text-sm text-status-warning hover:border-status-warning/60 hover:text-status-warning'
            : 'text-sm'
    }
>
    {excepcion?.activa ? 'Excepción activa' : 'Excepción'}
</Button>
```

> El botón siempre abre el modal. Si la excepción está activa, el modal permite desactivarla.

4. Renderizar el modal:

```tsx
<ExcepcionCorrelativasModal
    isOpen={mostrarExcepcion}
    onClose={() => setMostrarExcepcion(false)}
    estado={excepcion}
    loading={excepcionLoading}
    confirmando={activarExcepcion.isPending}
    desactivando={desactivarExcepcion.isPending}
    onConfirmar={() => {
        if (!periodoId) return;
        activarExcepcion.mutate(periodoId, {
            onSuccess: () => setMostrarExcepcion(false),
        });
    }}
    onDesactivar={() => {
        if (!periodoId) return;
        desactivarExcepcion.mutate(periodoId, {
            onSuccess: () => setMostrarExcepcion(false),
        });
    }}
/>
```

5. Se agrega al store la acción `removerMateriasPorIds(materiaIds)` para quitar de `celdas` y `materiasDisponibles` las materias eliminadas por la desactivación, sin tocar el resto de cambios sin guardar. `CalendarioSemanal` no cambia: reacciona solo a `celdas`.

```ts
removerMateriasPorIds: (materiaIds) => {
    const ids = new Set(materiaIds);
    const celdas = Object.fromEntries(
        Object.entries(get().celdas).filter(
            ([, m]) => !m || !ids.has(m.materiaId),
        ),
    ) as Record<string, MateriaEnCelda | null>;
    const materiasDisponibles = get().materiasDisponibles.filter(
        (m) => !ids.has(m.materiaId),
    );
    set({ celdas, materiasDisponibles });
},
```

`desactivarExcepcion` del hook llama a esta acción con `materiasRemovidas` + los `materiaId` de `materias` (candidatas), de modo que también desaparecen las materias que estaban en la grilla pero aún no se habían guardado. Luego invalida `['planificacion']`, `['trayectoria-arbol']` y `['trayectorias']` para refrescar períodos, disponibles, desbloqueables, árbol y listados de trayectoria.

### 7.6 Indicador visual en la lista de materias disponibles

Archivo: `frontend/src/components/planificacion/MateriaDisponibleList.tsx`

Para cada materia con `excepcionCorrelativa === true`, mostrar un chip de advertencia:

```tsx
{materia.excepcionCorrelativa && (
    <span className="badge bg-status-warning/15 text-status-warning mt-1">
        Excepción: falta {materia.correlativaFaltante?.nombre}
    </span>
)}
```

Opcional: agregar un borde/color de advertencia a la card de la materia.

### 7.7 Invalidaciones

Después de activar la excepción, invalidar:

- `['planificacion', 'disponibles', ...]`
- `['planificacion', 'excepcion', periodoId]`
- `['planificacion', 'periodos', usuarioCarreraId]` (para reflejar `excepcionCorrelativas` en el período cacheado)

No es necesario invalidar trayectorias ni `materias-desbloqueables`, porque la excepción no altera esas estructuras.

---

## 8. Reglas de negocio resumidas

| Situación | Comportamiento |
|---|---|
| Excepción inactiva | Todo igual que hoy |
| Excepción activa, materia con 0 correlativas faltantes | Disponible normal (sin marca de excepción) |
| Excepción activa, materia con 2+ correlativas y exactamente 1 faltante | Disponible marcada como excepción |
| Excepción activa, materia con una sola correlativa faltante | No disponible: esa correlativa debe aprobarse o estar planificada en un ancestro |
| Excepción activa, materia con 2 o más correlativas faltantes | No disponible |
| Materia ya completada | Nunca disponible para planificar |
| Materia ya planificada en un ancestro o descendiente de la trayectoria | Excluida de disponibles (sin cambios) |
| Materia planificada en una rama hermana (fork) | No afecta (sin cambios) |
| Correlativa planificada en un período ancestro | Cuenta como cumplida |
| Correlativa planificada en el período actual | No cuenta para otra materia del mismo período |
| Correlativa en progreso real (`En Proceso`) | No cuenta como aprobada |
| Intento de marcar la materia como `En Proceso`/`Completada` en Progreso | Sigue bloqueado por `ProgresoService` |
| Eliminar una correlativa del padre con excepción activa en el hijo | Si el hijo tiene 2+ correlativas y queda 1 faltante, sigue válido; si queda 2+ o tiene una sola correlativa, se marca impactado |

---

## 9. Casos borde y consideraciones

1. **Excepción con 0 candidatas**: se puede activar igual, pero no habilita nada. El frontend puede deshabilitar el botón de confirmar cuando `materias.length === 0` para evitar confusión.
2. **Materia con una sola correlativa**: no es candidata aunque esa correlativa falte. La excepción no reemplaza la aprobación de la única correlativa; debe aprobarse o planificarse en un período ancestro.
3. **Cambios posteriores en ancestros**: la lista de candidatas se recalcula en cada consulta. No hay snapshot que quede desactualizado.
4. **Materia inactiva**: se sigue excluyendo (`!materia.activo`).
5. **Planificación independiente (sin trayectoria)**: la excepción funciona solo con progreso real. No hay ancestros que consultar.
6. **Bifurcaciones**: cada rama evalúa únicamente su cadena de ancestros. Las materias de una rama hermana no habilitan correlativas en otra.
7. **Doble activación/desactivación**: ambos endpoints son idempotentes.
8. **Guardar la planificación**: como `planificarMateria` usa la misma función que el listado, no puede haber desincronización entre lo que se muestra y lo que se acepta.
9. **Desactivación**: `DELETE /periodos/:id/excepcion` apaga el flag y elimina las materias planificadas que dependían de la excepción (en la base y en el store). En trayectorias, las materias de períodos descendientes que pierden correlativas se devuelven en `impactadas` para avisar y refrescar las vistas.
10. **Seguridad**: los endpoints usan el `JwtAuthGuard` global. No se agrega autorización por dueño en esta iteración (consistente con el resto de planificación).

---

## 10. Pruebas sugeridas

### 10.1 Backend

Escenarios de servicio/endpoint:

1. Sin excepción, materia con una correlativa faltante → `GET /disponibles` no la incluye.
2. Activar excepción → `POST /excepcion` devuelve `activa: true` y la materia en `materias`.
3. `GET /disponibles` después de activar → incluye la materia con `excepcionCorrelativa: true` y `correlativaFaltante`.
4. `POST /periodos/:id/materias` con la materia habilitada → `201`.
5. Materia con dos correlativas faltantes → no aparece ni se puede planificar.
6. Materia con correlativas completas → aparece normal, sin marca de excepción.
7. Materia ya completada → no aparece aunque tenga una faltante.
8. Trayectoria: correlativa planificada en el padre → cuenta; si con eso queda una faltante, la materia se habilita.
9. Trayectoria: correlativa planificada en una rama hermana → no cuenta.
10. Trayectoria: materia ya planificada en un descendiente → no aparece.
11. Excepción inactiva → resultados idénticos a la suite actual.
12. `GET /excepcion` con período inexistente → `404`.
13. Análisis de impacto: eliminar una correlativa del padre con excepción activa en el hijo y una sola faltante → el hijo no se marca impactado; con dos faltantes → sí.
14. Persistencia: activar, recargar `GET /periodos` y verificar `excepcionCorrelativas: true`.
15. Desactivar excepción con materias planificadas por excepción → `DELETE /excepcion` devuelve `activa: false`, `materiasRemovidas` con esos `materiaId`, y `GET /periodos/:id/materias` ya no las incluye; `GET /disponibles` vuelve a excluirlas.
16. Desactivar una excepción ya inactiva → `200` (idempotente) y `materiasRemovidas: []`.
17. Materia con una sola correlativa faltante → no aparece en `GET /excepcion` ni en `GET /disponibles` aunque la excepción esté activa.
18. Análisis de impacto: materia hija con una sola correlativa eliminada del padre → se marca impactada aunque el hijo tenga excepción activa.
19. Desactivar en una trayectoria con una materia planificada por excepción que era correlativa de una materia en un período descendiente → esa materia descendiente aparece en `impactadas`.
20. Desactivar no remueve materias planificadas normalmente (correlativas cumplidas) del mismo período.

### 10.2 Frontend (manual)

1. Abrir una planificación → aparece el botón `Excepción`.
2. Click → se abre el modal con la descripción y la lista de materias habilitables.
3. Confirmar → el modal se cierra, la lista de disponibles se actualiza y aparece la materia con chip de advertencia.
4. Arrastrar y guardar → la planificación se guarda correctamente.
5. Recargar la página → la excepción sigue activa y la materia sigue disponible.
6. En una trayectoria, verificar que solo se consideran planificaciones ancestras.
7. Con excepción inactiva, la lista de disponibles es la misma que antes del cambio.
8. Con la excepción activa, abrir el modal → botón `Desactivar excepción`; confirmar → el modal se cierra, la materia desaparece de la grilla y de disponibles, y se muestra el aviso de cuántas se quitaron.
9. Reabrir el modal → permite volver a activarla.
10. Una materia con una sola correlativa faltante no aparece en la lista del modal ni en disponibles, aun con la excepción activa.
11. Desactivar con una materia de excepción sin guardar en la grilla → también desaparece de la grilla.
12. En una trayectoria, tras desactivar, entrar a un período descendiente y verificar que su lista de disponibles y el árbol se recalculan (sin datos viejos en caché).

---

## 11. Documentación a actualizar

Además de este archivo:

1. `docs/database-design.md`
   - Agregar `excepcion_correlativas` al diagrama y a la tabla `periodo_planificacion`.
2. `docs/api-endpoints.md`
   - Agregar los dos endpoints de excepción.
   - Aclarar que `GET /planificacion/disponibles` puede devolver materias habilitadas por excepción.
3. `docs/backend/planificacion-horarios-module.md`
   - Documentar el flag y la lógica de candidatas.
4. `docs/frontend/planificador-horarios-page.md`
   - Documentar el botón, el modal y el chip.
5. `AGENTS.md`
   - Agregar una línea en el estado del proyecto indicando que el sistema de excepciones de correlativas está implementado.

---

## 12. Orden de implementación sugerido

| Paso | Descripción |
|---|---|
| 1 | Agregar `excepcionCorrelativas` a la entidad `PeriodoPlanificacion`. Verificar que TypeORM cree la columna. |
| 2 | Refactorizar la lógica de `obtenerMateriasDisponibles` a un helper privado sin cambiar el comportamiento actual. |
| 3 | Implementar `obtenerExcepcionCandidatas`, `activarExcepcion` y `desactivarExcepcion`. |
| 4 | Modificar `obtenerMateriasDisponibles` para incluir candidatas cuando el flag está activo. |
| 5 | Ajustar `verificarImpactoDescendientes` para respetar la excepción. |
| 6 | Agregar endpoints `GET`/`POST` en el controlador. |
| 7 | Probar backend (suite automática + pruebas manuales con Swagger). |
| 8 | Agregar tipos, servicio y hook en el frontend. |
| 9 | Crear `ExcepcionCorrelativasModal`. |
| 10 | Integrar botón y modal en `PlanificacionPage`. |
| 11 | Agregar chip de excepción en `MateriaDisponibleList`. |
| 12 | Ejecutar `npm run lint` y `npm run build` en frontend; `npm run lint` y `npm run build` en backend. |
| 13 | Actualizar documentación y `AGENTS.md`. |

---

## 13. Fuera de alcance

- Auditar qué usuario activó o desactivó la excepción y cuándo.
- Permitir excepciones con más de una correlativa faltante.
- Que la excepción habilite pasar la materia a `En Proceso` o `Completada` en el módulo de progreso.
- Cambiar el cálculo de estadísticas, créditos o dashboard.
- Agregar `RolesGuard` a los endpoints.
