import { Calculator, Plus, Settings } from "lucide-react-native";
import { useState } from "react";
import { Alert, FlatList, StyleSheet, View } from "react-native";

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
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import type { InterestConfig, InterestPreview, PenaltyConfig } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import {
  formatCurrency,
  formatDate,
  formatPercent,
} from "@/utils/format";

import {
  useInterestConfigs,
  useCreateInterestConfig,
  usePenaltyConfigs,
  useCreatePenaltyConfig,
} from "@/features/billing/queries";
import { previewInterest } from "@/api/billing";

const DAY_COUNT_CONVENTIONS = [
  { key: "actual/365" as const, label: "Actual/365" },
  { key: "actual/360" as const, label: "Actual/360" },
  { key: "30/360" as const, label: "30/360" },
];

const ROUNDING_POLICIES = [
  { key: "round" as const, label: "Round" },
  { key: "floor" as const, label: "Floor" },
  { key: "ceil" as const, label: "Ceil" },
];

const PENALTY_MODES = [
  { key: "fixed" as const, label: "Fixed Amount" },
  { key: "percent" as const, label: "Percentage" },
];

interface InterestForm {
  annualRatePercent: string;
  effectiveFrom: string;
  effectiveTo: string;
  gracePeriodDays: number;
  dayCountConvention: "actual/365" | "actual/360" | "30/360";
  roundingPolicy: "round" | "floor" | "ceil";
  description: string;
  reason: string;
}

interface PenaltyForm {
  mode: "fixed" | "percent";
  effectiveFrom: string;
  effectiveTo: string;
  gracePeriodDays: number;
  fixedAmount: string;
  percent: string;
  description: string;
  reason: string;
}

export function InterestPenaltyConfigScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const interestConfigsQuery = useInterestConfigs();
  const createInterestConfigMutation = useCreateInterestConfig();
  const penaltyConfigsQuery = usePenaltyConfigs();
  const createPenaltyConfigMutation = useCreatePenaltyConfig();

  const [notice, setNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"interest" | "penalty">("interest");

  // Interest config form state
  const [showInterestForm, setShowInterestForm] = useState(false);
  const [interestForm, setInterestForm] = useState<InterestForm>({
    annualRatePercent: "",
    effectiveFrom: new Date().toISOString().split("T")[0],
    effectiveTo: "",
    gracePeriodDays: 0,
    dayCountConvention: "actual/365",
    roundingPolicy: "round",
    description: "",
    reason: "",
  });

  // Penalty config form state
  const [showPenaltyForm, setShowPenaltyForm] = useState(false);
  const [penaltyForm, setPenaltyForm] = useState<PenaltyForm>({
    mode: "fixed",
    effectiveFrom: new Date().toISOString().split("T")[0],
    effectiveTo: "",
    gracePeriodDays: 0,
    fixedAmount: "",
    percent: "",
    description: "",
    reason: "",
  });

  // Interest preview state
  const [previewBillId, setPreviewBillId] = useState("");
  const [previewAsOfDate, setPreviewAsOfDate] = useState(new Date().toISOString().split("T")[0]);
  const [previewResult, setPreviewResult] = useState<InterestPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Interest & Penalty Config" subtitle="Manage billing rules" onBack={onBack} />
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

  const handlePreviewInterest = async () => {
    if (!previewBillId) {
      Alert.alert("Bill ID required", "Please enter a bill ID to preview interest.");
      return;
    }
    setPreviewLoading(true);
    try {
      const result = await previewInterest({ billId: previewBillId, asOfDate: previewAsOfDate });
      setPreviewResult(result);
    } catch (error) {
      Alert.alert("Preview failed", errorMessage(error));
    } finally {
      setPreviewLoading(false);
    }
  };

  const TABS = [
    { key: "interest" as const, label: "Interest" },
    { key: "penalty" as const, label: "Penalty" },
  ];

  return (
    <Screen>
      <ScreenHeader showBack title="Interest & Penalty Config" subtitle="Manage billing rules and preview calculations" onBack={onBack} />

      {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}
      {activeTab === "interest" && createInterestConfigMutation.isError ? (
        <AlertBanner tone="danger" message={errorMessage(createInterestConfigMutation.error)} actionLabel="Dismiss" onAction={() => createInterestConfigMutation.reset()} />
      ) : null}
      {activeTab === "penalty" && createPenaltyConfigMutation.isError ? (
        <AlertBanner tone="danger" message={errorMessage(createPenaltyConfigMutation.error)} actionLabel="Dismiss" onAction={() => createPenaltyConfigMutation.reset()} />
      ) : null}

      <SegmentedControl options={TABS} value={activeTab} onChange={setActiveTab} />

      {activeTab === "interest" ? (
        <InterestTab
          colors={colors}
          spacing={spacing}
          radius={radius}
          notice={notice}
          setNotice={setNotice}
          showInterestForm={showInterestForm}
          setShowInterestForm={setShowInterestForm}
          interestForm={interestForm}
          setInterestForm={setInterestForm}
          interestConfigsQuery={interestConfigsQuery}
          createInterestConfigMutation={createInterestConfigMutation}
          previewBillId={previewBillId}
          setPreviewBillId={setPreviewBillId}
          previewAsOfDate={previewAsOfDate}
          setPreviewAsOfDate={setPreviewAsOfDate}
          previewResult={previewResult}
          previewLoading={previewLoading}
          handlePreviewInterest={handlePreviewInterest}
        />
      ) : (
        <PenaltyTab
          colors={colors}
          spacing={spacing}
          radius={radius}
          notice={notice}
          setNotice={setNotice}
          showPenaltyForm={showPenaltyForm}
          setShowPenaltyForm={setShowPenaltyForm}
          penaltyForm={penaltyForm}
          setPenaltyForm={setPenaltyForm}
          penaltyConfigsQuery={penaltyConfigsQuery}
          createPenaltyConfigMutation={createPenaltyConfigMutation}
        />
      )}
    </Screen>
  );
}

