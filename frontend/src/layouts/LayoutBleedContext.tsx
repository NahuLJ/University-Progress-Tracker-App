import { createContext, useContext, useEffect } from 'react';

interface LayoutBleedContextValue {
    setBleed: (bleed: boolean) => void;
}

export const LayoutBleedContext = createContext<LayoutBleedContextValue | null>(null);

/**
 * Permite que una vista ancha (mapa de correlativas, calendario) use el
 * `PageContainer` en modo `bleed` mientras esté montada.
 */
export function useLayoutBleed(active: boolean) {
    const contexto = useContext(LayoutBleedContext);

    useEffect(() => {
        if (!contexto) return;
        contexto.setBleed(active);
        return () => contexto.setBleed(false);
    }, [active, contexto]);
}
