import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface DataTableColumn<T> {
    key: string;
    header: ReactNode;
    render: (row: T) => ReactNode;
    className?: string;
    headerClassName?: string;
}

export interface DataTableProps<T> {
    rows: T[];
    columns: DataTableColumn<T>[];
    rowKey: (row: T) => string | number;
    ariaLabel: string;
    /** Clases de grilla para las columnas en escritorio (se aplican desde `lg`). */
    gridTemplate: string;
    actions?: (row: T) => ReactNode;
    actionsHeader?: ReactNode;
    renderMobileCard?: (row: T) => ReactNode;
    emptyState?: ReactNode;
    className?: string;
    stickyHeader?: boolean;
}

/**
 * Tabla semántica responsive compartida para Admin: encabezado sticky en
 * escritorio (`lg+`) y filas convertidas en fichas apiladas en móvil.
 */
export function DataTable<T>({
    rows,
    columns,
    rowKey,
    ariaLabel,
    gridTemplate,
    actions,
    actionsHeader = 'Acciones',
    renderMobileCard,
    emptyState,
    className,
    stickyHeader = true,
}: DataTableProps<T>) {
    if (rows.length === 0) {
        return emptyState ? (
            <div className={cn('p-4 sm:p-5', className)}>{emptyState}</div>
        ) : null;
    }

    return (
        <div role="table" aria-label={ariaLabel} className={cn('w-full', className)}>
            <div
                role="rowgroup"
                className={cn(
                    'hidden border-b border-hairline bg-bg-surface lg:block',
                    stickyHeader && 'sticky top-0 z-10',
                )}
            >
                <div
                    role="row"
                    className={cn(
                        'grid items-center gap-x-4 px-4 py-2.5 sm:px-5',
                        gridTemplate,
                    )}
                >
                    {columns.map((column) => (
                        <span
                            key={column.key}
                            role="columnheader"
                            className={cn('label', column.headerClassName)}
                        >
                            {column.header}
                        </span>
                    ))}
                    {actions && (
                        <span role="columnheader" className="sr-only">
                            {actionsHeader}
                        </span>
                    )}
                </div>
            </div>

            <div role="rowgroup" className="hidden lg:block">
                {rows.map((row) => (
                    <div
                        key={rowKey(row)}
                        role="row"
                        className={cn(
                            'grid items-center gap-x-4 border-b border-hairline px-4 py-3.5 text-sm transition-colors last:border-b-0 hover:bg-bg-surface-secondary/50 sm:px-5',
                            gridTemplate,
                        )}
                    >
                        {columns.map((column) => (
                            <div
                                key={column.key}
                                role="cell"
                                className={cn('min-w-0', column.className)}
                            >
                                {column.render(row)}
                            </div>
                        ))}
                        {actions && (
                            <div role="cell" className="flex justify-end">
                                {actions(row)}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {renderMobileCard && (
                <div role="rowgroup" className="space-y-2 p-4 sm:p-5 lg:hidden">
                    {rows.map((row) => (
                        <div
                            key={rowKey(row)}
                            role="row"
                            className="rounded-md border border-hairline bg-bg-surface-secondary/30 transition-colors hover:bg-bg-surface-secondary/60"
                        >
                            <div role="cell" className="p-4">
                                {renderMobileCard(row)}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
