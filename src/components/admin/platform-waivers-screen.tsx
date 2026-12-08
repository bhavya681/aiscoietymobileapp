import { ShieldAlert, Filter, Search, AlertTriangle, CheckCircle2, Clock } from "lucide-react-native";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useState } from "react";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { usePlatformWaivers } from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { formatCurrency, formatMonth } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import type { PlatformWaiver } from "@/types/api";

type WaiverFilter = "all" | "approved" | "pending" | "rejected";

const WAIVER_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "approved" as const, label: "Approved" },
  { key: "pending" as const, label: "Pending" },
  { key: "rejected" as const, label: "Rejected" },
];

export function PlatformWaiversScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<WaiverFilter>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const waivers = usePlatformWaivers({ limit: 50 });

  const loading = waivers.isLoading && !waivers.data;
  const rows = waivers.data?.waivers.list ?? [];

  const filtered = rows.filter((item) => {
    if (filter !== "all") {
      const status = item.amountPaise >= 0 ? "approved" : "pending";
      if (status !== filter) return false;
    }
    if (search && !item.society.name.toLowerCase().includes(search.toLowerCase()) && !item.user.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const onRefresh = () => {
    setRefreshing(true);
    void waivers.refetch().finally(() => setRefreshing(false));
  };

  const statusStyles = {
    approved: { color: colors.success, bg: colors.successSoft, label: "Approved" },
    pending: { color: colors.warning, bg: colors.warningSoft, label: "Pending" },
    rejected: { color: colors.destructive, bg: colors.destructiveSoft, label: "Rejected" },
  } as const;

  if (waivers.isError && !waivers.data) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Waivers" subtitle="Platform-wide waiver management" onBack={onBack} />
        <ErrorState message={errorMessage(waivers.error)} onRetry={() => void waivers.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Waivers" subtitle="Platform-wide waiver management" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <Skeleton height={56} radius={8} />
            <Skeleton height={32} radius={4} width="40%" />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <TextField label="Search" placeholder="Search society, member..." value={search} onChangeText={setSearch} icon={Search} />
            <SegmentedControl options={WAIVER_FILTERS} value={filter} onChange={setFilter} />
          </View>
        )}
        {waivers.data ? (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => <WaiverRow item={item} colors={colors} spacing={spacing} radius={radius} statusStyles={statusStyles} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <EmptyState icon={ShieldAlert} title="No waivers" description="Waiver requests will appear here." />
            }
            contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.md }}
          />
        ) : null}
        {waivers.data && waivers.data.summary ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl }}>
            <SectionHeader title="Summary" />
            <View style={{ gap: spacing.sm }}>
              <StatRow label="Total waivers" value={String(waivers.data.summary.totalWaivers)} tone="primary" />
              <StatRow label="Total waived" value={waivers.data.summary.totalWaivedAmount} tone="success" />
            </View>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

function WaiverRow({
  item,
  colors,
  spacing,
  radius,
  statusStyles,
}: {
  item: PlatformWaiver;
  colors: any;
  spacing: any;
  radius: any;
  statusStyles: any;
}) {
  const status = item.amountPaise >= 0 ? "approved" : "pending";
  const style = statusStyles[status as keyof typeof statusStyles] ?? statusStyles.pending;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.societyInfo}>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {item.user.name}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {item.society.name} · Flat {item.bill.billNumber}
          </AppText>
        </View>
        <View style={[{ backgroundColor: style.bg }, styles.statusBadge]}>
          <AppText variant="caption" weight="600" color={style.color}>
            {style.label}
          </AppText>
        </View>
      </View>
      <View style={styles.details}>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Waiver amount
          </AppText>
          <AppText variant="bodySmall" weight="700" color={colors.primary}>
            {formatCurrency(Number(item.amount))}
          </AppText>
        </View>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Reason
          </AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground} numberOfLines={1}>
            {item.reason}
          </AppText>
        </View>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Requested
          </AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {formatMonth(item.createdAt)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

function StatRow({ label, value, tone }: { label: string; value: string; tone: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
      <AppText variant="caption" color={colors.mutedForeground}>
        {label}
      </AppText>
      <AppText variant="caption" weight="600" color={tone === "primary" ? colors.primary : tone === "success" ? colors.success : colors.mutedForeground}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 12,
    marginHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  societyInfo: {
    flex: 1,
    gap: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  details: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "transparent",
  },
  detail: {
    flex: 1,
    minWidth: 140,
    gap: 2,
  },
});
