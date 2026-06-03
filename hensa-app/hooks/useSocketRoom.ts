import { useEffect } from 'react';
import { joinConversation, leaveConversation } from '../services/socketService';

export const useSocketRoom = (conversationId: number): void => {
  useEffect(() => {
    if (!conversationId) return;
    joinConversation(conversationId);
    return () => leaveConversation(conversationId);
  }, [conversationId]);
};