import {
  AlertTriangle,
  Activity,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Grid,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { Sheet } from "@/components/common/sheet";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { MetricTile } from "@/components/dashboard/metric-tile";
import {
  usePlatformAlerts,
  usePlatformAnalytics,
  usePlatformAudit,
  usePlatformDashboard,
  useFinancialPeriods,
  usePlatformHealth,
  usePlatformInterest,
  usePlatformPayments,
  usePlatformReversals,
  usePlatformSocieties,
  usePlatformSocietyDetail,
  usePlatformUsers,
  usePlatformWaivers,
  useSetPlatformAdmin,
  useVerifyPlatformPayment,
} from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import type {
  PlatformAlert,
  PlatformPayment,
  PlatformSociety,
  PlatformUser,
} from "@/types/api";
import { errorMessage } from "@/utils/errors";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatMonth,
  paymentMethodLabel,
  titleCase,
} from "@/utils/format";

type PlatformTab =
  | "dashboard"
  | "societies"
  | "payments"
  | "insights"
  | "users"
  | "audit"
  | "interest"
  | "waivers"
  | "reversals"
  | "alerts"
  | "analytics"
  | "health"
  | "financial-periods";

const TABS: { key: PlatformTab; label: string; icon: any }[] = [
  { key: "dashboard", label: "Dashboard", icon: Grid },
  { key: "societies", label: "Societies", icon: Building2 },
  { key: "payments", label: "Payments", icon: Wallet },
  { key: "insights", label: "Insights", icon: BarChart3 },
  { key: "users", label: "Users", icon: Users },
  { key: "audit", label: "Audit", icon: ClipboardList },
  { key: "interest", label: "Interest", icon: TrendingUp },
  { key: "waivers", label: "Waivers", icon: ShieldAlert },
  { key: "reversals", label: "Reversals", icon: AlertTriangle },
  { key: "alerts", label: "Alerts", icon: Bell },
  { key: "analytics", label: "Analytics", icon: Activity },
  { key: "health", label: "Health", icon: ShieldCheck },
  { key: "financial-periods", label: "Periods", icon: Clock },
];

