import { useState } from "react";
import { Alert, FlatList, View } from "react-native";
import { Check, UserRound, X } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { SkeletonList } from "@/components/common/skeleton";
import { useFlatAssociations, useReviewFlatAssociation } from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { FlatAssociation, SocietyFlat, SocietyMember } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatDate, titleCase } from "@/utils/format";

type PopulatedAssociation = FlatAssociation & { userId?: SocietyMember | string; flatId: SocietyFlat | string };

export function AssociationRequestsScreen({ onBack }: { onBack: () => void }) {
  const { spacing } = useAppTheme();
  const query = useFlatAssociations();
  const review = useReviewFlatAssociation();
  const [rejecting, setRejecting] = useState<PopulatedAssociation | null>(null);
  const [remarks, setRemarks] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const associations = (query.data ?? []) as PopulatedAssociation[];
  const pending = associations.filter((association) => association.status === "pending");

  const act = (association: PopulatedAssociation, action: "approve" | "reject", message?: string) => {
    review.mutate({ associationId: association._id, action, remarks: message }, { onSuccess: () => { setNotice(action === "approve" ? "Association approved." : "Association rejected."); setRejecting(null); setRemarks(""); }, onError: (error) => setNotice(errorMessage(error)) });
  };

  return <View style={{ flex: 1 }}>
    <ScreenHeader showBack title="Flat requests" eyebrow="Administration" subtitle={`${pending.length} request${pending.length === 1 ? "" : "s"} waiting for review.`} onBack={onBack} />
    {notice ? <View style={{ paddingHorizontal: spacing.xl }}><AlertBanner message={notice} tone={notice.includes("approved") || notice.includes("rejected") ? "success" : "danger"} onDismiss={() => setNotice(null)} /></View> : null}
    {query.isLoading ? <View style={{ padding: spacing.xl }}><SkeletonList count={4} height={118} /></View> : query.isError ? <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} /> : <FlatList data={associations} keyExtractor={(item) => item._id} contentContainerStyle={{ padding: spacing.xl, gap: spacing.md, paddingBottom: spacing.huge }} refreshing={query.isRefetching} onRefresh={() => query.refetch()} ListEmptyComponent={<EmptyState icon={UserRound} title="No assignment requests" description="Resident flat requests will appear here for review." />} renderItem={({ item }) => <RequestCard association={item} busy={review.isPending && review.variables?.associationId === item._id} onApprove={() => Alert.alert("Approve association?", "This resident will be able to use this flat for bills and payments.", [{ text: "Cancel", style: "cancel" }, { text: "Approve", onPress: () => act(item, "approve") }])} onReject={() => { setRemarks(""); setRejecting(item); }} />} />}
    <Sheet visible={Boolean(rejecting)} onClose={() => !review.isPending && setRejecting(null)} title="Reject request" description="Add a clear reason so the resident knows what to correct."><TextField label="Remarks (optional)" value={remarks} onChangeText={setRemarks} multiline placeholder="For example: please submit proof of occupancy." />{review.isError ? <AlertBanner tone="danger" message={errorMessage(review.error)} /> : null}<Button label="Reject association" icon={X} variant="destructive" loading={review.isPending} onPress={() => rejecting && act(rejecting, "reject", remarks.trim() || undefined)} /></Sheet>
  </View>;
}

function RequestCard({ association, busy, onApprove, onReject }: { association: PopulatedAssociation; busy: boolean; onApprove: () => void; onReject: () => void }) {
  const { colors, spacing } = useAppTheme();
  const user = typeof association.userId === "object" ? association.userId : null;
  const flat = typeof association.flatId === "object" ? association.flatId : null;
  return <Card style={{ gap: spacing.sm }}><View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}><UserRound size={18} color={colors.primary} /><View style={{ flex: 1, gap: 2 }}><AppText variant="body" weight="700">{user?.name ?? "Resident"}</AppText><AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>{user?.email ?? ""}{user?.phone ? ` · ${user.phone}` : ""}</AppText></View><Badge label={titleCase(association.status)} tone={association.status === "pending" ? "warning" : association.status === "approved" ? "success" : "danger"} /></View><View style={{ gap: 2 }}><AppText variant="bodySmall" weight="600">{flat ? `Flat ${flat.number} · ${flat.bhkType}` : "Flat"}</AppText><AppText variant="caption" color={colors.mutedForeground}>{titleCase(association.relationship)} · Requested {formatDate(association.requestedAt ?? association.createdAt)}</AppText></View>{association.remarks ? <AppText variant="caption" color={colors.destructive}>{association.remarks}</AppText> : null}{association.status === "pending" ? <View style={{ flexDirection: "row", gap: spacing.sm }}><Button label="Approve" icon={Check} size="sm" onPress={onApprove} loading={busy} disabled={busy} /><Button label="Reject" icon={X} size="sm" variant="outline" onPress={onReject} disabled={busy} /></View> : null}</Card>;
}
