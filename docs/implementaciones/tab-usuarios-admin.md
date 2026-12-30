# Tab de Usuarios en Admin (gestión de usuarios)

> **Estado:** Implementada (backend + frontend), incluida la página de detalle de usuario.
> Objetivo: llevar la gestión de **usuarios** al módulo admin (`/admin` → tab "Usuarios") con
> listado paginado y filtrable, **edición de nombre**, **baja lógica** (`activo = false`) y
> **restauración**, de modo que el progreso de cada usuario **nunca se borre**.
> Patrón de referencia: `docs/implementaciones/creditos-admin-tabs-borrado-logico.md` y el tab
> existente de Carreras/Materias (`TablaCarreras`/`TablaMaterias`).
> **Actualización W6 (2026-12-30):** el listado de usuarios usa `Toolbar` + `DataTable`, incluye
> inactivos siempre (`incluirInactivos: true`), muestra el badge `Activo/Inactivo` siempre que el
> dato exista y `FiltrosModal` solo gestiona ordenamiento (se quitó el checkbox «Incluir
> inactivas»). La página/límite se persisten en la URL (`page`, `limit`), no en `localStorage`.
> Las referencias a `incluirLabel`/`incluirInactivos` en §3.7 y §5.4 son históricas.
> **Actualización W7 (2026-12-30):** `UsuarioDetailPage` usa `Breadcrumb` real (sin breadcrumb
> textual manual ni `BackButton` duplicado), las acciones de cada inscripción van en
> `DropdownMenu` con etiquetas completas («Reactivar inscripción», «Desactivar inscripción»,
> «Eliminar definitivamente»), «Reactivar» pide confirmación con modal, «Inscribir en carrera»
> está en `PageHeader.actions` y la card «Carreras inactivas (N)» muestra contador. El detalle
> histórico de §5.5 se mantiene como referencia.

## 1. Problema

Hoy **no hay forma de administrar usuarios** desde la app:

- No existe un listado global de usuarios: `UsuariosController` solo expone rutas **por `:id`**
  (`GET/PATCH /usuarios/:id` y las de inscripciones). No hay `GET /usuarios`.
- No existe **baja lógica** del usuario: la entidad `Usuario` ya tiene la columna `activo`
  (`boolean`, default `true`) pero ningún endpoint la toca.
- No existe **restauración** (`PATCH /usuarios/:id/restore`).
- El `PATCH /usuarios/:id` existente solo permite cambiar `nombre`, y **no valida que el solicitante
  sea el propio usuario** (la documentación de `docs/backend/users-module.md` promete un `403`, pero
  el código no lo implementa).

Además hay un hueco de seguridad que afecta directamente al sentido de la baja lógica: la
**baja de un usuario no tiene efecto real** hasta que su JWT expire. `JwtStrategy.validate` solo
decodifica el token y no vuelve a consultar la base, y `AuthService.login` no verifica `activo`.

## 2. Requerimientos

1. Nuevo tab **Usuarios** en `/admin` con listado paginado, búsqueda y filtros (igual que
   `TablaCarreras`/`TablaMaterias`).
2. **Edición** del nombre de cada usuario (reutiliza el `PATCH /usuarios/:id` existente).
3. **Baja lógica** (`activo = false`) con modal de confirmación que explique consecuencias.
4. **Restauración** de usuarios dados de baja.
5. **Regla anti auto-desactivación:** no se puede dar de baja a la propia cuenta.
6. **La baja debe ser efectiva de inmediato:** los usuarios inactivos no pueden iniciar sesión ni
   seguir usando la app con un token ya emitido.
7. El **progreso y las inscripciones del usuario se conservan** en todo momento (borrado lógico,
   nunca físico).

## 3. Decisiones de diseño

### 3.1 Borrado lógico con flag `activo`

`Usuario` **ya tiene la columna `activo`** — no se agrega nada a la base (`synchronize: true`,
no hace falta migración). La baja marca `activo = false`; la restauración lo vuelve a `true`.
Mismo patrón que carreras/materias/créditos. **No se borra** ningún `progreso_materia`,
`usuario_carrera`, planificación ni trayectoria.

