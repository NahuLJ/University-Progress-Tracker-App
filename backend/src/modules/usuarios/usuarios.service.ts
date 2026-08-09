import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { UsuarioCarrera } from '../carreras/entities/usuario-carrera.entity';
import { Carrera } from '../carreras/entities/carrera.entity';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { InscribirCarreraDto } from './dto/inscribir-carrera.dto';
import { FiltrarUsuariosDto } from './dto/filtrar-usuarios.dto';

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
    const usuario = await this.usuarioRepo.findOne({
      where: { usuarioId: id },
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return usuario;
  }

  async obtenerDetalle(id: number): Promise<Partial<Usuario>> {
    const usuario = await this.obtenerPerfil(id);
    return this.sanitizar(usuario);
  }

  async actualizarPerfil(
    id: number,
    dto: ActualizarUsuarioDto,
  ): Promise<Usuario> {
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
    const usuario = await this.usuarioRepo.findOne({
      where: { usuarioId },
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    if (usuarioId === solicitanteId)
      throw new BadRequestException('No podés desactivar tu propia cuenta');
    if (!usuario.activo)
      throw new BadRequestException('El usuario ya está inactivo');
    usuario.activo = false;
    await this.usuarioRepo.save(usuario);
  }

  async restaurar(usuarioId: number): Promise<Partial<Usuario>> {
    const usuario = await this.usuarioRepo.findOne({
      where: { usuarioId },
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    if (usuario.activo)
      throw new BadRequestException('El usuario ya está activo');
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
    page: number,
    limit: number,
  ): Promise<{
    data: UsuarioCarrera[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const qb = this.usuarioCarreraRepo
      .createQueryBuilder('uc')
      .innerJoinAndSelect('uc.carrera', 'c')
      .andWhere('uc.usuario_id = :usuarioId', { usuarioId: id })
      .andWhere('c.activo = :activo', { activo: true })
      .orderBy('uc.fecha_inicio', 'DESC');

    const total = await qb.getCount();
    const totalPages = Math.ceil(total / limit);
    const data = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit, totalPages };
  }

  async obtenerCarrerasActivas(
    id: number,
    page: number,
    limit: number,
  ): Promise<{
    data: UsuarioCarrera[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const qb = this.usuarioCarreraRepo
      .createQueryBuilder('uc')
      .innerJoinAndSelect('uc.carrera', 'c')
      .andWhere('uc.usuario_id = :usuarioId', { usuarioId: id })
      .andWhere('uc.activo = :ucActivo', { ucActivo: true })
      .andWhere('c.activo = :activo', { activo: true })
      .orderBy('uc.fecha_inicio', 'DESC');

    const total = await qb.getCount();
    const totalPages = Math.ceil(total / limit);
    const data = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit, totalPages };
  }

  async obtenerCarrerasInactivas(
    id: number,
    page: number,
    limit: number,
  ): Promise<{
    data: UsuarioCarrera[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const qb = this.usuarioCarreraRepo
      .createQueryBuilder('uc')
      .innerJoinAndSelect('uc.carrera', 'c')
      .andWhere('uc.usuario_id = :usuarioId', { usuarioId: id })
      .andWhere('uc.activo = :ucActivo', { ucActivo: false })
      .andWhere('c.activo = :activo', { activo: true })
      .orderBy('uc.fecha_inicio', 'DESC');

    const total = await qb.getCount();
    const totalPages = Math.ceil(total / limit);
    const data = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit, totalPages };
  }

  async inscribirCarrera(
    usuarioId: number,
    dto: InscribirCarreraDto,
  ): Promise<UsuarioCarrera> {
    const carrera = await this.carreraRepo.findOne({
      where: { carreraId: dto.carreraId, activo: true },
    });
    if (!carrera) throw new NotFoundException('Carrera no encontrada');

    const existente = await this.usuarioCarreraRepo.findOne({
      where: {
        usuario: { usuarioId },
        carrera: { carreraId: dto.carreraId },
        activo: true,
      },
    });
    if (existente)
      throw new BadRequestException('Ya estás inscripto en esta carrera');

    const inscripcion = this.usuarioCarreraRepo.create({
      usuario: { usuarioId },
      carrera,
      fechaInicio: dto.fechaInicio,
      activo: true,
    });
    return this.usuarioCarreraRepo.save(inscripcion);
  }

  async desactivarCarrera(
    usuarioId: number,
    usuarioCarreraId: number,
  ): Promise<void> {
    const inscripcion = await this.usuarioCarreraRepo.findOne({
      where: { usuarioCarreraId, usuario: { usuarioId } },
    });
    if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');
    inscripcion.activo = false;
    await this.usuarioCarreraRepo.save(inscripcion);
  }

  async reactivarCarrera(
    usuarioId: number,
    usuarioCarreraId: number,
  ): Promise<UsuarioCarrera> {
    const inscripcion = await this.usuarioCarreraRepo.findOne({
      where: { usuarioCarreraId, usuario: { usuarioId } },
    });
    if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');
    if (inscripcion.activo)
      throw new BadRequestException('La inscripción ya está activa');
    inscripcion.activo = true;
    return this.usuarioCarreraRepo.save(inscripcion);
  }

  async eliminarCarreraDefinitivamente(
    usuarioId: number,
    usuarioCarreraId: number,
  ): Promise<void> {
    const inscripcion = await this.usuarioCarreraRepo.findOne({
      where: { usuarioCarreraId, usuario: { usuarioId } },
    });
    if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');

    await this.usuarioCarreraRepo.remove(inscripcion);
  }
}
