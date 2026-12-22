import { useMemo, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Check, FileText, RefreshCw } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { TextField } from "@/components/common/text-field";
import { SkeletonList } from "@/components/common/skeleton";
import { useGenerateFlatBills, useSocietyHierarchy } from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";
import { formatCurrency } from "@/utils/format";

function currentPeriod() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function FlatBillingScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const query = useSocietyHierarchy();
  const generate = useGenerateFlatBills();
  const [period, setPeriod] = useState(currentPeriod());
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<{ created: { flat: string; amountPaise: number }[]; skipped: string[] } | null>(null);
  const flats = useMemo(() => (query.data ?? []).flatMap((building) => building.wings.flatMap((wing) => wing.flats.filter((flat) => flat.active).map((flat) => ({ ...flat, buildingName: building.name, wingName: wing.name })))), [query.data]);
  const allSelected = flats.length > 0 && flats.every((flat) => selected.has(flat._id));
  const totalCreated = result?.created.reduce((total, item) => total + item.amountPaise, 0) ?? 0;

  const toggle = (id: string) => setSelected((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const generateBills = () => {
    if (selected.size === 0) return;
    Alert.alert("Generate flat bills?", `The backend will resolve the effective rate for ${selected.size} selected flat${selected.size === 1 ? "" : "s"}. Duplicate bills will be skipped.`, [{ text: "Cancel", style: "cancel" }, { text: "Generate", onPress: () => generate.mutate({ billingPeriod: period, dueDate, reason: reason.trim() || undefined, flatIds: Array.from(selected) }, { onSuccess: (response) => { setResult(response); setNotice(`${response.created.length} bill${response.created.length === 1 ? "" : "s"} generated.`); setSelected(new Set()); }, onError: (error) => setNotice(errorMessage(error)) }) }]);
  };

  return <ScrollScreen refreshing={query.isRefetching} onRefresh={() => query.refetch()} header={<ScreenHeader showBack title="Generate flat bills" eyebrow="Administration" subtitle="Select flats, then let the backend apply the correct maintenance rate." onBack={onBack} />}>
    <Card tone="primary" style={{ gap: spacing.sm }}><AppText variant="body" weight="700">Automatic monthly billing is enabled</AppText><AppText variant="bodySmall" color={colors.mutedForeground}>The backend creates pending maintenance bills for every approved flat at the start of each month. Use this screen only for an optional retry or backfill.</AppText></Card>
    {notice ? <AlertBanner message={notice} tone={notice.includes("generated") ? "success" : "danger"} onDismiss={() => setNotice(null)} /> : null}
    <Card style={{ gap: spacing.md }}><TextField label="Billing period (YYYY-MM)" value={period} onChangeText={setPeriod} placeholder="2026-12" /><TextField label="Due date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="2026-12-10" /><TextField label="Reason (optional)" value={reason} onChangeText={setReason} placeholder="Monthly maintenance" multiline /></Card>
    {query.isLoading ? <SkeletonList count={4} height={68} /> : query.isError ? <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} /> : flats.length === 0 ? <Card><EmptyState icon={FileText} title="No active flats" description="Add flats and approve their associations before generating flat-level bills." /></Card> : <View style={{ gap: spacing.sm }}><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><AppText variant="heading">Flats ({selected.size} selected)</AppText><Button label={allSelected ? "Clear" : "Select all"} size="sm" variant="outline" fullWidth={false} onPress={() => setSelected(allSelected ? new Set() : new Set(flats.map((flat) => flat._id)))} /></View>{flats.map((flat) => { const checked = selected.has(flat._id); return <Pressable key={flat._id} onPress={() => toggle(flat._id)} accessibilityRole="checkbox" accessibilityState={{ checked }} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 64, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: checked ? colors.primary : colors.border, backgroundColor: checked ? colors.primarySoft : colors.card }}><View style={{ width: 26, height: 26, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: checked ? colors.primary : colors.border, backgroundColor: checked ? colors.primary : colors.card }}>{checked ? <Check size={16} color={colors.primaryForeground} /> : null}</View><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="600">Flat {flat.number} · {flat.bhkType}</AppText><AppText variant="caption" color={colors.mutedForeground}>{flat.buildingName} · {flat.wingName}</AppText></View><Badge label={flat.status} tone={flat.status === "occupied" ? "success" : "neutral"} size="sm" /></Pressable>; })}<Button label={selected.size > 0 ? `Generate ${selected.size} bill${selected.size === 1 ? "" : "s"}` : "Select flats to generate"} icon={RefreshCw} loading={generate.isPending} disabled={selected.size === 0 || generate.isPending} onPress={generateBills} /></View>}
    {result ? <Card tone="primary" style={{ gap: spacing.sm }}><AppText variant="heading">Generation summary</AppText><AppText variant="bodySmall">Generated {result.created.length} · Skipped {result.skipped.length}</AppText><AppText variant="title" weight="700">{formatCurrency(totalCreated / 100)}</AppText>{result.skipped.length > 0 ? <AppText variant="caption" color={colors.warning}>Skipped: {result.skipped.join(", ")}</AppText> : null}</Card> : null}
  </ScrollScreen>;
}
