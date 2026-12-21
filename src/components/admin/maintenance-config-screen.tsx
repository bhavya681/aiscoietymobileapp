import { useState } from "react";
import { View } from "react-native";
import { Calculator, Plus } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { SkeletonList } from "@/components/common/skeleton";
import { useCreateMaintenanceConfiguration, useMaintenanceConfigurations } from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { MaintenanceConfiguration } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, titleCase } from "@/utils/format";

const scopes: { key: MaintenanceConfiguration["scope"]; label: string }[] = [
  { key: "society", label: "Society" },
  { key: "building", label: "Building" },
  { key: "wing", label: "Wing" },
  { key: "flat", label: "Flat" },
];

export function MaintenanceConfigScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing } = useAppTheme();
  const query = useMaintenanceConfigurations();
  const create = useCreateMaintenanceConfiguration();
  const [visible, setVisible] = useState(false);
  const [scope, setScope] = useState<MaintenanceConfiguration["scope"]>("society");
  const [scopeId, setScopeId] = useState("");
  const [bhkType, setBhkType] = useState("2 BHK");
  const [amount, setAmount] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [notice, setNotice] = useState<string | null>(null);

  const save = () => {
    const amountPaise = Math.round(Number(amount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 0 || !bhkType.trim() || (scope !== "society" && !scopeId.trim())) return;
    create.mutate({ scope, scopeId: scope === "society" ? undefined : scopeId.trim(), bhkType: bhkType.trim(), amount: amountPaise / 100, effectiveFrom }, { onSuccess: () => { setNotice("Maintenance rate saved."); setVisible(false); setAmount(""); }, onError: (error) => setNotice(errorMessage(error)) });
  };

  return <ScrollScreen refreshing={query.isRefetching} onRefresh={() => query.refetch()} header={<ScreenHeader showBack title="Maintenance rates" eyebrow="Administration" subtitle="Set overrides without changing existing bills." onBack={onBack} right={<Button label="Add rate" icon={Plus} size="sm" fullWidth={false} onPress={() => setVisible(true)} />} />}>
    {notice ? <AlertBanner message={notice} tone={notice.includes("saved") ? "success" : "danger"} onDismiss={() => setNotice(null)} /> : null}
    <Card tone="primary" style={{ gap: spacing.sm }}><AppText variant="body" weight="700">Rate priority</AppText><AppText variant="bodySmall" color={colors.mutedForeground}>Flat → Wing → Building → Society. The most specific active rate wins for each BHK type.</AppText></Card>
    {query.isLoading ? <SkeletonList count={3} height={84} /> : query.isError ? <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} /> : query.data?.length === 0 ? <Card><EmptyState icon={Calculator} title="No rates configured" description="Start with a society-level BHK rate, then add overrides when needed." actionLabel="Add rate" onAction={() => setVisible(true)} /></Card> : <View style={{ gap: spacing.sm }}>{query.data?.map((config) => <RateCard key={config._id} config={config} />)}</View>}
    <Sheet visible={visible} onClose={() => !create.isPending && setVisible(false)} title="Add maintenance rate" description="Use scope IDs from Society structure for building, wing or flat overrides."><SegmentedControl options={scopes} value={scope} onChange={(next) => setScope(next)} /><TextField label="BHK type" value={bhkType} onChangeText={setBhkType} placeholder="2 BHK" /><TextField label="Monthly amount (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="2500" />{scope !== "society" ? <TextField label={`${titleCase(scope)} ID`} value={scopeId} onChangeText={setScopeId} autoCapitalize="none" placeholder="Paste the ID from structure" /> : null}<TextField label="Effective from (YYYY-MM-DD)" value={effectiveFrom} onChangeText={setEffectiveFrom} placeholder="2026-12-01" />{create.isError ? <AlertBanner tone="danger" message={errorMessage(create.error)} /> : null}<Button label="Save rate" loading={create.isPending} disabled={!amount.trim() || !bhkType.trim() || (scope !== "society" && !scopeId.trim())} onPress={save} /></Sheet>
  </ScrollScreen>;
}

function RateCard({ config }: { config: MaintenanceConfiguration }) {
  const { colors, spacing } = useAppTheme();
  return <Card style={{ gap: spacing.xs }}><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><AppText variant="body" weight="700">{config.bhkType}</AppText><Badge label={titleCase(config.scope)} tone={config.scope === "flat" ? "success" : "info"} /></View><AppText variant="title" weight="700">{formatCurrency(config.amountPaise / 100)}</AppText><AppText variant="caption" color={colors.mutedForeground}>Effective {formatDate(config.effectiveFrom)}{config.scopeId ? ` · ID ${config.scopeId}` : ""}</AppText></Card>;
}
