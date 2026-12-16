import { DataSource } from 'typeorm';
import { Carrera } from '../../modules/carreras/entities/carrera.entity';
import { SistemaCreditos } from '../../modules/creditos/entities/sistema-creditos.entity';
import { CategoriaCredito } from '../../modules/creditos/entities/categoria-credito.entity';
import { ActividadCredito } from '../../modules/creditos/entities/actividad-credito.entity';
import { CarreraCategoriaCredito } from '../../modules/creditos/entities/carrera-categoria-credito.entity';
import { CarreraActividadCredito } from '../../modules/creditos/entities/carrera-actividad-credito.entity';

const CARRERA_NOMBRE =
  'Licenciatura en Desarrollo de Videojuegos y Simulaciones';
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
    codigo: 'ACA_TI27',
    nombre: 'ACA: Electromovilidad I',
    creditos: 5,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_TI34a',
    nombre: 'ACA: 3 Créditos en Actividades Curriculares Acreditables',
    creditos: 3,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_TI35',
    nombre: 'ACA: Sistemas de información geográfica',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_TI38',
    nombre: 'ACA: Estructuras de datos',
    creditos: 7,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_TI39',
    nombre: 'ACA: Inglés',
    creditos: 4,
    categoria: 'MATERIA',
  },
  {
    codigo: 'ACA_TI42',
    nombre: 'ACA: Proyecto integrador Videojuegos',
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
    codigo: 'UC_TI52',
    nombre: 'ACA: Lenguajes informáticos I',
    creditos: 6,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_TI53',
    nombre: 'ACA: Automatización industrial',
    creditos: 6,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_TI55',
    nombre: 'ACA: Programación con Objetos II',
    creditos: 7,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_TI56',
    nombre: 'ACA: Organización de computadoras I',
    creditos: 7,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_TI58',
    nombre: 'ACA: Electromovilidad I',
    creditos: 5,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_TI60',
    nombre: 'ACA: Sistemas y organizaciones',
    creditos: 6,
    categoria: 'MATERIA',
  },
  {
    codigo: 'UC_TI61',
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
    codigo: 'EF_TI05a',
    nombre: 'ACA: Actividad académica disciplinar',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI05b',
    nombre: 'ACA: Actividad académica disciplinar',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI05c',
    nombre: 'ACA: Actividad académica disciplinar',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI06a',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI06b',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI06c',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI06d',
    nombre: 'ACA: Actividad Académica Simple - Asistente',
    creditos: 0.5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI07a',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI07b',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI07c',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI07d',
    nombre: 'ACA: Actividad Académica Extendida - Asistente',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI08a',
    nombre: 'ACA: Actividad Académica - Ponente',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI08b',
    nombre: 'ACA: Actividad Académica - Ponente',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI08c',
    nombre: 'ACA: Actividad Académica - Ponente',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI09a',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI09b',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI09c',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI09d',
    nombre: 'ACA: Actividad Académica - Organizador/a',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI10a',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI10b',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI10c',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI10d',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI10e',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI10f',
    nombre: 'ACA: Actividades de Capacitación',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI11a',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI11b',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI11c',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI11d',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI11e',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI11f',
    nombre: 'ACA: Actividad laboral formativa (por 2 meses de duración)',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI18a',
    nombre: 'ACA: Actividades en la Escuela Internacional de verano',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI18b',
    nombre: 'ACA: Actividades en la Escuela Internacional de verano',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI19a',
    nombre: 'ACA: 1 Crédito en Actividades Curriculares Acreditables',
    creditos: 1,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI19b',
    nombre: 'ACA: 2 Crédito en Actividades Curriculares Acreditables',
    creditos: 2,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI19c',
    nombre: 'ACA: 3 Crédito en Actividades Curriculares Acreditables',
    creditos: 3,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI19d',
    nombre: 'ACA: 4 Crédito en Actividades Curriculares Acreditables',
    creditos: 4,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI19e',
    nombre: 'ACA: 5 Crédito en Actividades Curriculares Acreditables',
    creditos: 5,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI19f',
    nombre: 'ACA: 6 Crédito en Actividades Curriculares Acreditables',
    creditos: 6,
    categoria: 'ACTIVIDAD',
  },
  {
    codigo: 'EF_TI19g',
    nombre: 'ACA: 7 Crédito en Actividades Curriculares Acreditables',
    creditos: 7,
    categoria: 'ACTIVIDAD',
  },
];

export async function seedCreditosVideojuegos(dataSource: DataSource) {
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
