import { Select } from './Select';
import { formatearNumero } from '../../utils/formato';

interface PaginadorProps {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onLimitChange: (limit: number) => void;
}

export function Paginador({ page, limit, total, totalPages, onPageChange, onLimitChange }: PaginadorProps) {
    const desde = total === 0 ? 0 : (page - 1) * limit + 1;
    const hasta = Math.min(page * limit, total);

    const getPages = (): (number | 'ellipsis')[] => {
        const pages: (number | 'ellipsis')[] = [];
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            pages.push(1);
            if (page > 3) pages.push('ellipsis');
            for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
                pages.push(i);
            }
            if (page < totalPages - 2) pages.push('ellipsis');
            pages.push(totalPages);
        }
        return pages;
    };

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
            <p className="text-xs text-text-muted">
                Mostrando {formatearNumero(desde)}–{formatearNumero(hasta)} de {formatearNumero(total)} resultados
            </p>
            <div className="flex items-center gap-2">
                <nav className="flex items-center gap-1" aria-label="Paginación">
                    {getPages().map((p, i) =>
                        p === 'ellipsis' ? (
                            <span key={`ellipsis-${i}`} className="px-1 text-text-muted" aria-hidden="true">
                                …
                            </span>
                        ) : (
                            <button
                                key={p}
                                type="button"
                                onClick={() => onPageChange(p)}
                                aria-current={p === page ? 'page' : undefined}
                                aria-label={`Página ${p}`}
                                className={`inline-flex h-11 min-w-11 items-center justify-center rounded-control px-3 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10 sm:min-w-10 ${
                                    p === page
                                        ? 'bg-accent-primary/15 text-accent-text border border-accent-primary/30'
                                        : 'text-text-muted hover:text-text-default hover:bg-bg-surface-secondary'
                                }`}
                            >
                                {p}
                            </button>
                        ),
                    )}
                </nav>
                <Select
                    aria-label="Resultados por página"
                    value={String(limit)}
                    onChange={(e) => onLimitChange(Number(e.target.value))}
                >
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                </Select>
            </div>
        </div>
    );
}
