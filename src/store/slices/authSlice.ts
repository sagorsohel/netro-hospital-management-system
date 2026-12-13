import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type AppModule = 'hospital';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  branchName?: string;
  phone?: string;
  isActive?: boolean;
  isSuperAdmin?: boolean;
  /** pages this user can open (server decides) */
  permissions?: string[];
  /** the custom list saved for them (null = role defaults / full access) */
  customPermissions?: string[] | null;
  createdAt?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  user: UserProfile | null;
  activeModule: AppModule;
}

const savedAuth = (() => {
  try {
    const raw = localStorage.getItem('netro_auth_state');
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return null;
})();

const initialState: AuthState = savedAuth || {
  isAuthenticated: false,
  token: null,
  user: null,
  activeModule: 'hospital',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (
      state,
      action: PayloadAction<{ user: UserProfile; token: string }>
    ) => {
      state.isAuthenticated = true;
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.activeModule = 'hospital';

      try {
        localStorage.setItem('netro_auth_state', JSON.stringify(state));
        localStorage.setItem('token', action.payload.token);
      } catch {
        // ignore
      }
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.token = null;
      state.user = null;
      state.activeModule = 'hospital';
      try {
        localStorage.removeItem('netro_auth_state');
        localStorage.removeItem('token');
      } catch {
        // ignore
      }
    },
    /** fresh profile from /auth/me (pages may have changed since login) */
    userRefreshed: (state, action: PayloadAction<UserProfile>) => {
      if (!state.isAuthenticated) return;
      state.user = { ...state.user, ...action.payload };
      try {
        localStorage.setItem('netro_auth_state', JSON.stringify(state));
      } catch {
        // ignore
      }
    },
    setActiveModule: (state, action: PayloadAction<AppModule>) => {
      state.activeModule = action.payload;
      try {
        localStorage.setItem('netro_auth_state', JSON.stringify(state));
      } catch {
        // ignore
      }
    },
  },
});

export const { loginSuccess, logout, setActiveModule, userRefreshed } = authSlice.actions;
export default authSlice.reducer;
