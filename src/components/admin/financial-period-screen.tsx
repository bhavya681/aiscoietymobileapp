import { AlertCircle, FileText, Lock, LockOpen, Send, ShieldAlert } from "lucide-react-native";
import { useState } from "react";
import { Alert, FlatList, ScrollView, StyleSheet, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { IconButton } from "@/components/common/misc";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, isPlatformAdmin, useAuthStore } from "@/store/auth-store";
import type { FinancialPeriod, OverrideOperation, OverrideRequest } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatDate, formatMonth } from "@/utils/format";

import { useFinancialPeriods, useLockExpiredFinancialPeriods, useRequestOverride, useOverrideRequests, useReviewOverride, useOverrideRequestsForReview } from "@/features/financial-periods/queries";

const OVERRIDE_OPERATIONS: { key: OverrideOperation; label: string }[] = [
  { key: "bill_generation", label: "Bill Generation" },
  { key: "bill_modification", label: "Bill Modification" },
  { key: "payment_recording", label: "Payment Recording" },
  { key: "payment_reversal", label: "Payment Reversal" },
  { key: "interest_calculation", label: "Interest Calculation" },
  { key: "interest_waiver", label: "Interest Waiver" },
  { key: "penalty_application", label: "Penalty Application" },
  { key: "penalty_waiver", label: "Penalty Waiver" },
  { key: "balance_restoration", label: "Balance Restoration" },
  { key: "financial_correction", label: "Financial Correction" },
];

const STATUS_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "pending" as const, label: "Pending" },
  { key: "approved" as const, label: "Approved" },
  { key: "rejected" as const, label: "Rejected" },
  { key: "expired" as const, label: "Expired" },
  { key: "used" as const, label: "Used" },
];

type StatusFilter = "all" | "pending" | "approved" | "rejected" | "expired" | "used";

