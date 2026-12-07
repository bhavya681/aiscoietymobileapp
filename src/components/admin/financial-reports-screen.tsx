import { FileText, Search, Users } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import {
  useAgingReport,
  useCollectionReport,
  useMemberOutstandingReport,
} from "@/features/reports/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import type { AgingBucket, MemberOutstanding } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate } from "@/utils/format";

type ReportTab = "collection" | "memberOutstanding" | "aging";

const TABS = [
  { key: "collection" as const, label: "Collection" },
  { key: "memberOutstanding" as const, label: "Outstanding" },
  { key: "aging" as const, label: "Aging" },
];

export function FinancialReportsScreen({ onBack }: { onBack: () => void }) {
  const { spacing } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const collectionQuery = useCollectionReport();
  const memberOutstandingQuery = useMemberOutstandingReport();
  const agingQuery = useAgingReport();

  const [activeTab, setActiveTab] = useState<ReportTab>("collection");
  const [search, setSearch] = useState("");

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader
          padded
          showBack
          title="Financial Reports"
          subtitle="View collection and outstanding reports"
          onBack={onBack}
        />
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

  return (
    <Screen>
      <ScreenHeader
        showBack
        title="Financial Reports"
        subtitle="Collection, outstanding, and aging analysis"
        onBack={onBack}
      />

      <SegmentedControl options={TABS} value={activeTab} onChange={setActiveTab} />

      {activeTab === "collection" && (
        <CollectionReportView query={collectionQuery} />
      )}

      {activeTab === "memberOutstanding" && (
        <MemberOutstandingReportView
          query={memberOutstandingQuery}
          search={search}
          setSearch={setSearch}
        />
      )}

      {activeTab === "aging" && <AgingReportView query={agingQuery} />}
    </Screen>
  );
}

function ReportLoading() {
  const { spacing, radius } = useAppTheme();

  return (
    <View style={{ padding: spacing.xl, gap: spacing.lg }}>
      <Skeleton height={120} radius={radius.md} />
      <Skeleton height={100} radius={radius.md} />
      <Skeleton height={100} radius={radius.md} />
    </View>
  );
}

function ReportError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { spacing } = useAppTheme();

  return (
    <View style={{ padding: spacing.xl }}>
      <AlertBanner
        tone="danger"
        message={message}
        actionLabel="Retry"
        onAction={onRetry}
      />
    </View>
  );
}

