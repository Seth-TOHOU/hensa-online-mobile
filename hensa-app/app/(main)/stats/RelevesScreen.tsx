import { FC } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, FlatList, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';

interface Releve {
  id:       number;
  semestre: string;
  annee:    string;
  statut:   'DISPONIBLE' | 'EN_ATTENTE';
  mention:  string;
  credits:  number;
}

const MOCK_RELEVES: Releve[] = [
  { id: 1, semestre: 'Semestre 5', annee: '2026-2027', statut: 'DISPONIBLE', mention: 'Bien',         credits: 30 },
  { id: 2, semestre: 'Semestre 4', annee: '2025-2026', statut: 'DISPONIBLE', mention: 'Assez bien',   credits: 30 },
  { id: 3, semestre: 'Semestre 3', annee: '2025-2026', statut: 'DISPONIBLE', mention: 'Passable',     credits: 28 },
  { id: 4, semestre: 'Semestre 2', annee: '2024-2025', statut: 'DISPONIBLE', mention: 'Bien',         credits: 30 },
  { id: 5, semestre: 'Semestre 1', annee: '2024-2025', statut: 'DISPONIBLE', mention: 'Assez bien',   credits: 30 },
  { id: 6, semestre: 'Semestre 6', annee: '2026-2027', statut: 'EN_ATTENTE', mention: '—',            credits:  0 },
];

const MENTION_COLOR: Record<string, string> = {
  'Bien':        '#059669',
  'Assez bien':  '#1A73E8',
  'Passable':    '#D97706',
  '—':           '#8E8E93',
};

const RelevesScreen: FC = () => {
  const { colors } = useTheme();

  const handleDownload = (releve: Releve) => {
    if (releve.statut === 'EN_ATTENTE') {
      Alert.alert('Non disponible', 'Ce relevé n\'est pas encore disponible.');
      return;
    }
    Alert.alert(
      releve.semestre,
      'Télécharger le relevé officiel ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Télécharger', onPress: () =>
          Alert.alert('Succès', 'Relevé téléchargé dans vos fichiers.')
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="Relevés de notes" showBack />

      {/* Info */}
      <View style={[styles.infoBar, { backgroundColor: `${colors.primary}12` }]}>
        <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
        <Text style={[styles.infoText, { color: colors.primary }]}>
          Vos relevés officiels sont disponibles en PDF
        </Text>
      </View>

      <FlatList
        data={MOCK_RELEVES}
        keyExtractor={(r) => r.id.toString()}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isAvailable = item.statut === 'DISPONIBLE';
          return (
            <TouchableOpacity
              style={[styles.releveCard, { backgroundColor: colors.card, opacity: isAvailable ? 1 : 0.6 }]}
              onPress={() => handleDownload(item)}
              activeOpacity={0.8}
            >
              {/* Icône PDF */}
              <View style={[styles.pdfIcon, { backgroundColor: '#DC262615' }]}>
                <Ionicons name="document-text" size={28} color="#DC2626" />
              </View>

              {/* Info */}
              <View style={styles.releveInfo}>
                <Text style={[styles.releveSemestre, { color: colors.text }]}>
                  {item.semestre}
                </Text>
                <Text style={[styles.releveAnnee, { color: colors.textLight }]}>
                  Année {item.annee}
                </Text>
                <View style={styles.releveRow}>
                  {isAvailable ? (
                    <>
                      <View style={[
                        styles.mentionBadge,
                        { backgroundColor: `${MENTION_COLOR[item.mention]}15` },
                      ]}>
                        <Text style={[
                          styles.mentionText,
                          { color: MENTION_COLOR[item.mention] },
                        ]}>
                          {item.mention}
                        </Text>
                      </View>
                      <Text style={[styles.credits, { color: colors.textLight }]}>
                        {item.credits} crédits
                      </Text>
                    </>
                  ) : (
                    <Text style={[styles.attente, { color: colors.warning }]}>
                      En attente de validation
                    </Text>
                  )}
                </View>
              </View>

              {/* Action */}
              <View style={styles.releveAction}>
                <Ionicons
                  name={isAvailable ? 'download-outline' : 'time-outline'}
                  size={22}
                  color={isAvailable ? colors.primary : colors.textLight}
                />
              </View>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
    </View>
  );
};

export default RelevesScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },

  infoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  infoText: { fontSize: 13, fontWeight: '500', flex: 1 },

  releveCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  pdfIcon: {
    width: 52, height: 52, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  releveInfo:    { flex: 1 },
  releveSemestre:{ fontSize: 15, fontWeight: '700', marginBottom: 2 },
  releveAnnee:   { fontSize: 12, marginBottom: 8 },
  releveRow:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mentionBadge:  { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  mentionText:   { fontSize: 12, fontWeight: '700' },
  credits:       { fontSize: 12 },
  attente:       { fontSize: 12, fontWeight: '600' },
  releveAction:  { flexShrink: 0 },
});