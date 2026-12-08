import { FileText, Filter, Search, Download, AlertTriangle, CheckCircle2, Clock } from "lucide-react-native";
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useState } from "react";

import { AppText } from "@/components/common/app-text";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { MetricTile } from "@/components/dashboard/metric-tile";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAdminMaintenance } from "@/features/admin/queries";
import type { AdminMaintenanceRecord } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatMonth, maintenanceStatusMeta } from "@/utils/format";
import { getAuthToken } from "@/api/client";
import { downloadInvoicePdf } from "@/utils/pdf";

type BillStatus = "all" | "open" | "paid" | "overdue";

const STATUS_FILTERS: { key: BillStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "paid", label: "Paid" },
  { key: "overdue", label: "Overdue" },
];

function recordResidentName(record: AdminMaintenanceRecord): string {
  if (typeof record.userId !== "string") {
    return record.userId.name || record.userId.email || "Resident";
  }
  return "Resident";
}

function recordFlat(record: AdminMaintenanceRecord): string | undefined {
  if (typeof record.userId !== "string") return record.userId.address;
  return undefined;
}

export function SocietyBillsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const router = useRouter();
  const [status, setStatus] = useState<BillStatus>("all");
  const [search, setSearch] = useState("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const maintenanceQuery = useAdminMaintenance();

  const records = maintenanceQuery.data ?? [];
  const query = search.trim().toLowerCase();

  const filteredRecords = records.filter((record) => {
    if (status !== "all" && record.status !== status) return false;
    if (query) {
      const haystack = [recordResidentName(record), recordFlat(record) ?? "", formatMonth(record.dueDate)].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const stats = {
    total: records.reduce((sum, b) => sum + b.monthlyAmount, 0),
    collected: records.filter((b) => b.status === "paid").reduce((sum, b) => sum + b.monthlyAmount, 0),
    outstanding: records.filter((b) => b.status !== "paid").reduce((sum, b) => sum + b.pendingAmount, 0),
    overdue: records.filter((b) => b.status === "overdue").length,
  };

  const onRefresh = async () => {
    try {
      await maintenanceQuery.refetch();
    } finally {
    }
  };

  const handleView = (record: AdminMaintenanceRecord) => {
    router.push(`/invoice/${record._id}`);
  };

  const handleDownload = async (record: AdminMaintenanceRecord) => {
    setDownloadingId(record._id);
    try {
      await downloadInvoicePdf(record._id, getAuthToken());
    } finally {
      setDownloadingId(null);
    }
  };

  const loading = maintenanceQuery.isLoading && maintenanceQuery.data === undefined;
  const error = maintenanceQuery.isError;
  const fetching = maintenanceQuery.isFetching;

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
      <ScreenHeader padded showBack title="Bills" subtitle="Maintenance bills for this society" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ padding: spacing.xl, gap: spacing.lg }}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={{ height: 100, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border }} />
            ))}
          </View>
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
              <Button label="Filter" variant="outline" icon={Filter} onPress={() => {}} />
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
              <FlatList
                data={filteredRecords}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <BillRow bill={item} colors={colors} spacing={spacing} radius={radius} s={s} onView={handleView} onDownload={handleDownload} downloading={downloadingId === item._id} />}
                contentContainerStyle={{ paddingBottom: spacing.xl }}
              />
            )}
          </ScrollView>
        )}
      </View>
    </Screen>
  );
}

function BillRow({ bill, colors, spacing, radius, s, onView, onDownload, downloading }: { bill: AdminMaintenanceRecord; colors: any; spacing: any; radius: any; s: any; onView: (record: AdminMaintenanceRecord) => void; onDownload: (record: AdminMaintenanceRecord) => void; downloading: boolean }) {
  const statusMeta = maintenanceStatusMeta(bill.status);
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
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>{recordResidentName(bill)}</AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {recordFlat(bill) ?? ""} Â· {formatMonth(bill.dueDate)}
          </AppText>
        </View>
        <View style={[{ backgroundColor: tone.bg }, s.statusBadge]}>
          <AppText variant="caption" weight="600" color={tone.color}>{statusMeta.label}</AppText>
        </View>
      </View>
      <View style={s.billDetails}>
        <View style={s.detailItem}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">Amount</AppText>
          <AppText variant="bodySmall" weight="700" color={colors.foreground}>{formatCurrency(bill.monthlyAmount / 100)}</AppText>
        </View>
        <View style={s.detailItem}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">Due Date</AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>{formatMonth(bill.dueDate)}</AppText>
        </View>
        <View style={s.detailItem}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">{isPaid ? "Paid On" : "Status"}</AppText>
          <AppText variant="bodySmall" weight="600" color={isPaid ? colors.success : colors.mutedForeground}>
            {isPaid && bill.paidAt ? formatMonth(bill.paidAt) : statusMeta.label}
          </AppText>
        </View>
      </View>
      <View style={s.billActions}>
        <Button label="View" variant="ghost" size="sm" icon={FileText} onPress={() => onView(bill)} />
        <Button label="Download" variant="ghost" size="sm" icon={Download} onPress={() => onDownload(bill)} loading={downloading} />
      </View>
    </Card>
  );
}

