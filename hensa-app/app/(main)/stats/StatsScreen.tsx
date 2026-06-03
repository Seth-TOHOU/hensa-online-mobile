import React, { FC, useEffect, useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  ActivityIndicator, 
  Linking,
  RefreshControl 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';
import useAuthStore from '../../../store/authStore'; 
import api from '../../../services/api'; // On utilise l'instance axios directement

// Interface calquée exactement sur le LOG de ton backend
interface BackendDashboardData {
  etudiants: number;
  enseignants: number;
  filieres: number;
  cours: number;
  moyGenerale: number | null;
  tauxReussite: number | null;
  filieres_repartition: Array<{ name: string; value: number }>;
  inscriptions_evolution: Array<{ mois: string; mois_key: string; value: number }>;
}

const StatsScreen: FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { user } = useAuthStore(); 

  const [rawData, setRawData] = useState<BackendDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async (isRefreshing = false) => {
    try {
      if (isRefreshing) setRefreshing(true);
      else setLoading(true);

      // Appel direct de ta route backend
      const response = await api.get<BackendDashboardData>('/dashboard/stats');
      setRawData(response.data);
      setError(null);
    } catch (err: any) {
      setError(err.message ?? 'Erreur de chargement des données');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const onRefresh = useCallback(() => {
    fetchStats(true);
  }, []);

  // Redirection Web pour l'Admin
  const handleOpenWebPlatform = () => {
    Linking.openURL('https://ton-site-web-admin.com').catch((err) =>
      console.error("Impossible d'ouvrir l'URL", err)
    );
  };

  // ── PREPARATION DES CARTES SELON LE ROLE (FRONTEND MAPPING) ────────────────
  const renderRoleContent = () => {
    if (!rawData) return null;

    const role = user?.role;

    // 1. CONFIGURATION ÉTUDIANT (Consultation pure)
    if (role === 'ETUDIANT') {
      const studentCards = [
        { key: 'Notes', title: 'Notes & Moyennes', value: rawData.moyGenerale?.toString() ?? '', subtitle: 'Consulter vos notes par matière', icon: 'document-text', color: '#1A73E8' },
        { key: 'EmploiDuTemps', title: 'Emploi du temps', value: '', subtitle: 'Voir votre planning de cours', icon: 'calendar', color: '#7C3AED' },
        { key: 'Performance', title: 'Performance', value: rawData.tauxReussite ? `${rawData.tauxReussite}%` : '', subtitle: 'Suivre votre progression', icon: 'trending-up', color: '#D97706' },
      ];

      return (
        <>
          {studentCards.map((card) => (
            <TouchableOpacity key={card.key} style={[styles.card, { backgroundColor: colors.card }]} onPress={() => navigation.navigate(card.key)} activeOpacity={0.8}>
              <View style={[styles.cardIcon, { backgroundColor: `${card.color}15` }]}>
                <Ionicons name={card.icon as any} size={28} color={card.color} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{card.title}</Text>
                <Text style={[styles.cardSubtitle, { color: colors.textLight }]}>{card.subtitle}</Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={[styles.cardValue, { color: card.color }]}>{card.value}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
              </View>
            </TouchableOpacity>
          ))}
          
         
        </>
      );
    }

    // 2. CONFIGURATION ENSEIGNANT (Consultation planning & cours)
    if (role === 'ENSEIGNANT') {
      const teacherCards = [
        { key: 'EmploiDuTemps', title: 'Mon Planning', value: 'Voir', subtitle: 'Consulter votre planning de cours', icon: 'calendar', color: '#7C3AED' },
        // { key: 'Cours', title: 'Mes Matières', value: rawData.cours.toString(), subtitle: 'Cours affectés sur la plateforme', icon: 'book', color: '#059669' },
      ];

      return (
        <>
          <View style={[styles.webRedirectCard, { backgroundColor: '#FFFBEB', borderColor: '#F59E0B' }]}>
            <Ionicons name="desktop-outline" size={24} color="#D97706" style={styles.redirectIcon} />
            <View style={{ flex: 1 }}>
              <Text style={styles.redirectTitle}>Espace d'enseignant Web</Text>
              <Text style={styles.redirectText}>
                Les fonctionnalités de gestion complexe sont disponibles uniquement sur la plateforme web.
              </Text>
              <TouchableOpacity style={styles.webButton} onPress={handleOpenWebPlatform}>
                <Text style={styles.webButtonText}>Rejoindre le panel web</Text>
                <Ionicons name="open-outline" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
          {teacherCards.map((card) => (
            <TouchableOpacity key={card.key} style={[styles.card, { backgroundColor: colors.card }]} onPress={() => navigation.navigate(card.key)} activeOpacity={0.8}>
              <View style={[styles.cardIcon, { backgroundColor: `${card.color}15` }]}>
                <Ionicons name={card.icon as any} size={28} color={card.color} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{card.title}</Text>
                <Text style={[styles.cardSubtitle, { color: colors.textLight }]}>{card.subtitle}</Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={[styles.cardValue, { color: card.color }]}>{card.value}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
              </View>
            </TouchableOpacity>
          ))}
        </>
      );
    }

    // 3. CONFIGURATION ADMINISTRATEUR (Vue globale statique + message Web obligatoire)
    if (role === 'ADMIN') {
      const adminCards = [
        { title: 'Étudiants Inscrits', value: rawData.etudiants.toString(), icon: 'people', color: '#1A73E8' },
        { title: 'Enseignants Actifs', value: rawData.enseignants.toString(), icon: 'school', color: '#7C3AED' },
        { title: 'Filières Créées', value: rawData.filieres.toString(), icon: 'business', color: '#059669' },
        { title: 'Total Cours', value: rawData.cours.toString(), icon: 'book', color: '#D97706' },
      ];

      return (
        <>
          <View style={[styles.webRedirectCard, { backgroundColor: '#FFFBEB', borderColor: '#F59E0B' }]}>
            <Ionicons name="desktop-outline" size={24} color="#D97706" style={styles.redirectIcon} />
            <View style={{ flex: 1 }}>
              <Text style={styles.redirectTitle}>Espace d'administration Web</Text>
              <Text style={styles.redirectText}>
                Les fonctionnalités de gestion complexe sont disponibles uniquement sur la plateforme web.
              </Text>
              <TouchableOpacity style={styles.webButton} onPress={handleOpenWebPlatform}>
                <Text style={styles.webButtonText}>Rejoindre le panel web</Text>
                <Ionicons name="open-outline" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {adminCards.map((card, index) => (
            <View key={index} style={[styles.card, { backgroundColor: colors.card, opacity: 0.9 }]}>
              <View style={[styles.cardIcon, { backgroundColor: `${card.color}15` }]}>
                <Ionicons name={card.icon as any} size={28} color={card.color} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{card.title}</Text>
                <Text style={[styles.cardSubtitle, { color: colors.textLight }]}>Donnée globale système</Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={[styles.cardValue, { color: card.color }]}>{card.value}</Text>
              </View>
            </View>
          ))}
        </>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="HENSA" />

      <ScrollView 
        contentContainerStyle={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        {error && (
          <View style={[styles.errorBanner, { backgroundColor: '#FEE2E2' }]}>
            <Ionicons name="alert-circle" size={20} color="#EF4444" />
            <Text style={{ color: '#B91C1C', flex: 1, fontSize: 13 }}>{error}</Text>
          </View>
        )}

        <Text style={[styles.pageTitle, { color: colors.text }]}>
          Bonjour, {user?.prenom ?? 'Utilisateur'} 👋
        </Text>
        <Text style={[styles.pageSubtitle, { color: colors.textLight }]}>
          {user?.cursus?.classe ?? 'Espace Universitaire'}
        </Text>

        {/* Injection du contenu filtré par rôle */}
        {renderRoleContent()}

      </ScrollView>
    </View>
  );
};

export default StatsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 22, fontWeight: '800', marginTop: 8, marginBottom: 4 },
  pageSubtitle: { fontSize: 14, marginBottom: 20 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginBottom: 16, gap: 8 },
  
  webRedirectCard: { flexDirection: 'row', padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 20, gap: 12 },
  redirectIcon: { marginTop: 2 },
  redirectTitle: { fontSize: 15, fontWeight: '700', color: '#92400E', marginBottom: 4 },
  redirectText: { fontSize: 13, color: '#B45309', lineHeight: 18, marginBottom: 12 },
  webButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#D97706', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, alignSelf: 'flex-start', gap: 6 },
  webButtonText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2, gap: 14 },
  cardIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 3 },
  cardSubtitle: { fontSize: 12, lineHeight: 17 },
  cardRight: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  cardValue: { fontSize: 16, fontWeight: '800' },
  
  summaryCard: { borderRadius: 20, padding: 20, marginTop: 8 },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around' },
  summaryItem: { alignItems: 'center' },
  summaryValue: { fontSize: 28, fontWeight: '800', color: '#fff' },
  summaryLabel: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
});