import { RotateCcw, Filter, Search, AlertTriangle, CheckCircle2, Clock } from "lucide-react-native";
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
import { usePlatformReversals } from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { formatCurrency, formatMonth } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import type { PlatformReversal } from "@/types/api";

type ReversalFilter = "all" | "completed" | "pending" | "failed";

const REVERSAL_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "completed" as const, label: "Completed" },
  { key: "pending" as const, label: "Pending" },
  { key: "failed" as const, label: "Failed" },
];

export function PlatformReversalsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<ReversalFilter>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const reversals = usePlatformReversals({ limit: 50 });

  const loading = reversals.isLoading && !reversals.data;
  const rows = reversals.data?.reversals.list ?? [];

  const filtered = rows.filter((item) => {
    const status = item.reversedAt ? "completed" : "pending";
    if (filter !== "all" && status !== filter) return false;
    if (search && !item.society.name.toLowerCase().includes(search.toLowerCase()) && !item.user.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const onRefresh = () => {
    setRefreshing(true);
    void reversals.refetch().finally(() => setRefreshing(false));
  };

  const statusStyles = {
    completed: { color: colors.success, bg: colors.successSoft, label: "Completed" },
    pending: { color: colors.warning, bg: colors.warningSoft, label: "Pending" },
    failed: { color: colors.destructive, bg: colors.destructiveSoft, label: "Failed" },
  } as const;

  if (reversals.isError && !reversals.data) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Reversals" subtitle="Platform-wide payment reversals" onBack={onBack} />
        <ErrorState message={errorMessage(reversals.error)} onRetry={() => void reversals.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Reversals" subtitle="Platform-wide payment reversals" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <Skeleton height={56} radius={8} />
            <Skeleton height={32} radius={4} width="40%" />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <TextField label="Search" placeholder="Search society, member..." value={search} onChangeText={setSearch} icon={Search} />
            <SegmentedControl options={REVERSAL_FILTERS} value={filter} onChange={setFilter} />
          </View>
        )}
        {reversals.data ? (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => <ReversalRow item={item} colors={colors} spacing={spacing} radius={radius} statusStyles={statusStyles} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <EmptyState icon={RotateCcw} title="No reversals" description="Payment reversals will appear here." />
            }
            contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.md }}
          />
        ) : null}
      </View>
    </Screen>
  );
}

function ReversalRow({
  item,
  colors,
  spacing,
  radius,
  statusStyles,
}: {
  item: PlatformReversal;
  colors: any;
  spacing: any;
  radius: any;
  statusStyles: any;
}) {
  const status = item.reversedAt ? "completed" : "pending";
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
            Original
          </AppText>
          <AppText variant="bodySmall" weight="700" color={colors.foreground}>
            {formatCurrency(Number(item.allocation.total))}
          </AppText>
        </View>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Reason
          </AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground} numberOfLines={1}>
            {item.reversalReason}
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
        {item.reversedAt && (
          <View style={styles.detail}>
            <AppText variant="micro" color={colors.mutedForeground} weight="600">
              Processed
            </AppText>
            <AppText variant="bodySmall" weight="600" color={colors.foreground}>
              {formatMonth(item.reversedAt)} by {item.reversedBy.name}
            </AppText>
          </View>
        )}
      </View>
    </Card>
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
