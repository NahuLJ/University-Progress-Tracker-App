import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, IsNull } from 'typeorm';
import { PeriodoPlanificacion } from './entities/periodo-planificacion.entity';
import { MateriaPlanificada } from './entities/materia-planificada.entity';
import { BloqueHorario } from './entities/bloque-horario.entity';
import { UsuarioCarrera } from '../carreras/entities/usuario-carrera.entity';
import { Materia } from '../materias/entities/materia.entity';
import { Correlativa } from '../materias/entities/correlativa.entity';
import { ProgresoMateria } from '../progreso/entities/progreso-materia.entity';
import { CarreraMateria } from '../carreras/entities/carrera-materia.entity';
import { Trayectoria } from '../trayectoria/entities/trayectoria.entity';
import { CrearPeriodoDto } from './dto/crear-periodo.dto';
import { ActualizarPeriodoDto } from './dto/actualizar-periodo.dto';
import { PlanificarMateriaDto } from './dto/planificar-materia.dto';
import type {
  EstadoProgresoPlanificacion,
  InstanciaPlanificacion,
  MateriaProgresoPlanificacion,
  PeriodoCompletadoSimulado,
  PeriodoResumenSimulacion,
  ProgresoPlanificacionResponse,
} from './dto/progreso-planificacion-response.dto';

const ORDEN_INSTANCIA: Record<string, number> = {
  Verano: 0,
  '1er Cuatrimestre': 1,
  '2do Cuatrimestre': 2,
};

const ABREVIATURA_INSTANCIA: Record<string, string> = {
  Verano: 'Verano',
  '1er Cuatrimestre': 'C1',
  '2do Cuatrimestre': 'C2',
};

export interface MateriaImpactada {
  planificacionId: number;
  materiaId: number;
  nombre: string;
  codigo: string;
  periodoId: number;
  periodoNombre: string;
}

export interface NodoArbol {
  periodo: PeriodoPlanificacion | null;
  hijos: NodoArbol[];
}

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

interface ContextoDisponibilidad {
  inscripcion: UsuarioCarrera;
  planEstudios: CarreraMateria[];
  idsCompletadas: Set<number>;
  idsEnProceso: Set<number>;
  idsPlanificadasPrevias: Set<number>;
  idsPlanificadasEnTrayectoria: Set<number>;
  idsCumplidos: Set<number>;
  excepcionActiva: boolean;
}

@Injectable()
export class PlanificacionService {
  constructor(
    @InjectRepository(PeriodoPlanificacion)
    private readonly periodoRepo: Repository<PeriodoPlanificacion>,
    @InjectRepository(MateriaPlanificada)
    private readonly materiaPlanificadaRepo: Repository<MateriaPlanificada>,
    @InjectRepository(BloqueHorario)
    private readonly bloqueRepo: Repository<BloqueHorario>,
    @InjectRepository(UsuarioCarrera)
    private readonly usuarioCarreraRepo: Repository<UsuarioCarrera>,
    @InjectRepository(Materia)
    private readonly materiaRepo: Repository<Materia>,
    @InjectRepository(Correlativa)
    private readonly correlativaRepo: Repository<Correlativa>,
    @InjectRepository(ProgresoMateria)
    private readonly progresoRepo: Repository<ProgresoMateria>,
    @InjectRepository(CarreraMateria)
    private readonly carreraMateriaRepo: Repository<CarreraMateria>,
    @InjectRepository(Trayectoria)
    private readonly trayectoriaRepo: Repository<Trayectoria>,
  ) {}

  async listarPeriodos(
    usuarioCarreraId: number,
    independientes?: boolean,
  ): Promise<PeriodoPlanificacion[]> {
    const where = independientes
      ? {
          usuarioCarrera: { usuarioCarreraId },
          trayectoriaId: IsNull(),
        }
      : {
          usuarioCarrera: { usuarioCarreraId },
        };
    return this.periodoRepo.find({
      where,
      relations: {
        materiasPlanificadas: { materia: true, bloque: true },
        trayectoria: true,
        planificacionOrigen: true,
      },
      order: { anio: 'DESC', instancia: 'ASC' },
    });
  }

