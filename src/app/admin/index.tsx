import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import {
  Building2,
  FileText,
  Grid,
  Home,
  LayoutDashboard,
  Search,
  ShieldAlert,
  User,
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
import { PlatformAdminScreen } from "@/components/admin/platform-admin-screen";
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
import { TextField } from "@/components/common/text-field";
import { Button } from "@/components/common/button";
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

type SocietyTabKey = "ledger" | "residents" | "bulk" | "interestPenalty" | "reports" | "financialPeriods";
type PlatformTabKey = "dashboard" | "societies" | "payments" | "analytics" | "settings";
type TabKey = SocietyTabKey | PlatformTabKey;
type AdminMode = "resident" | "society" | "platform";
type StatusFilter = "all" | "open" | "paid";
type Row =
  | { kind: "maintenance"; record: AdminMaintenanceRecord }
  | { kind: "user"; user: AdminUser };

const SOCIETY_TABS: { key: SocietyTabKey; label: string }[] = [
  { key: "ledger", label: "Ledger" },
  { key: "residents", label: "Members" },
  { key: "bulk", label: "Bulk Billing" },
  { key: "interestPenalty", label: "Interest & Penalty" },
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

  const societyTabs = platformAdmin
    ? SOCIETY_TABS
    : SOCIETY_TABS.filter((item) => item.key !== "financialPeriods");
  
  let currentTabs: { key: TabKey; label: string; icon?: any }[];
  let defaultTab: TabKey;
  
  if (adminMode === "resident") {
    currentTabs = [];
    defaultTab = "ledger";
  } else if (adminMode === "society") {
    currentTabs = societyTabs;
    defaultTab = "ledger";
  } else {
    currentTabs = PLATFORM_TABS;
    defaultTab = "dashboard";
  }

  if (currentTabs.length > 0 && !currentTabs.some((t) => t.key === tab)) {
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
      [user.name, user.email, user.address, user.role].some((field) =>
        (field ?? "").toLowerCase().includes(query)
      )
    );
  }, [users, query]);

  const data = useMemo(() => {
    const rows: Row[] = [];
    if (tab === "ledger") {
      for (const record of filteredRecords) rows.push({ kind: "maintenance", record });
    } else if (tab === "residents") {
      for (const user of filteredUsers) rows.push({ kind: "user", user });
    }
    return rows;
  }, [filteredRecords, filteredUsers, tab]);

  const loading = tab === "ledger" ? maintenanceQuery.isLoading : tab === "residents" ? usersQuery.isLoading : false;
  const refreshing = tab === "ledger" ? maintenanceQuery.isFetching : tab === "residents" ? usersQuery.isFetching : false;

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

  // Resident mode - show personal account view
  if (adminMode === "resident") {
    return (
      <Screen>
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg }}>
          <AdminModeSwitch
            currentMode={adminMode}
            onChange={setAdminMode}
            isSocietyAdmin={canManage}
            isPlatformAdmin={platformAdmin}
          />
        </View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.lg }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
            <Home size={36} color={colors.primary} />
          </View>
          <View style={{ gap: spacing.sm, alignItems: "center" }}>
            <AppText variant="title" weight="700" align="center">
              My Account
            </AppText>
            <AppText variant="body" color={colors.mutedForeground} align="center">
              You&apos;re viewing your personal account. Switch to Society Admin or Platform Admin to manage.
            </AppText>
          </View>
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button label="View Bills" icon={Wallet} onPress={() => router.push("/(tabs)/maintenance")} />
            <Button label="Payment History" icon={FileText} variant="outline" onPress={() => router.push("/(tabs)/payments")} />
          </View>
        </View>
      </Screen>
    );
  }

  // Platform Admin mode
  if (adminMode === "platform" && platformAdmin) {
    return (
      <Screen>
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg }}>
          <AdminModeSwitch
            currentMode={adminMode}
            onChange={setAdminMode}
            isSocietyAdmin={canManage}
            isPlatformAdmin={platformAdmin}
          />
        </View>
        <PlatformAdminScreen />
      </Screen>
    );
  }

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Admin" subtitle="Society operations" />
        {platformAdmin ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm }}>
            <AdminModeSwitch
              currentMode="society"
              onChange={setAdminMode}
              isSocietyAdmin={canManage}
              isPlatformAdmin={platformAdmin}
            />
          </View>
        ) : null}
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

  return (
    <SocietyAdminContent
      router={router}
      tabs={societyTabs}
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
      platformAdmin={platformAdmin}
      setAdminMode={setAdminMode}
    />
  );
}

