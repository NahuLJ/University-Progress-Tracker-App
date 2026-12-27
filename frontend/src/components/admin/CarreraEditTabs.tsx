import { Tabs } from '../ui/Tabs';

export type TabKey = 'datos' | 'plan' | 'correlativas' | 'creditos';

const TABS: { key: TabKey; label: string }[] = [
    { key: 'datos', label: 'Datos generales' },
    { key: 'plan', label: 'Plan de estudios' },
    { key: 'correlativas', label: 'Correlativas' },
    { key: 'creditos', label: 'Créditos' },
];

export function CarreraEditTabs({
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
            ariaLabel="Secciones de la carrera"
            className="mb-6"
        />
    );
}
