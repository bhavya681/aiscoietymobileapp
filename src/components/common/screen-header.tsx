import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  compact?: boolean;
  padded?: boolean;
};

export function ScreenHeader({
  title,
  subtitle,
  eyebrow,
  showBack = false,
  onBack,
  right,
  compact = false,
  padded = false,
}: ScreenHeaderProps) {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();

  const backButton = showBack ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={() => {
        if (onBack) {
          onBack();
        } else if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/(tabs)");
        }
      }}
      hitSlop={10}
      style={({ pressed }) => [
        styles.backButton,
        {
          backgroundColor: colors.muted,
          borderColor: colors.border,
          borderRadius: radius.md,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <ChevronLeft size={18} color={colors.foreground} strokeWidth={2.3} />
    </Pressable>
  ) : null;

  const actions = right ? (
    <View style={{ flexShrink: 0, marginLeft: spacing.xs }}>{right}</View>
  ) : null;

  const titleBlock = (
    <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
      {eyebrow ? (
        <AppText
          variant="monoLabel"
          color={colors.mutedForeground}
          style={{ textTransform: "uppercase", fontSize: 9, lineHeight: 12 }}
        >
          {eyebrow}
        </AppText>
      ) : null}
      <AppText
        variant="heading"
        weight="700"
        numberOfLines={1}
        style={{ fontSize: compact ? 16 : 17, lineHeight: 22 }}
      >
        {title}
      </AppText>
    </View>
  );

  const subtitleBlock = subtitle ? (
    <AppText
      variant="bodySmall"
      color={colors.mutedForeground}
      numberOfLines={1}
      ellipsizeMode="tail"
      style={{
        fontSize: 11,
        lineHeight: 15,
        marginTop: 3,
        marginLeft: showBack ? 34 + spacing.sm : 0,
      }}
    >
      {subtitle}
    </AppText>
  ) : null;

  return (
    <View
      style={[
        styles.container,
        {
          paddingHorizontal: padded ? spacing.xl : 0,
          paddingTop: compact ? spacing.xs : spacing.sm,
          paddingBottom: spacing.sm,
        },
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        {backButton}
        {titleBlock}
        {actions}
      </View>
      {subtitleBlock}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  backButton: {
    width: 34,
    height: 34,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
});
