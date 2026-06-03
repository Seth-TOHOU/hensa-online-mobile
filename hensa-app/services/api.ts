import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Configuration ────────────────────────────────────────────────────────────

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.100.11:5000/api';
const TIMEOUT  = 10_000;

// ─── Instance centrale ────────────────────────────────────────────────────────

const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,    
  timeout: TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

console.log('BASE_URL →', BASE_URL);

// ─── Intercepteur requête : injecte le token JWT ──────────────────────────────

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await AsyncStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

// ─── Intercepteur réponse : normalise les erreurs ────────────────────────────

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {

    if (!error.response) {
      // Pas de réseau / timeout — on rejette directement une ApiError
      return Promise.reject(
        new ApiError('Impossible de joindre le serveur. Vérifiez votre connexion.', 0),
      );
    }

    const { status, data } = error.response;
    const message = data?.message ?? messageParDefaut(status);

    if (status === 401) {
      await AsyncStorage.removeItem('auth_token');
    }

    // On rejette TOUJOURS une ApiError — jamais l'AxiosError brute
    return Promise.reject(new ApiError(message, status));
  },
);

// ─── Classe d'erreur typée ────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    // FIX : nécessaire pour que `instanceof ApiError` fonctionne
    // après transpilation TypeScript → JavaScript (problème de prototype chain)
    Object.setPrototypeOf(this, ApiError.prototype);
    this.name = 'ApiError';
  }

  get isNetworkError()  { return this.statusCode === 0; }
  get isUnauthorized()  { return this.statusCode === 401; }
}

// ─── Utilitaire interne ───────────────────────────────────────────────────────

function messageParDefaut(status: number): string {
  const messages: Record<number, string> = {
    400: 'Requête invalide.',
    401: 'Email ou mot de passe incorrect.',
    403: 'Accès refusé.',
    404: 'Ressource introuvable.',
    409: 'Conflit avec les données existantes.',
    422: 'Données invalides.',
    500: 'Erreur interne du serveur.',
  };
  return messages[status] ?? `Erreur inattendue (${status}).`;
}

export default api;