import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import {
  Building2,
  Copy,
  Grid,
  IndianRupee,
  LayoutDashboard,
  Plus,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItem,
} from "react-native";

import { AdminMaintenanceRow } from "@/components/admin/admin-maintenance-row";
import { AdminModeSwitch } from "@/components/admin/admin-mode-switch";
import { BulkBillingScreen } from "@/components/admin/bulk-billing-screen";
import { FinancialPeriodScreen } from "@/components/admin/financial-period-screen";
import { FinancialReportsScreen } from "@/components/admin/financial-reports-screen";
import { InterestPenaltyConfigScreen } from "@/components/admin/interest-penalty-config-screen";
import { PaymentVerificationScreen } from "@/components/admin/payment-verification-screen";
import { RaiseMaintenanceSheet } from "@/components/admin/raise-maintenance-sheet";
import { ResidentRow } from "@/components/admin/resident-row";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { IconButton } from "@/components/common/misc";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Sheet } from "@/components/common/sheet";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { Button } from "@/components/common/button";
import { MetricTile } from "@/components/dashboard/metric-tile";
import {
  addSocietyMember,
  lookupMember,
} from "@/api/societies";
import {
  useAdminMaintenance,
  useAdminUsers,
  useCreateMaintenance,
  useDeleteUser,
  useUpdateUserRole,
} from "@/features/admin/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, isPlatformAdmin, useAuthStore } from "@/store/auth-store";
import type { AdminMaintenanceRecord, AdminUser, MemberLookupUser } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import {
  formatCurrency,
  formatMonth,
  maintenanceStatusMeta,
} from "@/utils/format";

type SocietyTabKey = "ledger" | "residents" | "bulk" | "interestPenalty" | "paymentVerification" | "reports" | "financialPeriods";
type PlatformTabKey = "dashboard" | "societies" | "payments" | "analytics" | "settings";
type TabKey = SocietyTabKey | PlatformTabKey;
type StatusFilter = "all" | "open" | "paid";
type Row =
  | { kind: "maintenance"; record: AdminMaintenanceRecord }
  | { kind: "user"; user: AdminUser };

const SOCIETY_TABS: { key: SocietyTabKey; label: string }[] = [
  { key: "ledger", label: "Ledger" },
  { key: "residents", label: "Members" },
  { key: "bulk", label: "Bulk Billing" },
  { key: "interestPenalty", label: "Interest & Penalty" },
  { key: "paymentVerification", label: "Payments" },
  { key: "reports", label: "Reports" },
  { key: "financialPeriods", label: "Periods" },
];

const PLATFORM_TABS: { key: PlatformTabKey; label: string; icon: any }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "societies", label: "Societies", icon: Building2 },
  { key: "payments", label: "Payments", icon: Wallet },
  { key: "analytics", label: "Analytics", icon: Grid },
  { key: "settings", label: "Settings", icon: ShieldAlert },
];

const STATUS_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "open" as const, label: "Open" },
  { key: "paid" as const, label: "Paid" },
];

function recordResidentName(record: AdminMaintenanceRecord): string {
  if (typeof record.userId === "string") return "Resident";
  return record.userId.name || record.userId.email || "Resident";
}

function compactCurrency(value: number): string {
  if (value >= 10_000_000) return `₹${(value / 10_000_000).toFixed(1)}Cr`;
  if (value >= 100_000) return `₹${(value / 100_000).toFixed(1)}L`;
  if (value >= 1_000) return `₹${(value / 1_000).toFixed(1)}k`;
  return formatCurrency(value, { compactZero: true });
}