### 3.2 No auto-desactivación

El `DELETE /usuarios/:id` recibe el `usuarioId` del token (`req.user.usuarioId`) y devuelve
`400 BadRequestException` si coincide con el `:id`. El frontend además deshabilita el botón en la
fila del usuario logueado (usa `useAuthStore`).

### 3.3 Sanitización: nunca exponer `passwordHash`

El `GET /usuarios/:id` actual (`UsuariosService.obtenerPerfil`) devolvía la **entidad completa,
incluyendo `passwordHash`** (bug de seguridad pre-existente). Con la página de detalle se corrigió:
el controller usa `UsuariosService.obtenerDetalle` (nuevo), que devuelve el perfil **sanitizado**.
Todo lo que devuelva el `listar`, `eliminar`, `restaurar` y `obtenerDetalle` quita `passwordHash`
antes de responder vía el helper privado `sanitizar(usuario)`. `obtenerPerfil` sigue devolviendo la
entidad completa para uso **interno** (`actualizarPerfil` necesita persistir el hash; `JwtStrategy`
verifica `activo`).

### 3.4 Conteos por fila (patrón `totalMaterias`/`totalCarreras`)

Cada fila del listado incluye `totalCarreras` (inscripciones **activas** del usuario). Se calcula con
un query de agrupación separado (`GROUP BY usuario_id`), igual que `totalMaterias` en
`CarrerasService.listar` y `totalCarreras` en `MateriasService.listar`.

### 3.5 Seguridad: sin `RolesGuard` todavía

El backend **aún no tiene `RolesGuard`** (ver `AGENTS.md`): cualquier usuario autenticado puede
llamar a los endpoints admin. El tab de usuarios queda **igual que el resto de `/admin`** — se marca
el mismo riesgo pendiente. Cuando se implemente `RolesGuard`, estos endpoints (junto con los de
carreras/materias/créditos) deben protegerse.

### 3.6 La baja lógica debe ser efectiva (hardening de auth)

Sin esto el tab no cumple su propósito: un usuario desactivado podría seguir usando la app 7 días.
Dos cambios puntuales:

- `AuthService.login`: rechazar login si `usuario.activo === false`
  (`403 ForbiddenException`, "Tu cuenta fue desactivada").
- `JwtStrategy.validate`: consultar el usuario en la base y lanzar `UnauthorizedException` si no
  existe o está inactivo. Esto hace que la baja **invalide los tokens ya emitidos** de inmediato
  (solo alcanza a la ruta donde se consulta; los guards que ya pasaron siguen — aceptado, es el
  alcance razonable sin roles).

### 3.7 Reutilización de `FiltrosModal`

`FiltrosModal` sirve tal cual (búsqueda + orden + "Incluir inactivas"), pero el label está
hardcodeado como "Incluir inactivas". Para usuarios conviene un label en masculino opcional:
agregar prop `incluirLabel?: string` con default `'Incluir inactivas'` y pasar
`'Incluir usuarios inactivos'` desde `TablaUsuarios`. Cambio retrocompatible.

## 4. Backend

### 4.1 DTO nuevo — `backend/src/modules/usuarios/dto/filtrar-usuarios.dto.ts`

Mismo esquema que `FiltrarCarrerasDto` (`backend/src/modules/carreras/dto/filtrar-carreras.dto.ts`):

```typescript
import {
  IsOptional,
  IsString,
  IsInt,
  Min,
  IsBoolean,
  IsIn,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';

export class FiltrarUsuariosDto {
  @ApiPropertyOptional({ description: 'Búsqueda por nombre o email' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: ['nombre', 'email', 'fechaRegistro'],
    default: 'nombre',
  })
  @IsOptional()
  @IsIn(['nombre', 'email', 'fechaRegistro'])
  sortBy?: string;

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'ASC' })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC';

  @ApiPropertyOptional({ description: 'Incluir usuarios inactivos' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  incluirInactivos?: boolean;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
```