function SocietyAdminContent({
  router,
  tabs,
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
  platformAdmin,
  setAdminMode,
}: {
  router: ReturnType<typeof useRouter>;
  tabs: { key: SocietyTabKey; label: string }[];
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
  data: Row[];
  refreshing: boolean;
  loading: boolean;
  onRefresh: () => void;
  copyInvite: () => void;
  toggleRole: (user: AdminUser) => void;
  confirmDelete: (user: AdminUser) => void;
  colors: any;
  spacing: any;
  radius: any;
  activeError: any;
  activeRefetch: any;
  renderItem: ListRenderItem<Row>;
  compactCurrency: (value: number) => string;
  platformAdmin: boolean;
  setAdminMode: (mode: AdminMode) => void;
}) {
  const [ledgerMode, setLedgerMode] = useState<"list" | "grid">("list");

  return (
    <Screen>
      <ScreenHeader padded showBack title="Admin" subtitle="Society operations" />
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm }}>
        <AdminModeSwitch
          currentMode="society"
          onChange={setAdminMode}
          isSocietyAdmin={canManage}
          isPlatformAdmin={platformAdmin}
        />
      </View>

      <View style={{ flex: 1 }}>
        <SectionHeader
          title={tabs.find((t) => t.key === tab)?.label ?? "Admin"}
          right={
            tab === "ledger" ? (
              <IconButton
                icon={ledgerMode === "list" ? Grid : User}
                onPress={() => setLedgerMode((m) => (m === "list" ? "grid" : "list"))}
                accessibilityLabel={ledgerMode === "list" ? "Grid view" : "List view"}
              />
            ) : null
          }
        />

        <View style={{ paddingHorizontal: spacing.xl, gap: spacing.md }}>
          <TextField
            label="Search"
            placeholder="Search..."
            value={search}
            onChangeText={setSearch}
            icon={Search}
            style={{ marginBottom: spacing.sm }}
          />

          {(tab === "ledger" || tab === "residents") && (
            <SegmentedControl
              options={STATUS_FILTERS}
              value={status}
              onChange={setStatus}
            />
          )}

          {(tab === "ledger" || tab === "residents") && notice && (
            <AlertBanner tone="info" message={notice} onDismiss={() => setNotice(null)} />
          )}

          {(activeError || loading) && (
            <ErrorState
              message={activeError ? errorMessage(activeError) : "An error occurred"}
              onRetry={activeRefetch}
            />
          )}

          {tab === "ledger" && ledgerMode === "grid" ? (
            <View style={{ gap: spacing.md }}>
              {data.map((row, index) =>
                row.kind === "maintenance" ? (
                  <Pressable
                    key={row.record._id}
                    onPress={() => router.push(`/invoice/${row.record._id}`)}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? colors.muted : colors.card,
                      borderRadius: radius.lg,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.border,
                      padding: spacing.lg,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <AppText variant="body" weight="600">
                        {recordResidentName(row.record)}
                      </AppText>
                      <AppText variant="caption" color={colors.mutedForeground}>
                        {formatMonth(row.record.dueDate)} · {maintenanceStatusMeta(row.record.status).label}
                      </AppText>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <AppText variant="body" weight="700" color={row.record.status === "paid" ? colors.success : colors.primary}>
                        {formatCurrency(row.record.pendingAmount)}
                      </AppText>
                      <AppText variant="caption" color={colors.mutedForeground}>
                        {compactCurrency(row.record.monthlyAmount)} / month
                      </AppText>
                    </View>
                  </Pressable>
                ) : null
              )}
              {data.length === 0 && (
                <EmptyState
                  icon={Wallet}
                  title="No bills found"
                  description={query ? "Try adjusting your search or filter." : "No maintenance records for this period."}
                />
              )}
            </View>
          ) : tab === "ledger" ? (
            <FlatList
              data={data}
              renderItem={renderItem}
              keyExtractor={(item) =>
                item.kind === "maintenance" ? item.record._id : item.user._id
              }
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
              ListEmptyComponent={
                <EmptyState
                  icon={Wallet}
                  title="No bills found"
                  description={query ? "Try adjusting your search or filter." : "No maintenance records for this period."}
                />
              }
              contentContainerStyle={{ paddingBottom: spacing.xl }}
            />
          ) : tab === "residents" ? (
            <FlatList
              data={data}
              renderItem={renderItem}
              keyExtractor={(item) => (item.kind === "user" ? item.user._id : "")}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
              ListEmptyComponent={
                <EmptyState
                  icon={Users}
                  title="No members found"
                  description={query ? "Try adjusting your search." : "No members in this society yet."}
                />
              }
              contentContainerStyle={{ paddingBottom: spacing.xl }}
            />
          ) : null}

          {tab === "residents" && !loading && (
            <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
              <SectionHeader title="Add Member" />
              <AddMemberSheet
                onAdded={(name) => setNotice(`${name} was added to this society.`)}
              />
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

function AddMemberSheet({ onAdded }: { onAdded: (name: string) => void }) {
  const { colors, spacing } = useAppTheme();
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [lookup, setLookup] = useState<MemberLookupUser | "none" | null>(null);
  const [looking, setLooking] = useState(false);
  const [role, setRole] = useState<"resident" | "admin">("resident");
  const [flat, setFlat] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doLookup = async () => {
    if (!email.trim() || looking) return;
    setLooking(true);
    setError(null);
    setLookup(null);
    try {
      const user = await lookupMember(email.trim().toLowerCase());
      setLookup(user ?? "none");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLooking(false);
    }
  };

  const doAdd = async () => {
    if (!lookup || lookup === "none" || loading) return;
    setLoading(true);
    setError(null);
    try {
      const member = await addSocietyMember({ email: lookup.email, role, flat: flat.trim() || undefined });
      onAdded(member.name);
      setVisible(false);
      setEmail("");
      setLookup(null);
      setFlat("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={loading ? () => undefined : () => setVisible(false)} title="Add member" description="Look up an existing account by email and add them to this society.">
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