import { FC, useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import useAuthStore from '../../store/authStore';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import { useTheme } from '../../theme/ThemeContext';
import { UserRole } from '../../types';
import { useNavigation } from '@react-navigation/native';
import colors from '../../constants/colors';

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
  colors: any;
}
const Section: FC<SectionProps> = ({ title, children, colors }) => (
  <View style={styles.section}>
    <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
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
  colors: any;
}
const RowItem: FC<RowItemProps> = ({
  icon, iconColor, label, value, onPress,
  rightElement, danger = false, isLast = false,
  colors,
}) => {
  const finalIconColor = iconColor || colors.primary;
  return (
  <TouchableOpacity
    style={[styles.rowItem, isLast && styles.rowItemLast]}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress && !rightElement}
  >
    <View style={[styles.rowIcon, { backgroundColor: `${finalIconColor}15` }]}>
      <Ionicons name={icon as any} size={20} color={finalIconColor} />
    </View>
    <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>
      {label}
    </Text>
    <View style={styles.rowRight}>
      {value && <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>}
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
  
  const user   = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  // theme
  const { colors, isDark, toggleTheme } = useTheme();
  

  const [notifications, setNotifications] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving]               = useState(false);

  // Formulaire édition
  const [editNom,    setEditNom]    = useState(user?.nom    ?? '');
  const [editPrenom, setEditPrenom] = useState(user?.prenom ?? '');
  const [editEmail,  setEditEmail]  = useState(user?.email  ?? '');

  const updateUser = useAuthStore((state) => state.updateUser);

  if (!user) return null;

  const roleConfig = ROLE_CONFIG[user.role];

  // ── Déconnexion ────────────────────────────────────
  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnecter',
          style: 'destructive',
          onPress: () => logout(),
        },
      ]
    );
  };

  // ── Modifier photo ─────────────────────────────────
  const handleChangePhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Autorisez l\'accès à la galerie.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      updateUser({ photo: result.assets[0].uri });
    }
  };

  // ── Sauvegarder profil ─────────────────────────────
  const handleSave = async () => {
    if (!editNom.trim() || !editPrenom.trim() || !editEmail.trim()) {
      Alert.alert('Erreur', 'Tous les champs sont requis.');
      return;
    }
    setSaving(true);
    try {
      // Mock — remplace par appel API quand le back est prêt
      await new Promise((r) => setTimeout(r, 800));
      updateUser({ nom: editNom, prenom: editPrenom, email: editEmail });
      setShowEditModal(false);
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ScrollView
        style={[styles.container, {backgoundColor: colors.background}]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Carte profil ── */}
        <View style={styles.profileCard}>

          {/* Avatar */}
          <TouchableOpacity
            style={styles.avatarWrapper}
            onPress={handleChangePhoto}
            activeOpacity={0.85}
          >
            <AvatarPlaceholder
              nom={user.nom}
              prenom={user.prenom}
              size={88}
              fontSize={30}
              backgroundColor={getAvatarColor(user.id)}
            />
            <View style={styles.cameraBtn}>
              <Ionicons name="camera" size={14} color="#fff" />
            </View>
          </TouchableOpacity>

          {/* Nom */}
          <Text style={styles.profileName}>
            {user.prenom} {user.nom}
          </Text>
          <Text style={styles.profileEmail}>{user.email}</Text>

          {/* Badge rôle */}
          <View style={[
            styles.roleBadge,
            { backgroundColor: `${roleConfig.color}15` },
          ]}>
            <Ionicons
              name={roleConfig.icon as any}
              size={14}
              color={roleConfig.color}
            />
            <Text style={[styles.roleText, { color: roleConfig.color }]}>
              {roleConfig.label}
            </Text>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>12</Text>
              <Text style={styles.statLabel}>Publications</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>3</Text>
              <Text style={styles.statLabel}>Conversations</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>48</Text>
              <Text style={styles.statLabel}>Likes reçus</Text>
            </View>
          </View>

          {/* Bouton modifier */}
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => setShowEditModal(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="pencil-outline" size={16} color={colors.primary} />
            <Text style={styles.editBtnText}>Modifier le profil</Text>
          </TouchableOpacity>
        </View>

        {/* ── Infos spécifiques au rôle ── */}
        {user.role === 'ETUDIANT' && (
          <Section title="Mon cursus" colors={colors}>
            <RowItem icon="school-outline"   label="Filière"  value="Développement web" onPress={() => {}} colors={colors} />
            <RowItem icon="layers-outline"   label="Niveau"   value="Licence 3"         onPress={() => {}} colors={colors} />
            <RowItem icon="card-outline"     label="Matricule" value="2026-DÉVELOPPEMENT WEB-0002" colors={colors} />
            <RowItem icon="calendar-outline" label="Année"    value="2026-2027" isLast colors={colors} />
          </Section>
        )}

        {user.role === 'ENSEIGNANT' && (
          <Section title="Mon profil enseignant" colors={colors}>
            <RowItem icon="ribbon-outline"   label="Grade"      value="Docteur"           onPress={() => {}} colors={colors} />
            <RowItem icon="flask-outline"    label="Spécialité" value="Gestion des projets" onPress={() => {}} isLast colors={colors} />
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
          <RowItem
            icon="information-circle-outline"
            iconColor="#059669"
            label="Version de l'app"
            value="1.0.0"
            colors={colors}
          />
          <RowItem
            icon="document-text-outline"
            iconColor="#059669"
            label="Conditions d'utilisation"
            onPress={() => Alert.alert('CGU', 'Conditions d\'utilisation HENSA.')}
            colors={colors}
          />
          <RowItem
            icon="shield-outline"
            iconColor="#059669"
            label="Politique de confidentialité"
            onPress={() => Alert.alert('Confidentialité', 'Politique de confidentialité HENSA.')}
            colors={colors}
          />
          <RowItem
            icon="megaphone-outline"
            iconColor="#059669"
            label="Annonces"
            onPress={() => navigation.navigate('Annonces' as any)}
            isLast
            colors={colors}
          />
         
        </Section>

        {/* ── Déconnexion ── */}
        <Section title="" colors={colors}>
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

        <Text style={styles.footer}>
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
          <View style={styles.modalContent}>

            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Text style={styles.modalCancel}>Annuler</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Modifier le profil</Text>
              <TouchableOpacity
                onPress={handleSave}
                disabled={saving}
                style={styles.modalSaveBtn}
              >
                {saving
                  ? <ActivityIndicator size="small" color={colors.primary} />
                  : <Text style={styles.modalSaveText}>Sauvegarder</Text>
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
                { label: 'Email',  value: editEmail,  setter: setEditEmail,  placeholder: 'Votre email',
                  keyboard: 'email-address' as const },
              ].map((field) => (
                <View key={field.label} style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{field.label}</Text>
                  <View style={styles.inputWrapper}>
                    <TextInput
                      style={styles.input}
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

// ── Styles ────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  content:   { paddingBottom: 40 },

  // Carte profil
  profileCard: {
    backgroundColor: colors.background,
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 14,
  },
  cameraBtn: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 12,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
  },
  roleText: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 16,
    paddingVertical: 16,
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },

  // Bouton modifier
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },

  // Sections
  section: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    paddingLeft: 4,
  },
  sectionCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    overflow: 'hidden',
  },

  // Row items
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  rowItemLast: {
    borderBottomWidth: 0,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  rowLabelDanger: {
    color: colors.danger,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '45%',
  },
  rowValue: {
    fontSize: 13,
    color: colors.textLight,
    textAlign: 'right',
  },

  // Footer
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textLight,
    marginTop: 8,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background,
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
    borderBottomColor: colors.border,
  },
  modalTitle:    { fontSize: 16, fontWeight: '700', color: colors.text },
  modalCancel:   { fontSize: 15, color: colors.textLight },
  modalSaveBtn:  { minWidth: 90, alignItems: 'flex-end' },
  modalSaveText: { fontSize: 15, color: colors.primary, fontWeight: '700' },
  modalBody:     { padding: 16, paddingBottom: 40 },
  inputGroup:    { marginBottom: 16 },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  inputWrapper: {
    backgroundColor: colors.secondary,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 50,
    justifyContent: 'center',
  },
  input: {
    fontSize: 15,
    color: colors.text,
  },
});