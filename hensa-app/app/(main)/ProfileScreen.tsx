import { FC, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  RefreshControl, // Récupération du composant de rafraîchissement
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import useAuthStore from '../../store/authStore';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import { useTheme } from '../../theme/ThemeContext';
import { UserRole } from '../../types';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';

// ── Config rôles ─────────────────────────────────────────────
const ROLE_CONFIG: Record<UserRole, { label: string; color: string; icon: string }> = {
  ADMIN:      { label: 'Administrateur', color: '#7C3AED', icon: 'shield-checkmark' },
  ENSEIGNANT: { label: 'Enseignant',     color: '#059669', icon: 'school'            },
  ETUDIANT:   { label: 'Étudiant',       color: '#1A73E8', icon: 'person-circle'     },
};

const AVATAR_COLORS = [
  '#1A73E8','#7C3AED','#059669',
  '#DC2626','#D97706','#0891B2',
];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

// ── Sous-composant : Section ──────────────────────────────────
interface SectionProps {
  title: string;
  children: React.ReactNode;
  colors: ReturnType<typeof useTheme>['colors'];
}
const Section: FC<SectionProps> = ({ title, children, colors }) => (
  <View style={styles.section}>
    {title ? (
      <Text style={[styles.sectionTitle, { color: colors.textLight }]}>{title}</Text>
    ) : null}
    <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>{children}</View>
  </View>
);

// ── Sous-composant : Row item ─────────────────────────────────
interface RowItemProps {
  icon: string;
  iconColor?: string;
  label: string;
  value?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  danger?: boolean;
  isLast?: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
}
const RowItem: FC<RowItemProps> = ({
  icon, iconColor, label, value, onPress,
  rightElement, danger = false, isLast = false,
  colors,
}) => {
  const finalIconColor = iconColor || colors.primary;
  return (
    <TouchableOpacity
      style={[
        styles.rowItem,
        { borderBottomColor: colors.border },
        isLast && styles.rowItemLast,
      ]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress && !rightElement}
    >
      <View style={[styles.rowIcon, { backgroundColor: `${finalIconColor}15` }]}>
        <Ionicons name={icon as any} size={20} color={finalIconColor} />
      </View>
      <Text style={[
        styles.rowLabel,
        { color: danger ? colors.danger : colors.text },
      ]}>
        {label}
      </Text>
      <View style={styles.rowRight}>
        {value && (
          <Text style={[styles.rowValue, { color: colors.textLight }]} numberOfLines={1}>
            {value}
          </Text>
        )}
        {rightElement}
        {onPress && !rightElement && (
          <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
        )}
      </View>
    </TouchableOpacity>
  );
};

// ── Écran principal ───────────────────────────────────────────
const ProfileScreen: FC = () => {
  const navigation = useNavigation();

  const user       = useAuthStore((state) => state.user);
  const logout     = useAuthStore((state) => state.logout);
  const updateUser = useAuthStore((state) => state.updateUser);

  const { colors, isDark, toggleTheme } = useTheme();

  const [notifications, setNotifications] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving]               = useState(false);
  const [refreshing, setRefreshing]       = useState(false);

  // States du formulaire de modification
  const [editNom,    setEditNom]    = useState('');
  const [editPrenom, setEditPrenom] = useState('');
  const [editEmail,  setEditEmail]  = useState('');
  const [stats, setStats] = useState({ publications: 0, conversations: 0, likes: 0 });

  const handleOpenEditModal = () => {
    setEditNom(user?.nom ?? '');
    setEditPrenom(user?.prenom ?? '');
    setEditEmail(user?.email ?? '');
    setShowEditModal(true);
  };

  // ── Fonction centrale de chargement / rafraîchissement ──
  const fetchAllProfileData = async () => {
    if (!user) return;
    try {
      // 1. Récupération des statistiques
      try {
        const { data } = await api.get('/profil/stats');
        setStats({
          publications: data.publications_count ?? 0,
          conversations: data.conversations_count ?? 0,
          likes: data.likes_count ?? 0,
        });
      } catch (error) {
        const { data: pubs } = await api.get<any[]>('/profil/publications');
        const totalLikes = pubs.reduce((sum, p) => sum + (p.likes_count ?? 0), 0);
        setStats(prev => ({
          ...prev,
          publications: pubs.length,
          likes: totalLikes,
        }));
      }

      // 2. Récupération des infos utilisateur (Met à jour le sous-objet cursus)
      const { data: refreshedUser } = await api.get('/profil/me');
      updateUser(refreshedUser);

    } catch (err) {
      console.error("Erreur lors de l'actualisation du profil:", err);
    }
  };

  // Chargement initial
  useEffect(() => {
    fetchAllProfileData();
  }, [user?.id]);

  // Déclencheur du Pull-to-Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAllProfileData();
    setRefreshing(false);
  }, [user?.id]);

  if (!user) return null;
  const roleConfig = ROLE_CONFIG[user.role];

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnecter', style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  const handleChangePhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', "Autorisez l'accès à la galerie.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const formData = new FormData();
    formData.append('photo', {
      uri:   asset.uri,
      name: asset.fileName ?? `photo-${Date.now()}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    } as any);

    try {
      const { data } = await api.patch('/profil/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser({ photo: data.photo_profil });
    } catch (error) {
      Alert.alert('Erreur', "Impossible de mettre à jour la photo.");
    }
  };

  const handleSave = async () => {
    const cleanNom = editNom.trim();
    const cleanPrenom = editPrenom.trim();
    const cleanEmail = editEmail.trim();

    if (!cleanNom || !cleanPrenom || !cleanEmail) {
      Alert.alert('Champs requis', 'Veuillez remplir le nom, le prénom et l’email.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.patch('/profil', { 
        nom: cleanNom, 
        prenom: cleanPrenom, 
        email: cleanEmail 
      });
      
      updateUser({ 
        nom: data.nom ?? cleanNom, 
        prenom: data.prenom ?? cleanPrenom, 
        email: data.email ?? cleanEmail 
      });
      
      setShowEditModal(false);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder les modifications.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.feed }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.card}
          />
        }
      >
        {/* ── Carte profil ── */}
        <View style={[styles.profileCard, { backgroundColor: colors.background }]}>

          {/* Avatar */}
          <TouchableOpacity
            style={styles.avatarWrapper}
            onPress={handleChangePhoto}
            activeOpacity={0.85}
          >
            <AvatarPlaceholder
              nom={user.nom}
              prenom={user.prenom}
              photoProfil={user.photo}
              size={88}
              fontSize={30}
              backgroundColor={getAvatarColor(user.id)}
              navigable={false}
            />
            <View style={[
              styles.cameraBtn,
              { backgroundColor: colors.primary, borderColor: colors.background },
            ]}>
              <Ionicons name="camera" size={14} color="#fff" />
            </View>
          </TouchableOpacity>

          {/* Nom complet */}
          <Text style={[styles.profileName, { color: colors.text }]}>
            {user.prenom} {user.nom}
          </Text>
          <Text style={[styles.profileEmail, { color: colors.textLight }]}>
            {user.email}
          </Text>

          {/* Badge rôle */}
          <View style={[styles.roleBadge, { backgroundColor: `${roleConfig.color}15` }]}>
            <Ionicons name={roleConfig.icon as any} size={14} color={roleConfig.color} />
            <Text style={[styles.roleText, { color: roleConfig.color }]}>
              {roleConfig.label}
            </Text>
          </View>

          {/* Stats */}
          <View style={[styles.statsRow, { backgroundColor: colors.secondary }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>{stats.publications}</Text>
              <Text style={[styles.statLabel, { color: colors.textLight }]}>Publications</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>{stats.likes}</Text>
              <Text style={[styles.statLabel, { color: colors.textLight }]}>Likes reçus</Text>
            </View>
          </View>

          {/* Bouton modifier */}
          <TouchableOpacity
            style={[styles.editBtn, { borderColor: colors.primary }]}
            onPress={handleOpenEditModal}
            activeOpacity={0.85}
          >
            <Ionicons name="pencil-outline" size={16} color={colors.primary} />
            <Text style={[styles.editBtnText, { color: colors.primary }]}>
              Modifier le profil
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Infos spécifiques : ETUDIANT ── */}
        {user.role === 'ETUDIANT' && (
          <Section title="Mon cursus" colors={colors}>
            <View style={[styles.cursusGrid, { borderColor: colors.border }]}>

              <View style={[styles.cursusCell, styles.cursusCellBorderRight, styles.cursusCellBorderBottom, { borderColor: colors.border }]}>
                <View style={styles.cursusCellLabel}>
                  <Ionicons name="business-outline" size={12} color={colors.textLight} />
                  <Text style={[styles.cursusCellLabelText, { color: colors.textLight }]}>Filière</Text>
                </View>
                <Text style={[styles.cursusCellValue, { color: colors.text }]} numberOfLines={1}>
                  {user.cursus?.filiere || 'Non renseignée'}
                </Text>
              </View>

              <View style={[styles.cursusCell, styles.cursusCellBorderBottom, { borderColor: colors.border }]}>
                <View style={styles.cursusCellLabel}>
                  <Ionicons name="layers-outline" size={12} color={colors.textLight} />
                  <Text style={[styles.cursusCellLabelText, { color: colors.textLight }]}>Niveau</Text>
                </View>
                <Text style={[styles.cursusCellValue, { color: colors.text }]} numberOfLines={1}>
                  {user.cursus?.niveau || 'Non renseigné'}
                </Text>
              </View>

              <View style={[styles.cursusCell, styles.cursusCellBorderRight, { borderColor: colors.border }]}>
                <View style={styles.cursusCellLabel}>
                  <Ionicons name="card-outline" size={12} color={colors.textLight} />
                  <Text style={[styles.cursusCellLabelText, { color: colors.textLight }]}>Matricule</Text>
                </View>
                <Text
                  style={[styles.cursusCellValue, styles.cursusCellMono, { color: colors.text, fontSize: 12 }]}
                  numberOfLines={1}
                >
                  {user.cursus?.matricule || 'N/A'}
                </Text>
              </View>

              <View style={styles.cursusCell}>
                <View style={styles.cursusCellLabel}>
                  <Ionicons name="calendar-outline" size={12} color={colors.textLight} />
                  <Text style={[styles.cursusCellLabelText, { color: colors.textLight }]}>Année</Text>
                </View>
                <Text style={[styles.cursusCellValue, { color: colors.text }]} numberOfLines={1}>
                  {user.cursus?.annee_universitaire || 'Non spécifiée'}
                </Text>
              </View>

            </View>
          </Section>
        )}

        {/* ── Infos spécifiques : ENSEIGNANT ── */}
        {user.role === 'ENSEIGNANT' && (
          <Section title="Mon profil enseignant" colors={colors}>
            <RowItem icon="ribbon-outline" label="Grade" value={user.grade || 'Non renseigné'} onPress={() => {}} colors={colors} />
            <RowItem icon="flask-outline" label="Spécialité" value={user.specialite || 'Non renseignée'} onPress={() => {}} isLast colors={colors} />
          </Section>
        )}

        {/* ── Paramètres ── */}
        <Section title="Paramètres" colors={colors}>
          <RowItem
            icon="notifications-outline"
            label="Notifications"
            rightElement={
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: colors.border, true: `${colors.primary}60` }}
                thumbColor={notifications ? colors.primary : colors.textLight}
              />
            }
            colors={colors}
          />
          <RowItem
            icon="moon-outline"
            label="Mode sombre"
            rightElement={
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: colors.border, true: `${colors.primary}60` }}
                thumbColor={isDark ? colors.primary : colors.textLight}
              />
            }
            colors={colors}
          />
          <RowItem
            icon="lock-closed-outline"
            label="Changer le mot de passe"
            onPress={() => Alert.alert('Bientôt', 'Fonctionnalité à venir.')}
            isLast
            colors={colors}
          />
        </Section>

        {/* ── À propos ── */}
        <Section title="À propos" colors={colors}>
          <RowItem icon="information-circle-outline" iconColor="#059669" label="Version de l'app" value="1.0.0" colors={colors} />
          <RowItem icon="document-text-outline" iconColor="#059669" label="Conditions d'utilisation" onPress={() => Alert.alert('CGU', "Conditions d'utilisation HENSA.")} colors={colors} />
          <RowItem icon="shield-outline" iconColor="#059669" label="Politique de confidentialité" onPress={() => Alert.alert('Confidentialité', 'Politique de confidentialité HENSA.')} colors={colors} />
          <RowItem icon="megaphone-outline" iconColor="#059669" label="Annonces" onPress={() => navigation.navigate('Annonces' as any)} isLast colors={colors} />
        </Section>

        {/* ── Déconnexion ── */}
        <Section title="Déconnexion" colors={colors}>
          <RowItem
            icon="log-out-outline"
            iconColor={colors.danger}
            label="Se déconnecter"
            danger
            onPress={handleLogout}
            isLast
            colors={colors}
          />
        </Section>

        <Text style={[styles.footer, { color: colors.textLight }]}>
          © {new Date().getFullYear()} HENSA — Tous droits réservés
        </Text>
      </ScrollView>

      {/* ── Modal modification profil ── */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowEditModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>

            {/* Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Text style={[styles.modalCancel, { color: colors.textLight }]}>Annuler</Text>
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Modifier le profil</Text>
              <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.modalSaveBtn}>
                {saving
                  ? <ActivityIndicator size="small" color={colors.primary} />
                  : <Text style={[styles.modalSaveText, { color: colors.primary }]}>Sauvegarder</Text>
                }
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              {[
                { label: 'Prénom', value: editPrenom, setter: setEditPrenom, placeholder: 'Votre prénom' },
                { label: 'Nom',    value: editNom,    setter: setEditNom,    placeholder: 'Votre nom'    },
                { label: 'Email',  value: editEmail,  setter: setEditEmail,  placeholder: 'Votre email', keyboard: 'email-address' as const },
              ].map((field) => (
                <View key={field.label} style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>{field.label}</Text>
                  <View style={[
                    styles.inputWrapper,
                    { backgroundColor: colors.secondary, borderColor: colors.border },
                  ]}>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      value={field.value}
                      onChangeText={field.setter}
                      placeholder={field.placeholder}
                      placeholderTextColor={colors.textLight}
                      keyboardType={field.keyboard ?? 'default'}
                      autoCapitalize={field.keyboard ? 'none' : 'words'}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

export default ProfileScreen;

// ── Styles restés identiques ──
const styles = StyleSheet.create({
  container: { flex: 1 },
  content:   { paddingBottom: 40 },
  profileCard: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  avatarWrapper: { position: 'relative', marginBottom: 14 },
  cameraBtn: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  profileName:  { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  profileEmail: { fontSize: 14, marginBottom: 12 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
  },
  roleText: { fontSize: 13, fontWeight: '700' },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    borderRadius: 16,
    paddingVertical: 16,
    marginBottom: 16,
  },
  statItem:    { flex: 1, alignItems: 'center' },
  statValue:   { fontSize: 20, fontWeight: '800' },
  statLabel:   { fontSize: 12, marginTop: 2 },
  statDivider: { width: 1, height: 32 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  editBtnText: { fontSize: 14, fontWeight: '600' },
  section:      { marginBottom: 16, paddingHorizontal: 16 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    paddingLeft: 4,
  },
  sectionCard: { borderRadius: 16, overflow: 'hidden' },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowItemLast: { borderBottomWidth: 0 },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '45%',
  },
  rowValue: { fontSize: 13, textAlign: 'right' },
  footer: { textAlign: 'center', fontSize: 12, marginTop: 8 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle:    { fontSize: 16, fontWeight: '700' },
  modalCancel:   { fontSize: 15 },
  modalSaveBtn:  { minWidth: 90, alignItems: 'flex-end' },
  modalSaveText: { fontSize: 15, fontWeight: '700' },
  modalBody:     { padding: 16, paddingBottom: 40 },
  inputGroup:    { marginBottom: 16 },
  inputLabel:    { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  inputWrapper: {
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 50,
    justifyContent: 'center',
  },
  input: { fontSize: 15 },
  cursusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cursusCell: {
    width: '50%',
    padding: 14,
  },
  cursusCellBorderRight: {
    borderRightWidth: 0.5,
  },
  cursusCellBorderBottom: {
    borderBottomWidth: 0.5,
  },
  cursusCellLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  cursusCellLabelText: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  cursusCellValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  cursusCellMono: {
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  },
});