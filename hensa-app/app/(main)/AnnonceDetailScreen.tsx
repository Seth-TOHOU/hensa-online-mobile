import { FC, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  ActivityIndicator, Share, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../types/navigation';
import { Annonce, PriorityType, AudienceType } from '../../types';
import { getAnnonceById } from '../../services/annonceService';
import { useTheme } from '../../theme/ThemeContext';
import AppHeader from '../../components/AppHeader';

type Route = RouteProp<MainStackParamList, 'AnnonceDetail'>;

const PRIORITY_CONFIG: Record<PriorityType, {
  label: string; color: string; icon: string;
}> = {
  high:    { label: 'Urgent',    color: '#DC2626', icon: 'alert-circle'     },
  normal:    { label: 'Normal',    color: '#059669', icon: 'information-circle'},
};

const AUDIENCE_CONFIG: Record<AudienceType, {
  label: string; color: string;
}> = {
  Tous:        { label: 'Tous',        color: '#1A73E8' },
  Etudiants:   { label: 'Étudiants',   color: '#7C3AED' },
  Enseignants: { label: 'Enseignants', color: '#059669' },
};

const AnnonceDetailScreen: FC = () => {
  const route      = useRoute<Route>();
  const { colors } = useTheme();
  const { id }     = route.params;

  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAnnonceById(id)
      .then(setAnnonce)
      .finally(() => setLoading(false));
  }, [id]);

  const handleShare = async () => {
    if (!annonce) return;
    await Share.share({
      title:   annonce.title,
      message: `${annonce.title}\n\n${annonce.content}`,
    });
  };

  if (loading) {
    return (
      <View style={[s.centered, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!annonce) {
    return (
      <View style={[s.centered, { backgroundColor: colors.feed }]}>
        <Ionicons name="alert-circle-outline" size={52} color={colors.border} />
        <Text style={[s.notFound, { color: colors.textLight }]}>
          Annonce introuvable
        </Text>
      </View>
    );
  }

  // 🟢 Remplacement sécurisé dans AnnonceDetailScreen.tsx
const priority = PRIORITY_CONFIG[annonce.priority] || PRIORITY_CONFIG['normal'];
const audience = AUDIENCE_CONFIG[annonce.audience] || AUDIENCE_CONFIG['Tous'];

  const formattedDate = new Date(annonce.created_at).toLocaleDateString('fr-FR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  });
  const formattedTime = new Date(annonce.created_at).toLocaleTimeString('fr-FR', {
    hour: '2-digit', minute: '2-digit',
  });

  return (
    <View style={[s.container, { backgroundColor: colors.feed }]}>
      <AppHeader
        title="Détail annonce"
        showBack
        rightElement={
          <TouchableOpacity onPress={handleShare} style={s.shareBtn}>
            <Ionicons name="share-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Card principale */}
        <View style={[s.mainCard, { backgroundColor: colors.card }]}>

          {/* Bandeau priorité */}
          <View style={[s.priorityBanner, { backgroundColor: `${priority.color}15` }]}>
            <Ionicons name={priority.icon as any} size={18} color={priority.color} />
            <Text style={[s.priorityBannerText, { color: priority.color }]}>
              Annonce {priority.label}
            </Text>
          </View>

          {/* Titre */}
          <Text style={[s.title, { color: colors.text }]}>
            {annonce.title}
          </Text>

          {/* Meta */}
          <View style={s.metaRow}>
            <View style={[s.audienceBadge, { backgroundColor: `${audience.color}15` }]}>
              <Ionicons name="people-outline" size={13} color={audience.color} />
              <Text style={[s.audienceText, { color: audience.color }]}>
                {audience.label}
              </Text>
            </View>
            <View style={[s.dateBadge, { backgroundColor: colors.inputBg }]}>
              <Ionicons name="calendar-outline" size={13} color={colors.textLight} />
              <Text style={[s.dateText, { color: colors.textLight }]}>
                {formattedDate}
              </Text>
            </View>
          </View>

          <View style={[s.divider, { backgroundColor: colors.border }]} />

          {/* Contenu complet */}
          <Text style={[s.body, { color: colors.text }]}>
            {annonce.content}
          </Text>

          <View style={[s.divider, { backgroundColor: colors.border }]} />

          {/* Footer */}
          <View style={s.footer}>
            <Ionicons name="time-outline" size={14} color={colors.textLight} />
            <Text style={[s.footerText, { color: colors.textLight }]}>
              Publié le {formattedDate} à {formattedTime}
            </Text>
          </View>
        </View>

        {/* Bouton partager */}
        <TouchableOpacity
          style={[s.shareButton, { backgroundColor: colors.primary }]}
          onPress={handleShare}
          activeOpacity={0.85}
        >
          <Ionicons name="share-social-outline" size={20} color="#fff" />
          <Text style={s.shareButtonText}>Partager cette annonce</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
};

export default AnnonceDetailScreen;

const s = StyleSheet.create({
  container: { flex: 1 },
  centered:  { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound:  { fontSize: 16, marginTop: 12 },
  shareBtn:  { padding: 4 },

  content: { padding: 16, paddingBottom: 40, gap: 14 },

  mainCard: {
    borderRadius: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },

  priorityBanner: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10, gap: 8,
  },
  priorityBannerText: { fontSize: 13, fontWeight: '700' },

  title: { fontSize: 20, fontWeight: '800', lineHeight: 28, padding: 16, paddingTop: 8, paddingBottom: 12 },

  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 14 },
  audienceBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 10, gap: 5,
  },
  audienceText: { fontSize: 12, fontWeight: '600' },
  dateBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 10, gap: 5,
  },
  dateText: { fontSize: 12 },

  divider: { height: 1, marginHorizontal: 16 },

  body: { fontSize: 15, lineHeight: 24, padding: 16 },

  footer: {
    flexDirection: 'row', alignItems: 'center',
    gap: 6, padding: 16,
  },
  footerText: { fontSize: 12 },

  shareButton: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 10,
    borderRadius: 16, paddingVertical: 16,
    shadowColor: '#1A73E8', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  shareButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});