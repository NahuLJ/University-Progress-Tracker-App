import { useEffect, useRef, useState } from 'react';
import { useDebounce } from '../../utils/debounce';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Icon } from '../ui/Icon';

interface FiltroEstadoProps {
    filtroEstado: string;
    setFiltroEstado: (estado: string) => void;
}

export function FiltroEstado({ filtroEstado, setFiltroEstado }: FiltroEstadoProps) {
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
            onChange={setFiltroEstado}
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
    const [valor, setValor] = useState(busqueda);
    const inputRef = useRef<HTMLInputElement>(null);
    const { run: debouncedSetBusqueda, cancel } = useDebounce<string>(300);

    useEffect(() => {
        setValor(busqueda);
    }, [busqueda]);

    const handleClear = () => {
        cancel();
        setValor('');
        setBusqueda('');
        inputRef.current?.focus();
    };

    return (
        <div className="relative w-full sm:w-64">
            <input
                ref={inputRef}
                type="text"
                aria-label="Buscar materias por nombre"
                placeholder="Buscar por nombre..."
                value={valor}
                onChange={(e) => {
                    const nextValue = e.target.value;
                    setValor(nextValue);
                    debouncedSetBusqueda(setBusqueda, nextValue);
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
