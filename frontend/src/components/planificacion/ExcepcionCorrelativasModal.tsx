import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import type { ExcepcionCorrelativasEstado } from '../../types/planificacion.types';

interface ExcepcionCorrelativasModalProps {
    isOpen: boolean;
    onClose: () => void;
    estado: ExcepcionCorrelativasEstado | undefined;
    loading?: boolean;
    confirmando?: boolean;
    desactivando?: boolean;
    onConfirmar: () => void;
    onDesactivar: () => void;
}

export function ExcepcionCorrelativasModal({
    isOpen,
    onClose,
    estado,
    loading = false,
    confirmando = false,
    desactivando = false,
    onConfirmar,
    onDesactivar,
}: ExcepcionCorrelativasModalProps) {
    const activa = estado?.activa ?? false;
    const materias = estado?.materias ?? [];
    const sinCandidatas = !loading && materias.length === 0;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Excepción de correlativas"
            size="lg"
        >
            <div className="space-y-4">
                <div className="text-sm text-text-subtle space-y-2">
                    <p>
                        La excepción de correlativas permite cursar una materia aunque te falte{' '}
                        <strong className="text-text-default">una</strong> correlativa por aprobar.
                        Solo se habilitan materias con dos o más correlativas a las que les falta
                        exactamente una, considerando tu progreso aprobado y las materias ya
                        planificadas en las planificaciones anteriores de la trayectoria. Las
                        materias con una sola correlativa no pueden habilitarse por excepción.
                    </p>
                    <p>
                        Esta excepción <strong className="text-text-default">no</strong> marca la
                        correlativa como aprobada ni modifica tu progreso. Seguís siendo responsable
                        de regularizar la situación académica.
                    </p>
                </div>

                {activa && (
                    <>
                        <div className="bg-status-success/10 border border-status-success/30 rounded-md p-3 text-sm text-status-success">
                            La excepción está activa en esta planificación.
                        </div>
                        <div className="bg-status-warning/10 border border-status-warning/30 rounded-md p-3 text-sm text-status-warning">
                            Si la desactivás, se quitarán de esta planificación las materias que
                            estaban habilitadas por excepción (y de la lista de disponibles). Las
                            planificaciones futuras de la trayectoria que dependían de ellas también
                            se verán afectadas.
                        </div>
                    </>
                )}

                {loading ? (
                    <p className="text-sm text-text-muted">
                        Cargando materias habilitables...
                    </p>
                ) : materias.length === 0 ? (
                    <div className="bg-bg-surface-secondary border border-hairline rounded-md p-3 text-sm text-text-muted">
                        No hay materias habilitables por excepción en este período.
                    </div>
                ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                        {materias.map((materia) => (
                            <div
                                key={materia.materiaId}
                                className="p-3 border border-hairline rounded-md"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="font-medium text-sm text-text-default">
                                            {materia.nombre}
                                        </div>
                                        <div className="text-xs text-text-muted">
                                            {materia.codigo} &bull; {materia.creditos} créditos &bull;{' '}
                                            {materia.cargaHoraria}h/sem
                                        </div>
                                    </div>
                                    <span className="badge bg-status-warning/15 text-status-warning shrink-0">
                                        + excepción
                                    </span>
                                </div>
                                <div className="text-xs text-text-muted mt-2">
                                    Correlativas aprobadas: {materia.correlativasCumplidas}/
                                    {materia.correlativasTotal}
                                </div>
                                <div className="mt-1">
                                    <span className="badge bg-status-warning/15 text-status-warning">
                                        Falta: {materia.correlativaFaltante.nombre} (
                                        {materia.correlativaFaltante.codigo})
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={onClose}>
                        {activa ? 'Cerrar' : 'Cancelar'}
                    </Button>
                    {activa ? (
                        <Button
                            variant="danger"
                            onClick={onDesactivar}
                            loading={desactivando}
                        >
                            Desactivar excepción
                        </Button>
                    ) : (
                        <Button
                            variant="warning"
                            onClick={onConfirmar}
                            loading={confirmando}
                            disabled={sinCandidatas}
                        >
                            Activar excepción
                        </Button>
                    )}
                </div>
            </div>
        </Modal>
    );
}

export default ExcepcionCorrelativasModal;
