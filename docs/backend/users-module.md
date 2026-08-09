# Módulo Usuarios — Especificación Técnica


> ✅ **Implementado en `backend/`** — Código completo y compilando sin errores.

## Endpoints de la API

### GET /api/usuarios/:id

Obtiene los datos de un usuario por su ID (requiere autenticación). Respuesta **sanitizada**
(nunca incluye `passwordHash`): `UsuariosService.obtenerDetalle` = `obtenerPerfil` + `sanitizar`.

| Código | Descripción |
|---|---|
| 200 | Retorna `{ usuarioId, nombre, email, fechaRegistro, activo }` |
| 404 | Usuario no encontrado |

### PATCH /api/usuarios/:id

Actualiza parcialmente los datos del perfil del usuario autenticado. Solo el propio usuario puede modificar su perfil.

**Request Body:**
```json
{
    "nombre": "Juan Carlos Pérez"
}
```

| Código | Descripción |
|---|---|
| 200 | Perfil actualizado exitosamente |
| 400 | Error de validación |
| 403 | No autorizado para modificar este perfil |
| 404 | Usuario no encontrado |

### GET /api/usuarios

Listado **admin** de usuarios con búsqueda, orden, filtro de inactivos y paginación (no devuelve `passwordHash`; cada item incluye `totalCarreras` de inscripciones activas).

| Query Param | Tipo | Default | Descripción |
|---|---|---|---|
| `search` | string | — | Búsqueda `LIKE` por nombre o email |
| `sortBy` | `nombre \| email \| fechaRegistro` | `nombre` | Campo de orden |
| `sortOrder` | `ASC \| DESC` | `ASC` | Dirección |
| `incluirInactivos` | boolean | `false` | Incluir usuarios inactivos |
| `page` | number | 1 | Número de página |
| `limit` | number | 20 | Cantidad por página |

| Código | Descripción |
|---|---|
| 200 | `{ data: [{ usuarioId, nombre, email, fechaRegistro, activo, totalCarreras }], total, page, limit, totalPages }` |

### DELETE /api/usuarios/:id

Desactiva un usuario (**baja lógica**, `activo = false`). No se puede desactivar la propia cuenta.
Inscripciones, progreso, planificaciones y trayectorias se conservan.

| Código | Descripción |
|---|---|
| 200 | Usuario desactivado |
| 400 | No podés desactivar tu propia cuenta / el usuario ya está inactivo |
| 404 | Usuario no encontrado |

### PATCH /api/usuarios/:id/restore

Restaura un usuario desactivado (`activo = true`).

| Código | Descripción |
|---|---|
| 200 | Usuario restaurado |
| 400 | El usuario ya está activo |
| 404 | Usuario no encontrado |

### GET /api/usuarios/:id/carreras

Retorna todas las carreras asociadas al usuario (inscripciones activas e inactivas). Con paginación.

| Query Param | Tipo | Default | Descripción |
|---|---|---|---|
| `page` | number | 1 | Número de página |
| `limit` | number | 12 | Cantidad por página |

| Código | Descripción |
|---|---|
| 200 | `{ data: [{ usuarioCarreraId, carrera: { id, nombre }, fechaInicio, activo }], total, page, limit, totalPages }` |
| 404 | Usuario no encontrado |

### GET /api/usuarios/:id/carreras-activas

Retorna solo las inscripciones activas del usuario (excluye soft delete). Con paginación.

| Query Param | Tipo | Default | Descripción |
|---|---|---|---|
| `page` | number | 1 | Número de página |
| `limit` | number | 12 | Cantidad por página |

| Código | Descripción |
|---|---|
| 200 | `{ data: [{ usuarioCarreraId, carrera: { id, nombre }, fechaInicio, activo: true }], total, page, limit, totalPages }` |
| 404 | Usuario no encontrado |

### GET /api/usuarios/:id/carreras-inactivas

Retorna solo las inscripciones desactivadas (soft delete) del usuario. Con paginación.

| Query Param | Tipo | Default | Descripción |
|---|---|---|---|
| `page` | number | 1 | Número de página |
| `limit` | number | 12 | Cantidad por página |

