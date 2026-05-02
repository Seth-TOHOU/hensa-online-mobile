import { io, Socket } from 'socket.io-client';
import { Publication, PublicationRaw } from '../types';

// ─── Configuration ────────────────────────────────────────────────────────────

const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '')
  ?? 'http://localhost:5000';

// ─── Singleton ────────────────────────────────────────────────────────────────
// Un seul socket partagé dans toute l'app

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports:        ['websocket'],  // évite le long-polling qui cause des problèmes sur mobile
      reconnection:      true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });
  }
  return socket;
};

export const connectSocket = (role: string, userId: number): void => {
  const s = getSocket();

  s.on('connect', () => {
    console.log('🟢 Socket connecté:', s.id);
    s.emit('join', { role });        // rejoint les rooms ALL + role
    s.emit('join_user', { userId }); // rejoint la room privée user_X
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
  pubId:    number;
  comment:  any;
};

export type SocketDeletePayload = {
  id: number;
};
