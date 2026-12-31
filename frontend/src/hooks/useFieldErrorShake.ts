import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { useAnimationControls } from 'motion/react';

export function useFieldErrorShake<T extends HTMLElement>(
    error: string | undefined,
    controlRef: RefObject<T | null>,
): ReturnType<typeof useAnimationControls> {
    const controls = useAnimationControls();
    const hadError = useRef(Boolean(error));
    useEffect(() => {
        const hasError = Boolean(error);
        if (hasError && !hadError.current && document.activeElement !== controlRef.current) {
            controls.start({ x: [0, -4, 4, -4, 2, 0] }, { duration: 0.22, ease: 'easeInOut' });
        }
        hadError.current = hasError;
    }, [error, controls, controlRef]);
    return controls;
}
