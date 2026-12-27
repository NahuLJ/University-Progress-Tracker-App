import { Link } from 'react-router-dom';
import { Accordion } from '../ui/Accordion';
import { Badge } from '../ui/Badge';
import { ProgressBar } from '../ui/ProgressBar';
import type { CarreraCreditosConfig } from '../../types/creditos.types';

interface Props {
    config: CarreraCreditosConfig;
}

export function SistemaCreditosCard({ config }: Props) {
    const porcentaje = config.progresoPorcentaje;

    return (
        <Accordion
            title={`Sistema de créditos · ${config.creditosObtenidos}/${config.totalCreditos} créditos`}
        >
            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="label">Total requerido</p>
                        <p className="mt-1 font-mono text-xl font-semibold leading-none text-text-default tabular-nums">
                            {config.totalCreditos} créditos
                        </p>
                    </div>
                    <div>
                        <p className="label">Obtenidos</p>
                        <p className="mt-1 font-mono text-xl font-semibold leading-none text-text-default tabular-nums">
                            {config.creditosObtenidos}
                            <span className="text-sm text-text-muted">/{config.totalCreditos}</span>
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {config.completado && <Badge variant="success">Completo</Badge>}
                        <span className="font-mono text-sm text-text-subtle tabular-nums">
                            {porcentaje}%
                        </span>
                    </div>
                </div>

                <ProgressBar
                    value={porcentaje}
                    color={config.completado ? 'success' : 'primary'}
                    ariaLabel="Progreso del sistema de créditos"
                />

                {config.categorias.length > 0 && (
                    <div>
                        <p className="label mb-2">Progreso por categoría</p>
                        <div className="space-y-3">
                            {config.categorias.map((categoria) => {
                                const pct =
                                    categoria.minimoCreditos > 0
                                        ? (categoria.obtenidos / categoria.minimoCreditos) * 100
                                        : 0;
                                return (
                                    <div key={categoria.carreraCategoriaCreditoId}>
                                        <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                            <span className="text-sm text-text-default">
                                                {categoria.nombre}
                                            </span>
                                            <span className="flex items-center gap-2 font-mono text-xs text-text-subtle tabular-nums">
                                                {categoria.obtenidos}/{categoria.minimoCreditos}{' '}
                                                créd.
                                                {categoria.cumplida && (
                                                    <Badge variant="success" size="sm">
                                                        Cumplida
                                                    </Badge>
                                                )}
                                            </span>
                                        </div>
                                        <ProgressBar
                                            value={pct}
                                            color={categoria.cumplida ? 'success' : 'primary'}
                                            ariaLabel={`Progreso de ${categoria.nombre}`}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                <Link
                    to="/creditos"
                    className="inline-flex text-sm font-medium text-accent-text underline-offset-2 hover:underline"
                >
                    Ver mis créditos por actividades
                </Link>
            </div>
        </Accordion>
    );
}
