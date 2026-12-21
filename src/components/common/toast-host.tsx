import { AlertTriangle, CheckCircle2, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { useToastStore } from "@/store/toast-store";
import type { ToastTone } from "@/store/toast-store";

const ICONS: Record<ToastTone, LucideIcon> = {
  success: CheckCircle2,
  error: AlertTriangle,
  warning: AlertTriangle,
  info: AlertTriangle,
};

export function ToastHost() {
  const { colors, spacing } = useAppTheme();
  const toasts = useToastStore((state) => state.toasts);
  const remove = useToastStore((state) => state.remove);

  if (toasts.length === 0) return null;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone] ?? AlertTriangle;
        return (
          <Pressable
            key={toast.id}
            onPress={() => remove(toast.id)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`Toast: ${toast.message}`}
          >
            <View
              style={[
                styles.toast,
                {
                  backgroundColor: getBackground(toast.tone, colors),
                  borderColor: getBorder(toast.tone, colors),
                },
              ]}
            >
              <View style={{ gap: 2 }}>
                <Icon size={16} color={getForeground(toast.tone, colors)} strokeWidth={2} />
              </View>
              <View style={{ flex: 1, gap: 2, marginLeft: spacing.sm }}>
                {toast.title ? (
                  <AppText variant="label" weight="700" color={getForeground(toast.tone, colors)}>
                    {toast.title}
                  </AppText>
                ) : null}
                <AppText variant="bodySmall" color={getForeground(toast.tone, colors)} style={{ opacity: 0.9 }}>
                  {toast.message}
                </AppText>
              </View>
            </View>
          </Pressable>
        );
      })}
    </SafeAreaView>
  );
}

function getBackground(tone: ToastTone, colors: ReturnType<typeof useAppTheme>["colors"]) {
  switch (tone) {
    case "success": return colors.successSoft;
    case "error": return colors.destructiveSoft;
    case "warning": return colors.warningSoft;
    case "info": return colors.infoSoft;
  }
}

function getForeground(tone: ToastTone, colors: ReturnType<typeof useAppTheme>["colors"]) {
  switch (tone) {
    case "success": return colors.success;
    case "error": return colors.destructive;
    case "warning": return colors.warning;
    case "info": return colors.primary;
  }
}

function getBorder(tone: ToastTone, colors: ReturnType<typeof useAppTheme>["colors"]) {
  switch (tone) {
    case "success": return colors.success + "33";
    case "error": return colors.destructive + "33";
    case "warning": return colors.warning + "33";
    case "info": return colors.primary + "33";
  }
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 10,
    gap: 8,
    paddingHorizontal: 16,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
    maxWidth: 460,
    alignSelf: "center",
    width: "100%",
  },
});
