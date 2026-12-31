import { useState, useEffect, useRef, useMemo } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { MOTION_EASE } from '../lib/motion';
import { Icon, type IconName } from '../components/ui/Icon';
import { CarreraSelector } from '../components/layout/CarreraSelector';
import { PageContainer } from '../components/layout/PageContainer';
import { LayoutBleedContext } from './LayoutBleedContext';
import { Snackbar } from '../components/ui/Snackbar';
import { useAuthStore } from '../store/auth.store';
import { useSidebarStore } from '../store/sidebar.store';
import { cn } from '../utils/cn';
import { Button } from '../components/ui/Button';

interface NavItem {
    to: string;
    label: string;
    icon: IconName;
    /** Prefijos adicionales que mantienen activo el ítem en rutas de detalle. */
    match?: string[];
}

const NAV_PRINCIPAL: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: 'chart' },
    { to: '/carreras', label: 'Carreras', icon: 'school' },
    { to: '/progreso', label: 'Progreso', icon: 'graduation' },
    { to: '/creditos', label: 'Créditos', icon: 'check' },
    {
        to: '/planificaciones',
        label: 'Planificación',
        icon: 'calendar',
        match: ['/planificacion', '/trayectorias', '/trayectoria'],
    },
];

const NAV_ADMIN: NavItem = { to: '/admin', label: 'Admin', icon: 'briefcase' };

function esRutaActiva(pathname: string, item: NavItem): boolean {
    return [item.to, ...(item.match ?? [])].some(
        (prefijo) => pathname === prefijo || pathname.startsWith(`${prefijo}/`),
    );
}

function iniciales(nombre: string): string {
    return nombre
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('');
}

const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface MainLayoutProps {
    bleed?: boolean;
}