export function FinancialPeriodScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);
  const platformAdmin = isPlatformAdmin(me);

  const societyId = me?.activeSociety?._id;
  const periodsQuery = useFinancialPeriods({ societyId: societyId ?? "" });
  const lockMutation = useLockExpiredFinancialPeriods();
  const requestOverrideMutation = useRequestOverride();
  const overrideRequestsQuery = useOverrideRequests();
  const reviewOverrideMutation = useReviewOverride();
  const overrideRequestsForReviewQuery = useOverrideRequestsForReview({ societyId: societyId ?? "" });

  const [activeTab, setActiveTab] = useState<"periods" | "myRequests" | "review">("periods");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [requestForm, setRequestForm] = useState({
    financialPeriodId: "",
    operation: "bill_generation" as OverrideOperation,
    reason: "",
    affectedRecordIds: "",
    maxUses: 1,
    expiresInHours: 24,
  });
  const [selectedRequest, setSelectedRequest] = useState<OverrideRequest | null>(null);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");
  const [reviewReason, setReviewReason] = useState("");

  if (!canManage && !platformAdmin) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Financial Periods" subtitle="Period locking and overrides" onBack={onBack} />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={ShieldAlert}
            title="Admin access only"
            description="This area is limited to society admins or platform administrators."
            actionLabel="Go back"
            onAction={onBack}
          />
        </Card>
      </Screen>
    );
  }

  const tabs = platformAdmin
    ? [
        { key: "periods" as const, label: "Periods" },
        { key: "myRequests" as const, label: "My Requests" },
        { key: "review" as const, label: "Review Requests" },
      ]
    : [
        { key: "periods" as const, label: "Periods" },
        { key: "myRequests" as const, label: "My Requests" },
      ];

  const handleLockPeriods = async () => {
    try {
      const result = await lockMutation.mutateAsync();
      setNotice(`Locked ${result.lockedCount} financial periods.`);
      void periodsQuery.refetch();
    } catch (error) {
      Alert.alert("Locking failed", errorMessage(error));
    }
  };

  const handleSubmitOverrideRequest = async () => {
    if (!requestForm.financialPeriodId) {
      Alert.alert("Period required", "Please select a financial period.");
      return;
    }
    if (!requestForm.reason || requestForm.reason.trim().length < 10) {
      Alert.alert("Reason required", "Please provide a detailed reason (minimum 10 characters).");
      return;
    }
    try {
      await requestOverrideMutation.mutateAsync({
        financialPeriodId: requestForm.financialPeriodId,
        operation: requestForm.operation,
        reason: requestForm.reason.trim(),
        affectedRecordIds: requestForm.affectedRecordIds.split(",").map((s) => s.trim()).filter(Boolean),
        maxUses: requestForm.maxUses,
        expiresInHours: requestForm.expiresInHours,
      });
      setNotice("Override request submitted for platform admin review.");
      setShowRequestForm(false);
      setRequestForm({
        financialPeriodId: "",
        operation: "bill_generation",
        reason: "",
        affectedRecordIds: "",
        maxUses: 1,
        expiresInHours: 24,
      });
      void overrideRequestsQuery.refetch();
    } catch (error) {
      Alert.alert("Submission failed", errorMessage(error));
    }
  };

  const handleReview = (request: OverrideRequest, action: "approve" | "reject") => {
    setSelectedRequest(request);
    setReviewAction(action);
    setReviewReason("");
  };

  const handleConfirmReview = async () => {
    if (!selectedRequest) return;
    if (!reviewReason.trim() || reviewReason.trim().length < 10) {
      Alert.alert("Reason required", "Please provide a detailed review reason (minimum 10 characters).");
      return;
    }
    try {
      await reviewOverrideMutation.mutateAsync({
        requestId: selectedRequest._id,
        action: reviewAction,
        reason: reviewReason.trim(),
      });
      setNotice(`Override request ${reviewAction}d successfully.`);
      setSelectedRequest(null);
      void overrideRequestsForReviewQuery.refetch();
    } catch (error) {
      Alert.alert("Review failed", errorMessage(error));
    }
  };

  return (
    <Screen>
      <ScreenHeader showBack title="Financial Periods" subtitle="Period locking and override requests" onBack={onBack} />

      {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}
      {lockMutation.isError && <AlertBanner tone="danger" message={errorMessage(lockMutation.error)} actionLabel="Dismiss" onAction={() => lockMutation.reset()} />}
      {requestOverrideMutation.isError && <AlertBanner tone="danger" message={errorMessage(requestOverrideMutation.error)} actionLabel="Dismiss" onAction={() => requestOverrideMutation.reset()} />}
      {reviewOverrideMutation.isError && <AlertBanner tone="danger" message={errorMessage(reviewOverrideMutation.error)} actionLabel="Dismiss" onAction={() => reviewOverrideMutation.reset()} />}

      <SegmentedControl options={tabs} value={activeTab} onChange={setActiveTab} />

      {activeTab === "periods" && (
        <PeriodsTab
          colors={colors}
          spacing={spacing}
          radius={radius}
          periodsQuery={periodsQuery}
          lockMutation={lockMutation}
          onLock={handleLockPeriods}
          platformAdmin={platformAdmin}
        />
      )}

      {activeTab === "myRequests" && (
        <MyRequestsTab
          colors={colors}
          spacing={spacing}
          radius={radius}
          overrideRequestsQuery={overrideRequestsQuery}
          showRequestForm={showRequestForm}
          setShowRequestForm={setShowRequestForm}
          requestForm={requestForm}
          setRequestForm={setRequestForm}
          requestOverrideMutation={requestOverrideMutation}
          handleSubmit={handleSubmitOverrideRequest}
          lockedPeriodIds={periodsQuery.data?.periods.filter((p) => p.status === "locked").map((p) => p._id) ?? []}
        />
      )}

      {activeTab === "review" && platformAdmin && (
        <ReviewTab
          colors={colors}
          spacing={spacing}
          radius={radius}
          overrideRequestsForReviewQuery={overrideRequestsForReviewQuery}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          reviewOverrideMutation={reviewOverrideMutation}
          handleReview={handleReview}
          selectedRequest={selectedRequest}
          reviewAction={reviewAction}
          reviewReason={reviewReason}
          setReviewReason={setReviewReason}
          handleConfirmReview={handleConfirmReview}
          onCloseReview={() => { setSelectedRequest(null); setReviewReason(""); }}
        />
      )}
    </Screen>
  );
}

