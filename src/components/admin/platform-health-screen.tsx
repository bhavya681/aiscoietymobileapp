import { HeartPulse, Database, Server, Cloud, ShieldAlert, CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react-native";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { Skeleton } from "@/components/common/skeleton";
import { usePlatformHealth } from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";
import { formatDateTime } from "@/utils/format";
import type { PlatformHealth } from "@/types/api";

export function PlatformHealthScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const health = usePlatformHealth();

  const loading = health.isLoading && !health.data;

  if (health.isError && !health.data) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Health" subtitle="Platform system health" onBack={onBack} />
        <ErrorState message={errorMessage(health.error)} onRetry={() => void health.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Health" subtitle="Platform system health" onBack={onBack} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={{ gap: spacing.lg }}>
            <Skeleton height={100} radius={14} style={{ flex: 1 }} />
            <Skeleton height={100} radius={14} style={{ flex: 1 }} />
          </View>
        ) : health.data ? (
          <>
            <View style={{ gap: spacing.md }}>
              <SectionHeader title="System status" />
              <AppText variant="bodySmall" weight="600">
                Overall: {titleCase(health.data.status)}
              </AppText>
              <AppText variant="caption" color={colors.mutedForeground}>
                Last checked {formatDateTime(health.data.timestamp)}
              </AppText>
            </View>

            <View style={{ gap: spacing.md }}>
              <SectionHeader title="Database" />
              <StatLine label="Status" value={health.data.checks.database.status} tone={health.data.checks.database.healthy ? "success" : "danger"} />
              <StatLine label="Latency" value={health.data.checks.database.latency} tone="primary" />
            </View>

            <View style={{ gap: spacing.md }}>
              <SectionHeader title="Memory" />
              <StatLine label="Used" value={`${health.data.checks.memory.used} MB`} tone="primary" />
              <StatLine label="Total" value={`${health.data.checks.memory.total} MB`} tone="primary" />
              {health.data.checks.memory.external !== undefined && (
                <StatLine label="External" value={`${health.data.checks.memory.external} MB`} tone="primary" />
              )}
            </View>

            <View style={{ gap: spacing.md }}>
              <SectionHeader title="Uptime" />
              <StatLine label="Duration" value={health.data.checks.uptime.human} tone="success" />
            </View>

            <View style={{ gap: spacing.md }}>
              <SectionHeader title="Node" />
              <StatLine label="Version" value={health.data.checks.node.version} tone="primary" />
              <StatLine label="Platform" value={`${health.data.checks.node.platform} · ${health.data.checks.node.arch}`} tone="primary" />
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function StatLine({ label, value, tone }: { label: string; value: string; tone: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
      <AppText variant="caption" color={colors.mutedForeground}>
        {label}
      </AppText>
      <AppText variant="caption" weight="600" color={tone === "success" ? colors.success : tone === "danger" ? colors.destructive : colors.primary}>
        {value}
      </AppText>
    </View>
  );
}

function titleCase(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const styles = StyleSheet.create({});
