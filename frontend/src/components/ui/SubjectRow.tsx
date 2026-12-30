import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';
import { cn } from '../../utils/cn';

export interface SubjectRowProps {
    orden?: number;
    codigo: string;
    nombre: string;
    creditos: number;
    estado: string;
    nota?: number | null;
    tipoAprobacion?: string | null;
    readOnly?: boolean;
    onDetalle?: () => void;
    onEditar?: () => void;
    onReiniciar?: () => void;
    /** `card` fuerza la ficha apilada (por ejemplo, en una vista previa). */
    variant?: 'responsive' | 'card';
    className?: string;
}

export const SUBJECT_ROW_COLUMNS =
    'xl:grid-cols-[2rem_4.75rem_minmax(0,1fr)_3.75rem_8rem_3.25rem_6rem_8.25rem]';

export const SUBJECT_ROW_GAP = 'gap-x-5';

function notaClass(nota: number) {
    if (nota >= 9) return 'nota-chip nota-alta';
    if (nota >= 7) return 'nota-chip nota-media';
    return 'nota-chip nota-baja';
}

function NotaValor({ estado, nota }: { estado: string; nota?: number | null }) {
    if (estado !== 'Completada' || nota == null) {
        return <span className="text-text-muted">—</span>;
    }
    return <span className={notaClass(nota)}>{nota}</span>;
}

function TipoValor({
    estado,
    tipoAprobacion,
}: {
    estado: string;
    tipoAprobacion?: string | null;
}) {
    if (estado !== 'Completada' || !tipoAprobacion) {
        return <span className="text-text-muted">—</span>;
    }
    return (
        <span className={tipoAprobacion === 'Promocion' ? 'tipo-chip-promo' : 'tipo-chip-final'}>
            {tipoAprobacion === 'Promocion' ? 'Promoción' : 'Final'}
        </span>
    );
}

const ICON_BUTTON_BASE =
    'inline-flex shrink-0 items-center justify-center rounded-control transition-colors ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 ' +
    'focus-visible:ring-offset-bg-surface disabled:opacity-40 disabled:cursor-not-allowed';

const ICON_BUTTON_DESKTOP = ICON_BUTTON_BASE + ' h-11 w-11 sm:h-10 sm:w-10';
const ICON_BUTTON_FICHA = ICON_BUTTON_BASE + ' h-11 w-11';

const EDIT_TONE = 'text-accent-text hover:bg-accent-primary/10 hover:text-accent-text';
const RESET_TONE = 'text-text-muted hover:bg-status-danger/10 hover:text-status-danger';
const DETAIL_TONE =
    'text-text-subtle hover:bg-bg-surface-secondary hover:text-text-default';