  async listarPeriodosPaginado(
    usuarioCarreraId: number,
    page: number,
    limit: number,
    independientes?: boolean,
  ): Promise<{
    data: PeriodoPlanificacion[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const where = independientes
      ? {
          usuarioCarrera: { usuarioCarreraId },
          trayectoriaId: IsNull(),
        }
      : {
          usuarioCarrera: { usuarioCarreraId },
        };
    const [data, total] = await this.periodoRepo.findAndCount({
      where,
      relations: {
        materiasPlanificadas: { materia: true, bloque: true },
        trayectoria: true,
        planificacionOrigen: true,
      },
      order: { anio: 'DESC', instancia: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    const totalPages = Math.ceil(total / limit);
    return { data, total, page, limit, totalPages };
  }

  async obtenerProgresoPlanificacion(
    periodoId: number,
    usuarioIdAutenticado: number,
  ): Promise<ProgresoPlanificacionResponse> {
    const periodo = await this.periodoRepo.findOne({
      where: { periodoId },
      relations: {
        usuarioCarrera: { usuario: true, carrera: true },
        trayectoria: true,
        materiasPlanificadas: { materia: true },
      },
    });
    if (!periodo) {
      throw new NotFoundException('Planificación no encontrada');
    }
    if (periodo.usuarioCarrera.usuario.usuarioId !== usuarioIdAutenticado) {
      throw new ForbiddenException('No tenés acceso a esta planificación');
    }
    if (periodo.trayectoriaId == null || !periodo.trayectoria) {
      throw new BadRequestException(
        'La planificación no pertenece a una trayectoria',
      );
    }

    const trayectoria = periodo.trayectoria;
    const carrera = periodo.usuarioCarrera.carrera;
    const usuarioId = periodo.usuarioCarrera.usuario.usuarioId;
    const carreraId = carrera.carreraId;

    const periodosTrayectoria = await this.periodoRepo.find({
      where: { trayectoriaId: trayectoria.trayectoriaId },
      relations: { materiasPlanificadas: { materia: true } },
    });
    const periodosPorId = new Map<number, PeriodoPlanificacion>();
    for (const p of periodosTrayectoria) {
      periodosPorId.set(p.periodoId, p);
    }
    periodosPorId.set(periodo.periodoId, periodo);

    const ancestros: PeriodoPlanificacion[] = [];
    const visitados = new Set<number>([periodo.periodoId]);
    let actual: PeriodoPlanificacion = periodo;
    while (actual.planificacionOrigenId != null) {
      const origenId = actual.planificacionOrigenId;
      if (visitados.has(origenId)) break;
      const padre = periodosPorId.get(origenId);
      if (!padre || padre.trayectoriaId !== trayectoria.trayectoriaId) break;
      visitados.add(padre.periodoId);
      ancestros.push(padre);
      actual = padre;
    }
    ancestros.reverse();

    const entries = await this.carreraMateriaRepo.find({
      where: { carrera: { carreraId } },
      relations: {
        materia: {
          correlativasRequeridas: { materiaCorrelativa: true, carrera: true },
          esCorrelativaDe: { materia: true, carrera: true },
        },
      },
      order: { orden: 'ASC' },
    });

    const materiaIdsPlan = [
      ...new Set(entries.map((entry) => entry.materia.materiaId)),
    ];
    const progresos =
      materiaIdsPlan.length > 0
        ? await this.progresoRepo.find({
            where: {
              usuario: { usuarioId },
              materia: { materiaId: In(materiaIdsPlan) },
            },
            relations: { materia: true, estado: true },
          })
        : [];

    const completadasReales = new Set(
      progresos
        .filter((p) => p.estado.nombre === 'Completada' && p.nota !== null)
        .map((p) => p.materia.materiaId),
    );

    const planificadasPrevias = new Map<number, PeriodoCompletadoSimulado>();
    for (const ancestro of ancestros) {
      for (const mp of ancestro.materiasPlanificadas ?? []) {
        const materiaId = mp.materia.materiaId;
        if (!planificadasPrevias.has(materiaId)) {
          planificadasPrevias.set(materiaId, {
            periodoId: ancestro.periodoId,
            anio: ancestro.anio,
            instancia: this.normalizarInstancia(ancestro.instancia),
            etiqueta: this.formatearEtiquetaPeriodo(
              ancestro.anio,
              ancestro.instancia,
            ),
          });
        }
      }
    }

    const planificadasActuales = new Set(
      (periodo.materiasPlanificadas ?? []).map((mp) => mp.materia.materiaId),
    );

    const resolverEstado = (
      materiaId: number,
    ): {
      estado: EstadoProgresoPlanificacion;
      periodoCompletado: PeriodoCompletadoSimulado | null;
    } => {
      if (completadasReales.has(materiaId)) {
        return { estado: 'Completada', periodoCompletado: null };
      }
      const periodoPrevio = planificadasPrevias.get(materiaId);
      if (periodoPrevio) {
        return {
          estado: 'CompletadaEnPeriodo',
          periodoCompletado: periodoPrevio,
        };
      }
      if (planificadasActuales.has(materiaId)) {
        return { estado: 'En Proceso', periodoCompletado: null };
      }
      return { estado: 'Pendiente', periodoCompletado: null };
    };

    const materias: MateriaProgresoPlanificacion[] = entries.map((entry) => {
      const materia = entry.materia;
      const estadoMateria = resolverEstado(materia.materiaId);

      const correlativas = (materia.correlativasRequeridas ?? [])
        .filter((c) => !c.carrera || c.carrera.carreraId === carreraId)
        .map((c) => {
          const estadoCorrelativa = resolverEstado(
            c.materiaCorrelativa.materiaId,
          );
          return {
            correlativaId: c.correlativaId,
            materiaId: materia.materiaId,
            materiaCorrelativaId: c.materiaCorrelativa.materiaId,
            materiaCorrelativa: {
              materiaId: c.materiaCorrelativa.materiaId,
              nombre: c.materiaCorrelativa.nombre,
              codigo: c.materiaCorrelativa.codigo,
            },
            estado: estadoCorrelativa.estado,
            periodoCompletado: estadoCorrelativa.periodoCompletado,
          };
        });

      const esCorrelativaDe = (materia.esCorrelativaDe ?? [])
        .filter((c) => !c.carrera || c.carrera.carreraId === carreraId)
        .map((c) => {
          const estadoDependiente = resolverEstado(c.materia.materiaId);
          return {
            materiaId: c.materia.materiaId,
            nombre: c.materia.nombre,
            codigo: c.materia.codigo,
            creditos: c.materia.creditos,
            estado: estadoDependiente.estado,
            periodoCompletado: estadoDependiente.periodoCompletado,
          };
        });

      return {
        materiaId: materia.materiaId,
        carreraMateriaId: entry.carreraMateriaId,
        nombre: materia.nombre,
        codigo: materia.codigo,
        descripcion: materia.descripcion ?? null,
        cargaHoraria: materia.cargaHoraria,
        creditos: materia.creditos,
        anio: entry.anio,
        cuatrimestre: entry.cuatrimestre,
        orden: entry.orden,
        estado: estadoMateria.estado,
        periodoCompletado: estadoMateria.periodoCompletado,
        correlativas,
        esCorrelativaDe,
      };
    });

    const aniosMap = new Map<
      number,
      Map<number, MateriaProgresoPlanificacion[]>
    >();
    for (const materia of materias) {
      let cuatrimestres = aniosMap.get(materia.anio);
      if (!cuatrimestres) {
        cuatrimestres = new Map<number, MateriaProgresoPlanificacion[]>();
        aniosMap.set(materia.anio, cuatrimestres);
      }
      const lista = cuatrimestres.get(materia.cuatrimestre) ?? [];
      lista.push(materia);
      cuatrimestres.set(materia.cuatrimestre, lista);
    }

    const anios = [...aniosMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([anio, cuatrimestres]) => ({
        anio,
        cuatrimestres: [...cuatrimestres.entries()]
          .sort(([a], [b]) => a - b)
          .map(([cuatrimestre, lista]) => ({
            cuatrimestre,
            materias: [...lista].sort((a, b) => a.orden - b.orden),
          })),
      }));

    const resumen = {
      totalMaterias: materias.length,
      completadas: materias.filter((m) => m.estado === 'Completada').length,
      completadasEnPeriodo: materias.filter(
        (m) => m.estado === 'CompletadaEnPeriodo',
      ).length,
      enProceso: materias.filter((m) => m.estado === 'En Proceso').length,
      pendientes: materias.filter((m) => m.estado === 'Pendiente').length,
    };

    const camino = [
      ...ancestros.map((ancestro) => ({
        ...this.toPeriodoResumen(ancestro),
        esActual: false,
      })),
      { ...this.toPeriodoResumen(periodo), esActual: true },
    ];

    return {
      planificacion: {
        ...this.toPeriodoResumen(periodo),
        trayectoria: {
          trayectoriaId: trayectoria.trayectoriaId,
          nombre: trayectoria.nombre,
        },
      },
      camino,
      carrera: {
        carreraId,
        nombre: carrera.nombre,
        descripcion: carrera.descripcion ?? null,
        duracionAnios: Number(carrera.duracionAnios),
      },
      resumen,
      materias,
      anios,
    };
  }

  private toPeriodoResumen(
    periodo: PeriodoPlanificacion,
  ): PeriodoResumenSimulacion {
    return {
      periodoId: periodo.periodoId,
      anio: periodo.anio,
      instancia: this.normalizarInstancia(periodo.instancia),
      nombre: periodo.nombre,
      etiqueta: this.formatearEtiquetaPeriodo(periodo.anio, periodo.instancia),
    };
  }

  private normalizarInstancia(instancia: string): InstanciaPlanificacion {
    if (
      instancia === 'Verano' ||
      instancia === '1er Cuatrimestre' ||
      instancia === '2do Cuatrimestre'
    ) {
      return instancia;
    }
    return 'Verano';
  }

  private formatearEtiquetaPeriodo(anio: number, instancia: string): string {
    const sufijo = ABREVIATURA_INSTANCIA[instancia] ?? instancia;
    return `${anio} ${sufijo}`;
  }

  async crearPeriodo(dto: CrearPeriodoDto): Promise<PeriodoPlanificacion> {
    const inscripcion = await this.usuarioCarreraRepo.findOne({
      where: { usuarioCarreraId: dto.usuarioCarreraId },
    });
    if (!inscripcion) throw new NotFoundException('Inscripción no encontrada');

    if (dto.trayectoriaId !== undefined) {
      const trayectoria = await this.trayectoriaRepo.findOne({
        where: { trayectoriaId: dto.trayectoriaId },
      });
      if (!trayectoria) {
        throw new NotFoundException('Trayectoria no encontrada');
      }
      if (trayectoria.usuarioCarreraId !== dto.usuarioCarreraId) {
        throw new BadRequestException(
          'La trayectoria no pertenece a esta inscripción',
        );
      }

      await this.validarOrdenCronologico(
        dto.trayectoriaId,
        dto.anio,
        dto.instancia,
        dto.planificacionOrigenId,
      );

      if (dto.planificacionOrigenId !== undefined) {
        const origen = await this.periodoRepo.findOne({
          where: { periodoId: dto.planificacionOrigenId },
        });
        if (!origen) {
          throw new NotFoundException('Planificación origen no encontrada');
        }
        if (origen.trayectoriaId !== dto.trayectoriaId) {
          throw new BadRequestException(
            'La planificación origen no pertenece a esta trayectoria',
          );
        }
      }
    } else if (dto.planificacionOrigenId !== undefined) {
      throw new BadRequestException(
        'Una planificación con origen debe pertenecer a una trayectoria',
      );
    }

    const periodo = new PeriodoPlanificacion();
    periodo.usuarioCarrera = inscripcion;
    periodo.trayectoriaId = dto.trayectoriaId ?? null;
    periodo.planificacionOrigenId = dto.planificacionOrigenId ?? null;
    periodo.anio = dto.anio;
    periodo.instancia = dto.instancia;
    periodo.nombre = dto.nombre;

    return this.periodoRepo.save(periodo);
  }

  async actualizarPeriodo(
    id: number,
    dto: ActualizarPeriodoDto,
  ): Promise<PeriodoPlanificacion> {
    const periodo = await this.periodoRepo.findOne({
      where: { periodoId: id },
      relations: { materiasPlanificadas: { materia: true, bloque: true } },
    });
    if (!periodo) throw new NotFoundException('Período no encontrado');

    if (dto.anio !== undefined) periodo.anio = dto.anio;
    if (dto.instancia !== undefined) periodo.instancia = dto.instancia;
    if (dto.nombre !== undefined) periodo.nombre = dto.nombre;

    return this.periodoRepo.save(periodo);
  }

  async eliminarPeriodo(id: number): Promise<void> {
    const periodo = await this.periodoRepo.findOne({
      where: { periodoId: id },
    });
    if (!periodo) throw new NotFoundException('Período no encontrado');

    await this.periodoRepo.remove(periodo);
  }

  async listarBloques(): Promise<BloqueHorario[]> {
    return this.bloqueRepo.find({ order: { horaInicio: 'ASC' } });
  }

  async obtenerMateriasDelPeriodo(
    periodoId: number,
  ): Promise<MateriaPlanificada[]> {
    const periodo = await this.periodoRepo.findOne({ where: { periodoId } });
    if (!periodo) return [];

    return this.materiaPlanificadaRepo.find({
      where: { periodo: { periodoId } },
      relations: { materia: true, bloque: true },
      order: { diaSemana: 'ASC', bloque: { horaInicio: 'ASC' } },
    });
  }

  async planificarMateria(
    periodoId: number,
    dto: PlanificarMateriaDto,
  ): Promise<MateriaPlanificada> {
    const periodo = await this.periodoRepo.findOne({
      where: { periodoId },
      relations: { usuarioCarrera: { carrera: true } },
    });
    if (!periodo) throw new NotFoundException('Período no encontrado');

    const materia = await this.materiaRepo.findOne({
      where: { materiaId: dto.materiaId, activo: true },
    });
    if (!materia) throw new NotFoundException('Materia no encontrada');

    const bloque = await this.bloqueRepo.findOne({
      where: { bloqueId: dto.bloqueId },
    });
    if (!bloque) throw new NotFoundException('Bloque horario no encontrado');

    const conflicto = await this.materiaPlanificadaRepo.findOne({
      where: {
        periodo: { periodoId },
        bloque: { bloqueId: dto.bloqueId },
        diaSemana: dto.diaSemana,
      },
    });
    if (conflicto) {
      throw new BadRequestException(
        'El bloque horario ya está ocupado en ese día para este período',
      );
    }

    const bloquesAsignados = await this.materiaPlanificadaRepo.count({
      where: {
        periodo: { periodoId },
        materia: { materiaId: dto.materiaId },
      },
    });
    const maxBloques = Math.ceil(materia.cargaHoraria / 2);
    if (bloquesAsignados + 1 > maxBloques) {
      throw new BadRequestException(
        'La materia ya tiene todas sus horas planificadas en este período',
      );
    }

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

    const planificacion = this.materiaPlanificadaRepo.create({
      periodo,
      materia,
      bloque,
      diaSemana: dto.diaSemana,
    });
    return this.materiaPlanificadaRepo.save(planificacion);
  }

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
    const idsEnProceso = new Set(
      progresos
        .filter((p) => p.estado.nombre === 'En Proceso')
        .map((p) => p.materia.materiaId),
    );

    const idsPlanificadasPrevias = new Set<number>();
    const idsPlanificadasEnTrayectoria = new Set<number>();
    let excepcionActiva = false;

    let periodoActual: PeriodoPlanificacion | null = null;
    if (periodoId !== undefined) {
      periodoActual = await this.periodoRepo.findOne({
        where: { periodoId },
      });
      excepcionActiva = periodoActual?.excepcionCorrelativas === true;
    }

    if (trayectoriaId !== undefined && periodoActual) {
      const periodosEnTrayectoria = await this.periodoRepo.find({
        where: { trayectoriaId },
        relations: { materiasPlanificadas: { materia: true } },
      });

      const periodosMap = new Map<number, PeriodoPlanificacion>();
      const hijosPorOrigen = new Map<number, PeriodoPlanificacion[]>();
      for (const p of periodosEnTrayectoria) {
        periodosMap.set(p.periodoId, p);
        if (p.planificacionOrigenId != null) {
          const hijos = hijosPorOrigen.get(p.planificacionOrigenId) ?? [];
          hijos.push(p);
          hijosPorOrigen.set(p.planificacionOrigenId, hijos);
        }
      }

      // Períodos ANTERIORES de la misma cadena: desbloquean correlativas y
      // no deben volver a planificarse.
      let current: PeriodoPlanificacion | null = periodoActual;
      while (current.planificacionOrigenId) {
        const ancestro = periodosMap.get(current.planificacionOrigenId);
        if (!ancestro) break;
        for (const mp of ancestro.materiasPlanificadas) {
          idsPlanificadasEnTrayectoria.add(mp.materia.materiaId);
          idsPlanificadasPrevias.add(mp.materia.materiaId);
        }
        current = ancestro;
      }

      // Períodos POSTERIORES de la misma cadena: no desbloquean correlativas,
      // pero la materia ya está ubicada en la línea temporal del camino y no
      // debe volver a planificarse. Las bifurcaciones son cadenas paralelas
      // independientes y no se ven afectadas.
      const pendientes = [
        ...(hijosPorOrigen.get(periodoActual.periodoId) ?? []),
      ];
      while (pendientes.length > 0) {
        const hijo = pendientes.pop()!;
        for (const mp of hijo.materiasPlanificadas) {
          idsPlanificadasEnTrayectoria.add(mp.materia.materiaId);
        }
        pendientes.push(...(hijosPorOrigen.get(hijo.periodoId) ?? []));
      }
    }

    return {
      inscripcion,
      planEstudios,
      idsCompletadas,
      idsEnProceso,
      idsPlanificadasPrevias,
      idsPlanificadasEnTrayectoria,
      idsCumplidos: new Set([...idsCompletadas, ...idsPlanificadasPrevias]),
      excepcionActiva,
    };
  }

  private toCorrelativaFaltante(
    correlativa: Correlativa,
    idsEnProceso: Set<number>,
  ): CorrelativaFaltanteInfo {
    const id = correlativa.materiaCorrelativa.materiaId;
    return {
      materiaId: id,
      nombre: correlativa.materiaCorrelativa.nombre,
      codigo: correlativa.materiaCorrelativa.codigo,
      estado: idsEnProceso.has(id) ? 'En Proceso' : 'Pendiente',
    };
  }

  async obtenerMateriasDisponibles(
    usuarioCarreraId: number,
    trayectoriaId?: number,
    periodoId?: number,
  ): Promise<MateriaDisponibleResult[]> {
    const ctx = await this.construirContextoDisponibilidad(
      usuarioCarreraId,
      trayectoriaId,
      periodoId,
    );

    const disponibles: MateriaDisponibleResult[] = [];

    for (const cm of ctx.planEstudios) {
      const materia = cm.materia;
      const materiaId = materia.materiaId;

      if (!materia.activo) continue;
      if (ctx.idsCompletadas.has(materiaId)) continue;
      if (ctx.idsPlanificadasEnTrayectoria.has(materiaId)) continue;

      const correlativas = (materia.correlativasRequeridas || []).filter(
        (c) => c.carrera.carreraId === ctx.inscripcion.carrera.carreraId,
      );

      const faltantes = correlativas.filter(
        (c) => !ctx.idsCumplidos.has(c.materiaCorrelativa.materiaId),
      );

      if (faltantes.length === 0) {
        disponibles.push({ ...materia, excepcionCorrelativa: false });
        continue;
      }

      if (
        ctx.excepcionActiva &&
        correlativas.length > 1 &&
        faltantes.length === 1
      ) {
        disponibles.push({
          ...materia,
          excepcionCorrelativa: true,
          correlativaFaltante: this.toCorrelativaFaltante(
            faltantes[0],
            ctx.idsEnProceso,
          ),
        });
      }
    }

    return disponibles;
  }

  async obtenerExcepcionCandidatas(
    periodoId: number,
  ): Promise<ExcepcionCorrelativasEstado> {
    const periodo = await this.periodoRepo.findOne({
      where: { periodoId },
      relations: { usuarioCarrera: { carrera: true, usuario: true } },
    });
    if (!periodo) throw new NotFoundException('Período no encontrado');

    const ctx = await this.construirContextoDisponibilidad(
      periodo.usuarioCarrera.usuarioCarreraId,
      periodo.trayectoriaId ?? undefined,
      periodoId,
    );

    const materias: MateriaExcepcion[] = [];

    for (const cm of ctx.planEstudios) {
      const materia = cm.materia;
      const materiaId = materia.materiaId;

      if (!materia.activo) continue;
      if (ctx.idsCompletadas.has(materiaId)) continue;
      if (ctx.idsPlanificadasEnTrayectoria.has(materiaId)) continue;

      const correlativas = (materia.correlativasRequeridas || []).filter(
        (c) => c.carrera.carreraId === ctx.inscripcion.carrera.carreraId,
      );

      const faltantes = correlativas.filter(
        (c) => !ctx.idsCumplidos.has(c.materiaCorrelativa.materiaId),
      );

      if (correlativas.length <= 1 || faltantes.length !== 1) continue;

      materias.push({
        materiaId,
        nombre: materia.nombre,
        codigo: materia.codigo,
        creditos: materia.creditos,
        cargaHoraria: materia.cargaHoraria,
        correlativasCumplidas: correlativas.length - faltantes.length,
        correlativasTotal: correlativas.length,
        correlativaFaltante: this.toCorrelativaFaltante(
          faltantes[0],
          ctx.idsEnProceso,
        ),
      });
    }

    return {
      activa: periodo.excepcionCorrelativas === true,
      materias,
      materiasRemovidas: [],
      impactadas: [],
    };
  }

  async activarExcepcion(
    periodoId: number,
  ): Promise<ExcepcionCorrelativasEstado> {
    const periodo = await this.periodoRepo.findOne({
      where: { periodoId },
    });
    if (!periodo) throw new NotFoundException('Período no encontrado');

    if (!periodo.excepcionCorrelativas) {
      periodo.excepcionCorrelativas = true;
      await this.periodoRepo.save(periodo);
    }

    return this.obtenerExcepcionCandidatas(periodoId);
  }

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
      if (faltantes.length > 0) {
        ids.add(mp.materia.materiaId);
      }
    }
    return ids;
  }

  async obtenerMateriasDesbloqueables(
    periodoId: number,
    materiaIds?: number[],
  ): Promise<
    {
      materiaId: number;
      nombre: string;
      codigo: string;
      creditos: number;
      correlativasCumplidas: number;
      correlativasTotal: number;
      correlativas: {
        materiaId: number;
        nombre: string;
        codigo: string;
        estado: 'Pendiente' | 'En Proceso' | 'Completada';
      }[];
    }[]
  > {
    const periodo = await this.periodoRepo.findOne({
      where: { periodoId },
      relations: { usuarioCarrera: { carrera: true, usuario: true } },
    });
    if (!periodo) return [];

    const usuarioId = periodo.usuarioCarrera.usuario.usuarioId;
    const carreraId = periodo.usuarioCarrera.carrera.carreraId;

    let idsPlanificadas: Set<number>;
    if (materiaIds !== undefined) {
      idsPlanificadas = new Set(materiaIds);
    } else {
      const planificadas = await this.materiaPlanificadaRepo.find({
        where: { periodo: { periodoId } },
        relations: { materia: true },
      });
      idsPlanificadas = new Set(planificadas.map((mp) => mp.materia.materiaId));
    }

    const progresos = await this.progresoRepo.find({
      where: { usuario: { usuarioId } },
      relations: { materia: true, estado: true },
    });
    const idsCompletadas = new Set(
      progresos
        .filter((p) => p.estado.nombre === 'Completada')
        .map((p) => p.materia.materiaId),
    );

    const idsPlanificadasPrevias = new Set<number>();

    if (periodo.trayectoriaId) {
      const periodosEnTrayectoria = await this.periodoRepo.find({
        where: { trayectoriaId: periodo.trayectoriaId },
        relations: { materiasPlanificadas: { materia: true } },
      });

      const periodosMap = new Map<number, PeriodoPlanificacion>();
      for (const p of periodosEnTrayectoria) {
        periodosMap.set(p.periodoId, p);
      }

      // Períodos ANTERIORES de la misma cadena: desbloquean correlativas y no
      // deben ofrecerse como desbloqueables.
      let current: PeriodoPlanificacion | null = periodo;
      while (current.planificacionOrigenId) {
        const ancestro = periodosMap.get(current.planificacionOrigenId);
        if (!ancestro) break;
        for (const mp of ancestro.materiasPlanificadas) {
          idsPlanificadasPrevias.add(mp.materia.materiaId);
        }
        current = ancestro;
      }
    }

    const idsHipoteticamenteCompletadas = new Set([
      ...idsCompletadas,
      ...idsPlanificadas,
      ...idsPlanificadasPrevias,
    ]);

    const planEstudios = await this.carreraMateriaRepo.find({
      where: { carrera: { carreraId } },
      relations: {
        materia: {
          correlativasRequeridas: { materiaCorrelativa: true, carrera: true },
        },
      },
    });

    const resultado: {
      materiaId: number;
      nombre: string;
      codigo: string;
      creditos: number;
      correlativasCumplidas: number;
      correlativasTotal: number;
      correlativas: {
        materiaId: number;
        nombre: string;
        codigo: string;
        estado: 'Pendiente' | 'En Proceso' | 'Completada';
      }[];
    }[] = [];

    for (const cm of planEstudios) {
      const materia = cm.materia;
      const materiaId = materia.materiaId;

      if (!materia.activo) continue;

      if (
        idsCompletadas.has(materiaId) ||
        idsPlanificadas.has(materiaId) ||
        idsPlanificadasPrevias.has(materiaId)
      ) {
        continue;
      }

      const correlativas = (materia.correlativasRequeridas || []).filter(
        (c) => c.carrera.carreraId === carreraId,
      );
      if (correlativas.length === 0) continue;

      const todasCumplidas = correlativas.every((c) =>
        idsHipoteticamenteCompletadas.has(c.materiaCorrelativa.materiaId),
      );
      const desbloqueadaPorEstaPlanificacion = correlativas.some((c) =>
        idsPlanificadas.has(c.materiaCorrelativa.materiaId),
      );

      if (todasCumplidas && desbloqueadaPorEstaPlanificacion) {
        resultado.push({
          materiaId: materia.materiaId,
          nombre: materia.nombre,
          codigo: materia.codigo,
          creditos: materia.creditos,
          correlativasCumplidas: correlativas.filter((c) =>
            idsCompletadas.has(c.materiaCorrelativa.materiaId),
          ).length,
          correlativasTotal: correlativas.length,
          correlativas: correlativas.map((c) => {
            const cm = c.materiaCorrelativa;
            let estado: 'Pendiente' | 'En Proceso' | 'Completada';
            if (idsCompletadas.has(cm.materiaId)) {
              estado = 'Completada';
            } else if (
              idsPlanificadas.has(cm.materiaId) ||
              idsPlanificadasPrevias.has(cm.materiaId)
            ) {
              estado = 'En Proceso';
            } else {
              estado = 'Pendiente';
            }
            return {
              materiaId: cm.materiaId,
              nombre: cm.nombre,
              codigo: cm.codigo,
              estado,
            };
          }),
        });
      }
    }

    return resultado;
  }

  async obtenerImpactoEliminacion(
    materiaPlanificadaId: number,
  ): Promise<MateriaImpactada[]> {
    const mp = await this.materiaPlanificadaRepo.findOne({
      where: { planificacionId: materiaPlanificadaId },
      relations: {
        materia: true,
        periodo: { trayectoria: true },
      },
    });
    if (!mp) {
      throw new NotFoundException('Materia planificada no encontrada');
    }

    const periodo = mp.periodo;
    if (!periodo.trayectoriaId) return [];

    return this.calcularImpactoDescendientes(
      periodo,
      new Set([mp.materia.materiaId]),
    );
  }

  private async calcularImpactoDescendientes(
    periodo: PeriodoPlanificacion,
    idsRemovidas: Set<number>,
  ): Promise<MateriaImpactada[]> {
    if (!periodo.trayectoriaId || idsRemovidas.size === 0) return [];

    const usuarioCarreraId = await this.obtenerUsuarioCarreraId(
      periodo.periodoId,
    );
    const ucCarrera = await this.usuarioCarreraRepo.findOne({
      where: { usuarioCarreraId },
      relations: { carrera: true, usuario: true },
    });
    const carreraId = ucCarrera?.carrera?.carreraId ?? 0;
    const usuarioId = ucCarrera?.usuario?.usuarioId;

    const todasLasPlanificaciones = await this.periodoRepo.find({
      where: { trayectoriaId: periodo.trayectoriaId },
      relations: {
        materiasPlanificadas: { materia: true },
        planificacionOrigen: true,
      },
    });

    const mapaPeriodos = new Map(
      todasLasPlanificaciones.map((p) => [p.periodoId, p]),
    );

    const progresos = await this.progresoRepo.find({
      where: usuarioId
        ? { usuario: { usuarioId } }
        : { usuario: { usuarioId: 0 } },
      relations: { materia: true, estado: true },
    });
    const idsCompletadas = new Set(
      progresos
        .filter((p) => p.estado.nombre === 'Completada')
        .map((p) => p.materia.materiaId),
    );

    const idsExcluidas = new Set(idsRemovidas);
    const impactadas: MateriaImpactada[] = [];

    await this.verificarImpactoDescendientes(
      periodo.periodoId,
      mapaPeriodos,
      idsCompletadas,
      idsExcluidas,
      impactadas,
      carreraId,
    );

    return impactadas;
  }

  async eliminarMateriaPlanificada(
    id: number,
    modo: 'simple' | 'cascade' = 'simple',
  ): Promise<{ eliminadas: number[]; impactadas: MateriaImpactada[] }> {
    const mp = await this.materiaPlanificadaRepo.findOne({
      where: { planificacionId: id },
      relations: {
        materia: true,
        periodo: { trayectoria: true, planificacionOrigen: true },
      },
    });
    if (!mp) {
      throw new NotFoundException('Materia planificada no encontrada');
    }

    if (modo === 'cascade' && mp.periodo.trayectoriaId) {
      const impactadas = await this.obtenerImpactoEliminacion(id);

      const resto = await this.materiaPlanificadaRepo.find({
        where: {
          materia: { materiaId: mp.materia.materiaId },
          periodo: { periodoId: mp.periodo.periodoId },
        },
        relations: { materia: true, periodo: true },
      });

      for (const r of resto) {
        await this.materiaPlanificadaRepo.remove(r);
      }

      const todasEliminadas = new Set<number>();
      for (const r of resto) {
        todasEliminadas.add(r.planificacionId);
      }

      for (const imp of impactadas) {
        const hijosMismaMateria = await this.materiaPlanificadaRepo.find({
          where: {
            materia: { materiaId: imp.materiaId },
            periodo: { periodoId: imp.periodoId },
          },
          relations: { materia: true, periodo: true },
        });
        for (const hm of hijosMismaMateria) {
          todasEliminadas.add(hm.planificacionId);
          await this.materiaPlanificadaRepo.remove(hm);
        }
      }

      return {
        eliminadas: [...todasEliminadas],
        impactadas,
      };
    }

    await this.materiaPlanificadaRepo.remove(mp);
    return { eliminadas: [id], impactadas: [] };
  }

  private obtenerDescendientes(
    periodoId: number,
    mapa: Map<number, PeriodoPlanificacion>,
    visitados: Set<number>,
  ): PeriodoPlanificacion[] {
    const result: PeriodoPlanificacion[] = [];
    for (const [, p] of mapa) {
      if (
        p.planificacionOrigenId === periodoId &&
        !visitados.has(p.periodoId)
      ) {
        visitados.add(p.periodoId);
        result.push(p);
        result.push(...this.obtenerDescendientes(p.periodoId, mapa, visitados));
      }
    }
    return result;
  }

  private async verificarImpactoDescendientes(
    periodoPadreId: number,
    mapaPeriodos: Map<number, PeriodoPlanificacion>,
    idsCompletadas: Set<number>,
    idsExcluidas: Set<number>,
    impactadas: MateriaImpactada[],
    carreraId: number,
  ): Promise<void> {
    const hijos = [...mapaPeriodos.values()].filter(
      (p) => p.planificacionOrigenId === periodoPadreId,
    );

    for (const hijo of hijos) {
      const previas = await this.obtenerPlanificadasPrevias(
        hijo.periodoId,
        idsCompletadas,
      );
      for (const excluida of idsExcluidas) {
        previas.delete(excluida);
      }

      for (const mp of hijo.materiasPlanificadas) {
        const correlativas = await this.correlativaRepo.find({
          where: {
            materia: { materiaId: mp.materia.materiaId },
            carrera: { carreraId },
          },
          relations: { materiaCorrelativa: true },
        });

        if (correlativas.length === 0) continue;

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
          const key = `${mp.materia.materiaId}-${hijo.periodoId}`;
          if (
            !impactadas.some((i) => `${i.materiaId}-${i.periodoId}` === key)
          ) {
            impactadas.push({
              planificacionId: mp.planificacionId,
              materiaId: mp.materia.materiaId,
              nombre: mp.materia.nombre,
              codigo: mp.materia.codigo,
              periodoId: hijo.periodoId,
              periodoNombre: `${hijo.anio} ${hijo.instancia}${hijo.nombre ? ` - ${hijo.nombre}` : ''}`,
            });
          }
          idsExcluidas.add(mp.materia.materiaId);
        }
      }

      await this.verificarImpactoDescendientes(
        hijo.periodoId,
        mapaPeriodos,
        idsCompletadas,
        idsExcluidas,
        impactadas,
        carreraId,
      );
    }
  }

