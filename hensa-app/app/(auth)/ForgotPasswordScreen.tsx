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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../types/navigation';
import { forgotPassword, resetPassword } from '../../services/authService';
import { ApiError } from '../../services/api';
import { useTheme } from '../../theme/ThemeContext';
import type { AppColors } from '../../theme/colors';

type NavProp = NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

// ── Validation ────────────────────────────────────────────────────────────────

const validateEmail = (v: string): string | null => {
  if (!v.trim()) return "L'email est requis";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Email invalide';
  return null;
};

const validateOtp = (v: string): string | null => {
  if (!v.trim()) return 'Le code OTP est requis';
  if (!/^\d{6}$/.test(v)) return 'Le code doit contenir exactement 6 chiffres';
  return null;
};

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

// ── Types ─────────────────────────────────────────────────────────────────────

type Step = 'email' | 'otp';

interface FormErrors {
  email?:    string;
  otp?:      string;
  password?: string;
  confirm?:  string;
}

// ── Composant ─────────────────────────────────────────────────────────────────

const ForgotPasswordScreen: FC = () => {
  const navigation = useNavigation<NavProp>();
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const [step, setStep]                 = useState<Step>('email');
  const [email, setEmail]               = useState('');
  const [otp, setOtp]                   = useState('');
  const [password, setPassword]         = useState('');
  const [confirm, setConfirm]           = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm]   = useState(false);
  const [loading, setLoading]           = useState(false);
  const [errors, setErrors]             = useState<FormErrors>({});
  const [serverError, setServerError]   = useState<string | null>(null);
  const [success, setSuccess]           = useState(false);

  // ── Helper ──────────────────────────────────────────────────────────────────

  const clearField = (key: keyof FormErrors) =>
    setErrors((prev) => ({ ...prev, [key]: undefined }));

  // ── Étape 1 : envoi OTP ─────────────────────────────────────────────────────

  const handleSendOtp = async () => {
    const emailError = validateEmail(email);
    if (emailError) { setErrors({ email: emailError }); return; }

    setErrors({});
    setServerError(null);
    setLoading(true);

    try {
      await forgotPassword(email);
      setOtp('');
      setPassword('');
      setConfirm('');
      setStep('otp');
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'Une erreur est survenue. Réessayez.',
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Étape 2 : réinitialisation ──────────────────────────────────────────────

  const handleResetPassword = async () => {
    const otpError      = validateOtp(otp);
    const passwordError = validatePassword(password);
    const confirmError  = validateConfirm(password, confirm);

    if (otpError || passwordError || confirmError) {
      setErrors({
        otp:      otpError      ?? undefined,
        password: passwordError ?? undefined,
        confirm:  confirmError  ?? undefined,
      });
      return;
    }

    setErrors({});
    setServerError(null);
    setLoading(true);

    try {
      await resetPassword(email, otp, password);
      setSuccess(true);
      setLoading(false);
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'Code OTP invalide ou expiré.',
      );
      setLoading(false);
    }
  };

  // ── Rendu ───────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Bouton retour */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => (step === 'otp' ? setStep('email') : navigation.goBack())}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>

        {/* En-tête */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons
              name={step === 'email' ? 'mail-outline' : 'shield-checkmark-outline'}
              size={32}
              color={colors.primary}
            />
          </View>
          <Text style={styles.title}>
            {step === 'email' ? 'Mot de passe oublié' : 'Vérification OTP'}
          </Text>
          <Text style={styles.subtitle}>
            {step === 'email'
              ? 'Entrez votre email pour recevoir un code de réinitialisation'
              : `Code envoyé à ${email}. Entrez-le ci-dessous avec votre nouveau mot de passe.`}
          </Text>
        </View>

        {/* Erreur serveur inline */}
        {serverError && (
          <View style={styles.serverErrorBox}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={styles.serverErrorText}>{serverError}</Text>
          </View>
        )}

        {/* ── ÉTAPE 1 : Email ─────────────────────────────────────────────── */}
        {!success && step === 'email' && (
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Adresse email</Text>
              <View style={[styles.inputWrapper, errors.email ? styles.inputError : null]}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={errors.email ? colors.danger : colors.textLight}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="exemple@email.com"
                  placeholderTextColor={colors.textLight}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    clearField('email');
                    setServerError(null);
                  }}
                />
              </View>
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
            </View>

            <TouchableOpacity
              style={[styles.actionButton, loading && styles.actionButtonDisabled]}
              onPress={handleSendOtp}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.actionButtonText}>Envoyer le code</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* ── SUCCÈS ──────────────────────────────────────────────────────── */}
        {success && (
          <View style={styles.successBox}>
            <View style={styles.successIconContainer}>
              <Ionicons name="checkmark-circle" size={56} color={colors.success} />
            </View>
            <Text style={styles.successTitle}>Mot de passe réinitialisé !</Text>
            <Text style={styles.successSubtitle}>
              Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
            </Text>
            <TouchableOpacity
              style={styles.successButton}
              onPress={() => navigation.navigate('Login')}
              activeOpacity={0.85}
            >
              <Text style={styles.successButtonText}>Se connecter</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── ÉTAPE 2 : OTP + nouveau mot de passe ────────────────────────── */}
        {!success && step === 'otp' && (
          <View style={styles.form}>

            {/* Code OTP */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Code OTP</Text>
              <View style={[styles.inputWrapper, errors.otp ? styles.inputError : null]}>
                <Ionicons
                  name="key-outline"
                  size={20}
                  color={errors.otp ? colors.danger : colors.textLight}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor={colors.textLight}
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={(t) => { setOtp(t); clearField('otp'); setServerError(null); }}
                />
              </View>
              {errors.otp && <Text style={styles.errorText}>{errors.otp}</Text>}
            </View>

            {/* Nouveau mot de passe */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nouveau mot de passe</Text>
              <View style={[styles.inputWrapper, errors.password ? styles.inputError : null]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={errors.password ? colors.danger : colors.textLight}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textLight}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={(t) => { setPassword(t); clearField('password'); }}
                />
                <TouchableOpacity onPress={() => setShowPassword((v) => !v)} style={styles.eyeButton}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.textLight}
                  />
                </TouchableOpacity>
              </View>
              {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
            </View>

            {/* Confirmation */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirmer le mot de passe</Text>
              <View style={[styles.inputWrapper, errors.confirm ? styles.inputError : null]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={errors.confirm ? colors.danger : colors.textLight}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textLight}
                  secureTextEntry={!showConfirm}
                  value={confirm}
                  onChangeText={(t) => { setConfirm(t); clearField('confirm'); }}
                />
                <TouchableOpacity onPress={() => setShowConfirm((v) => !v)} style={styles.eyeButton}>
                  <Ionicons
                    name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.textLight}
                  />
                </TouchableOpacity>
              </View>
              {errors.confirm && <Text style={styles.errorText}>{errors.confirm}</Text>}
            </View>

            {/* Renvoyer le code */}
            <TouchableOpacity
              style={styles.resendButton}
              onPress={handleSendOtp}
              disabled={loading}
            >
              <Text style={styles.resendText}>Renvoyer le code</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, loading && styles.actionButtonDisabled]}
              onPress={handleResetPassword}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.actionButtonText}>Réinitialiser</Text>}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ForgotPasswordScreen;

// ── Styles ────────────────────────────────────────────────────────────────────

const makeStyles = (colors: AppColors) => StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 32,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },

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
    lineHeight: 21,
  },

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

  resendButton: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    marginTop: -4,
  },
  resendText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },

  actionButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    marginTop: 8,
  },
  actionButtonDisabled: { opacity: 0.7 },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Succès
  successBox: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 16,
  },
  successIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: `${colors.success}20`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  successButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    height: 54,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  successButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});