### 4.2 `UsuariosService` — métodos nuevos

Agregar a `backend/src/modules/usuarios/usuarios.service.ts` (ya inyecta `usuarioRepo` y
`usuarioCarreraRepo`):

```typescript
async listar(query?: FiltrarUsuariosDto): Promise<{
  data: (Usuario & { totalCarreras: number })[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const qb = this.usuarioRepo.createQueryBuilder('u');

  if (!query?.incluirInactivos) {
    qb.andWhere('u.activo = :activo', { activo: true });
  }

  if (query?.search) {
    qb.andWhere('(u.nombre LIKE :search OR u.email LIKE :search)', {
      search: `%${query.search}%`,
    });
  }

  const sortMap: Record<string, string> = {
    nombre: 'u.nombre',
    email: 'u.email',
    fechaRegistro: 'u.fecha_registro',
  };
  const sortBy = sortMap[query?.sortBy ?? ''] ?? 'u.nombre';
  const order = query?.sortOrder === 'DESC' ? 'DESC' : 'ASC';
  qb.orderBy(sortBy, order);

  const page = query?.page ?? 1;
  const limit = query?.limit ?? 20;
  const total = await qb.getCount();
  const totalPages = Math.ceil(total / limit);
  const dataRaw = await qb
    .skip((page - 1) * limit)
    .take(limit)
    .getMany();

  const userIds = dataRaw.map((u) => u.usuarioId);
  const conteos: Record<number, number> = {};
  if (userIds.length > 0) {
    const result: { usuarioId: number; cnt: number }[] =
      await this.usuarioCarreraRepo
        .createQueryBuilder('uc')
        .select('uc.usuario_id', 'usuarioId')
        .addSelect('COUNT(*)', 'cnt')
        .where('uc.usuario_id IN (:...ids)', { ids: userIds })
        .andWhere('uc.activo = :activo', { activo: true })
        .groupBy('uc.usuario_id')
        .getRawMany();
    for (const r of result) {
      conteos[r.usuarioId] = Number(r.cnt);
    }
  }

  const data = dataRaw.map((u) => ({
    ...this.sanitizar(u),
    totalCarreras: conteos[u.usuarioId] ?? 0,
  }));

  return { data, total, page, limit, totalPages };
}

async eliminar(usuarioId: number, solicitanteId: number): Promise<void> {
  const usuario = await this.usuarioRepo.findOne({ where: { usuarioId } });
  if (!usuario) throw new NotFoundException('Usuario no encontrado');
  if (usuarioId === solicitanteId)
    throw new BadRequestException('No podés desactivar tu propia cuenta');
  if (!usuario.activo)
    throw new BadRequestException('El usuario ya está inactivo');
  usuario.activo = false;
  await this.usuarioRepo.save(usuario);
}

async restaurar(usuarioId: number): Promise<Partial<Usuario>> {
  const usuario = await this.usuarioRepo.findOne({ where: { usuarioId } });
  if (!usuario) throw new NotFoundException('Usuario no encontrado');
  if (usuario.activo)
    throw new BadRequestException('El usuario ya está activo');
  usuario.activo = true;
  await this.usuarioRepo.save(usuario);
  return this.sanitizar(usuario);
}

async obtenerDetalle(usuarioId: number): Promise<Partial<Usuario>> {
  const usuario = await this.obtenerPerfil(usuarioId);
  return this.sanitizar(usuario);
}

private sanitizar(usuario: Usuario): Partial<Usuario> {
  const { passwordHash: _hash, ...datosSeguros } = usuario;
  void _hash;
  return datosSeguros;
}
```

Imports necesarios en el service: `FiltrarUsuariosDto`.

> Nota: `Partial<Usuario>` incluye `fechaRegistro` y `activo`, suficiente para el frontend.

### 4.3 `UsuariosController` — rutas nuevas

Agregar a `backend/src/modules/usuarios/usuarios.controller.ts`. Imports nuevos: `Query`,
`DefaultValuePipe` (ya importado), `Request` y `FiltrarUsuariosDto`.

