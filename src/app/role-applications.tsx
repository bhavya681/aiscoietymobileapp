import { useCallback, useEffect, useState } from "react";
import { ClipboardList, RefreshCw } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { getRoleApplications, type SocietyRoleApplication } from "@/api/societies";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SkeletonList } from "@/components/common/skeleton";
import { AlertBanner } from "@/components/common/alert-banner";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useRouter } from "expo-router";
import { errorMessage } from "@/utils/errors";

export default function RoleApplicationsPage() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const [rows, setRows] = useState<SocietyRoleApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { setLoading(true); try { setRows(await getRoleApplications(true)); setError(null); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
  return <ScrollScreen header={<ScreenHeader padded showBack title="My applications" subtitle="Society joining and role request status" onBack={() => router.back()} right={<Pressable onPress={() => void load()}><RefreshCw size={18} color={colors.foreground} /></Pressable>} />} refreshing={loading} onRefresh={() => void load()}>
    {error ? <AlertBanner tone="danger" message={error} /> : null}
    {loading ? <SkeletonList rows={3} /> : rows.length === 0 ? <EmptyState icon={ClipboardList} title="No applications yet" description="Your society joining or role requests will appear here." /> : <View style={{ gap: spacing.md }}>{rows.map((row) => <Card key={row._id} style={{ gap: spacing.xs, borderRadius: radius.lg }}><View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}><AppText variant="bodySmall" weight="700">{row.requestedRole.replaceAll("_", " ")}</AppText><Badge label={row.status.replace("_", " ")} tone={row.status === "approved" ? "success" : row.status === "rejected" ? "danger" : "warning"} dot={false} /></View>{row.reason ? <AppText variant="caption" color={colors.mutedForeground}>{row.reason}</AppText> : null}<AppText variant="micro" color={colors.mutedForeground}>{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : ""}</AppText></Card>)}</View>}
  </ScrollScreen>;
}
