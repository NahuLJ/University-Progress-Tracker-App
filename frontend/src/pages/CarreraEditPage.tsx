import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { carrerasService } from '../services/carreras.service';
import { useAdminCarreras } from '../hooks/useAdminCarreras';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Card } from '../components/ui/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { QueryError } from '../components/common/QueryError';
import { CarreraEditTabs, type TabKey } from '../components/admin/CarreraEditTabs';
import { PlanEstudiosEditor } from '../components/admin/PlanEstudiosEditor';
import { CorrelativasEditor } from '../components/admin/CorrelativasEditor';
import { CreditosEditor } from '../components/admin/CreditosEditor';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';
import { ViewTransition } from '../components/motion/ViewTransition';

const carreraSchema = z.object({
    nombre: z.string().min(3, 'Mínimo 3 caracteres').max(200, 'Máximo 200 caracteres'),
    descripcion: z.string().max(500, 'Máximo 500 caracteres').optional(),
    duracionAnios: z.coerce
        .number({ error: 'Ingresá una duración válida' })
        .min(1, 'Mínimo 1 año')
        .max(10, 'Máximo 10 años')
        .refine((v) => Number.isInteger(v * 2), 'La duración debe ser múltiplo de 0.5'),
});

type CarreraForm = z.input<typeof carreraSchema>;

export function CarreraEditPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const carreraId = Number(id);

    const TAB_KEY = 'carrera-edit-tab';
    const guardarTab = (key: TabKey) => {
        localStorage.setItem(TAB_KEY, key);
        setTab(key);
    };
    const [tab, setTab] = useState<TabKey>(() => {
        const guardado = localStorage.getItem(TAB_KEY);
        return guardado === 'datos' || guardado === 'plan' || guardado === 'correlativas' || guardado === 'creditos'
            ? guardado
            : 'datos';
    });

    const { data: carrera, isLoading, isError, error, refetch } = useQuery({
        queryKey: ['carrera', carreraId],
        queryFn: () => carrerasService.obtenerCarrera(carreraId),
        enabled: !!carreraId,
    });

    const { actualizarCarrera } = useAdminCarreras();
    const [confirmarSalidaOpen, setConfirmarSalidaOpen] = useState(false);

    const form = useForm<CarreraForm>({
        resolver: zodResolver(carreraSchema),
    });
    const isDirty = form.formState.isDirty;

    useEffect(() => {
        if (carrera) {
            form.reset({
                nombre: carrera.nombre,
                descripcion: carrera.descripcion ?? '',
                duracionAnios: carrera.duracionAnios,
            });
        }
    }, [carrera, form]);

    const onSubmit = (data: CarreraForm) => {
        actualizarCarrera.mutate(
            { id: carreraId, data: { nombre: data.nombre, descripcion: data.descripcion || undefined, duracionAnios: Number(data.duracionAnios) } },
            { onSuccess: () => navigate('/admin') },
        );
    };

    const handleCancelar = () => {
        if (isDirty) {
            setConfirmarSalidaOpen(true);
            return;
        }
        navigate('/admin');
    };

    const confirmarSalida = () => {
        setConfirmarSalidaOpen(false);
        navigate('/admin');
    };

    if (isLoading) return <LoadingSpinner />;
    if (isError) return <PageReveal><QueryError error={error} onRetry={() => refetch()} /></PageReveal>;

    return (
        <PageReveal className="space-y-4">
            <PageHeader
                title="Editar carrera"
                description={carrera?.nombre}
                backTo="/admin"
                backLabel="Volver a administración"
            />

            <CarreraEditTabs active={tab} onChange={guardarTab} />

            <RevealSection>
                <ViewTransition viewKey={tab} order={['datos', 'plan', 'correlativas', 'creditos']} className="min-w-0">
                {tab === 'datos' && (
                    <Card padding="md" className="w-full">
                        <h2 className="type-card-title mb-1">Datos generales</h2>
                        <p className="text-sm text-text-muted mb-4">Información de la carrera</p>
                        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
                            <Input
                                label="Nombre"
                                autoFocus
                                placeholder="Ej. Ingeniería en Informática…"
                                error={form.formState.errors.nombre?.message}
                                {...form.register('nombre')}
                            />
                            <Input
                                label="Descripción (opcional, máx. 500 caracteres)"
                                placeholder="Breve descripción de la carrera…"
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
                            <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-wrap justify-end gap-3 border-t border-hairline bg-bg-surface px-5 py-3">
                                <Button type="button" variant="ghost" onClick={handleCancelar}>
                                    Cancelar
                                </Button>
                                <Button type="submit" loading={actualizarCarrera.isPending}>
                                    Guardar cambios
                                </Button>
                            </div>
                        </form>
                    </Card>
                )}

                {tab === 'plan' && (
                    <Card padding="none">
                        <div className="border-b border-hairline px-5 py-4">
                            <h2 className="type-card-title">Plan de estudios</h2>
                            <p className="mt-1 text-sm text-text-muted">Materias y orden de cursado</p>
                        </div>
                        <div className="p-5">
                            <PlanEstudiosEditor carreraId={carreraId} />
                        </div>
                    </Card>
                )}

                {tab === 'correlativas' && (
                    <Card padding="none">
                        <div className="border-b border-hairline px-5 py-4">
                            <h2 className="type-card-title">Correlativas</h2>
                            <p className="mt-1 text-sm text-text-muted">Requisitos y dependencias entre materias</p>
                        </div>
                        <div className="p-5">
                            <CorrelativasEditor carreraId={carreraId} />
                        </div>
                    </Card>
                )}

                {tab === 'creditos' && <CreditosEditor carreraId={carreraId} />}
                </ViewTransition>
            </RevealSection>

            <ConfirmDialog
                isOpen={confirmarSalidaOpen}
                onClose={() => setConfirmarSalidaOpen(false)}
                onConfirm={confirmarSalida}
                title="Cambios sin guardar"
                description="Tenés cambios sin guardar en la carrera. Si salís ahora, se perderán."
                confirmLabel="Salir sin guardar"
                cancelLabel="Seguir editando"
                variant="danger"
            />
        </PageReveal>
    );
}