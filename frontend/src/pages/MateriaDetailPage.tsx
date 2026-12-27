import { useParams, Link } from 'react-router-dom';
import { useMateriaDetalle } from '../hooks/useMateriaDetalle';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { BackButton } from '../components/ui/BackButton';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { QueryError } from '../components/common/QueryError';

interface GrupoReq {
    carreraNombre: string;
    items: { correlativaId: number; materiaCorrelativaNombre: string; materiaCorrelativaCodigo: string; materiaCorrelativaId: number }[];
}

interface GrupoEsc {
    carreraNombre: string;
    items: { correlativaId: number; materiaNombre: string; materiaCodigo: string; materiaId: number }[];
}

function groupReq(corr: any[]): GrupoReq[] {
    const map = new Map<number, GrupoReq>();
    for (const c of corr) {
        const car = c.carrera;
        if (!map.has(car.carreraId)) {
            map.set(car.carreraId, { carreraNombre: car.nombre, items: [] });
        }
        map.get(car.carreraId)!.items.push({
            correlativaId: c.correlativaId,
            materiaCorrelativaNombre: c.materiaCorrelativa.nombre,
            materiaCorrelativaCodigo: c.materiaCorrelativa.codigo,
            materiaCorrelativaId: c.materiaCorrelativa.materiaId,
        });
    }
    return Array.from(map.values());
}

function groupEsc(corr: any[]): GrupoEsc[] {
    const map = new Map<number, GrupoEsc>();
    for (const c of corr) {
        const car = c.carrera;
        if (!map.has(car.carreraId)) {
            map.set(car.carreraId, { carreraNombre: car.nombre, items: [] });
        }
        map.get(car.carreraId)!.items.push({
            correlativaId: c.correlativaId,
            materiaNombre: c.materia.nombre,
            materiaCodigo: c.materia.codigo,
            materiaId: c.materia.materiaId,
        });
    }
    return Array.from(map.values());
}

export function MateriaDetailPage() {
    const { id } = useParams<{ id: string }>();
    const materiaId = Number(id);

    const { data: materia, isLoading, isError, error, refetch } = useMateriaDetalle(materiaId);

    if (isLoading) return <LoadingSpinner />;
    if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
    if (!materia) return null;

    const reqGroups = groupReq((materia as any).correlativasRequeridas ?? []);
    const escGroups = groupEsc((materia as any).esCorrelativaDe ?? []);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <BackButton to="/admin" label="Volver a administración" />
                    <div>
                        <p className="text-sm text-text-muted">Admin &gt; Materias &gt; {materia.nombre}</p>
                        <h1 className="text-2xl font-bold text-text-default">{materia.nombre}</h1>
                    </div>
                </div>
                <Link to={`/admin/materias/${materiaId}/editar`} className="btn-primary">
                    Editar materia
                </Link>
            </div>

            <Card title="Información general">
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <span className="text-slate-400">Código:</span>{' '}
                        <Badge variant="info">{materia.codigo}</Badge>
                    </div>
                    <div className="col-span-2"><span className="text-slate-400">Descripción:</span> <span className="text-white">{materia.descripcion ?? '-'}</span></div>
                    <div>
                        <span className="text-slate-400">Carga horaria:</span>{' '}
                        <Badge variant="default">{materia.cargaHoraria}h</Badge>
                    </div>
                    <div>
                        <span className="text-slate-400">Créditos:</span>{' '}
                        <Badge variant="default">{materia.creditos}</Badge>
                    </div>
                </div>
            </Card>

            {(materia as any).carreras && (materia as any).carreras.length > 0 && (
                <Card title="Carreras que la contienen">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-hairline text-text-muted text-left">
                                <th className="py-2 pr-4 font-medium">Carrera</th>
                                <th className="py-2 pr-4 font-medium">Año</th>
                                <th className="py-2 pr-4 font-medium">Cuatrimestre</th>
                                <th className="py-2 font-medium">Orden</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(materia as any).carreras.map((c: any) => (
                                <tr key={c.carreraId} className="border-b border-hairline">
                                    <td className="py-2 pr-4">
                                        <Link to={`/carreras/${c.carreraId}`} className="text-accent-primary hover:underline">
                                            {c.nombre}
                                        </Link>
                                    </td>
                                    <td className="py-2 pr-4 text-text-subtle">{c.anio}</td>
                                    <td className="py-2 pr-4 text-text-subtle">{c.cuatrimestre}</td>
                                    <td className="py-2 text-text-subtle">{c.orden}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Correlativas requeridas">
                    {reqGroups.length === 0 ? (
                        <p className="text-sm text-text-muted">No requiere correlativas.</p>
                    ) : (
                        <div className="space-y-4">
                            {reqGroups.map((g) => (
                                <div key={g.carreraNombre}>
                                    <h4 className="text-sm font-medium text-accent-primary mb-2">{g.carreraNombre}</h4>
                                    <ul className="space-y-2">
                                        {g.items.map((c) => (
                                            <li key={c.correlativaId} className="flex items-center justify-between bg-bg-surface-secondary/60 rounded-md px-3 py-2">
                                                <span className="text-sm text-text-default">
                                                    {c.materiaCorrelativaNombre}{' '}
                                                    <span className="text-text-muted">({c.materiaCorrelativaCodigo})</span>
                                                </span>
                                                <Link
                                                    to={`/admin/materias/${c.materiaCorrelativaId}`}
                                                    className="inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md bg-transparent text-text-muted hover:text-text-default hover:bg-bg-surface-secondary transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                                                >
                                                    Ver materia
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                <Card title="Es correlativa de">
                    {escGroups.length === 0 ? (
                        <p className="text-sm text-text-muted">No es correlativa de ninguna materia.</p>
                    ) : (
                        <div className="space-y-4">
                            {escGroups.map((g) => (
                                <div key={g.carreraNombre}>
                                    <h4 className="text-sm font-medium text-accent-primary mb-2">{g.carreraNombre}</h4>
                                    <ul className="space-y-2">
                                        {g.items.map((c) => (
                                            <li key={c.correlativaId} className="flex items-center justify-between bg-bg-surface-secondary/60 rounded-md px-3 py-2">
                                                <span className="text-sm text-text-default">
                                                    {c.materiaNombre}{' '}
                                                    <span className="text-text-muted">({c.materiaCodigo})</span>
                                                </span>
                                                <Link
                                                    to={`/admin/materias/${c.materiaId}`}
                                                    className="inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md bg-transparent text-text-muted hover:text-text-default hover:bg-bg-surface-secondary transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                                                >
                                                    Ver materia
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
}