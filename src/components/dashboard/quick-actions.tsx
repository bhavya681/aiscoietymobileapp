import type { LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Card } from "@/components/common/card";
import { useAppTheme } from "@/hooks/use-app-theme";

export type QuickAction = {
  key: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
};

export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const { colors, radius } = useAppTheme();

  return (
    <Card tone="default" padded={false} style={styles.container}>
      {actions.map((action, index) => (
        <View
          key={action.key}
          style={[
            styles.cellWrap,
            index > 0
              ? {
                  borderLeftWidth: StyleSheet.hairlineWidth,
                  borderLeftColor: colors.border,
                }
              : null,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={action.onPress}
            style={({ pressed }) => [styles.cell, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: radius.sm,
                backgroundColor: colors.primarySoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <action.icon size={18} color={colors.primary} strokeWidth={1.9} />
            </View>
            <AppText
              variant="caption"
              weight="600"
              align="center"
              numberOfLines={2}
              style={{ lineHeight: 14, color: colors.mutedForeground }}
            >
              {action.label}
            </AppText>
          </Pressable>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  cellWrap: {
    flex: 1,
  },
  cell: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
});