| Código | Descripción |
|---|---|
| 200 | `{ data: [{ usuarioCarreraId, carrera: { id, nombre }, fechaInicio, activo: false }], total, page, limit, totalPages }` |
| 404 | Usuario no encontrado |

### POST /api/usuarios/:id/carreras

Inscribe al usuario en una nueva carrera.

**Request Body:**
```json
{
    "carreraId": 1,
    "fechaInicio": "2026-03-01"
}
```

| Código | Descripción |
|---|---|
| 201 | Inscripción creada exitosamente |
| 400 | El usuario ya está inscripto en esta carrera |
| 404 | Carrera no encontrada |

### DELETE /api/usuarios/:id/carreras/:usuarioCarreraId

Da de baja (desactiva) la inscripción del usuario en una carrera. No elimina físicamente el registro, solo marca `activo = false`.

| Código | Descripción |
|---|---|
| 200 | Inscripción desactivada |
| 404 | Inscripción no encontrada |

### PATCH /api/usuarios/:id/carreras/:usuarioCarreraId/reactivar

Reactivar una inscripción previamente desactivada (soft delete).

| Código | Descripción |
|---|---|
| 200 | Inscripción reactivada |
| 400 | La inscripción ya está activa |
| 404 | Inscripción no encontrada |

### DELETE /api/usuarios/:id/carreras/:usuarioCarreraId/definitivo

Elimina definitivamente la inscripción y, mediante `ON DELETE CASCADE`, sus planificaciones y trayectorias. El **progreso se conserva**: `progreso_materia` pertenece al `usuario` (progreso compartido), no a la inscripción, por lo que no se elimina en cascada.

| Código | Descripción |
|---|---|
| 200 | Inscripción eliminada |
| 404 | Inscripción no encontrada |

---

## DTOs

### CrearUsuarioDto

```typescript
import { IsString, IsEmail, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CrearUsuarioDto {
    @ApiProperty({ example: 'Juan Pérez' })
    @IsString()
    @MinLength(2)
    @MaxLength(150)
    nombre: string;

    @ApiProperty({ example: 'juan@example.com' })
    @IsEmail()
    email: string;

    @ApiProperty({ example: '$2b$12$...' })
    @IsString()
    passwordHash: string;
}
```

### ActualizarUsuarioDto

```typescript
import { IsOptional, IsString, MinLength, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ActualizarUsuarioDto {
    @ApiPropertyOptional({ example: 'Juan Carlos Pérez' })
    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(150)
    nombre?: string;
}
```

### InscribirCarreraDto

```typescript
import { IsInt, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InscribirCarreraDto {
    @ApiProperty({ example: 1 })
    @IsInt()
    carreraId: number;

    @ApiProperty({ example: '2026-03-01' })
    @IsDateString()
    fechaInicio: string;
}
```

---

## Lógica del Service

### UsuariosService

