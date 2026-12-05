import { Download, FileText, Search, Users } from "lucide-react-native";
import { useState } from "react";
import { Alert, FlatList, ScrollView, StyleSheet, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import type { AgingBucket, MemberOutstanding } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatPercent } from "@/utils/format";

import { useCollectionReport, useMemberOutstandingReport, useAgingReport, useExportCollectionReport, useExportMemberOutstandingReport, useExportAgingReport } from "@/features/reports/queries";

type ReportTab = "collection" | "memberOutstanding" | "aging";

const TABS = [
  { key: "collection" as const, label: "Collection" },
  { key: "memberOutstanding" as const, label: "Member Outstanding" },
  { key: "aging" as const, label: "Aging Analysis" },
];

export function FinancialReportsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const collectionQuery = useCollectionReport();
  const memberOutstandingQuery = useMemberOutstandingReport();
  const agingQuery = useAgingReport();

  const exportCollectionQuery = useExportCollectionReport();
  const exportMemberOutstandingQuery = useExportMemberOutstandingReport();
  const exportAgingQuery = useExportAgingReport();

  const [activeTab, setActiveTab] = useState<ReportTab>("collection");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Financial Reports" subtitle="View collection and outstanding reports" onBack={onBack} />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={Users}
            title="Society admin access only"
            description="This area is limited to the owner or admins of the active society."
            actionLabel="Go back"
            onAction={onBack}
          />
        </Card>
      </Screen>
    );
  }

  const handleExport = async (
    exportQuery: ReturnType<typeof useExportCollectionReport>,
    reportName: string
  ) => {
    try {
      await exportQuery.refetch();
      setNotice(`${reportName} exported successfully.`);
    } catch (error) {
      Alert.alert("Export failed", errorMessage(error));
    }
  };

  return (
    <Screen>
      <ScreenHeader showBack title="Financial Reports" subtitle="Collection, outstanding, and aging analysis" onBack={onBack} />

      {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}

      <SegmentedControl options={TABS} value={activeTab} onChange={setActiveTab} />

      {activeTab === "collection" && (
        <CollectionReportView
          colors={colors}
          spacing={spacing}
          radius={radius}
          query={collectionQuery}
          onExport={() => handleExport(exportCollectionQuery, "Collection Report")}
          exporting={exportCollectionQuery.isLoading}
        />
      )}

      {activeTab === "memberOutstanding" && (
        <MemberOutstandingReportView
          colors={colors}
          spacing={spacing}
          radius={radius}
          query={memberOutstandingQuery}
          search={search}
          setSearch={setSearch}
          onExport={() => handleExport(exportMemberOutstandingQuery, "Member Outstanding Report")}
          exporting={exportMemberOutstandingQuery.isLoading}
        />
      )}

      {activeTab === "aging" && (
        <AgingReportView
          colors={colors}
          spacing={spacing}
          radius={radius}
          query={agingQuery}
          onExport={() => handleExport(exportAgingQuery, "Aging Report")}
          exporting={exportAgingQuery.isLoading}
        />
      )}
    </Screen>
  );
}

