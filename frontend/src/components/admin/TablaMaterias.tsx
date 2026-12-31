import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAdminMaterias } from '../../hooks/useAdminMaterias';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Paginador } from '../ui/Paginador';
import { Toolbar, ToolbarSearch } from '../ui/Toolbar';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { FilterReveal } from '../motion/FilterReveal';
import { EmptyState } from '../common/EmptyState';
import { FiltrosModal, type FiltrosState } from './FiltrosModal';
import { Modal } from '../ui/Modal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import { DropdownMenu } from '../ui/DropdownMenu';
import type { MateriaAdminRow } from '../../types/materia.types';

const SORT_OPTIONS = [
    { value: 'nombre-ASC', label: 'Nombre (A-Z)' },
    { value: 'nombre-DESC', label: 'Nombre (Z-A)' },
    { value: 'creditos-ASC', label: 'Créditos (menor a mayor)' },
    { value: 'creditos-DESC', label: 'Créditos (mayor a menor)' },
    { value: 'cargaHoraria-ASC', label: 'Carga horaria (menor a mayor)' },
    { value: 'cargaHoraria-DESC', label: 'Carga horaria (mayor a menor)' },
];

const FILTROS_DEFAULT: FiltrosState = {
    sortBy: 'nombre',
    sortOrder: 'ASC',
};

interface TablaMateriasProps {
    onCrear?: () => void;
}

export function TablaMaterias({ onCrear }: TablaMateriasProps) {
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

    const [filters, setFilters] = useState<FiltrosState>(FILTROS_DEFAULT);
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
        { ...filters, incluirInactivos: true, search: debouncedSearch || undefined },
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

    const hayFiltros = Boolean(debouncedSearch);

    const limpiarFiltros = () => {
        setSearch('');
        setDebouncedSearch('');
        setFilters(FILTROS_DEFAULT);
        setPage(1);
    };

    const renderAcciones = (materia: MateriaAdminRow) => (
        <DropdownMenu
            triggerLabel={`Acciones para ${materia.nombre}`}
            items={[
                { label: 'Ver detalle', to: `/admin/materias/${materia.materiaId}`, icon: 'ver' },
                { label: 'Editar materia', to: `/admin/materias/${materia.materiaId}/editar`, icon: 'edit' },
                materia.activo
                    ? { label: 'Desactivar materia', icon: 'delete', tone: 'danger', onSelect: () => setEliminarConfirm(materia) }
                    : { label: 'Restaurar materia', icon: 'restore', onSelect: () => restaurarMateria.mutate(materia.materiaId) },
            ]}
        />
    );

    const columns: DataTableColumn<MateriaAdminRow>[] = [
        {
            key: 'materia',
            header: 'Materia',
            render: (materia) => (
                <div className="flex min-w-0 items-center gap-3">
                    <Badge variant="info" size="sm" className="shrink-0">
                        {materia.codigo}
                    </Badge>
                    <span className="truncate font-medium text-text-default">{materia.nombre}</span>
                </div>
            ),
        },
        {
            key: 'carga',
            header: 'Carga',
            render: (materia) => (
                <Badge variant="default" size="sm">
                    {materia.cargaHoraria} horas
                </Badge>
            ),
        },
        {
            key: 'creditos',
            header: 'Créditos',
            render: (materia) => (
                <Badge variant="default" size="sm">
                    {materia.creditos} créditos
                </Badge>
            ),
        },
        {
            key: 'carreras',
            header: 'Carreras',
            render: (materia) => (
                <Badge variant="info" size="sm">
                    {materia.totalCarreras ?? 0} carreras
                </Badge>
            ),
        },
        {
            key: 'estado',
            header: 'Estado',
            render: (materia) => (
                <Badge variant={materia.activo ? 'success' : 'danger'} size="sm">
                    {materia.activo ? 'Activa' : 'Inactiva'}
                </Badge>
            ),
        },
    ];

    return (
        <>
            <Toolbar
                actions={
                    onCrear && (
                        <Button size="sm" className="w-full sm:w-auto" onClick={onCrear}>
                            Nueva materia
                        </Button>
                    )
                }
            >
                <ToolbarSearch
                    value={search}
                    onChange={setSearch}
                    placeholder="Buscar materias por nombre o código…"
                    ariaLabel="Buscar materias por nombre o código"
                    name="buscar-materias"
                />
                <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => setFiltrosOpen(true)}
                >
                    <Icon name="filter" className="h-4 w-4" /> Filtrar
                </Button>
            </Toolbar>

            {isLoading && <LoadingSpinner className="py-8" />}
            {isError && (
                <div className="p-4 sm:p-5">
                    <QueryError error={error} onRetry={() => refetch()} />
                </div>
            )}

            {data && (
                <FilterReveal
                    triggerKey={`${debouncedSearch}|${filters.sortBy}|${filters.sortOrder}|${searchParams.toString()}|${data.data.map((r) => r.materiaId).join(',')}`}
                >
                    <DataTable
                        rows={data.data}
                        columns={columns}
                        rowKey={(materia) => materia.materiaId}
                        ariaLabel="Listado de materias"
                        gridTemplate="grid-cols-[minmax(0,1fr)_7rem_7rem_7rem_6rem_2.5rem]"
                        actions={renderAcciones}
                        renderMobileCard={(materia) => (
                            <div className="flex flex-col gap-3">
                                <div className="flex min-w-0 flex-wrap items-center gap-2">
                                    <Badge variant="info" size="sm">
                                        {materia.codigo}
                                    </Badge>
                                    <span className="min-w-0 break-words text-sm font-medium text-text-default">
                                        {materia.nombre}
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="default" size="sm">
                                        {materia.cargaHoraria} horas
                                    </Badge>
                                    <Badge variant="default" size="sm">
                                        {materia.creditos} créditos
                                    </Badge>
                                    <Badge variant="info" size="sm">
                                        {materia.totalCarreras ?? 0} carreras
                                    </Badge>
                                    <Badge variant={materia.activo ? 'success' : 'danger'} size="sm">
                                        {materia.activo ? 'Activa' : 'Inactiva'}
                                    </Badge>
                                </div>
                                <div className="flex min-h-11 items-center justify-end border-t border-hairline pt-2">
                                    {renderAcciones(materia)}
                                </div>
                            </div>
                        )}
                        emptyState={
                            <EmptyState
                                variant="compact"
                                iconName="books"
                                title="No se encontraron materias"
                                description={
                                    hayFiltros
                                        ? 'Probá con otra búsqueda o limpiá los filtros aplicados.'
                                        : 'Todavía no hay materias cargadas. Creá la primera para empezar.'
                                }
                                action={
                                    hayFiltros ? (
                                        <Button variant="outline" size="sm" onClick={limpiarFiltros}>
                                            Limpiar filtros
                                        </Button>
                                    ) : (
                                        onCrear && (
                                            <Button size="sm" onClick={onCrear}>
                                                Nueva materia
                                            </Button>
                                        )
                                    )
                                }
                            />
                        }
                    />
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                        <Paginador
                            page={data.page}
                            limit={data.limit}
                            total={data.total}
                            totalPages={data.totalPages}
                            onPageChange={handlePageChange}
                            onLimitChange={handleLimitChange}
                        />
                    </div>
                </FilterReveal>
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
        </>
    );
}