export function MainLayout({ bleed = false }: MainLayoutProps) {
    const logout = useAuthStore((s) => s.logout);
    const usuario = useAuthStore((s) => s.usuario);
    const { collapsed, toggle } = useSidebarStore();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [bleedContenido, setBleedContenido] = useState(false);
    const bleedContextValue = useMemo(() => ({ setBleed: setBleedContenido }), []);
    const bleedActivo = bleed || bleedContenido;
    const mobileAsideRef = useRef<HTMLElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);

    const seccionActual =
        [...NAV_PRINCIPAL, NAV_ADMIN].find((item) => esRutaActiva(location.pathname, item))?.label ??
        'Seguimiento Universitario';

    useEffect(() => {
        if (!mobileOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const aside = mobileAsideRef.current;
        const menuButton = menuButtonRef.current;
        const getFocusables = () =>
            aside
                ? Array.from(aside.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
                      (el) => el.getClientRects().length > 0,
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

    const renderNavLink = (item: NavItem) => {
        const activo = esRutaActiva(location.pathname, item);
        return (
            <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                aria-current={activo ? 'page' : undefined}
                className={cn(
                    'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text',
                    collapsed && 'justify-center px-0',
                    activo
                        ? 'bg-accent-primary/15 text-accent-text'
                        : 'text-text-muted hover:bg-bg-surface-secondary hover:text-text-default',
                )}
            >
                <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
        );
    };

    const monograma = (
        <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-accent-primary font-serif text-sm font-semibold text-accent-foreground"
        >
            SU
        </span>
    );

    const sidebarContent = (
        <>
            <div
                className={cn(
                    'flex h-16 items-center border-b border-hairline-subtle',
                    collapsed ? 'justify-center gap-1 px-2' : 'justify-between px-4',
                )}
            >
                {collapsed ? (
                    <Link
                        to="/dashboard"
                        aria-label="Seguimiento Universitario — Ir al inicio"
                        title="Seguimiento Universitario"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-control focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page"
                    >
                        {monograma}
                    </Link>
                ) : (
                    <Link
                        to="/dashboard"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-w-0 items-center gap-2 rounded-control focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page"
                    >
                        {monograma}
                        <span className="truncate text-sm font-semibold leading-tight text-text-default">
                            Seguimiento Universitario
                        </span>
                    </Link>
                )}
                <button
                    type="button"
                    onClick={toggle}
                    className={cn(
                        'hidden items-center justify-center rounded-control text-text-muted transition-colors hover:bg-bg-surface-secondary hover:text-text-default md:inline-flex',
                        'focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                        collapsed ? 'h-10 w-10' : 'h-10 w-10',
                    )}
                    title={collapsed ? 'Desplegar' : 'Contraer'}
                    aria-label={collapsed ? 'Desplegar barra lateral' : 'Contraer barra lateral'}
                    aria-expanded={!collapsed}
                >
                    <Icon name="collapse" className={cn('h-5 w-5 transition-transform', collapsed && 'rotate-180')} />
                </button>
            </div>

            <div className={cn('border-b border-hairline-subtle p-3', collapsed && 'flex justify-center')}>
                <CarreraSelector collapsed={collapsed} />
            </div>

            <nav className="flex flex-1 flex-col px-3 py-4" aria-label="Navegación principal">
                <div className="space-y-1">{NAV_PRINCIPAL.map(renderNavLink)}</div>
                <div className="mt-auto space-y-1 border-t border-hairline-subtle pt-4">
                    {renderNavLink(NAV_ADMIN)}
                </div>
            </nav>

            <div className="border-t border-hairline-subtle p-3">
                {!collapsed && usuario && (
                    <div className="mb-3 flex items-center gap-3 px-1">
                        <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-primary/15 text-sm font-semibold text-accent-text"
                            aria-hidden="true"
                        >
                            {iniciales(usuario.nombre)}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-text-default">{usuario.nombre}</p>
                            <p className="truncate text-xs text-text-muted">{usuario.email}</p>
                        </div>
                    </div>
                )}
                <Button
                    type="button"
                    variant="danger"
                    onClick={logout}
                    title={collapsed ? 'Cerrar sesión' : undefined}
                    aria-label={collapsed ? 'Cerrar sesión' : undefined}
                    className="w-full"
                >
                    <Icon name="close" className="h-4 w-4 shrink-0" />
                    {!collapsed && 'Cerrar sesión'}
                </Button>
            </div>
        </>
    );

    return (
        <div className="flex min-h-dvh">
            <a
                href="#contenido-principal"
                className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded-control focus:bg-accent-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-accent-foreground"
            >
                Saltar al contenido principal
            </a>

            {/* Sidebar fijo en md+ */}
            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-hairline-subtle bg-bg-sidebar transition-[width] duration-300 md:flex',
                    collapsed ? 'w-20' : 'w-56',
                )}
            >
                {sidebarContent}
            </aside>

            {/* Overlay móvil */}
            {mobileOpen && (
                <button
                    type="button"
                    className="fixed inset-0 z-40 cursor-pointer bg-black/60 md:hidden"
                    aria-label="Cerrar menú de navegación"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Sidebar overlay en móvil */}
            <aside
                ref={mobileAsideRef}
                id="sidebar-movil"
                aria-label="Navegación principal"
                inert={!mobileOpen}
                className={cn(
                    'fixed inset-y-0 left-0 z-50 flex w-56 flex-col border-r border-hairline-subtle bg-bg-sidebar transition-transform duration-300 overscroll-contain md:hidden',
                    mobileOpen ? 'translate-x-0' : '-translate-x-full',
                )}
                style={{ paddingLeft: 'env(safe-area-inset-left)' }}
            >
                {sidebarContent}
            </aside>

            {/* Barra superior móvil: muestra la sección actual */}
            <div
                className="fixed inset-x-0 top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-hairline-subtle bg-bg-sidebar px-4 md:hidden"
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
                    className="inline-flex h-11 w-11 items-center justify-center rounded-control text-text-muted hover:bg-bg-surface-secondary hover:text-text-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10 sm:w-10"
                    title="Abrir menú"
                    aria-label="Abrir menú de navegación"
                    aria-expanded={mobileOpen}
                    aria-controls="sidebar-movil"
                >
                    <Icon name="menu" className="h-6 w-6" />
                </button>
                <span className="truncate text-sm font-semibold text-text-default">{seccionActual}</span>
                <div className="h-10 w-10" aria-hidden="true" />
            </div>

            <main
                id="contenido-principal"
                tabIndex={-1}
                className={cn(
                    'min-w-0 flex-1 px-4 pb-8 pt-[calc(5rem+env(safe-area-inset-top))] transition-[margin] duration-300 focus:outline-none sm:px-6 md:pt-8 lg:px-8 md:transition-none',
                    collapsed ? 'md:ml-20' : 'md:ml-56',
                )}
            >
                <PageContainer bleed={bleedActivo}>
                    <LayoutBleedContext.Provider value={bleedContextValue}>
                        <motion.div
                            key={location.pathname}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.16, ease: MOTION_EASE }}
                            className="min-w-0"
                        >
                            <Outlet />
                        </motion.div>
                    </LayoutBleedContext.Provider>
                </PageContainer>
            </main>

            <Snackbar />
        </div>
    );
}
