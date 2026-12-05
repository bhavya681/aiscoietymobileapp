import { useColorScheme } from "react-native";

import {
  cornerStyles,
  resolvePalette,
  shadow,
  spacing,
  type,
  type ColorScheme,
  type RadiusScale,
  type ThemeColors,
} from "@/constants/theme";
import { useThemeStore } from "@/store/theme-store";
import { useHydrated } from "@/hooks/use-hydrated";

export type AppTheme = {
  scheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: RadiusScale;
  type: typeof type;
  elevation: ReturnType<typeof shadow>;
};

export function useAppTheme(): AppTheme {
  const hydrated = useHydrated();
  const systemScheme = useColorScheme();
  const mode = useThemeStore((state) => state.mode);
  const accent = useThemeStore((state) => state.accent);
  const corners = useThemeStore((state) => state.corners);
  const scheme: ColorScheme =
    mode === "system" && hydrated
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : mode === "system"
      ? "light"
      : mode;

  return {
    scheme,
    isDark: scheme === "dark",
    colors: resolvePalette(scheme, accent),
    spacing,
    radius: cornerStyles[corners].radius,
    type,
    elevation: shadow(scheme),
  };
}
