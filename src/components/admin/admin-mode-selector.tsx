import {
  Building2,
  Check,
  ChevronDown,
  Crown,
  ExternalLink,
  Home,
  User,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { Sheet } from "@/components/common/sheet";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { AdminMode } from "@/store/auth-store";
import type { ActiveSociety, SocietySummary } from "@/types/api";
import { membershipRoleLabel } from "@/utils/format";

type ModeConfig = {
  label: string;
  description: string;
  icon: typeof User;
};

const MODE_CONFIG: Record<AdminMode, ModeConfig> = {
  resident: {
    label: "Resident",
    description: "Pay bills, view receipts, chat with your society and manage your flats.",
    icon: User,
  },
  society: {
    label: "Society admin",
    description: "Manage members, flats, billing, maintenance rates, reports and operations.",
    icon: Building2,
  },
  platform: {
    label: "Platform admin",
    description: "Oversee societies, users, payments, audits, alerts and system health.",
    icon: Crown,
  },
};

export const AdminModeSelector: React.FC<AdminModeSelectorProps> = ({
  currentMode,
  onChange,
  isSocietyAdmin,
  isPlatformAdmin,
  activeSociety,
  societyCount = 0,
  onOpenSocieties,
}) => {
  const { colors, radius, spacing } = useAppTheme();
  const [open, setOpen] = useState(false);

  const availableModes = useMemo<AdminMode[]>(() => {
    const modes: AdminMode[] = ["resident"];
    if (isSocietyAdmin) modes.push("society");
    if (isPlatformAdmin) modes.push("platform");
    return modes;
  }, [isSocietyAdmin, isPlatformAdmin]);

  const selectedMode = availableModes.includes(currentMode) ? currentMode : "resident";
  const selected = MODE_CONFIG[selectedMode];
  const SelectedIcon = selected.icon;

  if (availableModes.length <= 1) return null;

  const choose = (mode: AdminMode) => {
    setOpen(false);
    if (mode !== selectedMode) onChange(mode);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Current workspace: ${selected.label}. Change workspace`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
      >
        <Card
          style={[
            styles.trigger,
            {
              borderColor: colors.primary + "42",
              backgroundColor: colors.primarySoft,
              padding: spacing.md,
              borderRadius: radius.lg,
            },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
            <SelectedIcon size={18} color={colors.primaryForeground} strokeWidth={2.2} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.titleRow}>
              <AppText variant="micro" color={colors.mutedForeground}>
                Current workspace
              </AppText>
              <Badge label={`${availableModes.length} available`} tone="neutral" dot={false} />
            </View>
            <AppText variant="body" weight="700" numberOfLines={1}>
              {selected.label}
            </AppText>
            <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
              {selectedMode === "platform"
                ? "All societies and platform controls"
                : activeSociety?.name ?? "Choose how you want to use the app"}
            </AppText>
          </View>
          <View style={[styles.changePill, { backgroundColor: colors.card, borderRadius: radius.pill }]}>
            <AppText variant="micro" weight="700" color={colors.primary}>
              Change
            </AppText>
            <ChevronDown size={14} color={colors.primary} strokeWidth={2.4} />
          </View>
        </Card>
      </Pressable>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Choose workspace"
        description="Select the workspace that matches what you want to do right now."
      >
        <View style={{ gap: spacing.sm }}>
          {availableModes.map((mode) => {
            const config = MODE_CONFIG[mode];
            const Icon = config.icon;
            const isSelected = selectedMode === mode;

            return (
              <Pressable
                key={mode}
                accessibilityRole="button"
                accessibilityLabel={`${config.label}${isSelected ? ", selected" : ", select workspace"}`}
                onPress={() => choose(mode)}
                style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
              >
                <Card
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.md,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderWidth: isSelected ? 1.5 : StyleSheet.hairlineWidth,
                    backgroundColor: isSelected ? colors.primarySoft : colors.card,
                  }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: radius.md,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isSelected ? colors.primary : colors.muted,
                    }}
                  >
                    <Icon
                      size={19}
                      color={isSelected ? colors.primaryForeground : colors.mutedForeground}
                      strokeWidth={2}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <AppText variant="body" weight="700">
                      {config.label}
                    </AppText>
                    <AppText variant="caption" color={colors.mutedForeground}>
                      {config.description}
                    </AppText>
                  </View>
                  {isSelected ? <Check size={20} color={colors.primary} strokeWidth={2.7} /> : null}
                </Card>
              </Pressable>
            );
          })}
        </View>

        {activeSociety && onOpenSocieties ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change active society"
            onPress={() => {
              setOpen(false);
              onOpenSocieties();
            }}
            style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          >
            <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: radius.sm,
                  backgroundColor: colors.muted,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Home size={17} color={colors.mutedForeground} strokeWidth={2} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodySmall" weight="700" numberOfLines={1}>
                  {activeSociety.name}
                </AppText>
                <AppText variant="caption" color={colors.mutedForeground}>
                  {societyCount > 1
                    ? `Active society · ${societyCount} memberships`
                    : `${membershipRoleLabel(activeSociety.role ?? "resident")} access`}
                </AppText>
              </View>
              <ExternalLink size={17} color={colors.mutedForeground} />
            </Card>
          </Pressable>
        ) : null}
      </Sheet>
    </>
  );
};

interface AdminModeSelectorProps {
  currentMode: AdminMode;
  onChange: (mode: AdminMode) => void;
  isSocietyAdmin: boolean;
  isPlatformAdmin: boolean;
  activeSociety?: ActiveSociety | SocietySummary | null;
  societyCount?: number;
  onOpenSocieties?: () => void;
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
});
