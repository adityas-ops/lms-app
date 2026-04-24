import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  User,
} from "@/services/auth";
import { TOKEN_KEY } from "@/services/api";

const USER_CACHE_KEY = "lms_user_cache";
const LOCAL_AVATAR_KEY = "lms_local_avatar_uri";

async function readLocalAvatar(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LOCAL_AVATAR_KEY);
  } catch {
    return null;
  }
}

async function writeLocalAvatar(uri: string | null) {
  if (uri) await AsyncStorage.setItem(LOCAL_AVATAR_KEY, uri);
  else await AsyncStorage.removeItem(LOCAL_AVATAR_KEY);
}

function applyLocalAvatar(user: User | null, localUri: string | null): User | null {
  if (!user) return user;
  if (!localUri) return user;
  return { ...user, avatar: { url: localUri } };
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  hydrated: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (params: {
    username: string;
    email: string;
    password: string;
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  updateUser: (patch: Partial<User>) => Promise<void>;
  setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  loading: false,
  hydrated: false,
  error: null,

  setError: (error) => set({ error }),

  hydrate: async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      const cached = await SecureStore.getItemAsync(USER_CACHE_KEY);
      const cachedUser = cached ? (JSON.parse(cached) as User) : null;
      const localAvatar = await readLocalAvatar();

      if (!token) {
        set({ hydrated: true, user: null, token: null });
        return;
      }

      set({ token, user: applyLocalAvatar(cachedUser, localAvatar) });
      const res = await fetchCurrentUser();
      if (res.success && res.user) {
        const merged = applyLocalAvatar(res.user, localAvatar);
        set({ user: merged });
        await SecureStore.setItemAsync(USER_CACHE_KEY, JSON.stringify(res.user));
      } else if (res.error?.toLowerCase().includes("session")) {
        await SecureStore.deleteItemAsync(USER_CACHE_KEY);
        await writeLocalAvatar(null);
        set({ user: null, token: null });
      }
    } finally {
      set({ hydrated: true });
    }
  },

  login: async (username, password) => {
    set({ loading: true, error: null });
    const res = await loginUser(username, password);
    if (res.success && res.user) {
      await SecureStore.setItemAsync(USER_CACHE_KEY, JSON.stringify(res.user));
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      const localAvatar = await readLocalAvatar();
      set({
        user: applyLocalAvatar(res.user, localAvatar),
        token,
        loading: false,
      });
      return true;
    }
    set({ loading: false, error: res.error ?? "Login failed" });
    return false;
  },

  register: async ({ username, email, password }) => {
    set({ loading: true, error: null });
    const res = await registerUser({ username, email, password });
    if (res.success) {
      const loginRes = await loginUser(username, password);
      if (loginRes.success && loginRes.user) {
        await SecureStore.setItemAsync(
          USER_CACHE_KEY,
          JSON.stringify(loginRes.user),
        );
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        const localAvatar = await readLocalAvatar();
        set({
          user: applyLocalAvatar(loginRes.user, localAvatar),
          token,
          loading: false,
        });
        return true;
      }
    }
    set({ loading: false, error: res.error ?? "Registration failed" });
    return false;
  },

  logout: async () => {
    await logoutUser();
    await SecureStore.deleteItemAsync(USER_CACHE_KEY);
    await writeLocalAvatar(null);
    set({ user: null, token: null, error: null });
  },

  updateUser: async (patch) => {
    const current = get().user;
    if (!current) return;
    const merged = { ...current, ...patch };
    set({ user: merged });
    await SecureStore.setItemAsync(USER_CACHE_KEY, JSON.stringify(merged));

    if (patch.avatar !== undefined) {
      const uri =
        typeof patch.avatar === "string"
          ? patch.avatar
          : (patch.avatar?.url ?? null);
      await writeLocalAvatar(uri);
    }
  },
}));
