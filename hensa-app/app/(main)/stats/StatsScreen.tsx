import { FC } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

interface StatCard {
  key:      keyof MainStackParamList;
  icon:     string;
  color:    string;
  title:    string;
  subtitle: string;
  value?:   string;
  valueLabel?: string;
}

const STAT_CARDS: StatCard[] = [
  {
    key:        'Notes',
    icon:       'document-text',
    color:      '#1A73E8',
    title:      'Notes & Moyennes',
    subtitle:   'Consulter vos notes par matière',
    value:      '13.5',
    valueLabel: 'Moy. générale',
  },
  {
    key:        'EmploiDuTemps',
    icon:       'calendar',
    color:      '#7C3AED',
    title:      'Emploi du temps',
    subtitle:   'Voir votre planning de cours',
    value:      '4',
    valueLabel: 'Cours cette semaine',
  },
  {
    key:        'Releves',
    icon:       'ribbon',
    color:      '#059669',
    title:      'Relevés de notes',
    subtitle:   'Télécharger vos relevés officiels',
    value:      'S1 · S2',
    valueLabel: 'Disponibles',
  },
  {
    key:        'Performance',
    icon:       'trending-up',
    color:      '#D97706',
    title:      'Performance',
    subtitle:   'Suivre votre progression',
    value:      '+2.1',
    valueLabel: 'pts ce semestre',
  },
];

const StatsScreen: FC = () => {
  const navigation = useNavigation<NavProp>();
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="HENSA" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.text }]}>
          Mon espace académique
        </Text>
        <Text style={[styles.pageSubtitle, { color: colors.textLight }]}>
          Tout votre parcours en un coup d'œil
        </Text>

        {/* Cards */}
        {STAT_CARDS.map((card) => (
          <TouchableOpacity
            key={card.key}
            style={[styles.card, { backgroundColor: colors.card }]}
            onPress={() => navigation.navigate(card.key as any)}
            activeOpacity={0.8}
          >
            {/* Icône */}
            <View style={[styles.cardIcon, { backgroundColor: `${card.color}15` }]}>
              <Ionicons name={card.icon as any} size={28} color={card.color} />
            </View>

            {/* Info */}
            <View style={styles.cardInfo}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {card.title}
              </Text>
              <Text style={[styles.cardSubtitle, { color: colors.textLight }]}>
                {card.subtitle}
              </Text>
            </View>

            {/* Valeur + chevron */}
            <View style={styles.cardRight}>
              {card.value && (
                <View style={styles.cardValueBox}>
                  <Text style={[styles.cardValue, { color: card.color }]}>
                    {card.value}
                  </Text>
                  <Text style={[styles.cardValueLabel, { color: colors.textLight }]}>
                    {card.valueLabel}
                  </Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </View>
          </TouchableOpacity>
        ))}

        {/* Résumé rapide */}
        <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.summaryTitle}>Résumé du semestre</Text>
          <View style={styles.summaryRow}>
            {[
              { label: 'Matières',  value: '8'    },
              { label: 'Validées',  value: '6'    },
              { label: 'En cours',  value: '2'    },
            ].map((s) => (
              <View key={s.label} style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{s.value}</Text>
                <Text style={styles.summaryLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default StatsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  content:   { padding: 16, paddingBottom: 40 },

  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
    marginBottom: 20,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    gap: 14,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardInfo:     { flex: 1 },
  cardTitle:    { fontSize: 15, fontWeight: '700', marginBottom: 3 },
  cardSubtitle: { fontSize: 12, lineHeight: 17 },
  cardRight: {
    alignItems: 'flex-end',
    gap: 4,
    flexShrink: 0,
  },
  cardValueBox:  { alignItems: 'flex-end' },
  cardValue:     { fontSize: 16, fontWeight: '800' },
  cardValueLabel:{ fontSize: 10, textAlign: 'right' },

  summaryCard: {
    borderRadius: 20,
    padding: 20,
    marginTop: 8,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  summaryRow:  { flexDirection: 'row', justifyContent: 'space-around' },
  summaryItem: { alignItems: 'center' },
  summaryValue:{ fontSize: 28, fontWeight: '800', color: '#fff' },
  summaryLabel:{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
});