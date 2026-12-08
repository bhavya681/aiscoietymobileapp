import { Calculator, Settings, History, FileText, UserMinus, RefreshCw, AlertTriangle, CheckCircle2 } from "lucide-react-native";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { useState } from "react";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import {
  useCalculateInterest,
  useCreateInterestConfig,
  useInterestConfigs,
  useInterestHistory,
  useReverseInterest,
  useWaiveInterest,
} from "@/features/billing/queries";
import { previewInterest } from "@/api/billing";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import type { InterestConfig, InterestPreview } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, formatPercent } from "@/utils/format";

const TABS: { key: string; label: string }[] = [
  { key: "config", label: "Configuration" },
  { key: "preview", label: "Preview" },
  { key: "calculate", label: "Calculate" },
  { key: "history", label: "History" },
  { key: "waiver", label: "Waiver" },
  { key: "reversal", label: "Reversal" },
];

export function InterestManagementScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const [activeTab, setActiveTab] = useState<string>("config");

  const configsQuery = useInterestConfigs();
  const createConfigMutation = useCreateInterestConfig();
  const historyQuery = useInterestHistory();
  const calculateMutation = useCalculateInterest();
  const waiveMutation = useWaiveInterest();
  const reverseMutation = useReverseInterest();

  const [configForm, setConfigForm] = useState({
    annualRatePercent: "",
    effectiveFrom: new Date().toISOString().split("T")[0],
    effectiveTo: "",
    gracePeriodDays: 0,
    dayCountConvention: "actual/365" as const,
    roundingPolicy: "round" as const,
    description: "",
    reason: "",
  });
  const [showConfigForm, setShowConfigForm] = useState(false);

  const [previewBillId, setPreviewBillId] = useState("");
  const [previewAsOfDate, setPreviewAsOfDate] = useState(new Date().toISOString().split("T")[0]);
  const [previewResult, setPreviewResult] = useState<InterestPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [calcBillId, setCalcBillId] = useState("");
  const [calcAsOfDate, setCalcAsOfDate] = useState(new Date().toISOString().split("T")[0]);
  const [calcReason, setCalcReason] = useState("");
  const [calcResult, setCalcResult] = useState<any>(null);

  const [waiveBillId, setWaiveBillId] = useState("");
  const [waiveAmount, setWaiveAmount] = useState("");
  const [waiveReason, setWaiveReason] = useState("");
  const [waiveCalcId, setWaiveCalcId] = useState("");

  const [reverseAllocId, setReverseAllocId] = useState("");
  const [reverseReason, setReverseReason] = useState("");

  const [notice, setNotice] = useState<string | null>(null);

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Interest Management" subtitle="Configure and apply interest" onBack={onBack} />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={Settings}
            title="Society admin access only"
            description="This area is limited to the owner or admins of the active society."
            actionLabel="Go back"
            onAction={onBack}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader showBack title="Interest Management" subtitle="Principal-only interest calculation" onBack={onBack} />
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.huge, gap: spacing.lg }}>

        {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}

        <SegmentedControl options={TABS} value={activeTab} onChange={setActiveTab} />

        {activeTab === "config" && (
          <ConfigTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            configsQuery={configsQuery}
            createConfigMutation={createConfigMutation}
            configForm={configForm}
            setConfigForm={setConfigForm}
            showConfigForm={showConfigForm}
            setShowConfigForm={setShowConfigForm}
            setNotice={setNotice}
          />
        )}

        {activeTab === "preview" && (
          <PreviewTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            previewBillId={previewBillId}
            setPreviewBillId={setPreviewBillId}
            previewAsOfDate={previewAsOfDate}
            setPreviewAsOfDate={setPreviewAsOfDate}
            previewResult={previewResult}
            previewLoading={previewLoading}
            setPreviewLoading={setPreviewLoading}
            setPreviewResult={setPreviewResult}
            setNotice={setNotice}
          />
        )}

        {activeTab === "calculate" && (
          <CalculateTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            calcBillId={calcBillId}
            setCalcBillId={setCalcBillId}
            calcAsOfDate={calcAsOfDate}
            setCalcAsOfDate={setCalcAsOfDate}
            calcReason={calcReason}
            setCalcReason={setCalcReason}
            calcResult={calcResult}
            setCalcResult={setCalcResult}
            calculateMutation={calculateMutation}
            setNotice={setNotice}
            historyRefetch={() => void historyQuery.refetch()}
          />
        )}

        {activeTab === "history" && (
          <HistoryTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            historyQuery={historyQuery}
          />
        )}

        {activeTab === "waiver" && (
          <WaiverTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            waiveBillId={waiveBillId}
            setWaiveBillId={setWaiveBillId}
            waiveAmount={waiveAmount}
            setWaiveAmount={setWaiveAmount}
            waiveReason={waiveReason}
            setWaiveReason={setWaiveReason}
            waiveCalcId={waiveCalcId}
            setWaiveCalcId={setWaiveCalcId}
            waiveMutation={waiveMutation}
            setNotice={setNotice}
            historyRefetch={() => void historyQuery.refetch()}
          />
        )}

        {activeTab === "reversal" && (
          <ReversalTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            reverseAllocId={reverseAllocId}
            setReverseAllocId={setReverseAllocId}
            reverseReason={reverseReason}
            setReverseReason={setReverseReason}
            reverseMutation={reverseMutation}
            setNotice={setNotice}
            historyRefetch={() => void historyQuery.refetch()}
          />
        )}
      </View>
    </Screen>
  );
}