```typescript
@Injectable()
export class UsuariosService {
    constructor(
        @InjectRepository(Usuario)
        private readonly usuarioRepo: Repository<Usuario>,
        @InjectRepository(UsuarioCarrera)
        private readonly usuarioCarreraRepo: Repository<UsuarioCarrera>,
        @InjectRepository(Carrera)
        private readonly carreraRepo: Repository<Carrera>,
    ) {}

    async buscarPorEmail(email: string): Promise<Usuario | null> {
        return this.usuarioRepo.findOne({ where: { email } });
    }

    async crear(dto: CrearUsuarioDto): Promise<Usuario> {
        const usuario = this.usuarioRepo.create(dto);
        return this.usuarioRepo.save(usuario);
    }

    async obtenerPerfil(id: number): Promise<Usuario> {
        const usuario = await this.usuarioRepo.findOne({ where: { usuarioId: id } });
        if (!usuario) throw new NotFoundException('Usuario no encontrado');
        return usuario;
    }

    async obtenerDetalle(id: number): Promise<Partial<Usuario>> {
        const usuario = await this.obtenerPerfil(id);
        return this.sanitizar(usuario);
    }

    async actualizarPerfil(id: number, dto: ActualizarUsuarioDto): Promise<Usuario> {
        const usuario = await this.obtenerPerfil(id);
        Object.assign(usuario, dto);
        return this.usuarioRepo.save(usuario);
    }

    async listar(query?: FiltrarUsuariosDto): Promise<{
        data: (Partial<Usuario> & { totalCarreras: number })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }> {
        const qb = this.usuarioRepo.createQueryBuilder('u');
        if (!query?.incluirInactivos) qb.andWhere('u.activo = :activo', { activo: true });
        if (query?.search) {
            qb.andWhere('(u.nombre LIKE :search OR u.email LIKE :search)', { search: `%${query.search}%` });
        }
        const sortMap: Record<string, string> = {
            nombre: 'u.nombre', email: 'u.email', fechaRegistro: 'u.fecha_registro',
        };
        const sortBy = sortMap[query?.sortBy ?? ''] ?? 'u.nombre';
        const order = query?.sortOrder === 'DESC' ? 'DESC' : 'ASC';
        qb.orderBy(sortBy, order);
        const page = query?.page ?? 1;
        const limit = query?.limit ?? 20;
        const total = await qb.getCount();
        const totalPages = Math.ceil(total / limit);
        const dataRaw = await qb.skip((page - 1) * limit).take(limit).getMany();

        // Conteo de inscripciones ACTIVAS por usuario (GROUP BY usuario_id)
        const userIds = dataRaw.map((u) => u.usuarioId);
        const conteos: Record<number, number> = {};
        if (userIds.length > 0) {
            const result = await this.usuarioCarreraRepo
                .createQueryBuilder('uc')
                .select('uc.usuario_id', 'usuarioId')
                .addSelect('COUNT(*)', 'cnt')
                .where('uc.usuario_id IN (:...ids)', { ids: userIds })
                .andWhere('uc.activo = :activo', { activo: true })
                .groupBy('uc.usuario_id')
                .getRawMany();
            for (const r of result) conteos[r.usuarioId] = Number(r.cnt);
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
        if (!usuario.activo) throw new BadRequestException('El usuario ya está inactivo');
        usuario.activo = false;
        await this.usuarioRepo.save(usuario);
    }

    async restaurar(usuarioId: number): Promise<Partial<Usuario>> {
        const usuario = await this.usuarioRepo.findOne({ where: { usuarioId } });
        if (!usuario) throw new NotFoundException('Usuario no encontrado');
        if (usuario.activo) throw new BadRequestException('El usuario ya está activo');
        usuario.activo = true;
        await this.usuarioRepo.save(usuario);
        return this.sanitizar(usuario);
    }

    private sanitizar(usuario: Usuario): Partial<Usuario> {
        const { passwordHash: _hash, ...datosSeguros } = usuario;
        void _hash;
        return datosSeguros;
    }

    async obtenerCarreras(
        id: number,
        page: number = 1,
        limit: number = 12,
    ): Promise<{
        data: UsuarioCarrera[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }> {
        const [data, total] = await this.usuarioCarreraRepo.findAndCount({
            where: { usuario: { usuarioId: id } },
            relations: { carrera: true },
            order: { fechaInicio: 'DESC' },
            skip: (page - 1) * limit,
            take: limit,
        });
        return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    async inscribirCarrera(usuarioId: number, dto: InscribirCarreraDto): Promise<UsuarioCarrera> {
        const carrera = await this.carreraRepo.findOne({ where: { carreraId: dto.carreraId } });
        if (!carrera) throw new NotFoundException('Carrera no encontrada');

        const existente = await this.usuarioCarreraRepo.findOne({
            where: {
                usuario: { usuarioId },
                carrera: { carreraId: dto.carreraId },
                activo: true,
            },
        });
        if (existente) throw new BadRequestException('Ya estás inscripto en esta carrera');

        const inscripcion = this.usuarioCarreraRepo.create({
            usuario: { usuarioId },
            carrera,
            fechaInicio: dto.fechaInicio,
            activo: true,
        });
        return this.usuarioCarreraRepo.save(inscripcion);
    }

    async desactivarCarrera(usuarioId: number, usuarioCarreraId: number): Promise<void> {
        const inscripcion = await this.usuarioCarreraRepo.findOne({
            where: { usuarioCarreraId, usuario: { usuarioId } },
        });
        if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');
        inscripcion.activo = false;
        await this.usuarioCarreraRepo.save(inscripcion);
    }

    async obtenerCarrerasActivas(id: number, page: number = 1, limit: number = 12): Promise<{
        data: UsuarioCarrera[]; total: number; page: number; limit: number; totalPages: number;
    }> {
        const [data, total] = await this.usuarioCarreraRepo.findAndCount({
            where: { usuario: { usuarioId: id }, activo: true },
            relations: { carrera: true },
            order: { fechaInicio: 'DESC' },
            skip: (page - 1) * limit,
            take: limit,
        });
        return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    async obtenerCarrerasInactivas(id: number, page: number = 1, limit: number = 12): Promise<{
        data: UsuarioCarrera[]; total: number; page: number; limit: number; totalPages: number;
    }> {
        const [data, total] = await this.usuarioCarreraRepo.findAndCount({
            where: { usuario: { usuarioId: id }, activo: false },
            relations: { carrera: true },
            order: { fechaInicio: 'DESC' },
            skip: (page - 1) * limit,
            take: limit,
        });
        return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    async reactivarCarrera(usuarioId: number, usuarioCarreraId: number): Promise<UsuarioCarrera> {
        const inscripcion = await this.usuarioCarreraRepo.findOne({
            where: { usuarioCarreraId, usuario: { usuarioId } },
        });
        if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');
        if (inscripcion.activo) throw new BadRequestException('La inscripción ya está activa');
        inscripcion.activo = true;
        return this.usuarioCarreraRepo.save(inscripcion);
    }

    async eliminarCarreraDefinitivamente(usuarioId: number, usuarioCarreraId: number): Promise<void> {
        const inscripcion = await this.usuarioCarreraRepo.findOne({
            where: { usuarioCarreraId, usuario: { usuarioId } },
        });
        if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');

        await this.usuarioCarreraRepo.remove(inscripcion);
    }
}
```

