import { Building2, Grid, User } from "lucide-react-native";
import { Animated, Platform, Pressable, StyleSheet, View } from "react-native";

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
  requires: "none" | "society" | "platform";
}[] = [
  { mode: "resident", label: "My Account", icon: User, requires: "none" },
  { mode: "society", label: "Society workspace", icon: Building2, requires: "society" },
  { mode: "platform", label: "Platform Admin", icon: Grid, requires: "platform" },
];

export function AdminModeSwitch({
  currentMode,
  onChange,
  isSocietyAdmin,
  isPlatformAdmin,
}: AdminModeSwitchProps) {
  const { colors } = useAppTheme();

  const availableOptions = MODE_OPTIONS.filter((option) => {
    if (option.requires === "platform") return isPlatformAdmin;
    if (option.requires === "society") return isSocietyAdmin;
    return true;
  });

  const activeIndex = availableOptions.findIndex((opt) => opt.mode === currentMode);

  const translateX = new Animated.Value(activeIndex >= 0 ? activeIndex : 0);

  const segmentWidth = 100;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.activeSegment,
          {
            transform: [{ translateX: translateX.interpolate({
              inputRange: availableOptions.map((_, i) => i),
              outputRange: availableOptions.map((_, i) => i * segmentWidth),
            }) }],
            width: segmentWidth,
          },
        ]}
      />
      {availableOptions.map((option, index) => (
        <Pressable
          key={option.mode}
          accessibilityRole="button"
          accessibilityState={{ selected: currentMode === option.mode }}
          onPress={() => {
            Animated.timing(translateX, {
              toValue: index,
              duration: 150,
              useNativeDriver: Platform.OS !== "web",
            }).start();
            onChange(option.mode);
          }}
          style={({ pressed }) => [
            styles.segment,
            {
              opacity: pressed ? 0.7 : 1,
            },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
        >
          <View style={styles.iconWrapper}>
            <option.icon
              size={18}
              color={currentMode === option.mode ? colors.primary : colors.mutedForeground}
              strokeWidth={2.2}
            />
          </View>
          <AppText
            variant="label"
            weight={currentMode === option.mode ? "700" : "500"}
            color={currentMode === option.mode ? colors.primary : colors.foreground}
            style={styles.label}
          >
            {option.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    position: "relative",
  },
  activeSegment: {
    position: "absolute",
    top: 4,
    bottom: 4,
    left: 4,
    backgroundColor: "transparent",
    borderRadius: 999,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  segment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    zIndex: 1,
    minWidth: 100,
  },
  iconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    textAlign: "center",
  },
});
