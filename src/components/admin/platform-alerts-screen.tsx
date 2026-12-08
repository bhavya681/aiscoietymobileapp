import { AlertTriangle, Bell, Filter, Search, CheckCircle2, Clock, ShieldAlert, Info, AlertCircle } from "lucide-react-native";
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
import { usePlatformAlerts } from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { formatDateTime } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import type { PlatformAlert } from "@/types/api";

type AlertFilter = "all" | "critical" | "warning" | "info" | "unread";

const ALERT_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "critical" as const, label: "Critical" },
  { key: "warning" as const, label: "Warning" },
  { key: "info" as const, label: "Info" },
  { key: "unread" as const, label: "Unread" },
];

const severityIconMap: Record<string, any> = {
  critical: AlertTriangle,
  warning: AlertCircle,
  info: Info,
};

export function PlatformAlertsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<AlertFilter>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const alerts = usePlatformAlerts({ limit: 50 });

  const loading = alerts.isLoading && !alerts.data;
  const rows = alerts.data?.alerts.list ?? [];

  const filtered = rows.filter((alert) => {
    if (filter === "all") return true;
    if (filter === "unread") return !alert.acknowledged;
    return alert.severity === filter;
  });

  const unreadCount = rows.filter((a) => !a.acknowledged).length;

  const onRefresh = () => {
    setRefreshing(true);
    void alerts.refetch().finally(() => setRefreshing(false));
  };

  if (alerts.isError && !alerts.data) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Alerts" subtitle="Platform alerts & notifications" onBack={onBack} />
        <ErrorState message={errorMessage(alerts.error)} onRetry={() => void alerts.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Alerts" subtitle="Platform alerts & notifications" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <Skeleton height={56} radius={8} />
            <Skeleton height={32} radius={4} width="40%" />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <TextField label="Search" placeholder="Search alerts..." value={search} onChangeText={setSearch} icon={Search} />
            <SegmentedControl options={ALERT_FILTERS} value={filter} onChange={setFilter} />
          </View>
        )}
        {alerts.data ? (
          <>
            {alerts.data.summary && (
              <View style={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.sm }}>
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <StatChip label="Critical" value={String(alerts.data.summary.critical)} tone="danger" />
                  <StatChip label="Warning" value={String(alerts.data.summary.warning)} tone="warning" />
                  <StatChip label="Info" value={String(alerts.data.summary.info)} tone="primary" />
                  <StatChip label="Unread" value={String(unreadCount)} tone="info" />
                </View>
              </View>
            )}
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <AlertRow alert={item} colors={colors} spacing={spacing} radius={radius} />}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              ListEmptyComponent={
                <EmptyState icon={Bell} title="No alerts" description="All clear! No active alerts." />
              }
              contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.sm }}
            />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function AlertRow({ alert, colors, spacing, radius }: { alert: PlatformAlert; colors: any; spacing: any; radius: any }) {
  const Icon = severityIconMap[alert.severity] ?? AlertTriangle;
  const tone = alert.severity === "critical" ? "danger" : alert.severity === "warning" ? "warning" : "info";

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={[{ backgroundColor: tone === "danger" ? colors.destructiveSoft : tone === "warning" ? colors.warningSoft : colors.primarySoft }, styles.iconWrapper]}>
          <Icon size={18} color={tone === "danger" ? colors.destructive : tone === "warning" ? colors.warning : colors.primary} strokeWidth={2} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.titleRow}>
            <AppText variant="bodySmall" weight="600" color={colors.foreground}>
              {alert.title}
            </AppText>
            {!alert.acknowledged && <View style={styles.unreadDot} />}
          </View>
          <AppText variant="caption" color={colors.mutedForeground}>
            {alert.description}
          </AppText>
          <AppText variant="micro" color={colors.mutedForeground} style={{ marginTop: 2 }}>
            {formatDateTime(alert.createdAt)} · {alert.societyName ?? "—"}
          </AppText>
        </View>
        <Badge label={titleCase(alert.severity)} tone={tone} size="sm" />
      </View>
    </Card>
  );
}

function StatChip({ label, value, tone }: { label: string; value: string; tone: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={{ flex: 1, gap: 2 }}>
      <AppText variant="micro" color={colors.mutedForeground} weight="600">
        {label}
      </AppText>
      <AppText variant="caption" weight="700" color={tone === "danger" ? colors.destructive : tone === "warning" ? colors.warning : tone === "info" ? colors.primary : colors.mutedForeground}>
        {value}
      </AppText>
    </View>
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
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
  },
});
