import { Calculator, FileText, ReceiptText } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { Bill } from "@/types/api";
import {
  daysFromToday,
  dueLabel,
  formatCurrency,
  formatDate,
  formatMonth,
  billStatusMeta,
} from "@/utils/format";

type BillBreakdownCardProps = {
  bill: Bill;
  onPay: () => void;
  onInvoice: () => void;
  onDownloadPdf?: () => void;
};

export function BillBreakdownCard({
  bill,
  onPay,
  onInvoice,
  onDownloadPdf,
}: BillBreakdownCardProps) {
  const { colors, radius, spacing } = useAppTheme();
  const status = billStatusMeta(bill.status);
  const days = daysFromToday(bill.dueDate);
  const overdue = (days ?? 0) < 0 || bill.status === "overdue";

  const principalDue = bill.principalPaise - bill.paidPrincipalPaise;
  const interestDue = bill.interestPaise - bill.paidInterestPaise - bill.waivedInterestPaise;
  const penaltyDue = bill.penaltyPaise - bill.paidPenaltyPaise - bill.waivedPenaltyPaise;
  const totalDue = principalDue + Math.max(0, interestDue) + Math.max(0, penaltyDue);

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={styles.header}>
        <View style={{ gap: 3, flex: 1 }}>
          <AppText variant="bodySmall" weight="600">
            {formatMonth(bill.dueDate)}
          </AppText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Calculator size={12} color={colors.mutedForeground} />
            <AppText variant="caption" color={colors.mutedForeground}>
              {overdue ? dueLabel(bill.dueDate) : `Due ${formatDate(bill.dueDate)}`}
            </AppText>
          </View>
        </View>
        <Badge label={status.label} tone={status.tone} />
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
          backgroundColor: colors.muted,
          borderRadius: radius.md,
          padding: spacing.md,
        }}
      >
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>
            Total due
          </AppText>
          <AppText variant="title" style={{ fontSize: 26, lineHeight: 32, fontVariant: ["tabular-nums"] }}>
            {formatCurrency(totalDue / 100)}
          </AppText>
        </View>
        <View style={{ alignItems: "flex-end", gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>
            Billed amount
          </AppText>
          <AppText variant="bodySmall" weight="600" style={{ fontVariant: ["tabular-nums"] }}>
            {formatCurrency((bill.principalPaise + bill.interestPaise + bill.penaltyPaise) / 100)}
          </AppText>
        </View>
      </View>

      <View style={{ backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs }}>
        <AppText variant="micro" weight="600" color={colors.mutedForeground}>
          BREAKDOWN
        </AppText>
        <View style={styles.breakdownRow}>
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="caption" color={colors.mutedForeground}>Principal</AppText>
            <AppText variant="bodySmall" weight="600" style={{ fontVariant: ["tabular-nums"] }}>
              {formatCurrency(principalDue / 100)}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 1, alignItems: "center" }}>
            <AppText variant="caption" color={colors.mutedForeground}>Interest</AppText>
            <AppText variant="bodySmall" weight="600" color={interestDue > 0 ? colors.warning : colors.success} style={{ fontVariant: ["tabular-nums"] }}>
              {formatCurrency(Math.max(0, interestDue) / 100)}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 1, alignItems: "flex-end" }}>
            <AppText variant="caption" color={colors.mutedForeground}>Penalty</AppText>
            <AppText variant="bodySmall" weight="600" color={penaltyDue > 0 ? colors.destructive : colors.success} style={{ fontVariant: ["tabular-nums"] }}>
              {formatCurrency(Math.max(0, penaltyDue) / 100)}
            </AppText>
          </View>
        </View>
      </View>

      {overdue ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: colors.destructiveSoft,
            borderRadius: radius.sm,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.sm,
          }}
        >
          <ReceiptText size={14} color={colors.destructive} />
          <AppText
            variant="micro"
            weight="500"
            color={colors.destructive}
            style={{ flex: 1 }}
          >
            This bill is overdue. Late fees may apply.
          </AppText>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Button label="Pay now" onPress={onPay} />
        </View>
        <Button
          label="Invoice"
          icon={FileText}
          variant="outline"
          onPress={onInvoice}
          fullWidth={false}
          style={{ paddingHorizontal: 16 }}
        />
        {onDownloadPdf ? (
          <Button
            label="PDF"
            icon={FileText}
            variant="outline"
            onPress={onDownloadPdf}
            fullWidth={false}
            style={{ paddingHorizontal: 16 }}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
});