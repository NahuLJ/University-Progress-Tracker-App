import { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { materiasAdminService } from '../services/carreras.service';
import { useAdminMaterias } from '../hooks/useAdminMaterias';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { BackButton } from '../components/ui/BackButton';
import { Card } from '../components/ui/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { QueryError } from '../components/common/QueryError';

const materiaSchema = z.object({
    nombre: z.string().min(1, 'El nombre es obligatorio').max(200, 'Máximo 200 caracteres'),
    codigo: z.string().min(1, 'El código es obligatorio').max(20, 'Máximo 20 caracteres'),
    descripcion: z.string().max(500, 'Máximo 500 caracteres').optional(),
    cargaHoraria: z.coerce.number().int('Debe ser entero').min(1, 'Mínimo 1 hora'),
    creditos: z.coerce.number().int('Debe ser entero').min(1, 'Mínimo 1 crédito'),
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

    const form = useForm<MateriaForm>({
        resolver: zodResolver(materiaSchema),
    });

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

    if (isLoading) return <LoadingSpinner />;
    if (isError) return <QueryError error={error} onRetry={() => refetch()} />;

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <BackButton to={`/admin/materias/${materiaId}`} label="Volver al detalle de la materia" />
                <div>
                    <p className="text-sm text-text-muted">Admin &gt; Materias &gt; {materia?.nombre} &gt; Editar</p>
                    <h1 className="text-2xl font-bold text-text-default">Editar materia</h1>
                </div>
            </div>

            <Card padding="lg" className="mx-auto max-w-xl">
                    <h2 className="text-sm font-semibold text-text-default mb-1 border-l-2 border-accent-primary pl-3">Datos generales</h2>
                    <p className="text-sm text-text-muted mb-4 pl-3">Información de la materia</p>
                <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <Input
                        label="Nombre"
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
                    <div className="flex justify-end gap-3 pt-2">
                        <Link
                            to={`/admin/materias/${materiaId}`}
                            className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md bg-transparent text-text-muted hover:text-text-default hover:bg-bg-surface-secondary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                        >
                            Cancelar
                        </Link>
                        <Button type="submit" loading={actualizarMateria.isPending}>Guardar cambios</Button>
                    </div>
                </form>
            </Card>
        </div>
    );
}