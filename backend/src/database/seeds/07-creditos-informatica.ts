import { DataSource } from 'typeorm';
import { Carrera } from '../../modules/carreras/entities/carrera.entity';
import { SistemaCreditos } from '../../modules/creditos/entities/sistema-creditos.entity';
import { CategoriaCredito } from '../../modules/creditos/entities/categoria-credito.entity';
import { ActividadCredito } from '../../modules/creditos/entities/actividad-credito.entity';
import { CarreraCategoriaCredito } from '../../modules/creditos/entities/carrera-categoria-credito.entity';
import { CarreraActividadCredito } from '../../modules/creditos/entities/carrera-actividad-credito.entity';

const CARRERA_NOMBRE = 'Licenciatura en Informática';
const TOTAL_CREDITOS = 30;

const CATEGORIAS = [
  {
    nombre: 'MATERIA',
    descripcion:
      'Asignaturas, seminarios y equivalencias (códigos ACA_ y UC_).',
    minimoCreditos: 10,
  },
  {
    nombre: 'ACTIVIDAD',
    descripcion:
      'Instancias extracurriculares, de capacitación, extensión, investigación, deportivas, culturales y laborales (código EF_).',
    minimoCreditos: 10,
  },
];

const ACTIVIDADES = [
  {
    codigo: 'ACA_006',
    nombre: 'ACA: Seminario habilidades blandas',
    creditos: 1,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_008',
    nombre: 'ACA: Actividad Docente: designación como Estudiante Asistente',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_009',
    nombre:
      'ACA: Diplomatura "Formación General para Estudiantes Asistentes de la UNAHUR"',
    creditos: 2,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T127',
    nombre: 'ACA: Electromovilidad I',
    creditos: 5,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T129',
    nombre: 'ACA: Introducción a computación cuántica y tecnologías cuánticas',
    creditos: 5,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T134a',
    nombre: 'ACA: 3 Créditos en Actividades Curriculares Acreditables',
    creditos: 3,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T134b',
    nombre: 'ACA: 4 Créditos en Actividades Curriculares Acreditables',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T134d',
    nombre: 'ACA: 8 Créditos en Actividades Curriculares Acreditables',
    creditos: 8,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T135',
    nombre: 'ACA: Sistemas de información geográfica',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T136',
    nombre: 'ACA: Procesamiento de imágenes y visión por computadora',
    creditos: 5,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_T137',
    nombre: 'ACA: Proyecto integrador Programación',
    creditos: 6,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_018',
    nombre: 'ACA: Lectura de textos académicos en inglés',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_019',
    nombre: 'ACA: Introducción a la escritura académica en inglés',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_020',
    nombre: 'ACA: Asignatura de Intercambio internacional',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_021',
    nombre: 'ACA: Asignatura de Intercambio internacional',
    creditos: 5,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_T148',
    nombre: 'ACA: Física',
    creditos: 6,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_T150',
    nombre: 'ACA: Introducción a los videojuegos',
    creditos: 7,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_T151',
    nombre: 'ACA: Introducción a los Sistemas de Comunicación y Seguridad',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_T158',
    nombre: 'ACA: Electromovilidad I',
    creditos: 5,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_T161',
    nombre: 'ACA: Redes de datos y comunicaciones',
    creditos: 6,
    categoria: 'MATERIA',
  },
  {
    codigo: 'EF_01a',
    nombre: 'ACA: Actividad de Investigación de 6 meses',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_01b',
    nombre: 'ACA: Actividad de Investigación de 6 meses',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_02a',
    nombre: 'ACA: Actividad de Publicación para divulgación',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_02b',
    nombre: 'ACA: Actividad de Publicación para divulgación',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_03a',
    nombre: 'ACA: Actividad de Publicación con evaluación',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_03b',
    nombre: 'ACA: Actividad de Publicación con evaluación',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_10a',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_10b',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_10c',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_10d',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_10e',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_10f',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_12a',
    nombre: 'ACA: Actividad deportiva simple',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_12b',
    nombre: 'ACA: Actividad deportiva simple',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_12c',
    nombre: 'ACA: Actividad deportiva simple',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_13a',
    nombre: 'ACA: Actividad cultural simple',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_13b',
    nombre: 'ACA: Actividad cultural simple',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_13c',
    nombre: 'ACA: Actividad cultural simple',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_14a',
    nombre: 'ACA: Actividad en formación técnico-profesional',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_14b',
    nombre: 'ACA: Actividad en formación técnico-profesional',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_15a',
    nombre: 'ACA: Actividad de voluntariado y/o extensión',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_15b',
    nombre: 'ACA: Actividad de voluntariado y/o extensión',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_16a',
    nombre: 'ACA: Actividad de Intercambio internacional - Modalidad Virtual',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_16b',
    nombre: 'ACA: Actividad de Intercambio internacional - Modalidad Virtual',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_17a',
    nombre:
      'ACA: Actividad de Intercambio internacional - Modalidad Presencial',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T105a',
    nombre: 'ACA: Actividad académica disciplinar',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T105b',
    nombre: 'ACA: Actividad académica disciplinar',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T105c',
    nombre: 'ACA: Actividad académica disciplinar',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T106a',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T106b',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T106c',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T106d',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T107a',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T107b',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T107c',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T107d',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T108a',
    nombre: 'ACA: Actividad Académica - Ponente',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T108b',
    nombre: 'ACA: Actividad Académica - Ponente',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T108c',
    nombre: 'ACA: Actividad Académica - Ponente',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T109a',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T109b',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T109c',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T109d',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T110a',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T110b',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T110c',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T110d',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T110e',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T110f',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T111a',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T111b',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T111c',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T111d',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T111e',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T111f',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T118a',
    nombre: 'ACA: Actividades en la Escuela Internacional de verano',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T118b',
    nombre: 'ACA: Actividades en la Escuela Internacional de verano',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T119a',
    nombre: 'ACA: 1 Crédito en Actividades Curriculares Acreditables',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T119b',
    nombre: 'ACA: 2 Crédito en Actividades Curriculares Acreditables',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T119c',
    nombre: 'ACA: 3 Crédito en Actividades Curriculares Acreditables',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T119d',
    nombre: 'ACA: 4 Crédito en Actividades Curriculares Acreditables',
    creditos: 4,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T119e',
    nombre: 'ACA: 5 Crédito en Actividades Curriculares Acreditables',
    creditos: 5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T119f',
    nombre: 'ACA: 6 Crédito en Actividades Curriculares Acreditables',
    creditos: 6,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_T119g',
    nombre: 'ACA: 7 Crédito en Actividades Curriculares Acreditables',
    creditos: 7,
    categoria: 'ACTIVIDAD',
  },
];

