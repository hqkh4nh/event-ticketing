import { create } from 'zustand';

import { type AuthUser, logout } from '@/lib/api/auth';
import { tokenStorage } from '@/lib/auth/token-storage';
import { queryClient } from '@/lib/query/query-client';
import { useAssistantSession } from '@/stores/assistant-session';
import { userStorage } from '@/stores/user-storage';

export type AuthState = {
  token: string | null;
  user: AuthUser | null;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  signIn: (token: string, user: AuthUser) => Promise<void>;
  updateUser: (user: AuthUser) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoading: true,

  async hydrate() {
    try {
      const [token, user] = await Promise.all([
        tokenStorage.get(),
        userStorage.get(),
      ]);
      set({ token, user });
    } finally {
      set({ isLoading: false });
    }
  },

  async signIn(token, user) {
    useAssistantSession.getState().reset(user.id);
    queryClient.clear();
    await Promise.all([tokenStorage.set(token), userStorage.set(user)]);
    set({ token, user });
  },

  async updateUser(user) {
    await userStorage.set(user);
    set({ user });
  },

  async signOut() {
    useAssistantSession.getState().reset(null);
    try {
      await logout();
    } catch {
      // Local sign-out must remain available when the device is offline. The
      // server session will otherwise expire naturally with its JWT.
    }
    await Promise.all([tokenStorage.clear(), userStorage.clear()]);
    queryClient.clear();
    set({ token: null, user: null });
  },
}));
