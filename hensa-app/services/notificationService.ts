// services/notificationService.ts
import api from './api';
import { getSocket } from './socketService';
import { Notification } from '../types';

// ─── API REST ─────────────────────────────────────────────────────────────────

export const getNotifications = async (): Promise<Notification[]> => {
  const { data } = await api.get<Notification[]>('/notifications');
  return data;
};

export const markAsRead = async (id: number): Promise<void> => {
  await api.patch(`/notifications/${id}/lu`);
};

export const markAllAsRead = async (): Promise<void> => {
  await api.patch('/notifications/lire-tout');
};

export const deleteNotification = async (id: number): Promise<void> => {
  await api.delete(`/notifications/${id}`);
};

export const deleteAllNotifications = async (): Promise<void> => {
  await api.delete('/notifications');
};

// ─── Socket : nouvelles notifications en temps réel ──────────────────────────

/**
 * S'abonne aux notifications poussées par le serveur via Socket.IO.
 * Retourne une fonction de nettoyage à utiliser dans useEffect.
 *
 * @example
 * useEffect(() => {
 *   return subscribeToNotifications((notif) => {
 *     setNotifications(prev => [notif, ...prev]);
 *   });
 * }, []);
 */
export const subscribeToNotifications = (
  onNew: (notif: Notification) => void,
): (() => void) => {
  const socket = getSocket();
  socket.on('new_notification', onNew);
  return () => socket.off('new_notification', onNew);
};