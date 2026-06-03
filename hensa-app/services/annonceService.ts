import api from './api'; // Ajuste le chemin relatif si nécessaire
import { Annonce } from '../types';

/**
 * Récupère toutes les annonces depuis le backend
 */
export const getAnnonces = async (): Promise<Annonce[]> => {
  const response = await api.get<Annonce[]>('/announcements');
  return response.data;
};

/**
 * Récupère une annonce spécifique via son ID
 */
export const getAnnonceById = async (id: number): Promise<Annonce | null> => {
  try {
    const response = await api.get<Annonce>(`/announcements/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Erreur lors de la récupération de l'annonce ${id}:`, error);
    return null;
  }
};