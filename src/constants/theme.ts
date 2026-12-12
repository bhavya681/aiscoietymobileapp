import { Platform } from "react-native";

/**
 * SocietyAI design tokens.
 *
 * The base palette follows the product's warm paper / ink / moss identity in
 * light mode and a deepnear-black green in dark mode. Accent palettes sit on
 * top of the base so residents can personalise the app without losing the
 * semantic colours (success, warning, danger) that carry meaning.
 */

export type ThemeMode = "system" | "light" | "dark";
export type ColorScheme = "light" | "dark";
export type AccentKey = "emerald" | "ocean" | "indigo" | "violet" | "amber" | "rose";
export type CornerStyle = "sharp" | "soft" | "round";

export type ThemeColors = {
  background: string;
  foreground: string;
  card: string;
  cardElevated: string;
  muted: string;
  mutedForeground: string;
  border: string;
  borderStrong: string;
  input: string;
  primary: string;
  primaryForeground: string;
  primarySoft: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveSoft: string;
  destructiveForeground: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  skeleton: string;
  inverse: string;
  inverseForeground: string;
  /** Two-stop brand gradient used by the logo and hero surfaces. */
  gradient: [string, string];
};

export const palettes: Record<ColorScheme, ThemeColors> = {
  light: {
    background: "#f4f3ee",
    foreground: "#151a17",
    card: "#ffffff",
    cardElevated: "#ffffff",
    muted: "#ecece5",
    mutedForeground: "#646e68",
    border: "#e2e3da",
    borderStrong: "#cfd3c8",
    input: "#d8dbd1",
    primary: "#1c6b50",
    primaryForeground: "#f7fbf9",
    primarySoft: "#e6efe9",
    secondary: "#ebece5",
    secondaryForeground: "#202721",
    accent: "#e6efe9",
    accentForeground: "#134e3b",
    destructive: "#bd443c",
    destructiveSoft: "#faecea",
    destructiveForeground: "#ffffff",
    success: "#0f7d58",
    successSoft: "#e5f3ed",
    warning: "#97621a",
    warningSoft: "#f9efe0",
    info: "#1c6b50",
    infoSoft: "#e6efe9",
    overlay: "rgba(16, 22, 19, 0.46)",
    skeleton: "#e6e7e0",
    inverse: "#111814",
    inverseForeground: "#f2f6f3",
    gradient: ["#2f9a72", "#14553e"],
  },
  dark: {
    background: "#0a0d0b",
    foreground: "#f1f5f2",
    card: "#121613",
    cardElevated: "#171c18",
    muted: "#191e1a",
    mutedForeground: "#98a39c",
    border: "#242b26",
    borderStrong: "#333b35",
    input: "#2d352f",
    primary: "#7cc9a5",
    primaryForeground: "#08130f",
    primarySoft: "#162a21",
    secondary: "#1a201b",
    secondaryForeground: "#eef3ef",
    accent: "#162a21",
    accentForeground: "#9fdec2",
    destructive: "#ef7a72",
    destructiveSoft: "#291614",
    destructiveForeground: "#1a0b0a",
    success: "#57cf95",
    successSoft: "#11251a",
    warning: "#f0b64b",
    warningSoft: "#281f10",
    info: "#7cc9a5",
    infoSoft: "#162a21",
    overlay: "rgba(0, 0, 0, 0.62)",
    skeleton: "#1d231f",
    inverse: "#f2f6f3",
    inverseForeground: "#111814",
    gradient: ["#9fe6c4", "#3f9d78"],
  },
};

type AccentColors = Pick<
  ThemeColors,
  | "primary"
  | "primaryForeground"
  | "primarySoft"
  | "accent"
  | "accentForeground"
  | "info"
  | "infoSoft"
  | "gradient"
>;

export const accentOptions: { key: AccentKey; label: string }[] = [
  { key: "emerald", label: "Emerald" },
  { key: "ocean", label: "Ocean" },
  { key: "indigo", label: "Indigo" },
  { key: "violet", label: "Violet" },
  { key: "amber", label: "Amber" },
  { key: "rose", label: "Rose" },
];

