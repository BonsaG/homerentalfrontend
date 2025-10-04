import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api, { handleApiError } from '../lib/axios';

export type UserRole = 'admin' | 'tenant' | 'landlord';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string;
  emailNotifications?: boolean;
  smsNotifications?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ProfileUpdateData {
  firstName?: string;
  lastName?: string;
  phone?: string;
  emailNotifications?: boolean;
  smsNotifications?: boolean;
}

interface AuthResponse {
  status: string;
  token: string;
  data: {
    user: User;
  };
}

interface MeResponse {
  status: string;
  data: {
    user: User;
  };
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  login: (data: LoginData) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
  updateProfile: (data: ProfileUpdateData) => Promise<User>;
  refreshToken: () => Promise<void>;
}

// Helper function to set auth token
const setAuthToken = (token: string | null) => {
  console.log('Setting auth token:', token ? 'Token present' : 'No token');
  if (token) {
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }
};

// Helper function to get stored token
const getStoredToken = () => {
  return localStorage.getItem('token');
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: getStoredToken(),
      isAuthenticated: false,
      loading: true,
      error: null,

      login: async (data: LoginData) => {
        try {
          console.log('Auth store: Starting login process with data:', { email: data.email });
          set({ loading: true, error: null });
          const response = await api.post<AuthResponse>('/auth/login', data);
          console.log('Auth store: Login response:', response.data);
          const { token, data: { user } } = response.data;
          
          console.log('Auth store: User data from response:', user);
          console.log('Auth store: User firstName:', user.firstName);
          console.log('Auth store: User lastName:', user.lastName);
          
          setAuthToken(token);
          console.log('Auth store: Token set, updating state');
          set({
            user,
            token,
            isAuthenticated: true,
            loading: false,
            error: null,
          });
          
          const state = get();
          console.log('Auth store: State after update:', {
            user: state.user,
            isAuthenticated: state.isAuthenticated,
            token: state.token ? 'Token present' : 'No token'
          });
          
          return user;
        } catch (error) {
          console.error('Auth store: Login error:', error);
          const errorMessage = handleApiError(error);
          set({
            error: errorMessage,
            loading: false,
            isAuthenticated: false,
            user: null,
            token: null,
          });
          setAuthToken(null);
          throw new Error(errorMessage);
        }
      },

      register: async (data: RegisterData) => {
        try {
          set({ loading: true, error: null });
          const response = await api.post<AuthResponse>('/auth/register', data);
          const { token, data: { user } } = response.data;
          
          setAuthToken(token);
          set({
            user,
            token,
            isAuthenticated: true,
            loading: false,
            error: null,
          });
          
          return user;
        } catch (error) {
          const errorMessage = handleApiError(error);
          set({
            error: errorMessage,
            loading: false,
            isAuthenticated: false,
            user: null,
            token: null,
          });
          setAuthToken(null);
          throw new Error(errorMessage);
        }
      },

      checkAuth: async () => {
        try {
          console.log('Auth store: Starting checkAuth');
          const token = getStoredToken();
          console.log('Auth store: Stored token:', token ? 'Present' : 'Not found');
          
          if (!token) {
            console.log('Auth store: No token found, setting unauthenticated state');
            set({ loading: false, isAuthenticated: false, user: null, token: null });
            return;
          }

          setAuthToken(token);
          console.log('Auth store: Token set, fetching user data');
          const response = await api.get<MeResponse>('/auth/me');
          console.log('Auth store: /auth/me response:', response.data);
          
          const { data: { user } } = response.data;
          console.log('Auth store: User data from /auth/me:', user);
          
          if (!user) {
            throw new Error('No user data received');
          }

          set({
            user,
            token,
            isAuthenticated: true,
            loading: false,
            error: null,
          });
          
          const state = get();
          console.log('Auth store: State after checkAuth:', {
            user: state.user,
            isAuthenticated: state.isAuthenticated,
            token: state.token ? 'Token present' : 'No token'
          });
        } catch (error) {
          console.error('Auth store: checkAuth error:', error);
          setAuthToken(null);
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            loading: false,
            error: handleApiError(error),
          });
          throw error;
        }
      },

      refreshToken: async () => {
        try {
          const response = await api.post<AuthResponse>('/auth/refresh-token');
          const { token } = response.data;
          setAuthToken(token);
          set({ token });
        } catch (error) {
          setAuthToken(null);
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            loading: false,
            error: handleApiError(error),
          });
          throw error;
        }
      },

      updateProfile: async (data: ProfileUpdateData) => {
        try {
          set({ loading: true, error: null });
          const response = await api.patch<AuthResponse>('/auth/profile', data);
          const { user } = response.data.data;
          
          set({
            user,
            loading: false,
            error: null,
          });
          
          return user;
        } catch (error) {
          const errorMessage = handleApiError(error);
          set({
            error: errorMessage,
            loading: false,
          });
          throw new Error(errorMessage);
        }
      },

      logout: () => {
        setAuthToken(null);
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          loading: false,
          error: null,
        });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          try {
            const { state } = JSON.parse(str);
            return {
              state: {
                ...state,
                loading: false,
                error: null
              }
            };
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          localStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: (name) => {
          localStorage.removeItem(name);
        }
      },
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Initialize auth state
const initializeAuth = async () => {
  console.log('Auth store: Initializing auth state');
  const token = getStoredToken();
  console.log('Auth store: Initial token:', token ? 'Present' : 'Not found');
  
  if (token) {
    setAuthToken(token);
    try {
      await useAuthStore.getState().checkAuth();
    } catch (error) {
      console.error('Auth store: Initialization error:', error);
      setAuthToken(null);
      useAuthStore.setState({
        loading: false,
        isAuthenticated: false,
        user: null,
        token: null,
      });
    }
  } else {
    useAuthStore.setState({ loading: false, isAuthenticated: false, token: null });
  }
};

// Call initializeAuth when the store is created
initializeAuth();