function InterestTab({
  colors,
  spacing,
  radius,
  notice,
  setNotice,
  showInterestForm,
  setShowInterestForm,
  interestForm,
  setInterestForm,
  interestConfigsQuery,
  createInterestConfigMutation,
  previewBillId,
  setPreviewBillId,
  previewAsOfDate,
  setPreviewAsOfDate,
  previewResult,
  previewLoading,
  handlePreviewInterest,
}: {
  colors: any;
  spacing: any;
  radius: any;
  notice: string | null;
  setNotice: (notice: string | null) => void;
  showInterestForm: boolean;
  setShowInterestForm: (show: boolean) => void;
  interestForm: InterestForm;
  setInterestForm: React.Dispatch<React.SetStateAction<InterestForm>>;
  interestConfigsQuery: ReturnType<typeof useInterestConfigs>;
  createInterestConfigMutation: ReturnType<typeof useCreateInterestConfig>;
  previewBillId: string;
  setPreviewBillId: (id: string) => void;
  previewAsOfDate: string;
  setPreviewAsOfDate: (date: string) => void;
  previewResult: InterestPreview | null;
  previewLoading: boolean;
  handlePreviewInterest: () => void;
}) {
  const handleCreateInterestConfig = async () => {
    if (!interestForm.annualRatePercent || Number(interestForm.annualRatePercent) <= 0) {
      Alert.alert("Invalid rate", "Please enter a valid annual interest rate.");
      return;
    }
    if (!interestForm.reason || interestForm.reason.trim().length < 3) {
      Alert.alert("Reason required", "Please provide a reason for this configuration change (minimum 3 characters).");
      return;
    }

    try {
      await createInterestConfigMutation.mutateAsync({
        annualRatePercent: interestForm.annualRatePercent,
        effectiveFrom: interestForm.effectiveFrom,
        effectiveTo: interestForm.effectiveTo || null,
        gracePeriodDays: interestForm.gracePeriodDays,
        dayCountConvention: interestForm.dayCountConvention,
        roundingPolicy: interestForm.roundingPolicy,
        description: interestForm.description || undefined,
        reason: interestForm.reason.trim(),
      });
      setNotice("Interest configuration created successfully.");
      setShowInterestForm(false);
      setInterestForm({
        annualRatePercent: "",
        effectiveFrom: new Date().toISOString().split("T")[0],
        effectiveTo: "",
        gracePeriodDays: 0,
        dayCountConvention: "actual/365",
        roundingPolicy: "round",
        description: "",
        reason: "",
      });
      void interestConfigsQuery.refetch();
    } catch (error) {
      Alert.alert("Creation failed", errorMessage(error));
    }
  };

  return (
    <Card style={{ margin: spacing.xl, gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="Interest Configurations" />
        <Button label="Add Config" icon={Plus} variant="outline" size="sm" onPress={() => setShowInterestForm(true)} />
      </View>

      {showInterestForm && (
        <Card style={{ gap: spacing.md, backgroundColor: colors.muted }}>
          <SectionHeader title="New Interest Configuration" />
          <View style={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Annual Rate (%)</AppText>
              <TextField
                keyboardType="decimal-pad"
                value={interestForm.annualRatePercent}
                onChangeText={(t) => setInterestForm((p) => ({ ...p, annualRatePercent: t }))}
                placeholder="e.g., 12.5"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Effective From</AppText>
              <TextField
                value={interestForm.effectiveFrom}
                onChangeText={(t) => setInterestForm((p) => ({ ...p, effectiveFrom: t }))}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Effective To (optional)</AppText>
              <TextField
                value={interestForm.effectiveTo}
                onChangeText={(t) => setInterestForm((p) => ({ ...p, effectiveTo: t }))}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Grace Period (days)</AppText>
              <TextField
                keyboardType="numeric"
                value={String(interestForm.gracePeriodDays)}
                onChangeText={(t) => setInterestForm((p) => ({ ...p, gracePeriodDays: Number(t) || 0 }))}
                placeholder="0"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Day Count Convention</AppText>
              <SegmentedControl options={DAY_COUNT_CONVENTIONS} value={interestForm.dayCountConvention} onChange={(v) => setInterestForm((p) => ({ ...p, dayCountConvention: v }))} />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Rounding Policy</AppText>
              <SegmentedControl options={ROUNDING_POLICIES} value={interestForm.roundingPolicy} onChange={(v) => setInterestForm((p) => ({ ...p, roundingPolicy: v }))} />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Description (optional)</AppText>
              <TextField
                value={interestForm.description}
                onChangeText={(t) => setInterestForm((p) => ({ ...p, description: t }))}
                placeholder="Brief description"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.destructive}>Reason (required)</AppText>
              <TextField
                value={interestForm.reason}
                onChangeText={(t) => setInterestForm((p) => ({ ...p, reason: t }))}
                placeholder="Why is this change being made?"
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Button label="Cancel" variant="outline" onPress={() => setShowInterestForm(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Create" icon={Plus} onPress={handleCreateInterestConfig} loading={createInterestConfigMutation.isPending} />
              </View>
            </View>
          </View>
        </Card>
      )}

      {interestConfigsQuery.isLoading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={80} radius={radius.md} />
          <Skeleton height={80} radius={radius.md} />
        </View>
      ) : interestConfigsQuery.isError ? (
        <AlertBanner tone="danger" message={errorMessage(interestConfigsQuery.error)} actionLabel="Retry" onAction={() => void interestConfigsQuery.refetch()} />
      ) : (interestConfigsQuery.data ?? []).length === 0 ? (
        <EmptyState icon={Settings} title="No interest configurations" description="Create your first interest configuration above." />
      ) : (
        <FlatList
          data={interestConfigsQuery.data ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <InterestConfigRow config={item} colors={colors} spacing={spacing} radius={radius} />}
          ListEmptyComponent={<EmptyState icon={Settings} title="No configurations" />}
        />
      )}

      <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.lg, gap: spacing.lg }}>
        <SectionHeader title="Interest Preview" />
        <View style={{ gap: spacing.md }}>
          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" color={colors.mutedForeground}>Bill ID</AppText>
            <TextField value={previewBillId} onChangeText={setPreviewBillId} placeholder="Enter bill ID" autoCapitalize="none" autoCorrect={false} />
          </View>

          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" color={colors.mutedForeground}>As Of Date</AppText>
            <TextField value={previewAsOfDate} onChangeText={setPreviewAsOfDate} placeholder="YYYY-MM-DD" />
          </View>

          <Button label="Preview Interest" icon={Calculator} onPress={handlePreviewInterest} disabled={!previewBillId || previewLoading} loading={previewLoading} />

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
              {!previewResult.eligible ? (
                <AppText variant="caption" color={colors.mutedForeground}>{previewResult.reason}</AppText>
              ) : null}
              <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Principal</AppText>
                  <AppText variant="body" weight="700">{formatCurrency(previewResult.bill.outstandingPrincipalPaise !== undefined ? previewResult.bill.outstandingPrincipalPaise / 100 : previewResult.calculation.principalPaise / 100)}</AppText>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Annual Rate</AppText>
                  <AppText variant="body" weight="700">
                    {typeof previewResult.calculation.annualRateBasisPoints === "number"
                      ? formatPercent(previewResult.calculation.annualRateBasisPoints)
                      : String(previewResult.calculation.annualRateBasisPoints)}
                  </AppText>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Days</AppText>
                  <AppText variant="body" weight="700">{previewResult.calculation.chargedDays}</AppText>
                </View>
              </View>
              <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, gap: 4 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Calculated interest</AppText>
                  <AppText variant="caption" weight="600">{formatCurrency(previewResult.calculation.interestPaise / 100)}</AppText>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Already posted</AppText>
                  <AppText variant="caption" weight="600">{formatCurrency(previewResult.alreadyPostedPaise / 100)}</AppText>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <AppText variant="label" weight="700">Incremental interest</AppText>
                  <AppText variant="label" weight="700">{formatCurrency(previewResult.incrementalPaise / 100)}</AppText>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Interest due</AppText>
                  <AppText variant="caption" weight="600">{formatCurrency(previewResult.interestDuePaise / 100)}</AppText>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Total due</AppText>
                  <AppText variant="caption" weight="600">{formatCurrency(previewResult.totalDuePaise / 100)}</AppText>
                </View>
              </View>
            </Card>
          )}
        </View>
      </View>
    </Card>
  );
}

