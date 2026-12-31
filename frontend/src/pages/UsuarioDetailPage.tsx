import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useUsuarioDetalle } from '../hooks/useUsuarioDetalle';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { DropdownMenu, type DropdownMenuItem } from '../components/ui/DropdownMenu';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { QueryError } from '../components/common/QueryError';
import { formatearFecha } from '../utils/formato';
import type { UsuarioCarrera } from '../types/carrera.types';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';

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
    const acciones: DropdownMenuItem[] = [];
    if (onReactivar) {
        acciones.push({
            label: 'Reactivar inscripción',
            icon: 'restore',
            onSelect: () => onReactivar(inscripcion),
        });
    }
    if (onDesactivar) {
        acciones.push({
            label: 'Desactivar inscripción',
            icon: 'close',
            onSelect: () => onDesactivar(inscripcion),
        });
    }
    if (onEliminar) {
        acciones.push({
            label: 'Eliminar definitivamente',
            icon: 'delete',
            tone: 'danger',
            onSelect: () => onEliminar(inscripcion),
        });
    }

    return (
        <div className="flex flex-col gap-3 rounded-md border border-hairline bg-bg-surface-secondary/30 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4">
            <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium text-text-default">
                    {inscripcion.carrera.nombre}
                </p>
                <p className="mt-0.5 text-xs text-text-muted">
                    Inicio: {formatearFecha(inscripcion.fechaInicio)}
                </p>
            </div>
            <div className="flex min-h-11 items-center justify-end border-t border-hairline pt-2 sm:min-h-0 sm:shrink-0 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                <DropdownMenu
                    items={acciones}
                    label={`Acciones de la inscripción en ${inscripcion.carrera.nombre}`}
                />
            </div>
        </div>
    );
}

export function UsuarioDetailPage() {
    const { id } = useParams<{ id: string }>();
    const usuarioId = Number(id);

    const [inscribirOpen, setInscribirOpen] = useState(false);
    const [reactivarConfirm, setReactivarConfirm] = useState<UsuarioCarrera | null>(null);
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
    if (perfil.isError) return <PageReveal><QueryError error={perfil.error} onRetry={() => perfil.refetch()} /></PageReveal>;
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

    const handleReactivar = () => {
        if (!reactivarConfirm) return;
        reactivarCarrera.mutate(reactivarConfirm.usuarioCarreraId, {
            onSuccess: () => setReactivarConfirm(null),
        });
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
            onReactivar={setReactivarConfirm}
        />
    ));

    const totalInactivas = (inactivas.data ?? []).length;

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title={perfil.data.nombre}
                breadcrumb={
                    <Breadcrumb
                        items={[
                            { label: 'Admin', to: '/admin' },
                            { label: 'Usuarios', to: '/admin?tab=usuarios' },
                            { label: perfil.data.nombre },
                        ]}
                    />
                }
                meta={
                    <Badge variant={perfil.data.activo ? 'success' : 'danger'} size="sm">
                        {perfil.data.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                }
                actions={
                    <Button
                        size="sm"
                        onClick={() => setInscribirOpen(true)}
                        disabled={carrerasInscribibles.length === 0}
                        className="w-full sm:w-auto"
                    >
                        Inscribir en carrera
                    </Button>
                }
            />

            <RevealSection>
                <Card title="Información general">
                    <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                        <div>
                            <span className="text-text-muted">Email:</span>{' '}
                            <span className="text-text-default">{perfil.data.email}</span>
                        </div>
                        <div>
                            <span className="text-text-muted">Fecha de registro:</span>{' '}
                            <span className="text-text-default">{formatearFecha(perfil.data.fechaRegistro)}</span>
                        </div>
                    </div>
                </Card>
            </RevealSection>

            <RevealSection>
                <Card
                    title="Carreras activas"
                    subtitle={activas.isLoading ? 'Cargando…' : `${(activas.data ?? []).length} inscripciones`}
                >
                    {activas.isLoading ? (
                        <LoadingSpinner />
                    ) : filaActivas.length === 0 ? (
                        <p className="py-6 text-center text-text-muted">No tiene carreras activas.</p>
                    ) : (
                        <div className="space-y-2">{filaActivas}</div>
                    )}
                </Card>
            </RevealSection>

            <RevealSection>
                <Card title={`Carreras inactivas (${totalInactivas})`}>
                    {inactivas.isLoading ? (
                        <LoadingSpinner />
                    ) : filasInactivas.length === 0 ? (
                        <p className="py-6 text-center text-text-muted">No tiene carreras desactivadas.</p>
                    ) : (
                        <div className="space-y-2">{filasInactivas}</div>
                    )}
                </Card>
            </RevealSection>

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

            <Modal isOpen={!!reactivarConfirm} onClose={() => setReactivarConfirm(null)} title="Reactivar inscripción" size="md">
                {reactivarConfirm && (
                    <div className="space-y-4">
                        <p className="text-sm text-text-subtle">
                            Estás por reactivar la inscripción de{' '}
                            <strong className="text-text-default">{perfil.data.nombre}</strong> en la carrera{' '}
                            <strong className="text-text-default">{reactivarConfirm.carrera.nombre}</strong>.
                        </p>
                        <p className="text-sm text-text-subtle">
                            La carrera volverá a aparecer entre las carreras activas del usuario. Todo su progreso y
                            sus planificaciones se conservan.
                        </p>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="ghost" onClick={() => setReactivarConfirm(null)}>Cancelar</Button>
                            <Button onClick={handleReactivar} loading={reactivarCarrera.isPending}>
                                Reactivar inscripción
                            </Button>
                        </div>
                    </div>
                )}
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
        </PageReveal>
    );
}
