// screens/NotificationsScreen.tsx
import { FC, useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Notification, NotificationType } from '../../types';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
  subscribeToNotifications,
} from '../../services/notificationService';
import { useLocalNotification } from '../../hooks/Uselocalnotification';
import { useTheme } from '../../theme/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

// ── Helpers ──────────────────────────────────────────────────────────────────

const formatDate = (iso: string): string => {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)        return "À l'instant";
  if (diff < 3600)      return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400)     return `Il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `Il y a ${Math.floor(diff / 86400)} j`;
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
};

// ── Config par type ───────────────────────────────────────────────────────────

const NOTIF_CONFIG: Record<string, {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  bg: string;
  label: string;
}> = {
  announcement: { icon: 'megaphone',           color: '#7C3AED', bg: '#7C3AED18', label: 'Annonce' },
  like:         { icon: 'heart',               color: '#EF4444', bg: '#EF444418', label: 'Like' },
  comment:      { icon: 'chatbubble-ellipses', color: '#10B981', bg: '#10B98118', label: 'Commentaire' },
  message:      { icon: 'mail',               color: '#3B82F6', bg: '#3B82F618', label: 'Message' },
  publication: { icon: 'newspaper',           color: '#F59E0B', bg: '#F59E0B18', label: 'Publication' },
};

const FALLBACK_CONFIG = {
  icon: 'notifications-outline' as React.ComponentProps<typeof Ionicons>['name'],
  color: '#6B7280', bg: '#6B728018', label: 'Notification',
};

const getConfig = (type: string) => NOTIF_CONFIG[type] ?? FALLBACK_CONFIG;

// ── Toast ─────────────────────────────────────────────────────────────────────

interface ToastProps {
  notif:     Notification;
  onDismiss: () => void;
  colors:    ReturnType<typeof useTheme>['colors'];
}

const InAppToast: FC<ToastProps> = ({ notif, onDismiss, colors }) => {
  const cfg        = getConfig(notif.type);
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity    = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 200 }),
      Animated.timing(opacity,   { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();

    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, { toValue: -120, duration: 300, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,    duration: 300, useNativeDriver: true }),
      ]).start(onDismiss);
    }, 4000);

    return () => clearTimeout(t);
  }, []);

  return (
    <Animated.View style={[
      styles.toast,
      { backgroundColor: colors.background, borderLeftColor: cfg.color, transform: [{ translateY }], opacity, shadowColor: cfg.color },
    ]}>
      <View style={[styles.toastIcon, { backgroundColor: cfg.bg }]}>
        <Ionicons name={cfg.icon} size={18} color={cfg.color} />
      </View>
      <View style={styles.toastBody}>
        <Text style={[styles.toastTitle,   { color: colors.text }]}      numberOfLines={1}>{notif.titre}</Text>
        <Text style={[styles.toastMessage, { color: colors.textLight }]} numberOfLines={1}>{notif.message}</Text>
      </View>
      <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ionicons name="close" size={14} color={colors.textLight} />
      </TouchableOpacity>
    </Animated.View>
  );
};

// ── Notification Item ─────────────────────────────────────────────────────────

interface NotifItemProps {
  item:     Notification;
  onRead:   (n: Notification) => void;
  onDelete: (id: number) => void;
  colors:   ReturnType<typeof useTheme>['colors'];
  isNew?:   boolean;
  isLast?:  boolean;
}

const NotifItem: FC<NotifItemProps> = ({ item, onRead, onDelete, colors, isNew, isLast }) => {
  const cfg       = getConfig(item.type);
  const fadeAnim  = useRef(new Animated.Value(isNew ? 0 : 1)).current;
  const slideAnim = useRef(new Animated.Value(isNew ? -24 : 0)).current;

  useEffect(() => {
    if (!isNew) return;
    Animated.parallel([
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 180 }),
      Animated.timing(fadeAnim,  { toValue: 1, duration: 280, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateX: slideAnim }] }}>
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: !item.lu ? `${colors.primary}07` : colors.background },
        ]}
        onPress={() => onRead(item)}
        activeOpacity={0.72}
      >
        {/* Barre colorée gauche si non-lu */}
        {!item.lu && (
          <View style={[styles.unreadBar, { backgroundColor: cfg.color }]} />
        )}

        {/* Icône */}
        <View style={[styles.cardIcon, { backgroundColor: cfg.bg }]}>
          <Ionicons name={cfg.icon} size={20} color={cfg.color} />
        </View>

        {/* Texte */}
        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text
              style={[styles.cardTitle, { color: colors.text }, !item.lu && styles.cardTitleBold]}
              numberOfLines={1}
            >
              {item.titre}
            </Text>
            <Text style={[styles.cardDate, { color: colors.textLight }]}>
              {formatDate(item.created_at)}
            </Text>
          </View>
          <Text style={[styles.cardMessage, { color: colors.textLight }]} numberOfLines={2}>
            {item.message}
            {item.type === 'like' && (
              <Text style={[styles.cardMessage, { color: colors.textLight }]}>
                {' '}
                {item.titre}
              </Text>
            )}
          </Text>
          <View style={[styles.typeBadge, { backgroundColor: cfg.bg }]}>
            <Ionicons name={cfg.icon} size={9} color={cfg.color} />
            <Text style={[styles.typeBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        {/* Bouton supprimer */}
        <TouchableOpacity
          style={[styles.deleteBtn, { backgroundColor: `${colors.border}70` }]}
          onPress={() => onDelete(item.id)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="trash-outline" size={13} color={colors.textLight} />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Séparateur — sauf après le dernier item */}
      {!isLast && (
        <View style={[styles.separator, { backgroundColor: colors.border }]} />
      )}
    </Animated.View>
  );
};

// ── Écran principal ───────────────────────────────────────────────────────────

const FILTERS: {
  key:   NotificationType | 'all';
  label: string;
  icon:  React.ComponentProps<typeof Ionicons>['name'];
}[] = [
  { key: 'all',          label: 'Tout',        icon: 'apps-outline' },
  { key: 'announcement', label: 'Annonces',    icon: 'megaphone-outline' },
  { key: 'like',         label: 'Likes',       icon: 'heart-outline' },
  { key: 'comment',      label: 'Commentaires',icon: 'chatbubble-outline' },
  { key: 'message',      label: 'Messages',    icon: 'mail-outline' },
  { key: 'publication',      label: 'Publications',    icon: 'newspaper-outline' },
];

const NotificationsScreen: FC = () => {
  const { colors } = useTheme();
  const insets     = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [activeFilter, setActiveFilter]   = useState<NotificationType | 'all'>('all');
  const [latestNotif, setLatestNotif]     = useState<Notification | null>(null);
  const [toast, setToast]                 = useState<Notification | null>(null);
  const newIdsRef                         = useRef<Set<number>>(new Set());

  useLocalNotification(latestNotif);

  const unreadCount = notifications.filter(n => !n.lu).length;

  // ── Chargement ───────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch {
      // silencieux
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Socket ───────────────────────────────────────────────────
  useEffect(() => {
    return subscribeToNotifications((notif: Notification) => {
      newIdsRef.current.add(notif.id);
      setNotifications(prev =>
        prev.some(n => n.id === notif.id) ? prev : [notif, ...prev]
      );
      setLatestNotif(notif);
      setToast(notif);
    });
  }, []);

  // ── Actions ──────────────────────────────────────────────────
  const handleRead = useCallback((notif: Notification) => {
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, lu: true } : n));
    markAsRead(notif.id);
    switch (notif.type) {
      case 'announcement':
        navigation.navigate('AnnonceDetail', { id: notif.entite_id });
        break;
      case 'like':
        navigation.navigate('Tabs', { screen: 'Feed' });
      case 'comment':
        navigation.navigate('Tabs', { screen: 'Feed' });
        break;
      case 'message':
        navigation.navigate('Tabs', { screen: 'Messages' });
        break;
    }
  }, [navigation]);

  const handleDelete = useCallback((id: number) => {
    Alert.alert('Supprimer', 'Supprimer cette notification ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: () => {
          setNotifications(prev => prev.filter(n => n.id !== id));
          newIdsRef.current.delete(id);
          deleteNotification(id);
        },
      },
    ]);
  }, []);

  const handleDeleteAll = useCallback(() => {
    Alert.alert('Tout supprimer', 'Supprimer toutes les notifications ? Cette action est irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Tout supprimer', style: 'destructive',
        onPress: () => {
          setNotifications([]);
          newIdsRef.current.clear();
          deleteAllNotifications();
        },
      },
    ]);
  }, []);

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, lu: true })));
    markAllAsRead();
  };

  // ── Données filtrées ─────────────────────────────────────────
  const filtered = activeFilter === 'all'
    ? notifications
    : notifications.filter(n => n.type === activeFilter);

  // ── Loading ──────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // ── Render ───────────────────────────────────────────────────
  return (
    <View style={[styles.screen, { backgroundColor: colors.feed }]}>

      {/* Toast */}
      {toast && (
        <InAppToast notif={toast} colors={colors} onDismiss={() => setToast(null)} />
      )}

      {/* Header */}
      <View style={[
        styles.header,
        { backgroundColor: colors.background, borderBottomColor: colors.border, paddingTop: insets.top + 10 },
      ]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={[styles.headerSub, { color: colors.primary }]}>
              {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
            </Text>
          )}
        </View>
        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={[styles.headerBtn, { backgroundColor: `${colors.primary}12` }]}
              onPress={handleMarkAllRead}
            >
              <Ionicons name="checkmark-done" size={16} color={colors.primary} />
              <Text style={[styles.headerBtnText, { color: colors.primary }]}>Tout lire</Text>
            </TouchableOpacity>
          )}
          {notifications.length > 0 && (
            <TouchableOpacity
              style={[styles.headerBtn, { backgroundColor: '#EF444412' }]}
              onPress={handleDeleteAll}
            >
              <Ionicons name="trash-outline" size={14} color="#EF4444" />
              <Text style={[styles.headerBtnText, { color: '#EF4444' }]}>Effacer</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filtres — ScrollView horizontal simple */}
      <View style={[styles.filtersWrapper, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContent}
        >
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.key;
            const count    = f.key === 'all'
              ? notifications.length
              : notifications.filter(n => n.type === f.key).length;
            const hasUnread = f.key === 'all'
              ? unreadCount > 0
              : notifications.some(n => n.type === f.key && !n.lu);

            return (
              <TouchableOpacity
                key={f.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive ? colors.primary : 'transparent',
                    borderColor:     isActive ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setActiveFilter(f.key)}
                activeOpacity={0.8}
              >
                <Ionicons name={f.icon} size={12} color={isActive ? '#fff' : colors.textLight} />
                <Text style={[styles.chipText, { color: isActive ? '#fff' : colors.textLight }]}>
                  {f.label}
                </Text>
                {count > 0 && (
                  <View style={[
                    styles.chipBadge,
                    { backgroundColor: isActive ? 'rgba(255,255,255,0.22)' : `${colors.border}` },
                  ]}>
                    <Text style={[styles.chipBadgeText, { color: isActive ? '#fff' : colors.textLight }]}>
                      {count}
                    </Text>
                  </View>
                )}
                {hasUnread && !isActive && (
                  <View style={[styles.chipDot, { backgroundColor: colors.primary }]} />
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Liste — ScrollView vertical, items toujours ancrés en haut */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            tintColor={colors.primary}
          />
        }
      >
        {filtered.length === 0 ? (
          /* État vide */
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={58} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Aucune notification</Text>
            <Text style={[styles.emptySub, { color: colors.textLight }]}>
              {activeFilter === 'all' ? 'Vous êtes à jour !' : 'Aucune notification dans cette catégorie.'}
            </Text>
          </View>
        ) : (
          /* Items — mappés directement, pas de FlatList */
          <View style={[styles.listCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
            {filtered.map((item, index) => (
              <NotifItem
                key={item.id}
                item={item}
                onRead={handleRead}
                onDelete={handleDelete}
                colors={colors}
                isNew={newIdsRef.current.has(item.id)}
                isLast={index === filtered.length - 1}
              />
            ))}
          </View>
        )}
      </ScrollView>

    </View>
  );
};

export default NotificationsScreen;

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen:  { flex: 1 },
  centered:{ flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Toast
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 44,
    left: 12, right: 12,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderLeftWidth: 4,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 10,
  },
  toastIcon:    { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  toastBody:    { flex: 1 },
  toastTitle:   { fontSize: 13, fontWeight: '700', marginBottom: 1 },
  toastMessage: { fontSize: 12 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 13,
    borderBottomWidth: 1,
  },
  headerTitle:   { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  headerSub:     { fontSize: 13, fontWeight: '600', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20,
  },
  headerBtnText: { fontSize: 12, fontWeight: '600' },

  // Filtres
  filtersWrapper: {
    borderBottomWidth: 1,
  },
  filtersContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 4,
    position: 'relative',
  },
  chipText:      { fontSize: 12, fontWeight: '600' },
  chipBadge:     { height: 17, minWidth: 17, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  chipBadgeText: { fontSize: 10, fontWeight: '700' },
  chipDot: {
    position: 'absolute', top: -3, right: -3,
    width: 8, height: 8, borderRadius: 4,
    borderWidth: 1.5, borderColor: '#fff',
  },

  // Liste
  list:        { flex: 1 },
  listContent: { padding: 12 },

  // Card groupée
  listCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },

  // Item
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    position: 'relative',
  },
  unreadBar: {
    position: 'absolute',
    left: 0, top: 8, bottom: 8,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  cardIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 11, flexShrink: 0,
  },
  cardBody:      { flex: 1, marginRight: 8 },
  cardTopRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  cardTitle:     { fontSize: 13, fontWeight: '500', flex: 1, marginRight: 6 },
  cardTitleBold: { fontWeight: '700' },
  cardMessage:   { fontSize: 12, lineHeight: 17, marginBottom: 5, },
  cardDate:      { fontSize: 10, fontWeight: '500', flexShrink: 0 },
  typeBadge:     { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  typeBadgeText: { fontSize: 9, fontWeight: '700' },
  deleteBtn:     { padding: 7, borderRadius: 8, flexShrink: 0 },
  separator:     { height: 1, marginLeft: 69 },

  // Empty
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  emptySub:   { fontSize: 13, textAlign: 'center', paddingHorizontal: 40, lineHeight: 19 },
});