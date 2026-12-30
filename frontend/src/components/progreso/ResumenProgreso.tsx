import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProgressBar } from '../ui/ProgressBar';
import { SegmentedControl } from '../ui/SegmentedControl';

const ESTADOS_VALIDOS = ['Pendiente', 'En Proceso', 'Completada'];

interface ResumenProgresoProps {
    totales: { completadas: number; enProceso: number; pendientes: number };
    filtroEstado: string;
    setFiltroEstado: (estado: string) => void;
    /** Oculta el filtro cuando la vista activa no lo aplica (por ejemplo, correlativas). */
    mostrarFiltro?: boolean;
}

export function ResumenProgreso({
    totales,
    filtroEstado,
    setFiltroEstado,
    mostrarFiltro = true,
}: ResumenProgresoProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const estadoParam = searchParams.get('estado');
    const estadoUrl = estadoParam && ESTADOS_VALIDOS.includes(estadoParam) ? estadoParam : 'todas';
    const estadoUrlRef = useRef<string | null>(null);

    useEffect(() => {
        if (estadoUrlRef.current === estadoUrl) return;
        estadoUrlRef.current = estadoUrl;
        if (estadoUrl !== filtroEstado) setFiltroEstado(estadoUrl);
    }, [estadoUrl, filtroEstado, setFiltroEstado]);

    const handleChange = (estado: string) => {
        setFiltroEstado(estado);
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (estado === 'todas') next.delete('estado');
            else next.set('estado', estado);
            return next;
        });
    };

    const total = totales.completadas + totales.enProceso + totales.pendientes;
    const porcentaje = total > 0 ? Math.round((totales.completadas / total) * 100) : 0;

    const opciones = [
        { value: 'todas', label: `Todas ${total}` },
        { value: 'Completada', label: `Completadas ${totales.completadas}` },
        { value: 'En Proceso', label: `En curso ${totales.enProceso}` },
        { value: 'Pendiente', label: `Pendientes ${totales.pendientes}` },
    ];

    return (
        <section
            aria-label="Resumen y filtro de materias"
            className="flex flex-col gap-4 rounded-card border border-hairline bg-bg-surface p-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
        >
            <div className="min-w-0 lg:max-w-md lg:flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h2 className="type-card-title">Avance del plan</h2>
                    <p className="font-mono text-xs text-text-muted tabular-nums">
                        {totales.completadas}/{total} materias · {porcentaje}%
                    </p>
                </div>
                <ProgressBar
                    value={porcentaje}
                    className="mt-2"
                    ariaLabel="Avance general del plan"
                />
            </div>

            {mostrarFiltro && (
                <div className="min-w-0 max-w-full lg:flex lg:justify-end">
                    <SegmentedControl
                        ariaLabel="Filtrar materias por estado"
                        value={filtroEstado}
                        onChange={handleChange}
                        options={opciones}
                        className="max-w-full"
                    />
                </div>
            )}
        </section>
    );
}
