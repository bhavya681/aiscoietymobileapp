import { useRouter } from "expo-router";
import {
  ArrowLeftRight,
  Building2,
  Check,
  ChevronDown,
  Settings2,
} from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { Sheet } from "@/components/common/sheet";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";
import { membershipRoleLabel } from "@/utils/format";

export function SocietySwitcher() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const switchActiveSociety = useAuthStore((s) => s.switchActiveSociety);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const societies = user?.societies ?? [];
  const activeId = user?.activeSocietyId ?? user?.activeSociety?._id ?? null;
  if (societies.length === 0) return null;

  const switchTo = async (id: string) => {
    if (id === activeId || busy) return;
    setBusy(id);
    setError(null);
    try {
      await switchActiveSociety(id);
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch society"
        onPress={() => setOpen(true)}
      >
        <Card
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            paddingVertical: spacing.sm + 2,
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: radius.sm,
              backgroundColor: colors.primarySoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Building2 size={17} color={colors.primary} strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="micro" color={colors.mutedForeground}>
              Active society
            </AppText>
            <AppText variant="bodySmall" weight="600" numberOfLines={1}>
              {user?.activeSociety?.name ?? "Select society"}
            </AppText>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: colors.muted,
              borderRadius: radius.pill,
              paddingHorizontal: 9,
              paddingVertical: 5,
            }}
          >
            <ArrowLeftRight size={12} color={colors.mutedForeground} strokeWidth={2.2} />
            <AppText variant="micro" weight="600" color={colors.mutedForeground}>
              Switch
            </AppText>
            <ChevronDown size={12} color={colors.mutedForeground} strokeWidth={2.4} />
          </View>
        </Card>
      </Pressable>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Switch society"
        description="Choose the active society. Data refreshes after switching."
      >
        <View style={{ gap: spacing.sm }}>
          {error ? (
            <AppText variant="caption" color={colors.destructive}>
              {error}
            </AppText>
          ) : null}
          {societies.map((s) => {
            const active = s._id === activeId;
            const switching = busy === s._id;

            return (
              <Pressable
                key={s._id}
                onPress={() => void switchTo(s._id)}
                accessibilityRole="button"
                disabled={busy !== null}
                style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
              >
                <Card
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.md,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: 1,
                  }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: radius.sm,
                      backgroundColor: active ? colors.primary : colors.primarySoft,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Building2
                      size={17}
                      color={active ? colors.primaryForeground : colors.primary}
                      strokeWidth={1.9}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="bodySmall" weight="600" numberOfLines={1}>
                      {s.name}
                    </AppText>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Badge
                        label={membershipRoleLabel(s.role)}
                        tone={s.role === "resident" ? "neutral" : "info"}
                        dot={false}
                      />
                      {s.flat ? (
                        <AppText variant="micro" color={colors.mutedForeground}>
                          Flat {s.flat}
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                  {switching ? (
                    <AppText variant="micro" color={colors.mutedForeground}>
                      Switching…
                    </AppText>
                  ) : active ? (
                    <Check size={17} color={colors.primary} strokeWidth={2.6} />
                  ) : null}
                </Card>
              </Pressable>
            );
          })}
        </View>

        <Button
          label="Manage societies"
          icon={Settings2}
          variant="outline"
          onPress={() => {
            setOpen(false);
            router.push("/societies");
          }}
        />
      </Sheet>
    </>
  );
}
