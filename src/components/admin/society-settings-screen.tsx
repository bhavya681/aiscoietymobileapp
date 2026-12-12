import { Building2, Save } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { ListSkeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { useCurrentSociety, useUpdateCurrentSociety } from "@/features/admin/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import type { CurrentSociety } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, membershipRoleLabel } from "@/utils/format";

export function SocietySettingsScreen({ onBack }: { onBack: () => void }) {
  const { spacing } = useAppTheme();
  const societyQuery = useCurrentSociety();

  return (
    <Screen keyboard>
      <ScreenHeader padded showBack title="Society settings" subtitle="Update details used across bills and resident screens" onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.huge, gap: spacing.lg }}>
        {societyQuery.isLoading && !societyQuery.data ? (
          <ListSkeleton rows={3} />
        ) : societyQuery.isError ? (
          <Card><ErrorState message={errorMessage(societyQuery.error)} onRetry={() => void societyQuery.refetch()} /></Card>
        ) : societyQuery.data?.society ? (
          <SocietySettingsForm key={societyQuery.data.society._id} society={societyQuery.data.society} />
        ) : (
          <EmptyState icon={Building2} title="No active society" description="Select a society before editing its settings." />
        )}
      </ScrollView>
    </Screen>
  );
}

function SocietySettingsForm({ society }: { society: CurrentSociety }) {
  const { colors, spacing } = useAppTheme();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const updateMutation = useUpdateCurrentSociety();
  const [name, setName] = useState(society.name);
  const [address, setAddress] = useState(society.address ?? "");
  const [monthlyMaintenance, setMonthlyMaintenance] = useState(String(society.monthlyMaintenance ?? 0));
  const [notice, setNotice] = useState<string | null>(null);

  const save = async () => {
    const amount = Number(monthlyMaintenance);
    if (!name.trim()) {
      setNotice("Society name is required.");
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      setNotice("Enter a valid monthly maintenance amount.");
      return;
    }

    try {
      await updateMutation.mutateAsync({ name: name.trim(), address: address.trim(), monthlyMaintenance: amount });
      await refreshProfile();
      setNotice("Society details updated successfully.");
    } catch (error) {
      setNotice(errorMessage(error));
    }
  };

  return (
    <View style={{ gap: spacing.lg }}>
      {notice ? <AlertBanner tone={notice.includes("successfully") ? "success" : "danger"} message={notice} onDismiss={() => setNotice(null)} /> : null}
      <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft }}>
          <Building2 size={22} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <AppText variant="body" weight="700">{society.name}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>{society.slug}</AppText>
        </View>
        <Badge label={membershipRoleLabel(society.role)} tone="info" dot={false} />
      </Card>
      <Card style={{ gap: spacing.md }}>
        <TextField label="Society name" value={name} onChangeText={setName} maxLength={80} />
        <TextField label="Address" value={address} onChangeText={setAddress} maxLength={240} multiline numberOfLines={3} />
        <TextField label="Default monthly maintenance" value={monthlyMaintenance} onChangeText={setMonthlyMaintenance} keyboardType="decimal-pad" helper={`Current default: ${formatCurrency(society.monthlyMaintenance ?? 0)}`} />
        <Button label="Save changes" icon={Save} onPress={() => void save()} loading={updateMutation.isPending} />
      </Card>
      <Card style={{ gap: spacing.xs }}>
        <AppText variant="bodySmall" weight="700">Invite code</AppText>
        <AppText variant="title" weight="700" color={colors.primary}>{society.inviteCode || ""}</AppText>
        <AppText variant="caption" color={colors.mutedForeground}>Share this code with residents who need to join this society.</AppText>
      </Card>
    </View>
  );
}