function ConfigTab({ colors, spacing, radius, configsQuery, createConfigMutation, configForm, setConfigForm, showConfigForm, setShowConfigForm, setNotice }: any) {
  const handleCreate = async () => {
    if (!configForm.annualRatePercent || Number(configForm.annualRatePercent) <= 0) {
      alert("Invalid rate");
      return;
    }
    if (!configForm.reason || configForm.reason.trim().length < 3) {
      alert("Reason required");
      return;
    }
    try {
      await createConfigMutation.mutateAsync({
        annualRatePercent: configForm.annualRatePercent,
        effectiveFrom: configForm.effectiveFrom,
        effectiveTo: configForm.effectiveTo || null,
        gracePeriodDays: configForm.gracePeriodDays,
        dayCountConvention: configForm.dayCountConvention,
        roundingPolicy: configForm.roundingPolicy,
        description: configForm.description || undefined,
        reason: configForm.reason.trim(),
      });
      setNotice("Interest configuration created.");
      setShowConfigForm(false);
      setConfigForm({
        annualRatePercent: "",
        effectiveFrom: new Date().toISOString().split("T")[0],
        effectiveTo: "",
        gracePeriodDays: 0,
        dayCountConvention: "actual/365",
        roundingPolicy: "round",
        description: "",
        reason: "",
      });
      void configsQuery.refetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="Interest Configurations" />
        <Button label="Add Config" icon={Settings} variant="outline" size="sm" onPress={() => setShowConfigForm(true)} />
      </View>

      {showConfigForm && (
        <Card style={{ gap: spacing.md, backgroundColor: colors.muted }}>
          <SectionHeader title="New Interest Configuration" />
          <View style={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Annual Rate (%)</AppText>
              <TextField keyboardType="decimal-pad" value={configForm.annualRatePercent} onChangeText={(t) => setConfigForm({ ...configForm, annualRatePercent: t })} placeholder="e.g., 12" />
            </View>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Effective From</AppText>
              <TextField value={configForm.effectiveFrom} onChangeText={(t) => setConfigForm({ ...configForm, effectiveFrom: t })} placeholder="YYYY-MM-DD" />
            </View>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Effective To (optional)</AppText>
              <TextField value={configForm.effectiveTo} onChangeText={(t) => setConfigForm({ ...configForm, effectiveTo: t })} placeholder="YYYY-MM-DD" />
            </View>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Grace Period (days)</AppText>
              <TextField keyboardType="numeric" value={String(configForm.gracePeriodDays)} onChangeText={(t) => setConfigForm({ ...configForm, gracePeriodDays: Number(t) || 0 })} placeholder="0" />
            </View>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Reason (required)</AppText>
              <TextField value={configForm.reason} onChangeText={(t) => setConfigForm({ ...configForm, reason: t })} placeholder="Why is this change being made?" multiline numberOfLines={3} />
            </View>
            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <View style={{ flex: 1 }}><Button label="Cancel" variant="outline" onPress={() => setShowConfigForm(false)} /></View>
              <View style={{ flex: 1 }}><Button label="Create" icon={Settings} onPress={handleCreate} loading={createConfigMutation.isPending} /></View>
            </View>
          </View>
        </Card>
      )}

      {configsQuery.isLoading && configsQuery.data === undefined ? (
        <View style={{ gap: spacing.sm }}><Skeleton height={80} radius={radius.md} /><Skeleton height={80} radius={radius.md} /></View>
      ) : configsQuery.isError ? (
        <AlertBanner tone="danger" message={errorMessage(configsQuery.error)} actionLabel="Retry" onAction={() => void configsQuery.refetch()} />
      ) : (configsQuery.data ?? []).length === 0 ? (
        <EmptyState icon={Settings} title="No interest configurations" description="Create your first interest configuration above." />
      ) : (
        <FlatList
          data={configsQuery.data ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ConfigRow config={item} colors={colors} spacing={spacing} radius={radius} />}
        />
      )}
    </Card>
  );
}

function ConfigRow({ config, colors, spacing, radius }: { config: InterestConfig; colors: any; spacing: any; radius: any }) {
  const isActive = !config.effectiveTo || new Date(config.effectiveTo) >= new Date();
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="bodySmall" weight="600">{formatPercent(config.annualRateBasisPoints)} annual</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>Config v{config.version} \u00B7 {config.dayCountConvention} \u00B7 {config.roundingPolicy}</AppText>
        </View>
        <Badge label={isActive ? "Active" : "Expired"} tone={isActive ? "success" : "neutral"} size="sm" />
      </View>
      <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.xs }}>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Effective From</AppText>
          <AppText variant="caption">{formatDate(config.effectiveFrom)}</AppText>
        </View>
        {config.effectiveTo && (
          <View style={{ gap: 2 }}>
            <AppText variant="micro" color={colors.mutedForeground}>Effective To</AppText>
            <AppText variant="caption">{formatDate(config.effectiveTo)}</AppText>
          </View>
        )}
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Grace Period</AppText>
          <AppText variant="caption">{config.gracePeriodDays} days</AppText>
        </View>
      </View>
      {config.description && <AppText variant="caption" color={colors.mutedForeground}>{config.description}</AppText>}
    </Card>
  );
}

