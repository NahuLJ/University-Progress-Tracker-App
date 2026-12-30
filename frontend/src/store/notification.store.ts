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

export const useNotificationStore = create<NotificationState>((set) => ({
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
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    }, duration);
  },
  removeNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },
}));
