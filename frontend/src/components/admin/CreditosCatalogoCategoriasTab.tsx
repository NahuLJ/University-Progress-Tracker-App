import { useState, useEffect } from 'react';
import { useAdminCreditosCatalogo } from '../../hooks/useAdminCreditosCatalogo';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Toolbar, ToolbarSearch } from '../ui/Toolbar';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { FilterReveal } from '../motion/FilterReveal';
import { EmptyState } from '../common/EmptyState';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import { CreditoCategoriaModal } from './CreditoCategoriaModal';
import { DropdownMenu } from '../ui/DropdownMenu';
import type { CategoriaCredito } from '../../types/creditos.types';

type CategoriaModalState = { modo: 'crear' } | { modo: 'editar'; categoria: CategoriaCredito } | null;

export function CreditosCatalogoCategoriasTab() {
    const {
        categorias: categoriasQuery,
        actividades: actividadesQuery,
        crearCategoria,
        actualizarCategoria,
        eliminarCategoria,
        restaurarCategoria,
    } = useAdminCreditosCatalogo();

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [modal, setModal] = useState<CategoriaModalState>(null);
    const [eliminarConfirm, setEliminarConfirm] = useState<CategoriaCredito | null>(null);
    const [restaurarConfirm, setRestaurarConfirm] = useState<CategoriaCredito | null>(null);
    const [restaurarActividades, setRestaurarActividades] = useState(false);

    useEffect(() => {
        if (search === debouncedSearch) return;
        const t = setTimeout(() => setDebouncedSearch(search), 300);
        return () => clearTimeout(t);
    }, [search, debouncedSearch]);

    const categorias = categoriasQuery.data ?? [];
    const actividades = actividadesQuery.data ?? [];

    const query = debouncedSearch.trim().toLowerCase();
    const filtradas = categorias.filter(
        (c) =>
            !query ||
            c.nombre.toLowerCase().includes(query) ||
            (c.descripcion ?? '').toLowerCase().includes(query),
    );

    const hayFiltros = Boolean(debouncedSearch);

    const limpiarBusqueda = () => {
        setSearch('');
        setDebouncedSearch('');
    };

    const resumenActividades = (categoriaCreditoId: number) => {
        const total = actividades.filter((a) => a.categoriaCreditoId === categoriaCreditoId).length;
        const activas = actividades.filter(
            (a) => a.categoriaCreditoId === categoriaCreditoId && a.activo,
        ).length;
        return { total, activas, inactivas: total - activas };
    };

    const abrirCrear = () => {
        crearCategoria.reset();
        actualizarCategoria.reset();
        setModal({ modo: 'crear' });
    };

    const abrirEditar = (categoria: CategoriaCredito) => {
        crearCategoria.reset();
        actualizarCategoria.reset();
        setModal({ modo: 'editar', categoria });
    };

    const handleEliminar = () => {
        if (!eliminarConfirm) return;
        eliminarCategoria.mutate(eliminarConfirm.categoriaCreditoId, {
            onSuccess: () => setEliminarConfirm(null),
        });
    };

    const abrirRestaurar = (categoria: CategoriaCredito) => {
        setRestaurarActividades(false);
        setRestaurarConfirm(categoria);
    };

    const handleRestaurar = () => {
        if (!restaurarConfirm) return;
        restaurarCategoria.mutate(
            {
                categoriaCreditoId: restaurarConfirm.categoriaCreditoId,
                restaurarActividades,
            },
            { onSuccess: () => setRestaurarConfirm(null) },
        );
    };

    const inactivasDeCategoria = (categoriaCreditoId: number) =>
        actividades.filter((a) => a.categoriaCreditoId === categoriaCreditoId && !a.activo).length;

    const renderAcciones = (categoria: CategoriaCredito) => (
        <DropdownMenu
            triggerLabel={`Acciones para ${categoria.nombre}`}
            items={[
                { label: 'Editar categoría', icon: 'edit', onSelect: () => abrirEditar(categoria) },
                categoria.activo
                    ? { label: 'Desactivar categoría', icon: 'delete', tone: 'danger', onSelect: () => setEliminarConfirm(categoria) }
                    : { label: 'Restaurar categoría', icon: 'restore', onSelect: () => abrirRestaurar(categoria) },
            ]}
        />
    );

    const columns: DataTableColumn<CategoriaCredito>[] = [
        {
            key: 'categoria',
            header: 'Categoría',
            render: (categoria) => (
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="break-words font-medium text-text-default">
                            {categoria.nombre}
                        </span>
                        <Badge variant={categoria.activo ? 'success' : 'danger'} size="sm">
                            {categoria.activo ? 'Activa' : 'Inactiva'}
                        </Badge>
                    </div>
                    {categoria.descripcion && (
                        <p className="mt-1 line-clamp-2 text-xs text-text-muted">
                            {categoria.descripcion}
                        </p>
                    )}
                </div>
            ),
        },
        {
            key: 'actividades',
            header: 'Actividades',
            render: (categoria) => {
                const { total, activas, inactivas } = resumenActividades(categoria.categoriaCreditoId);
                return (
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info" size="sm">
                            {total} actividades
                        </Badge>
                        {total > 0 && (
                            <span className="text-xs text-text-muted">
                                {activas} activas / {inactivas} inactivas
                            </span>
                        )}
                    </div>
                );
            },
        },
    ];

    return (
        <>
            <Toolbar
                actions={
                    <Button size="sm" className="w-full sm:w-auto" onClick={abrirCrear}>
                        Nueva categoría
                    </Button>
                }
            >
                <ToolbarSearch
                    value={search}
                    onChange={setSearch}
                    placeholder="Buscar categorías…"
                    ariaLabel="Buscar categorías por nombre o descripción"
                    name="buscar-categorias-credito"
                />
            </Toolbar>

            {categoriasQuery.isLoading && <LoadingSpinner className="py-8" />}
            {categoriasQuery.isError && (
                <div className="p-4 sm:p-5">
                    <QueryError error={categoriasQuery.error} onRetry={() => categoriasQuery.refetch()} />
                </div>
            )}

            {categoriasQuery.data && (
                <FilterReveal
                    triggerKey={`${query}|${filtradas.map((f) => f.categoriaCreditoId).join(',')}`}
                >
                <DataTable
                    rows={filtradas}
                    columns={columns}
                    rowKey={(categoria) => categoria.categoriaCreditoId}
                    ariaLabel="Listado de categorías de crédito"
                    gridTemplate="grid-cols-[minmax(0,1fr)_12rem_2.5rem]"
                    actions={renderAcciones}
                    renderMobileCard={(categoria) => {
                        const { total, activas, inactivas } = resumenActividades(categoria.categoriaCreditoId);
                        return (
                            <div className="flex flex-col gap-3">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="break-words text-sm font-medium text-text-default">
                                            {categoria.nombre}
                                        </span>
                                        <Badge variant={categoria.activo ? 'success' : 'danger'} size="sm">
                                            {categoria.activo ? 'Activa' : 'Inactiva'}
                                        </Badge>
                                    </div>
                                    {categoria.descripcion && (
                                        <p className="mt-1 break-words text-xs text-text-muted">
                                            {categoria.descripcion}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="info" size="sm">
                                        {total} actividades
                                    </Badge>
                                    {total > 0 && (
                                        <span className="text-xs text-text-muted">
                                            {activas} activas / {inactivas} inactivas
                                        </span>
                                    )}
                                </div>
                                <div className="flex min-h-11 items-center justify-end border-t border-hairline pt-2">
                                    {renderAcciones(categoria)}
                                </div>
                            </div>
                        );
                    }}
                    emptyState={
                        <EmptyState
                            variant="compact"
                            iconName="check"
                            title="No se encontraron categorías"
                            description={
                                hayFiltros
                                    ? 'Probá con otra búsqueda o limpiá la búsqueda aplicada.'
                                    : 'Todavía no hay categorías de crédito. Creá la primera para empezar.'
                            }
                            action={
                                hayFiltros ? (
                                    <Button variant="outline" size="sm" onClick={limpiarBusqueda}>
                                        Limpiar búsqueda
                                    </Button>
                                ) : (
                                    <Button size="sm" onClick={abrirCrear}>
                                        Nueva categoría
                                    </Button>
                                )
                            }
                        />
                    }
                />
                </FilterReveal>
            )}

            <CreditoCategoriaModal
                key={modal === null ? 'cerrado' : modal.modo === 'crear' ? 'nueva' : `editar-${modal.categoria.categoriaCreditoId}`}
                isOpen={modal !== null}
                onClose={() => setModal(null)}
                modo={modal?.modo ?? 'crear'}
                elemento={modal?.modo === 'editar' ? modal.categoria : undefined}
                crearCategoria={crearCategoria}
                actualizarCategoria={actualizarCategoria}
            />

            <Modal
                isOpen={!!eliminarConfirm}
                onClose={() => setEliminarConfirm(null)}
                title="Desactivar categoría"
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-sm text-text-subtle">
                        Estás por desactivar la categoría{' '}
                        <strong className="text-text-default">{eliminarConfirm?.nombre}</strong> del catálogo.
                    </p>
                    <div className="rounded-md border border-status-warning/40 bg-status-warning/10 px-3 py-3 text-sm text-status-warning space-y-1">
                        <p className="font-medium">Información importante</p>
                        <ul className="list-disc list-inside space-y-0.5">
                            <li>
                                Se marcará como inactiva junto con <strong>todas sus actividades</strong>.
                            </li>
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
                        <Button variant="danger" onClick={handleEliminar} loading={eliminarCategoria.isPending}>
                            Desactivar categoría
                        </Button>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={!!restaurarConfirm}
                onClose={() => setRestaurarConfirm(null)}
                title="Restaurar categoría"
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-sm text-text-subtle">
                        Estás por reactivar la categoría{' '}
                        <strong className="text-text-default">{restaurarConfirm?.nombre}</strong> del catálogo.
                    </p>
                    <div className="rounded-md border border-status-warning/40 bg-status-warning/10 px-3 py-3 text-sm text-status-warning space-y-1">
                        <p className="font-medium">Importante</p>
                        <p>
                            La restauración de la categoría <strong>no reactiva sus actividades</strong>{' '}
                            automáticamente: sin marcar la opción de abajo, cada actividad inactiva se restaura
                            por separado desde la pestaña Actividades.
                        </p>
                    </div>
                    {restaurarConfirm && inactivasDeCategoria(restaurarConfirm.categoriaCreditoId) > 0 ? (
                        <label className="flex items-start gap-2 text-sm text-text-default cursor-pointer">
                            <input
                                type="checkbox"
                                checked={restaurarActividades}
                                onChange={(e) => setRestaurarActividades(e.target.checked)}
                                className="text-status-celeste mt-0.5"
                            />
                            <span>
                                Restaurar también las{' '}
                                <strong>{inactivasDeCategoria(restaurarConfirm.categoriaCreditoId)}</strong>{' '}
                                actividades inactivas de esta categoría
                            </span>
                        </label>
                    ) : (
                        <p className="text-xs text-text-muted">
                            Esta categoría no tiene actividades inactivas que restaurar.
                        </p>
                    )}
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="ghost" onClick={() => setRestaurarConfirm(null)}>
                            Cancelar
                        </Button>
                        <Button onClick={handleRestaurar} loading={restaurarCategoria.isPending}>
                            Restaurar categoría
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
