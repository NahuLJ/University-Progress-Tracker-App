import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useUsuarioDetalle } from '../hooks/useUsuarioDetalle';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { BackButton } from '../components/ui/BackButton';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { Icon } from '../components/ui/Icon';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { QueryError } from '../components/common/QueryError';
import { formatearFecha } from '../utils/formato';
import type { UsuarioCarrera } from '../types/carrera.types';

function FilaCarrera({
    inscripcion,
    onDesactivar,
    onEliminar,
    onReactivar,
}: {
    inscripcion: UsuarioCarrera;
    onDesactivar?: (ins: UsuarioCarrera) => void;
    onEliminar?: (ins: UsuarioCarrera) => void;
    onReactivar?: (ins: UsuarioCarrera) => void;
}) {
    return (
        <div className="flex items-center gap-4 bg-bg-surface-secondary/30 border border-hairline rounded-md px-5 py-4">
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-default truncate">
                    {inscripcion.carrera.nombre}
                </p>
                <p className="text-xs text-text-muted mt-0.5">
                    Inicio: {formatearFecha(inscripcion.fechaInicio)}
                </p>
            </div>
            <div className="flex items-center gap-1 shrink-0 border-l border-hairline pl-3">
                {onReactivar && (
                    <button
                        type="button"
                        title="Reactivar inscripción"
                        aria-label={`Reactivar inscripción en ${inscripcion.carrera.nombre}`}
                        onClick={() => onReactivar(inscripcion)}
                        className="p-2 text-text-muted hover:text-accent-primary hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                    >
                        <Icon name="restore" className="w-4 h-4" />
                    </button>
                )}
                {onDesactivar && (
                    <button
                        type="button"
                        title="Desactivar inscripción"
                        aria-label={`Desactivar inscripción en ${inscripcion.carrera.nombre}`}
                        onClick={() => onDesactivar(inscripcion)}
                        className="p-2 text-text-muted hover:text-status-warning hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                    >
                        <Icon name="close" className="w-4 h-4" />
                    </button>
                )}
                {onEliminar && (
                    <button
                        type="button"
                        title="Eliminar definitivamente"
                        aria-label={`Eliminar definitivamente la inscripción en ${inscripcion.carrera.nombre}`}
                        onClick={() => onEliminar(inscripcion)}
                        className="p-2 text-text-muted hover:text-status-danger hover:bg-bg-surface-secondary rounded-md transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                    >
                        <Icon name="delete" className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
}

export function UsuarioDetailPage() {
    const { id } = useParams<{ id: string }>();
    const usuarioId = Number(id);

    const [inscribirOpen, setInscribirOpen] = useState(false);
    const [desactivarConfirm, setDesactivarConfirm] = useState<UsuarioCarrera | null>(null);
    const [eliminarConfirm, setEliminarConfirm] = useState<UsuarioCarrera | null>(null);
    const [carreraSeleccionada, setCarreraSeleccionada] = useState('');
    const [fechaInicio, setFechaInicio] = useState(() => new Date().toISOString().split('T')[0]);

    const {
        perfil,
        activas,
        inactivas,
        disponibles,
        inscribirCarrera,
        desinscribirCarrera,
        reactivarCarrera,
        eliminarCarreraDefinitivamente,
    } = useUsuarioDetalle(usuarioId);

    if (perfil.isLoading) return <LoadingSpinner />;
    if (perfil.isError) return <QueryError error={perfil.error} onRetry={() => perfil.refetch()} />;
    if (!perfil.data) return null;

    const carrerasInscribibles = (disponibles.data ?? []).filter((c) => !c.inscripto);

    const handleInscribir = () => {
        if (!carreraSeleccionada) return;
        inscribirCarrera.mutate(
            { carreraId: Number(carreraSeleccionada), fechaInicio },
            {
                onSuccess: () => {
                    setInscribirOpen(false);
                    setCarreraSeleccionada('');
                },
            },
        );
    };

    const handleDesactivar = () => {
        if (!desactivarConfirm) return;
        desinscribirCarrera.mutate(desactivarConfirm.usuarioCarreraId, {
            onSuccess: () => setDesactivarConfirm(null),
        });
    };

    const handleEliminar = () => {
        if (!eliminarConfirm) return;
        eliminarCarreraDefinitivamente.mutate(eliminarConfirm.usuarioCarreraId, {
            onSuccess: () => setEliminarConfirm(null),
        });
    };

    const filaActivas = (activas.data ?? []).map((ins) => (
        <FilaCarrera
            key={ins.usuarioCarreraId}
            inscripcion={ins}
            onDesactivar={setDesactivarConfirm}
            onEliminar={setEliminarConfirm}
        />
    ));

    const filasInactivas = (inactivas.data ?? []).map((ins) => (
        <FilaCarrera
            key={ins.usuarioCarreraId}
            inscripcion={ins}
            onReactivar={(i) => reactivarCarrera.mutate(i.usuarioCarreraId)}
        />
    ));

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <BackButton to="/admin" label="Volver a administración" />
                    <div>
                        <p className="text-sm text-text-muted">Admin &gt; Usuarios &gt; {perfil.data.nombre}</p>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-text-default">{perfil.data.nombre}</h1>
                            <Badge variant={perfil.data.activo ? 'success' : 'danger'} size="sm">
                                {perfil.data.activo ? 'Activo' : 'Inactivo'}
                            </Badge>
                        </div>
                    </div>
                </div>
            </div>

            <Card title="Información general">
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <span className="text-slate-400">Email:</span>{' '}
                        <span className="text-text-default">{perfil.data.email}</span>
                    </div>
                    <div>
                        <span className="text-slate-400">Fecha de registro:</span>{' '}
                        <span className="text-text-default">{formatearFecha(perfil.data.fechaRegistro)}</span>
                    </div>
                </div>
            </Card>

            <Card
                title="Carreras activas"
                subtitle={activas.isLoading ? 'Cargando…' : `${(activas.data ?? []).length} inscripciones`}
            >
                <div className="mb-4 flex justify-end">
                    <Button size="sm" onClick={() => setInscribirOpen(true)} disabled={carrerasInscribibles.length === 0}>
                        Inscribir en carrera
                    </Button>
                </div>
                {activas.isLoading ? (
                    <LoadingSpinner />
                ) : filaActivas.length === 0 ? (
                    <p className="py-6 text-center text-text-muted">No tiene carreras activas.</p>
                ) : (
                    <div className="space-y-2">{filaActivas}</div>
                )}
            </Card>

            <Card title="Carreras inactivas">
                {inactivas.isLoading ? (
                    <LoadingSpinner />
                ) : filasInactivas.length === 0 ? (
                    <p className="py-6 text-center text-text-muted">No tiene carreras desactivadas.</p>
                ) : (
                    <div className="space-y-2">{filasInactivas}</div>
                )}
            </Card>

            <Modal isOpen={inscribirOpen} onClose={() => setInscribirOpen(false)} title="Inscribir en carrera" size="md">
                <div className="space-y-4">
                    {carrerasInscribibles.length === 0 ? (
                        <p className="text-sm text-text-muted">No hay carreras disponibles para inscribir.</p>
                    ) : (
                        <>
                            <Select
                                label="Carrera"
                                placeholder="Seleccionar carrera"
                                value={carreraSeleccionada}
                                onChange={(e) => setCarreraSeleccionada(e.target.value)}
                            >
                                {carrerasInscribibles.map((c) => (
                                    <option key={c.carreraId} value={c.carreraId}>
                                        {c.nombre}
                                    </option>
                                ))}
                            </Select>
                            <Input
                                label="Fecha de inicio"
                                name="fechaInicio"
                                autoComplete="off"
                                type="date"
                                value={fechaInicio}
                                onChange={(e) => setFechaInicio(e.target.value)}
                            />
                            {inscribirCarrera.isError && (
                                <p className="text-sm text-status-danger" role="alert">
                                    No se pudo inscribir en la carrera.
                                </p>
                            )}
                            <div className="flex justify-end gap-3 pt-2">
                                <Button variant="ghost" onClick={() => setInscribirOpen(false)}>Cancelar</Button>
                                <Button onClick={handleInscribir} loading={inscribirCarrera.isPending} disabled={!carreraSeleccionada}>
                                    Confirmar inscripción
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </Modal>

            <Modal isOpen={!!desactivarConfirm} onClose={() => setDesactivarConfirm(null)} title="Desactivar inscripción" size="md">
                {desactivarConfirm && (
                    <div className="space-y-4">
                        <p className="text-sm text-text-subtle">
                            Estás por desactivar la inscripción de{' '}
                            <strong className="text-text-default">{perfil.data.nombre}</strong> en la carrera{' '}
                            <strong className="text-text-default">{desactivarConfirm.carrera.nombre}</strong>.
                        </p>
                        <div className="bg-status-warning/10 border border-status-warning/30 rounded-md p-3">
                            <p className="text-sm text-status-warning font-medium">Información importante</p>
                            <ul className="mt-2 text-sm text-text-subtle list-disc list-inside space-y-1">
                                <li>La inscripción queda desactivada (soft delete), no se elimina</li>
                                <li>Todo el progreso y las planificaciones se conservan</li>
                                <li>Podés reactivarla después desde la lista de carreras inactivas</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setDesactivarConfirm(null)}>Cancelar</Button>
                            <Button variant="warning" onClick={handleDesactivar} loading={desinscribirCarrera.isPending}>
                                Desactivar inscripción
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={!!eliminarConfirm} onClose={() => setEliminarConfirm(null)} title="Eliminar inscripción definitivamente" size="md">
                {eliminarConfirm && (
                    <div className="space-y-4">
                        <p className="text-sm text-text-subtle">
                            Estás por eliminar definitivamente la inscripción de{' '}
                            <strong className="text-text-default">{perfil.data.nombre}</strong> en la carrera{' '}
                            <strong className="text-text-default">{eliminarConfirm.carrera.nombre}</strong>.
                        </p>
                        <div className="bg-status-danger/10 border border-status-danger/30 rounded-md p-3">
                            <p className="text-sm text-status-danger font-medium">Esta acción no se puede deshacer</p>
                            <ul className="mt-2 text-sm text-text-subtle list-disc list-inside space-y-1">
                                <li>Se eliminan las planificaciones y trayectorias de esta inscripción</li>
                                <li>El progreso de materias se conserva (es compartido entre carreras del usuario)</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setEliminarConfirm(null)}>Cancelar</Button>
                            <Button variant="danger" onClick={handleEliminar} loading={eliminarCarreraDefinitivamente.isPending}>
                                Eliminar definitivamente
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
