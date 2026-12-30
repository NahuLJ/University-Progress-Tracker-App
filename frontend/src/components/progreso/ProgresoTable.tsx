import { useMemo } from 'react';
import { MateriaProgresoRow } from './MateriaProgresoRow';
import { ProgresoTableHeader } from './ProgresoTableHeader';
import { agruparProgresos } from './agruparProgresos';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { EmptyState } from '../common/EmptyState';

interface ProgresoTableProps {
    progresos: any[];
    onSave: (id: number, data: any) => void;
    isSaving: boolean;
    carreraId?: number;
    progresoMap?: Record<number, { estado: string; nota: number | null; tipoAprobacion: string | null }>;
    readOnly?: boolean;
    hayFiltros?: boolean;
    onLimpiarFiltros?: () => void;
}

export function ProgresoTable({
    progresos,
    onSave,
    isSaving,
    carreraId,
    progresoMap,
    readOnly = false,
    hayFiltros = false,
    onLimpiarFiltros,
}: ProgresoTableProps) {
    const grouped = useMemo(() => agruparProgresos(progresos), [progresos]);

    if (progresos.length === 0) {
        if (hayFiltros) {
            return (
                <EmptyState
                    iconName="search"
                    title="Sin resultados"
                    description="No hay materias que coincidan con la búsqueda o el filtro de estado aplicado."
                    action={
                        onLimpiarFiltros && (
                            <Button variant="outline" onClick={onLimpiarFiltros}>
                                Limpiar filtros
                            </Button>
                        )
                    }
                />
            );
        }
        return (
            <EmptyState
                iconName="books"
                title="No hay materias para mostrar"
                description="Cuando tu plan de estudios tenga materias, vas a verlas acá."
            />
        );
    }

    return (
        <div className="space-y-4">
            {grouped.map((anio) => (
                <Card key={anio.anio} padding="none" className="overflow-hidden">
                    <div className="border-b border-hairline bg-bg-surface-secondary px-5 py-3.5">
                        <h2 className="type-card-title">{anio.anio}° año</h2>
                    </div>
                    {anio.cuatrimestres.map((cuat) => (
                        <div key={`${anio.anio}-${cuat.cuatrimestre}`}>
                            <div className="border-b border-hairline bg-bg-surface px-5 py-3">
                                <h3 className="text-xs font-medium text-text-subtle">
                                    {cuat.cuatrimestre}° cuatrimestre
                                </h3>
                            </div>
                            <div
                                role="table"
                                aria-label={`Materias de ${anio.anio}° año, ${cuat.cuatrimestre}° cuatrimestre`}
                            >
                                <span className="sr-only">
                                    Materias de {anio.anio}° año, {cuat.cuatrimestre}° cuatrimestre
                                </span>
                                <ProgresoTableHeader />
                                <div role="rowgroup" className="space-y-2 p-3 xl:space-y-0 xl:p-0">
                                    {cuat.progresos.map((progreso) => (
                                        <MateriaProgresoRow
                                            key={progreso.progresoId}
                                            materia={progreso.materia}
                                            progreso={progreso}
                                            onSave={onSave}
                                            isSaving={isSaving}
                                            carreraId={carreraId}
                                            progresoMap={progresoMap}
                                            readOnly={readOnly}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </Card>
            ))}
        </div>
    );
}