| Método | Ruta | Auth | Body/Query | Service | Descripción |
|---|---|---|---|---|---|
| GET | `/usuarios` | ✅ Bearer | `?search=&sortBy=&sortOrder=&incluirInactivos=&page=&limit=` | `listar` | Listado admin paginado con `totalCarreras` |
| DELETE | `/usuarios/:id` | ✅ Bearer | — | `eliminar(id, req.user.usuarioId)` | Baja lógica (`activo=false`) |
| PATCH | `/usuarios/:id/restore` | ✅ Bearer | — | `restaurar(id)` | Restauración (`activo=true`) |

> El `PATCH /usuarios/:id` existente se reutiliza para editar el nombre (no cambia).

Esquema de ejemplo:

```typescript
@Get()
@ApiOperation({ summary: 'Listar usuarios (admin)' })
@ApiResponse({ status: 200, description: 'Lista paginada de usuarios' })
async listar(@Query() query?: FiltrarUsuariosDto) {
  return this.usuariosService.listar(query);
}

@Delete(':id')
@ApiOperation({ summary: 'Desactivar usuario (baja lógica)' })
@ApiResponse({ status: 200, description: 'Usuario desactivado' })
@ApiResponse({ status: 400, description: 'No podés desactivar tu propia cuenta / ya inactivo' })
@ApiResponse({ status: 404, description: 'Usuario no encontrado' })
async eliminar(
  @Param('id', ParseIntPipe) id: number,
  @Request() req: { user: { usuarioId: number } },
) {
  await this.usuariosService.eliminar(id, req.user.usuarioId);
  return { message: 'Usuario desactivado exitosamente' };
}

@Patch(':id/restore')
@ApiOperation({ summary: 'Restaurar usuario desactivado' })
@ApiResponse({ status: 200, description: 'Usuario restaurado' })
@ApiResponse({ status: 400, description: 'El usuario ya está activo' })
@ApiResponse({ status: 404, description: 'Usuario no encontrado' })
async restaurar(@Param('id', ParseIntPipe) id: number) {
  return this.usuariosService.restaurar(id);
}
```

### 4.4 Hardening de auth (baja efectiva)

**`backend/src/modules/auth/auth.service.ts`** — en `login`, tras validar credenciales:

```typescript
if (!usuario.activo) {
  throw new ForbiddenException('Tu cuenta fue desactivada');
}
```

Agregar `ForbiddenException` a los imports de `@nestjs/common`.

**`backend/src/modules/auth/jwt.strategy.ts`** — consultar el usuario para invalidar la baja de
inmediato:

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly usuariosService: UsuariosService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET!,
    });
  }

  async validate(payload: JwtPayload) {
    const usuario = await this.usuariosService.obtenerPerfil(payload.sub);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Cuenta desactivada');
    }
    return { usuarioId: payload.sub, email: payload.email };
  }
}
```

> `JwtStrategy` ya vive en el módulo `AuthModule`, que **importa `UsuariosModule`** (exporta
> `UsuariosService`), así que la inyección no requiere cambios de módulo. Verificar que
> `AuthModule` tenga `UsuariosModule` en `imports` (así está hoy).

### 4.5 Endurecimiento opcional del `PATCH /usuarios/:id`

El `PATCH /usuarios/:id` actual no valida quién lo llama (ningún usuario podría editar a otro, o a sí
mismo). Recomendado (mínimo, cuando exista `RolesGuard`):

```typescript
if (id !== req.user.usuarioId) {
  throw new ForbiddenException('No tenés permisos para modificar este usuario');
}
```

Si el tab usa el `PATCH` para editar a terceros, esta validación debe permitir el caso admin
(`@Roles('admin')` una vez exista el guard).

### 4.6 API final (resumen)

`UsuariosController`:

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/usuarios` | Listado admin (search, sort, incluirInactivos, paginado) — **nuevo** |
| GET | `/usuarios/:id` | Perfil sanitizado (usa `obtenerDetalle`, sin `passwordHash`) |
| PATCH | `/usuarios/:id` | Editar nombre (existente) |
| PATCH | `/usuarios/:id/restore` | Restaurar — **nuevo** |
| DELETE | `/usuarios/:id` | Baja lógica — **nuevo** |
| GET/POST/DELETE | `/usuarios/:id/carreras*` | Inscripciones (existentes, usadas por el detalle) |