function PeriodsTab({
  colors,
  spacing,
  radius,
  periodsQuery,
  lockMutation,
  onLock,
  platformAdmin,
}: {
  colors: any;
  spacing: any;
  radius: any;
  periodsQuery: ReturnType<typeof useFinancialPeriods>;
  lockMutation: ReturnType<typeof useLockExpiredFinancialPeriods>;
  onLock: () => void;
  platformAdmin: boolean;
}) {
  if (periodsQuery.isLoading && periodsQuery.data === undefined) {
    return (
      <View style={{ padding: spacing.xl, gap: spacing.lg }}>
        <Skeleton height={80} radius={radius.md} />
        <Skeleton height={80} radius={radius.md} />
      </View>
    );
  }

  if (periodsQuery.isError) {
    return (
      <View style={{ padding: spacing.xl }}>
        <AlertBanner tone="danger" message={errorMessage(periodsQuery.error)} actionLabel="Retry" onAction={() => void periodsQuery.refetch()} />
      </View>
    );
  }

  const periods = periodsQuery.data?.periods ?? [];

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      {platformAdmin && (
        <Card style={{ gap: spacing.md, backgroundColor: colors.warningSoft }}>
          <SectionHeader title="Platform Actions" />
          <Button label="Lock Expired Periods" icon={Lock} variant="outline" onPress={onLock} loading={lockMutation.isPending} disabled={lockMutation.isPending} />
          <AppText variant="caption" color={colors.mutedForeground}>
            Automatically locks all expired financial periods across all societies.
          </AppText>
        </Card>
      )}

      <SectionHeader title={platformAdmin ? "All Financial Periods" : "Society Financial Periods"} />

      {periods.length === 0 ? (
        <EmptyState icon={FileText} title="No financial periods" description="Periods are created automatically or by platform administrators." />
      ) : (
        <FlatList<FinancialPeriod>
          data={periods}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <PeriodRow period={item} colors={colors} spacing={spacing} radius={radius} />}
          ListEmptyComponent={<EmptyState icon={FileText} title="No periods" />}
        />
      )}
    </ScrollView>
  );
}

