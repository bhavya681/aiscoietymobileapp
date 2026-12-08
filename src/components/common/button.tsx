import * as Haptics from "expo-haptics";
import type { LucideIcon } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useScreenSize } from "@/hooks/use-responsive";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive";

type ButtonProps = Omit<PressableProps, "children" | "style"> & {
  label: string;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  iconPosition?: "left" | "right";
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconPosition = "left",
  loading = false,
  fullWidth = true,
  disabled,
  onPress,
  style,
  ...rest
}: ButtonProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { isSmall } = useScreenSize();
  const isDisabled = Boolean(disabled || loading);

  const palette = getPalette(variant, colors);

  const heights = { sm: 40, md: 48, lg: 54 };
  const fontSizes = { sm: 12, md: 14, lg: 16 };
  const horizontalPadding = { sm: spacing.md, md: spacing.lg, lg: spacing.xl };
  const iconSizes = { sm: 14, md: 16, lg: 18 };

  const height = isSmall ? heights[size] + 4 : heights[size];
  const fontSize = isSmall ? fontSizes[size] : fontSizes[size];
  const hPadding = horizontalPadding[size];
  const iconSize = iconSizes[size];

  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={(event) => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
          () => undefined
        );
        onPress?.(event);
      }}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: height,
          paddingHorizontal: hPadding,
          backgroundColor: palette.background,
          borderColor: palette.border,
          borderWidth: variant === "outline" ? StyleSheet.hairlineWidth : 0,
          borderRadius: radius.md,
          opacity: isDisabled ? 0.48 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
          alignSelf: fullWidth ? "stretch" : "flex-start",
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.foreground} />
      ) : (
        <View style={styles.content}>
          {Icon && iconPosition === "left" ? (
            <Icon size={iconSize} color={palette.foreground} strokeWidth={2.2} />
          ) : null}
          <AppText
            variant="label"
            weight="600"
            style={{ fontSize: fontSize, letterSpacing: 0.2 }}
            color={palette.foreground}
          >
            {label}
          </AppText>
          {Icon && iconPosition === "right" ? (
            <Icon size={iconSize} color={palette.foreground} strokeWidth={2.2} />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

function getPalette(
  variant: ButtonVariant,
  colors: ReturnType<typeof useAppTheme>["colors"]
) {
  switch (variant) {
    case "secondary":
      return {
        background: colors.secondary,
        foreground: colors.secondaryForeground,
        border: colors.border,
      };
    case "outline":
      return {
        background: "transparent",
        foreground: colors.primary,
        border: colors.primary,
      };
    case "ghost":
      return {
        background: "transparent",
        foreground: colors.primary,
        border: "transparent",
      };
    case "destructive":
      return {
        background: colors.destructive,
        foreground: colors.destructiveForeground,
        border: colors.destructive,
      };
    case "primary":
    default:
      return {
        background: colors.primary,
        foreground: colors.primaryForeground,
        border: colors.primary,
      };
  }
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
});