function PenaltyTab({
  colors,
  spacing,
  radius,
  notice,
  setNotice,
  showPenaltyForm,
  setShowPenaltyForm,
  penaltyForm,
  setPenaltyForm,
  penaltyConfigsQuery,
  createPenaltyConfigMutation,
}: {
  colors: any;
  spacing: any;
  radius: any;
  notice: string | null;
  setNotice: (notice: string | null) => void;
  showPenaltyForm: boolean;
  setShowPenaltyForm: (show: boolean) => void;
  penaltyForm: PenaltyForm;
  setPenaltyForm: React.Dispatch<React.SetStateAction<PenaltyForm>>;
  penaltyConfigsQuery: ReturnType<typeof usePenaltyConfigs>;
  createPenaltyConfigMutation: ReturnType<typeof useCreatePenaltyConfig>;
}) {
  const handleCreatePenaltyConfig = async () => {
    if (penaltyForm.mode === "fixed") {
      if (!penaltyForm.fixedAmount || Number(penaltyForm.fixedAmount) <= 0) {
        Alert.alert("Invalid amount", "Please enter a valid fixed penalty amount.");
        return;
      }
    } else {
      if (!penaltyForm.percent || Number(penaltyForm.percent) <= 0) {
        Alert.alert("Invalid percent", "Please enter a valid penalty percentage.");
        return;
      }
    }
    if (!penaltyForm.reason || penaltyForm.reason.trim().length < 3) {
      Alert.alert("Reason required", "Please provide a reason for this configuration change (minimum 3 characters).");
      return;
    }

    const input: {
      effectiveFrom: string;
      effectiveTo: string | null;
      mode: "fixed" | "percent";
      gracePeriodDays: number;
      description?: string;
      reason: string;
      fixedAmount?: number;
      percent?: number;
    } = {
      effectiveFrom: penaltyForm.effectiveFrom,
      effectiveTo: penaltyForm.effectiveTo || null,
      mode: penaltyForm.mode,
      gracePeriodDays: penaltyForm.gracePeriodDays,
      description: penaltyForm.description || undefined,
      reason: penaltyForm.reason.trim(),
    };

    if (penaltyForm.mode === "fixed") {
      input.fixedAmount = Number(penaltyForm.fixedAmount);
    } else {
      input.percent = Number(penaltyForm.percent);
    }

    try {
      await createPenaltyConfigMutation.mutateAsync(input);
      setNotice("Penalty configuration created successfully.");
      setShowPenaltyForm(false);
      setPenaltyForm({
        mode: "fixed",
        effectiveFrom: new Date().toISOString().split("T")[0],
        effectiveTo: "",
        gracePeriodDays: 0,
        fixedAmount: "",
        percent: "",
        description: "",
        reason: "",
      });
      void penaltyConfigsQuery.refetch();
    } catch (error) {
      Alert.alert("Creation failed", errorMessage(error));
    }
  };

  return (
    <Card style={{ margin: spacing.xl, gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="Penalty Configurations" />
        <Button label="Add Config" icon={Plus} variant="outline" size="sm" onPress={() => setShowPenaltyForm(true)} />
      </View>

      {showPenaltyForm && (
        <Card style={{ gap: spacing.md, backgroundColor: colors.muted }}>
          <SectionHeader title="New Penalty Configuration" />
          <View style={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Mode</AppText>
              <SegmentedControl options={PENALTY_MODES} value={penaltyForm.mode} onChange={(v) => setPenaltyForm((p) => ({ ...p, mode: v }))} />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Effective From</AppText>
              <TextField
                value={penaltyForm.effectiveFrom}
                onChangeText={(t) => setPenaltyForm((p) => ({ ...p, effectiveFrom: t }))}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Effective To (optional)</AppText>
              <TextField
                value={penaltyForm.effectiveTo}
                onChangeText={(t) => setPenaltyForm((p) => ({ ...p, effectiveTo: t }))}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Grace Period (days)</AppText>
              <TextField
                keyboardType="numeric"
                value={String(penaltyForm.gracePeriodDays)}
                onChangeText={(t) => setPenaltyForm((p) => ({ ...p, gracePeriodDays: Number(t) || 0 }))}
                placeholder="0"
              />
            </View>

            {penaltyForm.mode === "fixed" ? (
              <View style={{ gap: spacing.xs }}>
                <AppText variant="caption" color={colors.mutedForeground}>Fixed Amount (₹)</AppText>
                <TextField
                  keyboardType="decimal-pad"
                  value={penaltyForm.fixedAmount}
                  onChangeText={(t) => setPenaltyForm((p) => ({ ...p, fixedAmount: t }))}
                  placeholder="e.g., 500"
                />
              </View>
            ) : (
              <View style={{ gap: spacing.xs }}>
                <AppText variant="caption" color={colors.mutedForeground}>Percentage (%)</AppText>
                <TextField
                  keyboardType="decimal-pad"
                  value={penaltyForm.percent}
                  onChangeText={(t) => setPenaltyForm((p) => ({ ...p, percent: t }))}
                  placeholder="e.g., 2.5"
                />
              </View>
            )}

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Description (optional)</AppText>
              <TextField
                value={penaltyForm.description}
                onChangeText={(t) => setPenaltyForm((p) => ({ ...p, description: t }))}
                placeholder="Brief description"
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.destructive}>Reason (required)</AppText>
              <TextField
                value={penaltyForm.reason}
                onChangeText={(t) => setPenaltyForm((p) => ({ ...p, reason: t }))}
                placeholder="Why is this change being made?"
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Button label="Cancel" variant="outline" onPress={() => setShowPenaltyForm(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Create" icon={Plus} onPress={handleCreatePenaltyConfig} loading={createPenaltyConfigMutation.isPending} />
              </View>
            </View>
          </View>
        </Card>
      )}

      {penaltyConfigsQuery.isLoading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={80} radius={radius.md} />
          <Skeleton height={80} radius={radius.md} />
        </View>
      ) : penaltyConfigsQuery.isError ? (
        <AlertBanner tone="danger" message={errorMessage(penaltyConfigsQuery.error)} actionLabel="Retry" onAction={() => void penaltyConfigsQuery.refetch()} />
      ) : (penaltyConfigsQuery.data ?? []).length === 0 ? (
        <EmptyState icon={Settings} title="No penalty configurations" description="Create your first penalty configuration above." />
      ) : (
        <FlatList
          data={penaltyConfigsQuery.data ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <PenaltyConfigRow config={item} colors={colors} spacing={spacing} radius={radius} />}
          ListEmptyComponent={<EmptyState icon={Settings} title="No configurations" />}
        />
      )}
    </Card>
  );
}

function InterestConfigRow({ config, colors, spacing, radius }: { config: InterestConfig; colors: any; spacing: any; radius: any }) {
  const isActive = !config.effectiveTo || new Date(config.effectiveTo) >= new Date();
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="bodySmall" weight="600">{formatPercent(config.annualRateBasisPoints)} annual</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>Config v{config.version} • {config.dayCountConvention} • {config.roundingPolicy}</AppText>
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