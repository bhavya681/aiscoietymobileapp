import { CheckCircle2, Eye, FileText, Search, ShieldAlert } from "lucide-react-native";
import { useMemo, useState } from "react";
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
import { canManageActiveSociety, isPlatformAdmin, useAuthStore } from "@/store/auth-store";
import type { AdminMaintenanceRecord } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDateTime, maintenanceStatusMeta } from "@/utils/format";

import { useAdminMaintenance, useAdminUsers } from "@/features/admin/queries";

type MaintenanceStatusFilter = "all" | "pending" | "overdue" | "paid";

const STATUS_FILTERS: { key: MaintenanceStatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "overdue", label: "Overdue" },
  { key: "paid", label: "Paid" },
];

export function PaymentVerificationScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);
  const platformAdmin = isPlatformAdmin(me);

  const usersQuery = useAdminUsers(canManage);
  const maintenanceQuery = useAdminMaintenance();

  const [statusFilter, setStatusFilter] = useState<MaintenanceStatusFilter>("pending");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const users = useMemo(() => usersQuery.data?.members ?? [], [usersQuery.data]);
  const usersById = useMemo(
    () => new Map(users.map((u) => [u._id, u])),
    [users]
  );

  const records = useMemo(() => {
    let list = maintenanceQuery.data ?? [];
    if (statusFilter !== "all") {
      list = list.filter((r) => r.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((r) => {
        const user = usersById.get(typeof r.userId === "string" ? r.userId : r.userId._id);
        return (
          r._id.toLowerCase().includes(q) ||
          user?.name?.toLowerCase().includes(q) ||
          user?.email?.toLowerCase().includes(q) ||
          user?.flat?.toLowerCase().includes(q)
        );
      });
    }
    return list;
  }, [maintenanceQuery.data, statusFilter, search, usersById]);

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Payment Verification" subtitle="Track payment status" onBack={onBack} />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={ShieldAlert}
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
      <ScreenHeader showBack title="Payment Verification" subtitle={platformAdmin ? "Verify platform payments" : "Track maintenance payment status"} onBack={onBack} />

      {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}

      <Card style={{ margin: spacing.xl, gap: spacing.lg }}>
        <SectionHeader title={platformAdmin ? "Platform Payments" : "Maintenance Records"} />

        <View style={{ gap: spacing.md }}>
          <TextField
            icon={Search}
            value={search}
            onChangeText={setSearch}
            placeholder={platformAdmin ? "Search by transaction ID, name, email, flat..." : "Search by record ID, name, email, flat..."}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <SegmentedControl options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} />

          {maintenanceQuery.isLoading && maintenanceQuery.data === undefined ? (
            <View style={{ gap: spacing.sm }}>
              <Skeleton height={100} radius={radius.md} />
              <Skeleton height={100} radius={radius.md} />
              <Skeleton height={100} radius={radius.md} />
            </View>
          ) : maintenanceQuery.isError ? (
            <AlertBanner tone="danger" message={errorMessage(maintenanceQuery.error)} actionLabel="Retry" onAction={() => void maintenanceQuery.refetch()} />
          ) : records.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={search ? "No matches" : statusFilter === "pending" ? "No pending payments" : `No ${statusFilter} records`}
              description={search ? "Try a different search." : "Records will appear here when maintenance is raised."}
            />
          ) : (
            <FlatList
              data={records}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => <MaintenancePaymentRow record={item} usersById={usersById} colors={colors} spacing={spacing} radius={radius} platformAdmin={platformAdmin} />}
              ListEmptyComponent={<EmptyState icon={Search} title="No matches" />}
            />
          )}
        </View>
      </Card>

      {platformAdmin && (
        <Card style={{ margin: spacing.xl, marginTop: 0, gap: spacing.lg }}>
          <SectionHeader title="Note" />
          <AppText variant="caption" color={colors.mutedForeground}>
            Payment verification (approve/reject) is available for platform administrators via the platform payments API.
            Society administrators can track payment status through maintenance records above.
          </AppText>
        </Card>
      )}
    </Screen>
  );
}

function MaintenancePaymentRow({
  record,
  usersById,
  colors,
  spacing,
  radius,
  platformAdmin,
}: {
  record: AdminMaintenanceRecord;
  usersById: Map<string, any>;
  colors: any;
  spacing: any;
  radius: any;
  platformAdmin: boolean;
}) {
  const userId = typeof record.userId === "string" ? record.userId : record.userId._id;
  const user = usersById.get(userId);
  const statusMeta = maintenanceStatusMeta(record.status);

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ gap: 4, flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <AppText variant="bodySmall" weight="600">{record._id.slice(-8)}</AppText>
            <Badge label={statusMeta.label} tone={statusMeta.tone as any} size="sm" />
          </View>
          <AppText variant="caption" color={colors.mutedForeground}>
            {user ? `${user.name} (${user.flat || "No flat"})` : "Unknown resident"}
          </AppText>
          {user?.email && <AppText variant="micro" color={colors.mutedForeground}>{user.email}</AppText>}
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <AppText variant="body" weight="700">{formatCurrency(record.monthlyAmount)}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>{formatDateTime(record.dueDate)}</AppText>
        </View>
      </View>

      <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.md, gap: spacing.sm }}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="micro" color={colors.mutedForeground}>Pending Amount</AppText>
            <AppText variant="caption" weight="600">{formatCurrency(record.pendingAmount)}</AppText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="micro" color={colors.mutedForeground}>Payment Method</AppText>
            <AppText variant="caption" weight="600">{record.paymentMethod?.toUpperCase() || "—"}</AppText>
          </View>
          {record.paidAt && (
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="micro" color={colors.mutedForeground}>Paid At</AppText>
              <AppText variant="caption" weight="600">{formatDateTime(record.paidAt)}</AppText>
            </View>
          )}
        </View>

        {!platformAdmin && record.status !== "paid" && (
          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}>
            <View style={{ flex: 1 }}>
              <Button
                label="Mark as Paid"
                icon={CheckCircle2}
                variant="outline"
                onPress={() => Alert.alert("Not implemented", "Payment verification requires a backend endpoint to update maintenance payment status.")}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label="View Details"
                icon={Eye}
                variant="outline"
                onPress={() => Alert.alert("Record Details", `Record ID: ${record._id}\nAmount: ${formatCurrency(record.monthlyAmount)}\nStatus: ${statusMeta.label}`)}
              />
            </View>
          </View>
        )}
      </View>
    </Card>
  );
}