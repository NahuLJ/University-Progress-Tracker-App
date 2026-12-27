import { Card } from '../ui/Card';
import {
    PieChart,
    Pie,
    Cell,
    Sector,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import type { CSSProperties } from 'react';
import { ChartTooltip } from './ChartTooltip';
import { useTooltipPosition, type TooltipPosition } from '../../hooks/useTooltipPosition';
import { usePieTooltip } from '../../hooks/usePieTooltip';
import {
    CHART_ANIMATION_DURATION,
    useChartAnimation,
} from '../../hooks/useChartAnimation';
import { formatearPromedio } from '../../utils/formato';
import type {
    NotasDistribucion,
    ProgresoPorAnio,
} from '../../types/estadisticas.types';

type EstadoMateria = 'Completada' | 'En Proceso' | 'Pendiente';

const COLORES: Record<EstadoMateria, string> = {
    Completada: '#34D399', // status-success
    'En Proceso': '#FBBF24', // status-warning
    Pendiente: '#8B97A8', // status-neutral
};

const AXIS_TICK = {
    fill: '#8492A6',
    fontSize: 12,
    fontFamily: 'IBM Plex Mono, monospace',
} as const;

const BAR_ACTIVE_STYLE = { stroke: '#0B0E14', strokeWidth: 2 };

const COLORES_NOTA: Record<string, string> = {
    '4-5': '#8B97A8', // status-neutral
    '6': '#FBBF24', // status-warning
    '7': '#38BDF8', // status-celeste
    '8': '#A5B4FC', // accent-text
    '9': '#34D399', // status-success
    '10': '#34D399', // status-success
};

const ANIMATION_DURATION = CHART_ANIMATION_DURATION;

function tooltipContent(pos: TooltipPosition | null) {
    return (props: any) => <ChartTooltip {...props} x={pos?.x} y={pos?.y} />;
}

function tooltipWrapperStyle(pos: TooltipPosition | null): CSSProperties | undefined {
    return pos
        ? { position: 'fixed', left: 0, top: 0, transform: 'none', pointerEvents: 'none' }
        : undefined;
}

function ChartEmpty({ message }: { message: string }) {
    return (
        <div className="flex h-[200px] items-center justify-center text-text-muted">
            {message}
        </div>
    );
}

function ChartDataTable({
    caption,
    columns,
    rows,
}: {
    caption: string;
    columns: string[];
    rows: Array<Array<string | number>>;
}) {
    return (
        <table className="sr-only">
            <caption>{caption}</caption>
            <thead>
                <tr>
                    {columns.map((column) => (
                        <th key={column} scope="col">
                            {column}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                        {row.map((cell, cellIndex) =>
                            cellIndex === 0 ? (
                                <th key={cellIndex} scope="row">
                                    {cell}
                                </th>
                            ) : (
                                <td key={cellIndex}>{cell}</td>
                            ),
                        )}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function ActivePieSlice(props: any) {
    const {
        cx,
        cy,
        innerRadius,
        outerRadius,
        startAngle,
        endAngle,
        fill,
    } = props;

    return (
        <Sector
            cx={cx}
            cy={cy}
            innerRadius={innerRadius}
            outerRadius={outerRadius + 3}
            startAngle={startAngle}
            endAngle={endAngle}
            fill={fill}
            stroke="#0B0E14"
            strokeWidth={2}
        />
    );
}

interface ChartProps {
    animacionKey?: string | number;
}

export function MateriasPorEstadoChart({
    data,
    animacionKey = 'default',
}: {
    data: Array<{ estado: EstadoMateria; cantidad: number }>;
} & ChartProps) {
    const { containerRef, hovered, onMouseMove, onMouseLeave } = usePieTooltip(data, 44, 72);
    const animar = useChartAnimation(`estado-${animacionKey}`);

    if (!data || data.length === 0) {
        return (
            <Card title="Distribución de materias" subtitle="Materias según su estado de avance">
                <ChartEmpty message="Sin datos de distribución" />
            </Card>
        );
    }

    const total = data.reduce((s, d) => s + d.cantidad, 0);

    return (
        <Card title="Distribución de materias" subtitle="Materias según su estado de avance">
            <div
                ref={containerRef}
                onMouseMove={onMouseMove}
                onMouseLeave={onMouseLeave}
                aria-hidden="true"
            >
                <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="cantidad"
                            nameKey="estado"
                            innerRadius={44}
                            outerRadius={72}
                            paddingAngle={2}
                            stroke="#0B0E14"
                            activeShape={<ActivePieSlice />}
                            isAnimationActive={animar}
                            animationBegin={0}
                            animationDuration={ANIMATION_DURATION}
                            animationEasing="ease-out"
                        >
                            {data.map((d) => (
                                <Cell key={d.estado} fill={COLORES[d.estado]} />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                {hovered && data[hovered.index] && (
                    <ChartTooltip
                        active
                        x={hovered.pos.x}
                        y={hovered.pos.y}
                        payload={[
                            {
                                name: data[hovered.index].estado,
                                value: data[hovered.index].cantidad,
                                color: COLORES[data[hovered.index].estado],
                            },
                        ]}
                    />
                )}
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
                {data.map((d) => (
                    <div key={d.estado} className="flex items-center gap-1.5">
                        <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: COLORES[d.estado] }}
                            aria-hidden="true"
                        />
                        <span className="text-xs text-text-subtle">{d.estado}</span>
                        <span className="font-mono text-xs tabular-nums text-text-muted">
                            {d.cantidad} ({total > 0 ? Math.round((d.cantidad / total) * 100) : 0}%)
                        </span>
                    </div>
                ))}
            </div>
            <ChartDataTable
                caption="Distribución de materias por estado"
                columns={['Estado', 'Cantidad', 'Porcentaje']}
                rows={data.map((d) => [
                    d.estado,
                    d.cantidad,
                    `${total > 0 ? Math.round((d.cantidad / total) * 100) : 0}%`,
                ])}
            />
        </Card>
    );
}

export function NotasDistribucionChart({
    data,
    animacionKey = 'default',
}: {
    data: NotasDistribucion | undefined;
} & ChartProps) {
    const { pos, onMouseMove, onMouseLeave } = useTooltipPosition();
    const animar = useChartAnimation(`notas-${animacionKey}`);

    return (
        <Card title="Distribución de notas" subtitle="Notas de materias aprobadas">
            {!data || data.rangos.length === 0 || data.materiasConNota === 0 ? (
                <ChartEmpty message="Sin notas registradas" />
            ) : (
                <div onMouseMove={onMouseMove} onMouseLeave={onMouseLeave} aria-hidden="true">
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={data.rangos} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid stroke="rgba(180,190,204,0.10)" vertical={false} />
                            <XAxis dataKey="rango" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                            <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                            <Tooltip
                                content={tooltipContent(pos)}
                                wrapperStyle={tooltipWrapperStyle(pos)}
                                cursor={{ fill: 'rgba(180,190,204,0.06)' }}
                            />
                            <Bar
                                dataKey="cantidad"
                                name="Materias"
                                activeBar={BAR_ACTIVE_STYLE}
                                radius={[4, 4, 0, 0]}
                                isAnimationActive={animar}
                                animationBegin={0}
                                animationDuration={ANIMATION_DURATION}
                                animationEasing="ease-out"
                            >
                                {data.rangos.map((r) => (
                                    <Cell
                                        key={r.rango}
                                        fill={COLORES_NOTA[r.rango] ?? '#A5B4FC'}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs text-text-muted">
                        <span>
                            Promedio general:{' '}
                            <span className="font-mono text-accent-text">
                                {formatearPromedio(data.promedioGeneral)}
                            </span>
                        </span>
                        <span>
                            Materias con nota:{' '}
                            <span className="font-mono text-accent-text">
                                {data.materiasConNota}
                            </span>
                        </span>
                    </div>
                </div>
            )}
            {data && data.rangos.length > 0 && data.materiasConNota > 0 && (
                <ChartDataTable
                    caption="Distribución de notas de materias aprobadas"
                    columns={['Rango de nota', 'Cantidad de materias']}
                    rows={data.rangos.map((r) => [r.rango, r.cantidad])}
                />
            )}
        </Card>
    );
}

export function ProgresoPorAnioChart({
    data,
    animacionKey = 'default',
    embedded = false,
}: {
    data: ProgresoPorAnio[];
    embedded?: boolean;
} & ChartProps) {
    const { pos, onMouseMove, onMouseLeave } = useTooltipPosition();
    const animar = useChartAnimation(`anio-${animacionKey}`);

    const anioTick = ({ x, y, payload }: any) => {
        const totalDelAnio = data.find((d) => d.anio === payload.value);
        return (
            <g transform={`translate(${x},${y})`}>
                <text
                    x={0}
                    y={0}
                    dy={14}
                    textAnchor="middle"
                    fill="#8492A6"
                    fontSize={12}
                    fontFamily="IBM Plex Mono, monospace"
                >
                    {payload.value}
                </text>
                {totalDelAnio && (
                    <text
                        x={0}
                        y={0}
                        dy={29}
                        textAnchor="middle"
                        fill="#8492A6"
                        fontSize={12}
                        fontFamily="IBM Plex Mono, monospace"
                    >
                        {totalDelAnio.completadas + totalDelAnio.enProceso + totalDelAnio.pendientes} materias
                    </text>
                )}
            </g>
        );
    };

    const body = (
        <>
            {!data || data.length === 0 ? (
                <ChartEmpty message="Sin datos de progreso por año" />
            ) : (
                <div onMouseMove={onMouseMove} onMouseLeave={onMouseLeave} aria-hidden="true">
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid stroke="rgba(180,190,204,0.10)" vertical={false} />
                            <XAxis
                                dataKey="anio"
                                tick={anioTick}
                                axisLine={false}
                                tickLine={false}
                                interval={0}
                                height={44}
                            />
                            <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                            <Tooltip
                                content={tooltipContent(pos)}
                                wrapperStyle={tooltipWrapperStyle(pos)}
                                cursor={{ fill: 'rgba(180,190,204,0.06)' }}
                            />
                            <Bar
                                dataKey="completadas"
                                name="Completadas"
                                fill="#34D399"
                                activeBar={BAR_ACTIVE_STYLE}
                                radius={[3, 3, 0, 0]}
                                isAnimationActive={animar}
                                animationBegin={0}
                                animationDuration={ANIMATION_DURATION}
                                animationEasing="ease-out"
                            />
                            <Bar
                                dataKey="enProceso"
                                name="En curso"
                                fill="#FBBF24"
                                activeBar={BAR_ACTIVE_STYLE}
                                radius={[3, 3, 0, 0]}
                                isAnimationActive={animar}
                                animationBegin={0}
                                animationDuration={ANIMATION_DURATION}
                                animationEasing="ease-out"
                            />
                            <Bar
                                dataKey="pendientes"
                                name="Pendientes"
                                fill="#8B97A8"
                                activeBar={BAR_ACTIVE_STYLE}
                                radius={[3, 3, 0, 0]}
                                isAnimationActive={animar}
                                animationBegin={0}
                                animationDuration={ANIMATION_DURATION}
                                animationEasing="ease-out"
                            />
                        </BarChart>
                    </ResponsiveContainer>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-text-muted">
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-status-success" aria-hidden="true" />
                            Completadas
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-status-warning" aria-hidden="true" />
                            En curso
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-status-neutral" aria-hidden="true" />
                            Pendientes
                        </span>
                    </div>
                </div>
            )}
            {data && data.length > 0 && (
                <ChartDataTable
                    caption="Avance por año del plan"
                    columns={['Año', 'Completadas', 'En curso', 'Pendientes']}
                    rows={data.map((d) => [d.anio, d.completadas, d.enProceso, d.pendientes])}
                />
            )}
        </>
    );

    if (embedded) return body;

    return (
        <Card title="Avance por año" subtitle="Materias del plan por año y estado">
            {body}
        </Card>
    );
}

const SKELETON_BLOCK = 'bg-bg-surface-secondary rounded motion-safe:animate-pulse';

export function EstadisticasSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <div className={`h-8 w-56 ${SKELETON_BLOCK}`} />
                <div className={`h-4 w-80 max-w-full ${SKELETON_BLOCK}`} />
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <div className="space-y-3">
                        <div className={`h-3 w-24 ${SKELETON_BLOCK}`} />
                        <div className={`h-6 w-48 ${SKELETON_BLOCK}`} />
                        <div className={`h-10 w-20 ${SKELETON_BLOCK}`} />
                        <div className={`h-4 w-full max-w-sm ${SKELETON_BLOCK}`} />
                        <div className="flex gap-2 pt-2">
                            <div className={`h-10 w-36 ${SKELETON_BLOCK}`} />
                            <div className={`h-10 w-36 ${SKELETON_BLOCK}`} />
                        </div>
                    </div>
                </Card>
                <Card>
                    <div className="space-y-3">
                        <div className={`h-3 w-20 ${SKELETON_BLOCK}`} />
                        <div className={`h-10 w-28 ${SKELETON_BLOCK}`} />
                        <div className={`h-1.5 w-full ${SKELETON_BLOCK}`} />
                        <div className={`h-4 w-36 ${SKELETON_BLOCK}`} />
                    </div>
                </Card>
            </div>

            <div className="rounded-card border border-hairline bg-bg-surface p-5">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="space-y-2">
                            <div className={`h-3 w-24 ${SKELETON_BLOCK}`} />
                            <div className={`h-6 w-16 ${SKELETON_BLOCK}`} />
                        </div>
                    ))}
                </div>
            </div>

            <Card title="Avance por año">
                <div className={`h-56 w-full ${SKELETON_BLOCK}`} />
            </Card>
        </div>
    );
}

