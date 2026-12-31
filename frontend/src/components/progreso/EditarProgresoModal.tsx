import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { FieldError } from '../ui/FieldError';
import { useFieldErrorShake } from '../../hooks/useFieldErrorShake';

interface EditarProgresoModalProps {
    isOpen: boolean;
    onClose: () => void;
    materiaNombre: string;
    estadoActual: string;
    notaActual: number | null;
    tipoActual: string | null;
    onSave: (data: { estado: string; nota?: number; tipoAprobacion?: string }) => void;
    isSaving: boolean;
}

export function EditarProgresoModal({
    isOpen,
    onClose,
    materiaNombre,
    estadoActual,
    notaActual,
    tipoActual,
    onSave,
    isSaving,
}: EditarProgresoModalProps) {
    const [estado, setEstado] = useState(estadoActual);
    const [nota, setNota] = useState(notaActual?.toString() ?? '');
    const [tipoAprobacion, setTipoAprobacion] = useState(tipoActual ?? '');
    const [errorNota, setErrorNota] = useState('');
    const [errorTipo, setErrorTipo] = useState('');
    const notaRef = useRef<HTMLInputElement>(null);
    const tipoRef = useRef<HTMLSelectElement>(null);
    const shakeControls = useFieldErrorShake(errorNota, notaRef);

    useEffect(() => {
        if (!isOpen) return;
        setEstado(estadoActual);
        setNota(notaActual?.toString() ?? '');
        setTipoAprobacion(tipoActual ?? '');
        setErrorNota('');
        setErrorTipo('');
    }, [isOpen, estadoActual, notaActual, tipoActual]);

    const handleGuardar = () => {
        setErrorNota('');
        setErrorTipo('');

        if (estado === 'Completada') {
            let valido = true;
            let faltaTipo = false;
            let faltaNota = false;

            if (!tipoAprobacion) {
                setErrorTipo('Seleccioná un tipo de aprobación');
                valido = false;
                faltaTipo = true;
            }

            const notaNum = parseInt(nota);
            const minNota = tipoAprobacion === 'Promocion' ? 7 : 4;
            if (!nota || isNaN(notaNum) || notaNum < minNota || notaNum > 10) {
                setErrorNota(
                    tipoAprobacion === 'Promocion'
                        ? 'Para Promoción la nota mínima es 7'
                        : 'La nota debe ser un número entre 4 y 10'
                );
                valido = false;
                faltaNota = true;
            }

            if (!valido) {
                if (faltaTipo) tipoRef.current?.focus();
                else if (faltaNota) notaRef.current?.focus();
                return;
            }

            onSave({ estado, nota: notaNum, tipoAprobacion });
        } else {
            onSave({ estado });
        }
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Editar progreso" size="sm">
            <form
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    handleGuardar();
                }}
            >
                <p className="text-text-subtle mb-6">
                    <strong>{materiaNombre}</strong>
                </p>

                <div className="space-y-4">
                    <Select
                        label="Estado"
                        name="estado"
                        value={estado}
                        onChange={(e) => setEstado(e.target.value)}
                    >
                        <option value="Pendiente">Pendiente</option>
                        <option value="En Proceso">En Proceso</option>
                        <option value="Completada">Completada</option>
                    </Select>

                    {estado === 'Completada' && (
                        <>
                            <div>
                                <label htmlFor="editar-progreso-nota" className="label block mb-1">
                                    Nota {tipoAprobacion === 'Promocion' ? '(7-10)' : '(4-10)'}
                                </label>
                                <motion.div animate={shakeControls}>
                                    <input
                                        ref={notaRef}
                                        id="editar-progreso-nota"
                                        name="nota"
                                        type="number"
                                        inputMode="numeric"
                                        autoComplete="off"
                                        min={tipoAprobacion === 'Promocion' ? 7 : 4}
                                        max="10"
                                        value={nota}
                                        onChange={(e) => {
                                            setNota(e.target.value);
                                            setErrorNota('');
                                        }}
                                        aria-invalid={errorNota ? true : undefined}
                                        aria-describedby={errorNota ? 'editar-progreso-nota-error' : undefined}
                                        className={`input ${errorNota ? 'input-error' : ''}`}
                                    />
                                </motion.div>
                                <FieldError id="editar-progreso-nota-error" message={errorNota} />
                            </div>

                            <Select
                                ref={tipoRef}
                                label="Tipo de aprobación"
                                name="tipoAprobacion"
                                error={errorTipo}
                                value={tipoAprobacion}
                                onChange={(e) => {
                                    setTipoAprobacion(e.target.value);
                                    setErrorTipo('');
                                }}
                            >
                                <option value="">Seleccioná tipo</option>
                                <option value="Final">Final</option>
                                <option value="Promocion">Promoción</option>
                            </Select>
                        </>
                    )}
                </div>

                <div className="flex justify-end gap-3 mt-6">
                    <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                    <Button type="submit" loading={isSaving}>
                        Guardar
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
