import React, { FC, useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';
import api from '../../../services/api'; // Ton instance Axios configurée

// Type exact renvoyé par le SEANCE_SELECT du backend
interface BackendSeance {
  id: number;
  date: string; // Ex: "2026-05-22T00:00:00.000Z" ou "2026-05-22"
  heure_debut: string; // Ex: "08:00:00"
  heure_fin: string; // Ex: "10:00:00"
  statut: 'PLANIFIEE' | 'TERMINEE' | 'ANNULEE';
  type_cours: string;
  enseignant_prenom: string;
  enseignant_nom: string;
  salle_nom: string;
  matiere_nom: string | null;
  cours_nom: string;
  classe_nom: string;
}

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const FULL_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const PALETTE_COULEURS = ['#1A73E8', '#7C3AED', '#059669', '#D97706', '#0891B2', '#009688'];

const EmploiDuTempsScreen: FC = () => {
  const { colors } = useTheme();
  
  // États pour les requêtes HTTP
  const [allSeances, setAllSeances] = useState<BackendSeance[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Gestion du jour sélectionné par défaut (Aujourd'hui, ou Lundi si on est dimanche)
  const today = new Date().getDay(); // 0 = Dimanche, 1 = Lundi...
  const defaultDay = today >= 1 && today <= 6 ? DAYS[today - 1] : 'Lun';
  const [activeDay, setActiveDay] = useState<string>(defaultDay);

  // Récupération des données depuis le backend
  const fetchSchedule = async (isRefreshing = false) => {
    try {
      if (isRefreshing) setRefreshing(true);
      else setLoading(true);

      const response = await api.get<BackendSeance[]>('/cours/seances');
      setAllSeances(response.data);
      setError(null);
    } catch (err: any) {
      setError(err.message ?? 'Impossible de charger le planning');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, []);

  const onRefresh = useCallback(() => {
    fetchSchedule(true);
  }, []);

  // ── FILTRAGE ET CONVERSION DES SÉANCES DU JOUR ACTIF ───────────────────────
  const getFilteredSeances = () => {
    const targetDayIndex = DAYS.indexOf(activeDay); // 0 pour Lun, 1 pour Mar...
    const targetDayNum = targetDayIndex + 1;       // 1 = Lundi, 2 = Mardi...

    return allSeances
      .filter((s) => {
        if (!s.date) return false;
        
        // Sécurité anti-timezone : on isole la date brute YYYY-MM-DD
        const rawDate = s.date.split('T')[0];
        const [year, month, day] = rawDate.split('-').map(Number);
        
        // Instanciation locale pure
        const sessionDate = new Date(year, month - 1, day);
        return sessionDate.getDay() === targetDayNum;
      })
      .map((s, index) => {
        // Attribution d'une couleur déterministe basée sur l'ID de la matière
        const colorAccent = PALETTE_COULEURS[index % PALETTE_COULEURS.length];

        return {
          id: s.id,
          matiere: s.matiere_nom ?? s.cours_nom ?? 'Cours',
          enseignant: `M. ${s.enseignant_nom} ${s.enseignant_prenom?.charAt(0)}.`,
          salle: s.salle_nom ?? 'Distanciel',
          debut: s.heure_debut ? s.heure_debut.slice(0, 5) : '--:--', // "08:00:00" -> "08:00"
          fin: s.heure_fin ? s.heure_fin.slice(0, 5) : '--:--',
          isAnnule: s.statut === 'ANNULEE',
          type: s.type_cours ?? 'CM',
          couleur: s.statut === 'ANNULEE' ? '#EF4444' : colorAccent,
        };
      });
  };

  const seancesDuJour = getFilteredSeances();

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="Emploi du temps" showBack />

      {/* Sélecteur de jours horizontal */}
      <View style={[styles.daySelector, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        {DAYS.map((day, i) => {
          const isActive = activeDay === day;
          const isToday = today === i + 1;
          return (
            <TouchableOpacity
              key={day}
              style={[
                styles.dayBtn,
                isActive && { backgroundColor: colors.primary, borderRadius: 12 },
              ]}
              onPress={() => setActiveDay(day)}
            >
              <Text style={[
                styles.dayLabel,
                { color: isActive ? '#fff' : colors.textLight },
                isToday && !isActive && { color: colors.primary, fontWeight: '700' },
              ]}>
                {day}
              </Text>
              {isToday && (
                <View style={[
                  styles.todayDot,
                  { backgroundColor: isActive ? '#fff' : colors.primary },
                ]} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView 
        contentContainerStyle={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Text style={[styles.dayTitle, { color: colors.text }]}>
          {FULL_DAYS[DAYS.indexOf(activeDay)]}
        </Text>

        {seancesDuJour.length === 0 ? (
          <View style={styles.emptyDay}>
            <Ionicons name="cafe-outline" size={52} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.textLight }]}>
              Pas de cours programmé ce jour
            </Text>
          </View>
        ) : (
          seancesDuJour.map((s) => (
            <View
              key={s.id}
              style={[
                styles.seanceCard, 
                { backgroundColor: colors.card },
                s.isAnnule && { opacity: 0.6 }
              ]}
            >
              <View style={[styles.seanceBorder, { backgroundColor: s.couleur }]} />
              <View style={styles.seanceContent}>
                <View style={styles.headerRow}>
                  <Text style={[
                    styles.seanceMatiere, 
                    { color: colors.text },
                    s.isAnnule && { textDecorationLine: 'line-through' }
                  ]}>
                    {s.matiere}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: `${s.couleur}15` }]}>
                    <Text style={[styles.badgeText, { color: s.couleur }]}>
                      {s.isAnnule ? 'ANNULÉ' : s.type}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.seanceRow}>
                  <Ionicons name="person-outline" size={13} color={colors.textLight} />
                  <Text style={[styles.seanceMeta, { color: colors.textLight }]}>{s.enseignant}</Text>
                </View>
                <View style={styles.seanceRow}>
                  <Ionicons name="location-outline" size={13} color={colors.textLight} />
                  <Text style={[styles.seanceMeta, { color: colors.textLight }]}>{s.salle}</Text>
                </View>
              </View>

              <View style={styles.seanceTime}>
                <Text style={[styles.seanceHeure, { color: s.couleur }]}>{s.debut}</Text>
                <View style={[styles.seanceTimeLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.seanceHeure, { color: s.couleur }]}>{s.fin}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

export default EmploiDuTempsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  daySelector: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 4,
  },
  dayBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  dayLabel: { fontSize: 13, fontWeight: '600' },
  todayDot: { width: 5, height: 5, borderRadius: 3 },
  content: { padding: 16, paddingBottom: 40 },
  dayTitle: { fontSize: 18, fontWeight: '800', marginBottom: 16 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#FEE2E2', borderRadius: 10, marginBottom: 15, gap: 8 },
  errorText: { color: '#B91C1C', fontSize: 12, flex: 1 },
  emptyDay: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15 },
  seanceCard: {
    flexDirection: 'row',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
  },
  seanceBorder: { width: 5 },
  seanceContent: { flex: 1, padding: 14, gap: 5 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 2, gap: 8 },
  seanceMatiere: { fontSize: 15, fontWeight: '700', flex: 1 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  seanceRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  seanceMeta: { fontSize: 13 },
  seanceTime: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    gap: 4,
  },
  seanceHeure: { fontSize: 13, fontWeight: '700' },
  seanceTimeLine: { width: 1, height: 16 },
});