function PreviewTab({ colors, spacing, radius, previewBillId, setPreviewBillId, previewAsOfDate, setPreviewAsOfDate, previewResult, previewLoading, setPreviewLoading, setPreviewResult, setNotice }: any) {
  const handlePreview = async () => {
    if (!previewBillId) { alert("Bill ID required"); return; }
    setPreviewLoading(true);
    try {
      const result = await previewInterest({ billId: previewBillId, asOfDate: previewAsOfDate });
      setPreviewResult(result);
    } catch (error) {
      alert(errorMessage(error));
    } finally {
      setPreviewLoading(false);
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <SectionHeader title="Interest Preview" />
      <AppText variant="caption" color={colors.mutedForeground}>Preview shows the principal-only interest that would be calculated. It does not post anything.</AppText>
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Bill ID</AppText>
          <TextField value={previewBillId} onChangeText={setPreviewBillId} placeholder="Enter bill ID" autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>As Of Date</AppText>
          <TextField value={previewAsOfDate} onChangeText={setPreviewAsOfDate} placeholder="YYYY-MM-DD" />
        </View>
        <Button label="Preview Interest" icon={Calculator} onPress={handlePreview} disabled={!previewBillId || previewLoading} loading={previewLoading} />
      </View>

      {previewResult && (
        <Card style={{ gap: spacing.sm, backgroundColor: colors.successSoft }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View>
              <AppText variant="micro" color={colors.mutedForeground}>Bill</AppText>
              <AppText variant="bodySmall" weight="600">{previewResult.bill.billNumber || previewResult.bill._id}</AppText>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <AppText variant="micro" color={colors.mutedForeground}>As of</AppText>
              <AppText variant="bodySmall" weight="600">{formatDate(previewResult.calculation.periodEnd)}</AppText>
            </View>
          </View>
          {!previewResult.eligible ? <AppText variant="caption" color={colors.mutedForeground}>{previewResult.reason}</AppText> : null}
          <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.mutedForeground}>Principal</AppText>
              <AppText variant="body" weight="700">{formatCurrency(previewResult.calculation.principalPaise / 100)}</AppText>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.mutedForeground}>Interest</AppText>
              <AppText variant="body" weight="700">{formatCurrency(previewResult.calculation.interestPaise / 100)}</AppText>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.mutedForeground}>Days</AppText>
              <AppText variant="body" weight="700">{previewResult.calculation.chargedDays}</AppText>
            </View>
          </View>
          <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.sm, gap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="caption" color={colors.mutedForeground}>Interest due</AppText>
              <AppText variant="caption" weight="600">{formatCurrency(previewResult.interestDuePaise / 100)}</AppText>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <AppText variant="label" weight="700">Total due</AppText>
              <AppText variant="label" weight="700">{formatCurrency(previewResult.totalDuePaise / 100)}</AppText>
            </View>
          </View>
        </Card>
      )}
    </Card>
  );
}

