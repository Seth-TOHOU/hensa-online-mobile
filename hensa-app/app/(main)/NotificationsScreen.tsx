import { FC, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Notification, NotificationType } from '../../types';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '../../services/notificationService';
import { useTheme } from '../../theme/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

const { colors } = useTheme();

// ── Helpers ──────────────────────────────────────────────────
const formatDate = (iso: string): string => {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)    return "À l'instant";
  if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `Il y a ${Math.floor(diff / 86400)} j`;
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
};

// Config par type de notification
const NOTIF_CONFIG: Record<NotificationType, {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  bg: string;
}> = {
  announcement: {
    icon: 'megaphone-outline',
    color: '#7C3AED',
    bg:    '#7C3AED15',
  },
  like: {
    icon: 'heart',
    color: colors.danger,
    bg:    `${colors.danger}15`,
  },
  comment: {
    icon: 'chatbubble-outline',
    color: '#059669',
    bg:    '#05966915',
  },
  message: {
    icon: 'mail-outline',
    color: colors.primary,
    bg:    `${colors.primary}15`,
  },
};



// ── Sous-composant : Notification Item ───────────────────────
interface NotifItemProps {
  item:     Notification;
  onRead:   (notif: Notification) => void;  // ← change ici
  onDelete: (id: number) => void;
}

const NotifItem: FC<NotifItemProps> = ({ item, onRead, onDelete }) => {
  const config = NOTIF_CONFIG[item.type];

  return (
    <TouchableOpacity
      style={[styles.notifCard, !item.lu && styles.notifCardUnread]}
      onPress={() => onRead(item)}
      activeOpacity={0.75}
    >
      {/* Indicateur non lu */}
      {!item.lu && <View style={styles.unreadDot} />}

      {/* Icône */}
      <View style={[styles.notifIcon, { backgroundColor: config.bg }]}>
        <Ionicons name={config.icon} size={22} color={config.color} />
      </View>

      {/* Contenu */}
      <View style={styles.notifBody}>
        <Text
          style={[styles.notifTitle, !item.lu && styles.notifTitleUnread]}
          numberOfLines={1}
        >
          {item.titre}
        </Text>
        <Text style={styles.notifMessage} numberOfLines={2}>
          {item.message}
        </Text>
        <Text style={styles.notifDate}>{formatDate(item.created_at)}</Text>
      </View>

      {/* Bouton supprimer */}
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => onDelete(item.id)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="close" size={16} color={colors.textLight} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

// ── Écran principal ──────────────────────────────────────────
const NotificationsScreen: FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [activeFilter, setActiveFilter]   = useState<NotificationType | 'all'>('all');
  const navigation = useNavigation<NavProp>();

  const unreadCount = notifications.filter((n) => !n.lu).length;

  // ── Chargement ─────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch {
      // gestion erreur à brancher sur le vrai back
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

  // ── Actions ────────────────────────────────────────────
  const handleRead = useCallback((notif: Notification) => {
    // Marquer comme lu
    setNotifications((prev) =>
      prev.map((n) => n.id === notif.id ? { ...n, lu: true } : n)
    );
    markAsRead(notif.id);

    // Navigation selon le type
    switch (notif.type) {
      case 'announcement':
        navigation.navigate('AnnonceDetail', { id: notif.entite_id });
        break;
      case 'like':
      case 'comment':
        navigation.navigate('Tabs'); // ira sur Feed
        break;
      case 'message':
        // On n'a pas l'id de conv dans la notif mock, à enrichir côté back
        navigation.navigate('Tabs');
        break;
    }
  }, [navigation]);

  const handleDelete = useCallback((id: number) => {
    Alert.alert(
      'Supprimer',
      'Supprimer cette notification ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            setNotifications((prev) => prev.filter((n) => n.id !== id));
            deleteNotification(id);
          },
        },
      ]
    );
  }, []);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, lu: true })));
    markAllAsRead();
  };

  // ── Filtres ────────────────────────────────────────────
  const filters: { key: NotificationType | 'all'; label: string }[] = [
    { key: 'all',          label: 'Tout' },
    { key: 'announcement', label: 'Annonces' },
    { key: 'like',         label: 'Likes' },
    { key: 'comment',      label: 'Commentaires' },
    { key: 'message',      label: 'Messages' },
  ];

  const filtered = activeFilter === 'all'
    ? notifications
    : notifications.filter((n) => n.type === activeFilter);

  // ── Empty state ────────────────────────────────────────
  const EmptyState = (
    <View style={styles.emptyState}>
      <Ionicons name="notifications-off-outline" size={64} color={colors.border} />
      <Text style={styles.emptyTitle}>Aucune notification</Text>
      <Text style={styles.emptySubtitle}>
        {activeFilter === 'all'
          ? 'Vous êtes à jour !'
          : 'Aucune notification dans cette catégorie.'}
      </Text>
    </View>
  );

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
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={styles.headerSubtitle}>
              {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
            </Text>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.markAllBtn}
            onPress={handleMarkAllRead}
          >
            <Ionicons name="checkmark-done-outline" size={18} color={colors.primary} />
            <Text style={styles.markAllText}>Tout lire</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filtres */}
      <FlatList
        horizontal
        data={filters}
        keyExtractor={(f) => f.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
        renderItem={({ item: f }) => {
          const isActive = activeFilter === f.key;
          const count = f.key === 'all'
            ? notifications.length
            : notifications.filter((n) => n.type === f.key).length;

          return (
            <TouchableOpacity
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setActiveFilter(f.key)}
              activeOpacity={0.8}
            >
              <Text style={[
                styles.filterChipText,
                isActive && styles.filterChipTextActive,
              ]}>
                {f.label}
              </Text>
              {count > 0 && (
                <View style={[
                  styles.filterCount,
                  isActive && styles.filterCountActive,
                ]}>
                  <Text style={[
                    styles.filterCountText,
                    isActive && styles.filterCountTextActive,
                  ]}>
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />

      {/* Liste */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <NotifItem
            item={item}
            onRead={handleRead}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={EmptyState}
        contentContainerStyle={[
          styles.listContent,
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
        ItemSeparatorComponent={() => (
          <View style={styles.separator} />
        )}
      />

    </View>
  );
};

export default NotificationsScreen;

// ── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F2F5',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Header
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
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: `${colors.primary}12`,
  },
  markAllText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },

  // Filtres
  filtersContainer: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.secondary,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textLight,
  },
  filterChipTextActive: {
    color: '#fff',
  },
  filterCount: {
    backgroundColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  filterCountActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  filterCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textLight,
  },
  filterCountTextActive: {
    color: '#fff',
  },

  // Liste
  listContent: {
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  listContentEmpty: {
    flex: 1,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 76,
  },

  // Notification card
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingVertical: 14,
    position: 'relative',
  },
  notifCardUnread: {
    backgroundColor: `${colors.primary}06`,
  },
  unreadDot: {
    position: 'absolute',
    left: 6,
    top: '50%',
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: -3,
  },
  notifIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  notifBody: {
    flex: 1,
    marginRight: 8,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 3,
  },
  notifTitleUnread: {
    fontWeight: '700',
  },
  notifMessage: {
    fontSize: 13,
    color: colors.textLight,
    lineHeight: 18,
    marginBottom: 5,
  },
  notifDate: {
    fontSize: 11,
    color: colors.textLight,
    fontWeight: '500',
  },
  deleteBtn: {
    padding: 4,
    flexShrink: 0,
  },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});