---

## Entidades TypeORM

### UsuarioEntity

```typescript
@Entity('usuario')
export class Usuario {
    @PrimaryGeneratedColumn()
    usuarioId: number;

    @Column({ length: 150 })
    nombre: string;

    @Column({ length: 200, unique: true })
    email: string;

    @Column({ name: 'password_hash', length: 255 })
    passwordHash: string;

    @Column({ name: 'fecha_registro', type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
    fechaRegistro: Date;

    @Column({ default: true })
    activo: boolean;

    @OneToMany(() => UsuarioCarrera, (uc) => uc.usuario)
    usuarioCarreras: UsuarioCarrera[];

    // Progreso compartido: un mismo progreso de materia vale para todas sus carreras
    @OneToMany(() => ProgresoMateria, (pm) => pm.usuario)
    progresos: ProgresoMateria[];
}
```

### UsuarioCarreraEntity

```typescript
@Entity('usuario_carrera')
@Unique(['usuario', 'carrera'])
export class UsuarioCarrera {
    @PrimaryGeneratedColumn()
    usuarioCarreraId: number;

    @ManyToOne(() => Usuario, (u) => u.usuarioCarreras, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'usuario_id' })
    usuario: Usuario;

    @ManyToOne(() => Carrera, (c) => c.usuarioCarreras, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'carrera_id' })
    carrera: Carrera;

    @Column({ name: 'fecha_inicio', type: 'date' })
    fechaInicio: string;

    @Column({ name: 'fecha_fin', type: 'date', nullable: true })
    fechaFin: string;

    @Column({ default: true })
    activo: boolean;

    @OneToMany(() => PeriodoPlanificacion, (pp) => pp.usuarioCarrera)
    periodos: PeriodoPlanificacion[];

    @OneToMany(() => Trayectoria, (t) => t.usuarioCarrera)
    trayectorias: Trayectoria[];
}
```