  private async obtenerPlanificadasPrevias(
    periodoId: number,
    idsCompletadas: Set<number>,
  ): Promise<Set<number>> {
    const ids = new Set<number>();

    const actual = await this.periodoRepo.findOne({
      where: { periodoId },
    });
    if (!actual || !actual.trayectoriaId) return ids;

    const todos = await this.periodoRepo.find({
      where: { trayectoriaId: actual.trayectoriaId },
      relations: { materiasPlanificadas: { materia: true } },
    });

    const periodosMap = new Map<number, PeriodoPlanificacion>();
    for (const p of todos) {
      periodosMap.set(p.periodoId, p);
    }

    let current: PeriodoPlanificacion | null = actual;
    while (current.planificacionOrigenId) {
      const ancestro = periodosMap.get(current.planificacionOrigenId);
      if (!ancestro) break;
      for (const mp of ancestro.materiasPlanificadas) {
        if (!idsCompletadas.has(mp.materia.materiaId)) {
          ids.add(mp.materia.materiaId);
        }
      }
      current = ancestro;
    }
    return ids;
  }

  private async obtenerUsuarioCarreraId(periodoId: number): Promise<number> {
    const p = await this.periodoRepo.findOne({
      where: { periodoId },
      relations: { usuarioCarrera: true },
    });
    return p?.usuarioCarrera?.usuarioCarreraId ?? 0;
  }