export const accents: Record<AccentKey, Record<ColorScheme, AccentColors>> = {
  emerald: {
    light: {
      primary: "#1c6b50",
      primaryForeground: "#f7fbf9",
      primarySoft: "#e6efe9",
      accent: "#e6efe9",
      accentForeground: "#134e3b",
      info: "#1c6b50",
      infoSoft: "#e6efe9",
      gradient: ["#2f9a72", "#14553e"],
    },
    dark: {
      primary: "#7cc9a5",
      primaryForeground: "#08130f",
      primarySoft: "#162a21",
      accent: "#162a21",
      accentForeground: "#9fdec2",
      info: "#7cc9a5",
      infoSoft: "#162a21",
      gradient: ["#9fe6c4", "#3f9d78"],
    },
  },
  ocean: {
    light: {
      primary: "#1c5fa8",
      primaryForeground: "#f6faff",
      primarySoft: "#e7eff9",
      accent: "#e7eff9",
      accentForeground: "#123f6b",
      info: "#1c5fa8",
      infoSoft: "#e7eff9",
      gradient: ["#3f8fd6", "#15467a"],
    },
    dark: {
      primary: "#83b8ef",
      primaryForeground: "#06131f",
      primarySoft: "#142333",
      accent: "#142333",
      accentForeground: "#aacdf4",
      info: "#83b8ef",
      infoSoft: "#142333",
      gradient: ["#a6d0f7", "#4480bf"],
    },
  },
  indigo: {
    light: {
      primary: "#5446c4",
      primaryForeground: "#f8f7ff",
      primarySoft: "#ecebfb",
      accent: "#ecebfb",
      accentForeground: "#3a2e9c",
      info: "#5446c4",
      infoSoft: "#ecebfb",
      gradient: ["#7b6fe0", "#3f339f"],
    },
    dark: {
      primary: "#aaa2f2",
      primaryForeground: "#0d0a24",
      primarySoft: "#1d1a33",
      accent: "#1d1a33",
      accentForeground: "#c8c3f8",
      info: "#aaa2f2",
      infoSoft: "#1d1a33",
      gradient: ["#c4bdf9", "#6d60cf"],
    },
  },
  violet: {
    light: {
      primary: "#8b3ec4",
      primaryForeground: "#fdf8ff",
      primarySoft: "#f3eafa",
      accent: "#f3eafa",
      accentForeground: "#62258f",
      info: "#8b3ec4",
      infoSoft: "#f3eafa",
      gradient: ["#ab63dd", "#6d2a9e"],
    },
    dark: {
      primary: "#cfa3f0",
      primaryForeground: "#170724",
      primarySoft: "#241733",
      accent: "#241733",
      accentForeground: "#e2c4f8",
      info: "#cfa3f0",
      infoSoft: "#241733",
      gradient: ["#e0c2f7", "#9358c4"],
    },
  },
  amber: {
    light: {
      primary: "#8f5c0f",
      primaryForeground: "#fffaf0",
      primarySoft: "#f9efdf",
      accent: "#f9efdf",
      accentForeground: "#6f4708",
      info: "#8f5c0f",
      infoSoft: "#f9efdf",
      gradient: ["#c98a2c", "#7c4f08"],
    },
    dark: {
      primary: "#f0c069",
      primaryForeground: "#1c1204",
      primarySoft: "#2a2113",
      accent: "#2a2113",
      accentForeground: "#f6d79c",
      info: "#f0c069",
      infoSoft: "#2a2113",
      gradient: ["#f7d493", "#bd8c34"],
    },
  },
  rose: {
    light: {
      primary: "#b04363",
      primaryForeground: "#fff7f9",
      primarySoft: "#fbeaf0",
      accent: "#fbeaf0",
      accentForeground: "#7f2744",
      info: "#b04363",
      infoSoft: "#fbeaf0",
      gradient: ["#d06884", "#8c2f4c"],
    },
    dark: {
      primary: "#f0a3b8",
      primaryForeground: "#240810",
      primarySoft: "#2b161d",
      accent: "#2b161d",
      accentForeground: "#f7c3d1",
      info: "#f0a3b8",
      infoSoft: "#2b161d",
      gradient: ["#f6bccd", "#c96a86"],
    },
  },
};

export function resolvePalette(scheme: ColorScheme, accent: AccentKey): ThemeColors {
  return { ...palettes[scheme], ...accents[accent][scheme] };
}

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export type RadiusScale = {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  pill: number;
};

const softRadius: RadiusScale = {
  xs: 5,
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  pill: 999,
};

export const radius: RadiusScale = softRadius;

export const cornerStyles: Record<
  CornerStyle,
  { label: string; description: string; radius: RadiusScale }
> = {
  sharp: {
    label: "Sharp",
    description: "Squared, precise corners",
    radius: { xs: 3, sm: 5, md: 7, lg: 9, xl: 12, pill: 999 },
  },
  soft: {
    label: "Soft",
    description: "Balanced, neutral corners",
    radius: softRadius,
  },
  round: {
    label: "Round",
    description: "Fully rounded corners",
    radius: { xs: 9, sm: 13, md: 16, lg: 21, xl: 26, pill: 999 },
  },
};

export const cornerOptions: { key: CornerStyle; label: string }[] = [
  { key: "sharp", label: "Sharp" },
  { key: "soft", label: "Soft" },
  { key: "round", label: "Round" },
];

export const fonts = {
  regular: Platform.select({ ios: "System", android: "sans-serif", default: "System" }),
  medium: Platform.select({
    ios: "System",
    android: "sans-serif-medium",
    default: "System",
  }),
  mono: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }),
} as const;

export const type = {
  display: { fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  title: { fontSize: 22, lineHeight: 28, letterSpacing: -0.5 },
  heading: { fontSize: 18, lineHeight: 23, letterSpacing: -0.25 },
  body: { fontSize: 14, lineHeight: 20, letterSpacing: -0.05 },
  bodySmall: { fontSize: 12, lineHeight: 17 },
  label: { fontSize: 11, lineHeight: 15, letterSpacing: 0.1 },
  caption: { fontSize: 10, lineHeight: 14 },
  micro: { fontSize: 9, lineHeight: 12, letterSpacing: 0.35 },
  monoLabel: {
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 1.05,
    fontFamily: fonts.mono,
  },
} as const;

/** Aligns financial figures so amounts don't jitter between screens. */
export const numeric = {
  fontVariant: ["tabular-nums"] as ("tabular-nums" | "small-caps" | "oldstyle-nums" | "lining-nums" | "proportional-nums")[],
};

export function shadow(scheme: ColorScheme) {
  return scheme === "dark"
    ? {
        shadowColor: "#000000",
        shadowOpacity: 0.4,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 10 },
        elevation: 8,
      }
    : {
        shadowColor: "#171b18",
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 3,
      };
}
