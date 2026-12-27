import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAdminMaterias } from '../../hooks/useAdminMaterias';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Paginador } from '../ui/Paginador';
import { FiltrosModal, type FiltrosState } from './FiltrosModal';
import { Modal } from '../ui/Modal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import type { MateriaAdminRow } from '../../types/materia.types';

const SORT_OPTIONS = [
    { value: 'nombre-ASC', label: 'Nombre (A-Z)' },
    { value: 'nombre-DESC', label: 'Nombre (Z-A)' },
    { value: 'creditos-ASC', label: 'Créditos (menor a mayor)' },
    { value: 'creditos-DESC', label: 'Créditos (mayor a menor)' },
    { value: 'cargaHoraria-ASC', label: 'Carga horaria (menor a mayor)' },
    { value: 'cargaHoraria-DESC', label: 'Carga horaria (mayor a menor)' },
];

export function TablaMaterias() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const pageParam = Number(searchParams.get('page'));
    const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
    const limitParam = Number(searchParams.get('limit'));
    const limit = [20, 50, 100].includes(limitParam) ? limitParam : 20;

    const setPage = (p: number) => {
        const next = new URLSearchParams(searchParams);
        if (p > 1) next.set('page', String(p));
        else next.delete('page');
        setSearchParams(next, { replace: true });
    };

    const setLimit = (l: number) => {
        const next = new URLSearchParams(searchParams);
        if (l !== 20) next.set('limit', String(l));
        else next.delete('limit');
        next.delete('page');
        setSearchParams(next, { replace: true });
    };

    const [filters, setFilters] = useState<FiltrosState>({
        sortBy: 'nombre',
        sortOrder: 'ASC',
        incluirInactivos: false,
    });
    const [filtrosOpen, setFiltrosOpen] = useState(false);
    const [eliminarConfirm, setEliminarConfirm] = useState<MateriaAdminRow | null>(null);

    useEffect(() => {
        if (search === debouncedSearch) return;
        const t = setTimeout(() => {
            setDebouncedSearch(search);
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete('page');
                    return next;
                },
                { replace: true },
            );
        }, 300);
        return () => clearTimeout(t);
    }, [search, debouncedSearch, setSearchParams]);

    const { listarMaterias, eliminarMateria, restaurarMateria } = useAdminMaterias(
        { ...filters, search: debouncedSearch || undefined },
        page,
        limit,
    );

    const { data, isLoading, isError, error, refetch } = listarMaterias;

    const handleEliminar = () => {
        if (!eliminarConfirm) return;
        eliminarMateria.mutate(eliminarConfirm.materiaId, {
            onSuccess: () => setEliminarConfirm(null),
        });
    };

    const handlePageChange = (p: number) => setPage(p);
    const handleLimitChange = (l: number) => setLimit(l);

    return (
        <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <input
                        type="search"
                        aria-label="Buscar materias por nombre o código"
                        name="buscar-materias"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="Buscar materias por nombre o código…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="input pl-10"
                    />
                </div>
                <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setFiltrosOpen(true)}>
                    <Icon name="filter" className="w-4 h-4 mr-1" /> Filtrar
                </Button>
            </div>

            {isLoading && <LoadingSpinner />}
            {isError && <QueryError error={error} onRetry={() => refetch()} />}

            {data && (
                <div className="space-y-2">
                    {data.data.map((materia: MateriaAdminRow) => (
                        <div
                            key={materia.materiaId}
                            className="flex flex-col gap-3 rounded-md border border-hairline bg-bg-surface-secondary/30 px-4 py-3 transition-colors hover:bg-bg-surface-secondary/60 sm:flex-row sm:items-center sm:gap-4 sm:px-4 sm:py-4"
                        >
                            <div className="flex-1 min-w-0 flex items-center gap-4">
                                <Badge variant="info" size="sm">{materia.codigo}</Badge>
                                <span className="text-sm font-medium text-text-default truncate">
                                    {materia.nombre}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:gap-3">
                                <Badge variant="default" size="sm">
                                    {materia.cargaHoraria} horas
                                </Badge>
                                <Badge variant="default" size="sm">
                                    {materia.creditos} créditos
                                </Badge>
                                <Badge variant="info" size="sm">{materia.totalCarreras ?? 0} carreras</Badge>
                                {filters.incluirInactivos && (
                                    <Badge variant={materia.activo ? 'success' : 'danger'} size="sm">
                                        {materia.activo ? 'Activa' : 'Inactiva'}
                                    </Badge>
                                )}
                            </div>

                            <div className="flex min-h-11 items-center justify-end gap-1 border-t border-hairline pt-2 sm:min-h-0 sm:shrink-0 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                                <Link
                                    to={`/admin/materias/${materia.materiaId}`}
                                    title="Ver detalle"
                                    aria-label={`Ver detalle de ${materia.nombre}`}
                                    className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-text-default hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                >
                                    <Icon name="ver" className="w-4 h-4" />
                                </Link>
                                <Link
                                    to={`/admin/materias/${materia.materiaId}/editar`}
                                    title="Editar"
                                    aria-label={`Editar ${materia.nombre}`}
                                    className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-accent-text hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                >
                                    <Icon name="edit" className="w-4 h-4" />
                                </Link>
                                {materia.activo ? (
                                    <button
                                        type="button"
                                        title="Eliminar"
                                        aria-label={`Eliminar ${materia.nombre}`}
                                        onClick={() => setEliminarConfirm(materia)}
                                        className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-status-danger hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                    >
                                        <Icon name="delete" className="w-4 h-4" />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        title="Restaurar"
                                        aria-label={`Restaurar ${materia.nombre}`}
                                        onClick={() => restaurarMateria.mutate(materia.materiaId)}
                                        className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-accent-text hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                    >
                                        <Icon name="restore" className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                    {data.data.length === 0 && (
                        <div className="py-8 text-center text-text-muted">
                            No se encontraron materias
                        </div>
                    )}
                </div>
            )}

            {data && (
                <Paginador
                    page={data.page}
                    limit={data.limit}
                    total={data.total}
                    totalPages={data.totalPages}
                    onPageChange={handlePageChange}
                    onLimitChange={handleLimitChange}
                />
            )}

            <FiltrosModal
                isOpen={filtrosOpen}
                onClose={() => setFiltrosOpen(false)}
                onApply={(f) => {
                    setFilters(f);
                    setPage(1);
                }}
                sortOptions={SORT_OPTIONS}
                defaultValues={filters}
            />

            <Modal
                isOpen={!!eliminarConfirm}
                onClose={() => setEliminarConfirm(null)}
                title="Desactivar materia"
                size="md"
            >
                {eliminarConfirm && (
                    <div className="space-y-4">
                        <p className="text-sm text-text-subtle">
                            Estás por desactivar la materia <strong className="text-text-default">{eliminarConfirm.nombre}</strong> ({eliminarConfirm.codigo}).
                        </p>
                        <div className="bg-status-warning/10 border border-status-warning/30 rounded-md p-3">
                            <p className="text-sm text-status-warning font-medium">Información importante</p>
                            <ul className="mt-2 text-sm text-text-subtle list-disc list-inside space-y-1">
                                <li>Los datos de progreso de esta materia serán eliminados</li>
                                <li>Las planificaciones que incluyan esta materia serán eliminadas</li>
                                <li>Las correlativas asociadas serán eliminadas</li>
                                <li>Si se restaura la materia, habrá que reasignarla a carreras y rehacer planificaciones</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setEliminarConfirm(null)}>Cancelar</Button>
                            <Button variant="danger" onClick={handleEliminar} loading={eliminarMateria.isPending}>
                                Desactivar materia
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
