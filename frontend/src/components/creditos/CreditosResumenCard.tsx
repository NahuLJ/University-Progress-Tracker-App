import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Icon } from '../ui/Icon';
import { ProgressBar } from '../ui/ProgressBar';
import type { CreditosProgreso } from '../../types/creditos.types';

export function CreditosResumenCard({ data }: { data: CreditosProgreso }) {
    return (
        <Card padding="lg">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-8">
                <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="label">Créditos obtenidos</p>
                        {data.completado && <Badge variant="success">Sistema completo</Badge>}
                    </div>
                    <p className="mt-1.5 font-mono text-4xl font-semibold leading-none text-text-default tabular-nums">
                        {data.creditosObtenidos}
                        <span className="text-xl text-text-muted">/{data.totalRequerido}</span>
                    </p>
                    <ProgressBar
                        value={data.progresoPorcentaje}
                        color={data.completado ? 'success' : 'primary'}
                        className="mt-4"
                        ariaLabel="Progreso de créditos"
                    />
                    <p className="mt-2 text-sm text-text-muted">
                        {data.completado
                            ? 'Completaste todos los créditos requeridos.'
                            : data.creditosFaltantes === 1
                              ? 'Falta 1 crédito para completar el sistema.'
                              : `Faltan ${data.creditosFaltantes} créditos para completar el sistema.`}
                    </p>
                </div>

                {data.categorias.length > 0 && (
                    <div className="lg:border-l lg:border-hairline lg:pl-8">
                        <p className="label">Progreso por categoría</p>
                        <ul className="mt-2 divide-y divide-hairline">
                            {data.categorias.map((categoria) => (
                                <li
                                    key={categoria.categoriaCreditoId}
                                    className="flex items-center justify-between gap-3 py-2"
                                >
                                    <span className="flex min-w-0 items-center gap-2 text-sm text-text-subtle">
                                        {categoria.cumplida ? (
                                            <Icon
                                                name="check"
                                                className="h-4 w-4 shrink-0 text-status-success"
                                            />
                                        ) : (
                                            <span
                                                aria-hidden="true"
                                                className="h-2 w-2 shrink-0 rounded-full bg-status-neutral"
                                            />
                                        )}
                                        <span className="truncate">{categoria.nombre}</span>
                                        <span className="sr-only">
                                            {categoria.cumplida ? 'cumplida' : 'pendiente'}
                                        </span>
                                    </span>
                                    <span className="shrink-0 font-mono text-xs text-text-muted tabular-nums">
                                        {categoria.obtenidos}/{categoria.minimo} créd.
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </Card>
    );
}
