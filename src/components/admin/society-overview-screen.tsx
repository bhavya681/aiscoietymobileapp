import type { LucideIcon } from "lucide-react-native";
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardList,
  FileText,
  History,
  Settings2,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AdminNavigation } from "@/components/admin/admin-navigation";
import { AdminModeSelector } from "@/components/admin/admin-mode-selector";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { Skeleton, SkeletonList } from "@/components/common/skeleton";
import { MetricTile } from "@/components/dashboard/metric-tile";
import { useAdminCharts, useAdminSummary, useFinancialSummary } from "@/features/admin/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { AdminMode } from "@/store/auth-store";
import { canManageActiveSociety, canUseSocietyWorkspace, getActiveMembershipRole, isPlatformAdmin, useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";
import { formatCurrency } from "@/utils/format";

export type SocietyOverviewTab = {
  key: string;
  label: string;
  icon?: LucideIcon;
};

type SocietyOverviewProps = {
  onBack: () => void;
  tabs?: SocietyOverviewTab[];
  onNavigate?: (key: string) => void;
  currentMode?: AdminMode;
  onModeChange?: (mode: AdminMode) => void;
};

const DEFAULT_TABS: SocietyOverviewTab[] = [
  { key: "overview", label: "Dashboard", icon: Building2 },
  { key: "residents", label: "Members", icon: Users },
  { key: "bills", label: "Bills", icon: FileText },
  { key: "payments", label: "Payments", icon: Wallet },
  { key: "structure", label: "Buildings & flats", icon: Building2 },
  { key: "assignments", label: "Assignment requests", icon: ClipboardList },
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "audit", label: "Audit", icon: History },
  { key: "settings", label: "Settings", icon: Settings2 },
];

function money(value: unknown): string {
  const amount = typeof value === "number" ? value : Number(value ?? 0);
  return formatCurrency(Number.isFinite(amount) ? amount / 100 : 0);
}

function getMetric(data: Record<string, any>, keys: string[]): number {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return 0;
}

