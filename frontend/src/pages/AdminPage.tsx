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
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { PageHeader } from '../components/layout/PageHeader';
import { CardBody } from '../components/ui/Card';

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
        <div className="space-y-6">
            <PageHeader
                title="Administración académica"
                description="Gestioná el catálogo de carreras, materias, créditos, correlativas y usuarios."
            />

            <AdminTabs active={tab} onChange={handleTabChange} />

            {tab === 'carreras' && (
                <Card padding="none">
                    <div className="flex items-center justify-between border-b border-hairline px-4 py-3 sm:px-5 sm:py-4">
                        <h2 className="type-card-title">Carreras</h2>
                        <Button size="sm" onClick={() => setCarreraModalOpen(true)}>Nueva carrera</Button>
                    </div>
                    <CardBody padding="none"><TablaCarreras /></CardBody>
                </Card>
            )}

            {tab === 'materias' && (
                <Card padding="none">
                    <div className="flex items-center justify-between border-b border-hairline px-4 py-3 sm:px-5 sm:py-4">
                        <h2 className="type-card-title">Materias</h2>
                        <Button size="sm" onClick={() => setMateriaModalOpen(true)}>Nueva materia</Button>
                    </div>
                    <CardBody padding="none"><TablaMaterias /></CardBody>
                </Card>
            )}

            {tab === 'creditos' && (
                <Card padding="none">
                    <CardBody padding="sm"><CreditosCatalogoTabs /></CardBody>
                </Card>
            )}

            {tab === 'usuarios' && (
                <Card padding="none">
                    <div className="flex items-center justify-between border-b border-hairline px-4 py-3 sm:px-5 sm:py-4">
                        <h2 className="type-card-title">Usuarios</h2>
                    </div>
                    <CardBody padding="none"><TablaUsuarios /></CardBody>
                </Card>
            )}

            <CrearCarreraModal
                isOpen={carreraModalOpen}
                onClose={() => setCarreraModalOpen(false)}
            />
            <CrearMateriaModal
                isOpen={materiaModalOpen}
                onClose={() => setMateriaModalOpen(false)}
            />
        </div>
    );
}