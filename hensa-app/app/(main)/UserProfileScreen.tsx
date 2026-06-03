import { FC, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import api from '../../services/api';
import { MainStackParamList } from '../../types/navigation';
import { Publication, UserRole } from '../../types';

const AVATAR_COLORS = ['#1A73E8','#7C3AED','#059669','#DC2626','#D97706','#0891B2'];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

const ROLE_CONFIG: Record<UserRole, { label: string; color: string; icon: string }> = {
  ADMIN:      { label: 'Administrateur', color: '#7C3AED', icon: 'shield-checkmark' },
  ENSEIGNANT: { label: 'Enseignant',     color: '#059669', icon: 'school'            },
  ETUDIANT:   { label: 'Étudiant',       color: '#1A73E8', icon: 'person-circle'     },
};

interface PublicUser {
  id:           number;
  nom:          string;
  prenom:       string;
  photo_profil: string | null;
  role:         UserRole;
  matricule?:   string | null;
  filiere_nom?: string | null;
  niveau_nom?:  string | null;
  specialite?:  string | null;
  grade?:       string | null;
}

const UserProfileScreen: FC = () => {
  const { colors }  = useTheme();
  const navigation  = useNavigation();
  const route       = useRoute<RouteProp<MainStackParamList, 'UserProfile'>>();
  const { userId }  = route.params;
  const insets      = useSafeAreaInsets();

  const [user, setUser]   = useState<PublicUser | null>(null);
  const [pubs, setPubs]   = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [{ data: userData }, { data: userPubs }] = await Promise.all([
          api.get<PublicUser>(`/users/${userId}`),
          api.get<Publication[]>(`/publications/user/${userId}`),
        ]);
        setUser(userData);
        setPubs(userPubs);
      } catch (err) {
        console.error("Erreur de chargement du profil", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [userId]);

  const totalLikes = pubs.reduce((sum, p) => sum + (p.nb_likes ?? 0), 0);

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <Text style={{ color: colors.textLight }}>Profil introuvable.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
          <Text style={{ color: colors.primary }}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const roleConfig = ROLE_CONFIG[user.role];

  return (
    <View style={[styles.root, { backgroundColor: colors.feed }]}>
      
      {/* ── Header Dynamique ── */}
      <View style={[
        styles.header, 
        { 
          backgroundColor: colors.background, 
          paddingTop: insets.top + 10, 
          borderBottomColor: colors.border 
        }
      ]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {user.prenom} {user.nom}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* ── En-tête Profil (Cover & Avatar) ── */}
        <View style={[styles.profileHeader, { backgroundColor: colors.background }]}>
          <View style={[styles.coverPhoto, { backgroundColor: `${getAvatarColor(user.id)}20` }]} />
          
          <View style={styles.avatarContainer}>
            <AvatarPlaceholder
              nom={user.nom}
              prenom={user.prenom}
              userId={user.id}
              photoProfil={user.photo_profil}
              size={100}
              fontSize={36}
              backgroundColor={getAvatarColor(user.id)}
              navigable={false}
            />
          </View>

          <Text style={[styles.name, { color: colors.text }]}>
            {user.prenom} {user.nom}
          </Text>
          
          <View style={[styles.roleBadge, { backgroundColor: `${roleConfig.color}15` }]}>
            <Ionicons name={roleConfig.icon as any} size={14} color={roleConfig.color} />
            <Text style={[styles.roleText, { color: roleConfig.color }]}>{roleConfig.label}</Text>
          </View>

          {/* Stats */}
          <View style={[styles.statsRow, { backgroundColor: colors.secondary }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>{pubs.length}</Text>
              <Text style={[styles.statLabel, { color: colors.textLight }]}>Publications</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>{totalLikes}</Text>
              <Text style={[styles.statLabel, { color: colors.textLight }]}>Likes reçus</Text>
            </View>
          </View>
        </View>

        {/* ── Publications ── */}
        <Text style={[styles.sectionTitle, { color: colors.textLight }]}>PUBLICATIONS ({pubs.length})</Text>

        {pubs.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.background }]}>
            <Ionicons name="document-text-outline" size={48} color={colors.textLight} />
            <Text style={[styles.emptyText, { color: colors.textLight }]}>
              Aucune publication pour le moment.
            </Text>
          </View>
        ) : (
          pubs.map((pub) => (
            <View key={pub.id} style={[styles.pubCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.pubContent, { color: colors.text }]}>{pub.contenu}</Text>
              <View style={styles.pubFooter}>
                <View style={styles.pubStat}>
                  <Ionicons name={pub.liked_by_me ? "heart" : "heart-outline"} size={16} color={pub.liked_by_me ? "#EF4444" : colors.textLight} />
                  <Text style={[styles.pubStatText, { color: colors.textLight }]}>{pub.nb_likes}</Text>
                </View>
                <View style={styles.pubStat}>
                  <Ionicons name="chatbubble-outline" size={16} color={colors.textLight} />
                  <Text style={[styles.pubStatText, { color: colors.textLight }]}>{pub.nb_commentaires}</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

export default UserProfileScreen;

// ... Conserve ici ton objet `const styles = StyleSheet.create({...})` d'origine

const styles = StyleSheet.create({
  root:    { flex: 1 },
  centered:{ flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: 40 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  backBtn:     { padding: 8, width: 40 },
  headerTitle: { fontSize: 17, fontWeight: '700', flex: 1, textAlign: 'center' },

  profileHeader: {
    alignItems: 'center',
    paddingBottom: 24,
    marginBottom: 16,
  },
  coverPhoto: {
    width: '100%',
    height: 100,
    position: 'absolute',
    top: 0,
  },
  avatarContainer: {
    marginTop: 40, // Fait chevaucher l'avatar sur la cover
    padding: 4,
    backgroundColor: '#fff', // Optionnel: crée un contour blanc autour de l'avatar
    borderRadius: 60,
  },
  name: { fontSize: 24, fontWeight: '800', marginTop: 12, marginBottom: 6 },
  roleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 20, marginBottom: 24,
  },
  roleText: { fontSize: 13, fontWeight: '700' },

  statsRow: {
    flexDirection: 'row', alignItems: 'center',
    width: '90%', borderRadius: 16, paddingVertical: 16,
  },
  statItem:    { flex: 1, alignItems: 'center' },
  statValue:   { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  statLabel:   { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  statDivider: { width: 1, height: 32 },

  sectionTitle: {
    fontSize: 13, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 0.8,
    marginBottom: 12, marginHorizontal: 20,
  },
  emptyCard: {
    alignItems: 'center', gap: 12,
    marginHorizontal: 16, paddingVertical: 40, 
    borderRadius: 16,
  },
  emptyText: { fontSize: 15 },

  pubCard: {
    marginHorizontal: 16, marginBottom: 12,
    padding: 16, borderRadius: 16, borderWidth: 1,
  },
  pubContent:   { fontSize: 15, lineHeight: 22, marginBottom: 16 },
  pubFooter:    { flexDirection: 'row', gap: 20, marginTop: 8 },
  pubStat:      { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pubStatText:  { fontSize: 14, fontWeight: '500' },
});