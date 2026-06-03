import { createContext, useContext, useEffect, useState, useRef, FC, ReactNode } from 'react';
import { Socket } from 'socket.io-client';
import { connectSocket, disconnectSocket, getSocket } from '../services/socketService';

interface SocketCtx {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketCtx>({ socket: null, connected: false });

export const SocketProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [connected, setConnected] = useState(false);
  const [socket, setSocket]       = useState<Socket | null>(null);

  useEffect(() => {
    let mounted = true;

    connectSocket().then((s) => {
      if (!mounted) return;
      setSocket(s);

      s.on('connect',    () => { if (mounted) setConnected(true); });
      s.on('disconnect', () => { if (mounted) setConnected(false); });

      // Rejoindre la room personnelle pour les notifications (badge, new_conversation)
      // Le serveur lit socket.handshake.auth.token pour identifier l'utilisateur
      // et joint automatiquement user_N — rien à émettre ici si tu gères ça côté serveur.
      // Si non, décommente :
      // s.emit('join_user_room');
    }).catch(console.error);

    return () => {
      mounted = false;
      disconnectSocket();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);