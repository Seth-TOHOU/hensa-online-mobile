// hooks/useLocalNotification.ts
import { useEffect, useRef } from 'react';
import * as ExpoNotifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Notification, NotificationType } from '../types';

// ─── Config globale (à appeler UNE fois au démarrage de l'app) ────────────────

/**
 * Initialise expo-notifications.
 * À placer dans App.tsx ou le layout racine.
 */
export const setupLocalNotifications = async (): Promise<void> => {
  // Comportement quand l'app est au premier plan
  ExpoNotifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert:   true,
      shouldPlaySound:   true,
      shouldSetBadge:    true,
      shouldShowBanner:  true,
      shouldShowList:    true,
    }),
  });

  // Demande de permission (Android 13+ / iOS)
  if (Platform.OS !== 'web') {
    const { status } = await ExpoNotifications.requestPermissionsAsync();
    if (status !== 'granted') {
      console.warn('⚠️ Permission notifications refusée');
    }
  }
};

// ─── Titres / corps par type ──────────────────────────────────────────────────

const NOTIF_LABELS: Record<NotificationType, { title: string }> = {
  announcement: { title: '📢 Annonce' },
  like:         { title: '❤️ Like' },
  comment:      { title: '💬 Commentaire' },
  message:      { title: '✉️ Message' },
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Affiche une notification locale chaque fois que `newNotif` change.
 *
 * @param newNotif - La dernière notification reçue via socket (ou null).
 *
 * @example
 * // Dans NotificationsScreen ou un Provider global :
 * const [latest, setLatest] = useState<Notification | null>(null);
 * useLocalNotification(latest);
 *
 * // Brancher sur le socket :
 * useEffect(() => subscribeToNotifications(setLatest), []);
 */
export const useLocalNotification = (newNotif: Notification | null): void => {
  const lastIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!newNotif) return;
    // Éviter les doublons si le composant re-render avec le même objet
    if (lastIdRef.current === newNotif.id) return;
    lastIdRef.current = newNotif.id;

    const label = NOTIF_LABELS[newNotif.type] ?? { title: '🔔 Notification' };

    ExpoNotifications.scheduleNotificationAsync({
      content: {
        title: label.title,
        body:  newNotif.message ?? newNotif.titre,
        data:  { id: newNotif.id, type: newNotif.type, entite_id: newNotif.entite_id },
      },
      trigger: null, // immédiat
    });
  }, [newNotif]);
};