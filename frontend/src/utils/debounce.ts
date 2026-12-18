import { useCallback, useEffect, useRef } from 'react';

export function useDebounce<T>(delay: number) {
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const cancel = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = undefined;
        }
    }, []);

    const run = useCallback((callback: (value: T) => void, value: T) => {
        cancel();
        timeoutRef.current = setTimeout(() => {
            callback(value);
        }, delay);
    }, [cancel, delay]);

    useEffect(() => cancel, [cancel]);

    return { run, cancel };
}
