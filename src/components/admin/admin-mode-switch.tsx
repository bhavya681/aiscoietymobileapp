import { Building2, Grid } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";

export type AdminMode = "society" | "platform";

type AdminModeSwitchProps = {
  currentMode: AdminMode;
  onChange: (mode: AdminMode) => void;
  isPlatformAdmin: boolean;
};

const MODE_OPTIONS: { mode: AdminMode; label: string; icon: any; description: string }[] = [
  { mode: "society", label: "Society Admin", icon: Building2, description: "Manage this society" },
  { mode: "platform", label: "Platform Admin", icon: Grid, description: "Platform-wide operations" },
];

export function AdminModeSwitch({ currentMode, onChange, isPlatformAdmin }: AdminModeSwitchProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      {MODE_OPTIONS.map((option) => {
        const isActive = currentMode === option.mode;
        const disabled = option.mode === "platform" && !isPlatformAdmin;

        return (
          <Pressable
            key={option.mode}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive, disabled }}
            onPress={() => !disabled && onChange(option.mode)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: isActive ? colors.primary : pressed ? colors.muted : colors.card,
                borderColor: isActive ? colors.primary : colors.border,
                opacity: disabled ? 0.5 : 1,
              },
            ]}
            disabled={disabled}
          >
            <View style={[{ backgroundColor: isActive ? colors.primarySoft : colors.muted }, styles.iconWrapper]}>
              <option.icon size={18} color={isActive ? colors.primary : disabled ? colors.mutedForeground : colors.foreground} strokeWidth={2} />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="label" weight={isActive ? "700" : "500"} color={isActive ? colors.primary : disabled ? colors.mutedForeground : colors.foreground}>
                {option.label}
              </AppText>
              <AppText variant="micro" color={isActive ? colors.primary : disabled ? colors.mutedForeground : colors.mutedForeground}>
                {option.description}
              </AppText>
            </View>
            {isActive && <View style={styles.activeIndicator} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "transparent",
  },
  option: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  activeIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "currentColor",
  },
});