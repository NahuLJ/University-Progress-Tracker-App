import { useParams, Link } from 'react-router-dom';
import { useMateriaDetalle } from '../hooks/useMateriaDetalle';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { QueryError } from '../components/common/QueryError';
import { ButtonLink } from '../components/ui/ButtonLink';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';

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
    if (isError) return <PageReveal><QueryError error={error} onRetry={() => refetch()} /></PageReveal>;
    if (!materia) return null;

    const reqGroups = groupReq((materia as any).correlativasRequeridas ?? []);
    const escGroups = groupEsc((materia as any).esCorrelativaDe ?? []);

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title={materia.nombre}
                breadcrumb={
                    <Breadcrumb
                        items={[
                            { label: 'Admin', to: '/admin' },
                            { label: 'Materias', to: '/admin?tab=materias' },
                            { label: materia.nombre },
                        ]}
                    />
                }
                actions={
                    <ButtonLink to={`/admin/materias/${materiaId}/editar`} size="sm">
                        Editar materia
                    </ButtonLink>
                }
            />

            <RevealSection>
                <Card title="Información general">
                    <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                        <div>
                            <span className="text-text-muted">Código:</span>{' '}
                            <Badge variant="info">{materia.codigo}</Badge>
                        </div>
                        <div className="sm:col-span-2"><span className="text-text-muted">Descripción:</span> <span className="text-text-default">{materia.descripcion ?? '-'}</span></div>
                        <div>
                            <span className="text-text-muted">Carga horaria:</span>{' '}
                            <Badge variant="default">{materia.cargaHoraria}h</Badge>
                        </div>
                        <div>
                            <span className="text-text-muted">Créditos:</span>{' '}
                            <Badge variant="default">{materia.creditos}</Badge>
                        </div>
                    </div>
                </Card>
            </RevealSection>

            {(materia as any).carreras && (materia as any).carreras.length > 0 && (
                <RevealSection>
                    <Card title="Carreras que la contienen">
                        <>
                            <div className="hidden border-b border-hairline text-left text-xs text-text-muted sm:grid sm:grid-cols-[minmax(0,1fr)_5rem_8rem_4rem] sm:items-center sm:gap-4 sm:pb-2">
                                <span className="label">Carrera</span>
                                <span className="label text-center">Año</span>
                                <span className="label text-center">Cuatrimestre</span>
                                <span className="label text-center">Orden</span>
                            </div>
                            <div className="mt-2 space-y-2 sm:mt-0 sm:space-y-0">
                                {(materia as any).carreras.map((c: any) => (
                                    <div key={c.carreraId} className="rounded-md border border-hairline bg-bg-surface p-4 sm:grid sm:grid-cols-[minmax(0,1fr)_5rem_8rem_4rem] sm:items-center sm:gap-4 sm:rounded-none sm:border-0 sm:border-b sm:p-3 sm:px-0">
                                        <Link to={`/carreras/${c.carreraId}`} className="break-words text-sm font-medium text-accent-text hover:underline">
                                            {c.nombre}
                                        </Link>
                                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-text-muted sm:mt-0 sm:contents">
                                            <span className="rounded bg-bg-surface-secondary px-2 py-1 font-mono tabular-nums sm:bg-transparent sm:p-0 sm:text-center">Año {c.anio}</span>
                                            <span className="rounded bg-bg-surface-secondary px-2 py-1 font-mono tabular-nums sm:bg-transparent sm:p-0 sm:text-center">Cuatrimestre {c.cuatrimestre}</span>
                                            <span className="rounded bg-bg-surface-secondary px-2 py-1 font-mono tabular-nums sm:bg-transparent sm:p-0 sm:text-center">Orden {c.orden}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    </Card>
                </RevealSection>
            )}

            <RevealSection className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Correlativas requeridas">
                    {reqGroups.length === 0 ? (
                        <p className="text-sm text-text-muted">No requiere correlativas.</p>
                    ) : (
                        <div className="space-y-4">
                            {reqGroups.map((g) => (
                                <div key={g.carreraNombre} className="min-w-0">
                                    <h4 className="text-sm font-medium text-accent-text mb-2">{g.carreraNombre}</h4>
                                    <ul className="space-y-2">
                                        {g.items.map((c) => (
                                            <li key={c.correlativaId} className="flex flex-wrap items-center justify-between gap-2 bg-bg-surface-secondary/60 rounded-md px-3 py-2">
                                                <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-text-default">
                                                    <span className="break-words">{c.materiaCorrelativaNombre}</span>
                                                    <Badge variant="info" size="sm">{c.materiaCorrelativaCodigo}</Badge>
                                                </span>
                                                <Link
                                                    to={`/admin/materias/${c.materiaCorrelativaId}`}
                                                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-control px-3 text-sm font-medium text-text-subtle transition-colors hover:bg-bg-surface-secondary hover:text-text-default focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10"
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
                                <div key={g.carreraNombre} className="min-w-0">
                                    <h4 className="text-sm font-medium text-accent-text mb-2">{g.carreraNombre}</h4>
                                    <ul className="space-y-2">
                                        {g.items.map((c) => (
                                            <li key={c.correlativaId} className="flex flex-wrap items-center justify-between gap-2 bg-bg-surface-secondary/60 rounded-md px-3 py-2">
                                                <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-text-default">
                                                    <span className="break-words">{c.materiaNombre}</span>
                                                    <Badge variant="info" size="sm">{c.materiaCodigo}</Badge>
                                                </span>
                                                <Link
                                                    to={`/admin/materias/${c.materiaId}`}
                                                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-control px-3 text-sm font-medium text-text-subtle transition-colors hover:bg-bg-surface-secondary hover:text-text-default focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10"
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
            </RevealSection>
        </PageReveal>
    );
}