function CollectionReportView({
  query,
}: {
  query: ReturnType<typeof useCollectionReport>;
}) {
  const { colors, spacing } = useAppTheme();

  if (query.isLoading && query.data === undefined) {
    return <ReportLoading />;
  }

  if (query.isError) {
    return (
      <ReportError
        message={errorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data;
  if (!data) return <EmptyState icon={FileText} title="No data" />;

  const rate = data.collectionRate ?? 0;
  const tone = rate >= 90 ? "success" : rate >= 70 ? "warning" : "danger";

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <Card style={{ gap: spacing.md }}>
        <SectionHeader title="Collection Efficiency" />

        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>
              Total Billed
            </AppText>
            <AppText variant="label" weight="700">
              {formatCurrency(data.totalBilledPaise / 100)}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>
              Collected
            </AppText>
            <AppText variant="label" weight="700" color={colors.success}>
              {formatCurrency(data.totalCollectedPaise / 100)}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="caption" color={colors.mutedForeground}>
              Outstanding
            </AppText>
            <AppText
              variant="label"
              weight="700"
              color={data.totalOutstandingPaise > 0 ? colors.destructive : colors.foreground}
            >
              {formatCurrency(data.totalOutstandingPaise / 100)}
            </AppText>
          </View>
        </View>

        <View
          style={{
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            paddingTop: spacing.md,
            gap: spacing.sm,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <AppText variant="body" weight="700">
              Collection Rate
            </AppText>
            <Badge label={`${rate.toFixed(2)}%`} tone={tone} size="md" />
          </View>
          <View
            style={{
              height: 8,
              backgroundColor: colors.muted,
              borderRadius: 4,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${Math.min(100, Math.max(0, rate))}%`,
                height: "100%",
                backgroundColor:
                  tone === "success"
                    ? colors.success
                    : tone === "warning"
                      ? colors.warning
                      : colors.destructive,
              }}
            />
          </View>
          <AppText variant="caption" color={colors.mutedForeground}>
            {rate >= 90
              ? "Excellent collection efficiency."
              : rate >= 70
                ? "Good — some follow-up needed."
                : "Needs attention — significant outstanding."}
          </AppText>
        </View>
      </Card>
    </ScrollView>
  );
}

function MemberOutstandingReportView({
  query,
  search,
  setSearch,
}: {
  query: ReturnType<typeof useMemberOutstandingReport>;
  search: string;
  setSearch: (s: string) => void;
}) {
  const { colors, spacing } = useAppTheme();

  if (query.isLoading && query.data === undefined) {
    return <ReportLoading />;
  }

  if (query.isError) {
    return (
      <ReportError
        message={errorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data;
  if (!data || !data.members) return <EmptyState icon={FileText} title="No data" />;

  const needle = search.trim().toLowerCase();
  const filteredMembers: MemberOutstanding[] = data.members.filter(
    (m) =>
      !needle ||
      m.name.toLowerCase().includes(needle) ||
      m.email.toLowerCase().includes(needle) ||
      m.flat.toLowerCase().includes(needle)
  );
  const totalOutstanding = filteredMembers.reduce(
    (sum, m) => sum + m.totalOutstandingPaise,
    0
  );

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <SectionHeader
        title="Member Outstanding"
        caption={`${formatCurrency(totalOutstanding / 100)} across ${filteredMembers.length} ${filteredMembers.length === 1 ? "member" : "members"}`}
      />

      <TextField
        icon={Search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search by name, email, or flat..."
        autoCapitalize="none"
        autoCorrect={false}
      />

      {filteredMembers.length === 0 ? (
        <Card>
          <EmptyState
            icon={Search}
            title={needle ? "No matches" : "No outstanding members"}
            description={
              needle
                ? "Try a different search."
                : "All members have zero outstanding balance."
            }
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {filteredMembers.map((item) => (
            <Card key={item._id} style={{ gap: spacing.sm }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodySmall" weight="600">
                    {item.name}
                  </AppText>
                  <AppText variant="caption" color={colors.mutedForeground}>
                    {item.flat || "No flat"}
                  </AppText>
                  <AppText variant="micro" color={colors.mutedForeground}>
                    {item.email}
                  </AppText>
                </View>
                <View style={{ alignItems: "flex-end", gap: 4 }}>
                  <AppText variant="body" weight="700">
                    {formatCurrency(item.totalOutstandingPaise / 100)}
                  </AppText>
                  {item.overdueCount > 0 ? (
                    <Badge label={`${item.overdueCount} overdue`} tone="danger" size="sm" />
                  ) : (
                    <Badge label="Current" tone="success" size="sm" />
                  )}
                </View>
              </View>
              {item.oldestDueDate ? (
                <AppText variant="micro" color={colors.mutedForeground}>
                  Oldest due: {formatDate(item.oldestDueDate)}
                </AppText>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function AgingReportView({
  query,
}: {
  query: ReturnType<typeof useAgingReport>;
}) {
  const { colors, spacing } = useAppTheme();

  if (query.isLoading && query.data === undefined) {
    return <ReportLoading />;
  }

  if (query.isError) {
    return (
      <ReportError
        message={errorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data;
  if (!data || !data.buckets) return <EmptyState icon={FileText} title="No data" />;

  const totalOutstanding = data.buckets.reduce((sum, b) => sum + b.amountPaise, 0);

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
      <SectionHeader
        title="Aging Analysis"
        caption={`${formatCurrency(totalOutstanding / 100)} outstanding across ${data.buckets.length} ${data.buckets.length === 1 ? "bucket" : "buckets"}`}
      />

      {data.buckets.length === 0 ? (
        <Card>
          <EmptyState icon={FileText} title="No aging data" description="There are no outstanding bills to age." />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {data.buckets.map((item: AgingBucket) => {
            const percentage =
              totalOutstanding > 0 ? (item.amountPaise / totalOutstanding) * 100 : 0;
            const color =
              item.bucket.includes("0-30") || item.bucket.includes("Current")
                ? colors.success
                : item.bucket.includes("31-60") || item.bucket.includes("61-90")
                  ? colors.warning
                  : colors.destructive;
            return (
              <Card key={item.bucket} style={{ gap: spacing.sm }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <View style={{ gap: 2 }}>
                    <AppText variant="bodySmall" weight="600">
                      {item.bucket}
                    </AppText>
                    <AppText variant="caption" color={colors.mutedForeground}>
                      {item.count} record{item.count !== 1 ? "s" : ""}
                    </AppText>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 2 }}>
                    <AppText variant="body" weight="700">
                      {formatCurrency(item.amountPaise / 100)}
                    </AppText>
                    <Badge label={`${percentage.toFixed(1)}%`} tone="neutral" size="sm" />
                  </View>
                </View>
                <View
                  style={{
                    height: 6,
                    backgroundColor: colors.muted,
                    borderRadius: 3,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${percentage}%`,
                      height: "100%",
                      backgroundColor: color,
                    }}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
