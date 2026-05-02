import api, { ApiError } from './api';
import { LoginResponse } from '../types';

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

/**
 * Authentifie l'utilisateur.
 * Le backend renvoie { token, user: { ..., premiereConnexion } }
 * On remapppe `premiereConnexion` → `premiere_connexion` pour rester cohérent avec le type User.
 */
export const login = async (
  email: string,
  password: string,
): Promise<LoginResponse> => {
  
  const { data } = await api.post<{
    token: string;
    user: {
      id:                number;
      nom:               string;
      prenom:            string;
      email:             string;
      role:              string;
      premiereConnexion: boolean; // camelCase renvoyé par Express
    };
  }>('/auth/login', { email, password });

  return {
    token: data.token,
    user: {
      id:                 data.user.id,
      nom:                data.user.nom,
      prenom:             data.user.prenom,
      email:              data.user.email,
      role:               data.user.role as LoginResponse['user']['role'],
      statut:             'ACTIF',   // non renvoyé par /login, valeur sûre par défaut
      photo:              null,      // non renvoyé par /login
      premiere_connexion: data.user.premiereConnexion,
    },
  };
};

// ─── POST /api/auth/logout ────────────────────────────────────────────────────

/**
 * Invalide le token côté serveur.
 * Si le serveur répond 401 (token déjà expiré), on considère la déconnexion réussie.
 */
export const logout = async (): Promise<boolean> => {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) return true;
    throw error;
  }
  return true;
};

// ─── POST /api/auth/forgot-password ──────────────────────────────────────────

/**
 * Demande l'envoi d'un OTP par email.
 *
 * ⚠️  Le backend répond TOUJOURS 200 avec un message générique,
 * que l'email existe ou non (protection contre l'énumération d'emails).
 * Il est donc impossible de savoir côté client si l'email est enregistré.
 */
export const forgotPassword = async (
  email: string,
): Promise<{ message: string }> => {
  const { data } = await api.post<{ message: string }>(
    '/auth/forgot-password',
    { email },
  );
  return data;
};

// ─── POST /api/auth/reset-password ───────────────────────────────────────────

/**
 * Réinitialise le mot de passe avec l'OTP reçu par email.
 *
 * Le backend attend : { email, otp, password }
 * @throws {ApiError} 400 — OTP invalide ou expiré.
 */
export const resetPassword = async (
  email: string,
  otp: string,
  newPassword: string,
): Promise<{ message: string }> => {
  const { data } = await api.post<{ message: string }>(
    '/auth/reset-password',
    {
      email,
      otp,
      password: newPassword, // le backend lit req.body.password (pas new_password)
    },
  );
  return data;
};

// ─── POST /api/auth/change-password ──────────────────────────────────────────

/**
 * Change le mot de passe lors de la première connexion.
 *
 * Le backend attend : { userId, nouveauMotDePasse }
 * À appeler juste après le login quand premiere_connexion === true.
 * @throws {ApiError} 400 — champs manquants.
 */
export const changePassword = async (
  userId: number,
  nouveauMotDePasse: string,
): Promise<{ message: string }> => {
  const { data } = await api.post<{ message: string }>(
    '/auth/change-password',
    { userId, nouveauMotDePasse },
  );
  return data;
};