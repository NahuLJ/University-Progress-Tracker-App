import { useEffect } from 'react';
import { useAnimationControls } from 'motion/react';

const SHAKE_KEYFRAMES = { x: [0, -6, 6, -5, 3, 0] };
const SHAKE_OPTIONS = {
    duration: 0.26,
    ease: 'easeInOut',
    repeat: Infinity,
} as const;

export function useFieldErrorShake(error: string | undefined): ReturnType<typeof useAnimationControls> {
    const controls = useAnimationControls();
    useEffect(() => {
        if (error) {
            controls.start(SHAKE_KEYFRAMES, SHAKE_OPTIONS);
        } else {
            controls.stop();
            controls.set({ x: 0 });
        }
    }, [error, controls]);
    return controls;
}
