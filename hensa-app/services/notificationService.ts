import { Notification } from '../types';

export const getNotifications = async (): Promise<Notification[]> => {
  return [
    {
      id: 43,
      user_id: 1,
      type: 'announcement',
      titre: 'CCCC',
      message: 'CCCCCC',
      lien: '/annonces',
      entite_id: 47,
      lu: false,
      created_at: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    },
    {
      id: 19,
      user_id: 1,
      type: 'announcement',
      titre: 'Rentrée académique 2025-2026',
      message: 'La rentrée académique est prévue pour le 15 septembre 2025.',
      lien: '/annonces',
      entite_id: 11,
      lu: false,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: 20,
      user_id: 1,
      type: 'like',
      titre: 'TOKPEME Borgia a aimé votre publication',
      message: 'Bienvenue sur HENSA ! La plateforme officielle...',
      lien: '/feed',
      entite_id: 1,
      lu: false,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
    {
      id: 21,
      user_id: 1,
      type: 'comment',
      titre: 'AÏKOU Jean a commenté votre publication',
      message: 'Très bonne initiative, bravo à toute l\'équipe !',
      lien: '/feed',
      entite_id: 1,
      lu: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    },
    {
      id: 22,
      user_id: 1,
      type: 'message',
      titre: 'Nouveau message de TOKPEME Borgia',
      message: 'Bonjour, pouvez-vous me confirmer les horaires ?',
      lien: '/messages',
      entite_id: 1,
      lu: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    },
    {
      id: 23,
      user_id: 1,
      type: 'announcement',
      titre: 'Semaine culturelle HENSA',
      message: 'La semaine culturelle se tiendra du 24 au 28 février.',
      lien: '/annonces',
      entite_id: 18,
      lu: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    },
  ];
};

export const markAsRead = async (id: number): Promise<void> => {
  // mock — sera remplacé par appel API
};

export const markAllAsRead = async (): Promise<void> => {
  // mock — sera remplacé par appel API
};

export const deleteNotification = async (id: number): Promise<void> => {
  // mock — sera remplacé par appel API
};