## 5. Frontend

### 5.1 Tipos nuevos — `frontend/src/types/usuario.types.ts`

```typescript
export interface UsuarioAdminRow {
    usuarioId: number;
    nombre: string;
    email: string;
    fechaRegistro: string;
    activo: boolean;
    totalCarreras?: number;
}

export interface UsuarioAdminFilters {
    search?: string;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    incluirInactivos?: boolean;
    page?: number;
    limit?: number;
}
```

### 5.2 Service nuevo — `frontend/src/services/usuarios.service.ts`

Estilo de `carreras.service.ts` (objeto con métodos que usan `api` y devuelven `response.data`):

```typescript
import api from './api';
import type { UsuarioAdminRow, UsuarioAdminFilters } from '../types/usuario.types';
import type { PaginatedResponse } from '../types/api.types';

export const usuariosAdminService = {
    async listarUsuariosAdmin(params?: UsuarioAdminFilters): Promise<PaginatedResponse<UsuarioAdminRow>> {
        const response = await api.get('/usuarios', { params });
        return response.data;
    },

    async actualizarUsuario(id: number, data: { nombre?: string }): Promise<UsuarioAdminRow> {
        const response = await api.patch(`/usuarios/${id}`, data);
        return response.data;
    },

    async eliminarUsuario(id: number): Promise<void> {
        await api.delete(`/usuarios/${id}`);
    },

    async restaurarUsuario(id: number): Promise<UsuarioAdminRow> {
        const response = await api.patch(`/usuarios/${id}/restore`);
        return response.data;
    },
};
```

### 5.3 Hook nuevo — `frontend/src/hooks/useAdminUsuarios.ts`

Patrón de `useAdminMaterias` (`useQuery` + `useMutation` + `useNotificationStore` +
`invalidateQueries`):

| Query | queryKey | queryFn |
|---|---|---|
| `listarUsuarios` | `['usuarios', 'admin', filters, page, limit]` | `listarUsuariosAdmin({ ...filters, page, limit })` |

| Mutation | mutationFn | Invalidación |
|---|---|---|
| `actualizarUsuario` | `actualizarUsuario(id, data)` | `['usuarios', 'admin']`, `['usuario']` |
| `eliminarUsuario` | `eliminarUsuario(id)` | `['usuarios', 'admin']`, `['usuario']` |
| `restaurarUsuario` | `restaurarUsuario(id)` | `['usuarios', 'admin']`, `['usuario']` |

En `onError` leer el mensaje del backend
(`(error as any)?.response?.data?.message || '...'`), patrón de `useAdminMaterias`, para mostrar
"No podés desactivar tu propia cuenta" cuando corresponda.

### 5.4 Componente nuevo — `frontend/src/components/admin/TablaUsuarios.tsx`

Clonar la estructura de `TablaMaterias.tsx`:

- **Búsqueda** con debounce (300 ms) sobre nombre o email.
- **Filtros**: botón "Filtrar" abre `FiltrosModal` con:
  - `SORT_OPTIONS`: `nombre-ASC/DESC`, `email-ASC/DESC`, `fechaRegistro-ASC/DESC`
    ("Fecha de registro (antiguos a nuevos)" / "Fecha de registro (recientes primero)").
  - `incluirInactivos` con label custom `'Incluir usuarios inactivos'` (ver §3.7).
  - Persistir `page`/`limit` en `localStorage` (`admin-usuarios-page`, `admin-usuarios-limit`).
