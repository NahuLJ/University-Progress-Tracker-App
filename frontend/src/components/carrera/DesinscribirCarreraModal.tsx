import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface DesinscribirCarreraModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    carreraNombre: string;
}

export function DesinscribirCarreraModal({ isOpen, onClose, onSuccess, carreraNombre }: DesinscribirCarreraModalProps) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Desinscribirse de ${carreraNombre}`} size="sm">
            <div className="space-y-4">
                <p className="text-sm text-text-subtle">
                    Vas a desinscribirte de <strong className="text-text-default">{carreraNombre}</strong>.
                    Tu progreso guardado y fecha de inicio se mantendrán intactos si te reinscribís más adelante.
                    Si en cambio querés borrar todo tu progreso académico, usá «Eliminar definitivamente» desde el menú de acciones.
                </p>
                <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="ghost" onClick={onClose}>
                        Cancelar
                    </Button>
                    <Button type="button" variant="danger" onClick={() => { onSuccess(); onClose(); }}>
                        Desinscribirme
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
