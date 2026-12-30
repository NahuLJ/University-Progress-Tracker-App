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

function totalFromPaginated(data: { total?: number } | undefined): number | undefined {
    return typeof data?.total === 'number' ? data.total : undefined;
}

export function AdminTabs({
    active,
    onChange,
}: {
    active: TabKey;
    onChange: (key: TabKey) => void;
}) {
    const { listarCarreras } = useAdminCarreras({ incluirInactivos: true });
    const { listarMaterias } = useAdminMaterias({ incluirInactivos: true });
    const { listarUsuarios } = useAdminUsuarios({ incluirInactivos: true });
    const { categorias, actividades } = useAdminCreditosCatalogo();

    const totalCarreras = totalFromPaginated(listarCarreras.data);
    const totalMaterias = totalFromPaginated(listarMaterias.data);
    const totalUsuarios = totalFromPaginated(listarUsuarios.data);
    const totalCreditos =
        categorias.data && actividades.data
            ? categorias.data.length + actividades.data.length
            : undefined;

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