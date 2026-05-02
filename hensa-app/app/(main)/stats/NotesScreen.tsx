import { FC } from 'react';
import {
  View, Text, FlatList,
  StyleSheet, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';

interface Note {
  id:       number;
  matiere:  string;
  cc:       number;
  examen:   number;
  moyenne:  number;
  credits:  number;
  statut:   'VALIDE' | 'EN_COURS' | 'ECHEC';
}

const MOCK_NOTES: Note[] = [
  { id: 1, matiere: 'Développement Web Avancé',       cc: 15.0, examen: 14.0, moyenne: 14.4, credits: 6, statut: 'VALIDE'   },
  { id: 2, matiere: 'Base de données',                cc: 12.5, examen: 13.0, moyenne: 12.8, credits: 4, statut: 'VALIDE'   },
  { id: 3, matiere: 'Algorithmes & Structures',       cc: 11.0, examen: 10.5, moyenne: 10.7, credits: 4, statut: 'VALIDE'   },
  { id: 4, matiere: 'Gestion de projet',              cc: 16.0, examen: 15.5, moyenne: 15.7, credits: 3, statut: 'VALIDE'   },
  { id: 5, matiere: 'Systèmes d\'exploitation',       cc:  9.0, examen:  8.5, moyenne:  8.7, credits: 3, statut: 'ECHEC'    },
  { id: 6, matiere: 'Anglais technique',              cc: 14.0, examen: 13.5, moyenne: 13.7, credits: 2, statut: 'VALIDE'   },
  { id: 7, matiere: 'Sécurité informatique',          cc: 13.0, examen:  0.0, moyenne:  0.0, credits: 4, statut: 'EN_COURS' },
  { id: 8, matiere: 'DevOps & Cloud',                 cc: 15.5, examen:  0.0, moyenne:  0.0, credits: 4, statut: 'EN_COURS' },
];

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

  const validees  = MOCK_NOTES.filter((n) => n.statut === 'VALIDE');
  const moyGeneral = validees.length
    ? (validees.reduce((s, n) => s + n.moyenne, 0) / validees.length).toFixed(2)
    : '—';

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="Notes & Moyennes" showBack />

      {/* Résumé */}
      <View style={[styles.summary, { backgroundColor: colors.primary }]}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{moyGeneral}</Text>
          <Text style={styles.summaryLabel}>Moy. générale</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{validees.length}/{MOCK_NOTES.length}</Text>
          <Text style={styles.summaryLabel}>Matières validées</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>
            {validees.reduce((s, n) => s + n.credits, 0)}
          </Text>
          <Text style={styles.summaryLabel}>Crédits obtenus</Text>
        </View>
      </View>

      <FlatList
        data={MOCK_NOTES}
        keyExtractor={(n) => n.id.toString()}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const statutCfg = STATUT_CONFIG[item.statut];
          return (
            <View style={[styles.noteCard, { backgroundColor: colors.card }]}>
              {/* Header */}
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

              {/* Notes détail */}
              <View style={styles.noteDetails}>
                <View style={styles.noteDetailItem}>
                  <Text style={[styles.noteDetailLabel, { color: colors.textLight }]}>CC</Text>
                  <Text style={[styles.noteDetailValue, { color: colors.text }]}>
                    {item.cc > 0 ? item.cc.toFixed(1) : '—'}
                  </Text>
                </View>
                <View style={styles.noteDetailItem}>
                  <Text style={[styles.noteDetailLabel, { color: colors.textLight }]}>Examen</Text>
                  <Text style={[styles.noteDetailValue, { color: colors.text }]}>
                    {item.examen > 0 ? item.examen.toFixed(1) : '—'}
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
                    {item.moyenne > 0 ? item.moyenne.toFixed(1) : '—'}
                  </Text>
                </View>
              </View>

              {/* Barre de progression */}
              {item.moyenne > 0 && (
                <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                  <View style={[
                    styles.progressFill,
                    {
                      width: `${(item.moyenne / 20) * 100}%` as any,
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

  summary: {
    flexDirection: 'row',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  summaryItem:    { flex: 1, alignItems: 'center' },
  summaryValue:   { fontSize: 22, fontWeight: '800', color: '#fff' },
  summaryLabel:   { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 4, textAlign: 'center' },
  summaryDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },

  noteCard: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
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
  statutText:    { fontSize: 12, fontWeight: '700' },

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
});