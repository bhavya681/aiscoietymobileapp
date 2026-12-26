import { FileText, Search, Download, Edit3, Plus, Trash2, AlertTriangle, CheckCircle2, Clock } from "lucide-react-native";
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useState } from "react";

import { AppText } from "@/components/common/app-text";
import { BillEditSheet, type BillEditTarget } from "@/components/admin/bill-edit-sheet";
import { MaintenanceEditSheet, type MaintenanceEditTarget } from "@/components/admin/maintenance-edit-sheet";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { MetricTile } from "@/components/dashboard/metric-tile";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { TextField } from "@/components/common/text-field";
import { SkeletonList } from "@/components/common/skeleton";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSocietyBills } from "@/features/billing/queries";
import { useAdminUsers, useDeleteAdminMaintenance } from "@/features/admin/queries";
import type { Bill, BillStatus } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatMonth } from "@/utils/format";
import { getAuthToken } from "@/api/client";
import { downloadInvoicePdf } from "@/utils/pdf";
import { useToast } from "@/store/toast-store";

type BillFilterStatus = "all" | "open" | "paid" | "overdue";
type SocietyBill = Bill & { source?: "bill" | "maintenance" };

const STATUS_FILTERS: { key: BillFilterStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "paid", label: "Paid" },
  { key: "overdue", label: "Overdue" },
];

function billStatusMeta(status: BillStatus) {
  if (status === "paid") return { label: "Paid", tone: "success" as const };
  if (status === "overdue") return { label: "Overdue", tone: "danger" as const };
  if (status === "partially_paid") return { label: "Partially paid", tone: "warning" as const };
  if (status === "cancelled") return { label: "Cancelled", tone: "neutral" as const };
  if (status === "draft") return { label: "Draft", tone: "neutral" as const };
  return { label: "Issued", tone: "info" as const };
}

