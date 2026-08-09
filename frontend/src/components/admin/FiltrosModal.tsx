import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export interface FiltrosState {
    sortBy: string;
    sortOrder: 'ASC' | 'DESC';
    incluirInactivos: boolean;
}

interface FiltrosModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApply: (filters: FiltrosState) => void;
    sortOptions: { value: string; label: string }[];
    defaultValues?: FiltrosState;
    incluirLabel?: string;
}

export function FiltrosModal({ isOpen, onClose, onApply, sortOptions, defaultValues, incluirLabel = 'Incluir inactivas' }: FiltrosModalProps) {
    const [sortBy, setSortBy] = useState(defaultValues?.sortBy ?? 'nombre');
    const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>(defaultValues?.sortOrder ?? 'ASC');
    const [incluirInactivos, setIncluirInactivos] = useState(defaultValues?.incluirInactivos ?? false);

    useEffect(() => {
        if (isOpen) {
            setSortBy(defaultValues?.sortBy ?? 'nombre');
            setSortOrder(defaultValues?.sortOrder ?? 'ASC');
            setIncluirInactivos(defaultValues?.incluirInactivos ?? false);
        }
    }, [isOpen, defaultValues]);

    const handleApply = () => {
        onApply({ sortBy, sortOrder, incluirInactivos });
        onClose();
    };

    const handleClear = () => {
        setSortBy('nombre');
        setSortOrder('ASC');
        setIncluirInactivos(false);
        onApply({ sortBy: 'nombre', sortOrder: 'ASC', incluirInactivos: false });
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Filtros y ordenamiento" size="sm">
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-text-subtle mb-1">Ordenar por</label>
                    <Select
                        value={`${sortBy}-${sortOrder}`}
                        onChange={(e) => {
                            const [sb, so] = e.target.value.split('-');
                            setSortBy(sb);
                            setSortOrder(so as 'ASC' | 'DESC');
                        }}
                    >
                        {sortOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </Select>
                </div>
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="incluirInactivos"
                        checked={incluirInactivos}
                        onChange={(e) => setIncluirInactivos(e.target.checked)}
                        className="rounded bg-bg-surface-secondary border-hairline text-accent-primary"
                    />
                    <label htmlFor="incluirInactivos" className="text-sm text-text-subtle">
                        {incluirLabel}
                    </label>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="ghost" onClick={handleClear}>Limpiar</Button>
                    <Button onClick={handleApply}>Aplicar</Button>
                </div>
            </div>
        </Modal>
    );
}