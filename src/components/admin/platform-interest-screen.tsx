import { TrendingUp, Filter, Search, AlertTriangle, CheckCircle2, Clock, ShieldAlert } from "lucide-react-native";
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
import { usePlatformInterest } from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { formatCurrency, formatMonth } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import type { PlatformInterestCalculation } from "@/types/api";

type InterestFilter = "all" | "active" | "pending" | "completed";

const INTEREST_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "active" as const, label: "Active" },
  { key: "pending" as const, label: "Pending" },
  { key: "completed" as const, label: "Completed" },
];

export function PlatformInterestScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<InterestFilter>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const interest = usePlatformInterest({ limit: 50 });

  const loading = interest.isLoading && !interest.data;
  const rows = interest.data?.calculations.list ?? [];

  const filtered = rows.filter((item) => {
    if (filter !== "all" && item.status !== filter) return false;
    if (search && !item.society.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const onRefresh = () => {
    setRefreshing(true);
    void interest.refetch().finally(() => setRefreshing(false));
  };

  const statusStyles = {
    active: { color: colors.primary, bg: colors.primarySoft, label: "Active" },
    pending: { color: colors.warning, bg: colors.warningSoft, label: "Pending" },
    completed: { color: colors.success, bg: colors.successSoft, label: "Completed" },
  } as const;

  if (interest.isError && !interest.data) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Interest Calculations" subtitle="Platform-wide interest management" onBack={onBack} />
        <ErrorState message={errorMessage(interest.error)} onRetry={() => void interest.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Interest Calculations" subtitle="Platform-wide interest management" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <Skeleton height={56} radius={8} />
            <Skeleton height={32} radius={4} width="40%" />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <TextField label="Search" placeholder="Search society..." value={search} onChangeText={setSearch} icon={Search} />
            <SegmentedControl options={INTEREST_FILTERS} value={filter} onChange={setFilter} />
          </View>
        )}
        {interest.data ? (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => <InterestRow item={item} colors={colors} spacing={spacing} radius={radius} statusStyles={statusStyles} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <EmptyState icon={TrendingUp} title="No interest calculations" description="Interest calculations will appear here." />
            }
            contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.md }}
          />
        ) : null}
        {interest.data && interest.data.summary ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl }}>
            <SectionHeader title="Summary" />
            <View style={{ gap: spacing.sm }}>
              <StatRow label="Total generated" value={interest.data.summary.totalInterestGenerated} tone="primary" />
              <StatRow label="Total paid" value={interest.data.summary.totalInterestPaid} tone="success" />
              <StatRow label="Total waived" value={interest.data.summary.totalInterestWaived} tone="muted" />
              <StatRow label="Outstanding" value={interest.data.summary.totalInterestOutstanding} tone="warning" />
            </View>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

function InterestRow({
  item,
  colors,
  spacing,
  radius,
  statusStyles,
}: {
  item: PlatformInterestCalculation;
  colors: any;
  spacing: any;
  radius: any;
  statusStyles: any;
}) {
  const style = statusStyles[item.status as keyof typeof statusStyles] ?? statusStyles.completed;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.societyInfo}>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {item.society.name}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {item.bill.billNumber} · {formatMonth(item.periodStart)}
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
            Interest generated
          </AppText>
          <AppText variant="bodySmall" weight="700" color={colors.primary}>
            {formatCurrency(Number(item.interestGenerated))}
          </AppText>
        </View>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Calculated
          </AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {formatMonth(item.calculationTimestamp)}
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
      <AppText variant="caption" weight="600" color={tone === "primary" ? colors.primary : tone === "success" ? colors.success : tone === "warning" ? colors.warning : colors.mutedForeground}>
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
    gap: 16,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "transparent",
  },
  detail: {
    flex: 1,
    gap: 2,
  },
});
