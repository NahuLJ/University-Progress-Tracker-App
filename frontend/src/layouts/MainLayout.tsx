import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { CarreraSelector } from '../components/layout/CarreraSelector';
import { Snackbar } from '../components/ui/Snackbar';
import { useAuthStore } from '../store/auth.store';
import { useSidebarStore } from '../store/sidebar.store';

const NAV_ITEMS = [
    { to: '/dashboard', label: 'Dashboard', icon: 'chart' as const },
    { to: '/carreras', label: 'Carreras', icon: 'school' as const },
    { to: '/progreso', label: 'Progreso', icon: 'graduation' as const },
    { to: '/creditos', label: 'Créditos', icon: 'check' as const },
    { to: '/planificaciones', label: 'Planificación', icon: 'calendar' as const },
    { to: '/trayectorias', label: 'Trayectorias', icon: 'trending' as const },
    { to: '/admin', label: 'Admin', icon: 'briefcase' as const },
];

const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function iniciales(nombre: string): string {
    return nombre
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('');
}

export function MainLayout() {
    const logout = useAuthStore((s) => s.logout);
    const usuario = useAuthStore((s) => s.usuario);
    const { collapsed, toggle } = useSidebarStore();
    const [mobileOpen, setMobileOpen] = useState(false);
    const mobileAsideRef = useRef<HTMLElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!mobileOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const aside = mobileAsideRef.current;
        const menuButton = menuButtonRef.current;
        const getFocusables = () =>
            aside
                ? Array.from(aside.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
                      (el) => el.getClientRects().length > 0
                  )
                : [];

        getFocusables()[0]?.focus();

        const alTeclado = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileOpen(false);
                return;
            }
            if (e.key !== 'Tab') return;
            const items = getFocusables();
            if (items.length === 0) return;
            const firstEl = items[0];
            const lastEl = items[items.length - 1];
            if (e.shiftKey && document.activeElement === firstEl) {
                e.preventDefault();
                lastEl.focus();
            } else if (!e.shiftKey && document.activeElement === lastEl) {
                e.preventDefault();
                firstEl.focus();
            }
        };

        document.addEventListener('keydown', alTeclado);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', alTeclado);
            menuButton?.focus();
        };
    }, [mobileOpen]);

    const sidebarContent = (
        <>
            <div className="h-16 flex items-center justify-between px-4 border-b border-hairline-subtle">
                {!collapsed && (
                    <span className="text-sm font-semibold text-text-default leading-tight">
                        Seguimiento Universitario
                    </span>
                )}
                <button
                    type="button"
                    onClick={toggle}
                    className="hidden md:inline-flex p-2 rounded-md text-text-muted hover:bg-bg-surface-secondary hover:text-text-default transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                    title={collapsed ? 'Desplegar' : 'Contraer'}
                    aria-label={collapsed ? 'Desplegar barra lateral' : 'Contraer barra lateral'}
                    aria-expanded={!collapsed}
                >
                    <Icon name="collapse" className={`w-5 h-5 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
                </button>
            </div>

            <div className={`p-3 border-b border-hairline-subtle ${collapsed ? 'flex justify-center' : ''}`}>
                <CarreraSelector collapsed={collapsed} />
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-none" aria-label="Navegación principal">
                {NAV_ITEMS.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        title={collapsed ? item.label : undefined}
                        aria-label={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary ${
                                collapsed ? 'justify-center' : ''
                            } ${
                                isActive
                                    ? 'text-accent-primary bg-accent-primary/15'
                                    : 'text-text-muted hover:text-text-default hover:bg-bg-surface-secondary'
                            }`
                        }
                    >
                        <Icon name={item.icon} className="w-5 h-5 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                ))}
            </nav>

            <div className="p-3 border-t border-hairline-subtle">
                {!collapsed && usuario && (
                    <div className="flex items-center gap-3 mb-3 px-1">
                        <div
                            className="w-9 h-9 rounded-full bg-accent-primary/15 text-accent-primary flex items-center justify-center font-semibold text-sm shrink-0"
                            aria-hidden="true"
                        >
                            {iniciales(usuario.nombre)}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-text-default truncate">{usuario.nombre}</p>
                            <p className="text-xs text-text-muted truncate">{usuario.email}</p>
                        </div>
                    </div>
                )}
                <button
                    type="button"
                    onClick={logout}
                    title={collapsed ? 'Cerrar sesión' : undefined}
                    aria-label={collapsed ? 'Cerrar sesión' : undefined}
                    className="btn-danger w-full"
                >
                    <Icon name="close" className="w-4 h-4 shrink-0" />
                    {!collapsed && 'Cerrar sesión'}
                </button>
            </div>
        </>
    );

    return (
        <div className="min-h-screen flex">
            <a
                href="#contenido-principal"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-accent-primary focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-accent-foreground"
            >
                Saltar al contenido principal
            </a>

            {/* Sidebar fijo en md+ */}
            <aside
                className={`fixed inset-y-0 left-0 z-40 bg-bg-sidebar border-r border-hairline-subtle flex-col hidden md:flex transition-[width] duration-300 ${
                    collapsed ? 'w-20' : 'w-56'
                }`}
            >
                {sidebarContent}
            </aside>

            {/* Overlay móvil */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/60 md:hidden"
                    aria-hidden="true"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Sidebar overlay en móvil */}
            <aside
                ref={mobileAsideRef}
                id="sidebar-movil"
                aria-label="Navegación principal"
                inert={!mobileOpen}
                className={`fixed inset-y-0 left-0 z-50 bg-bg-sidebar border-r border-hairline-subtle flex flex-col w-56 transition-transform duration-300 overscroll-contain md:hidden ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
                style={{ paddingLeft: 'env(safe-area-inset-left)' }}
            >
                {sidebarContent}
            </aside>

            {/* Barra superior móvil */}
            <div
                className="md:hidden fixed top-0 inset-x-0 z-30 min-h-14 bg-bg-sidebar border-b border-hairline-subtle flex items-center justify-between gap-2 px-4"
                style={{
                    paddingTop: 'env(safe-area-inset-top)',
                    paddingLeft: 'max(1rem, env(safe-area-inset-left))',
                    paddingRight: 'max(1rem, env(safe-area-inset-right))',
                }}
            >
                <button
                    ref={menuButtonRef}
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="p-2 rounded-md text-text-muted hover:bg-bg-surface-secondary hover:text-text-default focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
                    title="Abrir menú"
                    aria-label="Abrir menú de navegación"
                    aria-expanded={mobileOpen}
                    aria-controls="sidebar-movil"
                >
                    <Icon name="menu" className="w-6 h-6" />
                </button>
                <span className="text-sm font-semibold text-text-default truncate">Seguimiento Universitario</span>
                <div className="w-10" />
            </div>

            <main
                id="contenido-principal"
                tabIndex={-1}
                className={`flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-8 pt-[calc(5rem+env(safe-area-inset-top))] md:pt-8 transition-[margin] duration-300 md:transition-none focus:outline-none ${
                    collapsed ? 'md:ml-20' : 'md:ml-56'
                }`}
            >
                <Outlet />
            </main>

            <Snackbar />
        </div>
    );
}
