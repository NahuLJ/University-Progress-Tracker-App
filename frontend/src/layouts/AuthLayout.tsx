import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from '../lib/motion';
import { AuthPreviewPanel } from '../components/auth/AuthPreviewPanel';
import logoMark from '../assets/logo-mark.png';

export function AuthLayout() {
    const location = useLocation();
    return (
        <div className="flex min-h-dvh bg-bg-page lg:h-dvh lg:overflow-hidden">
            <div className="flex w-full flex-col lg:h-full lg:w-[46%] lg:min-h-0">
                <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:overflow-y-auto lg:px-12 lg:py-6">
                    <div className="w-full max-w-[420px]">
                        <div className="mb-8 flex items-center gap-2.5">
                            <img
                                src={logoMark}
                                alt=""
                                aria-hidden="true"
                                className="h-10 w-10 shrink-0 rounded-control object-contain"
                            />
                            <span className="flex flex-col leading-tight">
                                <span className="text-base font-semibold text-text-default">UniTrack</span>
                                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-text-muted">
                                    Seguimiento Universitario
                                </span>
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
