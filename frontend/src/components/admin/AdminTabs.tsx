import { Tabs } from '../ui/Tabs';
import type { TabKey } from './adminTabs.constants';

const TABS: { key: TabKey; label: string }[] = [
    { key: 'carreras', label: 'Carreras' },
    { key: 'materias', label: 'Materias' },
    { key: 'creditos', label: 'Créditos' },
    { key: 'usuarios', label: 'Usuarios' },
];

export function AdminTabs({
    active,
    onChange,
}: {
    active: TabKey;
    onChange: (key: TabKey) => void;
}) {
    return (
        <Tabs
            tabs={TABS}
            active={active}
            onChange={onChange}
            ariaLabel="Secciones de administración"
            className="mb-6"
        />
    );
}
