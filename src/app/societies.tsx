import { useRouter } from "expo-router";
import {
  ArrowLeftRight,
  Building2,
  Check,
  KeyRound,
  Plus,
  RefreshCw,
} from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { JoinSocietyPicker, type JoinSocietySelection } from "@/components/society/join-society-picker";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ScrollScreen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { SocietiesSkeleton } from "@/components/common/skeleton";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import type { SocietySummary } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { membershipRoleLabel } from "@/utils/format";
import { submitRoleApplication } from "@/api/societies";

export default function SocietiesScreen() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hydrated);
  const switchActiveSociety = useAuthStore((state) => state.switchActiveSociety);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);

  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const societies = user?.societies ?? [];
  const activeId = user?.activeSocietyId ?? user?.activeSociety?._id ?? null;

  if (!hydrated || !user) {
    return (
      <ScrollScreen>
        <SocietiesSkeleton />
      </ScrollScreen>
    );
  }

  const switchTo = async (society: SocietySummary) => {
    if (society.status === "invited") {
      setError("This society is waiting for admin approval before it can be opened.");
      return;
    }
    if (society._id === activeId || busyId) {
      return;
    }

    setBusyId(society._id);
    setError(null);

    try {
      await switchActiveSociety(society._id);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScrollScreen>
      <ScreenHeader
        showBack
        eyebrow="Memberships"
        title="Your societies"
        subtitle="Switch context instantly. Maintenance, chat and the assistant follow the active society."
        onBack={() => router.back()}
      />

      {error ? (
        <View style={{ marginBottom: spacing.lg }}>
          <AlertBanner
            tone="danger"
            message={error}
            onDismiss={() => setError(null)}
          />
        </View>
      ) : null}

      <View style={{ gap: spacing.sm }}>
        {societies.map((society) => {
          const active = society._id === activeId;
          const pending = society.status === "invited";
          const busy = busyId === society._id;

          return (
            <Pressable
              key={society._id}
              accessibilityRole="button"
              accessibilityLabel={`${society.name}${
                active ? ", active society" : ", switch society"
              }`}
              disabled={busyId !== null || pending}
              onPress={() => void switchTo(society)}
              style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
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
                    width: 44,
                    height: 44,
                    borderRadius: radius.sm,
                    backgroundColor: active ? colors.primary : colors.primarySoft,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Building2
                    size={20}
                    color={active ? colors.primaryForeground : colors.primary}
                    strokeWidth={1.9}
                  />
                </View>

                <View style={{ flex: 1, gap: 3 }}>
                  <AppText variant="body" weight="600" numberOfLines={1}>
                    {society.name}
                  </AppText>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Badge
                      label={pending ? "Pending approval" : membershipRoleLabel(society.role)}
                      tone={pending ? "warning" : society.role === "resident" ? "neutral" : "info"}
                      dot={false}
                    />
                    {society.flat ? (
                      <AppText variant="micro" color={colors.mutedForeground}>
                        Flat {society.flat}
                      </AppText>
                    ) : null}
                  </View>
                </View>

                {pending ? (
                  <AppText variant="micro" color={colors.warning} weight="700">Waiting</AppText>
                ) : active ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      backgroundColor: colors.primarySoft,
                      borderRadius: radius.pill,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                    }}
                  >
                    <Check size={11} color={colors.primary} strokeWidth={3} />
                    <AppText variant="micro" weight="700" color={colors.primary}>
                      Active
                    </AppText>
                  </View>
                ) : (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <ArrowLeftRight
                      size={14}
                      color={colors.mutedForeground}
                      strokeWidth={2}
                    />
                    <AppText variant="micro" color={colors.mutedForeground}>
                      {busy ? "Switching…" : "Switch"}
                    </AppText>
                  </View>
                )}
              </Card>
            </Pressable>
          );
        })}

        {societies.length === 0 ? (
          <Card style={{ gap: spacing.xs, alignItems: "center", paddingVertical: spacing.xxl }}>
            <Building2 size={22} color={colors.mutedForeground} />
            <AppText variant="bodySmall" weight="600">
              No societies yet
            </AppText>
            <AppText variant="caption" color={colors.mutedForeground} align="center">
              Create your first society or join one with an invite code.
            </AppText>
          </Card>
        ) : null}
      </View>

      <SectionHeader
        title="Add a society"
        caption="Build a new community or join an existing one."
      />
      <Card style={{ gap: spacing.md }}>
        <AddAction
          icon={Plus}
          title="Create a society"
          description="You become the owner and get an invite code to share."
          onPress={() => setAdding(true)}
        />
        <AddAction
          icon={KeyRound}
          title="Join with invite code"
          description="Enter the code shared by your society administrator."
          onPress={() => setAdding(true)}
          last
        />
      </Card>

      <Pressable
        accessibilityRole="button"
        onPress={() => void refreshProfile()}
        style={({ pressed }) => [
          styles.refresh,
          {
            marginTop: spacing.xl,
            borderRadius: radius.md,
            borderColor: colors.border,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <RefreshCw size={14} color={colors.mutedForeground} />
        <AppText variant="label" weight="600" color={colors.mutedForeground}>
          Refresh memberships
        </AppText>
      </Pressable>

      <AddSocietySheet visible={adding} onClose={() => setAdding(false)} />
    </ScrollScreen>
  );
}

function AddAction({
  icon: Icon,
  title,
  description,
  onPress,
  last = false,
}: {
  icon: typeof Plus;
  title: string;
  description: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.addAction,
        {
          gap: spacing.md,
          paddingBottom: last ? 0 : spacing.md,
          borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: radius.sm,
          backgroundColor: colors.primarySoft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon size={17} color={colors.primary} strokeWidth={2} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodySmall" weight="600">
          {title}
        </AppText>
        <AppText variant="caption" color={colors.mutedForeground}>
          {description}
        </AppText>
      </View>
    </Pressable>
  );
}

function AddSocietySheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { spacing } = useAppTheme();
  const createAndActivate = useAuthStore((s) => s.createAndActivateSociety);
  const joinAndActivate = useAuthStore((s) => s.joinAndActivateSociety);

  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [joinSelection, setJoinSelection] = useState<JoinSocietySelection | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (loading) {
      return;
    }

    setError(null);
    onClose();
  };

  const submit = async () => {
    setError(null);

    if (mode === "create" && !name.trim()) {
      setError("Society name is required.");
      return;
    }

    if (mode === "join" && !inviteCode.trim()) {
      setError("Invite code is required.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "create") {
        const result = await createAndActivate({
          name: name.trim(),
          address: address.trim() || undefined,
        });

        setName("");
        setAddress("");
        onClose();

        if (result.inviteCode) {
          Alert.alert(
            "Society created",
            `Invite code: ${result.inviteCode}\nShare it with residents so they can join.`
          );
        }
      } else {
        if (!joinSelection) {
          setError("Find your society and select a building, wing, flat and relationship.");
          return;
        }
        if (joinSelection.requestedRole) {
          await submitRoleApplication({ inviteCode: inviteCode.trim().toUpperCase(), requestedRole: joinSelection.requestedRole, reason: joinSelection.reason, details: joinSelection.details });
          setInviteCode("");
          onClose();
          Alert.alert("Application submitted", "Your society administrator must approve this role before it becomes active.");
          return;
        }
        if (!joinSelection.flatId || !joinSelection.relationship) {
          setError("Select a flat and relationship before joining.");
          return;
        }
        const result = await joinAndActivate({ inviteCode: inviteCode.trim().toUpperCase(), flatId: joinSelection.flatId, relationship: joinSelection.relationship });
        setInviteCode("");
        onClose();
        if (result.pendingApproval) {
          Alert.alert("Request submitted", "Your society admin must approve your flat assignment before you can access this society.");
        }
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title="Add a society"
      description="The new society becomes active right away."
    >
      <SegmentedControl
        options={[
          { key: "create" as const, label: "Create new" },
          { key: "join" as const, label: "Join existing" },
        ]}
        value={mode}
        onChange={(next) => {
          setError(null);
          setMode(next);
        }}
      />

      {mode === "create" ? (
        <View style={{ gap: spacing.md }}>
          <TextField
            label="Society name"
            icon={Building2}
            value={name}
            onChangeText={setName}
            placeholder="Palm Grove Residency"
          />
          <TextField
            label="Address (optional)"
            icon={Building2}
            value={address}
            onChangeText={setAddress}
            placeholder="Bandra West, Mumbai"
          />
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <JoinSocietyPicker inviteCode={inviteCode} onInviteCodeChange={setInviteCode} onSelectionChange={setJoinSelection} />
        </View>
      )}

      {error ? <AlertBanner tone="danger" message={error} /> : null}

      <Button
        label={mode === "create" ? "Create society" : "Join society"}
        icon={mode === "create" ? Plus : KeyRound}
        onPress={() => void submit()}
        loading={loading}
        disabled={loading}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  addAction: {
    flexDirection: "row",
    alignItems: "center",
  },
  refresh: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
