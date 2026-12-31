import { useEffect, useState } from 'react';

/** Duración de la animación inicial de los gráficos (≤ 1200 ms). */
export const CHART_ANIMATION_DURATION = 600;

/**
 * Devuelve true al montar un gráfico y cada vez que cambia su clave
 * mientras dura la animación inicial. Después queda en false hasta la próxima clave.
 */
export function useChartAnimation(key: string): boolean {
    const [animar, setAnimar] = useState(true);
    useEffect(() => {
        setAnimar(true);
        const timer = window.setTimeout(
            () => setAnimar(false),
            CHART_ANIMATION_DURATION + 100,
        );
        return () => window.clearTimeout(timer);
    }, [key]);
    return animar;
}
