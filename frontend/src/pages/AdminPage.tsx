import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminTabs } from '../components/admin/AdminTabs';
import { ADMIN_TAB_KEYS, type TabKey } from '../components/admin/adminTabs.constants';
import { TablaCarreras } from '../components/admin/TablaCarreras';
import { TablaMaterias } from '../components/admin/TablaMaterias';
import { CreditosCatalogoTabs } from '../components/admin/CreditosCatalogoTabs';
import { TablaUsuarios } from '../components/admin/TablaUsuarios';
import { CrearCarreraModal } from '../components/admin/CrearCarreraModal';
import { CrearMateriaModal } from '../components/admin/CrearMateriaModal';
import { Card, CardBody } from '../components/ui/Card';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { PageHeader } from '../components/layout/PageHeader';
import { PageReveal } from '../components/motion/PageReveal';
import { RevealSection } from '../components/motion/RevealSection';
import { ViewTransition } from '../components/motion/ViewTransition';

export function AdminPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [storedTab, setStoredTab] = useLocalStorage<TabKey>('admin-tab', 'carreras');
    const tabParam = searchParams.get('tab');
    const tab: TabKey = ADMIN_TAB_KEYS.includes(tabParam as TabKey) ? (tabParam as TabKey) : storedTab;
    const [carreraModalOpen, setCarreraModalOpen] = useState(false);
    const [materiaModalOpen, setMateriaModalOpen] = useState(false);

    const handleTabChange = (key: TabKey) => {
        setStoredTab(key);
        const next = new URLSearchParams(searchParams);
        if (key === 'carreras') next.delete('tab');
        else next.set('tab', key);
        setSearchParams(next, { replace: true });
    };

    return (
        <PageReveal className="space-y-6">
            <PageHeader
                title="Administración académica"
                description="Gestioná el catálogo de carreras, materias, créditos, correlativas y usuarios."
            />

            <AdminTabs active={tab} onChange={handleTabChange} />

            <RevealSection>
                <ViewTransition viewKey={tab} order={ADMIN_TAB_KEYS} className="min-w-0">
                    {tab === 'carreras' ? (
                        <Card padding="none">
                            <CardBody padding="none">
                                <TablaCarreras onCrear={() => setCarreraModalOpen(true)} />
                            </CardBody>
                        </Card>
                    ) : tab === 'materias' ? (
                        <Card padding="none">
                            <CardBody padding="none">
                                <TablaMaterias onCrear={() => setMateriaModalOpen(true)} />
                            </CardBody>
                        </Card>
                    ) : tab === 'creditos' ? (
                        <Card padding="none">
                            <CardBody padding="none"><CreditosCatalogoTabs /></CardBody>
                        </Card>
                    ) : (
                        <Card padding="none">
                            <CardBody padding="none"><TablaUsuarios /></CardBody>
                        </Card>
                    )}
                </ViewTransition>
            </RevealSection>

            <CrearCarreraModal
                isOpen={carreraModalOpen}
                onClose={() => setCarreraModalOpen(false)}
            />
            <CrearMateriaModal
                isOpen={materiaModalOpen}
                onClose={() => setMateriaModalOpen(false)}
            />
        </PageReveal>
    );
}