import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAdminUsuarios } from '../../hooks/useAdminUsuarios';
import { useAuthStore } from '../../store/auth.store';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Paginador } from '../ui/Paginador';
import { FiltrosModal, type FiltrosState } from './FiltrosModal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { QueryError } from '../common/QueryError';
import { formatearFecha } from '../../utils/formato';
import type { UsuarioAdminRow } from '../../types/usuario.types';

const SORT_OPTIONS = [
    { value: 'nombre-ASC', label: 'Nombre (A-Z)' },
    { value: 'nombre-DESC', label: 'Nombre (Z-A)' },
    { value: 'email-ASC', label: 'Email (A-Z)' },
    { value: 'email-DESC', label: 'Email (Z-A)' },
    { value: 'fechaRegistro-ASC', label: 'Fecha de registro (antiguos a nuevos)' },
    { value: 'fechaRegistro-DESC', label: 'Fecha de registro (recientes primero)' },
];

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

    const [filters, setFilters] = useState<FiltrosState>({
        sortBy: 'nombre',
        sortOrder: 'ASC',
        incluirInactivos: false,
    });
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
        { ...filters, search: debouncedSearch || undefined },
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

    return (
        <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                    <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <input
                        type="search"
                        aria-label="Buscar usuarios por nombre o email"
                        name="buscar-usuarios"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="Buscar usuarios por nombre o email…"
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
                    {data.data.map((usuario: UsuarioAdminRow) => (
                        <div
                            key={usuario.usuarioId}
                            className="flex flex-col gap-3 rounded-md border border-hairline bg-bg-surface-secondary/30 px-4 py-3 transition-colors hover:bg-bg-surface-secondary/60 sm:flex-row sm:items-center sm:gap-4 sm:px-4 sm:py-4"
                        >
                            <div
                                className="w-9 h-9 rounded-full bg-accent-primary/10 text-accent-text flex items-center justify-center text-sm font-semibold shrink-0"
                                aria-hidden="true"
                            >
                                {usuario.nombre.charAt(0).toUpperCase()}
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-text-default truncate">{usuario.nombre}</p>
                                <p className="text-xs text-text-muted truncate mt-0.5">{usuario.email}</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:gap-3">
                                <Badge variant="default" size="sm">
                                    {formatearFecha(usuario.fechaRegistro)}
                                </Badge>
                                <Badge variant="info" size="sm">{usuario.totalCarreras ?? 0} carreras</Badge>
                                {filters.incluirInactivos && (
                                    <Badge variant={usuario.activo ? 'success' : 'danger'} size="sm">
                                        {usuario.activo ? 'Activo' : 'Inactivo'}
                                    </Badge>
                                )}
                            </div>

                            <div className="flex min-h-11 items-center justify-end gap-1 border-t border-hairline pt-2 sm:min-h-0 sm:shrink-0 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                                <Link
                                    to={`/admin/usuarios/${usuario.usuarioId}`}
                                    title="Ver detalle"
                                    aria-label={`Ver detalle de ${usuario.nombre}`}
                                    className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-text-default hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                >
                                    <Icon name="ver" className="w-4 h-4" />
                                </Link>
                                <button
                                    type="button"
                                    title="Editar"
                                    aria-label={`Editar ${usuario.nombre}`}
                                    onClick={() => abrirEdicion(usuario)}
                                    className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-accent-text hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                                >
                                    <Icon name="edit" className="w-4 h-4" />
                                </button>
                                {usuario.activo ? (
                                    <button
                                        type="button"
                                        title={usuario.usuarioId === currentUserId ? 'No podés desactivar tu propia cuenta' : 'Desactivar'}
                                        aria-label={
                                            usuario.usuarioId === currentUserId
                                                ? 'No podés desactivar tu propia cuenta'
                                                : `Desactivar ${usuario.nombre}`
                                        }
                                        onClick={() => setEliminarConfirm(usuario)}
                                        disabled={usuario.usuarioId === currentUserId}
                                        className="inline-flex h-10 w-10 items-center justify-center sm:h-8 sm:w-8 text-text-muted hover:text-status-danger hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-text-muted"
                                    >
                                        <Icon name="delete" className="w-4 h-4" />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        title="Restaurar"
                                        aria-label={`Restaurar ${usuario.nombre}`}
                                        onClick={() => restaurarUsuario.mutate(usuario.usuarioId)}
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
                            No se encontraron usuarios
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
                incluirLabel="Incluir usuarios inactivos"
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
        </div>
    );
}
