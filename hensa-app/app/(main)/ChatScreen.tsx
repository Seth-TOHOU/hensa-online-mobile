import { FC, useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  Alert,
  Linking,
  Image,
  StatusBar,
  Keyboard,
  Clipboard,
  StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';
import { Message, MediaFile } from '../../types';
import { getMessages, sendMessage, markAsRead } from '../../services/messageService';
import {
  getSocket,
  joinConversation,
  leaveConversation,
  SocketMessagePayload,
  SocketDeleteMessagePayload,
  SocketReadPayload,
} from '../../services/socketService';
import useAuthStore from '../../store/authStore';
import MediaPicker from '../../components/MediaPicker';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import { useTheme } from '../../theme/ThemeContext';

type Route   = RouteProp<MainStackParamList, 'Chat'>;
type NavProp = NativeStackNavigationProp<MainStackParamList, 'Chat'>;

const API_URL = "http://192.168.1.12:5000";

const AVATAR_COLORS = ['#1A73E8','#7C3AED','#059669','#DC2626','#D97706','#0891B2'];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

const parseDate = (raw: string | null | undefined): string => {
  if (!raw) return new Date().toISOString();
  const normalized = raw.replace(' ', 'T').replace(/(\.\d+)?$/, (m) => m || 'Z');
  const d = new Date(normalized);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

const formatTime = (raw: string | null | undefined): string => {
  const d = new Date(parseDate(raw));
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
};

const formatSize = (bytes?: number) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
};

const formatUri = (uri?: string) => {
  if (!uri) return '';
  if (uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('file://') || uri.startsWith('content://')) {
    return uri;
  }
  return `${API_URL}${uri}`;
};

// ── Menu contextuel ─────────────────────────────────────────────
interface ContextMenuProps {
  visible:   boolean;
  message:   Message | null;
  isMine:    boolean;
  colors:    ReturnType<typeof useTheme>['colors'];
  onCopy:    () => void;
  onDelete:  () => void;
  onClose:   () => void;
}

const ContextMenu: FC<ContextMenuProps> = ({
  visible, message, isMine, colors, onCopy, onDelete, onClose,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <TouchableOpacity style={styles.ctxOverlay} activeOpacity={1} onPress={onClose}>
      <View style={[styles.ctxMenu, { backgroundColor: colors.background, borderColor: colors.border }]}>
        {message?.contenu && (
          <View style={[styles.ctxPreview, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.ctxPreviewText, { color: colors.textLight }]} numberOfLines={2}>
              {message.contenu}
            </Text>
          </View>
        )}
        {message?.contenu && (
          <TouchableOpacity style={styles.ctxItem} onPress={onCopy} activeOpacity={0.7}>
            <Ionicons name="copy-outline" size={20} color={colors.text} />
            <Text style={[styles.ctxLabel, { color: colors.text }]}>Copier le texte</Text>
          </TouchableOpacity>
        )}
        {isMine && (
          <>
            <View style={[styles.ctxDivider, { backgroundColor: colors.border }]} />
            <TouchableOpacity style={styles.ctxItem} onPress={onDelete} activeOpacity={0.7}>
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
              <Text style={[styles.ctxLabel, { color: '#EF4444' }]}>Supprimer</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </TouchableOpacity>
  </Modal>
);

// ── Bulle de message ─────────────────────────────────────────
interface BubbleProps {
  message:          Message;
  isMine:           boolean;
  isGroup:          boolean;
  senderName:       string;
  onImagePress:     (uri: string) => void;
  onDocPress:       (uri: string, name: string) => void;
  onLongPress:      (message: Message) => void;
  colors:           ReturnType<typeof useTheme>['colors'];
  showAvatar:       boolean;
  participantName:  string;
  participantId:    number;
  participantPhoto: string | null;
}

const MessageBubble: FC<BubbleProps> = ({
  message, isMine, isGroup, senderName,
  onImagePress, onDocPress, onLongPress,
  colors, showAvatar, participantName, participantId, participantPhoto,
}) => {
  const backendImages: string[] = (message as any).images || [];
  const backendFiles: any[] = (message as any).fichiers || [];

  const hasOptimisticImage = !!message.media && message.media.type?.includes('image');
  const hasOptimisticDoc = !!message.media && !hasOptimisticImage;

  const hasImages = backendImages.length > 0 || hasOptimisticImage;
  const hasDocs = backendFiles.length > 0 || hasOptimisticDoc;
  const hasMedia = hasImages || hasDocs;
  const hasText  = !!message.contenu;
  const isPending = message.id < 0;

  const bubbleBg   = isMine ? colors.primary : colors.card;
  const bubbleText = isMine ? '#fff' : colors.text;
  const timeColor  = isMine ? 'rgba(255,255,255,0.65)' : colors.textLight;

  const nameToUse = participantName.trim() || "Utilisateur";

  return (
    <View style={[styles.bubbleRow, isMine ? styles.bubbleRowMine : styles.bubbleRowOther]}>
      {!isMine && (
        <View style={styles.avatarSlot}>
          {showAvatar ? (
            <AvatarPlaceholder
              nom={nameToUse.split(' ').pop() ?? ''}
              prenom={nameToUse.split(' ')[0] ?? ''}
              userId={participantId}
              photoProfil={participantPhoto}         
              size={26}
              fontSize={9}
              backgroundColor={getAvatarColor(participantId)}
            />
          ) : (
            <View style={{ width: 26 }} />
          )}
        </View>
      )}

      <View style={[styles.bubbleOuter, isMine ? styles.bubbleOuterMine : styles.bubbleOuterOther, isPending && { opacity: 0.8 }]}>
        {isGroup && !isMine && showAvatar && (
          <Text style={[styles.senderName, { color: getAvatarColor(participantId) }]}>
            {senderName}
          </Text>
        )}

        {hasImages && (
          <View style={styles.mediaContainer}>
            {/* Image Optimiste (pendant l'envoi) */}
            {hasOptimisticImage && (
              <TouchableOpacity
                onPress={() => onImagePress(formatUri(message.media!.url ?? message.media!.uri))}
                onLongPress={() => onLongPress(message)}
                activeOpacity={0.92}
              >
                <View style={[styles.imageWrapper, !hasText && { borderBottomLeftRadius: isMine ? 16 : 4, borderBottomRightRadius: isMine ? 4 : 16 }]}>
                  <Image source={{ uri: formatUri(message.media!.url ?? message.media!.uri) }} style={{ width: 230, height: 160 }} resizeMode="cover" />
                  <View style={styles.imageOverlay}>
                    <View style={styles.imageZoomIcon}>
                      <Ionicons name="expand-outline" size={12} color="#fff" />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )}

            {/* Images réelles venant du Backend (Socket OU Historique API) */}
            {((message as any).images || (message as any).fichiers || []).map((img: any, index: number) => {
              let pointEntreeUri = '';
              
              if (typeof img === 'string') {
                pointEntreeUri = img;
              } else if (img && typeof img === 'object') {
                pointEntreeUri = img.url || img.chemin || img.path || img.fichier_url || '';
                
                const mime = (img.mimetype || img.type || '').toLowerCase();
                const nom = (img.nom_original || img.name || '').toLowerCase();
                const estUneImage = mime.includes('image') || nom.endsWith('.jpg') || nom.endsWith('.jpeg') || nom.endsWith('.png') || nom.endsWith('.webp');
                
                if (!estUneImage && (message as any).images?.length === 0) {
                  return null;
                }
              }

              if (!pointEntreeUri || pointEntreeUri === 'undefined') return null;

              // 1. RECONSTRUCTION ET REMPLACEMENT DE LOCALHOST
              let uriFinale = pointEntreeUri;

              // Si l'URL commence par http://localhost ou http://127.0.0.1, on la remplace par ton API_URL (avec la bonne IP)
              if (uriFinale.includes('localhost:5000') || uriFinale.includes('127.0.0.1:5000')) {
                uriFinale = uriFinale.replace('http://localhost:5000', API_URL).replace('http://127.0.0.1:5000', API_URL);
              } else if (!uriFinale.startsWith('http://') && !uriFinale.startsWith('https://') && !uriFinale.startsWith('file://')) {
                // Si c'est un chemin relatif (ex: /uploads/messages/...), on ajoute l'API_URL de manière propre
                const cleanApiUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
                const cleanPath = uriFinale.startsWith('/') ? uriFinale : `/${uriFinale}`;
                uriFinale = `${cleanApiUrl}${cleanPath}`;
              }

              return (
                <TouchableOpacity
                  key={`img-${index}`}
                  onPress={() => onImagePress(uriFinale)}
                  onLongPress={() => onLongPress(message)}
                  activeOpacity={0.92}
                  style={index > 0 || hasOptimisticImage ? { marginTop: 4 } : null}
                >
                  <View style={[styles.imageWrapper, !hasText && { borderBottomLeftRadius: isMine ? 16 : 4, borderBottomRightRadius: isMine ? 4 : 16 }]}>
                    <Image 
                      source={{ uri: uriFinale }} 
                      style={{ width: 230, height: 160 }} 
                      resizeMode="cover" 
                      onError={(e) => console.log(`[Erreur Image] Échec sur l'URL corrigée : ${uriFinale}`, e.nativeEvent.error)}
                    />
                    <View style={styles.imageOverlay}>
                      <View style={styles.imageZoomIcon}>
                        <Ionicons name="expand-outline" size={12} color="#fff" />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {hasDocs && (
          <View style={styles.mediaContainer}>
            {hasOptimisticDoc && (
              <TouchableOpacity
                style={[styles.docCard, { backgroundColor: isMine ? 'rgba(255,255,255,0.14)' : `${colors.primary}10`, borderColor: isMine ? 'rgba(255,255,255,0.18)' : `${colors.primary}22` }]}
                onPress={() => onDocPress(formatUri(message.media!.url ?? message.media!.uri), message.media!.name ?? 'Document')}
                onLongPress={() => onLongPress(message)}
                activeOpacity={0.8}
              >
                <View style={[styles.docIconWrap, { backgroundColor: isMine ? 'rgba(255,255,255,0.18)' : `${colors.primary}18` }]}>
                  <Ionicons name="document-text" size={20} color={isMine ? '#fff' : colors.primary} />
                </View>
                <View style={styles.docInfo}>
                  <Text style={[styles.docName, { color: isMine ? '#fff' : colors.text }]} numberOfLines={2}>
                    {message.media!.name ?? 'Document'}
                  </Text>
                  {message.media!.size && (
                    <Text style={[styles.docSize, { color: isMine ? 'rgba(255,255,255,0.6)' : colors.textLight }]}>
                      {formatSize(message.media!.size)}
                    </Text>
                  )}
                </View>
                <Ionicons name="download-outline" size={16} color={isMine ? 'rgba(255,255,255,0.8)' : colors.primary} />
              </TouchableOpacity>
            )}

            {backendFiles.map((doc, index) => (
              <TouchableOpacity
                key={`doc-${index}`}
                style={[styles.docCard, { backgroundColor: isMine ? 'rgba(255,255,255,0.14)' : `${colors.primary}10`, borderColor: isMine ? 'rgba(255,255,255,0.18)' : `${colors.primary}22`, marginTop: index > 0 ? 4 : 0 }]}
                onPress={() => onDocPress(formatUri(doc.url), doc.nom_original ?? 'Document')}
                onLongPress={() => onLongPress(message)}
                activeOpacity={0.8}
              >
                <View style={[styles.docIconWrap, { backgroundColor: isMine ? 'rgba(255,255,255,0.18)' : `${colors.primary}18` }]}>
                  <Ionicons name="document-text" size={20} color={isMine ? '#fff' : colors.primary} />
                </View>
                <View style={styles.docInfo}>
                  <Text style={[styles.docName, { color: isMine ? '#fff' : colors.text }]} numberOfLines={2}>
                    {doc.nom_original ?? 'Document'}
                  </Text>
                </View>
                <Ionicons name="download-outline" size={16} color={isMine ? 'rgba(255,255,255,0.8)' : colors.primary} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {hasText && (
          <TouchableOpacity activeOpacity={0.85} onLongPress={() => onLongPress(message)}>
            <View style={[styles.textBubble, { backgroundColor: bubbleBg }, isMine ? { borderTopLeftRadius: 16, borderTopRightRadius: hasMedia ? 16 : 4, borderBottomLeftRadius: 16, borderBottomRightRadius: 4 } : { borderTopLeftRadius: hasMedia ? 16 : 4, borderTopRightRadius: 16, borderBottomLeftRadius: 4, borderBottomRightRadius: 16 }]}>
              <Text style={[styles.bubbleText, { color: bubbleText }]}>{message.contenu}</Text>
              <View style={styles.bubbleMeta}>
                <Text style={[styles.bubbleTime, { color: timeColor }]}>
                  {formatTime(message.created_at)}
                </Text>
                {isMine && (
                  isPending
                    ? <ActivityIndicator size={10} color={timeColor} style={{ marginRight: 2 }} />
                    : <Ionicons name={message.lu ? 'checkmark-done' : 'checkmark'} size={11} color={message.lu ? '#60efff' : timeColor} />
                )}
              </View>
            </View>
          </TouchableOpacity>
        )}

        {hasMedia && !hasText && (
          <View style={[styles.mediaTimestamp, { alignSelf: isMine ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.bubbleTime, { color: colors.textLight }]}>
              {formatTime(message.created_at)}
            </Text>
            {isMine && (
              isPending
                ? <ActivityIndicator size={10} color={colors.textLight} />
                : <Ionicons name={message.lu ? 'checkmark-done' : 'checkmark'} size={11} color={message.lu ? colors.primary : colors.textLight} />
            )}
          </View>
        )}
      </View>
    </View>
  );
};

// ── Écran principal ──────────────────────────────────────────
const ChatScreen: FC = () => {
  const { colors } = useTheme();
  const insets     = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const route      = useRoute<Route>();
  const { conversationId, participantName, participantId, participantPhoto, isGroup } = route.params;

  const currentUser   = useAuthStore((s) => s.user);
  const currentUserId = currentUser?.id ?? 0;

  const [messages, setMessages]           = useState<Message[]>([]);
  const [text, setText]                   = useState('');
  const [loading, setLoading]             = useState(true);
  const [sending, setSending]             = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaFile | null>(null);
  const [showPicker, setShowPicker]       = useState(false);

  const [ctxMessage, setCtxMessage] = useState<Message | null>(null);
  const [ctxVisible, setCtxVisible] = useState(false);

  const flatListRef        = useRef<FlatList>(null);
  const pendingTempIdRef   = useRef<number | null>(null);
  const receivedMsgIds     = useRef<Set<number>>(new Set());

  // Sauvegarde des variables de scope réseau dans des refs pour éviter le re-triggering du Socket.IO
  const currentUserIdRef    = useRef(currentUserId);
  const conversationIdRef   = useRef(conversationId);

  useEffect(() => { currentUserIdRef.current = currentUserId; }, [currentUserId]);
  useEffect(() => { conversationIdRef.current = conversationId; }, [conversationId]);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => sub.remove();
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const data = await getMessages(conversationId);
      setMessages(data);
      receivedMsgIds.current = new Set(data.map((m) => m.id));
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les messages.');
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => { loadMessages(); }, [loadMessages]);

  // ── Socket.IO ────────────────────────────────────────────────────────────
  useEffect(() => {
    const socket = getSocket();
    joinConversation(conversationIdRef.current);

    const onNewMessage = (payload: SocketMessagePayload) => {
      // Sécurité absolue : On vérifie que la payload matche la conversation courante
      if (payload.convId !== conversationIdRef.current) return;

      const raw = payload.message as any;
      const resolvedAuteurId = Number(raw.auteur_id ?? raw.expediteur_id ?? raw.user_id ?? 0);
      const resolvedId = raw.id ?? raw.message_id;
      const resolvedContenu = raw.contenu ?? raw.message;

      const msg: Message = {
        ...raw,
        id: resolvedId ? Number(resolvedId) : -Date.now(),
        auteur_id: resolvedAuteurId,
        expediteur_id: resolvedAuteurId,
        contenu: resolvedContenu,
        created_at: parseDate(raw.created_at),
      };

      setMessages((prev) => {
        // Bloque le traitement direct si l'ID serveur est déjà connu (anti-doublon)
        if (receivedMsgIds.current.has(msg.id)) return prev;

        const isFromMe = resolvedAuteurId === Number(currentUserIdRef.current);

        if (isFromMe) {
          receivedMsgIds.current.add(msg.id);
          
          const tempId = pendingTempIdRef.current;
          let idx = -1;
          
          if (tempId !== null) {
            idx = prev.findIndex((m) => m.id === tempId);
          }
          
          if (idx === -1) {
            // Fallback : Trouve n'importe quel message en attente (ID négatif) avec le même contenu
            idx = prev.findIndex((m) => m.id < 0 && m.contenu === msg.contenu);
          }

          if (idx !== -1) {
            pendingTempIdRef.current = null;
            const updated = [...prev];
            updated[idx] = msg; // Remplace le message optimiste
            return updated;
          }
          
          return prev.some(m => m.id === msg.id) ? prev : [...prev, msg];
        }

        // Message provenant d'un tiers
        receivedMsgIds.current.add(msg.id);
        markAsRead(conversationIdRef.current).catch(() => {});
        
        // Nettoie l'arbre pour éviter les résidus de messages temporaires perdus
        return [...prev.filter(m => m.id > 0), msg];
      });
    };

    const onMsgRead = (payload: SocketReadPayload) => {
      if (payload.convId !== conversationIdRef.current) return;
      if (Number(payload.userId) === Number(currentUserIdRef.current)) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id <= payload.lastReadId && Number(m.auteur_id ?? m.expediteur_id) === Number(currentUserIdRef.current)
            ? { ...m, lu: true }
            : m,
        ),
      );
    };

    const onDeleteMessage = (payload: SocketDeleteMessagePayload) => {
      if (payload.convId !== conversationIdRef.current) return;
      receivedMsgIds.current.delete(payload.msgId);
      setMessages((prev) => prev.filter((m) => m.id !== payload.msgId));
    };

    socket.on('new_message',    onNewMessage);
    socket.on('msg_read',       onMsgRead);
    socket.on('delete_message', onDeleteMessage);

    return () => {
      leaveConversation(conversationIdRef.current);
      socket.off('new_message',    onNewMessage);
      socket.off('msg_read',       onMsgRead);
      socket.off('delete_message', onDeleteMessage);
    };
  }, []); // Tableau de dépendances VIDE. L'écouteur s'initialise une SEULE fois par montage d'écran.

  // ── Envoi ────────────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!text.trim() && !selectedMedia) return;
    setSending(true);

    const tempId = -Date.now();
    pendingTempIdRef.current = tempId;
    const mediaToSend = selectedMedia;
    const textToSend = text.trim();

    const optimistic: Message = {
      id: tempId,
      contenu: textToSend,
      created_at: new Date().toISOString(),
      conversation_id: conversationId,
      auteur_id: currentUserId,
      expediteur_id: currentUserId,
      lu: false,
      media: mediaToSend ? { ...mediaToSend, url: mediaToSend.uri } : undefined,
    };

    setMessages((prev) => [...prev, optimistic]);
    setText('');
    setSelectedMedia(null);

    try {
      await sendMessage(conversationId, textToSend, mediaToSend ?? undefined);
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      pendingTempIdRef.current = null;
      Alert.alert('Erreur', 'Message non envoyé. Réessayez.');
    } finally {
      setSending(false);
    }
  };

  const handleLongPress = (message: Message) => {
    if (!message.contenu && Number(message.auteur_id ?? message.expediteur_id) !== Number(currentUserId)) return;
    if (message.id < 0) return; 
    setCtxMessage(message);
    setCtxVisible(true);
  };

  const handleCopy = () => {
    if (ctxMessage?.contenu) {
      Clipboard.setString(ctxMessage.contenu);
    }
    setCtxVisible(false);
  };

  const handleDelete = () => {
    setCtxVisible(false);
    if (!ctxMessage) return;
    const message = ctxMessage;

    Alert.alert('Message', 'Supprimer ce message ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          setMessages((prev) => prev.filter((m) => m.id !== message.id));
          receivedMsgIds.current.delete(message.id);
          try {
            const { default: api } = await import('../../services/api');
            await api.delete(`/messaging/conversations/${conversationId}/messages/${message.id}`);
          } catch {
            setMessages((prev) => {
              if (prev.some((m) => m.id === message.id)) return prev;
              receivedMsgIds.current.add(message.id);
              return [...prev, message].sort((a, b) => a.id - b.id);
            });
            Alert.alert('Erreur', 'Impossible de supprimer ce message.');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const canSend = (text.trim().length > 0 || !!selectedMedia) && !sending;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.feed }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle={colors.text === '#000' || colors.text === '#111' ? 'dark-content' : 'light-content'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border, paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <AvatarPlaceholder
          nom={participantName.split(' ').pop() ?? ''}
          prenom={participantName.split(' ')[0] ?? ''}
          userId={participantId}
          photoProfil={participantPhoto}
          size={36}
          fontSize={12}
          backgroundColor={getAvatarColor(participantId)}
        />

        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>
            {participantName}
          </Text>
          <Text style={[styles.headerSub, { color: colors.textLight }]}>
            {isGroup ? 'Groupe' : 'Conversation'}
          </Text>
        </View>

        <TouchableOpacity style={[styles.headerActionBtn, { backgroundColor: colors.secondary }]}>
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(m) => m.id.toString()}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item, index }) => {
          const authorId = Number(item.auteur_id ?? item.expediteur_id);
          const isMine  = authorId === Number(currentUserId);
          const nextMsg = messages[index + 1];

          const showAvatar =
            !isMine &&
            (!nextMsg || Number(nextMsg.auteur_id ?? nextMsg.expediteur_id) !== authorId);

          const rawItem = item as any;
          const firstName = rawItem.prenom ?? '';
          const lastName = rawItem.nom ?? '';
          
          let senderName = "Collaborateur";
          if (firstName || lastName) {
            senderName = `${firstName} ${lastName}`.trim();
          } else if (!isGroup) {
            senderName = participantName;
          }

          const senderPhoto: string | null = rawItem.photo_profil ?? (isGroup ? null : participantPhoto);

          return (
            <MessageBubble
              message={item}
              isMine={isMine}
              isGroup={!!isGroup}
              senderName={senderName}
              onImagePress={(uri) => navigation.navigate('ImageViewer', { uri })}
              onDocPress={(uri, name) =>
                Alert.alert(name, 'Que voulez-vous faire ?', [
                  { text: 'Ouvrir',  onPress: () => Linking.openURL(uri) },
                  { text: 'Annuler', style: 'cancel' },
                ])
              }
              onLongPress={handleLongPress}
              colors={colors}
              showAvatar={showAvatar}
              participantName={senderName}
              participantId={authorId}
              participantPhoto={senderPhoto}
            />
          );
        }}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: 2 }} />}
      />

      {/* Prévisualisation média */}
      {selectedMedia && (
        <View style={[styles.mediaPreviewBar, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <View style={[styles.mediaPreviewIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Ionicons name={selectedMedia.type.includes('image') ? 'image' : 'document-text'} size={18} color={colors.primary} />
          </View>
          <View style={styles.mediaPreviewInfo}>
            <Text style={[styles.mediaPreviewName, { color: colors.text }]} numberOfLines={1}>
              {selectedMedia.name}
            </Text>
            {selectedMedia.size && (
              <Text style={[styles.mediaPreviewSize, { color: colors.textLight }]}>
                {formatSize(selectedMedia.size)}
              </Text>
            )}
          </View>
          <TouchableOpacity style={[styles.mediaPreviewClose, { backgroundColor: colors.secondary }]} onPress={() => setSelectedMedia(null)}>
            <Ionicons name="close" size={16} color={colors.textLight} />
          </TouchableOpacity>
        </View>
      )}

      {/* Barre de saisie */}
      <View style={[styles.inputBar, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.secondary }]} onPress={() => setShowPicker(true)}>
          <Ionicons name="add" size={22} color={colors.textLight} />
        </TouchableOpacity>

        <View style={[styles.inputPill, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          <TextInput
            style={[styles.textInput, { color: colors.text }]}
            placeholder="Message…"
            placeholderTextColor={colors.textLight}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={2000}
          />
        </View>

        <TouchableOpacity
          style={[styles.sendBtn, { backgroundColor: canSend ? colors.primary : colors.secondary }]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.85}
        >
          {sending ? (
            <ActivityIndicator size="small" color={canSend ? '#fff' : colors.textLight} />
          ) : (
            <Ionicons name="send" size={17} color={canSend ? '#fff' : colors.textLight} style={{ marginLeft: 2 }} />
          )}
        </TouchableOpacity>
      </View>

      {/* Media Picker */}
      <Modal visible={showPicker} animationType="slide" transparent onRequestClose={() => setShowPicker(false)}>
        <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowPicker(false)}>
          <MediaPicker onMediaSelected={(file) => { setSelectedMedia(file); setShowPicker(false); }} allowDocs onClose={() => setShowPicker(false)} />
        </TouchableOpacity>
      </Modal>

      {/* Menu contextuel */}
      <ContextMenu
        visible={ctxVisible}
        message={ctxMessage}
        isMine={Number(ctxMessage?.auteur_id ?? ctxMessage?.expediteur_id) === Number(currentUserId)}
        colors={colors}
        onCopy={handleCopy}
        onDelete={handleDelete}
        onClose={() => setCtxVisible(false)}
      />
    </KeyboardAvoidingView>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1 },
  backBtn: { paddingRight: 10 },
  headerInfo: { flex: 1, marginLeft: 10 },
  headerName: { fontSize: 16, fontWeight: '600' },
  headerSub: { fontSize: 12, marginTop: 1 },
  headerActionBtn: { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center' },
  messagesList: { paddingHorizontal: 12, paddingVertical: 10 },
  bubbleRow: { flexDirection: 'row', marginVertical: 4 },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubbleRowOther: { justifyContent: 'flex-start' },
  avatarSlot: { width: 32, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 2 },
  bubbleOuter: { maxWidth: '78%' },
  bubbleOuterMine: { alignItems: 'flex-end' },
  bubbleOuterOther: { alignItems: 'flex-start' },
  senderName: { fontSize: 11, fontWeight: '500', marginBottom: 2, marginLeft: 4 },
  mediaContainer: { marginBottom: 3 },
  imageWrapper: { borderRadius: 16, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.04)' },
  messageImage: { maxWidth: '100%' },
  imageOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', alignItems: 'flex-end', padding: 6 },
  imageZoomIcon: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  textBubble: { paddingHorizontal: 12, paddingVertical: 8, minWidth: 60 },
  bubbleText: { fontSize: 15, lineHeight: 20 },
  bubbleMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 3 },
  bubbleTime: { fontSize: 9, marginRight: 4 },
  mediaTimestamp: { flexDirection: 'row', alignItems: 'center', marginTop: 2, paddingHorizontal: 4 },
  docCard: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 14, borderWidth: 1, maxWidth: 240 },
  docIconWrap: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  docInfo: { flex: 1, marginHorizontal: 10 },
  docName: { fontSize: 13, fontWeight: '500' },
  docSize: { fontSize: 11, marginTop: 1 },
  mediaPreviewBar: { flexDirection: 'row', alignItems: 'center', padding: 10, borderTopWidth: 1 },
  mediaPreviewIcon: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  mediaPreviewInfo: { flex: 1, marginLeft: 10 },
  mediaPreviewName: { fontSize: 13, fontWeight: '500' },
  mediaPreviewSize: { fontSize: 11, marginTop: 1 },
  mediaPreviewClose: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginBottom: 1 },
  inputPill: { flex: 1, marginHorizontal: 8, borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 4, minHeight: 38, maxHeight: 100, justifyContent: 'center' },
  textInput: { fontSize: 15, paddingVertical: 4, textAlignVertical: 'center' },
  sendBtn: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginBottom: 1 },
  ctxOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  ctxMenu: { width: 250, borderRadius: 14, borderWidth: 1, padding: 8, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4 },
  ctxPreview: { padding: 10, borderRadius: 8, marginBottom: 8 },
  ctxPreviewText: { fontSize: 13, fontStyle: 'italic' },
  ctxItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8 },
  ctxLabel: { fontSize: 14, marginLeft: 10 },
  ctxDivider: { height: 1, marginVertical: 4 },
  pickerOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' } // Ligne manquante complétée
});