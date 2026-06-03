import { FC, useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Dimensions, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';
import api from '../../../services/api'; // Ton instance Axios configurée

interface EvolutionPoint {
  semestre: string;
  moyenne:  number;
}

interface CompetenceItem {
  label:  string;
  score:  number;
  color:  string;
}

interface PerformanceData {
  evolution: EvolutionPoint[];
  competences: CompetenceItem[];
  classement: string;
}

const MAX_MOYENNE = 20;
const CHART_HEIGHT = 160;
const BAR_WIDTH = 36;

const PerformanceScreen: FC = () => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<PerformanceData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null); // <-- AJOUT DE L'ÉTAT D'ERREUR

  useEffect(() => {
    const fetchPerformance = async () => {
      try {
        setErrorMsg(null);
        const response = await api.get<PerformanceData>('/dashboard/performance');
        setData(response.data);
      } catch (error: any) {
        console.error("Erreur lors de la récupération des performances:", error);
        // On stocke le message d'erreur pour l'afficher à l'écran
        setErrorMsg(error?.response?.data?.message || error?.message || "Impossible de charger les scores");
      } finally {
        setLoading(false);
      }
    };

    fetchPerformance();
  }, []);

  // 1. Si ça charge, on montre le loader
  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.feed, justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // 2. Si on a une erreur ou pas de données, on affiche un message propre au lieu de tourner en boucle
  if (errorMsg || !data) {
    return (
      <View style={[styles.container, { backgroundColor: colors.feed, justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
        <AppHeader title="Performance" showBack />
        <Ionicons name="alert-circle-outline" size={50} color="#DC2626" style={{ marginBottom: 10 }} />
        <Text style={{ color: colors.text, textAlign: 'center', fontSize: 16, fontWeight: '600' }}>
          {errorMsg || "Aucune donnée disponible"}
        </Text>
      </View>
    );
  }

  // 3. Si tout va bien, on extrait les données et on affiche la page
  const { evolution, competences, classement } = data;
  
  const lastTwo  = evolution.slice(-2);
  const trend    = lastTwo.length === 2 ? lastTwo[1].moyenne - lastTwo[0].moyenne : 0;
  const trendUp  = trend >= 0;
  const lastMoy  = evolution[evolution.length - 1]?.moyenne || 0;

  const matiereFaible = competences.reduce((min, p) => p.score < min.score ? p : min, competences[0] || { label: 'vos cours', score: 100 });

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
    <AppHeader title="Performance" showBack />
    
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* KPIs dynamiques */}
        <View style={styles.kpiRow}>
          {[
            {
              icon:  'trending-up',
              color: trendUp ? '#059669' : '#DC2626',
              value: `${trendUp ? '+' : ''}${trend.toFixed(1)}`,
              label: 'Évolution',
            },
            {
              icon:  'star',
              color: '#D97706',
              value: `${lastMoy}`,
              label: 'Dernière moy.',
            },
            {
              icon:  'podium',
              color: '#7C3AED',
              value: classement,
              label: 'Classement',
            },
          ].map((kpi) => (
            <View key={kpi.label} style={[styles.kpiCard, { backgroundColor: colors.card }]}>
              <View style={[styles.kpiIcon, { backgroundColor: `${kpi.color}15` }]}>
                <Ionicons name={kpi.icon as any} size={20} color={kpi.color} />
              </View>
              <Text style={[styles.kpiValue, { color: kpi.color }]}>{kpi.value}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textLight }]}>{kpi.label}</Text>
            </View>
          ))}
        </View>

        {/* Graphique évolution dynamique */}
        <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>
            Évolution de la moyenne
          </Text>

          <View style={styles.chart}>
            {evolution.map((point, i) => {
              const barH = (point.moyenne / MAX_MOYENNE) * CHART_HEIGHT;
              const isLast = i === evolution.length - 1;
              return (
                <View key={point.semestre} style={styles.barContainer}>
                  <Text style={[styles.barValue, { color: isLast ? colors.primary : colors.textLight }]}>
                    {point.moyenne}
                  </Text>
                  <View style={[styles.barBg, { height: CHART_HEIGHT, backgroundColor: colors.border }]}>
                    <View style={[
                      styles.barFill,
                      {
                        height: barH,
                        backgroundColor: isLast ? colors.primary : `${colors.primary}50`,
                      },
                    ]} />
                  </View>
                  <Text style={[styles.barLabel, { color: colors.textLight }]}>
                    {point.semestre}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Compétences dynamiques */}
        {competences.length > 0 && (
          <View style={[styles.compCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              Compétences par domaine
            </Text>
            {competences.map((comp) => (
              <View key={comp.label} style={styles.compItem}>
                <View style={styles.compHeader}>
                  <Text style={[styles.compLabel, { color: colors.text }]}>{comp.label}</Text>
                  <Text style={[styles.compScore, { color: comp.color }]}>{comp.score}%</Text>
                </View>
                <View style={[styles.compBar, { backgroundColor: colors.border }]}>
                  <View style={[
                    styles.compFill,
                    { width: `${comp.score}%`, backgroundColor: comp.color },
                  ]} />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Conseil 100% automatisé selon les notes */}
        <View style={[styles.adviceCard, { backgroundColor: `${colors.primary}10` }]}>
          <View style={styles.adviceHeader}>
            <Ionicons name="bulb-outline" size={20} color={colors.primary} />
            <Text style={[styles.adviceTitle, { color: colors.primary }]}>
              Conseil personnalisé
            </Text>
          </View>
          <Text style={[styles.adviceText, { color: colors.text }]}>
            {matiereFaible.score < 65 
              ? `Votre progression globale est intéressante, mais le domaine "${matiereFaible.label}" nécessite des efforts immédiats pour sécuriser votre semestre.`
              : `Excellent travail ! Vos résultats sont réguliers. Continuez à maintenir ce rythme sur l'ensemble de vos modules.`}
          </Text>
        </View>

      </ScrollView>
    </View>
  );
};
export default PerformanceScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  content:   { padding: 16, paddingBottom: 40, gap: 14 },

  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1, alignItems: 'center', padding: 14,
    borderRadius: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    gap: 6,
  },
  kpiIcon:  { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 18, fontWeight: '800' },
  kpiLabel: { fontSize: 11, textAlign: 'center' },

  chartCard: {
    borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  chartTitle: { fontSize: 16, fontWeight: '700', marginBottom: 20 },
  chart:      { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end' },
  barContainer:{ alignItems: 'center', gap: 6 },
  barValue:    { fontSize: 12, fontWeight: '600' },
  barBg: {
    width: BAR_WIDTH, borderRadius: 8,
    justifyContent: 'flex-end', overflow: 'hidden',
  },
  barFill:  { width: '100%', borderRadius: 8 },
  barLabel: { fontSize: 12, fontWeight: '600' },

  compCard: {
    borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    gap: 14,
  },
  compItem:   { gap: 6 },
  compHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  compLabel:  { fontSize: 14, fontWeight: '500' },
  compScore:  { fontSize: 14, fontWeight: '700' },
  compBar:    { height: 8, borderRadius: 4, overflow: 'hidden' },
  compFill:   { height: '100%', borderRadius: 4 },

  adviceCard:   { borderRadius: 16, padding: 16, gap: 10 },
  adviceHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  adviceTitle:  { fontSize: 15, fontWeight: '700' },
  adviceText:   { fontSize: 14, lineHeight: 21 },
});