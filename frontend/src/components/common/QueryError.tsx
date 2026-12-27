import { Alert } from '../ui/Alert';

interface QueryErrorProps {
    error: unknown;
    onRetry?: () => void;
}

export function QueryError({ error, onRetry }: QueryErrorProps) {
    const mensaje =
        error instanceof Error
            ? error.message
            : 'No se pudieron cargar los datos. Intentá nuevamente.';

    return (
        <Alert variant="error">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span>{mensaje}</span>
                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="h-11 rounded-control px-3 text-sm font-medium underline underline-offset-4 hover:no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10"
                    >
                        Reintentar
                    </button>
                )}
            </div>
        </Alert>
    );
}
