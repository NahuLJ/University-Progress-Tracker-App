import { useEffect, useRef } from 'react';
import { useAnimationControls } from 'motion/react';

const SHAKE_KEYFRAMES = { x: [0, -6, 6, -5, 3, 0] };
const SHAKE_OPTIONS = { duration: 0.26, ease: 'easeInOut' } as const;

export function useFieldErrorShake(error: string | undefined): ReturnType<typeof useAnimationControls> {
    const controls = useAnimationControls();
    const hadError = useRef(Boolean(error));
    useEffect(() => {
        const hasError = Boolean(error);
        if (hasError && !hadError.current) {
            controls.start(SHAKE_KEYFRAMES, SHAKE_OPTIONS);
        }
        hadError.current = hasError;
    }, [error, controls]);
    return controls;
}
