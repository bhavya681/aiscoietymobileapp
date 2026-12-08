import { Settings, ShieldAlert, FileText, UserMinus, RefreshCw, AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react-native";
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
  useAdjustPenalty,
  useApplyPenalty,
  useCreatePenaltyConfig,
  usePenaltyConfigs,
  usePenaltyCharges,
  useWaivePenalty,
} from "@/features/billing/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import type { PenaltyCharge, PenaltyConfig } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, formatPercent } from "@/utils/format";

const TABS: { key: string; label: string }[] = [
  { key: "config", label: "Configuration" },
  { key: "charges", label: "Charges" },
  { key: "apply", label: "Apply" },
  { key: "waive", label: "Waive" },
  { key: "adjust", label: "Adjust" },
];

export function PenaltyManagementScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const [activeTab, setActiveTab] = useState<string>("config");

  const configsQuery = usePenaltyConfigs();
  const createConfigMutation = useCreatePenaltyConfig();
  const chargesQuery = usePenaltyCharges();
  const applyMutation = useApplyPenalty();
  const waiveMutation = useWaivePenalty();
  const adjustMutation = useAdjustPenalty();

  const [configForm, setConfigForm] = useState({
    effectiveFrom: new Date().toISOString().split("T")[0],
    effectiveTo: "",
    mode: "fixed" as const,
    fixedAmount: "",
    percent: "",
    gracePeriodDays: 0,
    description: "",
    reason: "",
  });
  const [showConfigForm, setShowConfigForm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [applyBillId, setApplyBillId] = useState("");
  const [applyAsOfDate, setApplyAsOfDate] = useState(new Date().toISOString().split("T")[0]);
  const [applyReason, setApplyReason] = useState("");

  const [waiveBillId, setWaiveBillId] = useState("");
  const [waiveAmount, setWaiveAmount] = useState("");
  const [waiveReason, setWaiveReason] = useState("");

  const [adjustBillId, setAdjustBillId] = useState("");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Penalty Management" subtitle="Configure and apply penalties" onBack={onBack} />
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
      <ScreenHeader showBack title="Penalty Management" subtitle="Late-payment penalties on principal" onBack={onBack} />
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

        {activeTab === "charges" && (
          <ChargesTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            chargesQuery={chargesQuery}
          />
        )}

        {activeTab === "apply" && (
          <ApplyTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            applyBillId={applyBillId}
            setApplyBillId={setApplyBillId}
            applyAsOfDate={applyAsOfDate}
            setApplyAsOfDate={setApplyAsOfDate}
            applyReason={applyReason}
            setApplyReason={setApplyReason}
            applyMutation={applyMutation}
            setNotice={setNotice}
            chargesRefetch={() => void chargesQuery.refetch()}
          />
        )}

        {activeTab === "waive" && (
          <WaiveTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            waiveBillId={waiveBillId}
            setWaiveBillId={setWaiveBillId}
            waiveAmount={waiveAmount}
            setWaiveAmount={setWaiveAmount}
            waiveReason={waiveReason}
            setWaiveReason={setWaiveReason}
            waiveMutation={waiveMutation}
            setNotice={setNotice}
            chargesRefetch={() => void chargesQuery.refetch()}
          />
        )}

        {activeTab === "adjust" && (
          <AdjustTab
            colors={colors}
            spacing={spacing}
            radius={radius}
            adjustBillId={adjustBillId}
            setAdjustBillId={setAdjustBillId}
            adjustAmount={adjustAmount}
            setAdjustAmount={setAdjustAmount}
            adjustReason={adjustReason}
            setAdjustReason={setAdjustReason}
            adjustMutation={adjustMutation}
            setNotice={setNotice}
            chargesRefetch={() => void chargesQuery.refetch()}
          />
        )}
      </View>
    </Screen>
  );
}

