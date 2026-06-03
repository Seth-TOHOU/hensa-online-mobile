import api from './api';

export interface DashboardData {
  role: 'ETUDIANT' | 'ENSEIGNANT' | 'ADMIN';
  cards: Array<{
    key: string;
    title: string;
    subtitle: string;
    value?: string;
    valueLabel?: string;
    icon?: string; // Optionnel si tu veux lier des icônes dynamiques
  }>;
  summary: {
    title: string;
    items: Array<{ label: string; value: string }>;
  };
}

export const getDashboardStats = async (): Promise<DashboardData> => {
  const response = await api.get<DashboardData>('/dashboard/stats');
  return response.data;
};