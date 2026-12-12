import { CheckCircle2, ChevronRight, Download } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { IconButton } from "@/components/common/misc";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { MaintenanceRecord } from "@/types/api";
import { formatCurrency, formatDate, formatMonth, paymentMethodLabel } from "@/utils/format";

type PaymentRowProps = {
  record: MaintenanceRecord;
  onPress?: () => void;
  last?: boolean;
  onDownload?: () => void;
  downloading?: boolean;
};

export function PaymentRow({ record, onPress, last = false, onDownload, downloading = false }: PaymentRowProps) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
      }}
    >
      <Pressable
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={`${formatMonth(record.dueDate)} payment of ${formatCurrency(record.monthlyAmount)}`}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          { flex: 1, paddingVertical: spacing.md, gap: spacing.md, opacity: pressed ? 0.65 : 1 },
        ]}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: radius.sm,
            backgroundColor: colors.successSoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CheckCircle2 size={18} color={colors.success} strokeWidth={2} />
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodySmall" weight="600">
            {formatMonth(record.dueDate)} maintenance
          </AppText>
          <AppText variant="micro" color={colors.mutedForeground}>
            {formatDate(record.paidAt)} · {paymentMethodLabel(record.paymentMethod)}
          </AppText>
        </View>

        <View style={{ alignItems: "flex-end", gap: 2 }}>
          <AppText variant="bodySmall" weight="700" color={colors.success}>
            {formatCurrency(record.monthlyAmount)}
          </AppText>
          <AppText variant="micro" color={colors.mutedForeground}>
            Paid
          </AppText>
        </View>

        {onPress ? <ChevronRight size={16} color={colors.mutedForeground} /> : null}
      </Pressable>

      {record.paymentId && onDownload ? (
        <IconButton
          icon={Download}
          accessibilityLabel="Download receipt PDF"
          onPress={onDownload}
          disabled={downloading}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
});
