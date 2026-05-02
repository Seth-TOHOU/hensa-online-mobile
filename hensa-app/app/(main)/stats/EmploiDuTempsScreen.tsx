import { FC, useState } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import AppHeader from '../../../components/AppHeader';

interface Seance {
  id:         number;
  matiere:    string;
  enseignant: string;
  salle:      string;
  debut:      string;
  fin:        string;
  couleur:    string;
}

type DaySchedule = Record<string, Seance[]>;

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const FULL_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

const MOCK_SCHEDULE: DaySchedule = {
  Lun: [
    { id: 1, matiere: 'Développement Web Avancé', enseignant: 'TOKPEME Borgia', salle: 'Salle A1', debut: '08:00', fin: '10:00', couleur: '#1A73E8' },
    { id: 2, matiere: 'Base de données',           enseignant: 'AÏKOU Jean',     salle: 'Salle B2', debut: '10:30', fin: '12:30', couleur: '#7C3AED' },
    { id: 3, matiere: 'Gestion de projet',         enseignant: 'TOKPEME Borgia', salle: 'Salle A1', debut: '14:00', fin: '16:00', couleur: '#059669' },
  ],
  Mar: [
    { id: 4, matiere: 'Algorithmes & Structures',  enseignant: 'AÏKOU Jean',     salle: 'Lab Info', debut: '08:00', fin: '11:00', couleur: '#D97706' },
    { id: 5, matiere: 'Anglais technique',          enseignant: 'TOKPEME Borgia', salle: 'Salle C3', debut: '14:00', fin: '15:30', couleur: '#0891B2' },
  ],
  Mer: [
    { id: 6, matiere: 'Sécurité informatique',     enseignant: 'AÏKOU Jean',     salle: 'Salle B2', debut: '09:00', fin: '12:00', couleur: '#DC2626' },
  ],
  Jeu: [
    { id: 7, matiere: 'DevOps & Cloud',            enseignant: 'TOKPEME Borgia', salle: 'Lab Info', debut: '08:00', fin: '10:00', couleur: '#7C3AED' },
    { id: 8, matiere: 'Développement Web Avancé',  enseignant: 'TOKPEME Borgia', salle: 'Salle A1', debut: '10:30', fin: '12:30', couleur: '#1A73E8' },
  ],
  Ven: [
    { id: 9, matiere: 'Systèmes d\'exploitation',  enseignant: 'AÏKOU Jean',     salle: 'Lab Info', debut: '14:00', fin: '17:00', couleur: '#059669' },
  ],
  Sam: [],
};

const EmploiDuTempsScreen: FC = () => {
  const { colors } = useTheme();
  const today = new Date().getDay();
  const defaultDay = today >= 1 && today <= 6 ? DAYS[today - 1] : 'Lun';
  const [activeDay, setActiveDay] = useState(defaultDay);

  const seances = MOCK_SCHEDULE[activeDay] ?? [];

  return (
    <View style={[styles.container, { backgroundColor: colors.feed }]}>
      <AppHeader title="Emploi du temps" showBack />

      {/* Sélecteur de jours */}
      <View style={[styles.daySelector, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        {DAYS.map((day, i) => {
          const isActive  = activeDay === day;
          const isToday   = today === i + 1;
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

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.dayTitle, { color: colors.text }]}>
          {FULL_DAYS[DAYS.indexOf(activeDay)]}
        </Text>

        {seances.length === 0 ? (
          <View style={styles.emptyDay}>
            <Ionicons name="cafe-outline" size={52} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.textLight }]}>
              Pas de cours ce jour
            </Text>
          </View>
        ) : (
          seances.map((s) => (
            <View
              key={s.id}
              style={[styles.seanceCard, { backgroundColor: colors.card }]}
            >
              <View style={[styles.seanceBorder, { backgroundColor: s.couleur }]} />
              <View style={styles.seanceContent}>
                <Text style={[styles.seanceMatiere, { color: colors.text }]}>
                  {s.matiere}
                </Text>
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
  dayLabel:  { fontSize: 13, fontWeight: '600' },
  todayDot:  { width: 5, height: 5, borderRadius: 3 },

  content:   { padding: 16, paddingBottom: 40 },
  dayTitle:  { fontSize: 18, fontWeight: '800', marginBottom: 16 },

  emptyDay:  { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15 },

  seanceCard: {
    flexDirection: 'row',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  seanceBorder:  { width: 5 },
  seanceContent: { flex: 1, padding: 14, gap: 5 },
  seanceMatiere: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  seanceRow:     { flexDirection: 'row', alignItems: 'center', gap: 5 },
  seanceMeta:    { fontSize: 13 },
  seanceTime: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    gap: 4,
  },
  seanceHeure:    { fontSize: 13, fontWeight: '700' },
  seanceTimeLine: { width: 1, height: 16 },
});