import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { CorrelativasList } from './CorrelativasList';
import {
    etiquetaEstadoMateria,
    resolverEstadoMateria,
} from '../../utils/estadoMateria';

interface MateriaDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    materia: any;
    mostrarNota?: boolean;
    mostrarTipoAprobacion?: boolean;
}

export function MateriaDetailModal({
    isOpen,
    onClose,
    materia,
    mostrarNota = true,
    mostrarTipoAprobacion = true,
}: MateriaDetailModalProps) {
    if (!materia || !isOpen) return null;

    const estado = resolverEstadoMateria(materia);
    const textoEstado = etiquetaEstadoMateria(estado, materia.periodoCompletado);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={materia.nombre} size="lg">
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-xs text-text-muted">Código: <span className="font-mono font-medium text-text-default">{materia.codigo}</span></p>
                        <p className="text-xs text-text-muted">Créditos: <span className="font-medium text-text-default">{materia.creditos}</span></p>
                        <p className="text-xs text-text-muted">Carga horaria: <span className="font-medium text-text-default">{materia.cargaHoraria}h/semana</span></p>
                    </div>
                    <StatusBadge estado={estado} className="gap-1">
                        {textoEstado}
                        {mostrarNota && materia.nota != null && (
                            <span>(Nota: {materia.nota})</span>
                        )}
                        {mostrarTipoAprobacion && materia.tipoAprobacion && (
                            <span>({materia.tipoAprobacion})</span>
                        )}
                    </StatusBadge>
                </div>

                <div className="border-t pt-6">
                    <h4 className="text-sm font-semibold mb-3">Descripción</h4>
                    <p className="text-text-subtle whitespace-pre-wrap">{materia.descripcion || 'Sin descripción disponible'}</p>
                </div>

                <div className="border-t pt-6">
                    <CorrelativasList
                        correlativas={materia.correlativas || []}
                        esCorrelativaDe={materia.esCorrelativaDe || []}
                    />
                </div>
            </div>
        </Modal>
    );
}
