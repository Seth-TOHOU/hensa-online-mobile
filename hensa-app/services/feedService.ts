import api from './api';
import { Publication, PublicationRaw, MediaFile } from '../types';

// ─── Mapper exporté — utilisé aussi dans FeedScreen pour les events socket ───
export const mapPublication = (raw: PublicationRaw): Publication => ({
  id:               raw.id,
  contenu:          raw.contenu,
  // FIX timezone : si created_at n'a pas de 'Z', on l'ajoute pour forcer UTC
  date_publication: raw.created_at.endsWith('Z') ? raw.created_at : `${raw.created_at}Z`,
  auteur: {
    id:     raw.auteur_id,
    nom:    raw.nom,
    prenom: raw.prenom,
    photo:  null,
    role:   raw.auteur_role as Publication['auteur']['role'],
  },
  likes_count:    Number(raw.nb_likes),
  comments_count: Number(raw.nb_commentaires),
  liked_by_me:    Boolean(raw.liked_by_me),
  images:         raw.images ?? [],
});

// ─── GET /api/publications ────────────────────────────────────────────────────
export const getFeed = async (): Promise<Publication[]> => {
  const { data } = await api.get<PublicationRaw[]>('/publications');
  return data.map(mapPublication);
};

// ─── POST /api/publications/:id/like ─────────────────────────────────────────
export const toggleLike = async (
  publicationId: number,
): Promise<{ liked: boolean; nb_likes: number }> => {
  const { data } = await api.post<{ liked: boolean; nb_likes: number }>(
    `/publications/${publicationId}/like`,
  );
  return data;
};

// ─── GET /api/publications/:id/commentaires ───────────────────────────────────
export const getCommentaires = async (publicationId: number) => {
  const { data } = await api.get(`/publications/${publicationId}/commentaires`);
  return data;
};

// ─── POST /api/publications/:id/commentaires ──────────────────────────────────
export const postCommentaire = async (publicationId: number, contenu: string) => {
  const { data } = await api.post(`/publications/${publicationId}/commentaires`, { contenu });
  return data;
};

// ─── DELETE /api/publications/:pubId/commentaires/:comId ─────────────────────
export const deleteCommentaire = async (pubId: number, comId: number): Promise<void> => {
  await api.delete(`/publications/${pubId}/commentaires/${comId}`);
};

// ─── POST /api/publications — plusieurs images supportées ────────────────────
export const createPost = async (
  contenu: string,
  medias: MediaFile[] = [],   // FIX : tableau au lieu d'un seul fichier
): Promise<Publication> => {
  const formData = new FormData();
  formData.append('contenu', contenu);

  // Multer attend le même champ "images" pour chaque fichier
  medias.forEach((media) => {
    formData.append('images', {
      uri:  media.uri,
      name: media.name,
      type: media.type,
    } as any);
  });

  const { data } = await api.post<PublicationRaw>('/publications', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return mapPublication(data);
};

// ─── DELETE /api/publications/:id ────────────────────────────────────────────
export const deletePost = async (id: number): Promise<void> => {
  await api.delete(`/publications/${id}`);
};