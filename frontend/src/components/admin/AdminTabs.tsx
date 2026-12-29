import { Tabs } from '../ui/Tabs';
import type { TabKey, TabItem } from './adminTabs.constants';
import { useAdminCarreras } from '../../hooks/useAdminCarreras';
import { useAdminMaterias } from '../../hooks/useAdminMaterias';
import { useAdminUsuarios } from '../../hooks/useAdminUsuarios';
import { useAdminCreditosCatalogo } from '../../hooks/useAdminCreditosCatalogo';

const TABS: TabItem<TabKey>[] = [
    { key: 'carreras', label: 'Carreras' },
    { key: 'materias', label: 'Materias' },
    { key: 'creditos', label: 'Créditos' },
    { key: 'usuarios', label: 'Usuarios' },
];

function safeLength(data: any): number {
    if (!data) return 0;
    if (Array.isArray(data)) return data.length;
    if (typeof data === 'object' && 'data' in data && Array.isArray(data.data)) return data.data.length;
    if (typeof data === 'object' && 'length' in data) return data.length;
    return 0;
}

export function AdminTabs({
    active,
    onChange,
}: {
    active: TabKey;
    onChange: (key: TabKey) => void;
}) {
    const { listarCarreras } = useAdminCarreras();
    const { listarMaterias } = useAdminMaterias();
    const { listarUsuarios } = useAdminUsuarios();
    const { categorias, actividades } = useAdminCreditosCatalogo();

    const totalCarreras = safeLength(listarCarreras?.data?.data);
    const totalMaterias = safeLength(listarMaterias?.data?.data);
    const totalUsuarios = safeLength(listarUsuarios?.data?.data);
    const totalCreditos = safeLength(categorias) + safeLength(actividades);

    // Update tab items with counts
    const tabsWithCounts: TabItem<TabKey>[] = TABS.map((tab) => {
        switch (tab.key) {
            case 'carreras':
                return { ...tab, count: totalCarreras };
            case 'materias':
                return { ...tab, count: totalMaterias };
            case 'creditos':
                return { ...tab, count: totalCreditos };
            case 'usuarios':
                return { ...tab, count: totalUsuarios };
            default:
                return tab;
        }
    });

    return (
        <Tabs
            tabs={tabsWithCounts}
            active={active}
            onChange={onChange}
            ariaLabel="Secciones de administración"
            className="mb-6"
        />
    );
}