import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { materiasAdminService } from '../services/carreras.service';
import { useAdminMaterias } from '../hooks/useAdminMaterias';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/layout/PageHeader';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { QueryError } from '../components/common/QueryError';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';

const materiaSchema = z.object({
    nombre: z.string().min(1, 'El nombre es obligatorio').max(200, 'Máximo 200 caracteres'),
    codigo: z.string().min(1, 'El código es obligatorio').max(20, 'Máximo 20 caracteres'),
    descripcion: z.string().max(500, 'Máximo 500 caracteres').optional(),
    cargaHoraria: z.coerce
        .number({ error: 'Ingresá un número válido' })
        .int('Debe ser entero')
        .min(1, 'Mínimo 1 hora'),
    creditos: z.coerce
        .number({ error: 'Ingresá un número válido' })
        .int('Debe ser entero')
        .min(1, 'Mínimo 1 crédito'),
});

type MateriaForm = z.input<typeof materiaSchema>;

export function MateriaEditPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const materiaId = Number(id);

    const { data: materia, isLoading, isError, error, refetch } = useQuery({
        queryKey: ['materia', materiaId],
        queryFn: () => materiasAdminService.obtenerMateria(materiaId),
        enabled: !!materiaId,
    });

    const { actualizarMateria } = useAdminMaterias();
    const [confirmarSalidaOpen, setConfirmarSalidaOpen] = useState(false);

    const form = useForm<MateriaForm>({
        resolver: zodResolver(materiaSchema),
    });
    const isDirty = form.formState.isDirty;

    useEffect(() => {
        if (materia) {
            form.reset({
                nombre: materia.nombre,
                codigo: materia.codigo,
                descripcion: materia.descripcion ?? '',
                cargaHoraria: materia.cargaHoraria,
                creditos: materia.creditos,
            });
        }
    }, [materia, form]);

    const onSubmit = (data: MateriaForm) => {
        actualizarMateria.mutate(
            {
                id: materiaId,
                data: {
                    nombre: data.nombre,
                    codigo: data.codigo,
                    descripcion: data.descripcion || undefined,
                    cargaHoraria: Number(data.cargaHoraria),
                    creditos: Number(data.creditos),
                },
            },
            { onSuccess: () => navigate(`/admin/materias/${materiaId}`) },
        );
    };

    const handleCancelar = () => {
        if (isDirty) {
            setConfirmarSalidaOpen(true);
            return;
        }
        navigate(`/admin/materias/${materiaId}`);
    };

    const confirmarSalida = () => {
        setConfirmarSalidaOpen(false);
        navigate(`/admin/materias/${materiaId}`);
    };

    if (isLoading) return <LoadingSpinner />;
    if (isError) return <PageReveal><QueryError error={error} onRetry={() => refetch()} /></PageReveal>;

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title="Editar materia"
                description={materia?.nombre}
                backTo={`/admin/materias/${materiaId}`}
                backLabel="Volver al detalle de la materia"
            />

            <RevealSection>
                <Card padding="md" className="w-full">
                    <h2 className="type-card-title mb-1">Datos generales</h2>
                    <p className="text-sm text-text-muted mb-4">Información de la materia</p>
                    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
                        <Input
                            label="Nombre"
                            autoFocus
                            autoComplete="off"
                            placeholder="Ej. Álgebra Lineal…"
                            error={form.formState.errors.nombre?.message}
                            {...form.register('nombre')}
                        />
                        <Input
                            label="Código"
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            placeholder="Ej. MAT102…"
                            error={form.formState.errors.codigo?.message}
                            {...form.register('codigo')}
                        />
                        <Input
                            label="Descripción (opcional, máx. 500 caracteres)"
                            placeholder="Breve descripción de la materia…"
                            error={form.formState.errors.descripcion?.message}
                            textarea
                            maxLength={500}
                            {...form.register('descripcion')}
                        />
                        <Input
                            label="Carga horaria"
                            type="number"
                            min={1}
                            error={form.formState.errors.cargaHoraria?.message}
                            {...form.register('cargaHoraria')}
                        />
                        <Input
                            label="Créditos"
                            type="number"
                            min={1}
                            error={form.formState.errors.creditos?.message}
                            {...form.register('creditos')}
                        />
                        <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-wrap justify-end gap-3 border-t border-hairline bg-bg-surface px-5 py-3">
                            <Button type="button" variant="ghost" onClick={handleCancelar}>
                                Cancelar
                            </Button>
                            <Button type="submit" loading={actualizarMateria.isPending}>
                                Guardar cambios
                            </Button>
                        </div>
                    </form>
                </Card>
            </RevealSection>

            <ConfirmDialog
                isOpen={confirmarSalidaOpen}
                onClose={() => setConfirmarSalidaOpen(false)}
                onConfirm={confirmarSalida}
                title="Cambios sin guardar"
                description="Tenés cambios sin guardar en la materia. Si salís ahora, se perderán."
                confirmLabel="Salir sin guardar"
                cancelLabel="Seguir editando"
                variant="danger"
            />
        </PageReveal>
    );
}