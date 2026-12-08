import { useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";
import { Download, FileText, Share2 } from "lucide-react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { ChatReport } from "@/types/api";
import { formatDateTime } from "@/utils/format";
import { downloadReportPdf } from "@/utils/pdf";
import { getAuthToken } from "@/api/client";

export function ReportCard({ report }: { report: ChatReport }) {
  const { colors, radius, spacing } = useAppTheme();
  const [busy, setBusy] = useState<"share" | "download" | null>(null);

  const filename = report.filename || "report.pdf";

  const run = async (action: "share" | "download") => {
    if (busy) return;
    setBusy(action);
    try {
      await downloadReportPdf(report.downloadPath, filename, getAuthToken(), action);
    } catch (error) {
      Alert.alert("Report action failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const openPreview = async () => {
    try {
      const { resolveApiUrl } = await import("@/utils/pdf");
      await Linking.openURL(resolveApiUrl(report.downloadPath));
    } catch {
      Alert.alert("Preview unavailable", "Could not open the PDF preview. Try Download PDF.");
    }
  };

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        padding: spacing.md,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
          <FileText size={17} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="600" style={{ fontSize: 14 }}>{report.title}</AppText>
          <AppText variant="micro" color={colors.mutedForeground}>{filename}</AppText>
          <AppText variant="micro" color={colors.mutedForeground}>
            Generated {formatDateTime(report.generatedAt)}{report.periodLabel ? ` · ${report.periodLabel}` : ""}
          </AppText>
        </View>
        <Badge label="PDF" tone="info" />
      </View>

      {report.summary && report.summary.length > 0 ? (
        <View style={{ gap: 4 }}>
          {report.summary.slice(0, 4).map((item, idx) => (
            <View key={`${item.label}-${idx}`} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              <AppText variant="caption" color={colors.mutedForeground}>{item.label}</AppText>
              <AppText variant="caption" weight="600">{item.value}</AppText>
            </View>
          ))}
        </View>
      ) : null}

      <AppText variant="micro" color={colors.mutedForeground}>{report.rowCount} record(s){report.societyName ? ` · ${report.societyName}` : ""}</AppText>

      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <ActionButton label={busy === "download" ? "Downloading..." : "Download PDF"} icon={Download} onPress={() => void run("download")} disabled={!!busy} />
        <ActionButton label={busy === "share" ? "Preparing..." : "Share PDF"} icon={Share2} onPress={() => void run("share")} disabled={!!busy} tone="secondary" />
        <Pressable onPress={() => void openPreview()} disabled={!!busy} style={({ pressed }) => [styles.linkBtn, { opacity: pressed || busy ? 0.6 : 1 }]}>
          <AppText variant="caption" color={colors.primary} weight="600">Preview</AppText>
        </Pressable>
      </View>

      {report.notes ? <AppText variant="micro" color={colors.mutedForeground} style={{ lineHeight: 16 }}>{report.notes}</AppText> : null}
    </View>
  );
}

function ActionButton({ label, icon: Icon, onPress, disabled, tone = "primary" }: { label: string; icon: any; onPress: () => void; disabled?: boolean; tone?: "primary" | "secondary" }) {
  const { colors, radius } = useAppTheme();
  const primary = tone === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: radius.md,
        backgroundColor: primary ? colors.primary : colors.muted,
        opacity: disabled ? 0.6 : pressed ? 0.85 : 1,
      }]}
    >
      <Icon size={14} color={primary ? colors.primaryForeground : colors.foreground} />
      <AppText variant="caption" weight="600" color={primary ? colors.primaryForeground : colors.foreground}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  linkBtn: { paddingHorizontal: 6, paddingVertical: 9, justifyContent: "center" },
});
