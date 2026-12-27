import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from '../../utils/debounce';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Icon } from '../ui/Icon';

const ESTADOS_VALIDOS = ['Pendiente', 'En Proceso', 'Completada'];

interface FiltroEstadoProps {
    filtroEstado: string;
    setFiltroEstado: (estado: string) => void;
}

export function FiltroEstado({ filtroEstado, setFiltroEstado }: FiltroEstadoProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const restoredRef = useRef(false);

    useEffect(() => {
        if (restoredRef.current) return;
        restoredRef.current = true;
        const estado = searchParams.get('estado');
        if (estado && ESTADOS_VALIDOS.includes(estado)) {
            setFiltroEstado(estado);
        }
    }, [searchParams, setFiltroEstado]);

    const handleChange = (estado: string) => {
        setFiltroEstado(estado);
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (estado === 'todas') next.delete('estado');
                else next.set('estado', estado);
                return next;
            },
            { replace: true },
        );
    };

    const estados = [
        { value: 'todas', label: 'Todas' },
        { value: 'Pendiente', label: 'Pendientes' },
        { value: 'En Proceso', label: 'En Proceso' },
        { value: 'Completada', label: 'Completadas' },
    ];

    return (
        <SegmentedControl
            ariaLabel="Filtrar por estado"
            value={filtroEstado}
            onChange={handleChange}
            options={estados}
            className="flex-wrap"
        />
    );
}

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
        <div className="relative w-full sm:w-64">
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
                className="input w-full pr-8"
            />
            {valor && (
                <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Limpiar búsqueda"
                    title="Limpiar búsqueda"
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:text-text-default hover:bg-bg-surface transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                >
                    <Icon name="close" className="w-3.5 h-3.5" />
                </button>
            )}
        </div>
    );
}