function CalculateTab({ colors, spacing, radius, calcBillId, setCalcBillId, calcAsOfDate, setCalcAsOfDate, calcReason, setCalcReason, calcResult, setCalcResult, calculateMutation, setNotice, historyRefetch }: any) {
  const handleCalculate = async () => {
    if (!calcBillId) { alert("Bill ID required"); return; }
    if (!calcReason || calcReason.trim().length < 3) { alert("Reason required"); return; }
    try {
      const result = await calculateMutation.mutateAsync({ billId: calcBillId, asOfDate: calcAsOfDate, reason: calcReason.trim() });
      setCalcResult(result);
      setNotice("Interest calculated and posted.");
      historyRefetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <SectionHeader title="Interest Calculation" />
      <AppText variant="caption" color={colors.mutedForeground}>Interest is calculated on principal only. Confirm before posting.</AppText>
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Bill ID</AppText>
          <TextField value={calcBillId} onChangeText={setCalcBillId} placeholder="Enter bill ID" autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>As Of Date</AppText>
          <TextField value={calcAsOfDate} onChangeText={setCalcAsOfDate} placeholder="YYYY-MM-DD" />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Reason (required)</AppText>
          <TextField value={calcReason} onChangeText={setCalcReason} placeholder="Why is interest being calculated?" multiline numberOfLines={3} />
        </View>
        <Button label="Calculate Interest" icon={Calculator} onPress={handleCalculate} disabled={!calcBillId || !calcReason.trim() || calculateMutation.isPending} loading={calculateMutation.isPending} />
      </View>

      {calcResult && (
        <Card style={{ gap: spacing.sm, backgroundColor: colors.successSoft }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View>
              <AppText variant="micro" color={colors.mutedForeground}>Bill</AppText>
              <AppText variant="bodySmall" weight="600">{calcResult.bill?.billNumber || calcResult.calculation.billId}</AppText>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <AppText variant="micro" color={colors.mutedForeground}>Status</AppText>
              <AppText variant="bodySmall" weight="600">{calcResult.calculation.status}</AppText>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.mutedForeground}>Principal</AppText>
              <AppText variant="body" weight="700">{formatCurrency(calcResult.calculation.principalPaise / 100)}</AppText>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.mutedForeground}>Interest</AppText>
              <AppText variant="body" weight="700">{formatCurrency(calcResult.calculation.interestPaise / 100)}</AppText>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.mutedForeground}>Days</AppText>
              <AppText variant="body" weight="700">{calcResult.calculation.days}</AppText>
            </View>
          </View>
          {calcResult.replayed && <AppText variant="caption" color={colors.mutedForeground}>This calculation replayed an existing allocation.</AppText>}
        </Card>
      )}
    </Card>
  );
}

function HistoryTab({ colors, spacing, radius, historyQuery }: any) {
  if (historyQuery.isLoading && historyQuery.data === undefined) {
    return <View style={{ padding: spacing.xl, gap: spacing.lg }}><Skeleton height={80} radius={radius.md} /><Skeleton height={80} radius={radius.md} /></View>;
  }
  if (historyQuery.isError) {
    return <AlertBanner tone="danger" message={errorMessage(historyQuery.error)} actionLabel="Retry" onAction={() => void historyQuery.refetch()} />;
  }
  const calculations = (historyQuery.data?.calculations ?? []).slice(0, 50);
  const waivers = (historyQuery.data?.waivers ?? []).slice(0, 50);

  return (
    <Card style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="Interest History" />
        <Button label="Refresh" icon={RefreshCw} variant="outline" size="sm" onPress={() => void historyQuery.refetch()} />
      </View>

        <SectionHeader title="Calculations" caption={`${calculations.length} records`} />
      {calculations.length === 0 ? <EmptyState icon={FileText} title="No calculations" compact /> : (
        <FlatList
          data={calculations}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <HistoryRow item={item} colors={colors} spacing={spacing} label="Calculation" />}
        />
      )}

        <SectionHeader title="Waivers" caption={`${waivers.length} records`} />
      {waivers.length === 0 ? <EmptyState icon={UserMinus} title="No waivers" compact /> : (
        <FlatList
          data={waivers}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <HistoryRow item={item} colors={colors} spacing={spacing} label="Waiver" />}
        />
      )}
    </Card>
  );
}

