import { Search, Wallet } from "lucide-react-native";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { ListSkeleton } from "@/components/common/skeleton";
import { SegmentedControl } from "@/components/common/segmented-control";
import { TextField } from "@/components/common/text-field";
import { MetricTile } from "@/components/dashboard/metric-tile";
import { useAdminPayments } from "@/features/admin/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { PlatformPayment } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDateTime, paymentMethodLabel } from "@/utils/format";

const FILTERS = [
  { key: "" as const, label: "All" },
  { key: "success" as const, label: "Successful" },
  { key: "pending" as const, label: "Pending" },
  { key: "reversed" as const, label: "Reversed" },
];

export function SocietyPaymentsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const query = useAdminPayments({
    status: status || undefined,
    reference: search.trim() || undefined,
    limit: 50,
  });
  const rows = query.data?.payments ?? [];
  const totalAmount = rows.reduce((sum, payment) => sum + payment.amountPaise, 0) / 100;
  const successful = rows.filter((payment) => payment.status === "success").length;

  return (
    <Screen>
      <ScreenHeader
        padded
        showBack
        title="Payments"
        subtitle="Payments received in this society"
        onBack={onBack}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={() => void query.refetch()} />}
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.huge, gap: spacing.md }}
      >
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <MetricTile label="Payments" value={String(query.data?.total ?? 0)} icon={Wallet} tone="primary" />
          <MetricTile label="Collected" value={formatCurrency(totalAmount)} icon={Wallet} tone="success" />
        </View>

        <TextField
          icon={Search}
          value={search}
          onChangeText={setSearch}
          placeholder="Search transaction or bill"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <SegmentedControl options={FILTERS} value={status} onChange={setStatus} />

        {query.isLoading && !query.data ? (
          <ListSkeleton rows={4} />
        ) : query.isError ? (
          <Card>
            <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
          </Card>
        ) : rows.length === 0 ? (
          <Card>
            <EmptyState icon={Wallet} title="No payments" description="Payments will appear here after residents pay their bills." />
          </Card>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {rows.map((payment) => (
              <PaymentCard key={payment._id} payment={payment} colors={colors} spacing={spacing} radius={radius} />
            ))}
            <AppText variant="caption" color={colors.mutedForeground}>
              {successful} successful payment{successful === 1 ? "" : "s"} in the loaded list
            </AppText>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function PaymentCard({
  payment,
  colors,
  spacing,
  radius,
}: {
  payment: PlatformPayment;
  colors: ReturnType<typeof useAppTheme>["colors"];
  spacing: ReturnType<typeof useAppTheme>["spacing"];
  radius: ReturnType<typeof useAppTheme>["radius"];
}) {
  const tone = payment.status === "success" ? "success" : payment.status === "reversed" ? "danger" : "warning";
  const toneColor = tone === "success" ? colors.success : tone === "danger" ? colors.destructive : colors.warning;
  const toneBackground = tone === "success" ? colors.successSoft : tone === "danger" ? colors.destructiveSoft : colors.warningSoft;

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.md }}>
        <View style={{ flex: 1, gap: 3 }}>
          <AppText variant="bodySmall" weight="700">{payment.user?.name ?? "Resident"}</AppText>
          <AppText variant="caption" color={colors.mutedForeground} numberOfLines={1}>
            {payment.billNumber || "Payment"}{payment.flat ? ` · Flat ${payment.flat}` : ""}
          </AppText>
        </View>
        <Badge label={payment.status} tone={tone === "danger" ? "danger" : tone} dot={false} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
        <View style={{ gap: 3 }}>
          <AppText variant="micro" color={colors.mutedForeground}>Method</AppText>
          <AppText variant="caption" weight="600">{paymentMethodLabel(payment.paymentMethod)}</AppText>
        </View>
        <View style={{ alignItems: "flex-end", gap: 3 }}>
          <AppText variant="body" weight="700" color={toneColor}>{payment.amount}</AppText>
          <View style={{ backgroundColor: toneBackground, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 4 }}>
            <AppText variant="micro" weight="600" color={toneColor}>{formatDateTime(payment.paymentDate || payment.createdAt)}</AppText>
          </View>
        </View>
      </View>
      {payment.transactionId ? (
        <AppText variant="micro" color={colors.mutedForeground} numberOfLines={1}>
          Transaction: {payment.transactionId}
        </AppText>
      ) : null}
    </Card>
  );
}
