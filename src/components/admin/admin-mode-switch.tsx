import { Building2, Grid, Home, LayoutDashboard, User } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";

export type AdminMode = "resident" | "society" | "platform";

type AdminModeSwitchProps = {
  currentMode: AdminMode;
  onChange: (mode: AdminMode) => void;
  isSocietyAdmin: boolean;
  isPlatformAdmin: boolean;
};

const MODE_OPTIONS: {
  mode: AdminMode;
  label: string;
  icon: any;
  description: string;
  requires: "none" | "society" | "platform";
}[] = [
  { mode: "resident", label: "My Account", icon: User, description: "View your bills & payments", requires: "none" },
  { mode: "society", label: "Society Admin", icon: Building2, description: "Manage this society", requires: "society" },
  { mode: "platform", label: "Platform Admin", icon: Grid, description: "Platform-wide operations", requires: "platform" },
];

export function AdminModeSwitch({
  currentMode,
  onChange,
  isSocietyAdmin,
  isPlatformAdmin,
}: AdminModeSwitchProps) {
  const { colors, spacing, radius } = useAppTheme();

  const availableOptions = MODE_OPTIONS.filter((option) => {
    if (option.requires === "platform") return isPlatformAdmin;
    if (option.requires === "society") return isSocietyAdmin;
    return true;
  });

  return (
    <View style={styles.container}>
      {availableOptions.map((option, index) => {
        const isActive = currentMode === option.mode;
        const isLast = index === availableOptions.length - 1;

        return (
          <Pressable
            key={option.mode}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(option.mode)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: isActive ? colors.primary : pressed ? colors.muted : colors.card,
                borderColor: isActive ? colors.primary : colors.border,
                borderTopRightRadius: isLast ? radius.md : 0,
                borderBottomRightRadius: isLast ? radius.md : 0,
                borderTopLeftRadius: index === 0 ? radius.md : 0,
                borderBottomLeftRadius: index === 0 ? radius.md : 0,
              },
            ]}
          >
            <View style={[{ backgroundColor: isActive ? colors.primarySoft : colors.muted }, styles.iconWrapper]}>
              <option.icon size={18} color={isActive ? colors.primary : colors.foreground} strokeWidth={2} />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="label" weight={isActive ? "700" : "500"} color={isActive ? colors.primary : colors.foreground}>
                {option.label}
              </AppText>
              <AppText variant="micro" color={isActive ? colors.primary : colors.mutedForeground}>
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
    backgroundColor: "transparent",
  },
  option: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 0,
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