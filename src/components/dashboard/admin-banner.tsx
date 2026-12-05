import { ChevronRight, Shield } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";

export function AdminBanner({ onPress }: { onPress: () => void }) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open the admin panel"
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.warningSoft,
            borderColor: colors.border,
            borderRadius: radius.md,
            padding: spacing.md,
          },
        ]}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: radius.sm,
            backgroundColor: colors.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Shield size={17} color={colors.warning} strokeWidth={2} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <AppText variant="label" weight="700">
            Administrator access
          </AppText>
          <AppText variant="micro" color={colors.mutedForeground}>
            Residents, maintenance records and society operations.
          </AppText>
        </View>
        <ChevronRight size={16} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
