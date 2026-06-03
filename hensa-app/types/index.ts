export type UserRole = 'ADMIN' | 'ENSEIGNANT' | 'ETUDIANT';
export type UserStatut = 'ACTIF' | 'INACTIF';

// Authentification
export interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  photo?: string | null;
  role: UserRole;
  statut: UserStatut;
  premiere_connexion: boolean;
  cursus?: CursusData | null; // <-- Ton ensemble de données imbriqué
  // ... garde tes autres champs spécifiques aux enseignants si besoin
  grade?: string | null;
  specialite?: string | null;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface CursusData {
  filiere: string | null;
  classe: string | null;
  niveau: string | null;
  matricule: string | null;
  annee_universitaire: string | null;
}


export interface PublicationImage {
  url: string;
}
 
// Publication

export interface Publication {
  id:               number;
  contenu:          string;
  date_publication: string;
  auteur: {
    id:     number;
    nom:    string;
    prenom: string;
    photo:  string | null;
    role:   UserRole;
  };
  likes_count:    number;
  comments_count: number;
  liked_by_me:    boolean;
  images:         string[];  // URLs des images (tableau vide si aucune)
}
 
export interface Commentaire {
  id:          number;
  contenu:     string;
  created_at:  string;
  auteur_id:   number;
  prenom:      string;
  nom:         string;
  auteur_role: UserRole;
}
 
// Réponse brute du backend (champs plats — ne pas utiliser directement dans l'UI)
export interface PublicationRaw {
  id:              number;
  contenu:         string;
  created_at:      string;
  auteur_id:       number;
  prenom:          string;
  nom:             string;
  auteur_role:     string;
  nb_likes:        number;
  nb_commentaires: number;
  liked_by_me:     boolean;
  images:          string[];
}

export type NotificationType = 'announcement' | 'like' | 'comment' | 'message' | 'publication';

export interface Notification {
  id: number;
  user_id: number;
  type: NotificationType;
  titre: string;
  message: string;
  lien: string;
  entite_id: number;
  lu: boolean;
  created_at: string;
}

export interface MediaFile {
  uri: string;
  name: string;
  type: string; // 'image/jpeg' | 'application/pdf' | etc.
  size?: number;
}

export interface Message {
  id: number;
  contenu: string;
  date_envoi: string;
  conversation_id: number;
  expediteur_id: number;
  lu: boolean;
  media?: MediaFile & { url: string };
}

export interface Conversation {
  id: number;
  type: 'PRIVEE' | 'GROUPE';
  date_creation: string;
  participant: {
    id: number;
    nom: string;
    prenom: string;
    photo: string | null;
    role: UserRole;
  };
  last_message?: string;
  last_message_date?: string;
  unread_count: number;
}

export type AudienceType = 'Tous' | 'Etudiants' | 'Enseignants';
export type PriorityType = 'normal' | 'high'

export interface Annonce {
  id:         number;
  title:      string;
  content:    string;
  audience:   AudienceType;
  priority:   PriorityType;
  created_at: string;
}