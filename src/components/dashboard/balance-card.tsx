import { LinearGradient } from "expo-linear-gradient";
import { ArrowRight, CheckCircle2, Clock3 } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { numeric } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { dueLabel, formatCurrency, formatDate } from "@/utils/format";

type BalanceCardProps = {
  totalPending: number;
  monthlyAmount: number;
  nextDueDate?: string | null;
  onPress: () => void;
  overdue?: boolean;
};

export function BalanceCard({
  totalPending,
  monthlyAmount,
  nextDueDate,
  onPress,
  overdue = false,
}: BalanceCardProps) {
  const { colors, radius, spacing } = useAppTheme();
  const settled = totalPending <= 0;
  const ink = colors.primaryForeground;

  return (
    <LinearGradient
      colors={[colors.gradient[0], colors.gradient[1]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.card,
        {
          borderRadius: radius.xl,
          padding: spacing.xl,
          borderColor: ink + "1F",
        },
      ]}
    >
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          {settled ? (
            <CheckCircle2 size={14} color={ink} strokeWidth={2.2} />
          ) : (
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: ink,
              }}
            />
          )}
          <AppText
            variant="monoLabel"
            style={{ color: ink, textTransform: "uppercase", opacity: 0.88 }}
          >
            {settled ? "Account settled" : "Amount outstanding"}
          </AppText>
        </View>

        <View
          style={[
            styles.dueChip,
            {
              backgroundColor: ink + "16",
              borderColor: ink + "2E",
            },
          ]}
        >
          <Clock3 size={11} color={ink} strokeWidth={2.2} />
          <AppText variant="micro" weight="600" style={{ color: ink }}>
            {settled ? "No action needed" : dueLabel(nextDueDate)}
          </AppText>
        </View>
      </View>

      <AppText
        style={{
          color: ink,
          fontSize: 38,
          lineHeight: 44,
          letterSpacing: -1.4,
          fontWeight: "700",
          marginTop: spacing.md,
          ...numeric,
        }}
      >
        {formatCurrency(totalPending)}
      </AppText>

      <AppText
        variant="bodySmall"
        style={{ color: ink, marginTop: 2, opacity: 0.78 }}
      >
        {settled
          ? "You are up to date with your society maintenance."
          : `Next due ${formatDate(nextDueDate)} · Monthly ${
              monthlyAmount ? formatCurrency(monthlyAmount) : "—"
            }`}
      </AppText>

      <View style={[styles.rule, { backgroundColor: ink, opacity: 0.2 }]} />

      <View style={styles.footer}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText
            variant="micro"
            weight="600"
            style={{
              color: ink,
              textTransform: "uppercase",
              letterSpacing: 0.8,
              opacity: 0.7,
            }}
          >
            Monthly maintenance
          </AppText>
          <AppText
            variant="bodySmall"
            weight="600"
            style={{ color: ink, ...numeric }}
          >
            {monthlyAmount ? formatCurrency(monthlyAmount) : "Not raised yet"}
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            settled ? "View maintenance history" : "Review and pay maintenance"
          }
          onPress={onPress}
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor: ink,
              borderRadius: radius.sm,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <AppText variant="label" weight="700" style={{ color: colors.primary }}>
            {settled ? "View history" : "Pay now"}
          </AppText>
          <ArrowRight size={14} color={colors.primary} strokeWidth={2.4} />
        </Pressable>
      </View>

      {overdue ? (
        <AppText
          variant="caption"
          style={{ color: ink, marginTop: spacing.md, opacity: 0.82 }}
        >
          A late fee of ₹200 may apply after the 10th.
        </AppText>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  dueChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    marginTop: 18,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 14,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