  private async validarOrdenCronologico(
    trayectoriaId: number,
    anio: number,
    instancia: string,
    planificacionOrigenId?: number,
  ): Promise<void> {
    const anteriores = await this.periodoRepo.find({
      where: { trayectoriaId },
      order: { anio: 'DESC', instancia: 'DESC' },
    });

    const instanciaNum = ORDEN_INSTANCIA[instancia] ?? -1;

    if (planificacionOrigenId !== undefined) {
      const origen = anteriores.find(
        (p) => p.periodoId === planificacionOrigenId,
      );
      if (!origen) return;
      const origenInstanciaNum = ORDEN_INSTANCIA[origen.instancia] ?? -1;
      if (
        anio < origen.anio ||
        (anio === origen.anio && instanciaNum <= origenInstanciaNum)
      ) {
        throw new ConflictException(
          'El nuevo período debe ser cronológicamente posterior al período origen.',
        );
      }
      return;
    }

    for (const p of anteriores) {
      const pInstanciaNum = ORDEN_INSTANCIA[p.instancia] ?? -1;
      if (p.anio > anio || (p.anio === anio && pInstanciaNum >= instanciaNum)) {
        throw new ConflictException(
          'Ya existe una planificación posterior o igual en esta trayectoria. El nuevo período debe ser cronológicamente posterior.',
        );
      }
    }
  }

