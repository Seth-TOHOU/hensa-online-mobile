import { Annonce } from '../types';

export const getAnnonces = async (): Promise<Annonce[]> => {
  return [
    {
      id: 11,
      title: 'Rentrée académique 2026-2027',
      content: 'La rentrée académique pour l\'année 2026-2027 est prévue pour le 12 octobre 2026. Tous les étudiants sont priés de finaliser leur inscription avant le 1er octobre. Les pièces requises sont disponibles sur le portail.',
      audience: 'Tous',
      priority: 'urgent',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: 18,
      title: 'Semaine culturelle HENSA',
      content: 'La semaine culturelle annuelle se tiendra du 24 au 28 février 2026. Programme complet disponible au secrétariat. Venez nombreux participer aux différentes activités culturelles et sportives organisées.',
      audience: 'Tous',
      priority: 'normal',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    },
    {
      id: 19,
      title: 'Examens du Semestre 1',
      content: 'Les examens du semestre 1 débuteront le 15 janvier 2026. Le planning complet est disponible sur le tableau d\'affichage principal et sur le portail étudiant. Tout étudiant absent sans justificatif sera noté zéro.',
      audience: 'Etudiants',
      priority: 'urgent',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    },
    {
      id: 20,
      title: 'Réunion pédagogique',
      content: 'Une réunion pédagogique est organisée le vendredi 20 décembre à 10h en salle de conférence. La présence de tous les enseignants est obligatoire. L\'ordre du jour sera communiqué par email.',
      audience: 'Enseignants',
      priority: 'important',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    },
    {
      id: 47,
      title: 'Maintenance du portail étudiant',
      content: 'Le portail étudiant sera indisponible le samedi 14 décembre de 22h à 6h du matin pour maintenance. Merci de votre compréhension.',
      audience: 'Tous',
      priority: 'normal',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    },
  ];
};

export const getAnnonceById = async (id: number): Promise<Annonce | null> => {
  const all = await getAnnonces();
  return all.find((a) => a.id === id) ?? null;
};