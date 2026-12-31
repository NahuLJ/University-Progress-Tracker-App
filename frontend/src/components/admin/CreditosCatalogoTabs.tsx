import { useSearchParams } from 'react-router-dom';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { Tabs } from '../ui/Tabs';
import { CreditosCatalogoCategoriasTab } from './CreditosCatalogoCategoriasTab';
import { CreditosCatalogoActividadesTab } from './CreditosCatalogoActividadesTab';
import { ViewTransition } from '../motion/ViewTransition';

type TabKey = 'categorias' | 'actividades';

const TABS: { key: TabKey; label: string }[] = [
    { key: 'categorias', label: 'Categorías' },
    { key: 'actividades', label: 'Actividades' },
];

export function CreditosCatalogoTabs() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [storedTab, setStoredTab] = useLocalStorage<TabKey>('admin-creditos-tab', 'categorias');
    const tabParam = searchParams.get('creditosTab');
    const tab: TabKey = tabParam === 'categorias' || tabParam === 'actividades' ? tabParam : storedTab;

    const handleTabChange = (nextTab: TabKey) => {
        setStoredTab(nextTab);
        const next = new URLSearchParams(searchParams);
        if (nextTab === 'categorias') next.delete('creditosTab');
        else next.set('creditosTab', nextTab);
        setSearchParams(next, { replace: true });
    };

    return (
        <div>
            <div className="px-4 pt-4 sm:px-5 sm:pt-4">
                <Tabs
                    tabs={TABS}
                    active={tab}
                    onChange={handleTabChange}
                    ariaLabel="Catálogo de créditos"
                />
            </div>

            <ViewTransition viewKey={tab} order={['categorias', 'actividades']} className="min-w-0">
                {tab === 'categorias' ? (
                    <CreditosCatalogoCategoriasTab />
                ) : (
                    <CreditosCatalogoActividadesTab />
                )}
            </ViewTransition>
        </div>
    );
}
