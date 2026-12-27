import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const PREFIX = 'su-chart-anim:';

/** Duración de la animación inicial de los gráficos (≤ 1200 ms). */
export const CHART_ANIMATION_DURATION = 450;

/**
 * Devuelve true solo la primera vez que se monta un gráfico con esa clave en la sesión
 * y mientras dura su animación inicial. Después queda en false para no repetirla.
 */
export function useChartAnimation(key: string): boolean {
    const reduceMotion = usePrefersReducedMotion();
    const storageKey = `${PREFIX}${key}`;

    const [animar, setAnimar] = useState(() => {
        if (typeof window === 'undefined') return false;
        try {
            return !window.sessionStorage.getItem(storageKey);
        } catch {
            return true;
        }
    });

    useEffect(() => {
        if (!animar || typeof window === 'undefined') return;
        try {
            window.sessionStorage.setItem(storageKey, '1');
        } catch {
            // Sin sessionStorage: la animación corre igual una vez por montaje.
        }
        const timer = window.setTimeout(
            () => setAnimar(false),
            CHART_ANIMATION_DURATION + 100,
        );
        return () => window.clearTimeout(timer);
    }, [animar, storageKey]);

    return animar && !reduceMotion;
}
