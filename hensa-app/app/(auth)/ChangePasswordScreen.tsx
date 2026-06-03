import { FC, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from '../../store/authStore';
import { changePassword } from '../../services/authService';
import { ApiError } from '../../services/api';
import { useTheme } from '../../theme/ThemeContext';
import type { AppColors } from '../../theme/colors';

// ── Validation ────────────────────────────────────────────────────────────────

const validatePassword = (v: string): string | null => {
  if (!v) return 'Le mot de passe est requis';
  if (v.length < 6) return 'Minimum 6 caractères';
  return null;
};

const validateConfirm = (password: string, confirm: string): string | null => {
  if (!confirm) return 'Veuillez confirmer le mot de passe';
  if (password !== confirm) return 'Les mots de passe ne correspondent pas';
  return null;
};

// ── Composant ─────────────────────────────────────────────────────────────────

const ChangePasswordScreen: FC = () => {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const user       = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [password, setPassword]         = useState('');
  const [confirm, setConfirm]           = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm]   = useState(false);
  const [loading, setLoading]           = useState(false);
  const [serverError, setServerError]   = useState<string | null>(null);
  const [fieldErrors, setFieldErrors]   = useState<{
    password?: string;
    confirm?:  string;
  }>({});

  const clearField = (key: 'password' | 'confirm') =>
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));

  // ── Soumission ──────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    const passwordError = validatePassword(password);
    const confirmError  = validateConfirm(password, confirm);

    if (passwordError || confirmError) {
      setFieldErrors({
        password: passwordError ?? undefined,
        confirm:  confirmError  ?? undefined,
      });
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setLoading(true);

    try {
      await changePassword(user!.id, password);
      await updateUser({ premiere_connexion: false });
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'Une erreur est survenue. Réessayez.',
      );
      setLoading(false);
    }
  };

  // ── Rendu ───────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* En-tête */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="lock-open-outline" size={32} color={colors.primary} />
          </View>
          <Text style={styles.title}>Bienvenue sur HENSA</Text>
          <Text style={styles.subtitle}>
            Pour sécuriser votre compte, veuillez définir un nouveau mot de passe
            avant de continuer.
          </Text>
        </View>

        {/* Infos utilisateur */}
        <View style={styles.userCard}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>
              {user?.prenom?.[0]?.toUpperCase()}{user?.nom?.[0]?.toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.userName}>{user?.prenom} {user?.nom}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>

        {/* Erreur serveur */}
        {serverError && (
          <View style={styles.serverErrorBox}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={styles.serverErrorText}>{serverError}</Text>
          </View>
        )}

        {/* Formulaire */}
        <View style={styles.form}>

          {/* Nouveau mot de passe */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nouveau mot de passe</Text>
            <View style={[styles.inputWrapper, fieldErrors.password ? styles.inputError : null]}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={fieldErrors.password ? colors.danger : colors.textLight}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={colors.textLight}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  clearField('password');
                  setServerError(null);
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textLight}
                />
              </TouchableOpacity>
            </View>
            {fieldErrors.password && (
              <Text style={styles.errorText}>{fieldErrors.password}</Text>
            )}
          </View>

          {/* Confirmation */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirmer le mot de passe</Text>
            <View style={[styles.inputWrapper, fieldErrors.confirm ? styles.inputError : null]}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={fieldErrors.confirm ? colors.danger : colors.textLight}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={colors.textLight}
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                value={confirm}
                onChangeText={(t) => {
                  setConfirm(t);
                  clearField('confirm');
                }}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm((v) => !v)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textLight}
                />
              </TouchableOpacity>
            </View>
            {fieldErrors.confirm && (
              <Text style={styles.errorText}>{fieldErrors.confirm}</Text>
            )}
          </View>

          {/* Bouton */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitButtonText}>Définir mon mot de passe</Text>}
          </TouchableOpacity>

        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ChangePasswordScreen;

// ── Styles ────────────────────────────────────────────────────────────────────

const makeStyles = (colors: AppColors) => StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 72,
    paddingBottom: 40,
  },

  // En-tête
  header: {
    marginBottom: 28,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: `${colors.primary}20`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textLight,
    lineHeight: 22,
  },

  // Carte utilisateur
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.secondary,
    borderRadius: 14,
    padding: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  userEmail: {
    fontSize: 13,
    color: colors.textLight,
    marginTop: 2,
  },

  // Erreur serveur
  serverErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: `${colors.danger}20`,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  serverErrorText: {
    flex: 1,
    fontSize: 13,
    color: colors.danger,
  },

  // Formulaire
  form:       { gap: 4 },
  inputGroup: { marginBottom: 16 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 12,
    height: 52,
  },
  inputError: { borderColor: colors.danger },
  inputIcon:  { marginRight: 10 },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    height: '100%',
  },
  eyeButton:  { padding: 4 },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 5,
    marginLeft: 4,
  },

  // Bouton
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  submitButtonDisabled: { opacity: 0.7 },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});