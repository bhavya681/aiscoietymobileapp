import { create } from "zustand";

import { STORAGE_KEYS } from "@/constants/config";
import type { AccentKey, CornerStyle, ThemeMode } from "@/constants/theme";
import { getStoredItem, setStoredItem } from "@/utils/storage";

type ThemeState = {
  mode: ThemeMode;
  accent: AccentKey;
  corners: CornerStyle;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: AccentKey) => void;
  setCorners: (corners: CornerStyle) => void;
  reset: () => void;
};

const ACCENTS: AccentKey[] = [
  "emerald",
  "ocean",
  "indigo",
  "violet",
  "amber",
  "rose",
];

function isThemeMode(value: string | null): value is ThemeMode {
  return value === "system" || value === "light" || value === "dark";
}

function isAccent(value: string | null): value is AccentKey {
  return ACCENTS.includes(value as AccentKey);
}

function isCornerStyle(value: string | null): value is CornerStyle {
  return value === "sharp" || value === "soft" || value === "round";
}

let hydrating = false;

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: "system",
  accent: "emerald",
  corners: "soft",
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated || hydrating) {
      return;
    }

    hydrating = true;

    const [storedMode, storedAccent, storedCorners] = await Promise.all([
      getStoredItem(STORAGE_KEYS.theme),
      getStoredItem(STORAGE_KEYS.accent),
      getStoredItem(STORAGE_KEYS.corners),
    ]);

    set({
      mode: isThemeMode(storedMode) ? storedMode : "system",
      accent: isAccent(storedAccent) ? storedAccent : "emerald",
      corners: isCornerStyle(storedCorners) ? storedCorners : "soft",
      hydrated: true,
    });
  },

  setMode: (mode) => {
    set({ mode });
    void setStoredItem(STORAGE_KEYS.theme, mode);
  },

  setAccent: (accent) => {
    set({ accent });
    void setStoredItem(STORAGE_KEYS.accent, accent);
  },

  setCorners: (corners) => {
    set({ corners });
    void setStoredItem(STORAGE_KEYS.corners, corners);
  },

  reset: () => {
    set({ mode: "system", accent: "emerald", corners: "soft" });
    void setStoredItem(STORAGE_KEYS.theme, "system");
    void setStoredItem(STORAGE_KEYS.accent, "emerald");
    void setStoredItem(STORAGE_KEYS.corners, "soft");
  },
}));
