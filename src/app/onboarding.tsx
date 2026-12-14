import { useState } from "react";
import { useRouter } from "expo-router";
import { Alert, Pressable, View } from "react-native";
import { Building2, LogOut } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { BrandLockup } from "@/components/common/brand-mark";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SegmentedControl } from "@/components/common/segmented-control";
import { FormSkeleton } from "@/components/common/skeleton";
import { JoinSocietyPicker, type JoinSocietySelection } from "@/components/society/join-society-picker";
import { ThemeSwitch } from "@/components/common/theme-switch";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import { submitRoleApplication } from "@/api/societies";
import { errorMessage } from "@/utils/errors";

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const createAndActivate = useAuthStore((s) => s.createAndActivateSociety);
  const joinAndActivate = useAuthStore((s) => s.joinAndActivateSociety);
  const signOut = useAuthStore((s) => s.signOut);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [joinSelection, setJoinSelection] = useState<JoinSocietySelection | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      if (mode === "create") {
        if (!name.trim()) {
          setError("Society name is required.");
          return;
        }
        const result = await createAndActivate({
          name: name.trim(),
          address: address.trim() || undefined,
        });
        if (result.inviteCode) {
          Alert.alert(
            "Society created",
            `Invite code: ${result.inviteCode}\nShare this with residents so they can join.`
          );
        }
      } else {
        if (!joinSelection) {
          setError("Find your society and choose how you want to join.");
          return;
        }
        if (joinSelection.requestedRole) {
          await submitRoleApplication({ inviteCode: inviteCode.trim().toUpperCase(), requestedRole: joinSelection.requestedRole, reason: joinSelection.reason, details: joinSelection.details });
          Alert.alert("Application submitted", "Your society administrator must approve this role before it becomes active.");
        } else if (joinSelection.flatId && joinSelection.relationship) {
          const result = await joinAndActivate({ inviteCode: inviteCode.trim().toUpperCase(), flatId: joinSelection.flatId, relationship: joinSelection.relationship });
          if (result.pendingApproval) Alert.alert("Request submitted", "Your society admin must approve your flat assignment before you can access this society.");
        } else {
          setError("Select a building, wing, flat and relationship.");
        }
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (!hydrated) {
    return (
      <ScrollScreen keyboard>
        <FormSkeleton fields={2} />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen keyboard>
      <View style={{ marginBottom: spacing.lg }}>
        <BrandLockup subtitle="Resident portal" size={36} />
      </View>

      <ScreenHeader
        eyebrow="Get started"
        title="Join your society"
        subtitle="Create a new society or join an existing one with an invite code."
        right={<ThemeSwitch compact />}
      />

      <View style={{ gap: spacing.md }}>
        {error ? (
          <AlertBanner
            tone="danger"
            message={error}
            onDismiss={() => setError(null)}
          />
        ) : null}

        <SegmentedControl
          options={[
            { key: "create" as const, label: "Create new" },
            { key: "join" as const, label: "Join existing" },
          ]}
          value={mode}
          onChange={setMode}
        />

        {mode === "create" ? (
          <Card style={{ gap: spacing.md }}>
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
          </Card>
        ) : (
          <JoinSocietyPicker inviteCode={inviteCode} onInviteCodeChange={setInviteCode} onSelectionChange={setJoinSelection} />
        )}

        <Button
          label={mode === "create" ? "Create society" : "Join society"}
          onPress={() => void submit()}
          loading={loading}
          disabled={loading}
        />

        {mode === "join" ? <Pressable onPress={() => router.push("/role-applications" as never)} style={{ alignItems: "center", paddingVertical: spacing.xs }}><AppText variant="caption" weight="700" color={colors.primary}>View my application status</AppText></Pressable> : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: spacing.sm }}
        >
          <LogOut size={14} color={colors.mutedForeground} />
          <AppText variant="caption" color={colors.mutedForeground}>
            Sign out
          </AppText>
        </Pressable>
      </View>
    </ScrollScreen>
  );
}
