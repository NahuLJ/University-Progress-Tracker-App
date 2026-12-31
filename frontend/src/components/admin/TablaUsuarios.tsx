import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAdminUsuarios } from '../../hooks/useAdminUsuarios';
import { useAuthStore } from '../../store/auth.store';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Paginador } from '../ui/Paginador';
import { Toolbar, ToolbarSearch } from '../ui/Toolbar';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { FilterReveal } from '../motion/FilterReveal';
import { EmptyState } from '../common/EmptyState';
import { FiltrosModal, type FiltrosState } from './FiltrosModal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import { formatearFecha } from '../../utils/formato';
import { DropdownMenu } from '../ui/DropdownMenu';
import type { UsuarioAdminRow } from '../../types/usuario.types';

const SORT_OPTIONS = [
    { value: 'nombre-ASC', label: 'Nombre (A-Z)' },
    { value: 'nombre-DESC', label: 'Nombre (Z-A)' },
    { value: 'email-ASC', label: 'Email (A-Z)' },
    { value: 'email-DESC', label: 'Email (Z-A)' },
    { value: 'fechaRegistro-ASC', label: 'Fecha de registro (antiguos a nuevos)' },
    { value: 'fechaRegistro-DESC', label: 'Fecha de registro (recientes primero)' },
];

const FILTROS_DEFAULT: FiltrosState = {
    sortBy: 'nombre',
    sortOrder: 'ASC',
};

