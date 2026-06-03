import { FC, useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';
import { Annonce, PriorityType, AudienceType } from '../../types';
import { getAnnonces } from '../../services/annonceService';
import { useTheme } from '../../theme/ThemeContext';
import AppHeader from '../../components/AppHeader';
import { getSocket } from '../../services/socketService';


type NavProp = NativeStackNavigationProp<MainStackParamList>;

const PRIORITY_CONFIG: Record<PriorityType, { label: string; color: string; icon: string }> = {
  high:   { label: 'Urgent',    color: '#DC2626', icon: 'alert-circle'      },
  normal: { label: 'Normal',    color: '#059669', icon: 'information-circle'},
};

const AUDIENCE_CONFIG: Record<AudienceType, { label: string; color: string }> = {
  Tous:        { label: 'Tous',        color: '#1A73E8' },
  Etudiants:   { label: 'Étudiants',   color: '#7C3AED' },
  Enseignants: { label: 'Enseignants', color: '#059669' },
};

// ── Fonction Date Corrigée ───────────────────────────────────────────
const formatDate = (iso: string): string => {
  const diffInSeconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  // 🟢 Sécurisation anti-temps négatif causé par les timezones
  const diff = Math.max(0, diffInSeconds);

  if (diff < 60) return "À l'instant";
  if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `Il y a ${Math.floor(diff / 86400)} j`;
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
};

// ── Annonce Card ─────────────────────────────────────────────
interface AnnonceCardProps {
  item:    Annonce;
  onPress: () => void;
  colors:  any;
}
const AnnonceCard: FC<AnnonceCardProps> = ({ item, onPress, colors }) => {
  const priority = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG['normal'];
  const audience = AUDIENCE_CONFIG[item.audience] || AUDIENCE_CONFIG['Tous'];
  return (
    <TouchableOpacity
      style={[s.card, { backgroundColor: colors.card }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[s.priorityBar, { backgroundColor: priority.color }]} />

      <View style={s.cardBody}>
        <View style={s.badgeRow}>
          <View style={[s.priorityBadge, { backgroundColor: `${priority.color}15` }]}>
            <Ionicons name={priority.icon as any} size={12} color={priority.color} />
            <Text style={[s.priorityText, { color: priority.color }]}>{priority.label}</Text>
          </View>
          <View style={[s.audienceBadge, { backgroundColor: `${audience.color}15` }]}>
            <Text style={[s.audienceText, { color: audience.color }]}>{audience.label}</Text>
          </View>
          <Text style={[s.cardDate, { color: colors.textLight }]}>
            {formatDate(item.created_at)}
          </Text>
        </View>

        <Text style={[s.cardTitle, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        <Text style={[s.cardPreview, { color: colors.textLight }]} numberOfLines={2}>
          {item.content}
        </Text>

        <View style={s.cardFooter}>
          <Text style={[s.readMore, { color: colors.primary }]}>Lire la suite</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── Écran principal ──────────────────────────────────────────
const AnnoncesScreen: FC = () => {
  const navigation = useNavigation<NavProp>();
  const { colors } = useTheme();
  

  const userRole: 'Etudiants' | 'Enseignants' | 'Admin' = 'Etudiants'; 

  const [annonces, setAnnonces]   = useState<Annonce[]>([]);
  const [filtered, setFiltered]   = useState<Annonce[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]       = useState('');
  const [activeFilter, setActiveFilter] = useState<PriorityType | 'all'>('all');

  const loadData = useCallback(async () => {
    try {
      const data = await getAnnonces();
      setAnnonces(data);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Écoute du Temps Réel via Socket.io
  useEffect(() => {
    const socket = getSocket();

    const onNewAnnouncement = (newAnnonce: Annonce) => {
      setAnnonces((currentAnnonces) => {
        if (currentAnnonces.some((a) => a.id === newAnnonce.id)) return currentAnnonces;
        return [newAnnonce, ...currentAnnonces];
      });
    };

    const onDeleteAnnouncement = (payload: { id: number }) => {
      setAnnonces((currentAnnonces) => currentAnnonces.filter((a) => a.id !== payload.id));
    };

    socket.on('new_announcement', onNewAnnouncement);
    socket.on('delete_announcement', onDeleteAnnouncement);

    return () => {
      socket.off('new_announcement', onNewAnnouncement);
      socket.off('delete_announcement', onDeleteAnnouncement);
    };
  }, []);

  // 🟢 Filtre combiné : Rôle + Recherche + Priorité
  useEffect(() => {
    let result = annonces;

    // 1. Filtrage strict par Rôle de l'utilisateur
    if (userRole === 'Etudiants') {
      // Un étudiant ne voit que les annonces destinées à Tout le monde ou aux Étudiants
      result = result.filter((a) => a.audience === 'Tous' || a.audience === 'Etudiants');
    } else if (userRole === 'Enseignants') {
      // Un enseignant ne voit que les annonces pour Tout le monde ou les Enseignants
      result = result.filter((a) => a.audience === 'Tous' || a.audience === 'Enseignants');
    }

    // 2. Filtrage par priorité (Boutons de filtres)
    if (activeFilter !== 'all') {
      result = result.filter((a) => a.priority === activeFilter);
    }

    // 3. Filtrage par barre de recherche
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((a) =>
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
      );
    }

    setFiltered(result);
  }, [search, activeFilter, annonces, userRole]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const urgentCount   = filtered.filter((a) => a.priority === 'high').length;
  const importantCount = filtered.filter((a) => a.priority === 'normal').length;

  const FILTERS: { key: PriorityType | 'all'; label: string }[] = [
    { key: 'all',      label: 'Toutes'    },
    { key: 'high',     label: 'Urgentes'  },
    { key: 'normal',   label: 'Normales'  },
  ];

  // 🟢 Extraction du Header (Recherche + Filtres) pour l'intégrer proprement à la FlatList
  const renderHeader = () => (
    <View style={{ backgroundColor: colors.feed }}>
      {/* Résumé rapide */}
      {(urgentCount > 0 || importantCount > 0) && (
        <View style={[s.alertBanner, { backgroundColor: '#DC262610' }]}>
          <Ionicons name="alert-circle" size={18} color="#DC2626" />
          <Text style={[s.alertText, { color: '#DC2626' }]}>
            {urgentCount > 0
              ? `${urgentCount} annonce${urgentCount > 1 ? 's' : ''} urgente${urgentCount > 1 ? 's' : ''}`
              : `${importantCount} annonce${importantCount > 1 ? 's' : ''} importante${importantCount > 1 ? 's' : ''}`
            }
          </Text>
        </View>
      )}

      {/* Recherche */}
      <View style={[s.searchBar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Ionicons name="search-outline" size={18} color={colors.textLight} />
        <TextInput
          style={[s.searchInput, { color: colors.text, backgroundColor: colors.inputBg }]}
          placeholder="Rechercher une annonce..."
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

      {/* Filtres Horizontaux */}
      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(f) => f.key}
        showsHorizontalScrollIndicator={false}
        style={[s.filtersWrapper, { backgroundColor: colors.background, borderBottomColor: colors.border }]}
        contentContainerStyle={s.filtersContent}
        renderItem={({ item: f }) => {
          const isActive = activeFilter === f.key;
          // Le compteur prend désormais en compte le filtre de rôle appliqué en amont
          const count = f.key === 'all'
            ? filtered.length
            : filtered.filter((a) => a.priority === f.key).length;

          return (
            <TouchableOpacity
              style={[
                s.filterChip,
                {
                  backgroundColor: isActive ? colors.primary : colors.inputBg,
                  borderColor:     isActive ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setActiveFilter(f.key)}
              activeOpacity={0.8}
            >
              <Text style={[s.filterChipText, { color: isActive ? '#fff' : colors.textLight }]}>
                {f.label}
              </Text>
              {count > 0 && (
                <View style={[s.filterCount, { backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : colors.border }]}>
                  <Text style={[s.filterCountText, { color: isActive ? '#fff' : colors.textLight }]}>
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );

  if (loading) {
    return (
      <View style={[s.centered, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="Annonces" showBack />

      {/* 🟢 Une seule FlatList parente pour éviter l'écrasement des composants au scroll */}
      <FlatList
        data={filtered}
        keyExtractor={(a) => a.id.toString()}
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => (
          <AnnonceCard
            item={item}
            colors={colors}
            onPress={() => navigation.navigate('AnnonceDetail', { id: item.id })}
          />
        )}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={s.emptyState}>
            <Ionicons name="megaphone-outline" size={64} color={colors.border} />
            <Text style={[s.emptyTitle, { color: colors.text }]}>Aucune annonce</Text>
            <Text style={[s.emptySubtitle, { color: colors.textLight }]}>
              {search ? `Aucun résultat pour "${search}"` : 'Aucune annonce disponible pour votre profil'}
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default AnnoncesScreen;

const s = StyleSheet.create({
  container: { flex: 1 },
  centered:  { flex: 1, alignItems: 'center', justifyContent: 'center' },
  alertBanner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  alertText: { fontSize: 13, fontWeight: '600' },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10, borderBottomWidth: 1 },
  searchInput: { flex: 1, fontSize: 15, height: 38, borderRadius: 19, paddingHorizontal: 14 },
  filtersWrapper:  { borderBottomWidth: 1, flexGrow: 0 },
  filtersContent:  { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  filterChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, gap: 6 },
  filterChipText:  { fontSize: 13, fontWeight: '600' },
  filterCount:     { borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  filterCountText: { fontSize: 11, fontWeight: '700' },
  
  // 🟢 "flex: 1" supprimé d'ici pour que la liste défile naturellement sous le header injecté
  listContent: { paddingBottom: 40 }, 
  
  card: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 2, marginHorizontal: 16 },
  priorityBar: { width: 5 },
  cardBody:    { flex: 1, padding: 14 },
  badgeRow:    { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' },
  priorityBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, gap: 4 },
  priorityText: { fontSize: 11, fontWeight: '700' },
  audienceBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  audienceText:  { fontSize: 11, fontWeight: '600' },
  cardDate:      { fontSize: 11, marginLeft: 'auto' },
  cardTitle:     { fontSize: 16, fontWeight: '800', lineHeight: 22, marginBottom: 6 },
  cardPreview:   { fontSize: 13, lineHeight: 19, marginBottom: 10 },
  cardFooter:    { flexDirection: 'row', alignItems: 'center', gap: 2 },
  readMore:      { fontSize: 13, fontWeight: '600' },
  emptyState:   { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyTitle:   { fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  emptySubtitle:{ fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },
});