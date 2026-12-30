import { useEffect, useMemo, useRef, useState } from 'react';
import { MateriaProgresoRow } from './MateriaProgresoRow';
import { ProgresoTableHeader } from './ProgresoTableHeader';
import { agruparProgresos } from './agruparProgresos';
import { Accordion } from '../ui/Accordion';
import { Button } from '../ui/Button';
import { EmptyState } from '../common/EmptyState';

interface ProgresoTreeProps {
    progresos: any[];
    onSave: (id: number, data: any) => void;
    isSaving: boolean;
    carreraId?: number;
    progresoMap?: Record<number, { estado: string; nota: number | null; tipoAprobacion: string | null }>;
    expandirSignal?: number;
    contraerSignal?: number;
    readOnly?: boolean;
    hayFiltros?: boolean;
    onLimpiarFiltros?: () => void;
}

export function ProgresoTree({
    progresos,
    onSave,
    isSaving,
    carreraId,
    progresoMap,
    expandirSignal = 0,
    contraerSignal = 0,
    readOnly = false,
    hayFiltros = false,
    onLimpiarFiltros,
}: ProgresoTreeProps) {
    const grouped = useMemo(() => agruparProgresos(progresos), [progresos]);

    const cuatKey = (anio: number, cuatrimestre: number) => `${anio}-${cuatrimestre}`;

    const [aniosOpen, setAniosOpen] = useState<Record<number, boolean>>({});
    const [cuatrimestresOpen, setCuatrimestresOpen] = useState<Record<string, boolean>>({});
    const groupedRef = useRef(grouped);

    useEffect(() => {
        groupedRef.current = grouped;
    }, [grouped]);

    useEffect(() => {
        if (expandirSignal > 0) {
            const newAnios: Record<number, boolean> = {};
            const newCuatrimestres: Record<string, boolean> = {};
            groupedRef.current.forEach((anio) => {
                newAnios[anio.anio] = true;
                anio.cuatrimestres.forEach((cuat) => {
                    newCuatrimestres[cuatKey(anio.anio, cuat.cuatrimestre)] = true;
                });
            });
            setAniosOpen(newAnios);
            setCuatrimestresOpen(newCuatrimestres);
        }
    }, [expandirSignal]);

    useEffect(() => {
        if (contraerSignal > 0) {
            const newAnios: Record<number, boolean> = {};
            const newCuatrimestres: Record<string, boolean> = {};
            groupedRef.current.forEach((anio) => {
                newAnios[anio.anio] = false;
                anio.cuatrimestres.forEach((cuat) => {
                    newCuatrimestres[cuatKey(anio.anio, cuat.cuatrimestre)] = false;
                });
            });
            setAniosOpen(newAnios);
            setCuatrimestresOpen(newCuatrimestres);
        }
    }, [contraerSignal]);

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
                <Accordion
                    key={anio.anio}
                    title={`${anio.anio}° año`}
                    open={aniosOpen[anio.anio] ?? true}
                    onOpenChange={(open) => setAniosOpen((prev) => ({ ...prev, [anio.anio]: open }))}
                >
                    <div className="space-y-3">
                        {anio.cuatrimestres.map((cuat) => (
                            <Accordion
                                key={cuatKey(anio.anio, cuat.cuatrimestre)}
                                title={`${cuat.cuatrimestre}° cuatrimestre`}
                                open={cuatrimestresOpen[cuatKey(anio.anio, cuat.cuatrimestre)] ?? false}
                                onOpenChange={(open) =>
                                    setCuatrimestresOpen((prev) => ({
                                        ...prev,
                                        [cuatKey(anio.anio, cuat.cuatrimestre)]: open,
                                    }))
                                }
                            >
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
                            </Accordion>
                        ))}
                    </div>
                </Accordion>
            ))}
        </div>
    );
}
