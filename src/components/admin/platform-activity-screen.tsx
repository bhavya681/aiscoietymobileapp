import { Activity, Filter, Search, AlertTriangle, Building2, CheckCircle2, Clock, User, Wallet, Users, ShieldAlert, TrendingUp } from "lucide-react-native";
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
import { usePlatformAudit } from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { formatDateTime, StatusTone } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import type { PlatformAuditLog } from "@/types/api";

type ActivityFilter = "all" | "societies" | "payments" | "members" | "config";

const ACTIVITY_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "societies" as const, label: "Societies" },
  { key: "payments" as const, label: "Payments" },
  { key: "members" as const, label: "Members" },
  { key: "config" as const, label: "Config" },
];

const typeIconMap: Record<string, any> = {
  societies: Building2,
  payments: Wallet,
  members: Users,
  config: ShieldAlert,
  all: Activity,
};

export function PlatformActivityScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const audit = usePlatformAudit({ limit: 50 });

  const loading = audit.isLoading && !audit.data;
  const rows = audit.data?.logs.list ?? [];

  const filtered = rows.filter((log) => {
    if (filter !== "all") {
      const type = categorizeActivity(log.action, log.entityType);
      if (type !== filter) return false;
    }
    if (search && !log.action.toLowerCase().includes(search.toLowerCase()) && !log.actor.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const onRefresh = () => {
    setRefreshing(true);
    void audit.refetch().finally(() => setRefreshing(false));
  };

  if (audit.isError && !audit.data) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Activity" subtitle="Platform-wide activity feed" onBack={onBack} />
        <ErrorState message={errorMessage(audit.error)} onRetry={() => void audit.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Activity" subtitle="Platform-wide activity feed" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <Skeleton height={56} radius={8} />
            <Skeleton height={32} radius={4} width="40%" />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <TextField label="Search" placeholder="Search activity..." value={search} onChangeText={setSearch} icon={Search} />
            <SegmentedControl options={ACTIVITY_FILTERS} value={filter} onChange={setFilter} />
          </View>
        )}
        {audit.data ? (
          <>
            {audit.data.logs && (
              <View style={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.sm }}>
                <AppText variant="caption" color={colors.mutedForeground} weight="600">
                  {audit.data.logs.total} events
                </AppText>
              </View>
            )}
            <FlatList
              data={filtered}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => <ActivityRow item={item} colors={colors} spacing={spacing} radius={radius} />}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              ListEmptyComponent={
                <EmptyState icon={Activity} title="No activity" description="Platform activity will appear here." />
              }
              contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.sm }}
            />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function categorizeActivity(action: string, entityType: string): ActivityFilter {
  const a = (action + " " + entityType).toLowerCase();
  if (a.includes("society")) return "societies";
  if (a.includes("payment") || a.includes("transaction") || a.includes("bill")) return "payments";
  if (a.includes("member") || a.includes("user")) return "members";
  if (a.includes("config") || a.includes("setting") || a.includes("rate")) return "config";
  return "all";
}

function ActivityRow({ item, colors, spacing, radius }: { item: PlatformAuditLog; colors: any; spacing: any; radius: any }) {
  const type = categorizeActivity(item.action, item.entityType);
  const Icon = typeIconMap[type] ?? Activity;

  const typeConfig: Record<string, { color: string; tone: StatusTone }> = {
    societies: { color: colors.primary, tone: "info" },
    payments: { color: colors.success, tone: "success" },
    members: { color: colors.info ?? colors.primary, tone: "info" },
    config: { color: colors.warning, tone: "warning" },
    all: { color: colors.primary, tone: "info" },
  };

  const config = typeConfig[type] ?? typeConfig.all;

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={[{ backgroundColor: config.color + "20" }, styles.iconWrapper]}>
          <Icon size={18} color={config.color} strokeWidth={2} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodySmall" weight="600" color={colors.foreground} numberOfLines={1}>
            {item.action}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
            {item.actor.name} · {item.society.name}
          </AppText>
          <AppText variant="micro" color={colors.mutedForeground} style={{ marginTop: 2 }}>
            {formatDateTime(item.createdAt)}
          </AppText>
        </View>
        <Badge label={titleCase(type)} tone={config.tone} size="sm" />
      </View>
    </Card>
  );
}

function titleCase(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