- **Fila** (card `bg-bg-surface-secondary/30 border border-hairline rounded-md`):
  - Avatar con inicial del nombre (círculo `bg-accent-primary/10 text-accent-primary`).
  - `nombre` (bold) + `email` debajo (`text-text-muted text-xs truncate`).
  - Badges: `formatearFecha(fechaRegistro)` (`badge badge-gray`), `totalCarreras` carreras
    (`Badge variant="info"`), y badge Activo/Inactivo siempre visible
    (`Badge variant={activo ? 'success' : 'danger'}`; W6).
  - Acciones (separadas por `border-l border-hairline pl-3`):
    - `ver` (opcional, fase 2): navega a `/admin/usuarios/:id`.
    - `edit`: abre modal de edición de nombre.
    - `delete`/`restore` toggle igual que `TablaMaterias`. **Deshabilitar `delete`** en la fila del
      usuario logueado (`useAuthStore((s) => s.usuario)`; comparar `usuarioId`).
- **Modal de confirmación de baja** (tipo `TablaCarreras`/`TablaMaterias`):
  > "Estás por desactivar el usuario **{nombre}** ({email})."
  > - El usuario no podrá iniciar sesión ni seguir usando la app
  > - Todas sus inscripciones, progreso, planificaciones y trayectorias se conservan en la base
  > - Si se restaura el usuario, recupera el acceso completo a sus datos
- **Modal de edición de nombre** (patrón `CreditoCategoriaModal`: estado local `useState`, no RHF):
  input `nombre` con `minLength=2`, submit llama `actualizarUsuario`.
- Estados: `LoadingSpinner` / `QueryError` / `Paginador` / vacío "No se encontraron usuarios".

### 5.5 Integración en `/admin`

`frontend/src/components/admin/AdminTabs.tsx`:

```typescript
export type TabKey = 'carreras' | 'materias' | 'creditos' | 'usuarios';

const TABS = [
  { key: 'carreras', label: 'Carreras' },
  { key: 'materias', label: 'Materias' },
  { key: 'creditos', label: 'Créditos' },
  { key: 'usuarios', label: 'Usuarios' },
];
```

`frontend/src/pages/AdminPage.tsx`: importar `TablaUsuarios` y agregar:

```tsx
{tab === 'usuarios' && (
  <Card className="p-6">
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-sm font-semibold text-text-default">Usuarios</h2>
    </div>
    <TablaUsuarios />
  </Card>
)}
```

Ampliar el subtítulo de la página: "Gestioná el catálogo de carreras, materias, créditos, correlativas y usuarios."

### 5.6 Cambio menor en `FiltrosModal` (opcional)

Agregar prop `incluirLabel` con default para no romper usos actuales:

```typescript
interface FiltrosModalProps {
  // ...existentes
  incluirLabel?: string; // default 'Incluir inactivas'
}
```

### 5.7 Página de detalle `/admin/usuarios/:id` (implementada)

Detalle de un usuario con gestión de sus inscripciones. Ruta en
`frontend/src/routes/index.tsx` + lazy en `routes/lazy-pages.tsx` (`/admin/usuarios/:id`).
El botón `ver` de la tabla navega a esta página.

**`frontend/src/services/usuarios.service.ts`** — agregar `obtenerUsuario(id)`:
`GET /usuarios/:id` (perfil sanitizado).

**`frontend/src/hooks/useUsuarioDetalle.ts`** — hook nuevo con queries y mutations sobre el
`usuarioId` objetivo (admin) usando los servicios existentes de inscripciones:

| Query | queryKey | queryFn |
|---|---|---|
| `perfil` | `['usuarios', 'detalle', usuarioId]` | `obtenerUsuario(usuarioId)` |
| `activas` | `['carreras', 'activas', usuarioId, 'admin']` | `obtenerCarrerasActivasDelUsuarioPaginado(id, 1, 100)` → `.data` |
| `inactivas` | `['carreras', 'inactivas', usuarioId, 'admin']` | ídem inactivas |
| `disponibles` | `['carreras', 'disponibles', usuarioId, 'admin']` | `obtenerCarrerasDisponiblesParaUsuario(id, 1, 100)` → `.data` |

