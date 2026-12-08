import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useScreenSize } from "@/hooks/use-responsive";
import type { StatusTone } from "@/utils/format";

type BadgeProps = {
  label: string;
  tone?: StatusTone;
  size?: "sm" | "md";
  dot?: boolean;
};

export function Badge({ label, tone = "neutral", size = "sm", dot = true }: BadgeProps) {
  const { colors, radius } = useAppTheme();
  const { isSmall, isLarge } = useScreenSize();
  const palette = getBadgePalette(tone, colors);

  const horizontalPadding = size === "sm" ? (isSmall ? 6 : 8) : isLarge ? 12 : 10;
  const verticalPadding = size === "sm" ? (isSmall ? 2 : 3) : isLarge ? 6 : 5;
  const dotSize = size === "sm" ? (isSmall ? 4 : 5) : 6;

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: palette.background,
          borderRadius: radius.pill,
          paddingHorizontal: horizontalPadding,
          paddingVertical: verticalPadding,
          gap: dot ? 4 : 0,
        },
      ]}
    >
      {dot ? (
        <View
          style={{
            width: dotSize,
            height: dotSize,
            borderRadius: dotSize / 2,
            backgroundColor: palette.foreground,
          }}
        />
      ) : null}
      <AppText
        variant="micro"
        weight="600"
        style={{ color: palette.foreground, letterSpacing: 0.2 }}
      >
        {label}
      </AppText>
    </View>
  );
}

function getBadgePalette(
  tone: StatusTone,
  colors: ReturnType<typeof useAppTheme>["colors"]
) {
  switch (tone) {
    case "success":
      return { background: colors.successSoft, foreground: colors.success };
    case "warning":
      return { background: colors.warningSoft, foreground: colors.warning };
    case "danger":
      return { background: colors.destructiveSoft, foreground: colors.destructive };
    case "info":
      return { background: colors.primarySoft, foreground: colors.primary };
    case "neutral":
    default:
      return { background: colors.muted, foreground: colors.mutedForeground };
  }
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
  },
});
