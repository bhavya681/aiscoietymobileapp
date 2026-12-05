import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Building2, KeyRound, LogOut } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { BrandLockup } from "@/components/common/brand-mark";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SegmentedControl } from "@/components/common/segmented-control";
import { FormSkeleton } from "@/components/common/skeleton";
import { ThemeSwitch } from "@/components/common/theme-switch";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";

export default function OnboardingScreen() {
  const { colors, spacing } = useAppTheme();
  const createAndActivate = useAuthStore((s) => s.createAndActivateSociety);
  const joinAndActivate = useAuthStore((s) => s.joinAndActivateSociety);
  const signOut = useAuthStore((s) => s.signOut);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [inviteCode, setInviteCode] = useState("");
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
        if (!inviteCode.trim()) {
          setError("Invite code is required.");
          return;
        }
        await joinAndActivate(inviteCode.trim().toUpperCase());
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
          <Card style={{ gap: spacing.md }}>
            <TextField
              label="Invite code"
              icon={KeyRound}
              value={inviteCode}
              onChangeText={(t) => setInviteCode(t.toUpperCase())}
              autoCapitalize="characters"
              placeholder="A1B2C3D4"
            />
            <AppText variant="caption" color={colors.mutedForeground}>
              Ask your society admin for the invite code.
            </AppText>
          </Card>
        )}

        <Button
          label={mode === "create" ? "Create society" : "Join society"}
          onPress={() => void submit()}
          loading={loading}
          disabled={loading}
        />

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