> ⚠️ **Ojo con el cache:** `CarrerasPage` ("Mis carreras") usa `useInfiniteQuery` con las claves
> `['carreras', 'activas', usuarioId]`, `['carreras', 'inactivas', usuarioId]` y
> `['carreras', 'disponibles', usuarioId]` (datos en forma `{ pages, pageParams }`). Las queries del
> detalle **no deben usar esas claves** con `useQuery` (array plano): React Query cachea por clave, no
> por `queryFn`, y se pisarían las estructuras → `data.pages.flatMap` undefined en "Mis carreras" y
> `data.filter is not a function` en el detalle. Por eso todas las queries del detalle usan el sufijo
> `'admin'` para no chocar.

| Mutation | mutationFn | Invalidación |
|---|---|---|
| `inscribirCarrera` | `inscribirCarrera(usuarioId, { carreraId, fechaInicio })` | claves del usuario: `['carreras', usuarioId]`, `['carreras', 'activas', usuarioId]`, `['carreras', 'inactivas', usuarioId]`, `['carreras', 'disponibles', usuarioId]`, `['estadisticas', 'carreras-resumen', usuarioId]` + `['usuarios', 'admin']` con `refetchType: 'all'` |
| `desinscribirCarrera` | `desinscribirCarrera(usuarioId, usuarioCarreraId)` | ídem |
| `reactivarCarrera` | `reactivarCarrera(usuarioId, usuarioCarreraId)` | ídem |
| `eliminarCarreraDefinitivamente` | `eliminarCarreraDefinitivamente(usuarioId, usuarioCarreraId)` | ídem |

> La invalidación por prefijo (p. ej. `['carreras', 'activas', usuarioId]`) refresca a la vez las
> queries del usuario (`useInfiniteQuery`) y las del detalle (sufijo `'admin'`, que comparte el
> prefijo), así "Mis carreras" y la página de detalle quedan sincronizadas tras una mutación.
> En la lista de usuarios de `/admin` se usa `refetchType: 'all'`: como la tabla no está montada
> desde el detalle, `invalidateQueries` por defecto (`refetchType: 'active'`) solo la marcaría como
> stale y el `totalCarreras` no se actualizaría al volver; con `'all'` se refetcha al instante.

**`frontend/src/pages/UsuarioDetailPage.tsx`** — página nueva:

- Header con botón atrás (`/admin`), breadcrumb "Admin > Usuarios > {nombre}", título con badge
  Activo/Inactivo.
- Card "Información general": email + fecha de registro.
- Card "Carreras activas": botón "Inscribir en carrera" (abre modal con `Select` de carreras
  disponibles — filtra `inscripto === false` — + input fecha), filas con acciones "Desactivar
  inscripción" (modal de confirmación) y "Eliminar definitivamente" (modal `danger` con advertencias).
- Card "Carreras inactivas": filas con acción "Reactivar".
- Estados de carga/error con `LoadingSpinner`/`QueryError`.

## 6. Casos de borde y reglas

| Escenario | Comportamiento |
|---|---|
| Baja de un usuario | `activo=false`. Inscripciones, progreso, planificaciones y trayectorias intactos. |
| Baja de la propia cuenta | `400 BadRequestException` ("No podés desactivar tu propia cuenta"); botón deshabilitado en frontend. |
| Baja de un usuario ya inactivo | `400` ("El usuario ya está inactivo"). |
| Restaurar un usuario activo | `400` ("El usuario ya está activo"). |
| Usuario inactivo intenta loguear | `403 ForbiddenException` ("Tu cuenta fue desactivada"). |
| Usuario inactivo con JWT ya emitido | `JwtStrategy` consulta `activo` → `401 UnauthorizedException`; queda sin acceso de inmediato. |
| Búsqueda | `LIKE %term%` sobre `nombre` y `email`. |
| Orden | `nombre`, `email`, `fecha_registro`; default `nombre ASC`. |
| `passwordHash` | Nunca se devuelve en listado/baja/restauración (`sanitizar`). |
| Filas | `totalCarreras` cuenta solo inscripciones activas. |