  private async validarCorrelativas(
    usuarioCarreraId: number,
    materiaId: number,
    carreraId: number,
    trayectoriaId?: number,
    periodoId?: number,
  ): Promise<boolean> {
    const inscripcion = await this.usuarioCarreraRepo.findOne({
      where: { usuarioCarreraId },
      relations: { usuario: true },
    });
    if (!inscripcion) return false;
    const usuarioId = inscripcion.usuario.usuarioId;

    const correlativas = await this.correlativaRepo.find({
      where: {
        materia: { materiaId },
        carrera: { carreraId },
      },
      relations: { materiaCorrelativa: true },
    });

    if (correlativas.length === 0) {
      return true;
    }

    const idsCorrelativas = correlativas.map(
      (c) => c.materiaCorrelativa.materiaId,
    );

    const progresos = await this.progresoRepo.find({
      where: {
        usuario: { usuarioId },
        materia: { materiaId: In(idsCorrelativas) },
      },
      relations: { estado: true, materia: true },
    });

    const completadas = progresos.filter(
      (p) => p.estado.nombre === 'Completada',
    );
    if (completadas.length === correlativas.length) return true;

    if (trayectoriaId !== undefined && periodoId !== undefined) {
      const idsCompletadas = new Set(
        completadas.map((p) => p.materia.materiaId),
      );

      const idsPlanificadasPrevias = await this.obtenerPlanificadasPrevias(
        periodoId,
        idsCompletadas,
      );

      const idsCumplidos = new Set([
        ...idsCompletadas,
        ...idsPlanificadasPrevias,
      ]);

      return idsCorrelativas.every((id) => idsCumplidos.has(id));
    }

    return completadas.length === correlativas.length;
  }
}
