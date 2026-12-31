import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAdminCarreras } from '../../hooks/useAdminCarreras';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Paginador } from '../ui/Paginador';
import { Toolbar, ToolbarSearch } from '../ui/Toolbar';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { FilterReveal } from '../motion/FilterReveal';
import { EmptyState } from '../common/EmptyState';
import { FiltrosModal, type FiltrosState } from './FiltrosModal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import { formatearDuracion } from '../../utils/formato';
import { DropdownMenu } from '../ui/DropdownMenu';
import type { CarreraAdminRow } from '../../types/carrera.types';

const SORT_OPTIONS = [
    { value: 'nombre-ASC', label: 'Nombre (A-Z)' },
    { value: 'nombre-DESC', label: 'Nombre (Z-A)' },
    { value: 'duracionAnios-ASC', label: 'Duración (menor a mayor)' },
    { value: 'duracionAnios-DESC', label: 'Duración (mayor a menor)' },
];

const FILTROS_DEFAULT: FiltrosState = {
    sortBy: 'nombre',
    sortOrder: 'ASC',
};

interface TablaCarrerasProps {
    onCrear?: () => void;
}

export function TablaCarreras({ onCrear }: TablaCarrerasProps) {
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
    const [eliminarConfirm, setEliminarConfirm] = useState<CarreraAdminRow | null>(null);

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

    const { listarCarreras, eliminarCarrera, restaurarCarrera } = useAdminCarreras(
        { ...filters, incluirInactivos: true, search: debouncedSearch || undefined },
        page,
        limit,
    );

    const { data, isLoading, isError, error, refetch } = listarCarreras;

    const handlePageChange = (p: number) => setPage(p);
    const handleLimitChange = (l: number) => setLimit(l);

    const handleEliminar = () => {
        if (!eliminarConfirm) return;
        eliminarCarrera.mutate(eliminarConfirm.carreraId, {
            onSuccess: () => setEliminarConfirm(null),
        });
    };

    const hayFiltros = Boolean(debouncedSearch);

    const limpiarFiltros = () => {
        setSearch('');
        setDebouncedSearch('');
        setFilters(FILTROS_DEFAULT);
        setPage(1);
    };

    const renderAcciones = (carrera: CarreraAdminRow) => (
        <DropdownMenu
            triggerLabel={`Acciones para ${carrera.nombre}`}
            items={[
                { label: 'Ver detalle', to: `/carreras/${carrera.carreraId}`, icon: 'ver' },
                { label: 'Editar carrera', to: `/admin/carreras/${carrera.carreraId}/editar`, icon: 'edit' },
                carrera.activo
                    ? { label: 'Desactivar carrera', icon: 'delete', tone: 'danger', onSelect: () => setEliminarConfirm(carrera) }
                    : { label: 'Restaurar carrera', icon: 'restore', onSelect: () => restaurarCarrera.mutate(carrera.carreraId) },
            ]}
        />
    );

    const columns: DataTableColumn<CarreraAdminRow>[] = [
        {
            key: 'carrera',
            header: 'Carrera',
            render: (carrera) => (
                <>
                    <p className="truncate font-medium text-text-default">{carrera.nombre}</p>
                    <p className="mt-0.5 truncate text-xs text-text-muted">{carrera.descripcion ?? '—'}</p>
                </>
            ),
        },
        {
            key: 'duracion',
            header: 'Duración',
            render: (carrera) => (
                <Badge variant="default" size="sm">
                    {formatearDuracion(carrera.duracionAnios)} años
                </Badge>
            ),
        },
        {
            key: 'materias',
            header: 'Materias',
            render: (carrera) => (
                <Badge variant="info" size="sm">
                    {carrera.totalMaterias ?? 0} materias
                </Badge>
            ),
        },
        {
            key: 'estado',
            header: 'Estado',
            render: (carrera) => (
                <Badge variant={carrera.activo ? 'success' : 'danger'} size="sm">
                    {carrera.activo ? 'Activa' : 'Inactiva'}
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
                            Nueva carrera
                        </Button>
                    )
                }
            >
                <ToolbarSearch
                    value={search}
                    onChange={setSearch}
                    placeholder="Buscar carreras por nombre…"
                    ariaLabel="Buscar carreras por nombre"
                    name="buscar-carreras"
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
                    triggerKey={`${debouncedSearch}|${filters.sortBy}|${filters.sortOrder}|${searchParams.toString()}|${data.data.map((r) => r.carreraId).join(',')}`}
                >
                    <DataTable
                        rows={data.data}
                        columns={columns}
                        rowKey={(carrera) => carrera.carreraId}
                        ariaLabel="Listado de carreras"
                        gridTemplate="grid-cols-[minmax(0,1fr)_7rem_7rem_6rem_2.5rem]"
                        actions={renderAcciones}
                        renderMobileCard={(carrera) => (
                            <div className="flex flex-col gap-3">
                                <div className="min-w-0">
                                    <p className="break-words text-sm font-medium text-text-default">
                                        {carrera.nombre}
                                    </p>
                                    {carrera.descripcion && (
                                        <p className="mt-0.5 break-words text-xs text-text-muted">
                                            {carrera.descripcion}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="default" size="sm">
                                        {formatearDuracion(carrera.duracionAnios)} años
                                    </Badge>
                                    <Badge variant="info" size="sm">
                                        {carrera.totalMaterias ?? 0} materias
                                    </Badge>
                                    <Badge variant={carrera.activo ? 'success' : 'danger'} size="sm">
                                        {carrera.activo ? 'Activa' : 'Inactiva'}
                                    </Badge>
                                </div>
                                <div className="flex min-h-11 items-center justify-end border-t border-hairline pt-2">
                                    {renderAcciones(carrera)}
                                </div>
                            </div>
                        )}
                        emptyState={
                            <EmptyState
                                variant="compact"
                                iconName="school"
                                title="No se encontraron carreras"
                                description={
                                    hayFiltros
                                        ? 'Probá con otra búsqueda o limpiá los filtros aplicados.'
                                        : 'Todavía no hay carreras cargadas. Creá la primera para empezar.'
                                }
                                action={
                                    hayFiltros ? (
                                        <Button variant="outline" size="sm" onClick={limpiarFiltros}>
                                            Limpiar filtros
                                        </Button>
                                    ) : (
                                        onCrear && (
                                            <Button size="sm" onClick={onCrear}>
                                                Nueva carrera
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
                title="Desactivar carrera"
                size="md"
            >
                {eliminarConfirm && (
                    <div className="space-y-4">
                        <p className="text-sm text-text-subtle">
                            Estás por desactivar la carrera <strong className="text-text-default">{eliminarConfirm.nombre}</strong>.
                        </p>
                        <div className="bg-status-warning/10 border border-status-warning/30 rounded-md p-3">
                            <p className="text-sm text-status-warning font-medium">Información importante</p>
                            <ul className="mt-2 text-sm text-text-subtle list-disc list-inside space-y-1">
                                <li>Los usuarios inscriptos no podrán acceder a esta carrera (desaparece de dashboard, progreso, planificaciones y trayectorias)</li>
                                <li>Todos los datos de progreso, planificaciones y trayectorias se conservan en la base de datos</li>
                                <li>Si se restaura la carrera, los usuarios recuperarán el acceso completo a sus datos</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setEliminarConfirm(null)}>Cancelar</Button>
                            <Button variant="danger" onClick={handleEliminar} loading={eliminarCarrera.isPending}>
                                Desactivar carrera
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </>
    );
}
