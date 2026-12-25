import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { AppNotification } from '../types';

export const notificationService = {
  getNotifications: async (): Promise<AppNotification[]> => {
    return apiRequest('GET', '/notifications', null, () => {
      return mockStorage.getNotifications();
    });
  },

  markAsRead: async (id: string): Promise<AppNotification[]> => {
    return apiRequest('PATCH', `/notifications/${id}/read`, null, () => {
      const notifs = mockStorage.getNotifications();
      const updated = notifs.map((n) => (n.id === id ? { ...n, read: true } : n));
      mockStorage.setNotifications(updated);
      return updated;
    });
  },

  markAllAsRead: async (): Promise<AppNotification[]> => {
    return apiRequest('POST', '/notifications/mark-all-read', null, () => {
      const notifs = mockStorage.getNotifications();
      const updated = notifs.map((n) => ({ ...n, read: true }));
      mockStorage.setNotifications(updated);
      return updated;
    });
  },
};