## 7. Resumen de archivos

### Backend

| Archivo | Cambio |
|---|---|
| `backend/src/modules/usuarios/dto/filtrar-usuarios.dto.ts` | **nuevo** — filtros del listado admin |
| `backend/src/modules/usuarios/usuarios.service.ts` | `listar`, `eliminar`, `restaurar`, `obtenerDetalle`, `sanitizar` |
| `backend/src/modules/usuarios/usuarios.controller.ts` | `GET /usuarios`, `DELETE /usuarios/:id`, `PATCH /usuarios/:id/restore`; `GET /usuarios/:id` usa `obtenerDetalle` |
| `backend/src/modules/auth/auth.service.ts` | `login` rechaza usuarios inactivos (`ForbiddenException`) |
| `backend/src/modules/auth/jwt.strategy.ts` | `validate` consulta `UsuariosService` y valida `activo` |

### Frontend

| Archivo | Cambio |
|---|---|
| `frontend/src/types/usuario.types.ts` | **nuevo** — `UsuarioAdminRow`, `UsuarioAdminFilters` |
| `frontend/src/services/usuarios.service.ts` | **nuevo** — `usuariosAdminService` (listar/obtener/actualizar/eliminar/restaurar) |
| `frontend/src/hooks/useAdminUsuarios.ts` | **nuevo** — query + 3 mutations del tab |
| `frontend/src/hooks/useUsuarioDetalle.ts` | **nuevo** — perfil + inscripciones + mutations del detalle |
| `frontend/src/components/admin/TablaUsuarios.tsx` | **nuevo** — tabla paginada con baja/restauración y botón "Ver" |
| `frontend/src/pages/UsuarioDetailPage.tsx` | **nuevo** — detalle de usuario con gestión de inscripciones |
| `frontend/src/components/admin/AdminTabs.tsx` | agrega tab `'usuarios'` |
| `frontend/src/pages/AdminPage.tsx` | renderiza `TablaUsuarios` |
| `frontend/src/components/admin/FiltrosModal.tsx` | prop opcional `incluirLabel` (retrocompatible) |
| `frontend/src/routes/index.tsx` + `routes/lazy-pages.tsx` | ruta `/admin/usuarios/:id` |

### Docs

| Archivo | Cambio |
|---|---|
| `docs/api-endpoints.md` | nuevas rutas de `/usuarios`, perfil sanitizado + notas de baja |
| `docs/frontend/admin-page.md` | tab Usuarios + página de detalle |
| `docs/backend/users-module.md` | listado, baja, restauración y detalle |
| `docs/backend/auth-module.md` | `JwtStrategy` valida `activo` |

## 8. Verificación

1. Backend: `npm run build` (en `backend/`).
2. Frontend: `npm run lint` y `npm run build` (en `frontend/`).
3. Manual:
   - Abrir `/admin` → tab "Usuarios". Lista usuarios con nombre, email, fecha de registro y cantidad
     de carreras.
   - Buscar por nombre/email y filtrar incluyendo inactivos; probar orden por fecha de registro.
   - Editar el nombre de un usuario y verificar que persiste (`PATCH /usuarios/:id`).
   - Dar de baja a un usuario con progreso → desaparece del listado (sin `incluirInactivos`), su
     progreso queda en la base y **no puede volver a loguear** (`403`).
   - Intentar darse de baja a uno mismo → `400` y botón deshabilitado.
   - Restaurar al usuario → vuelve al listado y recupera acceso.
   - Con un JWT emitido antes de la baja: verificar que tras desactivar el usuario recibe `401`.
   - Detalle: desde la tabla, "Ver" abre `/admin/usuarios/:id` con perfil, carreras activas e
     inactivas. Probar inscribir en una carrera, desactivar una inscripción, reactivarla y
     eliminar una definitivamente (confirmando que el progreso se conserva).
