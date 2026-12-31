import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '../lib/motion';
import { AuthPreviewPanel } from '../components/auth/AuthPreviewPanel';

export function AuthLayout() {
    const location = useLocation();
    return (
        <div className="flex min-h-dvh bg-bg-page lg:h-dvh lg:overflow-hidden">
            <div className="flex w-full flex-col lg:h-full lg:w-[46%] lg:min-h-0">
                <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:overflow-y-auto lg:px-12 lg:py-6">
                    <div className="w-full max-w-[420px]">
                        <div className="mb-8 flex items-center gap-2">
                            <span
                                aria-hidden="true"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-accent-primary font-serif text-sm font-semibold text-accent-foreground"
                            >
                                SU
                            </span>
                            <span className="text-sm font-semibold leading-tight text-text-default">
                                Seguimiento Universitario
                            </span>
                        </div>
                        <motion.div
                            key={location.pathname}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE }}
                        >
                            <Outlet />
                        </motion.div>
                    </div>
                </main>
            </div>

            <AuthPreviewPanel />
        </div>
    );
}