function CollectionReportView({
  colors,
  spacing,
  radius,
  query,
  onExport,
  exporting,
}: {
  colors: any;
  spacing: any;
  radius: any;
  query: ReturnType<typeof useCollectionReport>;
  onExport: () => void;
  exporting: boolean;
}) {
  if (query.isLoading && query.data === undefined) {
    return (
      <View style={{ padding: spacing.xl, gap: spacing.lg }}>
        <Skeleton height={120} radius={radius.md} />
        <Skeleton height={100} radius={radius.md} />
        <Skeleton height={100} radius={radius.md} />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View style={{ padding: spacing.xl }}>
        <AlertBanner tone="danger" message={errorMessage(query.error)} actionLabel="Retry" onAction={() => void query.refetch()} />
      </View>
    );
  }

  const data = query.data;
  if (!data) return <EmptyState icon={FileText} title="No data" />;

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <SectionHeader title="Collection Efficiency" />
          <Button label="Export CSV" icon={Download} variant="outline" size="sm" onPress={onExport} disabled={exporting} loading={exporting} />
        </View>

        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>Total Billed</AppText>
            <AppText variant="label" weight="700">{formatCurrency(data.totalBilledPaise / 100)}</AppText>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>Total Collected</AppText>
            <AppText variant="label" weight="700">{formatCurrency(data.totalCollectedPaise / 100)}</AppText>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>Outstanding</AppText>
            <AppText variant="label" weight="700">{formatCurrency(data.totalOutstandingPaise / 100)}</AppText>
          </View>
        </View>

        <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.md, gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <AppText variant="body" weight="700">Collection Rate</AppText>
            <Badge label={`${formatPercent(data.collectionRate / 100)}`} tone={data.collectionRate >= 9000 ? "success" : data.collectionRate >= 7000 ? "warning" : "danger"} size="md" />
          </View>
          <AppText variant="caption" color={colors.mutedForeground}>
            {data.collectionRate >= 9000 ? "Excellent collection efficiency" : data.collectionRate >= 7000 ? "Good - some follow-up needed" : "Needs attention - significant outstanding"}
          </AppText>
        </View>
      </Card>

      <Card style={{ gap: spacing.md }}>
        <SectionHeader title="Breakdown" />
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <AppText variant="bodySmall">Principal Collected</AppText>
            <AppText variant="bodySmall" weight="600">{formatCurrency((data as any).collectedPrincipalPaise ? (data as any).collectedPrincipalPaise / 100 : 0)}</AppText>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <AppText variant="bodySmall">Interest Collected</AppText>
            <AppText variant="bodySmall" weight="600">{formatCurrency((data as any).collectedInterestPaise ? (data as any).collectedInterestPaise / 100 : 0)}</AppText>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <AppText variant="bodySmall">Penalty Collected</AppText>
            <AppText variant="bodySmall" weight="600">{formatCurrency((data as any).collectedPenaltyPaise ? (data as any).collectedPenaltyPaise / 100 : 0)}</AppText>
          </View>
        </View>
      </Card>
    </ScrollView>
  );
}

function MemberOutstandingReportView({
  colors,
  spacing,
  radius,
  query,
  search,
  setSearch,
  onExport,
  exporting,
}: {
  colors: any;
  spacing: any;
  radius: any;
  query: ReturnType<typeof useMemberOutstandingReport>;
  search: string;
  setSearch: (s: string) => void;
  onExport: () => void;
  exporting: boolean;
}) {
  if (query.isLoading && query.data === undefined) {
    return (
      <View style={{ padding: spacing.xl, gap: spacing.lg }}>
        <Skeleton height={120} radius={radius.md} />
        <Skeleton height={100} radius={radius.md} />
        <Skeleton height={100} radius={radius.md} />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View style={{ padding: spacing.xl }}>
        <AlertBanner tone="danger" message={errorMessage(query.error)} actionLabel="Retry" onAction={() => void query.refetch()} />
      </View>
    );
  }

  const data = query.data;
  if (!data || !data.members) return <EmptyState icon={FileText} title="No data" />;

  const filteredMembers = data.members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.flat.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <SectionHeader title="Member Outstanding" />
          <Button label="Export CSV" icon={Download} variant="outline" size="sm" onPress={onExport} disabled={exporting} loading={exporting} />
        </View>

        <TextField
          icon={Search}
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, email, or flat..."
          autoCapitalize="none"
          autoCorrect={false}
        />

        {filteredMembers.length === 0 ? (
          <EmptyState icon={Search} title={search ? "No matches" : "No outstanding members"} description={search ? "Try a different search." : "All members have zero outstanding balance."} />
        ) : (
          <FlatList<MemberOutstanding>
            data={filteredMembers}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => (
              <Card style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ gap: 2 }}>
                    <AppText variant="bodySmall" weight="600">{item.name}</AppText>
                    <AppText variant="caption" color={colors.mutedForeground}>{item.flat || "No flat"}</AppText>
                    <AppText variant="micro" color={colors.mutedForeground}>{item.email}</AppText>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 2 }}>
                    <AppText variant="body" weight="700">{formatCurrency(item.totalOutstandingPaise / 100)}</AppText>
                    <View style={{ flexDirection: "row", gap: spacing.xs }}>
                      {item.overdueCount > 0 && (
                        <Badge label={`${item.overdueCount} overdue`} tone="danger" size="sm" />
                      )}
                    </View>
                  </View>
                </View>
                {item.oldestDueDate && (
                  <AppText variant="micro" color={colors.mutedForeground}>Oldest due: {new Date(item.oldestDueDate).toLocaleDateString()}</AppText>
                )}
              </Card>
            )}
            ListEmptyComponent={<EmptyState icon={Search} title="No matches" />}
          />
        )}
      </Card>
    </ScrollView>
  );
}

