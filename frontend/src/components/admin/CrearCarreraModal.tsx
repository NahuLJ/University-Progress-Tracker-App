import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { useAdminCarreras } from '../../hooks/useAdminCarreras';

const carreraSchema = z.object({
    nombre: z.string().min(3, 'Mínimo 3 caracteres').max(200, 'Máximo 200 caracteres'),
    descripcion: z.string().max(500, 'Máximo 500 caracteres').optional(),
    duracionAnios: z.coerce
        .number({ error: 'Ingresá una duración válida' })
        .min(1, 'Mínimo 1 año')
        .max(10, 'Máximo 10 años')
        .refine((v) => Number.isInteger(v * 2), 'La duración debe ser múltiplo de 0.5'),
});

type CarreraFormInput = z.input<typeof carreraSchema>;

interface CrearCarreraModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

export function CrearCarreraModal({ isOpen, onClose, onSuccess }: CrearCarreraModalProps) {
    const [confirmarSalidaOpen, setConfirmarSalidaOpen] = useState(false);
    const form = useForm<CarreraFormInput>({
        resolver: zodResolver(carreraSchema),
        defaultValues: { nombre: '', descripcion: '', duracionAnios: 1 },
    });
    const isDirty = form.formState.isDirty;

    const { crearCarrera } = useAdminCarreras();

    const cerrarDirecto = () => {
        form.reset();
        onClose();
    };

    const solicitarCierre = () => {
        if (isDirty) {
            setConfirmarSalidaOpen(true);
            return;
        }
        cerrarDirecto();
    };

    const confirmarSalida = () => {
        setConfirmarSalidaOpen(false);
        cerrarDirecto();
    };

    const onSubmit = (data: CarreraFormInput) => {
        crearCarrera.mutate(
            {
                nombre: data.nombre,
                descripcion: data.descripcion || undefined,
                duracionAnios: Number(data.duracionAnios),
            },
            {
                onSuccess: () => {
                    setConfirmarSalidaOpen(false);
                    form.reset();
                    if (onSuccess) onSuccess();
                    onClose();
                },
            },
        );
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={solicitarCierre} title="Nueva carrera" size="md">
                <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <Input
                        label="Nombre"
                        placeholder="Ej. Ingeniería en Informática"
                        error={form.formState.errors.nombre?.message}
                        {...form.register('nombre')}
                    />
                    <Input
                        label="Descripción (opcional, máx. 500 caracteres)"
                        placeholder="Breve descripción de la carrera"
                        error={form.formState.errors.descripcion?.message}
                        textarea
                        maxLength={500}
                        {...form.register('descripcion')}
                    />
                    <Input
                        label="Duración (años)"
                        type="number"
                        step="0.5"
                        min={1}
                        max={10}
                        error={form.formState.errors.duracionAnios?.message}
                        {...form.register('duracionAnios')}
                    />

                    {crearCarrera.isError && (
                        <Alert variant="error">
                            No se pudo crear la carrera. Verificá los datos e intentá nuevamente.
                        </Alert>
                    )}

                    <div className="flex flex-wrap justify-end gap-3 pt-4">
                        <Button type="button" variant="ghost" onClick={solicitarCierre}>
                            Cancelar
                        </Button>
                        <Button type="submit" loading={crearCarrera.isPending}>
                            Crear carrera
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={confirmarSalidaOpen}
                onClose={() => setConfirmarSalidaOpen(false)}
                onConfirm={confirmarSalida}
                title="Cambios sin guardar"
                description="Tenés cambios sin guardar en la nueva carrera. Si cerrás ahora, se perderán."
                confirmLabel="Salir sin guardar"
                cancelLabel="Seguir editando"
                variant="danger"
            />
        </>
    );
}