function PeriodRow({
  period,
  colors,
  spacing,
  radius,
}: {
  period: FinancialPeriod;
  colors: any;
  spacing: any;
  radius: any;
}) {
  const isLocked = period.status === "locked";
  const periodLabel = `${formatMonth(period.periodStart)} ${period.financialYear}`;

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="bodySmall" weight="600">{periodLabel}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>Month {period.month} • {period.financialYear}</AppText>
        </View>
        <Badge label={isLocked ? "Locked" : "Open"} tone={isLocked ? "danger" : "success"} size="md" />
      </View>

      <View style={{ flexDirection: "row", gap: spacing.lg, flexWrap: "wrap" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Period Start</AppText>
          <AppText variant="caption">{formatDate(period.periodStart)}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Period End</AppText>
          <AppText variant="caption">{formatDate(period.periodEnd)}</AppText>
        </View>
        {period.lockedAt && (
          <View style={{ gap: 2 }}>
            <AppText variant="micro" color={colors.mutedForeground}>Locked At</AppText>
            <AppText variant="caption">{formatDate(period.lockedAt)}</AppText>
          </View>
        )}
        {period.lockedBy && (
          <View style={{ gap: 2 }}>
            <AppText variant="micro" color={colors.mutedForeground}>Locked By</AppText>
            <AppText variant="caption">{period.lockedBy}</AppText>
          </View>
        )}
      </View>
    </Card>
  );
}

function MyRequestsTab({
  colors,
  spacing,
  radius,
  overrideRequestsQuery,
  showRequestForm,
  setShowRequestForm,
  requestForm,
  setRequestForm,
  requestOverrideMutation,
  handleSubmit,
  lockedPeriodIds,
}: {
  colors: any;
  spacing: any;
  radius: any;
  overrideRequestsQuery: ReturnType<typeof useOverrideRequests>;
  showRequestForm: boolean;
  setShowRequestForm: (show: boolean) => void;
  requestForm: {
    financialPeriodId: string;
    operation: OverrideOperation;
    reason: string;
    affectedRecordIds: string;
    maxUses: number;
    expiresInHours: number;
  };
  setRequestForm: React.Dispatch<React.SetStateAction<any>>;
  requestOverrideMutation: ReturnType<typeof useRequestOverride>;
  handleSubmit: () => void;
  lockedPeriodIds: string[];
}) {
  if (overrideRequestsQuery.isLoading && overrideRequestsQuery.data === undefined) {
    return (
      <View style={{ padding: spacing.xl, gap: spacing.lg }}>
        <Skeleton height={80} radius={radius.md} />
        <Skeleton height={80} radius={radius.md} />
      </View>
    );
  }

  if (overrideRequestsQuery.isError) {
    return (
      <View style={{ padding: spacing.xl }}>
        <AlertBanner tone="danger" message={errorMessage(overrideRequestsQuery.error)} actionLabel="Retry" onAction={() => void overrideRequestsQuery.refetch()} />
      </View>
    );
  }

  const requests = overrideRequestsQuery.data?.requests ?? [];

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="My Override Requests" />
        <Button label="New Request" icon={Send} variant="outline" size="sm" onPress={() => setShowRequestForm(true)} disabled={lockedPeriodIds.length === 0} />
      </View>

      {lockedPeriodIds.length === 0 && (
        <Card style={{ backgroundColor: colors.warningSoft, gap: spacing.sm }}>
          <AppText variant="bodySmall" weight="600">No Locked Periods</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            Override requests can only be made for locked financial periods. Contact a platform administrator to lock periods.
          </AppText>
        </Card>
      )}

      {showRequestForm && (
        <Card style={{ gap: spacing.md, backgroundColor: colors.muted }}>
          <SectionHeader title="New Override Request" />
          <View style={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Financial Period</AppText>
              <TextField
                value={requestForm.financialPeriodId}
                onChangeText={(t) => setRequestForm((p: typeof requestForm) => ({ ...p, financialPeriodId: t }))}
                placeholder="Enter locked period ID"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Operation</AppText>
              <SegmentedControl
                options={OVERRIDE_OPERATIONS}
                value={requestForm.operation}
                onChange={(v) => setRequestForm((p: typeof requestForm) => ({ ...p, operation: v }))}
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.destructive}>Reason (min 10 chars)</AppText>
              <TextField
                value={requestForm.reason}
                onChangeText={(t) => setRequestForm((p: typeof requestForm) => ({ ...p, reason: t }))}
                placeholder="Detailed reason for override request..."
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color={colors.mutedForeground}>Affected Record IDs (comma-separated, optional)</AppText>
              <TextField
                value={requestForm.affectedRecordIds}
                onChangeText={(t) => setRequestForm((p: typeof requestForm) => ({ ...p, affectedRecordIds: t }))}
                placeholder="bill_123, bill_456"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <AppText variant="caption" color={colors.mutedForeground}>Max Uses</AppText>
                <TextField
                  keyboardType="numeric"
                  value={String(requestForm.maxUses)}
                  onChangeText={(t) => setRequestForm((p: typeof requestForm) => ({ ...p, maxUses: Number(t) || 1 }))}
                  placeholder="1"
                />
              </View>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <AppText variant="caption" color={colors.mutedForeground}>Expires In (hours)</AppText>
                <TextField
                  keyboardType="numeric"
                  value={String(requestForm.expiresInHours)}
                  onChangeText={(t) => setRequestForm((p: typeof requestForm) => ({ ...p, expiresInHours: Number(t) || 24 }))}
                  placeholder="24"
                />
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Button label="Cancel" variant="outline" onPress={() => setShowRequestForm(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Submit Request" icon={Send} onPress={handleSubmit} loading={requestOverrideMutation.isPending} disabled={requestOverrideMutation.isPending} />
              </View>
            </View>
          </View>
        </Card>
      )}

      {requests.length === 0 ? (
        <EmptyState icon={FileText} title="No override requests" description="Submit a request for a locked period above." />
      ) : (
        <FlatList<OverrideRequest>
          data={requests}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <OverrideRequestRow request={item} colors={colors} spacing={spacing} radius={radius} />}
          ListEmptyComponent={<EmptyState icon={FileText} title="No requests" />}
        />
      )}
    </ScrollView>
  );
}

function OverrideRequestRow({
  request,
  colors,
  spacing,
  radius,
}: {
  request: OverrideRequest;
  colors: any;
  spacing: any;
  radius: any;
}) {
  const statusMeta = getOverrideStatusMeta(request.status);
  const operationLabel = OVERRIDE_OPERATIONS.find((o) => o.key === request.requestedOperation)?.label ?? request.requestedOperation;

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ gap: 2, flex: 1 }}>
          <AppText variant="bodySmall" weight="600">{operationLabel}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>Period: {request.financialPeriodId.slice(-8)}</AppText>
        </View>
        <Badge label={statusMeta.label} tone={statusMeta.tone} size="md" />
      </View>

      <View style={{ flexDirection: "row", gap: spacing.lg, flexWrap: "wrap" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Status</AppText>
          <AppText variant="caption">{statusMeta.label}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Max Uses</AppText>
          <AppText variant="caption">{request.maxUses}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Expires</AppText>
          <AppText variant="caption">{formatDate(request.expiresAt)}</AppText>
        </View>
      </View>

      <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
        <AppText variant="micro" color={colors.mutedForeground}>Reason</AppText>
        <AppText variant="caption">{request.reason}</AppText>
      </View>

      {request.status === "approved" && request.useCount > 0 && (
        <View style={{ gap: spacing.xs, marginTop: spacing.xs, paddingTop: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
          <AppText variant="micro" color={colors.mutedForeground}>Used {request.useCount} of {request.maxUses} times</AppText>
        </View>
      )}

      {request.reviewedAt && (
        <View style={{ gap: spacing.xs, marginTop: spacing.xs, paddingTop: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
          <AppText variant="micro" color={colors.mutedForeground}>Reviewed {request.status} at {formatDate(request.reviewedAt)}</AppText>
          {request.reviewReason && <AppText variant="caption" color={colors.mutedForeground}>Review reason: {request.reviewReason}</AppText>}
        </View>
      )}
    </Card>
  );
}

function getOverrideStatusMeta(status: string): { label: string; tone: "success" | "warning" | "danger" | "neutral" } {
  switch (status) {
    case "approved":
      return { label: "Approved", tone: "success" };
    case "rejected":
      return { label: "Rejected", tone: "danger" };
    case "expired":
      return { label: "Expired", tone: "neutral" };
    case "used":
      return { label: "Used", tone: "success" };
    case "pending":
    default:
      return { label: "Pending", tone: "warning" };
  }
}

function ReviewTab({
  colors,
  spacing,
  radius,
  overrideRequestsForReviewQuery,
  statusFilter,
  setStatusFilter,
  reviewOverrideMutation,
  handleReview,
  selectedRequest,
  reviewAction,
  reviewReason,
  setReviewReason,
  handleConfirmReview,
  onCloseReview,
}: {
  colors: any;
  spacing: any;
  radius: any;
  overrideRequestsForReviewQuery: ReturnType<typeof useOverrideRequestsForReview>;
  statusFilter: StatusFilter;
  setStatusFilter: (f: StatusFilter) => void;
  reviewOverrideMutation: ReturnType<typeof useReviewOverride>;
  handleReview: (request: OverrideRequest, action: "approve" | "reject") => void;
  selectedRequest: OverrideRequest | null;
  reviewAction: "approve" | "reject";
  reviewReason: string;
  setReviewReason: (r: string) => void;
  handleConfirmReview: () => void;
  onCloseReview: () => void;
}) {
  if (overrideRequestsForReviewQuery.isLoading && overrideRequestsForReviewQuery.data === undefined) {
    return (
      <View style={{ padding: spacing.xl, gap: spacing.lg }}>
        <Skeleton height={80} radius={radius.md} />
        <Skeleton height={80} radius={radius.md} />
      </View>
    );
  }

  if (overrideRequestsForReviewQuery.isError) {
    return (
      <View style={{ padding: spacing.xl }}>
        <AlertBanner tone="danger" message={errorMessage(overrideRequestsForReviewQuery.error)} actionLabel="Retry" onAction={() => void overrideRequestsForReviewQuery.refetch()} />
      </View>
    );
  }

  const requests = overrideRequestsForReviewQuery.data?.requests ?? [];
  const filteredRequests = statusFilter === "all" ? requests : requests.filter((r: OverrideRequest) => r.status === statusFilter);

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader title="Review Override Requests" />
        <SegmentedControl options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} />
      </View>

      {filteredRequests.length === 0 ? (
        <EmptyState icon={FileText} title={statusFilter === "pending" ? "No pending requests" : `No ${statusFilter} requests`} description={statusFilter === "pending" ? "All caught up!" : "Try a different filter."} />
      ) : (
        <FlatList<OverrideRequest>
          data={filteredRequests}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <ReviewRequestRow request={item} colors={colors} spacing={spacing} radius={radius} onReview={handleReview} />}
          ListEmptyComponent={<EmptyState icon={FileText} title="No requests" />}
        />
      )}

      {selectedRequest && (
        <ReviewModal
          visible
          request={selectedRequest}
          reviewAction={reviewAction}
          reviewReason={reviewReason}
          setReviewReason={setReviewReason}
          onConfirm={handleConfirmReview}
          onClose={onCloseReview}
          loading={reviewOverrideMutation.isPending}
        />
      )}
    </ScrollView>
  );
}

function ReviewRequestRow({
  request,
  colors,
  spacing,
  radius,
  onReview,
}: {
  request: OverrideRequest;
  colors: any;
  spacing: any;
  radius: any;
  onReview: (request: OverrideRequest, action: "approve" | "reject") => void;
}) {
  const statusMeta = getOverrideStatusMeta(request.status);
  const operationLabel = OVERRIDE_OPERATIONS.find((o) => o.key === request.requestedOperation)?.label ?? request.requestedOperation;
  const requesterName = (request.requestedBy as any)?.name ?? "Unknown";
  const periodName = (request.financialPeriodId as any)?.month ? `${(request.financialPeriodId as any).month} ${(request.financialPeriodId as any).financialYear}` : request.financialPeriodId.slice(-8);

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ gap: 2, flex: 1 }}>
          <AppText variant="bodySmall" weight="600">{operationLabel}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>Period: {periodName}</AppText>
          <AppText variant="micro" color={colors.mutedForeground}>Requested by: {requesterName}</AppText>
        </View>
        <Badge label={statusMeta.label} tone={statusMeta.tone} size="md" />
      </View>

      <View style={{ flexDirection: "row", gap: spacing.lg, flexWrap: "wrap" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Max Uses</AppText>
          <AppText variant="caption">{request.maxUses}</AppText>
        </View>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Expires</AppText>
          <AppText variant="caption">{formatDate(request.expiresAt)}</AppText>
        </View>
      </View>

      <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
        <AppText variant="micro" color={colors.mutedForeground}>Reason</AppText>
        <AppText variant="caption">{request.reason}</AppText>
      </View>

      {request.status === "pending" && (
        <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button label="Approve" icon={LockOpen} variant="outline" onPress={() => onReview(request, "approve")} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Reject" icon={Lock} onPress={() => onReview(request, "reject")} />
          </View>
        </View>
      )}
    </Card>
  );
}

