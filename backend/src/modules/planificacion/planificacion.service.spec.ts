import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PlanificacionService } from './planificacion.service';

type RepoMock = {
  findOne: jest.Mock;
  find: jest.Mock;
};

function crearMateria(materiaId: number, nombre: string, codigo: string) {
  return {
    materiaId,
    nombre,
    codigo,
    descripcion: null,
    cargaHoraria: 4,
    creditos: 5,
    correlativasRequeridas: [],
    esCorrelativaDe: [],
  };
}

function crearEntrada(
  materia: ReturnType<typeof crearMateria>,
  orden: number,
  anio = 1,
  cuatrimestre = 1,
) {
  return {
    carreraMateriaId: materia.materiaId,
    materia,
    anio,
    cuatrimestre,
    orden,
  };
}

describe('PlanificacionService.obtenerProgresoPlanificacion', () => {
  let service: PlanificacionService;
  let periodoRepo: RepoMock;
  let progresoRepo: RepoMock;
  let carreraMateriaRepo: RepoMock;

  const usuarioId = 7;
  const trayectoria = { trayectoriaId: 10, nombre: 'Camino IA' };
  const carrera = {
    carreraId: 1,
    nombre: 'Licenciatura en Informática',
    descripcion: 'Plan de prueba',
    duracionAnios: 5,
  };
  const usuarioCarrera = {
    usuarioCarreraId: 1,
    usuario: { usuarioId },
    carrera,
  };

  const materiaA = crearMateria(1, 'Completada real', 'CR');
  const materiaB = crearMateria(2, 'Solo ancestro', 'SA');
  const materiaC = crearMateria(3, 'Grilla actual', 'GA');
  const materiaD = crearMateria(4, 'Pendiente', 'P');
  const materiaE = crearMateria(5, 'Rama hermana', 'RH');
  const materiaF = crearMateria(6, 'Repetida en ancestros', 'RA');

  const entradas = [
    crearEntrada(materiaA, 1),
    crearEntrada(materiaB, 2),
    crearEntrada(materiaC, 3),
    crearEntrada(materiaD, 4),
    crearEntrada(materiaE, 5),
    crearEntrada(materiaF, 6),
  ];

  function prepararEscenario() {
    const periodoActual = {
      periodoId: 3,
      trayectoriaId: trayectoria.trayectoriaId,
      planificacionOrigenId: 2,
      anio: 2026,
      instancia: 'Verano',
      nombre: 'Actual',
      usuarioCarrera,
      trayectoria,
      materiasPlanificadas: [{ materia: materiaC }],
    };
    const raiz = {
      periodoId: 1,
      trayectoriaId: trayectoria.trayectoriaId,
      planificacionOrigenId: null,
      anio: 2025,
      instancia: '1er Cuatrimestre',
      nombre: 'Raíz',
      materiasPlanificadas: [{ materia: materiaA }, { materia: materiaF }],
    };
    const padre = {
      periodoId: 2,
      trayectoriaId: trayectoria.trayectoriaId,
      planificacionOrigenId: 1,
      anio: 2025,
      instancia: '2do Cuatrimestre',
      nombre: 'Padre',
      materiasPlanificadas: [{ materia: materiaB }, { materia: materiaF }],
    };
    const ramaHermana = {
      periodoId: 4,
      trayectoriaId: trayectoria.trayectoriaId,
      planificacionOrigenId: 1,
      anio: 2025,
      instancia: '2do Cuatrimestre',
      nombre: 'Rama hermana',
      materiasPlanificadas: [{ materia: materiaE }],
    };

    periodoRepo.findOne.mockResolvedValue(periodoActual);
    periodoRepo.find.mockResolvedValue([raiz, padre, ramaHermana]);
    carreraMateriaRepo.find.mockResolvedValue(entradas);
    progresoRepo.find.mockResolvedValue([
      {
        materia: materiaA,
        estado: { nombre: 'Completada' },
        nota: 9,
      },
      {
        materia: materiaE,
        estado: { nombre: 'En Proceso' },
        nota: null,
      },
    ]);

    return { periodoActual };
  }

  beforeEach(() => {
    periodoRepo = { findOne: jest.fn(), find: jest.fn() };
    progresoRepo = { find: jest.fn(), findOne: jest.fn() };
    carreraMateriaRepo = { find: jest.fn(), findOne: jest.fn() };

    service = new PlanificacionService(
      periodoRepo as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      progresoRepo as never,
      carreraMateriaRepo as never,
      {} as never,
    );
  });

  it('calcula la precedencia de estados, ancestros y resumen sin notas', async () => {
    prepararEscenario();

    const resultado = await service.obtenerProgresoPlanificacion(3, usuarioId);
    const porId = new Map(
      resultado.materias.map((materia) => [materia.materiaId, materia]),
    );

    expect(porId.get(materiaA.materiaId)?.estado).toBe('Completada');
    expect(porId.get(materiaA.materiaId)?.periodoCompletado).toBeNull();

    expect(porId.get(materiaB.materiaId)?.estado).toBe('CompletadaEnPeriodo');
    expect(porId.get(materiaB.materiaId)?.periodoCompletado?.etiqueta).toBe(
      '2025 C2',
    );

    expect(porId.get(materiaC.materiaId)?.estado).toBe('En Proceso');
    expect(porId.get(materiaD.materiaId)?.estado).toBe('Pendiente');
    expect(porId.get(materiaE.materiaId)?.estado).toBe('Pendiente');

    expect(porId.get(materiaF.materiaId)?.estado).toBe('CompletadaEnPeriodo');
    expect(porId.get(materiaF.materiaId)?.periodoCompletado?.etiqueta).toBe(
      '2025 C1',
    );

    expect(resultado.resumen).toEqual({
      totalMaterias: 6,
      completadas: 1,
      completadasEnPeriodo: 2,
      enProceso: 1,
      pendientes: 2,
    });
    expect(
      resultado.camino.map((periodo) => ({
        etiqueta: periodo.etiqueta,
        esActual: periodo.esActual,
      })),
    ).toEqual([
      { etiqueta: '2025 C1', esActual: false },
      { etiqueta: '2025 C2', esActual: false },
      { etiqueta: '2026 Verano', esActual: true },
    ]);

    const serializado = JSON.stringify(resultado);
    expect(serializado).not.toContain('"nota"');
    expect(serializado).not.toContain('"tipoAprobacion"');
    expect(serializado).not.toContain('"estadoUsuario"');
  });

  it('rechaza planificaciones de otro usuario', async () => {
    prepararEscenario();

    await expect(
      service.obtenerProgresoPlanificacion(3, usuarioId + 1),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('devuelve 404 si la planificación no existe', async () => {
    periodoRepo.findOne.mockResolvedValue(null);

    await expect(
      service.obtenerProgresoPlanificacion(999, usuarioId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('devuelve 400 si la planificación no pertenece a una trayectoria', async () => {
    periodoRepo.findOne.mockResolvedValue({
      periodoId: 5,
      trayectoriaId: null,
      trayectoria: null,
      usuarioCarrera,
      materiasPlanificadas: [],
    });

    await expect(
      service.obtenerProgresoPlanificacion(5, usuarioId),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
