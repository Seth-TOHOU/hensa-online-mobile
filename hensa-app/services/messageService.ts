import api from './api';
import { Conversation, Message, MediaFile } from '../types';

// ─── Types internes (format brut du backend) ──────────────────────────────────

interface BackendMembre {
  id:           number;
  prenom:       string;
  nom:          string;
  role:         string;
  photo_profil: string | null;
}

interface BackendConversation {
  id:             number;
  type:           'prive' | 'groupe';
  nom:            string | null;
  created_at:     string;
  membres:        BackendMembre[];
  dernier_message: {
    contenu:    string | null;
    created_at: string;
    prenom:     string;
    nom:        string;
  } | null;
  non_lus: number;
}

interface BackendMessage {
  id:              number;
  conversation_id: number;
  auteur_id:       number;
  contenu:         string | null;
  created_at:      string;
  date_envoi?:     string;
  lu?:             boolean;
  read_by:         number[];
  images:          string[];
  fichiers:        { url: string; nom_original: string }[];
  prenom:          string;
  nom:             string;
}

// ─── Export type utilisé par NewConversationModal ─────────────────────────────

export interface ChatUser {
  id:    number;
  prenom: string;
  nom:    string;
  role:   string;
  photo_profil: string | null;
}

// ─── Mapping backend → types frontend ────────────────────────────────────────

/**
 * Transforme une conversation brute du backend en objet `Conversation` frontend.
 *
 * Le backend renvoie `membres[]` — on extrait l'autre participant pour les
 * conversations privées, ou on crée un participant fictif "groupe" pour les groupes.
 * Le `userId` courant est passé pour exclure soi-même des membres.
 */
const mapConversation = (raw: BackendConversation, currentUserId: number): Conversation => {
  const isGroupe = raw.type === 'groupe';

  let participant: Conversation['participant'];

  if (isGroupe) {
    // Pour un groupe, on expose le nom du groupe comme `prenom`
    participant = {
      id:    raw.id,            // id de la conv, pas d'un user
      prenom: raw.nom ?? 'Groupe',
      nom:   '',
      photo: null,
      role:  'GROUPE',
    };
  } else {
    // Conversation privée — l'autre participant (≠ moi)
    const other = raw.membres?.find((m) => m.id !== currentUserId)
      ?? raw.membres?.[0];    // fallback si je suis le seul (conv avec soi-même)

    participant = {
      id:    other?.id    ?? 0,
      prenom: other?.prenom ?? '',
      nom:   other?.nom   ?? '',
      photo: other?.photo_profil ?? null,
      role:  other?.role  ?? '',
    };
  }

  return {
    id:                raw.id,
    type:              isGroupe ? 'GROUPE' : 'PRIVEE',
    date_creation:     raw.created_at,
    participant,
    last_message:      raw.dernier_message?.contenu ?? null,
    last_message_date: raw.dernier_message?.created_at ?? null,
    unread_count:      raw.non_lus ?? 0,
  };
};

/**
 * Transforme un message brut du backend en objet `Message` frontend.
 *
 * Le backend peut renvoyer plusieurs images et plusieurs fichiers séparément.
 * On prend le premier média trouvé (image prioritaire sur fichier) pour
 * correspondre au type `Message.media` qui n'accepte qu'un seul média.
 *
 * Pour supporter plusieurs médias à l'avenir, il suffit d'étendre le type `Message`.
 */
const mapMessage = (raw: BackendMessage, currentUserId: number): Message => {
  const dateEnvoi = raw.date_envoi ?? raw.created_at;

  // ── Média : image prioritaire sur fichier ────────────────────────────────
  let media: Message['media'] | undefined;

  if (raw.images?.length > 0) {
    const url = raw.images[0];
    media = {
      uri:  url,
      url,
      name: url.split('/').pop() ?? 'image',
      type: 'image/jpeg',      // type générique — suffisant pour le rendu
    };
  } else if (raw.fichiers?.length > 0) {
    const f = raw.fichiers[0];
    media = {
      uri:  f.url,
      url:  f.url,
      name: f.nom_original,
      type: 'application/octet-stream',
    };
  }

  // ── Statut "lu" : le message est lu si au moins un autre membre l'a lu ──
  const lu = raw.read_by?.some((id) => id !== currentUserId) ?? false;

  return {
    id:              raw.id,
    contenu:         raw.contenu ?? '',
    date_envoi:      dateEnvoi,
    conversation_id: raw.conversation_id,
    expediteur_id:   raw.auteur_id,
    lu,
    media,
  };
};

// ─── API ──────────────────────────────────────────────────────────────────────

/**
 * Récupère la liste des conversations de l'utilisateur courant.
 * Nécessite que useAuthStore ait restitué la session (token disponible).
 */
export const getConversations = async (): Promise<Conversation[]> => {
  // Import dynamique pour éviter les dépendances circulaires au module-level
  const { default: useAuthStore } = await import('../store/authStore');
  const currentUserId = useAuthStore.getState().user?.id ?? 0;

  const res = await api.get<BackendConversation[]>('/messaging/conversations');
  return res.data.map((c) => mapConversation(c, currentUserId));
};

/**
 * Récupère les messages d'une conversation.
 * Appelle automatiquement markAsRead après le chargement.
 */
export const getMessages = async (conversationId: number): Promise<Message[]> => {
  const { default: useAuthStore } = await import('../store/authStore');
  const currentUserId = useAuthStore.getState().user?.id ?? 0;

  const res = await api.get<BackendMessage[]>(
    `/messaging/conversations/${conversationId}/messages`,
  );
  const messages = res.data.map((m) => mapMessage(m, currentUserId));

  // Marquer comme lus en arrière-plan (pas besoin d'attendre)
  markAsRead(conversationId).catch(() => {});

  return messages;
};

/**
 * Envoie un message texte et/ou un média dans une conversation.
 * Utilise FormData pour supporter les fichiers binaires.
 */
export const sendMessage = async (
  conversationId: number,
  contenu:        string,
  media?:         MediaFile,
): Promise<Message> => {
  const { default: useAuthStore } = await import('../store/authStore');
  const currentUserId = useAuthStore.getState().user?.id ?? 0;

  const form = new FormData();

  if (contenu?.trim()) {
    form.append('contenu', contenu.trim());
  }

  if (media) {
    // React Native FormData accepte un objet { uri, name, type }
    form.append('images', {
      uri:  media.uri,
      name: media.name ?? 'fichier',
      type: media.type ?? 'application/octet-stream',
    } as unknown as Blob);
  }

  const res = await api.post<BackendMessage>(
    `/messaging/conversations/${conversationId}/messages`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );

  return mapMessage(res.data, currentUserId);
};

/**
 * Marque tous les messages d'une conversation comme lus pour l'utilisateur courant.
 * Déclenche l'émission de `msg_read` via Socket.IO côté backend.
 */
export const markAsRead = async (conversationId: number): Promise<void> => {
  await api.post(`/messaging/conversations/${conversationId}/lu`);
};

/**
 * Récupère la liste de tous les utilisateurs (pour démarrer une conversation).
 * Exclut l'utilisateur courant côté backend.
 */
export const getUsers = async (): Promise<ChatUser[]> => {
  const res = await api.get<ChatUser[]>('/messaging/utilisateurs');
  return res.data;
};

/**
 * Démarre ou retrouve une conversation privée avec un utilisateur.
 * Retourne l'ID de la conversation (existante ou nouvelle).
 */
export const startPrivateConversation = async (userId: number): Promise<number> => {
  const res = await api.post<BackendConversation>('/messaging/conversations/privee', { userId });
  return res.data.id;
};