export function PlatformAdminScreen() {
  const { colors, spacing } = useAppTheme();
  const [tab, setTab] = useState<PlatformTab>("dashboard");

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.sm,
        paddingBottom: spacing.huge,
        gap: spacing.lg,
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        compact
        eyebrow="Platform Administration"
        title={TABS.find((t) => t.key === tab)?.label ?? "Dashboard"}
        subtitle="Operate across every society on the platform."
      />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {TABS.map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setTab(item.key)}
              style={({ pressed }) => [
                styles.tabPill,
                {
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primary : colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <item.icon
                size={15}
                color={active ? colors.primaryForeground : colors.foreground}
              />
              <AppText
                variant="label"
                weight="600"
                color={active ? colors.primaryForeground : colors.foreground}
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {tab === "dashboard" && <DashboardTab />}
      {tab === "societies" && <SocietiesTab />}
      {tab === "payments" && <PaymentsTab />}
      {tab === "insights" && <InsightsTab />}
      {tab === "users" && <UsersTab />}
      {tab === "audit" && <AuditTab />}
      {tab === "interest" && <InterestTab />}
      {tab === "waivers" && <WaiversTab />}
      {tab === "reversals" && <ReversalsTab />}
      {tab === "alerts" && <AlertsTab />}
      {tab === "analytics" && <AnalyticsTab />}
      {tab === "health" && <HealthTab />}
      {tab === "financial-periods" && <FinancialPeriodsTab />}
    </ScrollView>
  );
}

function DashboardTab() {
  const { colors, spacing } = useAppTheme();
  const dashboard = usePlatformDashboard();
  const alerts = usePlatformAlerts({ limit: 10 });

  const loading = dashboard.isLoading && !dashboard.data;

  return (
    <View style={{ gap: spacing.lg }}>
      {dashboard.isError && !dashboard.data ? (
        <Card>
          <ErrorState
            message={errorMessage(dashboard.error)}
            onRetry={() => void dashboard.refetch()}
          />
        </Card>
      ) : loading ? (
        <DashboardSkeleton />
      ) : dashboard.data ? (
        <>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <MetricTile
              icon={Building2}
              label="Societies"
              value={String(dashboard.data.overview.totalSocieties)}
              hint={`${dashboard.data.overview.activeMembers} active members`}
              tone="primary"
            />
            <MetricTile
              icon={Users}
              label="Users"
              value={String(dashboard.data.overview.totalUsers)}
              hint={Object.entries(dashboard.data.usersByRole)
                .map(([role, count]) => `${count} ${role}`)
                .join(" · ")}
              tone="primary"
            />
          </View>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <MetricTile
              icon={Wallet}
              label="Collected"
              value={dashboard.data.overview.totalCollected}
              hint={`${dashboard.data.overview.totalPayments} payments`}
              tone="success"
            />
            <MetricTile
              icon={AlertTriangle}
              label="Outstanding"
              value={dashboard.data.overview.totalOutstanding}
              hint={`Billed ${dashboard.data.overview.totalBilled}`}
              tone="warning"
            />
          </View>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <MetricTile
              icon={RefreshCw}
              label="Interest due"
              value={dashboard.data.overview.interestDue}
              hint={`${dashboard.data.overview.interestCalculations} calculations`}
              tone="warning"
            />
            <MetricTile
              icon={ShieldCheck}
              label="Waived"
              value={dashboard.data.overview.interestWaived}
              hint={`${dashboard.data.overview.interestWaivers} waivers`}
              tone="muted"
            />
          </View>
        </>
      ) : null}

      <SectionHeader
        title="Alerts"
        caption={
          alerts.data
            ? `${alerts.data.summary.critical} critical · ${alerts.data.summary.warning} warning`
            : undefined
        }
      />
      {alerts.isLoading && !alerts.data ? (
        <Skeleton height={80} radius={14} />
      ) : alerts.data && alerts.data.alerts.list.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          {alerts.data.alerts.list.map((alert) => (
            <AlertRow key={alert.id} alert={alert} />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon={CheckCircle2}
            title="No active alerts"
            description="Platform signals look healthy."
            compact
          />
        </Card>
      )}
      {alerts.isError ? (
        <AppText variant="caption" color={colors.mutedForeground}>
          {errorMessage(alerts.error)}
        </AppText>
      ) : null}
    </View>
  );
}

function AlertRow({ alert }: { alert: PlatformAlert }) {
  const { colors, spacing } = useAppTheme();
  const tone =
    alert.severity === "critical"
      ? "danger"
      : alert.severity === "warning"
        ? "warning"
        : "info";

  return (
    <Card style={{ gap: spacing.xs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <AppText variant="bodySmall" weight="600" style={{ flex: 1 }}>
          {alert.title}
        </AppText>
        <Badge label={titleCase(alert.severity)} tone={tone} size="sm" />
      </View>
      <AppText variant="caption" color={colors.mutedForeground}>
        {alert.description}
      </AppText>
      <AppText variant="micro" color={colors.mutedForeground}>
        {titleCase(alert.category)} · {formatDateTime(alert.createdAt)}
      </AppText>
    </Card>
  );
}

function SocietiesTab() {
  const { spacing } = useAppTheme();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const societies = usePlatformSocieties({ search: search.trim() || undefined, limit: 50 });

  const rows = societies.data?.societies ?? [];

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        icon={Search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search societies by name or slug"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {societies.isLoading && !societies.data ? (
        <ListSkeleton />
      ) : societies.isError ? (
        <Card>
          <ErrorState
            message={errorMessage(societies.error)}
            onRetry={() => void societies.refetch()}
          />
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title={search ? "No matches" : "No societies yet"}
            description={search ? "Try a different search." : "Societies will appear here once created."}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {rows.map((society) => (
            <SocietyRow
              key={society._id}
              society={society}
              onPress={() => setSelectedId(society._id)}
            />
          ))}
        </View>
      )}

      <Sheet
        visible={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title="Society details"
        description="Members and financial position for this society."
      >
        {selectedId ? <SocietyDetail id={selectedId} /> : null}
      </Sheet>
    </View>
  );
}

function SocietyRow({
  society,
  onPress,
}: {
  society: PlatformSociety;
  onPress: () => void;
}) {
  const { colors, spacing } = useAppTheme();

  return (
    <Card onPress={onPress} style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            backgroundColor: colors.primarySoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Building2 size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <AppText variant="bodySmall" weight="600" numberOfLines={1}>
            {society.name}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
            {society.owner ? `Owner: ${society.owner.name}` : society.slug}
          </AppText>
        </View>
        <ChevronRight size={18} color={colors.mutedForeground} />
      </View>
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <Stat label="Members" value={String(society.memberCount)} />
        <Stat label="Bills" value={String(society.billCount)} />
        <Stat label="Outstanding" value={society.outstanding} />
        <Stat label="Collected" value={society.paymentAmount} />
      </View>
    </Card>
  );
}

function SocietyDetail({ id }: { id: string }) {
  const { colors, spacing } = useAppTheme();
  const detail = usePlatformSocietyDetail(id);

  if (detail.isLoading && !detail.data) {
    return <Skeleton height={220} radius={14} />;
  }

  if (detail.isError) {
    return (
      <ErrorState
        message={errorMessage(detail.error)}
        onRetry={() => void detail.refetch()}
      />
    );
  }

  if (!detail.data) {
    return null;
  }

  const { society, members, summary } = detail.data;

  return (
    <View style={{ gap: spacing.md }}>
      <Card style={{ gap: 4 }}>
        <AppText variant="body" weight="700">
          {society.name}
        </AppText>
        <AppText variant="caption" color={colors.mutedForeground}>
          {society.address || "No address"} · {society.slug}
        </AppText>
        <AppText variant="caption" color={colors.mutedForeground}>
          Monthly maintenance ₹{society.monthlyMaintenance}
        </AppText>
      </Card>

      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <MetricTile
          icon={Users}
          label="Members"
          value={String(summary.memberCount)}
          hint={`${summary.payments.total} payments`}
          tone="primary"
        />
        <MetricTile
          icon={Wallet}
          label="Outstanding"
          value={summary.bills.outstanding}
          hint={`Collected ${summary.bills.collected}`}
          tone="warning"
        />
      </View>

      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <MetricTile
          icon={AlertTriangle}
          label="Interest due"
          value={summary.bills.interestDue}
          hint={`${summary.interestCalculations.count} calculations`}
          tone="warning"
        />
        <MetricTile
          icon={ShieldCheck}
          label="Waived"
          value={summary.waivers.totalWaived}
          hint={`${summary.waivers.count} waivers`}
          tone="muted"
        />
      </View>

      <SectionHeader title="Members" caption={`${members.length}`} />
      {members.length === 0 ? (
        <EmptyState icon={Users} title="No members" compact />
      ) : (
        <View style={{ gap: spacing.sm }}>
          {members.map((member) => (
            <View
              key={member._id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                paddingVertical: spacing.sm,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="bodySmall" weight="600">
                  {member.user.name}
                </AppText>
                <AppText variant="micro" color={colors.mutedForeground} numberOfLines={1}>
                  {member.user.email}
                </AppText>
              </View>
              <View style={{ alignItems: "flex-end", gap: 2 }}>
                <Badge
                  label={titleCase(member.role)}
                  tone={member.role === "resident" ? "neutral" : "info"}
                  size="sm"
                />
                {member.flat ? (
                  <AppText variant="micro" color={colors.mutedForeground}>
                    {member.flat}
                  </AppText>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      )}

      {summary.interestConfigs.length > 0 ? (
        <>
          <SectionHeader title="Interest configuration" />
          <View style={{ gap: spacing.sm }}>
            {summary.interestConfigs.map((config) => (
              <Card key={config._id} style={{ gap: 2 }}>
                <AppText variant="bodySmall" weight="600">
                  v{config.version} · {(config.annualRateBasisPoints / 100).toFixed(2)}% p.a.
                </AppText>
                <AppText variant="caption" color={colors.mutedForeground}>
                  From {formatDate(config.effectiveFrom)} · {config.dayCountConvention}
                </AppText>
              </Card>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function PaymentsTab() {
  const { colors, spacing } = useAppTheme();
  const [status, setStatus] = useState<string>("");
  const [search, setSearch] = useState("");
  const payments = usePlatformPayments({
    status: status || undefined,
    reference: search.trim() || undefined,
    limit: 50,
  });
  const verify = useVerifyPlatformPayment();

  const rows = payments.data?.payments ?? [];

  const confirmVerify = (payment: PlatformPayment, verified: boolean) => {
    const label = verified ? "Approve" : "Reject";
    Alert.alert(
      `${label} payment?`,
      `${payment.user?.name ?? "This payment"} · ${payment.amount} against ${payment.billNumber}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: label,
          style: verified ? "default" : "destructive",
          onPress: () => {
            verify.mutate(
              {
                paymentId: payment._id,
                verificationStatus: verified ? "verified" : "rejected",
                reason: verified ? "Verified by platform admin" : "Rejected by platform admin",
              },
              {
                onError: (error) =>
                  Alert.alert("Could not update payment", errorMessage(error)),
              }
            );
          },
        },
      ]
    );
  };

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        icon={Search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search by bill number or transaction ID"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {[
          { key: "", label: "All" },
          { key: "pending", label: "Pending" },
          { key: "verified", label: "Verified" },
          { key: "rejected", label: "Rejected" },
        ].map((option) => {
          const active = status === option.key;
          return (
            <Pressable
              key={option.key || "all"}
              onPress={() => setStatus(option.key)}
              style={[
                styles.tabPill,
                {
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <AppText
                variant="label"
                weight="600"
                color={active ? colors.primaryForeground : colors.foreground}
              >
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {payments.isLoading && !payments.data ? (
        <ListSkeleton />
      ) : payments.isError ? (
        <Card>
          <ErrorState
            message={errorMessage(payments.error)}
            onRetry={() => void payments.refetch()}
          />
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={Wallet} title="No payments" description="No payments match these filters." />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {rows.map((payment) => (
            <PaymentRow
              key={payment._id}
              payment={payment}
              busy={verify.isPending}
              onVerify={(verified) => confirmVerify(payment, verified)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function PaymentRow({
  payment,
  busy,
  onVerify,
}: {
  payment: PlatformPayment;
  busy: boolean;
  onVerify: (verified: boolean) => void;
}) {
  const { colors, spacing } = useAppTheme();
  const pending = payment.verificationStatus === "pending";

  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodySmall" weight="600">
            {payment.amount}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
            {payment.user?.name ?? "Unknown"} · {payment.society?.name ?? "—"}
          </AppText>
          <AppText variant="micro" color={colors.mutedForeground} numberOfLines={1}>
            {payment.billNumber} · {paymentMethodLabel(payment.paymentMethod)}
          </AppText>
        </View>
        <Badge
          label={titleCase(payment.verificationStatus || payment.status)}
          tone={
            payment.verificationStatus === "verified" || payment.status === "success"
              ? "success"
              : payment.verificationStatus === "rejected" || payment.status === "failed"
                ? "danger"
                : "warning"
          }
          size="sm"
        />
      </View>

      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Stat label="Flat" value={payment.flat || "—"} />
        <Stat label="Txn" value={payment.transactionId || "—"} />
        <Stat label="Date" value={formatDate(payment.createdAt)} />
      </View>

      {pending ? (
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              label="Approve"
              size="sm"
              icon={CheckCircle2}
              onPress={() => onVerify(true)}
              disabled={busy}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="Reject"
              size="sm"
              variant="outline"
              icon={XCircle}
              onPress={() => onVerify(false)}
              disabled={busy}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

function InsightsTab() {
  const { colors, spacing } = useAppTheme();
  const analytics = usePlatformAnalytics();
  const interest = usePlatformInterest({ limit: 5 });
  const waivers = usePlatformWaivers({ limit: 5 });
  const reversals = usePlatformReversals({ limit: 5 });

  if (analytics.isLoading && !analytics.data) {
    return <ListSkeleton />;
  }

  if (analytics.isError) {
    return (
      <Card>
        <ErrorState
          message={errorMessage(analytics.error)}
          onRetry={() => void analytics.refetch()}
        />
      </Card>
    );
  }

  const data = analytics.data;
  if (!data) return null;

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <MetricTile
          icon={Wallet}
          label="Billed"
          value={data.collectionEfficiency.totalBilled}
          hint={`Collected ${data.collectionEfficiency.totalCollected}`}
          tone="primary"
        />
        <MetricTile
          icon={BarChart3}
          label="Collection rate"
          value={data.collectionEfficiency.collectionRate}
          hint={`Outstanding ${data.collectionEfficiency.totalOutstanding}`}
          tone="success"
        />
      </View>

      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <MetricTile
          icon={CheckCircle2}
          label="Payment success"
          value={data.paymentSuccessRate.successRate}
          hint={`${data.paymentSuccessRate.successful}/${data.paymentSuccessRate.total} payments`}
          tone="success"
        />
        <MetricTile
          icon={AlertTriangle}
          label="Overdue"
          value={data.overdueRatio.overduePercentage}
          hint={`${data.overdueRatio.overdueCount} bills · ${data.overdueRatio.overdueAmount}`}
          tone="warning"
        />
      </View>

      {interest.data ? (
        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title="Interest" />
          <StatLine label="Generated" value={interest.data.summary.totalInterestGenerated} />
          <StatLine label="Paid" value={interest.data.summary.totalInterestPaid} />
          <StatLine label="Waived" value={interest.data.summary.totalInterestWaived} />
          <StatLine label="Outstanding" value={interest.data.summary.totalInterestOutstanding} />
          <StatLine label="Active calculations" value={String(interest.data.summary.activeCalculations)} />
        </Card>
      ) : null}

      {waivers.data ? (
        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title="Waivers" caption={`${waivers.data.summary.totalWaivers} total`} />
          <StatLine label="Total waived" value={waivers.data.summary.totalWaivedAmount} />
          {waivers.data.waivers.list.slice(0, 3).map((waiver) => (
            <View
              key={waiver._id}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                gap: 8,
                paddingTop: spacing.xs,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
              }}
            >
              <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1} style={{ flex: 1 }}>
                {waiver.user.name} · {waiver.bill.billNumber}
              </AppText>
              <AppText variant="caption" weight="600">{waiver.amount}</AppText>
            </View>
          ))}
        </Card>
      ) : null}

      {reversals.data ? (
        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title="Reversals" caption={`${reversals.data.reversals.total} total`} />
          {reversals.data.reversals.list.length === 0 ? (
            <AppText variant="caption" color={colors.mutedForeground}>
              No payment reversals recorded.
            </AppText>
          ) : (
            reversals.data.reversals.list.slice(0, 3).map((reversal) => (
              <View
                key={reversal._id}
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  gap: 8,
                  paddingTop: spacing.xs,
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                }}
              >
                <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1} style={{ flex: 1 }}>
                  {reversal.user.name} · {reversal.bill.billNumber}
                </AppText>
                <AppText variant="caption" weight="600">{reversal.allocation.total}</AppText>
              </View>
            ))
          )}
        </Card>
      ) : null}

      <SectionHeader title="Society comparison" caption={`${data.societyComparison.length}`} />
      {data.societyComparison.length === 0 ? (
        <Card>
          <EmptyState icon={Building2} title="No society data" compact />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {data.societyComparison.map((society) => (
            <Card key={society._id} style={{ gap: spacing.xs }}>
              <AppText variant="bodySmall" weight="600">{society.name}</AppText>
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <Stat label="Members" value={String(society.memberCount)} />
                <Stat label="Bills" value={String(society.billCount)} />
                <Stat label="Collected" value={society.collected} />
                <Stat label="Outstanding" value={society.outstanding} />
              </View>
            </Card>
          ))}
        </View>
      )}
    </View>
  );
}

function UsersTab() {
  const { colors, spacing } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const [search, setSearch] = useState("");
  const users = usePlatformUsers({ search: search.trim() || undefined, limit: 50 });
  const [selected, setSelected] = useState<PlatformUser | null>(null);

  const rows = users.data?.users ?? [];

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        icon={Search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search users by name or email"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {users.isLoading && !users.data ? (
        <ListSkeleton />
      ) : users.isError ? (
        <Card>
          <ErrorState
            message={errorMessage(users.error)}
            onRetry={() => void users.refetch()}
          />
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={Users} title="No users" description="No users match this search." />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {rows.map((user) => (
            <Card
              key={user._id}
              onPress={() => setSelected(user)}
              style={{ gap: spacing.xs }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="bodySmall" weight="600">{user.name}</AppText>
                  <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
                    {user.email}
                  </AppText>
                </View>
                <View style={{ alignItems: "flex-end", gap: 4 }}>
                  <Badge label={titleCase(user.role)} tone="neutral" size="sm" />
                  {user.platformAdmin ? (
                    <Badge label="Platform admin" tone="info" size="sm" />
                  ) : null}
                </View>
              </View>
              <AppText variant="micro" color={colors.mutedForeground}>
                {user.societies.length} {user.societies.length === 1 ? "society" : "societies"} · Joined {formatDate(user.createdAt)}
              </AppText>
            </Card>
          ))}
        </View>
      )}

      <PlatformAdminSheet
        user={selected}
        isSelf={selected?._id === me?._id}
        onClose={() => setSelected(null)}
        onUpdated={() => {
          setSelected(null);
          void users.refetch();
        }}
      />
    </View>
  );
}

function PlatformAdminSheet({
  user,
  isSelf,
  onClose,
  onUpdated,
}: {
  user: PlatformUser | null;
  isSelf: boolean;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { colors, spacing } = useAppTheme();
  const mutate = useSetPlatformAdmin();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const nextValue = !user.platformAdmin;

  const submit = () => {
    if (reason.trim().length < 3) {
      setError("Please provide a reason (at least 3 characters).");
      return;
    }

    setError(null);
    mutate.mutate(
      { id: user._id, platformAdmin: nextValue, reason: reason.trim() },
      {
        onSuccess: () => {
          setReason("");
          onUpdated();
        },
        onError: (err) => setError(errorMessage(err)),
      }
    );
  };

  return (
    <Sheet
      visible
      onClose={onClose}
      title={nextValue ? "Grant platform admin" : "Revoke platform admin"}
      description={`${user.name} · ${user.email}`}
    >
      <Card style={{ gap: 4 }}>
        <AppText variant="caption" color={colors.mutedForeground}>
          Current role
        </AppText>
        <AppText variant="bodySmall" weight="600">
          {titleCase(user.role)} · {user.platformAdmin ? "Platform admin" : "Not platform admin"}
        </AppText>
      </Card>

      {isSelf ? (
        <AlertBanner tone="warning" message="You cannot change your own platform admin status." />
      ) : (
        <>
          <TextField
            label="Reason"
            value={reason}
            onChangeText={setReason}
            placeholder="Why is this change being made?"
            multiline
          />
          {error ? <AlertBanner tone="danger" message={error} /> : null}
          <Button
            label={nextValue ? "Grant platform admin" : "Revoke platform admin"}
            variant={nextValue ? "primary" : "destructive"}
            onPress={submit}
            loading={mutate.isPending}
            disabled={mutate.isPending || reason.trim().length < 3}
          />
        </>
      )}
      <View style={{ height: spacing.xs }} />
    </Sheet>
  );
}

function AuditTab() {
  const { colors, spacing } = useAppTheme();
  const audit = usePlatformAudit({ limit: 50 });
  const health = usePlatformHealth();

  const rows = audit.data?.logs.list ?? [];

  return (
    <View style={{ gap: spacing.lg }}>
      <Card style={{ gap: spacing.sm }}>
        <SectionHeader
          title="System health"
          caption={health.data ? titleCase(health.data.status) : undefined}
        />
        {health.isLoading && !health.data ? (
          <Skeleton height={60} radius={10} />
        ) : health.data ? (
          <>
            <StatLine label="Database" value={`${health.data.checks.database.status} · ${health.data.checks.database.latency}`} />
            <StatLine label="Memory" value={`${health.data.checks.memory.used} / ${health.data.checks.memory.total} MB`} />
            <StatLine label="Uptime" value={health.data.checks.uptime.human} />
            <StatLine label="Node" value={`${health.data.checks.node.version} · ${health.data.checks.node.platform}`} />
          </>
        ) : (
          <AppText variant="caption" color={colors.mutedForeground}>
            {errorMessage(health.error)}
          </AppText>
        )}
      </Card>

      <SectionHeader
        title="Audit log"
        caption={audit.data ? `${audit.data.logs.total} events` : undefined}
      />

      {audit.isLoading && !audit.data ? (
        <ListSkeleton />
      ) : audit.isError ? (
        <Card>
          <ErrorState
            message={errorMessage(audit.error)}
            onRetry={() => void audit.refetch()}
          />
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={ClipboardList} title="No audit events" compact />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {rows.map((log) => (
            <Card key={log._id} style={{ gap: 3 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <AppText variant="bodySmall" weight="600" style={{ flex: 1 }} numberOfLines={1}>
                  {titleCase(log.action)}
                </AppText>
                <AppText variant="micro" color={colors.mutedForeground}>
                  {formatDateTime(log.createdAt)}
                </AppText>
              </View>
              <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
                {log.actor.name} · {log.society.name} · {log.entityType}
              </AppText>
              {log.reason ? (
                <AppText variant="micro" color={colors.mutedForeground} numberOfLines={2}>
                  {log.reason}
                </AppText>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={{ flex: 1, gap: 1 }}>
      <AppText variant="micro" color={colors.mutedForeground} numberOfLines={1}>
        {label}
      </AppText>
      <AppText variant="caption" weight="600" numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

function InterestTab() {
  const { spacing } = useAppTheme();
  const interest = usePlatformInterest({ limit: 50 });

  const loading = interest.isLoading && !interest.data;
  const rows = interest.data?.calculations.list ?? [];

  if (interest.isError && !interest.data) {
    return (
      <Card>
        <ErrorState message={errorMessage(interest.error)} onRetry={() => void interest.refetch()} />
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing.lg }}>
      {loading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={56} radius={8} />
          <Skeleton height={32} radius={4} width="40%" />
          <Skeleton height={32} radius={4} width="30%" />
        </View>
      ) : interest.data ? (
        <>
          {interest.data.summary && (
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Stat label="Generated" value={interest.data.summary.totalInterestGenerated} />
              <Stat label="Paid" value={interest.data.summary.totalInterestPaid} />
              <Stat label="Waived" value={interest.data.summary.totalInterestWaived} />
              <Stat label="Outstanding" value={interest.data.summary.totalInterestOutstanding} />
            </View>
          )}
          <SectionHeader title="Calculations" caption={`${interest.data.calculations.total} total`} />
          {rows.length === 0 ? (
            <Card>
              <EmptyState icon={TrendingUp} title="No interest calculations" compact />
            </Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {rows.map((item) => (
                <Card key={item._id} style={{ gap: spacing.xs }}>
                  <AppText variant="bodySmall" weight="600">
                    {item.society.name} · {item.bill.billNumber}
                  </AppText>
                  <View style={{ flexDirection: "row", gap: spacing.md }}>
                    <Stat label="Interest" value={formatCurrency(Number(item.interestGenerated))} />
                    <Stat label="Status" value={titleCase(item.status)} />
                    <Stat label="Period" value={formatMonth(item.periodStart)} />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </>
      ) : null}
    </View>
  );
}

function WaiversTab() {
  const { spacing } = useAppTheme();
  const waivers = usePlatformWaivers({ limit: 50 });

  const loading = waivers.isLoading && !waivers.data;
  const rows = waivers.data?.waivers.list ?? [];

  if (waivers.isError && !waivers.data) {
    return (
      <Card>
        <ErrorState message={errorMessage(waivers.error)} onRetry={() => void waivers.refetch()} />
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing.lg }}>
      {loading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={56} radius={8} />
          <Skeleton height={32} radius={4} width="40%" />
        </View>
      ) : waivers.data ? (
        <>
          {waivers.data.summary && (
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Stat label="Total waivers" value={String(waivers.data.summary.totalWaivers)} />
              <Stat label="Total waived" value={waivers.data.summary.totalWaivedAmount} />
            </View>
          )}
          <SectionHeader title="Waiver requests" caption={`${waivers.data.waivers.total} total`} />
          {rows.length === 0 ? (
            <Card>
              <EmptyState icon={ShieldAlert} title="No waivers" compact />
            </Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {rows.map((item) => (
                <Card key={item._id} style={{ gap: spacing.xs }}>
                  <AppText variant="bodySmall" weight="600">
                    {item.user.name} · {item.society.name}
                  </AppText>
                  <View style={{ flexDirection: "row", gap: spacing.md }}>
                    <Stat label="Amount" value={formatCurrency(Number(item.amount))} />
                    <Stat label="Reason" value={item.reason} />
                    <Stat label="Requested" value={formatMonth(item.createdAt)} />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </>
      ) : null}
    </View>
  );
}

function ReversalsTab() {
  const { spacing } = useAppTheme();
  const reversals = usePlatformReversals({ limit: 50 });

  const loading = reversals.isLoading && !reversals.data;
  const rows = reversals.data?.reversals.list ?? [];

  if (reversals.isError && !reversals.data) {
    return (
      <Card>
        <ErrorState message={errorMessage(reversals.error)} onRetry={() => void reversals.refetch()} />
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing.lg }}>
      {loading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={56} radius={8} />
          <Skeleton height={32} radius={4} width="40%" />
        </View>
      ) : reversals.data ? (
        <>
          <SectionHeader title="Payment reversals" caption={`${reversals.data.reversals.total} total`} />
          {rows.length === 0 ? (
            <Card>
              <EmptyState icon={RotateCcw} title="No reversals" compact />
            </Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {rows.map((item) => (
                <Card key={item._id} style={{ gap: spacing.xs }}>
                  <AppText variant="bodySmall" weight="600">
                    {item.user.name} · {item.society.name}
                  </AppText>
                  <View style={{ flexDirection: "row", gap: spacing.md }}>
                    <Stat label="Total" value={formatCurrency(Number(item.allocation.total))} />
                    <Stat label="Reason" value={item.reversalReason} />
                    <Stat label="Status" value={item.reversedAt ? "Completed" : "Pending"} />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </>
      ) : null}
    </View>
  );
}

function AlertsTab() {
  const { colors, spacing } = useAppTheme();
  const alerts = usePlatformAlerts({ limit: 50 });

  const loading = alerts.isLoading && !alerts.data;
  const rows = alerts.data?.alerts.list ?? [];

  if (alerts.isError && !alerts.data) {
    return (
      <Card>
        <ErrorState message={errorMessage(alerts.error)} onRetry={() => void alerts.refetch()} />
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing.lg }}>
      {loading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={56} radius={8} />
          <Skeleton height={32} radius={4} width="40%" />
        </View>
      ) : alerts.data ? (
        <>
          {alerts.data.summary && (
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Stat label="Critical" value={String(alerts.data.summary.critical)} />
              <Stat label="Warning" value={String(alerts.data.summary.warning)} />
              <Stat label="Info" value={String(alerts.data.summary.info)} />
            </View>
          )}
          <SectionHeader title="Alerts" caption={`${alerts.data.alerts.total} total`} />
          {rows.length === 0 ? (
            <Card>
              <EmptyState icon={Bell} title="No alerts" compact />
            </Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {rows.map((alert) => (
                <Card key={alert.id} style={{ gap: spacing.xs }}>
                  <AppText variant="bodySmall" weight="600">
                    {alert.title}
                  </AppText>
                  <View style={{ flexDirection: "row", gap: spacing.md }}>
                    <Stat label="Severity" value={titleCase(alert.severity)} />
                    <Stat label="Category" value={alert.category} />
                    <Stat label="Time" value={formatDateTime(alert.createdAt)} />
                  </View>
                  <AppText variant="caption" color={colors.mutedForeground}>
                    {alert.description}
                  </AppText>
                </Card>
              ))}
            </View>
          )}
        </>
      ) : null}
    </View>
  );
}

function AnalyticsTab() {
  const { spacing } = useAppTheme();
  const analytics = usePlatformAnalytics();

  if (analytics.isLoading && !analytics.data) {
    return <View style={{ gap: spacing.sm }}><Skeleton height={112} radius={14} style={{ flex: 1 }} /><Skeleton height={112} radius={14} style={{ flex: 1 }} /></View>;
  }

  if (analytics.isError) {
    return (
      <Card>
        <ErrorState message={errorMessage(analytics.error)} onRetry={() => void analytics.refetch()} />
      </Card>
    );
  }

  const data = analytics.data;
  if (!data) return null;

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Stat label="Billed" value={data.collectionEfficiency.totalBilled} />
        <Stat label="Collected" value={data.collectionEfficiency.totalCollected} />
        <Stat label="Outstanding" value={data.collectionEfficiency.totalOutstanding} />
        <Stat label="Rate" value={data.collectionEfficiency.collectionRate} />
      </View>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Stat label="Success rate" value={data.paymentSuccessRate.successRate} />
        <Stat label="Overdue" value={data.overdueRatio.overduePercentage} />
        <Stat label="Overdue bills" value={String(data.overdueRatio.overdueCount)} />
      </View>
      <SectionHeader title="Society comparison" caption={`${data.societyComparison.length}`} />
      {data.societyComparison.length === 0 ? (
        <Card>
          <EmptyState icon={Building2} title="No society data" compact />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {data.societyComparison.map((society) => (
            <Card key={society._id} style={{ gap: spacing.xs }}>
              <AppText variant="bodySmall" weight="600">
                {society.name}
              </AppText>
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <Stat label="Members" value={String(society.memberCount)} />
                <Stat label="Bills" value={String(society.billCount)} />
                <Stat label="Collected" value={society.collected} />
                <Stat label="Outstanding" value={society.outstanding} />
              </View>
            </Card>
          ))}
        </View>
      )}
    </View>
  );
}

function HealthTab() {
  const { colors, spacing } = useAppTheme();
  const health = usePlatformHealth();

  if (health.isLoading && !health.data) {
    return <Skeleton height={100} radius={14} style={{ flex: 1 }} />;
  }

  if (health.isError) {
    return (
      <Card>
        <ErrorState message={errorMessage(health.error)} onRetry={() => void health.refetch()} />
      </Card>
    );
  }

  if (!health.data) return null;

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.md }}>
        <SectionHeader title="System status" />
        <AppText variant="bodySmall" weight="600">
          Overall: {titleCase(health.data.status)}
        </AppText>
        <AppText variant="caption" color={colors.mutedForeground}>
          {formatDateTime(health.data.timestamp)}
        </AppText>
      </View>
      <View style={{ gap: spacing.md }}>
        <SectionHeader title="Database" />
        <StatLine label="Status" value={health.data.checks.database.status} />
        <StatLine label="Latency" value={health.data.checks.database.latency} />
      </View>
      <View style={{ gap: spacing.md }}>
        <SectionHeader title="Memory" />
        <StatLine label="Used" value={`${health.data.checks.memory.used} MB`} />
        <StatLine label="Total" value={`${health.data.checks.memory.total} MB`} />
      </View>
      <View style={{ gap: spacing.md }}>
        <SectionHeader title="Uptime" />
        <StatLine label="Duration" value={health.data.checks.uptime.human} />
      </View>
      <View style={{ gap: spacing.md }}>
        <SectionHeader title="Node" />
        <StatLine label="Version" value={health.data.checks.node.version} />
        <StatLine label="Platform" value={`${health.data.checks.node.platform} · ${health.data.checks.node.arch}`} />
      </View>
    </View>
  );
}

function FinancialPeriodsTab() {
  const { spacing } = useAppTheme();
  const periods = useFinancialPeriods({ limit: 50 });

  const loading = periods.isLoading && !periods.data;
  const rows = periods.data?.periods ?? [];

  if (periods.isError && !periods.data) {
    return (
      <Card>
        <ErrorState message={errorMessage(periods.error)} onRetry={() => void periods.refetch()} />
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing.lg }}>
      {loading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={56} radius={8} />
          <Skeleton height={32} radius={4} width="40%" />
        </View>
      ) : periods.data ? (
        <>
          <SectionHeader title="Financial periods" caption={`${periods.data.total} total`} />
          {rows.length === 0 ? (
            <Card>
              <EmptyState icon={Clock} title="No financial periods" compact />
            </Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {rows.map((period) => (
                <Card key={period._id} style={{ gap: spacing.xs }}>
                  <AppText variant="bodySmall" weight="600">
                    {period.financialYear} · M{period.month}
                  </AppText>
                  <View style={{ flexDirection: "row", gap: spacing.md }}>
                    <Stat label="Status" value={titleCase(period.status)} />
                    <Stat label="Period" value={`${formatMonth(period.periodStart)} · ${formatMonth(period.periodEnd)}`} />
                    {period.lockedAt ? <Stat label="Locked" value={formatMonth(period.lockedAt)} /> : null}
                  </View>
                </Card>
              ))}
            </View>
          )}
        </>
      ) : null}
    </View>
  );
}

function StatLine({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
      <AppText variant="caption" color={colors.mutedForeground}>
        {label}
      </AppText>
      <AppText variant="caption" weight="600">
        {value}
      </AppText>
    </View>
  );
}

function DashboardSkeleton() {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Skeleton height={112} radius={14} style={{ flex: 1 }} />
        <Skeleton height={112} radius={14} style={{ flex: 1 }} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Skeleton height={112} radius={14} style={{ flex: 1 }} />
        <Skeleton height={112} radius={14} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function ListSkeleton() {
  return (
    <View style={{ gap: 8 }}>
      <Skeleton height={76} radius={14} />
      <Skeleton height={76} radius={14} />
      <Skeleton height={76} radius={14} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
