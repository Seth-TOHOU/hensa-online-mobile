import { FC, useState, useEffect, useCallback } from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Conversation } from '../../types';
import { getConversations } from '../../services/messageService';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import colors from '../../constants/colors';
import { useTheme } from '../../theme/ThemeContext';

// Ajoute dans types/navigation.ts :
// ChatScreen: { conversationId: number; participantName: string; participantId: number };
import { MainStackParamList } from '../../types/navigation';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

const AVATAR_COLORS = [
  '#1A73E8', '#7C3AED', '#059669',
  '#DC2626', '#D97706', '#0891B2',
];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

const formatDate = (iso: string): string => {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 3600)  return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} j`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
};

// ── Conversation Item ────────────────────────────────────────
interface ConvItemProps {
  item: Conversation;
  onPress: () => void;
}

const ConvItem: FC<ConvItemProps> = ({ item, onPress }) => (
  <TouchableOpacity
    style={[styles.convItem, item.unread_count > 0 && styles.convItemUnread]}
    onPress={onPress}
    activeOpacity={0.75}
  >
    {/* Avatar */}
    <View style={styles.avatarContainer}>
      <AvatarPlaceholder
        nom={item.participant.nom}
        prenom={item.participant.prenom}
        size={52}
        fontSize={18}
        backgroundColor={getAvatarColor(item.participant.id)}
      />
      {item.type === 'GROUPE' && (
        <View style={styles.groupBadge}>
          <Ionicons name="people" size={10} color="#fff" />
        </View>
      )}
    </View>

    {/* Info */}
    <View style={styles.convInfo}>
      <View style={styles.convRow}>
        <Text
          style={[styles.convName, item.unread_count > 0 && styles.convNameUnread]}
          numberOfLines={1}
        >
          {item.type === 'GROUPE'
            ? item.participant.prenom
            : `${item.participant.prenom} ${item.participant.nom}`}
        </Text>
        <Text style={[
          styles.convDate,
          item.unread_count > 0 && styles.convDateUnread,
        ]}>
          {item.last_message_date ? formatDate(item.last_message_date) : ''}
        </Text>
      </View>
      <View style={styles.convRow}>
        <Text
          style={[
            styles.convLastMsg,
            item.unread_count > 0 && styles.convLastMsgUnread,
          ]}
          numberOfLines={1}
        >
          {item.last_message ?? 'Démarrer la conversation'}
        </Text>
        {item.unread_count > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadCount}>
              {item.unread_count > 99 ? '99+' : item.unread_count}
            </Text>
          </View>
        )}
      </View>
    </View>
  </TouchableOpacity>
);

// ── Écran principal ──────────────────────────────────────────
const MessagesScreen: FC = () => {
  const navigation = useNavigation<NavProp>();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filtered, setFiltered]           = useState<Conversation[]>([]);
  const [search, setSearch]               = useState('');
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
      setFiltered(data);
    } catch {
      // gestion erreur
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Recherche
  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      conversations.filter((c) =>
        `${c.participant.prenom} ${c.participant.nom}`.toLowerCase().includes(q) ||
        c.last_message?.toLowerCase().includes(q)
      )
    );
  }, [search, conversations]);

  const totalUnread = conversations.reduce((s, c) => s + c.unread_count, 0);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Messages</Text>
          {totalUnread > 0 && (
            <Text style={styles.headerSub}>
              {totalUnread} non lu{totalUnread > 1 ? 's' : ''}
            </Text>
          )}
        </View>
        <TouchableOpacity style={styles.newConvBtn}>
          <Ionicons name="create-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Barre de recherche */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={colors.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher une conversation..."
          placeholderTextColor={colors.textLight}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={colors.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {/* Liste */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <ConvItem
            item={item}
            onPress={() =>
              navigation.navigate('Chat', {
                conversationId: item.id,
                participantName: item.type === 'GROUPE'
                  ? item.participant.prenom
                  : `${item.participant.prenom} ${item.participant.nom}`,
                participantId: item.participant.id,
              })
            }
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={styles.separator} />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.border} />
            <Text style={styles.emptyTitle}>
              {search ? 'Aucun résultat' : 'Aucune conversation'}
            </Text>
            <Text style={styles.emptySub}>
              {search
                ? `Aucune conversation pour "${search}"`
                : 'Démarrez une nouvelle conversation'}
            </Text>
          </View>
        }
        contentContainerStyle={filtered.length === 0 && styles.listEmpty}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      />

    </View>
  );
};

export default MessagesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  centered:  { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 14,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: colors.text },
  headerSub:   { fontSize: 13, color: colors.primary, fontWeight: '600', marginTop: 2 },
  newConvBtn:  { padding: 6 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    height: 36,
    backgroundColor: colors.secondary,
    borderRadius: 18,
    paddingHorizontal: 12,
  },

  convItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.background,
    gap: 12,
  },
  convItemUnread: {
    backgroundColor: `${colors.primary}05`,
  },
  avatarContainer: { position: 'relative' },
  groupBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  convInfo:          { flex: 1 },
  convRow:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  convName:          { fontSize: 15, fontWeight: '500', color: colors.text, flex: 1, marginRight: 8 },
  convNameUnread:    { fontWeight: '700' },
  convDate:          { fontSize: 12, color: colors.textLight },
  convDateUnread:    { color: colors.primary, fontWeight: '600' },
  convLastMsg:       { fontSize: 13, color: colors.textLight, flex: 1, marginRight: 8, marginTop: 3 },
  convLastMsgUnread: { color: colors.text, fontWeight: '600' },
  unreadBadge: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    marginTop: 3,
  },
  unreadCount:  { fontSize: 11, color: '#fff', fontWeight: '700' },
  separator:    { height: 1, backgroundColor: colors.border, marginLeft: 80 },
  listEmpty:    { flex: 1 },
  emptyState:   { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyTitle:   { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 16, marginBottom: 8 },
  emptySub:     { fontSize: 14, color: colors.textLight, textAlign: 'center', paddingHorizontal: 40 },
});