import React, { FC, useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, FlatList,
  StyleSheet, ActivityIndicator, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';
import api from '../../../services/api'; // Ton instance Axios

interface Note {
  id: number;
  matiere: string;
  cc: number;
  examen: number;
  moyenne: number;
  credits: number;
  statut: 'VALIDE' | 'EN_COURS' | 'ECHEC';
}

const STATUT_CONFIG = {
  VALIDE:   { label: 'Validé',   color: '#059669', bg: '#05966915' },
  EN_COURS: { label: 'En cours', color: '#D97706', bg: '#D9770615' },
  ECHEC:    { label: 'Échec',    color: '#DC2626', bg: '#DC262615' },
};

const getMoyenneColor = (m: number) => {
  if (m === 0)  return '#8E8E93';
  if (m >= 14)  return '#059669';
  if (m >= 10)  return '#D97706';
  return '#DC2626';
};

const NotesScreen: FC = () => {
  const { colors } = useTheme();

  // États pour les requêtes HTTP
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fonction de récupération des notes
  const fetchNotes = async (isRefreshing = false) => {
    try {
      if (isRefreshing) setRefreshing(true);
      else setLoading(true);

      // Remplacer l'URL par ton véritable endpoint dès qu'il est identifié
      const response = await api.get<Note[]>('/notes'); 
      setNotes(response.data);
      setError(null);
    } catch (err: any) {
      setError(err.message ?? 'Impossible de récupérer vos notes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const onRefresh = useCallback(() => {
    fetchNotes(true);
  }, []);

  // Calculs dynamiques basés sur les données reçues du serveur
  const stats = useMemo(() => {
    const validees = notes.filter((n) => n.statut === 'VALIDE');
    const moyGeneral = validees.length
      ? (validees.reduce((s, n) => s + n.moyenne, 0) / validees.length).toFixed(2)
      : '—';
    const creditsObtenus = validees.reduce((s, n) => s + n.credits, 0);

    return {
      moyGeneral,
      valideesCount: validees.length,
      creditsObtenus,
    };
  }, [notes]);

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="Notes & Moyennes" showBack />

      {/* Résumé des performances */}
      <View style={[styles.summary, { backgroundColor: colors.primary }]}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{stats.moyGeneral}</Text>
          <Text style={styles.summaryLabel}>Moy. générale</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{stats.valideesCount}/{notes.length}</Text>
          <Text style={styles.summaryLabel}>Matières validées</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{stats.creditsObtenus}</Text>
          <Text style={styles.summaryLabel}>Crédits obtenus</Text>
        </View>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={18} color="#DC2626" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <FlatList
        data={notes}
        keyExtractor={(n) => n.id.toString()}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
        ListEmptyComponent={
          !error ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={48} color={colors.textLight} />
              <Text style={[styles.emptyText, { color: colors.textLight }]}>Aucune note publiée pour le moment.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const statutCfg = STATUT_CONFIG[item.statut] || STATUT_CONFIG.EN_COURS;
          return (
            <View style={[styles.noteCard, { backgroundColor: colors.card }]}>
              {/* Entête du cours */}
              <View style={styles.noteHeader}>
                <Text style={[styles.noteMatiere, { color: colors.text }]} numberOfLines={2}>
                  {item.matiere}
                </Text>
                <View style={[styles.statutBadge, { backgroundColor: statutCfg.bg }]}>
                  <Text style={[styles.statutText, { color: statutCfg.color }]}>
                    {statutCfg.label}
                  </Text>
                </View>
              </View>

              {/* Ligne des notes détaillées */}
              <View style={styles.noteDetails}>
                <View style={styles.noteDetailItem}>
                  <Text style={[styles.noteDetailLabel, { color: colors.textLight }]}>CC</Text>
                  <Text style={[styles.noteDetailValue, { color: colors.text }]}>
                    {item.cc !== null && item.cc >= 0 ? item.cc.toFixed(1) : '—'}
                  </Text>
                </View>
                <View style={styles.noteDetailItem}>
                  <Text style={[styles.noteDetailLabel, { color: colors.textLight }]}>Examen</Text>
                  <Text style={[styles.noteDetailValue, { color: colors.text }]}>
                    {item.examen !== null && item.examen >= 0 ? item.examen.toFixed(1) : '—'}
                  </Text>
                </View>
                <View style={styles.noteDetailItem}>
                  <Text style={[styles.noteDetailLabel, { color: colors.textLight }]}>Crédits</Text>
                  <Text style={[styles.noteDetailValue, { color: colors.text }]}>
                    {item.credits}
                  </Text>
                </View>
                <View style={styles.noteDetailItem}>
                  <Text style={[styles.noteDetailLabel, { color: colors.textLight }]}>Moyenne</Text>
                  <Text style={[
                    styles.noteDetailValue,
                    styles.noteDetailMoyenne,
                    { color: getMoyenneColor(item.moyenne) },
                  ]}>
                    {item.moyenne !== null && item.moyenne >= 0 ? item.moyenne.toFixed(1) : '—'}
                  </Text>
                </View>
              </View>

              {/* Barre visuelle de progression */}
              {item.moyenne > 0 && (
                <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                  <View style={[
                    styles.progressFill,
                    {
                      width: `${Math.min((item.moyenne / 20) * 100, 100)}%` as any,
                      backgroundColor: getMoyenneColor(item.moyenne),
                    },
                  ]} />
                </View>
              )}
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
    </View>
  );
};

export default NotesScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  summary: {
    flexDirection: 'row',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  summaryItem:    { flex: 1, alignItems: 'center' },
  summaryValue:   { fontSize: 22, fontWeight: '800', color: '#fff' },
  summaryLabel:   { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 4, textAlign: 'center' },
  summaryDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#FEE2E2', marginHorizontal: 16, marginTop: 16, borderRadius: 12, gap: 8 },
  errorText: { color: '#B91C1C', fontSize: 13, fontWeight: '600', flex: 1 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 8 },
  emptyText: { fontSize: 14, textAlign: 'center' },
  noteCard: {
    borderRadius: 16,
    padding: 16,
    elevation: 1,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  noteMatiere:   { flex: 1, fontSize: 15, fontWeight: '700', lineHeight: 21 },
  statutBadge:   { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, flexShrink: 0 },
  statText:    { fontSize: 12, fontWeight: '700' },
  noteDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  noteDetailItem:    { alignItems: 'center', flex: 1 },
  noteDetailLabel:   { fontSize: 11, marginBottom: 4 },
  noteDetailValue:   { fontSize: 15, fontWeight: '600' },
  noteDetailMoyenne: { fontSize: 17, fontWeight: '800' },
  progressBar:  { height: 5, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  statutText: { fontSize: 11, fontWeight: '700' }
});