import { Building2, Clock, Users, Wallet, FileText, AlertTriangle, TrendingUp, History, Activity, ChevronRight } from "lucide-react-native";
import { ScrollView, StyleSheet, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { MetricTile } from "@/components/dashboard/metric-tile";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { useAdminCharts, useAdminSummary, useFinancialSummary } from "@/features/admin/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate } from "@/utils/format";

function moneyValue(value: unknown): { rupees: number; isString: boolean } {
  if (typeof value === "string") return { rupees: 0, isString: true };
  if (typeof value === "number" && Number.isFinite(value)) return { rupees: value / 100, isString: false };
  return { rupees: 0, isString: false };
}

function displayMoney(value: unknown, fallback = "\u20B9\u2014"): string {
  const m = moneyValue(value);
  if (m.isString) return String(value);
  return m.rupees === 0 && value === undefined ? fallback : formatCurrency(m.rupees);
}

export function SocietyOverviewScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const summary = useFinancialSummary();
  const charts = useAdminCharts();
  const adminSummary = useAdminSummary();

  const loading = summary.isLoading || charts.isLoading || adminSummary.isLoading;
  const error = summary.error || charts.error || adminSummary.error;
  const data = summary.data ?? {};
  const chartData = charts.data ?? {};
  const adminData = adminSummary.data ?? {};

  const totalMembers =
    adminData.members ?? data.totalMembers ?? data.members ?? data.activeMembers ?? 0;
  const totalBills = adminData.bills?.total ?? data.totalBills ?? data.bills ?? data.billsIssued ?? 0;
  const totalBilled = displayMoney(
    adminData.bills?.billedPaise ?? data.totalBilled ?? data.totalBilledPaise ?? data.billed ?? 0
  );
  const totalCollected = displayMoney(
    adminData.bills?.collectedPaise ?? data.totalCollected ?? data.totalCollectedPaise ?? data.collected ?? 0
  );
  const totalOutstanding = displayMoney(
    adminData.bills?.outstandingPaise ?? data.totalOutstanding ?? data.totalOutstandingPaise ?? data.outstanding ?? 0
  );
  const collectionRate =
    (adminData.bills?.billedPaise && adminData.bills?.collectedPaise
      ? (adminData.bills.collectedPaise / adminData.bills.billedPaise) * 100
      : 0) ||
    (data.collectionRate ??
      data.collectionPercentage ??
      data.collectionRatePercent ??
      0);

  const chartList: Array<{ period: string; billed: number; collected: number; outstanding: number }> =
    Array.isArray(chartData?.points) ? chartData.points : Array.isArray(chartData?.periods) ? chartData.periods : [];
  const monthlyList: Array<{ period: string; collected: number }> =
    Array.isArray(data?.monthlyData) ? data.monthlyData.map((m: any) => ({ period: m.month ?? m.monthKey, collected: m.incoming ?? 0 })) :
    Array.isArray(chartData?.monthly) ? chartData.monthly : [];

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Overview" subtitle="Society dashboard" onBack={onBack} />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={Building2}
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
      <ScreenHeader padded showBack title="Overview" subtitle="Society dashboard" onBack={onBack} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.xl }}
        showsVerticalScrollIndicator={false}

      >
        {loading ? (
          <View style={{ padding: spacing.xl, gap: spacing.lg }}>
            <View style={{ height: 112, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border }} />
            <View style={{ height: 88, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border }} />
          </View>
        ) : error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => { void summary.refetch(); void charts.refetch(); void adminSummary.refetch(); }} />
        ) : (
          <>
            <View style={{ gap: spacing.md }}>
              <MetricTile
                label="Total Members"
                value={String(totalMembers)}
                icon={Users}
                tone="primary"
              />
              <MetricTile
                label="Bills Issued"
                value={String(totalBills)}
                icon={FileText}
                tone="success"
              />
              <MetricTile
                label="Total Billed"
                value={totalBilled}
                icon={Wallet}
                tone="warning"
              />
              <MetricTile
                label="Total Collected"
                value={totalCollected}
                icon={Wallet}
                tone="success"
              />
              <MetricTile
                label="Outstanding"
                value={totalOutstanding}
                icon={AlertTriangle}
                tone={Number(totalOutstanding.replace(/[^\d.-]/g, "")) > 0 ? "danger" : "success"}
              />
              <MetricTile
                label="Collection %"
                value={Number(collectionRate).toFixed(1)}
                icon={TrendingUp}
                tone={collectionRate >= 90 ? "success" : collectionRate >= 70 ? "warning" : "danger"}
              />
            </View>

            <View style={{ gap: spacing.md }}>
              <SectionHeader title="Collection trends" />
              <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, padding: spacing.lg, gap: spacing.md }}>
                {monthlyList.length > 0 ? (
                  monthlyList.map((item) => (
                    <View key={item.period} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
                      <AppText variant="bodySmall" weight="600">{item.period}</AppText>
                      <AppText variant="bodySmall" weight="700" color={colors.success}>{formatCurrency(item.collected / 100)}</AppText>
                    </View>
                  ))
                ) : (
                  <EmptyState icon={Activity} title="No chart data" description="Monthly collection data is not available yet." compact />
                )}
              </View>
            </View>

            <View style={{ gap: spacing.md }}>
              <SectionHeader title="Period-wise billing" />
              <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, padding: spacing.lg, gap: spacing.md }}>
                {chartList.length > 0 ? (
                  chartList.map((item) => (
                    <View key={item.period} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
                      <View style={{ gap: 2 }}>
                        <AppText variant="bodySmall" weight="600">{item.period}</AppText>
                        <AppText variant="caption" color={colors.mutedForeground}>Period details</AppText>
                      </View>
                      <View style={{ alignItems: "flex-end", gap: 4 }}>
                        <AppText variant="caption" color={colors.mutedForeground}>Billed</AppText>
                        <AppText variant="bodySmall" weight="700">{formatCurrency(item.billed / 100)}</AppText>
                      </View>
                    </View>
                  ))
                ) : (
                  <EmptyState icon={FileText} title="No billing periods" description="Period-wise amounts are not available yet." compact />
                )}
              </View>
            </View>

            <SectionHeader title="Recent activity" />
            <Card>
              <EmptyState
                icon={History}
                title="No recent activity"
                description="Activity will appear here as members interact with bills and payments."
                compact
              />
            </Card>

            <SectionHeader title="Society info" />
            <Card>
              <View style={{ gap: spacing.md }}>
                <View style={{ flexDirection: "row", gap: spacing.md }}>
                  <View style={{ flex: 1, gap: 4, padding: spacing.md, backgroundColor: "transparent", borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: "transparent" }}>
                    <AppText variant="micro" color={colors.mutedForeground} weight="600">Society</AppText>
                    <AppText variant="bodySmall" weight="600" color={colors.foreground}>{me?.activeSociety?.name || "Not set"}</AppText>
                  </View>
                  <View style={{ flex: 1, gap: 4, padding: spacing.md, backgroundColor: "transparent", borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: "transparent" }}>
                    <AppText variant="micro" color={colors.mutedForeground} weight="600">Your Role</AppText>
                    <AppText variant="bodySmall" weight="600" color={colors.foreground}>{me?.activeSociety?.role === "owner" ? "Owner" : me?.activeSociety?.role === "admin" ? "Admin" : "Resident"}</AppText>
                  </View>
                </View>
                <View style={{ flexDirection: "row", gap: spacing.md }}>
                  <View style={{ flex: 1, gap: 4, padding: spacing.md, backgroundColor: "transparent", borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: "transparent" }}>
                    <AppText variant="micro" color={colors.mutedForeground} weight="600">Flat</AppText>
                    <AppText variant="bodySmall" weight="600" color={colors.foreground}>{me?.activeSociety?.flat || "Not assigned"}</AppText>
                  </View>
                  <View style={{ flex: 1, gap: 4, padding: spacing.md, backgroundColor: "transparent", borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: "transparent" }}>
                    <AppText variant="micro" color={colors.mutedForeground} weight="600">Status</AppText>
                    <AppText variant="bodySmall" weight="600" color={colors.success}>Active</AppText>
                  </View>
                </View>
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}


