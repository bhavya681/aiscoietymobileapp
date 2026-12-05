import * as Haptics from "expo-haptics";
import { Moon, Sun } from "lucide-react-native";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";

import { useAppTheme } from "@/hooks/use-app-theme";
import { useThemeStore } from "@/store/theme-store";

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { colors, isDark, radius } = useAppTheme();
  const setMode = useThemeStore((state) => state.setMode);

  const width = compact ? 52 : 62;
  const height = compact ? 30 : 34;
  const thumb = height - 6;

  const toggle = () => {
    void Haptics.selectionAsync().catch(() => undefined);
    setMode(isDark ? "light" : "dark");
  };

  const thumbStyle = useAnimatedStyle(
    () => ({
      transform: [
        {
          translateX: withTiming(isDark ? width - thumb - 3 : 3, {
            duration: 180,
          }),
        },
      ],
    }),
    [isDark, width, thumb]
  );

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      accessibilityLabel="Dark mode"
      accessibilityHint={
        isDark ? "Turn off dark mode" : "Turn on dark mode"
      }
      onPress={toggle}
      hitSlop={6}
    >
      <View
        style={{
          width,
          height,
          borderRadius: radius.pill,
          backgroundColor: isDark ? colors.primary : colors.muted,
          borderWidth: 1,
          borderColor: isDark ? colors.primary : colors.border,
          justifyContent: "center",
        }}
      >
        <Animated.View
          style={[
            {
              width: thumb,
              height: thumb,
              borderRadius: radius.pill,
              backgroundColor: isDark ? colors.primaryForeground : colors.card,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: isDark ? "#000000" : colors.foreground,
              shadowOpacity: isDark ? 0.25 : 0.12,
              shadowRadius: 3,
              shadowOffset: { width: 0, height: 1 },
              elevation: 2,
            },
            thumbStyle,
          ]}
        >
          {isDark ? (
            <Moon size={compact ? 13 : 15} color={colors.primary} strokeWidth={2.2} />
          ) : (
            <Sun size={compact ? 13 : 15} color={colors.warning} strokeWidth={2.2} />
          )}
        </Animated.View>
      </View>
    </Pressable>
  );
}