export async function seedCreditosInformatica(dataSource: DataSource) {
  const carreraRepo = dataSource.getRepository(Carrera);
  const sistemaRepo = dataSource.getRepository(SistemaCreditos);
  const categoriaRepo = dataSource.getRepository(CategoriaCredito);
  const actividadRepo = dataSource.getRepository(ActividadCredito);
  const carreraCategoriaRepo = dataSource.getRepository(
    CarreraCategoriaCredito,
  );
  const carreraActividadRepo = dataSource.getRepository(
    CarreraActividadCredito,
  );

  const carrera = await carreraRepo.findOne({
    where: { nombre: CARRERA_NOMBRE },
  });
  if (!carrera) {
    console.log(
      `  · Carrera no encontrada: ${CARRERA_NOMBRE} (se omite seed de créditos)`,
    );
    return;
  }

  const sistemaExistente = await sistemaRepo.findOne({
    where: { carrera: { carreraId: carrera.carreraId } },
  });
  if (!sistemaExistente) {
    await sistemaRepo.save(
      sistemaRepo.create({ carrera, totalCreditos: TOTAL_CREDITOS }),
    );
  }

  const categoriasPorNombre = new Map<string, CategoriaCredito>();

  for (const c of CATEGORIAS) {
    let categoria = await categoriaRepo.findOne({
      where: { nombre: c.nombre },
    });
    if (!categoria) {
      categoria = await categoriaRepo.save(
        categoriaRepo.create({
          nombre: c.nombre,
          descripcion: c.descripcion,
        }),
      );
    }
    categoriasPorNombre.set(c.nombre, categoria);

    const carreraCategoria = await carreraCategoriaRepo.findOne({
      where: {
        carrera: { carreraId: carrera.carreraId },
        categoria: { categoriaCreditoId: categoria.categoriaCreditoId },
      },
    });
    if (!carreraCategoria) {
      await carreraCategoriaRepo.save(
        carreraCategoriaRepo.create({
          carrera,
          categoria,
          minimoCreditos: c.minimoCreditos,
        }),
      );
    }
  }

  let creadas = 0;
  let existentes = 0;
  let asociadasNuevas = 0;

  for (const a of ACTIVIDADES) {
    const categoria = categoriasPorNombre.get(a.categoria);
    if (!categoria) continue;

    const nombre = `${a.nombre} (${a.codigo})`;
    const descripcion = `Código ${a.codigo}`;
    const creditos = a.creditos;

    let actividad = await actividadRepo.findOne({
      where: {
        nombre,
        categoria: { categoriaCreditoId: categoria.categoriaCreditoId },
      },
    });

    if (!actividad) {
      actividad = await actividadRepo.save(
        actividadRepo.create({ categoria, nombre, descripcion, creditos }),
      );
      creadas++;
    } else {
      if (
        actividad.creditos !== creditos ||
        actividad.descripcion !== descripcion
      ) {
        actividad.creditos = creditos;
        actividad.descripcion = descripcion;
        await actividadRepo.save(actividad);
      }
      existentes++;
    }

    const asociada = await carreraActividadRepo.findOne({
      where: {
        carrera: { carreraId: carrera.carreraId },
        actividad: { actividadCreditoId: actividad.actividadCreditoId },
      },
    });
    if (!asociada) {
      await carreraActividadRepo.save(
        carreraActividadRepo.create({ carrera, actividad }),
      );
      asociadasNuevas++;
    }
  }

  console.log(
    `  ✓ Créditos de ${CARRERA_NOMBRE}: ${creadas} actividades nuevas, ${existentes} existentes, ${asociadasNuevas} asociadas a la carrera`,
  );
}
