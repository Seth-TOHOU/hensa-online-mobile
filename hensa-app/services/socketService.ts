import { io, Socket } from 'socket.io-client';

// ─── Configuration ────────────────────────────────────────────────────────────

const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '')
  ?? 'http://localhost:5000';

// ─── Singleton ────────────────────────────────────────────────────────────────

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports:           ['websocket'],
      reconnection:         true,
      reconnectionDelay:    1000,
      reconnectionAttempts: 10,
    });
  }
  return socket;
};

/**
 * Connecte le socket et rejoint les rooms de l'utilisateur.
 *
 * CORRECTION : si le socket est déjà connecté au moment de l'appel
 * (cas typique quand connectSocket est appelé après un retour de navigation
 * ou une reconnexion), le callback `on('connect')` ne se déclenche plus —
 * on émet donc join/join_user immédiatement dans ce cas.
 */
export const connectSocket = (role: string, userId: number): void => {
  const s = getSocket();

  // Fonction partagée pour rejoindre les rooms
  const joinRooms = () => {
    s.emit('join',      { role });    // room ALL + room du rôle
    s.emit('join_user', { userId }); // room privée user_X
    console.log('🟢 Socket rooms rejointes — role:', role, 'userId:', userId);
  };

  // ✅ Si déjà connecté : émettre immédiatement sans attendre 'connect'
  if (s.connected) {
    joinRooms();
  }

  // ✅ Écouter les (re)connexions futures pour ré-émettre les joins
  // (reconnexion réseau, retour du background, etc.)
  s.off('connect'); // éviter les doublons si connectSocket est appelé plusieurs fois
  s.on('connect', () => {
    console.log('🟢 Socket connecté:', s.id);
    joinRooms();
  });

  s.on('disconnect', () => {
    console.log('🔴 Socket déconnecté');
  });

  s.on('connect_error', (err) => {
    console.log('⚠️ Socket erreur:', err.message);
  });
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// ─── Événements Publications ──────────────────────────────────────────────────

export type SocketLikePayload = {
  pubId:    number;
  nb_likes: number;
  userId:   number;
  liked:    boolean;
};

export type SocketCommentPayload = {
  pubId:   number;
  comment: any;
};

export type SocketDeletePayload = {
  id: number;
};

// ─── Événements Chat ──────────────────────────────────────────────────────────

export const joinConversation = (conversationId: number): void => {
  getSocket().emit('join_conv', { convId: conversationId }); // ✅
};
export const leaveConversation = (conversationId: number): void => {
  getSocket().emit('leave_conv', { convId: conversationId }); // ✅
};


export type SocketMessagePayload = {
  convId:  number;
  message: any;
};

export type SocketDeleteMessagePayload = {
  convId: number;
  msgId:  number;
};

export type SocketReadPayload = {
  convId:     number;
  userId:     number;
  lastReadId: number;
};

export type SocketNewConversationPayload = {
  id:                number;
  type:              string;
  participant:       any;
  unread_count:      number;
  last_message:      string | null;
  last_message_date: string | null;
};