import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { useCarreras } from '../../hooks/useCarreras';
import { useCarreraStore } from '../../store/carrera.store';
import { usePlanificacionStore } from '../../store/planificacion.store';
import { cn } from '../../utils/cn';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from '../../lib/motion';

interface CarreraSelectorProps {
    collapsed?: boolean;
}

export function CarreraSelector({ collapsed = false }: CarreraSelectorProps) {
    const { data: carreras } = useCarreras();
    const usuarioCarreraId = useCarreraStore((s) => s.usuarioCarreraId);
    const setUsuarioCarreraId = useCarreraStore((s) => s.setUsuarioCarreraId);

    const [abierto, setAbierto] = useState(false);
    const [posicion, setPosicion] = useState<{ left: number; top: number; width?: number } | null>(null);
    const contenedorRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const actualizarPosicion = useCallback(() => {
        const trigger = triggerRef.current;
        if (!trigger) return;
        const rect = trigger.getBoundingClientRect();
        if (collapsed) {
            setPosicion({ left: rect.right + 8, top: rect.top });
        } else {
            // Ancho mínimo igual al del menú colapsado (w-60 = 240px) para que las carreras no se corten.
            const width = Math.max(rect.width, 240);
            setPosicion({
                left: Math.min(rect.left, Math.max(8, window.innerWidth - width - 8)),
                top: rect.bottom + 8,
                width,
            });
        }
    }, [collapsed]);

    useLayoutEffect(() => {
        if (!abierto) return;
        actualizarPosicion();
        const alRedimensionar = () => actualizarPosicion();
        window.addEventListener('resize', alRedimensionar);
        window.addEventListener('scroll', alRedimensionar, true);
        return () => {
            window.removeEventListener('resize', alRedimensionar);
            window.removeEventListener('scroll', alRedimensionar, true);
        };
    }, [abierto, actualizarPosicion]);

    useEffect(() => {
        if (!abierto) return;
        const alClicExterno = (e: MouseEvent) => {
            const objetivo = e.target as Node;
            if (
                contenedorRef.current &&
                !contenedorRef.current.contains(objetivo) &&
                !menuRef.current?.contains(objetivo)
            ) {
                setAbierto(false);
            }
        };
        const alEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setAbierto(false);
                triggerRef.current?.focus();
            }
        };
        document.addEventListener('mousedown', alClicExterno);
        document.addEventListener('keydown', alEsc);
        const items = menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
        const activo = Array.from(items ?? []).find((b) => b.getAttribute('aria-checked') === 'true');
        activo?.focus();
        return () => {
            document.removeEventListener('mousedown', alClicExterno);
            document.removeEventListener('keydown', alEsc);
        };
    }, [abierto]);

    // AnimatePresence congela las props del hijo que sale; aplicar inert/pointer-events al DOM garantiza que el menú saliente no capture foco ni clics.
    useLayoutEffect(() => {
        const menu = menuRef.current;
        if (!menu) return;
        if (abierto) {
            menu.style.pointerEvents = '';
            menu.removeAttribute('inert');
        } else {
            menu.style.pointerEvents = 'none';
            menu.setAttribute('inert', '');
        }
    }, [abierto]);

    const alTecladoMenu = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const items = Array.from(
            menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [],
        );
        if (items.length === 0) return;
        const actual = items.indexOf(document.activeElement as HTMLButtonElement);

        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                items[(actual + 1) % items.length]?.focus();
                break;
            case 'ArrowUp':
                event.preventDefault();
                items[(actual - 1 + items.length) % items.length]?.focus();
                break;
            case 'Home':
                event.preventDefault();
                items[0]?.focus();
                break;
            case 'End':
                event.preventDefault();
                items[items.length - 1]?.focus();
                break;
            case 'Escape':
                event.preventDefault();
                setAbierto(false);
                triggerRef.current?.focus();
                break;
            case 'Tab':
                setAbierto(false);
                break;
        }
    };

    if (!carreras || carreras.length === 0) return null;

    const carreraActiva = carreras.find((c) => c.usuarioCarreraId === usuarioCarreraId);

    const seleccionarCarrera = (usuarioCarreraIdNueva: number) => {
        if (usuarioCarreraIdNueva === usuarioCarreraId) {
            setAbierto(false);
            return;
        }
        if (usePlanificacionStore.getState().dirty) {
            const confirmado = window.confirm(
                'Hay cambios sin guardar en la planificación. Si cambiás de carrera se descartan. ¿Querés continuar?',
            );
            if (!confirmado) return;
        }
        setUsuarioCarreraId(usuarioCarreraIdNueva);
        usePlanificacionStore.getState().limpiarStore();
        setAbierto(false);
    };

    const opciones = (
        <>
            <p className="label px-3 py-1.5" role="presentation">Cambiar carrera</p>
            {carreras.map((c) => {
                const activa = c.usuarioCarreraId === usuarioCarreraId;
                return (
                    <button
                        key={c.usuarioCarreraId}
                        type="button"
                        role="menuitemradio"
                        aria-checked={activa}
                        onClick={() => seleccionarCarrera(c.usuarioCarreraId)}
                        className={cn(
                            'flex w-full items-center gap-2 truncate rounded-control px-3 py-2 text-left text-sm transition-colors',
                            'focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                            activa
                                ? 'bg-accent-primary/10 text-accent-text'
                                : 'text-text-default hover:bg-bg-surface-secondary',
                        )}
                        title={c.carrera?.nombre ?? ''}
                    >
                        <span
                            className={cn(
                                'h-2 w-2 shrink-0 rounded-full',
                                activa ? 'bg-accent-text' : 'bg-status-neutral',
                            )}
                        />
                        <span className="truncate">{c.carrera?.nombre ?? ''}</span>
                    </button>
                );
            })}
        </>
    );

    // El menú se porta a <body>: el aside tiene overflow-hidden y z-40, y el menú debe quedar por encima del contenido.
    const menu = createPortal(
        <AnimatePresence>
            {abierto && (
                <motion.div
                    ref={menuRef}
                    role="menu"
                    aria-label="Carreras"
                    onKeyDown={alTecladoMenu}
                    initial={collapsed ? { opacity: 0, x: -6, scale: 0.98 } : { opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                    exit={collapsed ? { opacity: 0, x: -6, scale: 0.98 } : { opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }}
                    style={{
                        left: posicion?.left ?? 0,
                        top: posicion?.top ?? 0,
                        width: collapsed ? undefined : posicion?.width,
                        transformOrigin: collapsed ? 'left top' : 'top',
                    }}
                    className={cn(
                        'fixed z-[60] space-y-0.5 rounded-card border border-hairline bg-bg-surface p-1.5 shadow-lg shadow-black/30',
                        collapsed ? 'w-60' : '',
                    )}
                >
                    {opciones}
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );

    if (collapsed) {
        return (
            <div className="relative" ref={contenedorRef}>
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={() => setAbierto((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={abierto}
                    aria-label="Cambiar carrera"
                    className="flex w-full items-center justify-center rounded-control border border-hairline px-2 py-2 text-text-muted transition-colors hover:bg-bg-surface-secondary hover:text-text-default focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page"
                    title={carreraActiva?.carrera?.nombre ?? 'Seleccionar carrera'}
                >
                    <Icon name="school" className="h-5 w-5 text-accent-text" />
                </button>

                {menu}
            </div>
        );
    }

    return (
        <div className="relative" ref={contenedorRef}>
            <p className="mb-1.5 px-1">Carrera activa</p>
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setAbierto((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={abierto}
                className="flex w-full items-center gap-2 rounded-control border border-hairline px-3 py-2 text-left text-sm font-medium text-text-default transition-colors hover:bg-bg-surface-secondary focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page"
                title={carreraActiva?.carrera?.nombre ?? 'Seleccionar carrera'}
            >
                <Icon name="school" className="h-4 w-4 shrink-0 text-accent-text" />
                <span className="flex-1 truncate">
                    {carreraActiva?.carrera?.nombre ?? 'Carrera'}
                </span>
                <motion.span
                    className="inline-flex shrink-0"
                    animate={{ rotate: abierto ? 180 : 0 }}
                    transition={MOTION_SPRING}
                >
                    <Icon name="chevron" className="h-4 w-4 shrink-0 text-text-muted" />
                </motion.span>
            </button>

            {menu}
        </div>
    );
}
