import { useState, useEffect } from 'react';
import { useAdminCreditosCatalogo } from '../../hooks/useAdminCreditosCatalogo';
import { Button } from '../ui/Button';
import { ButtonLink } from '../ui/ButtonLink';
import { Badge } from '../ui/Badge';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { Toolbar, ToolbarSearch } from '../ui/Toolbar';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { FilterReveal } from '../motion/FilterReveal';
import { EmptyState } from '../common/EmptyState';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import { CreditoActividadModal } from './CreditoActividadModal';
import { DropdownMenu } from '../ui/DropdownMenu';
import type { ActividadCredito } from '../../types/creditos.types';

type ActividadModalState = { modo: 'crear' } | { modo: 'editar'; actividad: ActividadCredito } | null;

export function CreditosCatalogoActividadesTab() {
    const {
        categorias: categoriasQuery,
        actividades: actividadesQuery,
        crearActividad,
        actualizarActividad,
        eliminarActividad,
        restaurarActividad,
    } = useAdminCreditosCatalogo();

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [categoriaFiltro, setCategoriaFiltro] = useState(0);
    const [modal, setModal] = useState<ActividadModalState>(null);
    const [eliminarConfirm, setEliminarConfirm] = useState<ActividadCredito | null>(null);

    useEffect(() => {
        if (search === debouncedSearch) return;
        const t = setTimeout(() => setDebouncedSearch(search), 300);
        return () => clearTimeout(t);
    }, [search, debouncedSearch]);

    const categorias = categoriasQuery.data ?? [];
    const actividades = actividadesQuery.data ?? [];
    const categoriasActivas = categorias.filter((c) => c.activo);

    const query = debouncedSearch.trim().toLowerCase();
    const actividadesFiltradas = actividades.filter((a) => {
        if (categoriaFiltro !== 0 && a.categoriaCreditoId !== categoriaFiltro) return false;
        if (query && !a.nombre.toLowerCase().includes(query)) return false;
        return true;
    });

    const categoriasOrdenadas = [...categorias].sort((a, b) => {
        if (a.activo !== b.activo) return a.activo ? -1 : 1;
        return a.nombre.localeCompare(b.nombre);
    });

    const grupos = categoriasOrdenadas
        .map((categoria) => ({
            categoria,
            actividades: actividadesFiltradas.filter(
                (a) => a.categoriaCreditoId === categoria.categoriaCreditoId,
            ),
        }))
        .filter((grupo) => grupo.actividades.length > 0);

    const hayFiltros = Boolean(debouncedSearch) || categoriaFiltro !== 0;

    const limpiarFiltros = () => {
        setSearch('');
        setDebouncedSearch('');
        setCategoriaFiltro(0);
    };

    const abrirCrear = () => {
        crearActividad.reset();
        actualizarActividad.reset();
        setModal({ modo: 'crear' });
    };

    const abrirEditar = (actividad: ActividadCredito) => {
        crearActividad.reset();
        actualizarActividad.reset();
        setModal({ modo: 'editar', actividad });
    };

    const handleEliminar = () => {
        if (!eliminarConfirm) return;
        eliminarActividad.mutate(eliminarConfirm.actividadCreditoId, {
            onSuccess: () => setEliminarConfirm(null),
        });
    };

    const renderAcciones = (actividad: ActividadCredito) => (
        <DropdownMenu
            triggerLabel={`Acciones para ${actividad.nombre}`}
            items={[
                { label: 'Editar actividad', icon: 'edit', onSelect: () => abrirEditar(actividad) },
                actividad.activo
                    ? { label: 'Desactivar actividad', icon: 'delete', tone: 'danger', onSelect: () => setEliminarConfirm(actividad) }
                    : { label: 'Restaurar actividad', icon: 'restore', onSelect: () => restaurarActividad.mutate(actividad.actividadCreditoId) },
            ]}
        />
    );

    const columns: DataTableColumn<ActividadCredito>[] = [
        {
            key: 'actividad',
            header: 'Actividad',
            render: (actividad) => (
                <span className="break-words font-medium text-text-default">{actividad.nombre}</span>
            ),
        },
        {
            key: 'creditos',
            header: 'Créditos',
            render: (actividad) => (
                <Badge variant="info" size="sm">
                    +{actividad.creditos} créditos
                </Badge>
            ),
        },
        {
            key: 'estado',
            header: 'Estado',
            render: (actividad) => (
                <Badge variant={actividad.activo ? 'success' : 'danger'} size="sm">
                    {actividad.activo ? 'Activa' : 'Inactiva'}
                </Badge>
            ),
        },
    ];

    const emptyAction = hayFiltros ? (
        <Button variant="outline" size="sm" onClick={limpiarFiltros}>
            Limpiar filtros
        </Button>
    ) : categoriasActivas.length > 0 ? (
        <Button size="sm" onClick={abrirCrear}>
            Nueva actividad
        </Button>
    ) : (
        <ButtonLink
            to="/admin?tab=creditos&creditosTab=categorias"
            variant="outline"
            size="sm"
        >
            Crear una categoría
        </ButtonLink>
    );

    const emptyDescription = hayFiltros
        ? 'Probá con otra búsqueda o limpiá los filtros aplicados.'
        : categoriasActivas.length === 0
          ? 'Creá una categoría primero para poder agregar actividades.'
          : 'Todavía no hay actividades cargadas. Creá la primera para empezar.';

    return (
        <>
            <Toolbar
                actions={
                    <Button
                        size="sm"
                        className="w-full sm:w-auto"
                        onClick={abrirCrear}
                        disabled={categoriasActivas.length === 0}
                    >
                        Nueva actividad
                    </Button>
                }
            >
                <ToolbarSearch
                    value={search}
                    onChange={setSearch}
                    placeholder="Buscar actividades por nombre…"
                    ariaLabel="Buscar actividades por nombre"
                    name="buscar-actividades-credito"
                />
                <div className="w-full sm:w-48">
                    <Select
                        aria-label="Filtrar por categoría"
                        name="categoriaFiltro"
                        value={categoriaFiltro}
                        onChange={(e) => setCategoriaFiltro(Number(e.target.value))}
                    >
                        <option value={0}>Todas las categorías</option>
                        {categoriasOrdenadas.map((c) => (
                            <option key={c.categoriaCreditoId} value={c.categoriaCreditoId}>
                                {c.nombre} {c.activo ? '' : '(inactiva)'}
                            </option>
                        ))}
                    </Select>
                </div>
            </Toolbar>

            {actividadesQuery.isLoading && <LoadingSpinner className="py-8" />}
            {actividadesQuery.isError && (
                <div className="p-4 sm:p-5">
                    <QueryError error={actividadesQuery.error} onRetry={() => actividadesQuery.refetch()} />
                </div>
            )}

            {actividadesQuery.data && (
                <FilterReveal
                    triggerKey={`${query}|${categoriaFiltro}|${grupos.flatMap((g) => g.actividades.map((a) => a.actividadCreditoId)).join(',')}`}
                >
                <div>
                    {grupos.map(({ categoria, actividades: grupoActividades }) => (
                        <section key={categoria.categoriaCreditoId} aria-label={`Actividades de ${categoria.nombre}`}>
                            <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
                                <h3
                                    className={`text-sm font-semibold ${
                                        categoria.activo ? 'text-status-celeste' : 'text-text-muted'
                                    }`}
                                >
                                    {categoria.nombre}
                                </h3>
                                <Badge variant={categoria.activo ? 'success' : 'danger'} size="sm">
                                    {categoria.activo ? 'Activa' : 'Inactiva'}
                                </Badge>
                            </div>
                            <DataTable
                                rows={grupoActividades}
                                columns={columns}
                                rowKey={(actividad) => actividad.actividadCreditoId}
                                ariaLabel={`Actividades de ${categoria.nombre}`}
                                gridTemplate="grid-cols-[minmax(0,1fr)_8rem_7rem_2.5rem]"
                                actions={renderAcciones}
                                renderMobileCard={(actividad) => (
                                    <div className="flex flex-col gap-3">
                                        <span className="break-words text-sm font-medium text-text-default">
                                            {actividad.nombre}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge variant="info" size="sm">
                                                +{actividad.creditos} créditos
                                            </Badge>
                                            <Badge variant={actividad.activo ? 'success' : 'danger'} size="sm">
                                                {actividad.activo ? 'Activa' : 'Inactiva'}
                                            </Badge>
                                        </div>
                                        <div className="flex min-h-11 items-center justify-end border-t border-hairline pt-2">
                                            {renderAcciones(actividad)}
                                        </div>
                                    </div>
                                )}
                            />
                        </section>
                    ))}
                    {grupos.length === 0 && (
                        <div className="p-4 sm:p-5">
                            <EmptyState
                                variant="compact"
                                iconName="briefcase"
                                title="No se encontraron actividades"
                                description={emptyDescription}
                                action={emptyAction}
                            />
                        </div>
                    )}
                </div>
                </FilterReveal>
            )}

            <CreditoActividadModal
                key={
                    modal === null
                        ? 'cerrado'
                        : modal.modo === 'crear'
                          ? 'nueva'
                          : `editar-${modal.actividad.actividadCreditoId}`
                }
                isOpen={modal !== null}
                onClose={() => setModal(null)}
                modo={modal?.modo ?? 'crear'}
                elemento={modal?.modo === 'editar' ? modal.actividad : undefined}
                categoriasActivas={categoriasActivas}
                crearActividad={crearActividad}
                actualizarActividad={actualizarActividad}
            />

            <Modal
                isOpen={!!eliminarConfirm}
                onClose={() => setEliminarConfirm(null)}
                title="Desactivar actividad"
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-sm text-text-subtle">
                        Estás por desactivar la actividad{' '}
                        <strong className="text-text-default">{eliminarConfirm?.nombre}</strong> del catálogo.
                    </p>
                    <div className="rounded-md border border-status-warning/40 bg-status-warning/10 px-3 py-3 text-sm text-status-warning space-y-1">
                        <p className="font-medium">Información importante</p>
                        <ul className="list-disc list-inside space-y-0.5">
                            <li>El progreso de los usuarios no se borra.</li>
                            <li>Las carreras que ya la usan la conservan.</li>
                        </ul>
                    </div>
                    <p className="text-xs text-text-muted">
                        Mientras esté inactiva no aparece para los usuarios ni suma créditos. Podés restaurarla
                        después desde esta misma lista.
                    </p>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="ghost" onClick={() => setEliminarConfirm(null)}>
                            Cancelar
                        </Button>
                        <Button variant="danger" onClick={handleEliminar} loading={eliminarActividad.isPending}>
                            Desactivar actividad
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
