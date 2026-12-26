import { useCallback, useEffect, useState } from "react";
import { Check, ClipboardList, Eye, RefreshCw, X } from "lucide-react-native";
import { Alert, Pressable, View } from "react-native";

import { getRoleApplications, reviewRoleApplication, type SocietyRoleApplication } from "@/api/societies";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SkeletonList } from "@/components/common/skeleton";
import { Sheet } from "@/components/common/sheet";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";
import { formatDateTime } from "@/utils/format";

type Filter = "pending" | "approved" | "rejected" | "all";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

function roleLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

function statusTone(status: SocietyRoleApplication["status"]) {
  if (status === "approved") return "success" as const;
  if (status === "rejected" || status === "revoked") return "danger" as const;
  return "warning" as const;
}

export function RoleApplicationsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<Filter>("pending");
  const [rows, setRows] = useState<SocietyRoleApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [details, setDetails] = useState<SocietyRoleApplication | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const status = filter === "all" ? undefined : filter;
      setRows(await getRoleApplications(false, status));
    } catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  }, [filter]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);

  const review = (row: SocietyRoleApplication, action: "approve" | "reject") => {
    const run = async () => {
      setBusy(row._id);
      try { await reviewRoleApplication(row._id, action); await load(); }
      catch (e) { setError(errorMessage(e)); }
      finally { setBusy(null); }
    };
    if (action === "reject") Alert.alert("Reject application?", "The applicant will be notified.", [{ text: "Cancel", style: "cancel" }, { text: "Reject", style: "destructive", onPress: () => void run() }]);
    else Alert.alert("Approve application?", `${row.applicant?.name ?? "This applicant"} will receive ${roleLabel(row.requestedRole)} access in this society.`, [{ text: "Cancel", style: "cancel" }, { text: "Approve", onPress: () => void run() }]);
  };

  return <ScrollScreen header={<ScreenHeader showBack title="Role requests" subtitle="Review access requests for this society" onBack={onBack} right={<Pressable onPress={() => void load()} accessibilityLabel="Refresh role requests"><RefreshCw size={18} color={colors.foreground} /></Pressable>} />} refreshing={loading} onRefresh={() => void load()}>
    {error ? <AlertBanner tone="danger" message={error} /> : null}
    <View style={{ flexDirection: "row", gap: spacing.xs, marginBottom: spacing.md }}>{FILTERS.map((item) => <Pressable key={item.key} onPress={() => setFilter(item.key)} style={{ flex: 1, minHeight: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: filter === item.key ? colors.primary : colors.muted }}><AppText variant="micro" weight="700" color={filter === item.key ? colors.primaryForeground : colors.mutedForeground}>{item.label}</AppText></Pressable>)}</View>
    {loading ? <SkeletonList rows={4} /> : rows.length === 0 ? <EmptyState icon={ClipboardList} title={filter === "pending" ? "No pending requests" : "No role requests"} description="New role applications will appear here." /> : <View style={{ gap: spacing.md }}>{rows.map((row) => <Card key={row._id} style={{ gap: spacing.sm, borderRadius: radius.lg }}><View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">{row.applicant?.name ?? "Applicant"}</AppText><AppText variant="caption" color={colors.mutedForeground}>{row.applicant?.email ?? row.contact ?? "No contact details"}</AppText></View><Badge label={roleLabel(row.requestedRole)} tone="info" dot={false} /></View><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}><View style={{ flex: 1, gap: 2 }}>{row.createdAt ? <AppText variant="micro" color={colors.mutedForeground}>{formatDateTime(row.createdAt)}</AppText> : null}{row.reason ? <AppText variant="caption" color={colors.mutedForeground} numberOfLines={2}>{row.reason}</AppText> : null}</View><Badge label={roleLabel(row.status)} tone={statusTone(row.status)} dot={false} /></View><View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}><Button label="Details" variant="outline" size="sm" icon={Eye} onPress={() => setDetails(row)} />{row.status === "pending" || row.status === "under_review" ? <><Button label="Reject" variant="ghost" size="sm" icon={X} onPress={() => review(row, "reject")} loading={busy === row._id} /><Button label="Approve" size="sm" icon={Check} onPress={() => review(row, "approve")} loading={busy === row._id} /></> : null}</View></Card>)}</View>}
    <Sheet visible={details !== null} onClose={() => setDetails(null)} title="Role request details" description={details ? `${roleLabel(details.requestedRole)} · ${details.society?.name ?? "This society"}` : undefined}>
      {details ? <View style={{ gap: spacing.md }}><View style={{ gap: 3 }}><AppText variant="caption" color={colors.mutedForeground}>Applicant</AppText><AppText variant="bodySmall" weight="700">{details.applicant?.name ?? "Applicant"}</AppText><AppText variant="caption" color={colors.mutedForeground}>{details.applicant?.email ?? details.contact ?? "No contact details"}</AppText>{details.applicant?._id ? <AppText variant="micro" color={colors.mutedForeground}>User ID: {details.applicant._id}</AppText> : null}</View><View style={{ gap: 3 }}><AppText variant="caption" color={colors.mutedForeground}>Application date</AppText><AppText variant="bodySmall">{details.createdAt ? formatDateTime(details.createdAt) : "Date unavailable"}</AppText></View><View style={{ gap: 3 }}><AppText variant="caption" color={colors.mutedForeground}>Reason</AppText><AppText variant="bodySmall">{details.reason || "No reason provided."}</AppText></View>{details.reviewReason ? <AlertBanner tone="info" message={`Review note: ${details.reviewReason}`} /> : null}</View> : null}
    </Sheet>
  </ScrollScreen>;
}