function AgingReportView({
  colors,
  spacing,
  radius,
  query,
  onExport,
  exporting,
}: {
  colors: any;
  spacing: any;
  radius: any;
  query: ReturnType<typeof useAgingReport>;
  onExport: () => void;
  exporting: boolean;
}) {
  if (query.isLoading && query.data === undefined) {
    return (
      <View style={{ padding: spacing.xl, gap: spacing.lg }}>
        <Skeleton height={120} radius={radius.md} />
        <Skeleton height={100} radius={radius.md} />
        <Skeleton height={100} radius={radius.md} />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View style={{ padding: spacing.xl }}>
        <AlertBanner tone="danger" message={errorMessage(query.error)} actionLabel="Retry" onAction={() => void query.refetch()} />
      </View>
    );
  }

  const data = query.data;
  if (!data || !data.buckets) return <EmptyState icon={FileText} title="No data" />;

  const totalOutstanding = data.buckets.reduce((sum, b) => sum + b.amountPaise, 0);

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <SectionHeader title="Aging Analysis" />
          <Button label="Export CSV" icon={Download} variant="outline" size="sm" onPress={onExport} disabled={exporting} loading={exporting} />
        </View>

        <View style={{ flexDirection: "row", gap: spacing.md, marginBottom: spacing.sm }}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>Total Outstanding</AppText>
            <AppText variant="label" weight="700">{formatCurrency(totalOutstanding / 100)}</AppText>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>Buckets</AppText>
            <AppText variant="label" weight="700">{data.buckets.length}</AppText>
          </View>
        </View>

        <FlatList<AgingBucket>
          data={data.buckets}
          keyExtractor={(item) => item.bucket}
          renderItem={({ item }) => {
            const percentage = totalOutstanding > 0 ? (item.amountPaise / totalOutstanding) * 100 : 0;
            return (
              <Card style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ gap: 2 }}>
                    <AppText variant="bodySmall" weight="600">{item.bucket}</AppText>
                    <AppText variant="caption" color={colors.mutedForeground}>{item.count} record{item.count !== 1 ? "s" : ""}</AppText>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 2 }}>
                    <AppText variant="body" weight="700">{formatCurrency(item.amountPaise / 100)}</AppText>
                    <Badge label={`${percentage.toFixed(1)}%`} tone="neutral" size="sm" />
                  </View>
                </View>
                <View style={{ height: 6, backgroundColor: colors.muted, borderRadius: 3, overflow: "hidden" }}>
                  <View
                    style={{
                      width: `${percentage}%`,
                      height: "100%",
                      backgroundColor:
                        item.bucket.includes("Current") || item.bucket.includes("0-30")
                          ? colors.success
                          : item.bucket.includes("31-60") || item.bucket.includes("61-90")
                          ? colors.warning
                          : colors.destructive,
                    }}
                  />
                </View>
              </Card>
            );
          }}
          ListEmptyComponent={<EmptyState icon={FileText} title="No aging data" />}
        />
      </Card>
    </ScrollView>
  );
}