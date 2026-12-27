import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';

interface CompletarMateriaModalProps {
    isOpen: boolean;
    onClose: () => void;
    materiaNombre: string;
    onConfirm: (nota: number, tipoAprobacion: string) => void;
}

export function CompletarMateriaModal({ isOpen, onClose, materiaNombre, onConfirm }: CompletarMateriaModalProps) {
    const [nota, setNota] = useState('');
    const [tipoAprobacion, setTipoAprobacion] = useState('');

    const handleConfirm = () => {
        if (!nota || !tipoAprobacion) return;
        onConfirm(parseInt(nota), tipoAprobacion);
        onClose();
        setNota('');
        setTipoAprobacion('');
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Completar materia" size="sm">
            <p className="text-text-subtle mb-4">
                Estás por marcar como completada: <strong>{materiaNombre}</strong>
            </p>
            <p className="text-sm text-text-muted mb-6">Para confirmar, completá los datos:</p>

            <div className="space-y-4">
                <div>
                    <label htmlFor="completar-materia-nota" className="label block mb-1">
                        Nota (4-10)
                    </label>
                    <input
                        id="completar-materia-nota"
                        name="nota"
                        type="number"
                        inputMode="numeric"
                        autoComplete="off"
                        min="4"
                        max="10"
                        value={nota}
                        onChange={(e) => setNota(e.target.value)}
                        className="input"
                    />
                </div>

                <Select
                    label="Tipo de aprobación"
                    name="tipoAprobacion"
                    value={tipoAprobacion}
                    onChange={(e) => setTipoAprobacion(e.target.value)}
                >
                    <option value="">Seleccioná tipo</option>
                    <option value="Final">Final</option>
                    <option value="Promocion">Promoción</option>
                </Select>
            </div>

            <div className="flex justify-end gap-3 mt-6">
                <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                <Button onClick={handleConfirm} disabled={!nota || !tipoAprobacion}>
                    Confirmar y guardar
                </Button>
            </div>
        </Modal>
    );
}
