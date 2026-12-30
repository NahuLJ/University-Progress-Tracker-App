import { Icon } from '../ui/Icon';
import { StatusBadge, StatusDot } from '../ui/StatusBadge';
import { cn } from '../../utils/cn';
import { etiquetaEstadoMateria } from '../../utils/estadoMateria';
import type { NodoMapa, NodoPosicionado } from '../../types/correlativas.types';

interface NodoMateriaMapaProps {
    nodo: NodoPosicionado;
    resaltado?: boolean;
    enfocado?: boolean;
    mostrarNota?: boolean;
    onClick: () => void;
    onHover: (materiaId: number | null) => void;
    onFocus?: (nodo: NodoMapa) => void;
    onEditarProgreso?: (nodo: NodoMapa) => void;
}

function claseVariante(estado: NodoMapa['estado']): string {
    if (estado === 'Completada') return 'mapa-nodo--completada';
    if (estado === 'CompletadaEnPeriodo') return 'mapa-nodo--completada-periodo';
    if (estado === 'En Proceso') return 'mapa-nodo--proceso';
    return 'mapa-nodo--pendiente';
}

function claseNota(nota: number): string {
    if (nota >= 9) return 'nota-chip nota-alta';
    if (nota >= 7) return 'nota-chip nota-media';
    return 'nota-chip nota-baja';
}

export function NodoMateriaMapa({
    nodo,
    resaltado = false,
    enfocado = false,
    mostrarNota = false,
    onClick,
    onHover,
    onFocus,
    onEditarProgreso,
}: NodoMateriaMapaProps) {
    const claseEstado = claseVariante(nodo.estado);
    const textoEstado = etiquetaEstadoMateria(
        nodo.estado,
        nodo.periodoCompletado,
    );
    const reservaDerecha =
        onFocus && onEditarProgreso
            ? 'pr-16'
            : onFocus || onEditarProgreso
              ? 'pr-9'
              : '';

    return (
        <div
            data-mapa-nodo={nodo.materiaId}
            className={cn('absolute', resaltado && 'z-10')}
            style={{
                left: nodo.x,
                top: nodo.y,
                width: nodo.width,
            }}
            onMouseEnter={() => onHover(nodo.materiaId)}
            onMouseLeave={() => onHover(null)}
        >
            <button
                type="button"
                onClick={onClick}
                aria-label={`${nodo.nombre}, ${textoEstado}, ${nodo.anio}° año, ${nodo.cuatrimestre}° cuatrimestre`}
                className={cn(
                    'mapa-nodo min-h-[104px] w-full',
                    claseEstado,
                    enfocado && 'ring-2 ring-accent-text',
                    !enfocado && resaltado && 'ring-2 ring-accent-text/60',
                )}
            >
                <div
                    className={cn(
                        'flex items-start justify-between gap-2',
                        reservaDerecha,
                    )}
                >
                    <span className="codigo-chip">{nodo.codigo}</span>
                    <StatusDot estado={nodo.estado} />
                </div>

                <p
                    className="mt-1.5 break-words text-sm font-medium leading-snug text-text-default"
                    title={nodo.nombre}
                >
                    {nodo.nombre}
                </p>

                {nodo.estado === 'CompletadaEnPeriodo' &&
                    nodo.periodoCompletado && (
                        <StatusBadge
                            estado="CompletadaEnPeriodo"
                            className="mt-2 self-start whitespace-nowrap"
                        >
                            {textoEstado}
                        </StatusBadge>
                    )}

                <div className="mt-auto flex items-center justify-between gap-2 pt-2 font-mono text-xs text-text-muted">
                    <span className="shrink-0">
                        {nodo.anio}° · {nodo.cuatrimestre}°C
                    </span>
                    <span className="flex items-center gap-2">
                        {mostrarNota &&
                            nodo.estado === 'Completada' &&
                            nodo.nota != null && (
                                <span className={claseNota(nodo.nota)}>{nodo.nota}</span>
                            )}
                        <span>{nodo.creditos} cr.</span>
                    </span>
                </div>
            </button>

            <div className="absolute right-2 top-2 z-20 flex items-center gap-1">
                {onFocus && (
                    <button
                        type="button"
                        title={
                            enfocado
                                ? 'Quitar focus'
                                : `Enfocar materias relacionadas con ${nodo.nombre}`
                        }
                        aria-label={
                            enfocado
                                ? `Quitar focus de ${nodo.nombre}`
                                : `Enfocar materias relacionadas con ${nodo.nombre}`
                        }
                        aria-pressed={enfocado}
                        onClick={(event) => {
                            event.stopPropagation();
                            onFocus(nodo);
                        }}
                        className={cn(
                            "relative inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text after:absolute after:-inset-2 after:content-['']",
                            enfocado
                                ? 'border-accent-primary bg-accent-primary/20 text-accent-text'
                                : 'border-hairline bg-bg-surface-secondary text-text-default hover:border-text-muted/40',
                        )}
                    >
                        <Icon name="focus" className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </button>
                )}

                {onEditarProgreso && (
                    <button
                        type="button"
                        title="Editar progreso"
                        aria-label={`Editar progreso de ${nodo.nombre}`}
                        onClick={(event) => {
                            event.stopPropagation();
                            onEditarProgreso(nodo);
                        }}
                        className="relative inline-flex h-7 w-7 items-center justify-center rounded-control text-text-muted transition-colors after:absolute after:-inset-2 after:content-['']
                            hover:bg-bg-surface-secondary hover:text-text-default
                            focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                    >
                        <Icon name="edit" className="h-3.5 w-3.5" />
                    </button>
                )}
            </div>
        </div>
    );
}
