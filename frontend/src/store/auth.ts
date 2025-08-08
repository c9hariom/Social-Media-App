import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  isInitialized: boolean;
}

interface AuthActions {
  setUser: (user: User) => void;
  updateUser: (userData: Partial<User>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  login: (user: User) => void;
  logout: () => void;
  clearError: () => void;
  initializeAuth: () => Promise<void>;
  setInitialized: (initialized: boolean) => void;
}

type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      isInitialized: false,

      // Actions
      setUser: (user: User) =>
        set({
          user,
          isAuthenticated: true,
          error: null,
        }),

      updateUser: (userData: Partial<User>) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...userData } : null,
        })),

      setLoading: (isLoading: boolean) =>
        set({
          isLoading,
        }),

      setError: (error: string | null) =>
        set({
          error,
          isLoading: false,
        }),

      login: (user: User) =>
        set({
          user: { ...user, profile_picture: user.profile_picture || '' },
          isAuthenticated: true,
          error: null,
        }),

      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        }),

      clearError: () =>
        set({
          error: null,
        }),

      setInitialized: (isInitialized: boolean) =>
        set({
          isInitialized,
        }),

      initializeAuth: async () => {
        const state = get();
        
        // If user exists and is authenticated, refresh their data
        if (state.user && state.isAuthenticated) {
          try {
            // Import apiService dynamically to avoid circular dependencies
            const { apiService } = await import('../services/api');
            const userProfile = await apiService.getProfile();
            
            set({
              user: { ...userProfile, profile_picture: userProfile.profile_picture || '' },
              isAuthenticated: true,
              isInitialized: true,
            });
          } catch (error) {
            console.warn('Failed to refresh user data on initialization:', error);
            // If refresh fails, keep existing user data but mark as initialized
            set({
              isInitialized: true,
              user: state.user ? { ...state.user, profile_picture: state.user.profile_picture || '' } : null,
            });
          }
        } else {
          set({
            isInitialized: true,
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
