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
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-default">Administración académica</h1>
                    <p className="text-sm text-text-muted">
                        Gestioná el catálogo de carreras, materias, créditos, correlativas y usuarios.
                    </p>
                </div>
            </div>

            <AdminTabs active={tab} onChange={handleTabChange} />

            {tab === 'carreras' && (
                <Card className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-sm font-semibold text-text-default">Carreras</h2>
                        <Button onClick={() => setCarreraModalOpen(true)}>Nueva carrera</Button>
                    </div>
                    <TablaCarreras />
                </Card>
            )}

            {tab === 'materias' && (
                <Card className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-sm font-semibold text-text-default">Materias</h2>
                        <Button onClick={() => setMateriaModalOpen(true)}>Nueva materia</Button>
                    </div>
                    <TablaMaterias />
                </Card>
            )}

            {tab === 'creditos' && (
                <Card className="p-6">
                    <CreditosCatalogoTabs />
                </Card>
            )}

            {tab === 'usuarios' && (
                <Card className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-sm font-semibold text-text-default">Usuarios</h2>
                    </div>
                    <TablaUsuarios />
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