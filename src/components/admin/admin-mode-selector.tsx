"use client";

import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { User, Building2, Crown } from "lucide-react-native";
import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { AdminMode } from "@/store/auth-store";

const getModeConfig = (colors: ReturnType<typeof useAppTheme>["colors"]) => ({
  resident: {
    label: "Resident",
    icon: User,
    color: colors.primary,
    bgColor: `${colors.primary}1A`,
    borderColor: `${colors.primary}33`,
  },
  society: {
    label: "Society Admin",
    icon: Building2,
    color: colors.warning || "#F59E0B",
    bgColor: `${(colors.warning || "#F59E0B")}1A`,
    borderColor: `${(colors.warning || "#F59E0B")}33`,
  },
  platform: {
    label: "Platform Admin",
    icon: Crown,
    color: colors.primary || "#8B5CF6",
    bgColor: `${(colors.primary || "#8B5CF6")}1A`,
    borderColor: `${(colors.primary || "#8B5CF6")}33`,
  },
} as const);

export const AdminModeSelector: React.FC<AdminModeSelectorProps> = ({
  currentMode,
  onChange,
  isSocietyAdmin,
  isPlatformAdmin,
}) => {
  const { colors, radius, spacing } = useAppTheme();
  const MODE_CONFIG = getModeConfig(colors);

  const availableModes = React.useMemo<AdminMode[]>(() => {
    const modes: AdminMode[] = ["resident"];
    if (isSocietyAdmin) modes.push("society");
    if (isPlatformAdmin) modes.push("platform");
    return modes;
  }, [isSocietyAdmin, isPlatformAdmin]);

  if (availableModes.length <= 1) {
    return null;
  }

  return (
    <View style={[styles.container, { gap: spacing.sm }]}>
      <AppText variant="label" color={colors.mutedForeground} style={{ letterSpacing: 0.6, textTransform: "uppercase" }}>
        Administration mode
      </AppText>
      <View style={[styles.track, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {availableModes.map((mode) => {
          const config = MODE_CONFIG[mode];
          const isSelected = currentMode === mode;
          const Icon = config.icon;

          return (
            <TouchableOpacity
              key={mode}
              style={[
                styles.segment,
                isSelected && {
                  backgroundColor: config.bgColor,
                  borderColor: config.color,
                },
              ]}
              onPress={() => onChange(mode)}
              activeOpacity={0.7}
            >
              <Icon
                size={16}
                color={isSelected ? config.color : colors.mutedForeground}
                strokeWidth={isSelected ? 2.5 : 2}
              />
              <AppText
                variant="caption"
                weight={isSelected ? "700" : "500"}
                color={isSelected ? config.color : colors.mutedForeground}
                style={styles.segmentLabel}
              >
                {config.label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

interface AdminModeSelectorProps {
  currentMode: AdminMode;
  onChange: (mode: AdminMode) => void;
  isSocietyAdmin: boolean;
  isPlatformAdmin: boolean;
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  track: {
    flexDirection: "row",
    alignItems: "center",
    padding: 4,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  segment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
  },
  segmentLabel: {
    fontSize: 13,
    lineHeight: 16,
  },
});
