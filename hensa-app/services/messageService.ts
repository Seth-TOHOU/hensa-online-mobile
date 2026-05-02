import { Conversation, Message, MediaFile } from '../types';
import { buildFormData } from '../utils/fileUtils';

export const getConversations = async (): Promise<Conversation[]> => {
  return [
    {
      id: 1,
      type: 'PRIVEE',
      date_creation: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      participant: { id: 5, nom: 'TOKPEME', prenom: 'Borgia', photo: null, role: 'ENSEIGNANT' },
      last_message: 'Bonjour, pouvez-vous confirmer les horaires ?',
      last_message_date: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
      unread_count: 2,
    },
    {
      id: 2,
      type: 'PRIVEE',
      date_creation: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      participant: { id: 6, nom: 'AÏKOU', prenom: 'Jean', photo: null, role: 'ENSEIGNANT' },
      last_message: '📎 Document partagé',
      last_message_date: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      unread_count: 0,
    },
    {
      id: 3,
      type: 'GROUPE',
      date_creation: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
      participant: { id: 9, nom: 'GROUPE', prenom: 'Licence 3 Dev Web', photo: null, role: 'ETUDIANT' },
      last_message: 'Le cours de demain est annulé',
      last_message_date: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      unread_count: 5,
    },
  ];
};

const MOCK_MESSAGES: Record<number, Message[]> = {
  1: [
    {
      id: 1,
      contenu: 'Bonjour ! Comment puis-je vous aider ?',
      date_envoi: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      conversation_id: 1,
      expediteur_id: 5,
      lu: true,
    },
    {
      id: 2,
      contenu: 'Pouvez-vous me partager le programme du semestre ?',
      date_envoi: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
      conversation_id: 1,
      expediteur_id: 1,
      lu: true,
    },
    {
      id: 3,
      contenu: 'Voici le document :',
      date_envoi: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
      conversation_id: 1,
      expediteur_id: 5,
      lu: true,
      media: {
        uri:  'https://www.w3.org/WAI/WCAG21/Techniques/pdf/sample.pdf',
        url:  'https://www.w3.org/WAI/WCAG21/Techniques/pdf/sample.pdf',
        name: 'programme_semestre.pdf',
        type: 'application/pdf',
        size: 204800,
      },
    },
    {
      id: 4,
      contenu: 'Consultez aussi ce lien : https://hensa.edu/calendrier',
      date_envoi: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
      conversation_id: 1,
      expediteur_id: 5,
      lu: true,
    },
    {
      id: 5,
      contenu: 'Bonjour, pouvez-vous confirmer les horaires ?',
      date_envoi: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
      conversation_id: 1,
      expediteur_id: 1,
      lu: false,
    },
  ],
  2: [
    {
      id: 10,
      contenu: 'Bonjour Jean, j\'ai une question sur le cours.',
      date_envoi: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
      conversation_id: 2,
      expediteur_id: 1,
      lu: true,
    },
    {
      id: 11,
      contenu: 'Bien sûr, je vous écoute.',
      date_envoi: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      conversation_id: 2,
      expediteur_id: 6,
      lu: true,
    },
    {
      id: 12,
      contenu: 'Voici le document de référence.',
      date_envoi: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(),
      conversation_id: 2,
      expediteur_id: 6,
      lu: true,
      media: {
        uri:  'https://www.w3.org/WAI/WCAG21/Techniques/pdf/sample.pdf',
        url:  'https://www.w3.org/WAI/WCAG21/Techniques/pdf/sample.pdf',
        name: 'cours_reference.pdf',
        type: 'application/pdf',
        size: 102400,
      },
    },
  ],
  3: [
    {
      id: 20,
      contenu: 'Bonjour à tous ! Rappel : réunion demain à 10h.',
      date_envoi: new Date(Date.now() - 1000 * 60 * 60 * 25).toISOString(),
      conversation_id: 3,
      expediteur_id: 5,
      lu: true,
    },
    {
      id: 21,
      contenu: 'Le cours de demain est annulé, désolé pour le dérangement.',
      date_envoi: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      conversation_id: 3,
      expediteur_id: 5,
      lu: false,
    },
    {
      id: 22,
      contenu: 'Merci pour l\'information 👍',
      date_envoi: new Date(Date.now() - 1000 * 60 * 60 * 23).toISOString(),
      conversation_id: 3,
      expediteur_id: 1,
      lu: false,
    },
  ],
};

export const getMessages = async (conversationId: number): Promise<Message[]> => {
  await new Promise((r) => setTimeout(r, 300)); // simule latence réseau
  return MOCK_MESSAGES[conversationId] ?? [];
};

// export const getMessages = async (conversationId: number): Promise<Message[]> => {
//   return [
//     {
//       id: 1,
//       contenu: 'Bonjour ! Comment puis-je vous aider ?',
//       date_envoi: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
//       conversation_id: conversationId,
//       expediteur_id: 5,
//       lu: true,
//     },
//     {
//       id: 2,
//       contenu: 'Pouvez-vous me partager le programme du semestre ?',
//       date_envoi: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
//       conversation_id: conversationId,
//       expediteur_id: 1,
//       lu: true,
//     },
//     {
//       id: 3,
//       contenu: 'Voici le document du semestre :',
//       date_envoi: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
//       conversation_id: conversationId,
//       expediteur_id: 5,
//       lu: true,
//       media: {
//         uri: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/sample.pdf',
//         url: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/sample.pdf',
//         name: 'programme_semestre.pdf',
//         type: 'application/pdf',
//         size: 204800,
//       },
//     },
//     {
//       id: 4,
//       contenu: 'Consultez aussi ce lien : https://hensa.edu/calendrier',
//       date_envoi: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
//       conversation_id: conversationId,
//       expediteur_id: 5,
//       lu: true,
//     },
//     {
//       id: 5,
//       contenu: 'Bonjour, pouvez-vous confirmer les horaires ?',
//       date_envoi: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
//       conversation_id: conversationId,
//       expediteur_id: 1,
//       lu: false,
//     },
//   ];
// };

export const sendMessage = async (
  conversationId: number,
  contenu: string,
  media?: MediaFile,
): Promise<Message> => {
  // Mock — quand le back arrive :
  // const form = buildFormData({ contenu, conversation_id: String(conversationId) }, media);
  // const res = await api.post('/messages', form, {
  //   headers: { 'Content-Type': 'multipart/form-data' },
  // });
  // return res.data;
  return {
    id: Date.now(),
    contenu,
    date_envoi: new Date().toISOString(),
    conversation_id: conversationId,
    expediteur_id: 1,
    lu: false,
    media: media ? { ...media, url: media.uri } : undefined,
  };
};