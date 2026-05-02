import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';
import * as authService from '../services/authService';
import { ApiError } from '../services/api';

const TOKEN_KEY = 'auth_token';
const USER_KEY  = 'auth_user';

interface AuthStore {
  user:             User | null;
  token:            string | null;
  isAuthenticated:  boolean;
  isLoading:        boolean;
  error:            string | null;

  login:          (email: string, password: string) => Promise<void>;
  logout:         () => Promise<void>;
  updateUser:     (data: Partial<User>) => Promise<void>;
  restoreSession: () => Promise<void>;
  clearError:     () => void;
}

const useAuthStore = create<AuthStore>((set, get) => ({

  user:            null,
  token:           null,
  isAuthenticated: false,
  isLoading:       false,
  error:           null,

  // ── Login ───────────────────────────────────────────────────────────────────
  login: async (email, password) => {
    set({ isLoading: true, error: null });

    try {
      const { user, token } = await authService.login(email, password);

      await AsyncStorage.setItem(TOKEN_KEY, token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));

      // FIX : un seul set() atomique — isLoading + isAuthenticated ensemble
      // Deux set() séparés (un dans try, un dans finally) causent deux re-renders
      // et le NavigationContainer peut lire isAuthenticated=true puis isLoading=false
      // dans le mauvais ordre, ce qui empêche la navigation de basculer
      set({
        user,
        token,
        isAuthenticated: true,
        isLoading:       false,
        error:           null,
      });

    } catch (error) {
      const message = error instanceof ApiError
        ? error.message
        : 'Une erreur inattendue est survenue.';

      // FIX : idem — un seul set() pour l'état d'erreur
      set({
        user:            null,
        token:           null,
        isAuthenticated: false,
        isLoading:       false,
        error:           message,
      });

      throw error;
    }
  },

  // ── Logout ──────────────────────────────────────────────────────────────────
  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      await authService.logout();
    } catch {
      // On déconnecte localement même si le serveur est KO
    } finally {
      await AsyncStorage.removeItem(TOKEN_KEY);
      await AsyncStorage.removeItem(USER_KEY);
      set({
        user:            null,
        token:           null,
        isAuthenticated: false,
        isLoading:       false,
      });
    }
  },

  // ── Mise à jour du profil ───────────────────────────────────────────────────
  updateUser: async (data) => {
    const currentUser = get().user;
    if (!currentUser) return;

    const updatedUser = { ...currentUser, ...data };
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    set({ user: updatedUser });
  },

  // ── Restauration de session au démarrage ────────────────────────────────────
  restoreSession: async () => {
    set({ isLoading: true });
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      const raw   = await AsyncStorage.getItem(USER_KEY);

      if (token && raw) {
        const user: User = JSON.parse(raw);
        set({ user, token, isAuthenticated: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      await AsyncStorage.removeItem(TOKEN_KEY);
      await AsyncStorage.removeItem(USER_KEY);
      set({ isLoading: false });
    }
  },

  // ── Nettoyage des erreurs ───────────────────────────────────────────────────
  clearError: () => set({ error: null }),
}));

export default useAuthStore;