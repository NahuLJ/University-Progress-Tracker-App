import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export interface FiltrosState {
    sortBy: string;
    sortOrder: 'ASC' | 'DESC';
}

interface FiltrosModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApply: (filters: FiltrosState) => void;
    sortOptions: { value: string; label: string }[];
    defaultValues?: FiltrosState;
}

export function FiltrosModal({ isOpen, onClose, onApply, sortOptions, defaultValues }: FiltrosModalProps) {
    const [sortBy, setSortBy] = useState(defaultValues?.sortBy ?? 'nombre');
    const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>(defaultValues?.sortOrder ?? 'ASC');

    useEffect(() => {
        if (isOpen) {
            setSortBy(defaultValues?.sortBy ?? 'nombre');
            setSortOrder(defaultValues?.sortOrder ?? 'ASC');
        }
    }, [isOpen, defaultValues]);

    const handleApply = () => {
        onApply({ sortBy, sortOrder });
        onClose();
    };

    const handleClear = () => {
        setSortBy('nombre');
        setSortOrder('ASC');
        onApply({ sortBy: 'nombre', sortOrder: 'ASC' });
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Filtros y ordenamiento" size="sm">
            <div className="space-y-4">
                <div>
                    <Select
                        label="Ordenar por"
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
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="ghost" onClick={handleClear}>Limpiar</Button>
                    <Button onClick={handleApply}>Aplicar</Button>
                </div>
            </div>
        </Modal>
    );
}