export function TablaUsuarios() {
    const [searchParams, setSearchParams] = useSearchParams();
    const usuarioLogueado = useAuthStore((s) => s.usuario);
    const currentUserId = usuarioLogueado?.usuarioId ?? usuarioLogueado?.id;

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
    const [eliminarConfirm, setEliminarConfirm] = useState<UsuarioAdminRow | null>(null);
    const [editando, setEditando] = useState<UsuarioAdminRow | null>(null);
    const [nombreEdit, setNombreEdit] = useState('');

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

    const { listarUsuarios, actualizarUsuario, eliminarUsuario, restaurarUsuario } = useAdminUsuarios(
        { ...filters, incluirInactivos: true, search: debouncedSearch || undefined },
        page,
        limit,
    );

    const { data, isLoading, isError, error, refetch } = listarUsuarios;

    const handlePageChange = (p: number) => setPage(p);
    const handleLimitChange = (l: number) => setLimit(l);

    const handleEliminar = () => {
        if (!eliminarConfirm) return;
        eliminarUsuario.mutate(eliminarConfirm.usuarioId, {
            onSuccess: () => setEliminarConfirm(null),
        });
    };

    const abrirEdicion = (usuario: UsuarioAdminRow) => {
        setEditando(usuario);
        setNombreEdit(usuario.nombre);
    };

    const handleGuardarEdicion = () => {
        if (!editando || !nombreEdit.trim()) return;
        actualizarUsuario.mutate(
            { id: editando.usuarioId, data: { nombre: nombreEdit.trim() } },
            { onSuccess: () => setEditando(null) },
        );
    };

    const hayFiltros = Boolean(debouncedSearch);

    const limpiarFiltros = () => {
        setSearch('');
        setDebouncedSearch('');
        setFilters(FILTROS_DEFAULT);
        setPage(1);
    };

    const renderAcciones = (usuario: UsuarioAdminRow) => (
        <DropdownMenu
            triggerLabel={`Acciones para ${usuario.nombre}`}
            items={[
                { label: 'Ver detalle', to: `/admin/usuarios/${usuario.usuarioId}`, icon: 'ver' },
                { label: 'Editar nombre', icon: 'edit', onSelect: () => abrirEdicion(usuario) },
                usuario.activo ? (usuario.usuarioId === currentUserId
                    ? { label: 'No podés desactivar tu propia cuenta', icon: 'delete', tone: 'danger', disabled: true }
                    : { label: 'Desactivar usuario', icon: 'delete', tone: 'danger', onSelect: () => setEliminarConfirm(usuario) })
                    : { label: 'Restaurar usuario', icon: 'restore', onSelect: () => restaurarUsuario.mutate(usuario.usuarioId) },
            ]}
        />
    );

    const columns: DataTableColumn<UsuarioAdminRow>[] = [
        {
            key: 'usuario',
            header: 'Usuario',
            render: (usuario) => (
                <div className="flex min-w-0 items-center gap-3">
                    <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-primary/10 text-sm font-semibold text-accent-text"
                        aria-hidden="true"
                    >
                        {usuario.nombre.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate font-medium text-text-default">{usuario.nombre}</p>
                        <p className="mt-0.5 truncate text-xs text-text-muted">{usuario.email}</p>
                    </div>
                </div>
            ),
        },
        {
            key: 'registro',
            header: 'Registro',
            render: (usuario) => (
                <Badge variant="default" size="sm">
                    {formatearFecha(usuario.fechaRegistro)}
                </Badge>
            ),
        },
        {
            key: 'carreras',
            header: 'Carreras',
            render: (usuario) => (
                <Badge variant="info" size="sm">
                    {usuario.totalCarreras ?? 0} carreras
                </Badge>
            ),
        },
        {
            key: 'estado',
            header: 'Estado',
            render: (usuario) => (
                <Badge variant={usuario.activo ? 'success' : 'danger'} size="sm">
                    {usuario.activo ? 'Activo' : 'Inactivo'}
                </Badge>
            ),
        },
    ];

    return (
        <>
            <Toolbar>
                <ToolbarSearch
                    value={search}
                    onChange={setSearch}
                    placeholder="Buscar usuarios por nombre o email…"
                    ariaLabel="Buscar usuarios por nombre o email"
                    name="buscar-usuarios"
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
                    triggerKey={`${debouncedSearch}|${filters.sortBy}|${filters.sortOrder}|${searchParams.toString()}|${data.data.map((r) => r.usuarioId).join(',')}`}
                >
                    <DataTable
                        rows={data.data}
                        columns={columns}
                        rowKey={(usuario) => usuario.usuarioId}
                        ariaLabel="Listado de usuarios"
                        gridTemplate="grid-cols-[minmax(0,1fr)_8rem_7rem_7rem_2.5rem]"
                        actions={renderAcciones}
                        renderMobileCard={(usuario) => (
                            <div className="flex flex-col gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <div
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-primary/10 text-sm font-semibold text-accent-text"
                                        aria-hidden="true"
                                    >
                                        {usuario.nombre.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="break-words text-sm font-medium text-text-default">
                                            {usuario.nombre}
                                        </p>
                                        <p className="mt-0.5 break-words text-xs text-text-muted">
                                            {usuario.email}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant="default" size="sm">
                                        {formatearFecha(usuario.fechaRegistro)}
                                    </Badge>
                                    <Badge variant="info" size="sm">
                                        {usuario.totalCarreras ?? 0} carreras
                                    </Badge>
                                    <Badge variant={usuario.activo ? 'success' : 'danger'} size="sm">
                                        {usuario.activo ? 'Activo' : 'Inactivo'}
                                    </Badge>
                                </div>
                                <div className="flex min-h-11 items-center justify-end border-t border-hairline pt-2">
                                    {renderAcciones(usuario)}
                                </div>
                            </div>
                        )}
                        emptyState={
                            <EmptyState
                                variant="compact"
                                iconName="graduation"
                                title="No se encontraron usuarios"
                                description={
                                    hayFiltros
                                        ? 'Probá con otra búsqueda o limpiá los filtros aplicados.'
                                        : 'No hay usuarios para mostrar en este momento.'
                                }
                                action={
                                    hayFiltros ? (
                                        <Button variant="outline" size="sm" onClick={limpiarFiltros}>
                                            Limpiar filtros
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" onClick={() => refetch()}>
                                            Actualizar
                                        </Button>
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
                title="Desactivar usuario"
                size="md"
            >
                {eliminarConfirm && (
                    <div className="space-y-4">
                        <p className="text-sm text-text-subtle">
                            Estás por desactivar el usuario <strong className="text-text-default">{eliminarConfirm.nombre}</strong> ({eliminarConfirm.email}).
                        </p>
                        <div className="bg-status-warning/10 border border-status-warning/30 rounded-md p-3">
                            <p className="text-sm text-status-warning font-medium">Información importante</p>
                            <ul className="mt-2 text-sm text-text-subtle list-disc list-inside space-y-1">
                                <li>El usuario no podrá iniciar sesión ni seguir usando la app</li>
                                <li>Todas sus inscripciones, progreso, planificaciones y trayectorias se conservan en la base de datos</li>
                                <li>Si se restaura el usuario, recuperará el acceso completo a sus datos</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setEliminarConfirm(null)}>Cancelar</Button>
                            <Button variant="danger" onClick={handleEliminar} loading={eliminarUsuario.isPending}>
                                Desactivar usuario
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal
                isOpen={!!editando}
                onClose={() => setEditando(null)}
                title="Editar usuario"
                size="md"
            >
                {editando && (
                    <div className="space-y-4">
                        <Input
                            label="Nombre"
                            name="nombre"
                            autoComplete="off"
                            placeholder="Nombre completo…"
                            value={nombreEdit}
                            onChange={(e) => setNombreEdit(e.target.value)}
                            maxLength={150}
                        />
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setEditando(null)}>Cancelar</Button>
                            <Button onClick={handleGuardarEdicion} loading={actualizarUsuario.isPending} disabled={!nombreEdit.trim()}>
                                Guardar cambios
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </>
    );
}
