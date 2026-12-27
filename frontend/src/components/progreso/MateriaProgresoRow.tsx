import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SubjectRow } from '../ui/SubjectRow';
import { EditarProgresoModal } from './EditarProgresoModal';
import { MateriaDetailModal } from '../carrera/MateriaDetailModal';
import { materiasAdminService } from '../../services/carreras.service';

interface MateriaProgresoRowProps {
    materia: any;
    progreso: any;
    onSave: (id: number, data: any) => void;
    isSaving: boolean;
    carreraId?: number;
    progresoMap?: Record<number, { estado: string; nota: number | null; tipoAprobacion: string | null }>;
    readOnly?: boolean;
}

export function MateriaProgresoRow({ materia, progreso, onSave, isSaving, carreraId, progresoMap, readOnly = false }: MateriaProgresoRowProps) {
    const [modalEdit, setModalEdit] = useState(false);
    const [modalReset, setModalReset] = useState(false);
    const [modalDetalle, setModalDetalle] = useState(false);

    const { data: materiaDetalle } = useQuery({
        queryKey: ['materia-detalle', materia.materiaId, carreraId],
        queryFn: () => materiasAdminService.obtenerMateria(materia.materiaId, carreraId) as Promise<any>,
        enabled: modalDetalle,
        staleTime: Infinity,
    });

    const materiaParaModal = useMemo(() => {
        if (!materiaDetalle) return null;
        const lookupEstado = (materiaId: number) => progresoMap?.[materiaId]?.estado ?? 'Pendiente';
        return {
            ...materiaDetalle,
            estadoUsuario: progreso.estado.nombre,
            nota: progreso.nota,
            tipoAprobacion: progreso.tipoAprobacion,
            correlativas: (materiaDetalle.correlativasRequeridas || []).map((c: any) => ({
                ...c,
                estadoUsuario: lookupEstado(c.materiaCorrelativa?.materiaId ?? c.materiaCorrelativaId),
            })),
            esCorrelativaDe: (materiaDetalle.esCorrelativaDe || []).map((c: any) => ({
                ...c.materia,
                estadoUsuario: lookupEstado(c.materia?.materiaId ?? c.materiaCorrelativaId),
            })),
        };
    }, [materiaDetalle, progreso, progresoMap]);

    const handleSave = (data: { estado: string; nota?: number; tipoAprobacion?: string }) => {
        onSave(progreso.progresoId, data);
    };

    return (
        <>
            <SubjectRow
                orden={progreso.orden}
                codigo={materia.codigo}
                nombre={materia.nombre}
                creditos={materia.creditos}
                estado={progreso.estado.nombre}
                nota={progreso.nota}
                tipoAprobacion={progreso.tipoAprobacion}
                readOnly={readOnly}
                onDetalle={() => setModalDetalle(true)}
                onEditar={() => setModalEdit(true)}
                onReiniciar={() => setModalReset(true)}
            />

            <MateriaDetailModal
                isOpen={modalDetalle}
                onClose={() => setModalDetalle(false)}
                materia={materiaParaModal}
            />

            <EditarProgresoModal
                isOpen={modalEdit}
                onClose={() => setModalEdit(false)}
                materiaNombre={materia.nombre}
                estadoActual={progreso.estado.nombre}
                notaActual={progreso.nota}
                tipoActual={progreso.tipoAprobacion}
                onSave={handleSave}
                isSaving={isSaving}
            />

            <Modal
                isOpen={modalReset}
                onClose={() => setModalReset(false)}
                title="Reiniciar progreso"
                size="sm"
            >
                <p className="text-text-subtle mb-6">
                    ¿Reiniciar <strong>{materia.nombre}</strong> a estado Pendiente?
                    {progreso.estado.nombre === 'Completada' && ' Se eliminará la nota y el tipo de aprobación.'}
                </p>
                <div className="flex justify-end gap-3">
                    <Button variant="ghost" onClick={() => setModalReset(false)}>Cancelar</Button>
                    <Button
                        variant="danger"
                        onClick={() => {
                            handleSave({ estado: 'Pendiente' });
                            setModalReset(false);
                        }}
                        loading={isSaving}
                    >
                        Reiniciar materia
                    </Button>
                </div>
            </Modal>
        </>
    );
}
