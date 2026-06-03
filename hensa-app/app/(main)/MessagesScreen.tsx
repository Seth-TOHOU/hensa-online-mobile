import { FC, useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Conversation } from '../../types';
import { getConversations } from '../../services/messageService';
import {
  getSocket,
  SocketMessagePayload,
  SocketNewConversationPayload,
} from '../../services/socketService';
import useAuthStore from '../../store/authStore';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import { useTheme } from '../../theme/ThemeContext';
import { MainStackParamList } from '../../types/navigation';
import NewConversationModal from '../../components/NewConversationModal';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

const AVATAR_COLORS = [
  '#1A73E8', '#7C3AED', '#059669',
  '#DC2626', '#D97706', '#0891B2',
];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

// ── Format date ──────────────────────────────────────────────
const formatDate = (iso: string): string => {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)        return "À l'instant";
  if (diff < 3600)      return `${Math.floor(diff / 60)} min`;
  if (diff < 86400)     return `${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} j`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
};

// ── Conversation Item ────────────────────────────────────────
interface ConvItemProps {
  item:    Conversation;
  onPress: () => void;
  colors:  ReturnType<typeof useTheme>['colors'];
  isLast:  boolean;
}

const ConvItem: FC<ConvItemProps> = ({ item, onPress, colors, isLast }) => {
  const isUnread    = item.unread_count > 0;
  const avatarColor = getAvatarColor(item.participant.id);
  const fullName    = item.type === 'GROUPE'
    ? item.participant.prenom
    : `${item.participant.prenom} ${item.participant.nom}`;

  return (
    <TouchableOpacity
      style={[
        styles.convItem,
        { backgroundColor: isUnread ? `${colors.primary}07` : colors.background },
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
      onPress={onPress}
      activeOpacity={0.72}
    >
      {isUnread && (
        <View style={[styles.unreadBar, { backgroundColor: colors.primary }]} />
      )}

      <View style={styles.avatarContainer}>
        <AvatarPlaceholder
          nom={item.participant.nom}
          prenom={item.participant.prenom}
          userId={item.participant.id}
          photoProfil={item.participant.photo}
          size={52}
          fontSize={18}
          backgroundColor={avatarColor}
        />
        {item.type === 'GROUPE' && (
          <View style={[styles.groupBadge, { backgroundColor: colors.primary, borderColor: colors.background }]}>
            <Ionicons name="people" size={10} color="#fff" />
          </View>
        )}
      </View>

      <View style={styles.convContent}>
        <View style={styles.convRow}>
          <Text
            style={[styles.convName, { color: colors.text }, isUnread && { fontWeight: '700' }]}
            numberOfLines={1}
          >
            {fullName}
          </Text>
          <Text style={[
            styles.convDate,
            { color: isUnread ? colors.primary : colors.textLight },
            isUnread && { fontWeight: '600' },
          ]}>
            {item.last_message_date ? formatDate(item.last_message_date) : ''}
          </Text>
        </View>

        <View style={styles.convRow}>
          <Text
            style={[
              styles.convPreview,
              { color: isUnread ? colors.text : colors.textLight },
              isUnread && { fontWeight: '500' },
            ]}
            numberOfLines={1}
          >
            {item.last_message ?? 'Démarrer la conversation'}
          </Text>

          {isUnread ? (
            <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.unreadCount}>
                {item.unread_count > 99 ? '99+' : item.unread_count}
              </Text>
            </View>
          ) : (
            <Ionicons name="checkmark-done" size={14} color={colors.border} />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── Écran principal ──────────────────────────────────────────
const MessagesScreen: FC = () => {
  const { colors } = useTheme();
  const insets     = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const currentUser = useAuthStore((s) => s.user);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filtered, setFiltered]           = useState<Conversation[]>([]);
  const [search, setSearch]               = useState('');
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [showNewConv, setShowNewConv]     = useState(false);

  const conversationsRef = useRef<Conversation[]>([]);
  useEffect(() => { conversationsRef.current = conversations; }, [conversations]);

  // ── Chargement ───────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
      setFiltered(data);
    } catch {
      // silencieux
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  // ── Filtre recherche ─────────────────────────────────────────────────────
  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      conversations.filter((c) =>
        `${c.participant.prenom} ${c.participant.nom}`.toLowerCase().includes(q) ||
        c.last_message?.toLowerCase().includes(q),
      ),
    );
  }, [search, conversations]);

  // ── Listeners Socket.IO ──────────────────────────────────────────────────
  useEffect(() => {
    const socket = getSocket();

    // Gestion propre des salons pour le composant
    if (currentUser) {
      const rejoinRooms = () => {
        socket.emit('join', { role: currentUser.role });
        socket.emit('join_user', { userId: currentUser.id });
      };
      if (socket.connected) rejoinRooms();
      
      // Utilisation de .on à la place de .once pour capturer TOUTES les reconnexions physiques
      socket.on('connect', rejoinRooms);
    }

    // ── Réception d'un message ─────────────────────────────────────────────
   const onNewMessage = (payload: any) => {
      const convId = payload.convId;
      const serverConv = payload.conversation;

      if (!convId || !serverConv) return;

      setConversations((prev) => {
        const idx = prev.findIndex((c) => Number(c.id) === Number(convId));
        
        // 🎯 ÉTAPE 1 : Trouver le vrai interlocuteur (celui qui n'est pas MOI)
        // serverConv.membres contient la liste de tous les participants renvoyés par le serveur
        const destinataire = serverConv.membres?.find(
          (m: any) => Number(m.id) !== Number(currentUser?.id)
        ) || serverConv.membres?.[0]; // Fallback au cas où (ex: discussion avec soi-même)

        // 🎯 ÉTAPE 2 : Reconstruction propre de la conversation
        const updated: Conversation = {
          id: serverConv.id,
          type: serverConv.type === 'groupe' ? 'GROUPE' : 'PRIVEE',
          date_creation: serverConv.created_at,
          
          // On extrait les infos du DESTINATAIRE, pas de l'auteur du dernier message !
          participant: {
            id: destinataire?.id ?? 0,
            prenom: destinataire?.prenom ?? '',
            nom: destinataire?.nom ?? '',
            photo: destinataire?.photo_profil ?? null,
            role: destinataire?.role ?? '',
          },
          
          // Ici on garde bien les infos textuelles du dernier message
          last_message: serverConv.dernier_message?.contenu || '📎 Pièce jointe',
          last_message_date: serverConv.dernier_message?.created_at || new Date().toISOString(),
          unread_count: serverConv.non_lus,
        };

        if (idx === -1) {
          return [updated, ...prev];
        }

        return [updated, ...prev.filter((_, i) => i !== idx)];
      });
    };
    // ── Nouvelle Conversation créee ────────────────────────────────────────
    const onNewConversation = (raw: any) => {
      // //console.log('🤝 [Socket] Événement new_conversation reçu :', raw);
      const convId = raw.id;
      
      setConversations((prev) => {
        if (prev.some((c) => Number(c.id) === Number(convId))) return prev;
        
        const conv: Conversation = {
          id: convId,
          type: raw.type === 'groupe' ? 'GROUPE' : 'PRIVEE',
          date_creation: new Date().toISOString(),
          participant: {
            id: raw.participant?.id ?? 0,
            prenom: raw.participant?.prenom ?? '',
            nom: raw.participant?.nom ?? '',
            photo: raw.participant?.photo_profil ?? null,
            role: raw.participant?.role ?? '',
          },
          last_message: raw.last_message,
          last_message_date: raw.last_message_date,
          unread_count: raw.unread_count ?? 0,
        };
        return [conv, ...prev];
      });
    };

    // ── Marquer comme lu en arrière-plan ───────────────────────────────────
    const onMsgRead = (payload: any) => {
      // console.log('👀 [Socket] Événement msg_read reçu :', payload);
      const convId = payload.convId ?? payload.conversationId ?? payload.conversation_id;
      const userId = payload.userId ?? payload.user_id;

      if (Number(userId) !== Number(currentUser?.id)) return;
      
      setConversations((prev) =>
        prev.map((c) => (Number(c.id) === Number(convId) ? { ...c, unread_count: 0 } : c)),
      );
    };

    // Attachement des écouteurs
   socket.on('conversation_updated', onNewMessage); // On garde la fonction onNewMessage car sa logique est parfaite !
   socket.on('new_conversation',     onNewConversation);
   socket.on('msg_read',             onMsgRead);

    // Nettoyage strict à la fermeture/démontage du composant
    return () => {
      socket.off('connect');
      socket.off('conversation_updated', onNewMessage);
      socket.off('new_conversation',     onNewConversation);
      socket.off('msg_read',             onMsgRead)
    };
  }, [currentUser?.id, loadData]);
  // ── Total non lus ────────────────────────────────────────────────────────
  const totalUnread = conversations.reduce((s, c) => s + c.unread_count, 0);

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>

      {/* ── Header ── */}
      <View style={[
        styles.header,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
          paddingTop: insets.top + 12,
        },
      ]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Messages</Text>
            {totalUnread > 0 && (
              <Text style={[styles.headerSub, { color: colors.primary }]}>
                {totalUnread} non lu{totalUnread > 1 ? 's' : ''}
              </Text>
            )}
          </View>
          <TouchableOpacity style={styles.newConvBtn} onPress={() => setShowNewConv(true)}>
            <Ionicons name="create-outline" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={[
          styles.searchBar,
          {
            backgroundColor: colors.secondary,
            borderColor: searchFocused ? colors.primary : 'transparent',
          },
        ]}>
          <Ionicons
            name="search-outline"
            size={17}
            color={searchFocused ? colors.primary : colors.textLight}
          />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Rechercher…"
            placeholderTextColor={colors.textLight}
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View style={[styles.clearBtn, { backgroundColor: colors.textLight }]}>
                <Ionicons name="close" size={11} color={colors.background} />
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Filtre rapide non lus ── */}
      {totalUnread > 0 && !search && (
        <View style={[styles.quickFilterRow, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <TouchableOpacity style={[styles.quickFilter, { backgroundColor: `${colors.primary}12` }]}>
            <View style={[styles.quickFilterDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.quickFilterText, { color: colors.primary }]}>
              Non lus ({totalUnread})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Liste ── */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item, index }) => (
          <ConvItem
            item={item}
            colors={colors}
            isLast={index === filtered.length - 1}
            onPress={() => {
              // Réinitialiser le compteur localement avant de naviguer
              setConversations((prev) =>
                prev.map((c) => c.id === item.id ? { ...c, unread_count: 0 } : c),
              );
              navigation.navigate('Chat', {
                conversationId:  item.id,
                participantName: item.type === 'GROUPE'
                  ? item.participant.prenom
                  : `${item.participant.prenom} ${item.participant.nom}`,
                participantId:   item.participant.id,
                participantPhoto: item.participant.photo,
                isGroup: item.type === 'GROUPE', // ✅ NEW : transmis à ChatScreen
              });
            }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconWrap, { backgroundColor: `${colors.primary}10` }]}>
              <Ionicons name="chatbubbles-outline" size={40} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {search ? 'Aucun résultat' : 'Aucune conversation'}
            </Text>
            <Text style={[styles.emptySub, { color: colors.textLight }]}>
              {search
                ? `Aucune conversation pour « ${search} »`
                : 'Démarrez une nouvelle conversation'}
            </Text>
            {!search && (
              <TouchableOpacity
                style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
                onPress={() => setShowNewConv(true)}
              >
                <Ionicons name="create-outline" size={16} color="#fff" />
                <Text style={styles.emptyBtnText}>Nouvelle conversation</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        contentContainerStyle={[
          styles.listContent,
          { backgroundColor: colors.background },
          filtered.length === 0 && styles.listContentEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      />

      <NewConversationModal
        visible={showNewConv}
        onClose={() => setShowNewConv(false)}
      />
    </View>
  );
};

export default MessagesScreen;

// ── Styles ────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  centered:  { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 26, fontWeight: '800', letterSpacing: -0.3 },
  headerSub:   { fontSize: 12, fontWeight: '600', marginTop: 2 },
  newConvBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    borderWidth: 1.5,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  clearBtn: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quickFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  quickFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    gap: 6,
  },
  quickFilterDot:  { width: 7, height: 7, borderRadius: 4 },
  quickFilterText: { fontSize: 13, fontWeight: '600' },

  convItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    position: 'relative',
  },
  unreadBar: {
    position: 'absolute',
    left: 0,
    top: 14,
    bottom: 14,
    width: 3,
    borderRadius: 2,
  },
  avatarContainer: { position: 'relative', flexShrink: 0 },
  groupBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },

  convContent: { flex: 1, gap: 4 },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  convName:    { flex: 1, fontSize: 15, fontWeight: '500' },
  convDate:    { fontSize: 11, flexShrink: 0 },
  convPreview: { flex: 1, fontSize: 13, lineHeight: 18 },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    flexShrink: 0,
  },
  unreadCount: { fontSize: 11, color: '#fff', fontWeight: '700' },

  listContent:      { flexGrow: 1 },
  listContentEmpty: { flex: 1 },

  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 10,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub:   { fontSize: 14, textAlign: 'center', paddingHorizontal: 40, lineHeight: 20 },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});