function ReviewModal({
  visible,
  request,
  reviewAction,
  reviewReason,
  setReviewReason,
  onConfirm,
  onClose,
  loading,
}: {
  visible: boolean;
  request: OverrideRequest;
  reviewAction: "approve" | "reject";
  reviewReason: string;
  setReviewReason: (r: string) => void;
  onConfirm: () => void;
  onClose: () => void;
  loading: boolean;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const operationLabel = OVERRIDE_OPERATIONS.find((o) => o.key === request.requestedOperation)?.label ?? request.requestedOperation;

  if (!visible) return null;

  return (
    <View style={styles.modalOverlay}>
      <View style={[styles.modal, { backgroundColor: colors.card, borderRadius: radius.xl }]}>
        <View style={styles.modalHeader}>
          <AppText variant="label" weight="700">{reviewAction === "approve" ? "Approve" : "Reject"} Override Request</AppText>
          <IconButton icon={AlertCircle} onPress={onClose} accessibilityLabel="Close" />
        </View>

        <View style={styles.modalBody}>
          <View style={{ gap: spacing.xs, marginBottom: spacing.md, paddingBottom: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
            <AppText variant="bodySmall" weight="600">{operationLabel}</AppText>
            <AppText variant="caption" color={colors.mutedForeground}>Period: {request.financialPeriodId.slice(-8)}</AppText>
            <AppText variant="micro" color={colors.mutedForeground}>Requested by: {request.requestedBy}</AppText>
          </View>

          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" color={colors.destructive}>Reason (min 10 chars)</AppText>
            <TextField
              value={reviewReason}
              onChangeText={setReviewReason}
              placeholder={`${reviewAction === "approve" ? "Approval" : "Rejection"} reason...`}
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Button label="Cancel" variant="outline" onPress={onClose} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={reviewAction === "approve" ? "Approve" : "Reject"} icon={reviewAction === "approve" ? LockOpen : Lock} onPress={onConfirm} loading={loading} />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    maxHeight: "85%",
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalBody: {
    gap: 12,
  },
});