import { motion } from 'motion/react';
import { useNotificationStore } from '../../store/notification.store';
import { MOTION_DURATION, MOTION_EASE } from '../../lib/motion';

const icons: Record<string, React.ReactNode> = {
  success: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
  ),
  error: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
    </svg>
  ),
  info: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
    </svg>
  ),
};

const styles: Record<string, string> = {
  success: 'border-status-success/40 text-status-success',
  error: 'border-status-danger/40 text-status-danger',
  info: 'border-accent-primary/40 text-accent-text',
};

export function Snackbar() {
  const notifications = useNotificationStore((s) => s.notifications);
  const removeNotification = useNotificationStore((s) => s.removeNotification);

  if (notifications.length === 0) return null;

  const elevado = notifications.some((n) => n.aboveStickyBar);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className={`pointer-events-none fixed right-4 z-[100] flex max-w-sm flex-col gap-3 sm:right-6 ${
        elevado ? 'bottom-24' : 'bottom-4 sm:bottom-6'
      }`}
    >
      {notifications.map((n) => (
        <motion.div
          key={n.id}
          layout
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={
            n.exiting
              ? { opacity: 0, x: 24, scale: 0.98 }
              : { opacity: 1, x: 0, y: 0, scale: 1 }
          }
          transition={{
            duration: n.exiting ? MOTION_DURATION.exit : MOTION_DURATION.base,
            ease: MOTION_EASE,
          }}
          className={`flex min-h-14 items-center gap-3 rounded-md border bg-bg-surface px-3 py-2.5 shadow-lg ${
            n.exiting ? 'pointer-events-none' : 'pointer-events-auto'
          } ${styles[n.type]}`}
          role={n.type === 'error' ? 'alert' : 'status'}
        >
          <div className="shrink-0">{icons[n.type]}</div>
          <p className="flex-1 text-sm leading-snug">{n.message}</p>
          {n.action && (
            <button
              type="button"
              disabled={n.exiting}
              onClick={() => {
                if (n.exiting) return;
                n.action?.onClick();
                removeNotification(n.id);
              }}
              className="inline-flex min-h-11 shrink-0 items-center rounded-control px-2 text-sm font-semibold text-current underline underline-offset-2 transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-current disabled:opacity-50"
            >
              {n.action.label}
            </button>
          )}
          <button
            type="button"
            disabled={n.exiting}
            onClick={() => {
              if (n.exiting) return;
              removeNotification(n.id);
            }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-current opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-current disabled:opacity-50"
            aria-label="Cerrar"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </motion.div>
      ))}
    </div>
  );
}
