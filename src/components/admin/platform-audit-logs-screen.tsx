import { History, Filter, Search, AlertTriangle, Building2, CheckCircle2, Clock, User, ShieldAlert, Trash2, Edit, Bell, FileText } from "lucide-react-native";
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

type AuditLogFilter = "all" | "admin" | "member" | "system" | "payment" | "config";

const AUDIT_LOG_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "admin" as const, label: "Admin Actions" },
  { key: "member" as const, label: "Member Actions" },
  { key: "system" as const, label: "System Events" },
  { key: "payment" as const, label: "Payments" },
  { key: "config" as const, label: "Config Changes" },
];

const severityIconMap: Record<string, any> = {
  high: ShieldAlert,
  medium: AlertTriangle,
  low: FileText,
};

export function PlatformAuditLogsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<AuditLogFilter>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const audit = usePlatformAudit({ limit: 50 });

  const loading = audit.isLoading && !audit.data;
  const rows = audit.data?.logs.list ?? [];

  const filtered = rows.filter((log) => {
    if (filter !== "all") {
      const type = categorizeAction(log.action);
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
        <ScreenHeader padded showBack title="Audit Logs" subtitle="Platform-wide audit trail" onBack={onBack} />
        <ErrorState message={errorMessage(audit.error)} onRetry={() => void audit.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Audit Logs" subtitle="Platform-wide audit trail" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <Skeleton height={56} radius={8} />
            <Skeleton height={32} radius={4} width="40%" />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <TextField label="Search" placeholder="Search title, description, actor..." value={search} onChangeText={setSearch} icon={Search} />
            <SegmentedControl options={AUDIT_LOG_FILTERS} value={filter} onChange={setFilter} />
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
              renderItem={({ item }) => <AuditLogRow log={item} colors={colors} spacing={spacing} radius={radius} />}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              ListEmptyComponent={
                <EmptyState icon={History} title="No audit logs" description="Audit events will appear here." />
              }
              contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.sm }}
            />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function categorizeAction(action: string): AuditLogFilter {
  const a = action.toLowerCase();
  if (a.includes("payment") || a.includes("transaction")) return "payment";
  if (a.includes("config") || a.includes("setting") || a.includes("rate")) return "config";
  if (a.includes("member") || a.includes("user") || a.includes("profile")) return "member";
  if (a.includes("admin") || a.includes("role")) return "admin";
  if (a.includes("system") || a.includes("backup") || a.includes("health")) return "system";
  return "all";
}

function AuditLogRow({ log, colors, spacing, radius }: { log: PlatformAuditLog; colors: any; spacing: any; radius: any }) {
  const Icon = severityIconMap["medium"] ?? AlertTriangle;
  const type = categorizeAction(log.action);

  const typeConfig: Record<string, { color: string; tone: StatusTone }> = {
    admin: { color: colors.primary, tone: "info" },
    member: { color: colors.success, tone: "success" },
    system: { color: colors.mutedForeground, tone: "neutral" },
    payment: { color: colors.warning, tone: "warning" },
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
            {log.action}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
            {log.actor.name} · {log.society.name} · {log.entityType}
          </AppText>
          <AppText variant="micro" color={colors.mutedForeground} style={{ marginTop: 2 }}>
            {formatDateTime(log.createdAt)}
          </AppText>
        </View>
        <Badge label={titleCase(type)} tone={config.tone} size="sm" />
      </View>
      {log.reason && (
        <AppText variant="micro" color={colors.mutedForeground} numberOfLines={2} style={{ paddingHorizontal: 16 }}>
          {log.reason}
        </AppText>
      )}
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