export function SocietyOverviewScreen({
  onBack,
  tabs = DEFAULT_TABS,
  onNavigate,
  currentMode = "society",
  onModeChange,
}: SocietyOverviewProps) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);
  const platformAdmin = isPlatformAdmin(me);
  const membershipRole = getActiveMembershipRole(me);
  const summary = useFinancialSummary();
  const charts = useAdminCharts();
  const adminSummary = useAdminSummary();

  const loading = summary.isLoading || charts.isLoading || adminSummary.isLoading;
  const error = summary.error || charts.error || adminSummary.error;
  const data = (summary.data ?? {}) as Record<string, any>;
  const adminData = (adminSummary.data ?? {}) as Record<string, any>;
  const chartData = (charts.data ?? {}) as Record<string, any>;

  const members = getMetric(adminData, ["members", "totalMembers", "activeMembers"]);
  const bills = getMetric(adminData.bills ?? {}, ["total"]) || getMetric(data, ["totalBills", "bills", "billsIssued"]);
  const billedPaise = getMetric(adminData.bills ?? {}, ["billedPaise"]) || getMetric(data, ["totalBilledPaise", "totalBilled", "billed"]);
  const collectedPaise = getMetric(adminData.bills ?? {}, ["collectedPaise"]) || getMetric(data, ["totalCollectedPaise", "totalCollected", "collected"]);
  const outstandingPaise = getMetric(adminData.bills ?? {}, ["outstandingPaise"]) || getMetric(data, ["totalOutstandingPaise", "totalOutstanding", "outstanding"]);
  const collectionRate = billedPaise > 0 ? (collectedPaise / billedPaise) * 100 : Number(data.collectionRate ?? data.collectionPercentage ?? 0);
  const points = Array.isArray(chartData.points) ? chartData.points : Array.isArray(chartData.periods) ? chartData.periods : [];
  const societyName = me?.activeSociety?.name ?? "Active society";
  const roleLabel = membershipRole === "owner" ? "Owner" : membershipRole === "admin" ? "Admin" : "Resident";

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Society Admin" subtitle="Society workspace" onBack={onBack} />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState icon={ShieldCheck} title="Society admin access only" description="This workspace is limited to the owner or admins of the active society." actionLabel="Go back" onAction={onBack} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack eyebrow="Society Administration" title={societyName} subtitle="Manage this society only" onBack={onBack} />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.huge, gap: spacing.lg }}>
        {onModeChange ? (
          <AdminModeSelector currentMode={currentMode} onChange={onModeChange} isSocietyAdmin={canUseSocietyWorkspace(me)} isPlatformAdmin={platformAdmin} activeSociety={me?.activeSociety} societyCount={me?.societies?.length ?? 0} />
        ) : null}

        <AdminNavigation
          items={tabs}
          activeKey="overview"
          primaryKeys={["overview", "residents", "bills", "payments", "structure", "assignments"]}
          onSelect={(key) => key !== "overview" && onNavigate?.(key)}
        />

        <Card style={{ gap: spacing.sm, backgroundColor: colors.primarySoft, borderColor: colors.primary + "35" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <View style={{ width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary }}>
              <Building2 size={22} color={colors.primaryForeground} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="body" weight="700">{societyName}</AppText>
              <AppText variant="caption" color={colors.mutedForeground}>Your role: {roleLabel} · Society-scoped access</AppText>
            </View>
            <Badge label="Active" tone="success" dot={false} />
          </View>
        </Card>

        {loading ? (
          <View style={{ gap: spacing.md }}><Skeleton height={90} radius={radius.lg} /><SkeletonList count={3} /></View>
        ) : error ? (
          <Card><ErrorState message={errorMessage(error)} onRetry={() => { void summary.refetch(); void charts.refetch(); void adminSummary.refetch(); }} /></Card>
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <MetricTile label="Members" value={String(members)} hint="Active memberships" icon={Users} tone="primary" />
              <MetricTile label="Bills" value={String(bills)} hint="Issued in this society" icon={FileText} tone="success" />
            </View>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <MetricTile label="Collected" value={money(collectedPaise)} hint={`of ${money(billedPaise)} billed`} icon={Wallet} tone="success" />
              <MetricTile label="Outstanding" value={money(outstandingPaise)} hint="Needs attention" icon={Activity} tone={outstandingPaise > 0 ? "warning" : "success"} />
            </View>

            <SectionHeader title="Quick actions" caption="Common society operations" />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              <QuickAction icon={Users} label="Manage members" onPress={() => onNavigate?.("residents")} colors={colors} />
              <QuickAction icon={FileText} label="Manage bills" onPress={() => onNavigate?.("bills")} colors={colors} />
              <QuickAction icon={Wallet} label="View payments" onPress={() => onNavigate?.("payments")} colors={colors} />
              <QuickAction icon={Building2} label="Buildings & flats" onPress={() => onNavigate?.("structure")} colors={colors} />
              <QuickAction icon={Users} label="Review flat requests" onPress={() => onNavigate?.("assignments")} colors={colors} />
            </View>

            <Card style={{ gap: spacing.md }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ gap: 3 }}><AppText variant="body" weight="700">Collection health</AppText><AppText variant="caption" color={colors.mutedForeground}>Current society performance</AppText></View>
                <AppText variant="heading" weight="700" color={collectionRate >= 90 ? colors.success : colors.warning}>{collectionRate.toFixed(1)}%</AppText>
              </View>
              <View style={{ height: 9, borderRadius: 8, backgroundColor: colors.muted, overflow: "hidden" }}><View style={{ width: `${Math.min(100, Math.max(0, collectionRate))}%`, height: "100%", backgroundColor: collectionRate >= 90 ? colors.success : colors.warning, borderRadius: 8 }} /></View>
            </Card>

            <SectionHeader title="Billing trend" caption="Recent period totals" />
            {points.length > 0 ? <Card style={{ gap: spacing.sm }}>{points.slice(-6).map((point: any, index: number) => <View key={String(point.period ?? point.month ?? `period-${index}`)} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}><AppText variant="caption" weight="600">{point.period ?? point.month ?? "Period"}</AppText><AppText variant="caption" color={colors.success}>{money(point.collected ?? point.collectedPaise ?? 0)}</AppText></View>)}</Card> : <Card><EmptyState icon={TrendingUp} title="No billing trend yet" description="Trend data will appear after bills and payments are recorded." compact /></Card>}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function QuickAction({ icon: Icon, label, onPress, colors }: { icon: LucideIcon; label: string; onPress: () => void; colors: ReturnType<typeof useAppTheme>["colors"] }) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: "48%", opacity: pressed ? 0.8 : 1 })}><Card style={{ minHeight: 76, justifyContent: "center", gap: 8, borderColor: colors.border }}><Icon size={19} color={colors.primary} /><AppText variant="caption" weight="700">{label}</AppText></Card></Pressable>;
}

