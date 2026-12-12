import { useRouter } from "expo-router";
import {
  Bell,
  Home,
  History,
  MessageCircle,
  UserRound,
  Wallet,
} from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Avatar } from "@/components/common/avatar";
import { Badge } from "@/components/common/badge";
import { BrandMark } from "@/components/common/brand-mark";
import { ErrorState } from "@/components/common/error-state";
import { ScrollScreen } from "@/components/common/screen";
import { SectionHeader } from "@/components/common/section-header";
import { DashboardSkeleton } from "@/components/common/skeleton";
import { ThemeSwitch } from "@/components/common/theme-switch";
import { AccountSummary } from "@/components/dashboard/account-summary";
import { AdminModeSelector } from "@/components/admin/admin-mode-selector";
import { Card } from "@/components/common/card";
import { AdminBanner } from "@/components/dashboard/admin-banner";
import { AiEntryCard } from "@/components/dashboard/ai-entry-card";
import { BalanceCard } from "@/components/dashboard/balance-card";
import { QuickActions, type QuickAction } from "@/components/dashboard/quick-actions";
import { SocietyCard } from "@/components/dashboard/society-card";
import { TransactionRow } from "@/components/dashboard/transaction-row";
import { SocietySwitcher } from "@/components/society/society-switcher";
import {
  useMaintenanceHistory,
  usePendingMaintenance,
} from "@/features/maintenance/queries";
import { useUnreadNotificationCount } from "@/features/notifications/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, isPlatformAdmin, useAuthStore } from "@/store/auth-store";
import type { MaintenanceRecord } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency } from "@/utils/format";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function firstName(name?: string): string {
  return name?.trim().split(/\s+/)[0] ?? "resident";
}

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const offline = useAuthStore((state) => state.offline);
  const adminMode = useAuthStore((state) => state.adminMode);
  const setAdminMode = useAuthStore((state) => state.setAdminMode);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);

  const handleWorkspaceChange = (next: Parameters<typeof setAdminMode>[0]) => {
    setAdminMode(next);
    if (next !== "resident") {
      router.push("/admin");
    }
  };

  const pendingQuery = usePendingMaintenance();
  const historyQuery = useMaintenanceHistory();
  const unreadNotifications = useUnreadNotificationCount();

  const pending = pendingQuery.data;
  const history = historyQuery.data?.history ?? [];
  const isLoading =
    (pendingQuery.isLoading && !pending) ||
    (historyQuery.isLoading && history.length === 0);
  const hasError = pendingQuery.isError || historyQuery.isError;
  const error = pendingQuery.error ?? historyQuery.error;
  const refreshing = pendingQuery.isRefetching || historyQuery.isRefetching;

  const onRefresh = () => {
    void Promise.allSettled([
      pendingQuery.refetch(),
      historyQuery.refetch(),
      refreshProfile(),
      unreadNotifications.refetch(),
    ]);
  };

  // Calculate bill breakdown from pending maintenance records
  const pendingMaintenance = pending?.maintenance ?? [];
  let totalPrincipal = 0;
  let totalInterest = 0;
  let totalPenalty = 0;
  let totalOutstanding = 0;

  pendingMaintenance.forEach((record) => {
    const principal = Math.round(record.monthlyAmount * 100);
    const paidPrincipal = Math.round((record.monthlyAmount - record.pendingAmount) * 100);
    totalPrincipal += principal - paidPrincipal;
    totalOutstanding += Math.round(record.pendingAmount * 100);
  });

  const paidRecords = history.filter((record) => record.status === "paid");
  const totalPaid = paidRecords.reduce((total, record) => total + record.monthlyAmount, 0);
  const openBills = pendingMaintenance.length;
  const overdueCount =
    pendingMaintenance.filter((record) => record.status === "overdue").length;
  const monthlyAmount = pending?.monthlyAmount || history[0]?.monthlyAmount || 0;
  const recent = history.slice(0, 4);
  const isOverdue = pendingMaintenance.some(
    (record) =>
      record.status === "overdue" ||
      new Date(record.dueDate).getTime() < new Date(new Date().toDateString()).getTime()
  );

  const actions: QuickAction[] = [
    { key: "pay", label: "Pay maintenance", icon: Wallet, onPress: () => router.push("/(tabs)/maintenance") },
    { key: "history", label: "Payment history", icon: History, onPress: () => router.push("/(tabs)/payments") },
    { key: "flats", label: "My flats", icon: Home, onPress: () => router.push("/my-flats") },
    { key: "chat", label: "Society chat", icon: MessageCircle, onPress: () => router.push("/(tabs)/society-chat") },
    { key: "profile", label: "Profile & settings", icon: UserRound, onPress: () => router.push("/(tabs)/profile") },
  ];

  const openInvoice = (record: MaintenanceRecord) => router.push(`/invoice/${record._id}`);

  return (
    <ScrollScreen
      refreshing={refreshing}
      onRefresh={onRefresh}
      header={
        <View style={styles.topRow}>
          <BrandMark size={40} />
          <View style={styles.topActions}>
            <ThemeSwitch compact />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={unreadNotifications.count > 0 ? `${unreadNotifications.count} unread notifications` : "Open notifications"}
              onPress={() => router.push("/notifications")}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <View style={styles.notificationBell}>
                <Bell size={24} color={colors.foreground} />
                {unreadNotifications.count > 0 && (
                  <Badge label={unreadNotifications.count > 9 ? "9+" : String(unreadNotifications.count)} tone="danger" size="sm" />
                )}
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={() => router.push("/(tabs)/profile")}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <Avatar name={user?.name} size={38} tone="primary" />
            </Pressable>
          </View>
        </View>
      }
    >
      <View style={{ marginTop: spacing.xl, gap: 3 }}>
        <AppText variant="micro" color={colors.mutedForeground} style={{ letterSpacing: 0.6, textTransform: "uppercase" }}>
          {todayLabel()}
        </AppText>
        <AppText style={{ fontSize: 27, lineHeight: 33, fontWeight: "700", letterSpacing: -0.8, color: colors.foreground, marginTop: 2 }} numberOfLines={1}>
          {greeting()}, {firstName(user?.name)}
        </AppText>
      </View>

      <View style={{ marginTop: spacing.lg, marginBottom: spacing.lg }}>
        <SocietySwitcher />
      </View>

      {offline && (
        <View style={{ marginBottom: spacing.md }}>
          <AlertBanner tone="warning" title="Showing saved profile" message="You are offline or the server is unreachable. Some figures may be out of date." />
        </View>
      )}

      {canManageActiveSociety(user) || isPlatformAdmin(user) ? (
        <View style={{ marginBottom: spacing.md, gap: spacing.md }}>
          <Card style={{ padding: spacing.md, gap: spacing.md }}>
            <AdminModeSelector
              currentMode={adminMode}
              onChange={handleWorkspaceChange}
              isSocietyAdmin={canManageActiveSociety(user)}
              isPlatformAdmin={isPlatformAdmin(user)}
              activeSociety={user?.activeSociety}
              societyCount={user?.societies?.length ?? 0}
              onOpenSocieties={() => router.push("/societies")}
            />
          </Card>
          <AdminBanner onPress={() => router.push("/admin")} />
        </View>
      ) : null}

      {isLoading ? (
        <DashboardSkeleton />
      ) : hasError && !pending && history.length === 0 ? (
        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, marginBottom: spacing.lg }}>
          <ErrorState message={errorMessage(error)} onRetry={() => { void pendingQuery.refetch(); void historyQuery.refetch(); }} />
        </View>
      ) : (
        <>
          {hasError ? (
            <View style={{ marginBottom: spacing.md }}>
              <AlertBanner tone="danger" message={errorMessage(error)} actionLabel="Retry" onAction={() => { void pendingQuery.refetch(); void historyQuery.refetch(); }} />
            </View>
          ) : null}

          {pending ? (
            <BalanceCard totalPending={pending.totalPending} monthlyAmount={monthlyAmount} nextDueDate={pending.nextDueDate} overdue={isOverdue} onPress={() => router.push("/(tabs)/maintenance")} />
          ) : null}

          {(totalPrincipal > 0 || totalInterest > 0 || totalPenalty > 0) && (
            <View style={{ marginTop: spacing.md, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, padding: spacing.lg, gap: spacing.md }}>
              <SectionHeader title="Bill breakdown" />
              <View style={styles.breakdownRow}>
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Principal</AppText>
                  <AppText variant="bodySmall" weight="600" style={{ fontVariant: ["tabular-nums"] }}>
                    {formatCurrency(totalPrincipal / 100)}
                  </AppText>
                </View>
                <View style={{ flex: 1, gap: 1, alignItems: "center" }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Interest</AppText>
                  <AppText variant="bodySmall" weight="600" color={totalInterest > 0 ? colors.warning : colors.success} style={{ fontVariant: ["tabular-nums"] }}>
                    {formatCurrency(totalInterest / 100)}
                  </AppText>
                </View>
                <View style={{ flex: 1, gap: 1, alignItems: "flex-end" }}>
                  <AppText variant="caption" color={colors.mutedForeground}>Penalty</AppText>
                  <AppText variant="bodySmall" weight="600" color={totalPenalty > 0 ? colors.destructive : colors.success} style={{ fontVariant: ["tabular-nums"] }}>
                    {formatCurrency(totalPenalty / 100)}
                  </AppText>
                </View>
              </View>
              <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <AppText variant="bodySmall" weight="600">Total outstanding</AppText>
                <AppText variant="title" style={{ fontSize: 22, lineHeight: 28, fontVariant: ["tabular-nums"] }}>
                  {formatCurrency(totalOutstanding / 100)}
                </AppText>
              </View>
            </View>
          )}

          <View style={{ marginTop: spacing.md }}>
            <AccountSummary monthlyAmount={monthlyAmount} openBills={openBills} overdueCount={overdueCount} totalPaid={totalPaid} paidCount={paidRecords.length} />
          </View>

          <SectionHeader title="Quick actions" />
          <QuickActions actions={actions} />

          <View style={{ marginTop: spacing.xl }}>
            <AiEntryCard onPress={() => router.push("/(tabs)/assistant")} suggestion={isOverdue ? "Your account has an overdue balance. Ask what to do next." : "Ask about dues, invoices, receipts or society rules."} />
          </View>

          <SectionHeader title="Recent activity" actionLabel="View all" onAction={() => router.push("/(tabs)/payments")} />
          <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: spacing.lg }}>
            {recent.length > 0 ? (
              recent.map((record, index) => (
                <TransactionRow key={record._id} record={record} last={index === recent.length - 1} onPress={() => openInvoice(record)} />
              ))
            ) : (
              <View style={{ paddingVertical: spacing.xl, gap: 4 }}>
                <AppText variant="bodySmall" weight="600">No maintenance records yet</AppText>
                <AppText variant="caption" color={colors.mutedForeground}>Your society will raise your first maintenance bill here.</AppText>
              </View>
            )}
          </View>

          <SectionHeader title="Society information" />
          <SocietyCard />
        </>
      )}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  topActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  notificationBell: { position: "relative", padding: 4 },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
});
