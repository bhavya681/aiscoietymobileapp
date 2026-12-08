import { BarChart3, TrendingUp, PieChart, Activity } from "lucide-react-native";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { Skeleton } from "@/components/common/skeleton";
import { useAdminCharts, useFinancialSummary } from "@/features/admin/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";

export function SocietyChartsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const charts = useAdminCharts();
  const summary = useFinancialSummary();

  const loading = (charts.isLoading && !charts.data) || (summary.isLoading && !summary.data);

  if ((charts.isError && !charts.data) || (summary.isError && !summary.data)) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Charts" subtitle="Financial charts and analytics" onBack={onBack} />
        <ErrorState
          message={errorMessage(charts.error ?? summary.error)}
          onRetry={() => {
            void charts.refetch();
            void summary.refetch();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Charts" subtitle="Financial charts and analytics" onBack={onBack} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={{ gap: spacing.md }}>
            <Skeleton height={120} radius={14} />
            <Skeleton height={120} radius={14} />
            <Skeleton height={120} radius={14} />
          </View>
        ) : (
          <>
            {summary.data ? (
              <Card style={{ gap: spacing.md }}>
                <SectionHeader title="Financial summary" />
                <View style={{ gap: spacing.sm }}>
                  {Object.entries(summary.data).map(([key, value]) => (
                    <View key={key} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <AppText variant="caption" color={colors.mutedForeground} style={{ flex: 1 }}>
                        {key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}
                      </AppText>
                      <AppText variant="caption" weight="600">
                        {String(value)}
                      </AppText>
                    </View>
                  ))}
                </View>
              </Card>
            ) : null}

            {charts.data ? (
              <Card style={{ gap: spacing.md }}>
                <SectionHeader title="Charts data" />
                <View style={{ gap: spacing.sm }}>
                  {Object.entries(charts.data).map(([key, value]) => (
                    <View key={key} style={{ gap: spacing.xs }}>
                      <AppText variant="bodySmall" weight="600" color={colors.foreground}>
                        {key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}
                      </AppText>
                      <AppText variant="caption" color={colors.mutedForeground}>
                        {typeof value === "object" ? JSON.stringify(value, null, 2).slice(0, 200) : String(value)}
                      </AppText>
                    </View>
                  ))}
                </View>
              </Card>
            ) : null}

            {!charts.data && !summary.data ? (
              <Card>
                <EmptyState icon={BarChart3} title="No chart data" description="Charts and analytics will appear here once data is available." />
              </Card>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}