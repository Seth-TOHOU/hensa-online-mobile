import { FC } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';

const { width } = Dimensions.get('window');

interface EvolutionPoint {
  semestre: string;
  moyenne:  number;
}

const EVOLUTION: EvolutionPoint[] = [
  { semestre: 'S1', moyenne: 11.2 },
  { semestre: 'S2', moyenne: 12.5 },
  { semestre: 'S3', moyenne: 11.8 },
  { semestre: 'S4', moyenne: 13.1 },
  { semestre: 'S5', moyenne: 13.5 },
];

interface CompetenceItem {
  label:  string;
  score:  number;
  color:  string;
}

const COMPETENCES: CompetenceItem[] = [
  { label: 'Développement',    score: 85, color: '#1A73E8' },
  { label: 'Base de données',  score: 70, color: '#7C3AED' },
  { label: 'Algorithmique',    score: 60, color: '#D97706' },
  { label: 'Gestion projet',   score: 88, color: '#059669' },
  { label: 'Sécurité',         score: 55, color: '#DC2626' },
  { label: 'DevOps',           score: 72, color: '#0891B2' },
];

const MAX_MOYENNE = 20;
const CHART_HEIGHT = 160;
const BAR_WIDTH = 36;

const PerformanceScreen: FC = () => {
  const { colors } = useTheme();

  const maxVal   = Math.max(...EVOLUTION.map((e) => e.moyenne));
  const lastTwo  = EVOLUTION.slice(-2);
  const trend    = lastTwo[1].moyenne - lastTwo[0].moyenne;
  const trendUp  = trend >= 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="Performance" showBack />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* KPIs */}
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
              value: `${EVOLUTION[EVOLUTION.length - 1].moyenne}`,
              label: 'Dernière moy.',
            },
            {
              icon:  'podium',
              color: '#7C3AED',
              value: '3ème',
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

        {/* Graphique évolution */}
        <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>
            Évolution de la moyenne
          </Text>

          <View style={styles.chart}>
            {EVOLUTION.map((point, i) => {
              const barH = (point.moyenne / MAX_MOYENNE) * CHART_HEIGHT;
              const isLast = i === EVOLUTION.length - 1;
              return (
                <View key={point.semestre} style={styles.barContainer}>
                  {/* Valeur */}
                  <Text style={[styles.barValue, { color: isLast ? colors.primary : colors.textLight }]}>
                    {point.moyenne}
                  </Text>
                  {/* Barre */}
                  <View style={[styles.barBg, { height: CHART_HEIGHT, backgroundColor: colors.border }]}>
                    <View style={[
                      styles.barFill,
                      {
                        height: barH,
                        backgroundColor: isLast ? colors.primary : `${colors.primary}50`,
                      },
                    ]} />
                  </View>
                  {/* Label */}
                  <Text style={[styles.barLabel, { color: colors.textLight }]}>
                    {point.semestre}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Compétences */}
        <View style={[styles.compCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>
            Compétences par domaine
          </Text>
          {COMPETENCES.map((comp) => (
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

        {/* Conseils */}
        <View style={[styles.adviceCard, { backgroundColor: `${colors.primary}10` }]}>
          <View style={styles.adviceHeader}>
            <Ionicons name="bulb-outline" size={20} color={colors.primary} />
            <Text style={[styles.adviceTitle, { color: colors.primary }]}>
              Conseil personnalisé
            </Text>
          </View>
          <Text style={[styles.adviceText, { color: colors.text }]}>
            Votre progression est régulière. Concentrez-vous sur la sécurité informatique
            et l'algorithmique pour améliorer votre moyenne générale.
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