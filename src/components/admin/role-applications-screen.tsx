import { useCallback, useEffect, useState } from "react";
import { Check, ClipboardList, RefreshCw, X } from "lucide-react-native";
import { Alert, Pressable, View } from "react-native";

import { getRoleApplications, reviewRoleApplication, type SocietyRoleApplication } from "@/api/societies";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SkeletonList } from "@/components/common/skeleton";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";

export function RoleApplicationsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [rows, setRows] = useState<SocietyRoleApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setRows(await getRoleApplications()); } catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);

  const review = (row: SocietyRoleApplication, action: "approve" | "reject") => {
    const run = async () => {
      setBusy(row._id);
      try { await reviewRoleApplication(row._id, action); await load(); }
      catch (e) { setError(errorMessage(e)); }
      finally { setBusy(null); }
    };
    if (action === "reject") Alert.alert("Reject application?", "The applicant will be notified.", [{ text: "Cancel", style: "cancel" }, { text: "Reject", style: "destructive", onPress: () => void run() }]);
    else void run();
  };

  return <ScrollScreen header={<ScreenHeader showBack title="Role applications" subtitle="Review society joining and role requests" onBack={onBack} right={<Pressable onPress={() => void load()} accessibilityLabel="Refresh applications"><RefreshCw size={18} color={colors.foreground} /></Pressable>} />} refreshing={loading} onRefresh={() => void load()}>
    {error ? <AlertBanner tone="danger" message={error} /> : null}
    {loading ? <SkeletonList rows={4} /> : rows.length === 0 ? <EmptyState icon={ClipboardList} title="No pending applications" description="New resident and role requests will appear here." /> : <View style={{ gap: spacing.md }}>{rows.map((row) => <Card key={row._id} style={{ gap: spacing.sm, borderRadius: radius.lg }}><View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">{row.applicant?.name ?? "Applicant"}</AppText><AppText variant="caption" color={colors.mutedForeground}>{row.applicant?.email ?? ""}</AppText></View><Badge label={row.status.replace("_", " ")} tone={row.status === "approved" ? "success" : row.status === "rejected" ? "danger" : "warning"} dot={false} /></View><AppText variant="caption" color={colors.primary} weight="700">{row.requestedRole.replaceAll("_", " ")}</AppText>{row.reason ? <AppText variant="caption" color={colors.mutedForeground}>{row.reason}</AppText> : null}{row.status === "pending" || row.status === "under_review" ? <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}><Pressable onPress={() => review(row, "reject")} disabled={busy === row._id} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}><X size={15} color={colors.foreground} /><AppText variant="caption" weight="700">Reject</AppText></Pressable><Pressable onPress={() => review(row, "approve")} disabled={busy === row._id} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.primary }}><Check size={15} color={colors.primaryForeground} /><AppText variant="caption" weight="700" color={colors.primaryForeground}>Approve</AppText></Pressable></View> : null}</Card>)}</View>}
  </ScrollScreen>;
}