export function SocietyBillsScreen({ onBack, onCreate }: { onBack: () => void; onCreate?: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const router = useRouter();
  const [status, setStatus] = useState<BillFilterStatus>("all");
  const [search, setSearch] = useState("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<BillEditTarget | null>(null);
  const [editingMaintenance, setEditingMaintenance] = useState<MaintenanceEditTarget | null>(null);
  const deleteMaintenance = useDeleteAdminMaintenance();
  const toast = useToast();

  const billsQuery = useSocietyBills();
  const membersQuery = useAdminUsers();

  const records = (billsQuery.data?.bills ?? []) as SocietyBill[];
  const memberNames = new Map((membersQuery.data?.members ?? []).map((member) => [member._id, member.name]));
  const query = search.trim().toLowerCase();

  const filteredRecords = records.filter((record) => {
    if (status === "paid" && record.status !== "paid") return false;
    if (status === "overdue" && record.status !== "overdue") return false;
    if (status === "open" && (record.status === "paid" || record.status === "cancelled")) return false;
    if (query) {
      const haystack = [record.billNumber, record.flat ?? "", record.billingPeriod, record.userId, memberNames.get(record.userId) ?? ""].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const stats = {
    total: records.reduce((sum, b) => sum + (b.totalPayablePaise ?? b.principalPaise), 0) / 100,
    collected: records.reduce((sum, b) => sum + Math.max(0, (b.totalPayablePaise ?? b.principalPaise) - b.outstandingPaise), 0) / 100,
    outstanding: records.reduce((sum, b) => sum + b.outstandingPaise, 0) / 100,
    overdue: records.filter((b) => b.status === "overdue").length,
  };

  const onRefresh = () => {
    void billsQuery.refetch();
  };

  const handleView = (bill: SocietyBill) => {
    router.push(`/invoice/${bill._id}`);
  };

  const handleDownload = async (bill: SocietyBill) => {
    setDownloadingId(bill._id);
    try {
      await downloadInvoicePdf(bill._id, getAuthToken());
    } finally {
      setDownloadingId(null);
    }
  };

  const handleEdit = (bill: SocietyBill) => {
    if (bill.status === "paid") return;
    if (bill.source === "maintenance") {
      setEditingMaintenance({ maintenanceId: bill._id, amount: bill.principalPaise / 100, dueDate: bill.dueDate, status: bill.status === "overdue" ? "overdue" : "pending" });
      return;
    }
    setEditing({
      billId: bill._id,
      billNumber: bill.billNumber || `Bill · ${bill.billingPeriod}`,
      amount: bill.principalPaise / 100,
      dueDate: bill.dueDate,
      reason: bill.reason,
      status: bill.status,
    });
  };

  const handleDeleteMaintenance = (bill: SocietyBill) => {
    if (bill.source !== "maintenance" || bill.status === "paid") return;
    Alert.alert("Delete maintenance record?", "This removes the unpaid maintenance record for this resident.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteMaintenance.mutate(bill._id, {
          onSuccess: () => toast.add({ tone: "success", title: "Maintenance deleted", message: "The record was removed." }),
          onError: (error) => toast.add({ tone: "error", title: "Could not delete", message: errorMessage(error) }),
        }),
      },
    ]);
  };

  const loading = billsQuery.isLoading && billsQuery.data === undefined;
  const error = billsQuery.isError;
  const fetching = billsQuery.isFetching;

  const s = StyleSheet.create({
    summaryRow: {
      flexDirection: "row",
      gap: 12,
      justifyContent: "space-between",
    },
    filtersRow: {
      flexDirection: "row",
      gap: 12,
      alignItems: "flex-end",
    },
    billCard: {
      padding: 16,
      gap: 12,
      marginHorizontal: 16,
    },
    billHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
    billMember: {
      flex: 1,
      gap: 2,
    },
    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    billDetails: {
      flexDirection: "row",
      gap: 16,
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: "transparent",
      paddingBottom: 8,
    },
    detailItem: {
      flex: 1,
      gap: 2,
    },
    billActions: {
      flexDirection: "row",
      gap: 12,
      justifyContent: "flex-end",
      paddingTop: 4,
    },
  });

  return (
    <Screen>
      <ScreenHeader padded showBack title="Bills" subtitle="Maintenance bills for this society" onBack={onBack} right={onCreate ? <Button label="Create" icon={Plus} size="sm" fullWidth={false} onPress={onCreate} /> : undefined} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ padding: spacing.xl }}><SkeletonList count={4} height={118} /></View>
        ) : error ? (
          <View style={{ padding: spacing.xl }}>
            <Card>
              <EmptyState
                icon={FileText}
                title="Unable to load bills"
                description={errorMessage(error)}
                actionLabel="Retry"
                onAction={onRefresh}
              />
            </Card>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.md }}
            refreshControl={<RefreshControl refreshing={fetching} onRefresh={onRefresh} />}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ gap: spacing.md }}>
              <View style={s.summaryRow}>
                <MetricTile label="Total Billed" value={formatCurrency(stats.total)} icon={FileText} tone="primary" />
                <MetricTile label="Collected" value={formatCurrency(stats.collected)} icon={CheckCircle2} tone="success" />
              </View>
              <View style={s.summaryRow}>
                <MetricTile label="Outstanding" value={formatCurrency(stats.outstanding)} icon={AlertTriangle} tone="danger" />
                <MetricTile label="Overdue" value={`${stats.overdue} bills`} icon={Clock} tone="warning" />
              </View>
            </View>

            <SectionHeader title="Filters" />
            <View style={s.filtersRow}>
              <TextField
                label="Search"
                placeholder="Search member, flat..."
                value={search}
                onChangeText={setSearch}
                icon={Search}
                style={{ flex: 1 }}
              />
            </View>

            <SegmentedControl options={STATUS_FILTERS} value={status} onChange={setStatus} />

            {filteredRecords.length === 0 ? (
              <Card>
                <EmptyState
                  icon={FileText}
                  title={search ? "No matches" : "No bills"}
                  description={search ? "Try adjusting your search or filter." : "No maintenance bills for this society."}
                />
              </Card>
            ) : (
              <View style={{ gap: spacing.md }}>
                {filteredRecords.map((item) => (
                  <BillRow
                    key={item._id}
                    bill={item}
                    residentName={memberNames.get(item.userId)}
                    colors={colors}
                    spacing={spacing}
                    radius={radius}
                    s={s}
                    onView={handleView}
                    onEdit={handleEdit}
                    onDelete={handleDeleteMaintenance}
                    onDownload={handleDownload}
                    downloading={downloadingId === item._id}
                    deleting={deleteMaintenance.isPending && deleteMaintenance.variables === item._id}
                  />
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </View>
      <BillEditSheet key={editing?.billId ?? "closed"} target={editing} onClose={() => setEditing(null)} onSaved={() => setEditing(null)} />
      <MaintenanceEditSheet key={editingMaintenance?.maintenanceId ?? "maintenance-closed"} target={editingMaintenance} onClose={() => setEditingMaintenance(null)} onSaved={() => { setEditingMaintenance(null); toast.add({ tone: "success", title: "Maintenance updated", message: "The record was updated." }); }} />
    </Screen>
  );
}

function BillRow({ bill, residentName, colors, spacing, radius, s, onView, onEdit, onDelete, onDownload, downloading, deleting }: { bill: SocietyBill; residentName?: string; colors: any; spacing: any; radius: any; s: any; onView: (record: SocietyBill) => void; onEdit: (record: SocietyBill) => void; onDelete: (record: SocietyBill) => void; onDownload: (record: SocietyBill) => void; downloading: boolean; deleting: boolean }) {
  const statusMeta = billStatusMeta(bill.status);
  const toneColors: Record<string, { color: string; bg: string }> = {
    success: { color: colors.success, bg: colors.successSoft },
    danger: { color: colors.destructive, bg: colors.destructiveSoft },
    warning: { color: colors.warning, bg: colors.warningSoft },
    info: { color: colors.primary, bg: colors.primarySoft },
    neutral: { color: colors.mutedForeground, bg: colors.muted },
  };
  const tone = toneColors[statusMeta.tone] || { color: colors.mutedForeground, bg: colors.muted };
  const isPaid = bill.status === "paid";

  return (
    <Card style={s.billCard}>
      <View style={s.billHeader}>
        <View style={s.billMember}>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>{residentName ?? (bill.flat ? `Flat ${bill.flat}` : "Resident bill")}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {bill.billNumber || bill.billingPeriod || "Maintenance bill"} · {formatMonth(bill.dueDate)}
          </AppText>
        </View>
        <View style={[{ backgroundColor: tone.bg }, s.statusBadge]}>
          <AppText variant="caption" weight="600" color={tone.color}>{statusMeta.label}</AppText>
        </View>
      </View>
      <View style={s.billDetails}>
        <View style={s.detailItem}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">Amount</AppText>
          <AppText variant="bodySmall" weight="700" color={colors.foreground}>{formatCurrency(bill.principalPaise / 100)}</AppText>
        </View>
        <View style={s.detailItem}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">Due Date</AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>{formatMonth(bill.dueDate)}</AppText>
        </View>
        <View style={s.detailItem}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">Outstanding</AppText>
          <AppText variant="bodySmall" weight="600" color={isPaid ? colors.success : colors.mutedForeground}>
            {formatCurrency(bill.outstandingPaise / 100)}
          </AppText>
        </View>
      </View>
      <View style={s.billActions}>
        <Button label="View" variant="ghost" size="sm" icon={FileText} onPress={() => onView(bill)} />
        {!isPaid ? <Button label="Edit" variant="ghost" size="sm" icon={Edit3} onPress={() => onEdit(bill)} /> : null}
        {bill.source === "maintenance" && !isPaid ? <Button label="Delete" variant="ghost" size="sm" icon={Trash2} onPress={() => onDelete(bill)} loading={deleting} /> : null}
        <Button label="Download" variant="ghost" size="sm" icon={Download} onPress={() => onDownload(bill)} loading={downloading} />
      </View>
    </Card>
  );
}

