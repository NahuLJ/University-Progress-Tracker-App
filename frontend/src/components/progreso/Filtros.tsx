import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from '../../utils/debounce';

interface FiltroBusquedaProps {
    busqueda: string;
    setBusqueda: (value: string) => void;
}

export interface FiltroBusquedaHandle {
    cancel: () => void;
    focus: () => void;
}

export const FiltroBusqueda = forwardRef<FiltroBusquedaHandle, FiltroBusquedaProps>(
    function FiltroBusqueda({ busqueda, setBusqueda }, ref) {
        const [searchParams, setSearchParams] = useSearchParams();
        const setSearchParamsRef = useRef(setSearchParams);
        setSearchParamsRef.current = setSearchParams;
        const [valor, setValor] = useState(busqueda);
        const inputRef = useRef<HTMLInputElement>(null);
        const { run: debouncedSetBusqueda, cancel } = useDebounce<string>(300);
        const qParam = searchParams.get('q') ?? '';
        const qUrlRef = useRef<string | null>(null);

        useImperativeHandle(
            ref,
            () => ({
                cancel,
                focus: () => inputRef.current?.focus(),
            }),
            [cancel],
        );

        useEffect(() => {
            if (qUrlRef.current === qParam) return;
            qUrlRef.current = qParam;
            if (qParam === busqueda) return;
            cancel();
            setBusqueda(qParam);
            setValor(qParam);
        }, [qParam, busqueda, cancel, setBusqueda]);

        useEffect(() => {
            setValor(busqueda);
        }, [busqueda]);

        const updateQueryParam = (value: string) => {
            setSearchParamsRef.current((prev) => {
                const next = new URLSearchParams(prev);
                if (value.trim()) next.set('q', value);
                else next.delete('q');
                return next;
            });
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
                    className="input min-h-11 w-full focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page sm:min-h-10"
                />
            </div>
        );
    },
);
