import { useState } from "react";
import { Alert, View } from "react-native";
import { Crown, ShieldAlert } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { SkeletonList } from "@/components/common/skeleton";
import { useAdminTransferData, useTransferSocietyAdmin } from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";

export function AdminTransferScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing } = useAppTheme();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const query = useAdminTransferData();
  const transfer = useTransferSocietyAdmin();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const members = query.data?.eligibleMembers ?? [];

  const submit = () => {
    if (!selectedId) return;
    transfer.mutate({ toUserId: selectedId, reason: reason.trim() || undefined }, { onSuccess: async () => { setSelectedId(null); setReason(""); setNotice("Administration transferred. Your access is being refreshed."); await refreshProfile(); }, onError: (error) => setNotice(errorMessage(error)) });
  };

  return <ScrollScreen refreshing={query.isRefetching} onRefresh={() => query.refetch()} header={<ScreenHeader showBack title="Transfer admin" eyebrow="Society administration" subtitle="Move the single active admin role to another member." onBack={onBack} />}>
    {notice ? <AlertBanner message={notice} tone={notice.includes("transferred") ? "success" : "danger"} onDismiss={() => setNotice(null)} /> : null}
    <Card tone="primary" style={{ gap: spacing.sm }}><ShieldAlert size={22} color={colors.primary} /><AppText variant="body" weight="700">This action changes access immediately.</AppText><AppText variant="bodySmall" color={colors.mutedForeground}>You will lose society-admin privileges, the selected member will become the new admin, and only one active admin is allowed. This screen cannot undo the transfer.</AppText></Card>
    {query.isLoading ? <SkeletonList count={3} height={108} /> : query.isError ? <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} /> : members.length === 0 ? <Card><EmptyState icon={Crown} title="No eligible members" description="Add another active member before transferring administration." /></Card> : <View style={{ gap: spacing.sm }}>{members.map((member) => { const user = typeof member.userId === "object" ? member.userId : null; const id = user?._id ?? String(member.userId); return <Card key={id} style={{ gap: spacing.sm }}><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><View style={{ flex: 1 }}><AppText variant="body" weight="600">{user?.name ?? "Member"}</AppText><AppText variant="caption" color={colors.mutedForeground}>{user?.email ?? ""}{user?.phone ? ` · ${user.phone}` : ""}</AppText></View><Badge label={member.role === "owner" || member.role === "admin" ? "Admin" : "Member"} tone={member.role === "resident" ? "neutral" : "info"} /></View><Button label="Transfer administration" icon={Crown} size="sm" variant="outline" onPress={() => { setSelectedId(id); setReason(""); }} /></Card>; })}</View>}
    <Sheet visible={Boolean(selectedId)} onClose={() => !transfer.isPending && setSelectedId(null)} title="Confirm admin transfer" description="Review the impact before you continue."><AppText variant="bodySmall" color={colors.destructive}>Your current admin access will be removed. The selected member will become the only active society admin. This cannot be undone from this screen.</AppText><TextField label="Reason (optional)" value={reason} onChangeText={setReason} multiline placeholder="Why is the transfer needed?" />{transfer.isError ? <AlertBanner tone="danger" message={errorMessage(transfer.error)} /> : null}<Button label="Confirm transfer" icon={Crown} variant="destructive" loading={transfer.isPending} onPress={() => Alert.alert("Transfer administration?", "This will change society permissions immediately.", [{ text: "Cancel", style: "cancel" }, { text: "Transfer", style: "destructive", onPress: submit }])} /></Sheet>
  </ScrollScreen>;
}
