import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFS_KEY = "lms_preferences";

interface Preferences {
  notificationsEnabled: boolean;
  theme: "light" | "dark";
  hasSeenOnboarding: boolean;
}

interface PrefsState extends Preferences {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  update: (patch: Partial<Preferences>) => Promise<void>;
}

const defaults: Preferences = {
  notificationsEnabled: true,
  theme: "light",
  hasSeenOnboarding: false,
};

export const usePreferencesStore = create<PrefsState>((set, get) => ({
  ...defaults,
  hydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Preferences>;
        set({ ...defaults, ...parsed, hydrated: true });
      } else {
        set({ hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }
  },

  update: async (patch) => {
    const next = { ...get(), ...patch };
    set(patch);
    const { hydrated: _h, hydrate: _f1, update: _f2, ...persist } = next;
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(persist));
  },
}));