export default function AdminScreen() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const adminMode = useAuthStore((state) => state.adminMode);
  const setAdminMode = useAuthStore((state) => state.setAdminMode);
  const canManage = canManageActiveSociety(me);
  const platformAdmin = isPlatformAdmin(me);
  const myRole = me?.activeSociety?.role;

  const usersQuery = useAdminUsers(canManage);
  const maintenanceQuery = useAdminMaintenance();
  const createMutation = useCreateMaintenance();
  const roleMutation = useUpdateUserRole();
  const deleteMutation = useDeleteUser();

  const [tab, setTab] = useState<TabKey>("ledger");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [raising, setRaising] = useState(false);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const currentTabs = adminMode === "society" ? SOCIETY_TABS : PLATFORM_TABS;
  const defaultTab = adminMode === "society" ? "ledger" : "dashboard";

  if (!currentTabs.some((t) => t.key === tab)) {
    setTab(defaultTab);
  }

  const users = useMemo(() => usersQuery.data?.members ?? [], [usersQuery.data]);
  const inviteCode = usersQuery.data?.inviteCode;
  const query = search.trim().toLowerCase();

  const usersById = useMemo(
    () => new Map(users.map((user) => [user._id, user])),
    [users]
  );

  const records = useMemo(() => {
    return (maintenanceQuery.data ?? []).map((record) => {
      if (typeof record.userId !== "string") return record;
      const resident = usersById.get(record.userId);
      if (!resident) return record;
      return {
        ...record,
        userId: {
          _id: resident._id,
          name: resident.name,
          email: resident.email,
          address: resident.address,
        },
      };
    });
  }, [maintenanceQuery.data, usersById]);

  const residents = useMemo(
    () => users.filter((user) => user.role === "resident"),
    [users]
  );

  const stats = useMemo(() => {
    let outstanding = 0;
    let collected = 0;
    let overdue = 0;
    for (const record of records) {
      if (record.status === "paid") collected += record.monthlyAmount;
      else {
        outstanding += record.pendingAmount;
        if (record.status === "overdue") overdue += 1;
      }
    }
    const admins = users.filter((u) => u.role === "admin" || u.role === "owner").length;
    return { residents: residents.length, admins, outstanding, collected, overdue };
  }, [records, residents.length, users]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      if (status === "open" && record.status === "paid") return false;
      if (status === "paid" && record.status !== "paid") return false;
      if (!query) return true;
      const haystack = [
        recordResidentName(record),
        typeof record.userId === "string" ? "" : record.userId.email,
        formatMonth(record.dueDate),
        maintenanceStatusMeta(record.status).label,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [records, status, query]);

  const filteredUsers = useMemo(() => {
    if (!query) return users;
    return users.filter((user) =>
      [user.name, user.email, user.address, user.phone, user.flat, user.role]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [users, query]);

  const data: Row[] = useMemo(() => {
    if (tab === "ledger") {
      return filteredRecords.map((record) => ({ kind: "maintenance" as const, record }));
    }
    return filteredUsers.map((user) => ({ kind: "user" as const, user }));
  }, [tab, filteredRecords, filteredUsers]);

  const refreshing = usersQuery.isRefetching || maintenanceQuery.isRefetching;
  const loading =
    (usersQuery.isLoading && !usersQuery.data) ||
    (maintenanceQuery.isLoading && !maintenanceQuery.data);

  const onRefresh = () => {
    void Promise.allSettled([usersQuery.refetch(), maintenanceQuery.refetch()]);
  };

  const copyInvite = async () => {
    if (!inviteCode) return;
    await Clipboard.setStringAsync(inviteCode);
    setNotice(`Invite code ${inviteCode} copied.`);
  };

  const toggleRole = (user: AdminUser) => {
    if (user.role === "owner") return;
    if (user._id === me?._id) return;
    if (myRole !== "owner" && user.role === "admin") return;
    const nextRole = user.role === "admin" ? "resident" : "admin";

    Alert.alert(
      nextRole === "admin" ? "Grant admin access?" : "Remove admin access?",
      nextRole === "admin"
        ? `${user.name} will be able to manage this society.`
        : `${user.name} will lose society admin access.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: nextRole === "admin" ? "Make admin" : "Make resident",
          onPress: () => {
            roleMutation.mutate(
              { id: user._id, role: nextRole },
              {
                onSuccess: () => setNotice(`${user.name} is now ${nextRole === "admin" ? "an administrator" : "a resident"}.`),
                onError: (error) => Alert.alert("Could not update role", errorMessage(error)),
              }
            );
          },
        },
      ]
    );
  };

  const confirmDelete = (user: AdminUser) => {
    if (user.role === "owner" || user._id === me?._id) return;
    Alert.alert(
      `Remove ${user.name}?`,
      "This removes their membership from this society only. Billing history is kept.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            deleteMutation.mutate(user._id, {
              onSuccess: () => setNotice(`${user.name} was removed from this society.`),
              onError: (error) => Alert.alert("Could not remove member", errorMessage(error)),
            });
          },
        },
      ]
    );
  };

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Admin" subtitle="Society operations" />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={ShieldAlert}
            title="Society admin access only"
            description="This area is limited to the owner or admins of the active society."
            actionLabel="Go back"
            onAction={() => router.back()}
          />
        </Card>
      </Screen>
    );
  }

  const activeError = tab === "ledger" ? maintenanceQuery.error : tab === "residents" ? usersQuery.error : null;
  const activeRefetch = tab === "ledger" ? maintenanceQuery.refetch : tab === "residents" ? usersQuery.refetch : undefined;

  const renderItem: ListRenderItem<Row> = ({ item }) => {
    if (item.kind === "maintenance") {
      return (
        <View style={{ backgroundColor: colors.card, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: spacing.lg }}>
          <AdminMaintenanceRow
            record={item.record}
            last
            onPress={() => router.push(`/invoice/${item.record._id}`)}
          />
        </View>
      );
    }
    const user = item.user;
    const isSelf = user._id === me?._id;
    const canEditRole = !isSelf && user.role !== "owner" && (myRole === "owner" || user.role === "resident");
    const canRemove = !isSelf && user.role !== "owner" && (myRole === "owner" || user.role === "resident");
    return (
      <View style={{ backgroundColor: colors.card, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: spacing.lg }}>
        <ResidentRow
          user={user}
          isSelf={isSelf}
          canToggleRole={canEditRole}
          canDelete={canRemove}
          onToggleRole={() => toggleRole(user)}
          onDelete={() => confirmDelete(user)}
          last
        />
      </View>
    );
  };

  if (tab === "bulk") {
    return (
      <Screen>
        <BulkBillingScreen onBack={() => router.back()} />
      </Screen>
    );
  }

  if (tab === "interestPenalty") {
    return (
      <Screen>
        <InterestPenaltyConfigScreen onBack={() => router.back()} />
      </Screen>
    );
  }

  if (tab === "paymentVerification") {
    return (
      <Screen>
        <PaymentVerificationScreen onBack={() => router.back()} />
      </Screen>
    );
  }

  if (tab === "reports") {
    return (
      <Screen>
        <FinancialReportsScreen onBack={() => router.back()} />
      </Screen>
    );
  }

  if (tab === "financialPeriods") {
    return (
      <Screen>
        <FinancialPeriodScreen onBack={() => router.back()} />
      </Screen>
    );
  }

  if (adminMode === "platform") {
    return (
      <Screen>
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg }}>
          <AdminModeSwitch
            currentMode={adminMode}
            onChange={setAdminMode}
            isPlatformAdmin={platformAdmin}
          />
        </View>
        <PlatformAdminContent
          router={router}
          tab={tab as PlatformTabKey}
          setTab={setTab}
          search={search}
          setSearch={setSearch}
          me={me}
          colors={colors}
          spacing={spacing}
          radius={radius}
        />
      </Screen>
    );
  }

  return (
    <SocietyAdminContent
      router={router}
      tab={tab as SocietyTabKey}
      setTab={setTab}
      status={status}
      setStatus={setStatus}
      search={search}
      setSearch={setSearch}
      raising={raising}
      setRaising={setRaising}
      adding={adding}
      setAdding={setAdding}
      notice={notice}
      setNotice={setNotice}
      me={me}
      myRole={myRole}
      canManage={canManage}
      usersQuery={usersQuery}
      maintenanceQuery={maintenanceQuery}
      createMutation={createMutation}
      roleMutation={roleMutation}
      deleteMutation={deleteMutation}
      users={users}
      inviteCode={inviteCode}
      query={query}
      usersById={usersById}
      records={records}
      residents={residents}
      stats={stats}
      filteredRecords={filteredRecords}
      filteredUsers={filteredUsers}
      data={data}
      refreshing={refreshing}
      loading={loading}
      onRefresh={onRefresh}
      copyInvite={copyInvite}
      toggleRole={toggleRole}
      confirmDelete={confirmDelete}
      colors={colors}
      spacing={spacing}
      radius={radius}
      activeError={activeError}
      activeRefetch={activeRefetch}
      renderItem={renderItem}
      compactCurrency={compactCurrency}
    />
  );
}

function PlatformAdminContent({
  router,
  tab,
  setTab,
  search,
  setSearch,
  me,
  colors,
  spacing,
  radius,
}: {
  router: ReturnType<typeof useRouter>;
  tab: PlatformTabKey;
  setTab: (t: PlatformTabKey) => void;
  search: string;
  setSearch: (s: string) => void;
  me: any;
  colors: any;
  spacing: any;
  radius: any;
}) {
  return (
    <View style={{ gap: spacing.lg }}>
      <ScreenHeader
        showBack
        compact
        eyebrow="Platform Administration"
        title={PLATFORM_TABS.find((t) => t.key === tab)?.label ?? "Dashboard"}
        subtitle="Manage societies, payments, and platform settings."
      />

      <SegmentedControl
        options={PLATFORM_TABS.map((t) => ({ key: t.key, label: t.label }))}
        value={tab}
        onChange={(next) => { setTab(next); setSearch(""); }}
      />
      <TextField icon={Search} value={search} onChangeText={setSearch} placeholder="Search..." autoCapitalize="none" autoCorrect={false} />

      <View style={{ gap: spacing.md }}>
        {tab === "dashboard" && (
          <>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <MetricTile icon={Building2} label="Total Societies" value="—" hint="All registered" tone="primary" />
              <MetricTile icon={Wallet} label="Total Revenue" value="—" hint="Platform revenue" tone="success" />
            </View>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <MetricTile icon={Users} label="Active Users" value="—" hint="Across societies" tone="primary" />
              <MetricTile icon={Grid} label="Payouts Pending" value="—" hint="Awaiting settlement" tone="warning" />
            </View>
            <Card style={{ gap: spacing.md }}>
              <AppText variant="bodySmall" weight="600">Quick Actions</AppText>
              <View style={{ flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" }}>
                <Button label="Create Society" variant="outline" icon={Building2} onPress={() => router.push("/admin/platform/societies/new" as any)} />
                <Button label="View Payments" variant="outline" icon={Wallet} onPress={() => setTab("payments")} />
                <Button label="Analytics" variant="outline" icon={Grid} onPress={() => setTab("analytics")} />
                <Button label="Settings" variant="outline" icon={ShieldAlert} onPress={() => setTab("settings")} />
              </View>
            </Card>
          </>
        )}

        {tab === "societies" && (
          <Card style={{ gap: spacing.md }}>
            <AppText variant="bodySmall" weight="600">Societies Management</AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              List, search, and manage all societies on the platform. Create new societies, view details, and manage subscriptions.
            </AppText>
            <Button label="Create Society" icon={Building2} onPress={() => router.push("/admin/platform/societies/new" as any)} />
            <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
              <AppText variant="micro" color={colors.mutedForeground}>Coming soon: Full societies list with search, filters, and management actions.</AppText>
            </View>
          </Card>
        )}

        {tab === "payments" && (
          <Card style={{ gap: spacing.md }}>
            <AppText variant="bodySmall" weight="600">Platform Payments</AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              View all payments across societies, manage payouts, and handle disputes.
            </AppText>
            <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
              <AppText variant="micro" color={colors.mutedForeground}>Coming soon: Payment dashboard with filters, export, and payout management.</AppText>
            </View>
          </Card>
        )}

        {tab === "analytics" && (
          <Card style={{ gap: spacing.md }}>
            <AppText variant="bodySmall" weight="600">Platform Analytics</AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              Revenue trends, society growth, user engagement, and collection metrics.
            </AppText>
            <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
              <AppText variant="micro" color={colors.mutedForeground}>Coming soon: Charts and reports for platform-wide analytics.</AppText>
            </View>
          </Card>
        )}

        {tab === "settings" && (
          <Card style={{ gap: spacing.md }}>
            <AppText variant="bodySmall" weight="600">Platform Settings</AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              Configure platform defaults, fee structure, notification templates, and integrations.
            </AppText>
            <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
              <AppText variant="micro" color={colors.mutedForeground}>Coming soon: Platform configuration and feature flags.</AppText>
            </View>
          </Card>
        )}
      </View>
    </View>
  );
}

function SocietyAdminContent({
  router,
  tab,
  setTab,
  status,
  setStatus,
  search,
  setSearch,
  raising,
  setRaising,
  adding,
  setAdding,
  notice,
  setNotice,
  me,
  myRole,
  canManage,
  usersQuery,
  maintenanceQuery,
  createMutation,
  roleMutation,
  deleteMutation,
  users,
  inviteCode,
  query,
  usersById,
  records,
  residents,
  stats,
  filteredRecords,
  filteredUsers,
  data,
  refreshing,
  loading,
  onRefresh,
  copyInvite,
  toggleRole,
  confirmDelete,
  colors,
  spacing,
  radius,
  activeError,
  activeRefetch,
  renderItem,
  compactCurrency,
}: {
  router: ReturnType<typeof useRouter>;
  tab: SocietyTabKey;
  setTab: (t: SocietyTabKey) => void;
  status: StatusFilter;
  setStatus: (s: StatusFilter) => void;
  search: string;
  setSearch: (s: string) => void;
  raising: boolean;
  setRaising: (r: boolean) => void;
  adding: boolean;
  setAdding: (a: boolean) => void;
  notice: string | null;
  setNotice: (n: string | null) => void;
  me: any;
  myRole: any;
  canManage: boolean;
  usersQuery: any;
  maintenanceQuery: any;
  createMutation: any;
  roleMutation: any;
  deleteMutation: any;
  users: any[];
  inviteCode: string | undefined;
  query: string;
  usersById: Map<string, any>;
  records: any[];
  residents: any[];
  stats: any;
  filteredRecords: any[];
  filteredUsers: any[];
  data: any[];
  refreshing: boolean;
  loading: boolean;
  onRefresh: () => void;
  copyInvite: () => void;
  toggleRole: (user: any) => void;
  confirmDelete: (user: any) => void;
  colors: any;
  spacing: any;
  radius: any;
  activeError: any;
  activeRefetch: any;
  renderItem: any;
  compactCurrency: (value: number) => string;
}) {
  return (
    <>
      <AdminModeSwitch
        currentMode="society"
        onChange={() => {}}
        isPlatformAdmin={false}
      />
      <FlatList
        data={data}
        keyExtractor={(item) => (item.kind === "maintenance" ? item.record._id : item.user._id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.huge, gap: 8 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} progressBackgroundColor={colors.card} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md }}>
            <ScreenHeader
              showBack
              compact
              eyebrow={me?.activeSociety?.name ?? "Administration"}
              title="Society operations"
              subtitle="Bills, members and access for the active society."
              right={
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {tab === "residents" ? (
                    <IconButton icon={UserPlus} accessibilityLabel="Add member" onPress={() => setAdding(true)} filled />
                  ) : (
                    <IconButton icon={Plus} accessibilityLabel="Raise maintenance" onPress={() => { createMutation.reset(); setRaising(true); }} filled disabled={users.length === 0} />
                  )}
                </View>
              }
            />

            {inviteCode ? (
              <Pressable onPress={() => void copyInvite()} accessibilityRole="button">
                <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="micro" color={colors.mutedForeground}>Invite code</AppText>
                    <AppText variant="body" weight="700">{inviteCode}</AppText>
                  </View>
                  <Copy size={16} color={colors.primary} />
                </Card>
              </Pressable>
            ) : null}

            {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}
            {usersQuery.isError && maintenanceQuery.isError ? (
              <AlertBanner tone="danger" message={errorMessage(maintenanceQuery.error)} actionLabel="Retry" onAction={onRefresh} />
            ) : null}

            {loading ? (
              <View style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <Skeleton height={112} radius={14} />
                  <Skeleton height={112} radius={14} />
                </View>
              </View>
            ) : (
              <View style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <MetricTile icon={Users} label="Residents" value={String(stats.residents)} hint={`${stats.admins} admins/owners`} tone="primary" />
                  <MetricTile icon={ShieldAlert} label="Overdue" value={String(stats.overdue)} hint={stats.overdue === 0 ? "All clear" : "Need follow-up"} tone={stats.overdue === 0 ? "success" : "danger"} />
                </View>
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <MetricTile icon={Wallet} label="Outstanding" value={compactCurrency(stats.outstanding)} hint="Across open bills" tone={stats.outstanding === 0 ? "success" : "warning"} />
                  <MetricTile icon={IndianRupee} label="Collected" value={compactCurrency(stats.collected)} hint="All settled bills" tone="success" />
                </View>
              </View>
            )}

            <SegmentedControl options={SOCIETY_TABS} value={tab} onChange={(next) => { setTab(next); setSearch(""); }} />
            <TextField icon={Search} value={search} onChangeText={setSearch} placeholder={tab === "ledger" ? "Search bills by resident or month" : "Search members by name or email"} autoCapitalize="none" autoCorrect={false} />
            {tab === "ledger" ? <SegmentedControl options={STATUS_FILTERS} value={status} onChange={setStatus} /> : null}
            <SectionHeader title={tab === "ledger" ? "Maintenance ledger" : "Members"} caption={`${data.length} ${tab === "ledger" ? (data.length === 1 ? "bill" : "bills") : (data.length === 1 ? "member" : "members")}`} />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={{ gap: 8 }}><Skeleton height={72} radius={14} /><Skeleton height={72} radius={14} /></View>
          ) : activeError ? (
          <Card>
            <ErrorState
              message={errorMessage(activeError)}
              onRetry={() => {
                if (activeRefetch) void activeRefetch();
              }}
            />
          </Card>
        ) : (
          <Card><EmptyState icon={tab === "ledger" ? Wallet : Users} title={query ? "No matches" : tab === "ledger" ? "No bills yet" : "No members yet"} description={query ? "Try a different search." : tab === "ledger" ? "Raise the first maintenance bill." : "Add members by email."} /></Card>
        )}
      />

      {raising ? (
        <RaiseMaintenanceSheet
          visible
          users={users}
          loading={createMutation.isPending}
          error={createMutation.isError ? errorMessage(createMutation.error) : undefined}
          onClose={() => { setRaising(false); createMutation.reset(); }}
          onSubmit={(input) => {
            createMutation.mutate(input, {
              onSuccess: (record: AdminMaintenanceRecord) => {
                const resident = users.find((u) => u._id === input.userId);
                setRaising(false);
                setNotice(`${formatCurrency(record.monthlyAmount)} bill created for ${resident?.name ?? "the resident"}.`);
              },
            });
          }}
        />
      ) : null}

      {adding ? (
        <AddMemberSheet
          visible
          onClose={() => setAdding(false)}
          onAdded={(name) => { setAdding(false); setNotice(`${name} added to this society.`); void usersQuery.refetch(); }}
        />
      ) : null}
    </>
  );
}

function AddMemberSheet({
  visible,
  onClose,
  onAdded,
}: {
  visible: boolean;
  onClose: () => void;
  onAdded: (name: string) => void;
}) {
  const { colors, spacing } = useAppTheme();
  const [email, setEmail] = useState("");
  const [lookup, setLookup] = useState<MemberLookupUser | null | "none">("none");
  const [role, setRole] = useState<"resident" | "admin">("resident");
  const [flat, setFlat] = useState("");
  const [loading, setLoading] = useState(false);
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doLookup = async () => {
    if (!email.trim()) return;
    setLooking(true);
    setError(null);
    setLookup("none");
    try {
      const user = await lookupMember(email.trim().toLowerCase());
      setLookup(user ?? null);
      if (!user) setError("No account found. Ask the person to sign up first.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLooking(false);
    }
  };

  const doAdd = async () => {
    if (!lookup || lookup === "none") return;
    if (lookup.alreadyMember) {
      setError("This person is already a member.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const member = await addSocietyMember({ email: lookup.email, role, flat: flat.trim() || undefined });
      onAdded(member.name);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={loading ? () => undefined : onClose} title="Add member" description="Look up an existing account by email and add them to this society.">
      <TextField label="Email" value={email} onChangeText={(t) => { setEmail(t); setLookup("none"); }} autoCapitalize="none" keyboardType="email-address" placeholder="person@example.com" />
      <Button label="Look up" variant="secondary" onPress={() => void doLookup()} loading={looking} disabled={!email.trim() || looking} />

      {lookup && lookup !== "none" ? (
        <Card style={{ gap: spacing.sm }}>
          <AppText variant="bodySmall" weight="600">{lookup.name}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>{lookup.email}</AppText>
          {lookup.alreadyMember ? (
            <AppText variant="caption" color={colors.warning}>Already a member of this society.</AppText>
          ) : (
            <>
              <SegmentedControl options={[{ key: "resident" as const, label: "Resident" }, { key: "admin" as const, label: "Admin" }]} value={role} onChange={setRole} />
              <TextField label="Flat (optional)" value={flat} onChangeText={setFlat} placeholder="B-402" />
              <Button label="Add member" onPress={() => void doAdd()} loading={loading} disabled={loading} />
            </>
          )}
        </Card>
      ) : null}

      {error ? <AlertBanner tone="danger" message={error} /> : null}
    </Sheet>
  );
}