export function SubjectRow({
    orden,
    codigo,
    nombre,
    creditos,
    estado,
    nota,
    tipoAprobacion,
    readOnly = false,
    onDetalle,
    onEditar,
    onReiniciar,
    variant = 'responsive',
    className,
}: SubjectRowProps) {
    const mostrarDetalle = Boolean(onDetalle);
    const mostrarEditar = !readOnly && Boolean(onEditar);
    const mostrarReiniciar = !readOnly && Boolean(onReiniciar) && estado !== 'Pendiente';
    const hayAcciones = mostrarDetalle || mostrarEditar || mostrarReiniciar;

    const accionesEscritorio = hayAcciones && (
        <>
            {mostrarEditar && (
                <button
                    type="button"
                    onClick={onEditar}
                    aria-label={`Editar progreso de ${nombre}`}
                    title="Editar progreso"
                    className={cn(ICON_BUTTON_DESKTOP, EDIT_TONE)}
                >
                    <Icon name="edit" className="h-4 w-4" />
                </button>
            )}
            {mostrarDetalle && (
                <button
                    type="button"
                    onClick={onDetalle}
                    aria-label={`Ver detalle de ${nombre}`}
                    title="Ver detalle"
                    className={cn(ICON_BUTTON_DESKTOP, DETAIL_TONE)}
                >
                    <Icon name="ver" className="h-4 w-4" />
                </button>
            )}
            {mostrarReiniciar && (
                <button
                    type="button"
                    onClick={onReiniciar}
                    aria-label={`Reiniciar progreso de ${nombre}`}
                    title="Reiniciar progreso"
                    className={cn(ICON_BUTTON_DESKTOP, RESET_TONE)}
                >
                    <Icon name="restore" className="h-4 w-4" />
                </button>
            )}
        </>
    );

    const accionesFicha = hayAcciones && (
        <div
            role={variant === 'responsive' ? 'cell' : undefined}
            className="mt-3 flex flex-wrap items-center justify-end gap-2"
        >
            {mostrarEditar && (
                <button
                    type="button"
                    onClick={onEditar}
                    aria-label={`Editar progreso de ${nombre}`}
                    title="Editar progreso"
                    className={cn(ICON_BUTTON_FICHA, EDIT_TONE)}
                >
                    <Icon name="edit" className="h-4 w-4" />
                </button>
            )}
            {mostrarDetalle && (
                <button
                    type="button"
                    onClick={onDetalle}
                    aria-label={`Ver detalle de ${nombre}`}
                    title="Ver detalle"
                    className={cn(ICON_BUTTON_FICHA, DETAIL_TONE)}
                >
                    <Icon name="ver" className="h-4 w-4" />
                </button>
            )}
            {mostrarReiniciar && (
                <button
                    type="button"
                    onClick={onReiniciar}
                    aria-label={`Reiniciar progreso de ${nombre}`}
                    title="Reiniciar progreso"
                    className={cn(ICON_BUTTON_FICHA, RESET_TONE, 'ml-auto')}
                >
                    <Icon name="restore" className="h-4 w-4" />
                </button>
            )}
        </div>
    );

    const ficha = (
        <div
            role={variant === 'responsive' ? 'row' : undefined}
            className={cn(
                'rounded-md border border-hairline bg-bg-surface p-4',
                variant === 'responsive' && 'xl:hidden',
                className,
            )}
        >
            <div
                role={variant === 'responsive' ? 'cell' : undefined}
                className="flex items-start justify-between gap-3"
            >
                <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-text-default">{nombre}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="codigo-chip">{codigo}</span>
                        <span className="font-mono text-xs text-text-muted tabular-nums">
                            {creditos} créd.
                        </span>
                        {orden != null && (
                            <span className="font-mono text-xs text-text-muted tabular-nums">
                                N.º {orden}
                            </span>
                        )}
                    </div>
                </div>
                <StatusBadge estado={estado} className="max-w-[45%] shrink-0 whitespace-normal text-right leading-snug" />
            </div>
            {estado === 'Completada' && (nota != null || tipoAprobacion) && (
                <div
                    role={variant === 'responsive' ? 'cell' : undefined}
                    className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-muted"
                >
                    {nota != null && (
                        <span className="inline-flex items-center gap-1.5">
                            Nota:
                            <NotaValor estado={estado} nota={nota} />
                        </span>
                    )}
                    {tipoAprobacion && (
                        <span className="inline-flex items-center gap-1.5">
                            Tipo:
                            <TipoValor estado={estado} tipoAprobacion={tipoAprobacion} />
                        </span>
                    )}
                </div>
            )}
            {accionesFicha}
        </div>
    );

    if (variant === 'card') return ficha;

    return (
        <>
            <div
                role="row"
                className={cn(
                    'hidden border-b border-hairline px-5 py-3 text-sm transition-colors hover:bg-bg-surface-secondary/50 xl:grid xl:items-center',
                    SUBJECT_ROW_GAP,
                    SUBJECT_ROW_COLUMNS,
                )}
            >
                <div role="cell" className="text-center font-mono text-xs text-text-muted tabular-nums">
                    {orden ?? '—'}
                </div>
                <div role="cell" className="min-w-0">
                    <span className="codigo-chip">{codigo}</span>
                </div>
                <div
                    role="cell"
                    className="min-w-0 truncate font-medium text-text-default"
                    title={nombre}
                >
                    {nombre}
                </div>
                <div role="cell" className="text-center font-mono text-xs text-text-muted tabular-nums">
                    {creditos}
                </div>
                <div role="cell" className="min-w-0">
                    <StatusBadge estado={estado} className="whitespace-nowrap" />
                </div>
                <div role="cell" className="flex justify-center">
                    <NotaValor estado={estado} nota={nota} />
                </div>
                <div role="cell" className="flex justify-center">
                    <TipoValor estado={estado} tipoAprobacion={tipoAprobacion} />
                </div>
                <div role="cell" className="flex items-center justify-end gap-1">
                    {accionesEscritorio}
                </div>
            </div>
            {ficha}
        </>
    );
}
