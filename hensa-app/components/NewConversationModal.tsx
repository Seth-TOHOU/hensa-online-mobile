import { FC, useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  TextInput, StyleSheet, ActivityIndicator,
  Modal, SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeContext';
import { getUsers, startPrivateConversation, ChatUser } from '../services/messageService';
import AvatarPlaceholder from './AvatarPlaceholder';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

const AVATAR_COLORS = ['#1A73E8','#7C3AED','#059669','#DC2626','#D97706','#0891B2'];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

const ROLE_LABEL: Record<string, string> = {
  ADMIN:     'Administrateur',
  RH:        'Ressources humaines',
  EMPLOYE:   'Employé',
  MANAGER:   'Manager',
};

interface Props {
  visible:  boolean;
  onClose:  () => void;
}

const NewConversationModal: FC<Props> = ({ visible, onClose }) => {
  const { colors }  = useTheme();
  const navigation  = useNavigation<NavProp>();

  const [users, setUsers]       = useState<ChatUser[]>([]);
  const [filtered, setFiltered] = useState<ChatUser[]>([]);
  const [search, setSearch]     = useState('');
  const [loading, setLoading]   = useState(true);
  const [starting, setStarting] = useState<number | null>(null); // id de l'user en cours

  // ── Chargement ────────────────────────────────────────────────────────────

  const loadUsers = useCallback(async () => {
    try {
      const data = await getUsers();
      setUsers(data);
      setFiltered(data);
    } catch {
      // silencieux
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) { setLoading(true); loadUsers(); }
    else { setSearch(''); }
  }, [visible, loadUsers]);

  // ── Filtre recherche ──────────────────────────────────────────────────────

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      users.filter((u) =>
        `${u.prenom} ${u.nom}`.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      )
    );
  }, [search, users]);

  // ── Démarrer la conversation ──────────────────────────────────────────────

  const handleStart = async (user: ChatUser) => {
    if (starting) return;
    setStarting(user.id);
    try {
      const conversationId = await startPrivateConversation(user.id);
      onClose();
      navigation.navigate('Chat', {
        conversationId,
        participantName: `${user.prenom} ${user.nom}`,
        participantId:   user.id,
      });
    } catch {
      // silencieux — l'utilisateur peut réessayer
    } finally {
      setStarting(null);
    }
  };

  // ── Item ──────────────────────────────────────────────────────────────────

  const renderItem = ({ item }: { item: ChatUser }) => {
    const isStarting = starting === item.id;

    return (
      <TouchableOpacity
        style={[styles.userItem, { borderBottomColor: colors.border }]}
        onPress={() => handleStart(item)}
        activeOpacity={0.7}
        disabled={!!starting}
      >
        <AvatarPlaceholder
          nom={item.nom}
          prenom={item.prenom}
          userId={item.id}
          photoProfil={item.photo_profil}
          size={46}
          fontSize={16}
          backgroundColor={getAvatarColor(item.id)}
        />
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: colors.text }]}>
            {item.prenom} {item.nom}
          </Text>
          <Text style={[styles.userRole, { color: colors.textLight }]}>
            {ROLE_LABEL[item.role] ?? item.role}
          </Text>
        </View>
        {isStarting
          ? <ActivityIndicator size="small" color={colors.primary} />
          : <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
        }
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>

        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Nouvelle conversation</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Recherche */}
        <View style={[styles.searchBar, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={16} color={colors.textLight} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Rechercher un utilisateur..."
            placeholderTextColor={colors.textLight}
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={colors.textLight} />
            </TouchableOpacity>
          )}
        </View>

        {/* Liste */}
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(u) => u.id.toString()}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={52} color={colors.border} />
                <Text style={[styles.emptyText, { color: colors.textLight }]}>
                  {search ? `Aucun résultat pour "${search}"` : 'Aucun utilisateur'}
                </Text>
              </View>
            }
          />
        )}

      </SafeAreaView>
    </Modal>
  );
};

export default NewConversationModal;

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered:  { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title:    { fontSize: 17, fontWeight: '700' },
  closeBtn: { padding: 4 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15 },

  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '600' },
  userRole: { fontSize: 12, marginTop: 2 },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: 12,
  },
  emptyText: { fontSize: 14 },
});