function HistoryRow({ item, colors, spacing, label }: { item: any; colors: any; spacing: any; label: string }) {
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="bodySmall" weight="600">{label}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>Bill: {item.billId} \u00B7 v{item.configVersion}</AppText>
        </View>
        <Badge label={item.status} tone={item.status === "waived" || item.status === "reversed" ? "neutral" : item.status === "active" ? "success" : "warning"} size="sm" />
      </View>
      <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.xs }}>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Principal</AppText>
          <AppText variant="caption">{formatCurrency(item.principalPaise / 100)}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Interest</AppText>
          <AppText variant="caption">{formatCurrency(item.interestPaise / 100)}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>As of</AppText>
          <AppText variant="caption">{formatDate(item.asOfDate)}</AppText>
        </View>
      </View>
      {item.reason && (
        <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
          <AppText variant="micro" color={colors.mutedForeground}>Reason</AppText>
          <AppText variant="caption">{item.reason}</AppText>
        </View>
      )}
    </Card>
  );
}

function WaiverTab({ colors, spacing, radius, waiveBillId, setWaiveBillId, waiveAmount, setWaiveAmount, waiveReason, setWaiveReason, waiveCalcId, setWaiveCalcId, waiveMutation, setNotice, historyRefetch }: any) {
  const handleWaive = async () => {
    if (!waiveBillId) { alert("Bill ID required"); return; }
    if (!waiveAmount || Number(waiveAmount) <= 0) { alert("Invalid amount"); return; }
    if (!waiveReason || waiveReason.trim().length < 3) { alert("Reason required"); return; }
    try {
      await waiveMutation.mutateAsync({ billId: waiveBillId, amount: Number(waiveAmount), reason: waiveReason.trim(), calculationId: waiveCalcId || undefined });
      setNotice("Interest waived.");
      setWaiveBillId(""); setWaiveAmount(""); setWaiveReason(""); setWaiveCalcId("");
      historyRefetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <SectionHeader title="Interest Waiver" />
      <AppText variant="caption" color={colors.mutedForeground}>Waive posted interest for a bill. Principal-only interest applies.</AppText>
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Bill ID</AppText>
          <TextField value={waiveBillId} onChangeText={setWaiveBillId} placeholder="Enter bill ID" autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Amount (\u20B9)</AppText>
          <TextField keyboardType="decimal-pad" value={waiveAmount} onChangeText={setWaiveAmount} placeholder="e.g., 150" />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Calculation ID (optional)</AppText>
          <TextField value={waiveCalcId} onChangeText={setWaiveCalcId} placeholder="Interest calculation ID" autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Reason (required)</AppText>
          <TextField value={waiveReason} onChangeText={setWaiveReason} placeholder="Why is interest being waived?" multiline numberOfLines={3} />
        </View>
        <Button label="Waive Interest" icon={UserMinus} onPress={handleWaive} disabled={!waiveBillId || !waiveAmount || !waiveReason.trim() || waiveMutation.isPending} loading={waiveMutation.isPending} />
      </View>
    </Card>
  );
}

function ReversalTab({ colors, spacing, radius, reverseAllocId, setReverseAllocId, reverseReason, setReverseReason, reverseMutation, setNotice, historyRefetch }: any) {
  const handleReverse = async () => {
    if (!reverseAllocId) { alert("Allocation ID required"); return; }
    if (!reverseReason || reverseReason.trim().length < 3) { alert("Reason required"); return; }
    try {
      await reverseMutation.mutateAsync({ allocationId: reverseAllocId, reason: reverseReason.trim() });
      setNotice("Interest reversed.");
      setReverseAllocId(""); setReverseReason("");
      historyRefetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <SectionHeader title="Interest Reversal" />
      <AppText variant="caption" color={colors.mutedForeground}>Reverse a previously posted interest allocation. Cannot be undone.</AppText>
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Allocation ID</AppText>
          <TextField value={reverseAllocId} onChangeText={setReverseAllocId} placeholder="Interest allocation ID" autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Reason (required)</AppText>
          <TextField value={reverseReason} onChangeText={setReverseReason} placeholder="Why is interest being reversed?" multiline numberOfLines={3} />
        </View>
        <Button label="Reverse Interest" icon={RefreshCw} onPress={handleReverse} disabled={!reverseAllocId || !reverseReason.trim() || reverseMutation.isPending} loading={reverseMutation.isPending} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({});

