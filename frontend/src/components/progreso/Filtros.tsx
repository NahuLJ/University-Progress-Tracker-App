import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from '../../utils/debounce';
import { Icon } from '../ui/Icon';

interface FiltroBusquedaProps {
    busqueda: string;
    setBusqueda: (value: string) => void;
}

export function FiltroBusqueda({ busqueda, setBusqueda }: FiltroBusquedaProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [valor, setValor] = useState(busqueda);
    const inputRef = useRef<HTMLInputElement>(null);
    const restoredRef = useRef(false);
    const { run: debouncedSetBusqueda, cancel } = useDebounce<string>(300);

    useEffect(() => {
        if (restoredRef.current) return;
        restoredRef.current = true;
        const q = searchParams.get('q');
        if (q && q !== busqueda) {
            setBusqueda(q);
            setValor(q);
        }
    }, [searchParams, busqueda, setBusqueda]);

    useEffect(() => {
        setValor(busqueda);
    }, [busqueda]);

    const updateQueryParam = (value: string) => {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (value.trim()) next.set('q', value);
                else next.delete('q');
                return next;
            },
            { replace: true },
        );
    };

    const handleClear = () => {
        cancel();
        setValor('');
        setBusqueda('');
        updateQueryParam('');
        inputRef.current?.focus();
    };

    return (
        <div className="relative w-full lg:w-64">
            <input
                ref={inputRef}
                type="search"
                name="q"
                autoComplete="off"
                spellCheck={false}
                aria-label="Buscar materias por nombre"
                placeholder="Buscar por nombre…"
                value={valor}
                onChange={(e) => {
                    const nextValue = e.target.value;
                    setValor(nextValue);
                    debouncedSetBusqueda((value) => {
                        setBusqueda(value);
                        updateQueryParam(value);
                    }, nextValue);
                }}
                className="input min-h-11 w-full pr-12 sm:min-h-10"
            />
            {valor && (
                <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Limpiar búsqueda"
                    title="Limpiar búsqueda"
                    className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-control text-text-muted transition-colors hover:bg-bg-surface hover:text-text-default focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10 sm:w-10"
                >
                    <Icon name="close" className="h-4 w-4" />
                </button>
            )}
        </div>
    );
}
