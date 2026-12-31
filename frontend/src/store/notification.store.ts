import { create } from 'zustand';

export type NotificationType = 'success' | 'error' | 'info';

export interface NotificationAction {
  label: string;
  onClick: () => void;
}

export interface NotificationOptions {
  action?: NotificationAction;
  duration?: number;
  aboveStickyBar?: boolean;
}

interface Notification {
  id: string;
  message: string;
  type: NotificationType;
  action?: NotificationAction;
  aboveStickyBar?: boolean;
  exiting?: boolean;
}

interface NotificationState {
  notifications: Notification[];
  addNotification: (
    message: string,
    type?: NotificationType,
    options?: NotificationOptions,
  ) => void;
  removeNotification: (id: string) => void;
}

let counter = 0;

const NOTIFICATION_EXIT_MS = 240;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  addNotification: (message, type = 'info', options) => {
    const id = `notif-${++counter}`;
    set((state) => ({
      notifications: [
        ...state.notifications,
        {
          id,
          message,
          type,
          action: options?.action,
          aboveStickyBar: options?.aboveStickyBar,
        },
      ],
    }));
    const duration =
      options?.duration ?? (options?.action ? 6000 : type === 'error' ? 5000 : 3000);
    setTimeout(() => {
      get().removeNotification(id);
    }, duration);
  },
  removeNotification: (id) => {
    const actual = get().notifications.find((n) => n.id === id);
    if (!actual || actual.exiting) return;
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, exiting: true } : n,
      ),
    }));
    setTimeout(() => {
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    }, NOTIFICATION_EXIT_MS);
  },
}));