function ConfigTab({ colors, spacing, radius, configsQuery, createConfigMutation, configForm, setConfigForm, showConfigForm, setShowConfigForm, setNotice }: any) {
  const PENALTY_MODES = [
    { key: "fixed" as const, label: "Fixed Amount" },
    { key: "percent" as const, label: "Percentage" },
  ];

  const handleCreate = async () => {
    if (configForm.mode === "fixed") {
      if (!configForm.fixedAmount || Number(configForm.fixedAmount) <= 0) { alert("Invalid fixed amount"); return; }
    } else {
      if (!configForm.percent || Number(configForm.percent) <= 0) { alert("Invalid percentage"); return; }
    }
    if (!configForm.reason || configForm.reason.trim().length < 3) { alert("Reason required"); return; }

    const input: any = {
      effectiveFrom: configForm.effectiveFrom,
      effectiveTo: configForm.effectiveTo || null,
      mode: configForm.mode,
      gracePeriodDays: configForm.gracePeriodDays,
      description: configForm.description || undefined,
      reason: configForm.reason.trim(),
    };
    if (configForm.mode === "fixed") input.fixedAmount = Number(configForm.fixedAmount);
    else input.percent = Number(configForm.percent);

    try {
      await createConfigMutation.mutateAsync(input);
      setNotice("Penalty configuration created.");
      setShowConfigForm(false);
      setConfigForm({ effectiveFrom: new Date().toISOString().split("T")[0], effectiveTo: "", mode: "fixed", fixedAmount: "", percent: "", gracePeriodDays: 0, description: "", reason: "" });
      void configsQuery.refetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="Penalty Configurations" />
        <Button label="Add Config" icon={Settings} variant="outline" size="sm" onPress={() => setShowConfigForm(true)} />
      </View>

      {showConfigForm && (
        <Card style={{ gap: spacing.md, backgroundColor: colors.muted }}>
          <SectionHeader title="New Penalty Configuration" />
          <View style={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Mode</AppText>
              <SegmentedControl options={PENALTY_MODES} value={configForm.mode} onChange={(v) => setConfigForm({ ...configForm, mode: v })} />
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
            {configForm.mode === "fixed" ? (
              <View style={{ gap: spacing.xs }}>
                <AppText variant="caption" color={colors.mutedForeground}>Fixed Amount (\u20B9)</AppText>
                <TextField keyboardType="decimal-pad" value={configForm.fixedAmount} onChangeText={(t) => setConfigForm({ ...configForm, fixedAmount: t })} placeholder="e.g., 500" />
              </View>
            ) : (
              <View style={{ gap: spacing.xs }}>
                <AppText variant="caption" color={colors.mutedForeground}>Percentage (%)</AppText>
                <TextField keyboardType="decimal-pad" value={configForm.percent} onChangeText={(t) => setConfigForm({ ...configForm, percent: t })} placeholder="e.g., 2.5" />
              </View>
            )}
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
        <EmptyState icon={Settings} title="No penalty configurations" description="Create your first penalty configuration above." />
      ) : (
        <FlatList
          data={configsQuery.data ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <PenaltyConfigRow config={item} colors={colors} spacing={spacing} radius={radius} />}
        />
      )}
    </Card>
  );
}

function PenaltyConfigRow({ config, colors, spacing, radius }: { config: PenaltyConfig; colors: any; spacing: any; radius: any }) {
  const isActive = !config.effectiveTo || new Date(config.effectiveTo) >= new Date();
  const modeLabel = config.mode === "fixed" ? formatCurrency(config.fixedAmountPaise / 100) : formatPercent(config.percentBasisPoints);
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="bodySmall" weight="600">{config.mode === "fixed" ? "Fixed" : "Percentage"} penalty</AppText>
          <AppText variant="label" weight="700">{modeLabel}</AppText>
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

function ChargesTab({ colors, spacing, radius, chargesQuery }: any) {
  if (chargesQuery.isLoading && chargesQuery.data === undefined) {
    return <View style={{ padding: spacing.xl, gap: spacing.lg }}><Skeleton height={80} radius={radius.md} /><Skeleton height={80} radius={radius.md} /></View>;
  }
  if (chargesQuery.isError) {
    return <AlertBanner tone="danger" message={errorMessage(chargesQuery.error)} actionLabel="Retry" onAction={() => void chargesQuery.refetch()} />;
  }
  const charges = chargesQuery.data ?? [];
  return (
    <Card style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="Penalty Charges" />
        <Button label="Refresh" icon={RefreshCw} variant="outline" size="sm" onPress={() => void chargesQuery.refetch()} />
      </View>
      {charges.length === 0 ? (
        <EmptyState icon={ShieldAlert} title="No penalty charges" description="Penalty charges will appear here once applied." compact />
      ) : (
        <FlatList
          data={charges}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <ChargeRow item={item} colors={colors} spacing={spacing} radius={radius} />}
        />
      )}
    </Card>
  );
}

function ChargeRow({ item, colors, spacing, radius }: { item: PenaltyCharge; colors: any; spacing: any; radius: any }) {
  const isWaived = item.status === "waived";
  const isAdjusted = item.status === "adjusted";
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="bodySmall" weight="600">Penalty charge</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>Bill: {item.billId} \u00B7 v{item.configVersion}</AppText>
        </View>
        <Badge label={item.status} tone={isWaived ? "neutral" : isAdjusted ? "info" : "warning"} size="sm" />
      </View>
      <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.xs }}>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Amount</AppText>
          <AppText variant="caption">{formatCurrency(item.amountPaise / 100)}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Original</AppText>
          <AppText variant="caption">{formatCurrency(item.originalAmountPaise / 100)}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Waived</AppText>
          <AppText variant="caption">{formatCurrency(item.waivedAmountPaise / 100)}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Charge date</AppText>
          <AppText variant="caption">{formatDate(item.chargeDate)}</AppText>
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

function ApplyTab({ colors, spacing, radius, applyBillId, setApplyBillId, applyAsOfDate, setApplyAsOfDate, applyReason, setApplyReason, applyMutation, setNotice, chargesRefetch }: any) {
  const handleApply = async () => {
    if (!applyBillId) { alert("Bill ID required"); return; }
    if (!applyReason || applyReason.trim().length < 3) { alert("Reason required"); return; }
    try {
      await applyMutation.mutateAsync({ billId: applyBillId, asOfDate: applyAsOfDate, reason: applyReason.trim() });
      setNotice("Penalty applied.");
      setApplyBillId(""); setApplyReason("");
      chargesRefetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <SectionHeader title="Apply Penalty" />
      <AppText variant="caption" color={colors.mutedForeground}>Apply a penalty to a bill based on principal at calculation time.</AppText>
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Bill ID</AppText>
          <TextField value={applyBillId} onChangeText={setApplyBillId} placeholder="Enter bill ID" autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>As Of Date</AppText>
          <TextField value={applyAsOfDate} onChangeText={setApplyAsOfDate} placeholder="YYYY-MM-DD" />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Reason (required)</AppText>
          <TextField value={applyReason} onChangeText={setApplyReason} placeholder="Why is the penalty being applied?" multiline numberOfLines={3} />
        </View>
        <Button label="Apply Penalty" icon={AlertTriangle} onPress={handleApply} disabled={!applyBillId || !applyReason.trim() || applyMutation.isPending} loading={applyMutation.isPending} />
      </View>
    </Card>
  );
}

function WaiveTab({ colors, spacing, radius, waiveBillId, setWaiveBillId, waiveAmount, setWaiveAmount, waiveReason, setWaiveReason, waiveMutation, setNotice, chargesRefetch }: any) {
  const handleWaive = async () => {
    if (!waiveBillId) { alert("Bill ID required"); return; }
    if (!waiveAmount || Number(waiveAmount) <= 0) { alert("Invalid amount"); return; }
    if (!waiveReason || waiveReason.trim().length < 3) { alert("Reason required"); return; }
    try {
      await waiveMutation.mutateAsync({ billId: waiveBillId, amountPaise: Math.round(Number(waiveAmount) * 100), reason: waiveReason.trim() });
      setNotice("Penalty waived.");
      setWaiveBillId(""); setWaiveAmount(""); setWaiveReason("");
      chargesRefetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <SectionHeader title="Penalty Waiver" />
      <AppText variant="caption" color={colors.mutedForeground}>Waive a penalty charge for a bill. Enter a reason.</AppText>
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
          <AppText variant="caption" color={colors.mutedForeground}>Reason (required)</AppText>
          <TextField value={waiveReason} onChangeText={setWaiveReason} placeholder="Why is the penalty being waived?" multiline numberOfLines={3} />
        </View>
        <Button label="Waive Penalty" icon={UserMinus} onPress={handleWaive} disabled={!waiveBillId || !waiveAmount || !waiveReason.trim() || waiveMutation.isPending} loading={waiveMutation.isPending} />
      </View>
    </Card>
  );
}

function AdjustTab({ colors, spacing, radius, adjustBillId, setAdjustBillId, adjustAmount, setAdjustAmount, adjustReason, setAdjustReason, adjustMutation, setNotice, chargesRefetch }: any) {
  const handleAdjust = async () => {
    if (!adjustBillId) { alert("Bill ID required"); return; }
    if (!adjustAmount || Number(adjustAmount) < 0) { alert("Invalid amount"); return; }
    if (!adjustReason || adjustReason.trim().length < 3) { alert("Reason required"); return; }
    try {
      await adjustMutation.mutateAsync({ billId: adjustBillId, newAmountPaise: Math.round(Number(adjustAmount) * 100), reason: adjustReason.trim() });
      setNotice("Penalty adjusted.");
      setAdjustBillId(""); setAdjustAmount(""); setAdjustReason("");
      chargesRefetch();
    } catch (error) {
      alert(errorMessage(error));
    }
  };

  return (
    <Card style={{ gap: spacing.lg }}>
      <SectionHeader title="Penalty Adjustment" />
      <AppText variant="caption" color={colors.mutedForeground}>Adjust a penalty charge to a permitted amount. Enter a reason.</AppText>
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Bill ID</AppText>
          <TextField value={adjustBillId} onChangeText={setAdjustBillId} placeholder="Enter bill ID" autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>New Amount (\u20B9)</AppText>
          <TextField keyboardType="decimal-pad" value={adjustAmount} onChangeText={setAdjustAmount} placeholder="e.g., 100" />
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color={colors.mutedForeground}>Reason (required)</AppText>
          <TextField value={adjustReason} onChangeText={setAdjustReason} placeholder="Why is the penalty being adjusted?" multiline numberOfLines={3} />
        </View>
        <Button label="Adjust Penalty" icon={RotateCcw} onPress={handleAdjust} disabled={!adjustBillId || adjustAmount === "" || !adjustReason.trim() || adjustMutation.isPending} loading={adjustMutation.isPending} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({});

