import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { useAnimationControls } from 'motion/react';

const SHAKE_KEYFRAMES = { x: [0, -6, 6, -5, 3, 0] };
const SHAKE_OPTIONS = { duration: 0.26, ease: 'easeInOut' } as const;

export function useFieldErrorShake<T extends HTMLElement>(
    error: string | undefined,
    controlRef: RefObject<T | null>,
): ReturnType<typeof useAnimationControls> {
    const controls = useAnimationControls();
    const hadError = useRef(Boolean(error));
    const errorRef = useRef(error);
    errorRef.current = error;

    useEffect(() => {
        const hasError = Boolean(error);
        if (hasError && !hadError.current) {
            controls.start(SHAKE_KEYFRAMES, SHAKE_OPTIONS);
            hadError.current = true;
        } else if (!hasError && hadError.current) {
            controls.stop();
            controls.set({ x: 0 });
            hadError.current = false;
        }
    }, [error, controls]);

    useEffect(() => {
        const form = controlRef.current?.closest('form');
        if (!form) return;
        const handleSubmit = () => {
            if (errorRef.current) {
                controls.start(SHAKE_KEYFRAMES, SHAKE_OPTIONS);
            }
        };
        form.addEventListener('submit', handleSubmit);
        return () => form.removeEventListener('submit', handleSubmit);
    }, [controlRef, controls]);

    return controls;
}
