import { Card } from '../ui/Card';
import { SubjectRow } from '../ui/SubjectRow';

const MATERIAS_EJEMPLO = [
    {
        orden: 1,
        codigo: 'MAT101',
        nombre: 'Análisis matemático I',
        creditos: 6,
        estado: 'Completada',
        nota: 9,
        tipoAprobacion: 'Promocion',
    },
    {
        orden: 2,
        codigo: 'PRO101',
        nombre: 'Programación I',
        creditos: 6,
        estado: 'En Proceso',
        nota: null,
        tipoAprobacion: null,
    },
    {
        orden: 3,
        codigo: 'FIS101',
        nombre: 'Física I',
        creditos: 5,
        estado: 'Pendiente',
        nota: null,
        tipoAprobacion: null,
    },
];

export function AuthPreviewPanel() {
    return (
        <aside className="hidden h-full min-h-0 w-[54%] flex-col justify-center overflow-hidden border-l border-hairline bg-bg-surface p-6 lg:flex xl:p-10">
            <div className="mx-auto flex w-full max-w-md flex-col gap-5">
                <div>
                    <p className="label">Tu expediente académico</p>
                    <p className="mt-2 font-serif text-2xl leading-snug text-text-default">
                        Tu plan, tu progreso y tus planificaciones de cuatrimestres en un solo
                        lugar.
                    </p>
                </div>

                {/* La vista previa se oculta en pantallas bajas para que el login no haga scroll. */}
                <Card
                    padding="sm"
                    inert
                    aria-hidden="true"
                    className="bg-bg-page/40 [@media(max-height:700px)]:hidden"
                >
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="label">1.º año · 1.º cuatrimestre</span>
                        <span className="font-mono text-xs text-text-muted">Vista previa</span>
                    </div>
                    <div className="space-y-2">
                        {MATERIAS_EJEMPLO.map((materia) => (
                            <SubjectRow
                                key={materia.codigo}
                                orden={materia.orden}
                                codigo={materia.codigo}
                                nombre={materia.nombre}
                                creditos={materia.creditos}
                                estado={materia.estado}
                                nota={materia.nota}
                                tipoAprobacion={materia.tipoAprobacion}
                                variant="card"
                                readOnly
                            />
                        ))}
                    </div>
                </Card>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-hairline pt-4">
                    <div>
                        <dt className="label">Plan</dt>
                        <dd className="mt-1 text-sm text-text-subtle">
                            Materias por año y cuatrimestre
                        </dd>
                    </div>
                    <div>
                        <dt className="label">Correlativas</dt>
                        <dd className="mt-1 text-sm text-text-subtle">Requisitos al día</dd>
                    </div>
                    <div className="col-span-2">
                        <dt className="label">Planificaciones de cuatrimestres</dt>
                        <dd className="mt-1 text-sm text-text-subtle">
                            Organizá materias y horarios de cada cuatrimestre
                        </dd>
                    </div>
                </dl>
            </div>
        </aside>
    );
}
