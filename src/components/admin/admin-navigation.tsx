import { ChevronDown, ChevronUp, type LucideIcon } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Card } from "@/components/common/card";
import { useAppTheme } from "@/hooks/use-app-theme";

export type AdminNavigationItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
};

type AdminNavigationProps = {
  items: AdminNavigationItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  primaryKeys?: string[];
};

/**
 * Mobile-friendly admin navigation. Primary operations stay visible while
 * less frequent controls remain discoverable without overwhelming the screen.
 */
export function AdminNavigation({
  items,
  activeKey,
  onSelect,
  primaryKeys,
}: AdminNavigationProps) {
  const { colors, spacing, radius } = useAppTheme();
  const [showMore, setShowMore] = useState(false);

  const primary = useMemo(() => {
    if (!primaryKeys?.length) return items;
    const selected = primaryKeys
      .map((key) => items.find((item) => item.key === key))
      .filter((item): item is AdminNavigationItem => Boolean(item));
    return selected.length > 0 ? selected : items;
  }, [items, primaryKeys]);

  const primarySet = useMemo(() => new Set(primary.map((item) => item.key)), [primary]);
  const secondary = items.filter((item) => !primarySet.has(item.key));

  const renderItem = (item: AdminNavigationItem) => {
    const Icon = item.icon;
    const active = item.key === activeKey;

    return (
      <Pressable
        key={item.key}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={item.label}
        onPress={() => onSelect(item.key)}
        style={({ pressed }) => ({
          width: "47.5%",
          opacity: pressed ? 0.82 : 1,
        })}
      >
        <Card
          style={{
            minHeight: 76,
            padding: spacing.md,
            gap: spacing.sm,
            justifyContent: "space-between",
            borderColor: active ? colors.primary : colors.border,
            backgroundColor: active ? colors.primarySoft : colors.card,
            borderWidth: active ? 1.5 : StyleSheet.hairlineWidth,
            borderRadius: radius.lg,
          }}
        >
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: radius.sm,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: active ? colors.primary : colors.muted,
            }}
          >
            {Icon ? (
              <Icon
                size={16}
                color={active ? colors.primaryForeground : colors.mutedForeground}
                strokeWidth={2.2}
              />
            ) : null}
          </View>
          <AppText
            variant="caption"
            weight={active ? "700" : "600"}
            color={active ? colors.primary : colors.foreground}
            numberOfLines={2}
          >
            {item.label}
          </AppText>
        </Card>
      </Pressable>
    );
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.grid}>{primary.map(renderItem)}</View>

      {secondary.length > 0 ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showMore }}
            accessibilityLabel={showMore ? "Hide more admin tools" : "Show more admin tools"}
            onPress={() => setShowMore((value) => !value)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: spacing.xs,
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <View style={{ gap: 2 }}>
              <AppText variant="bodySmall" weight="700">
                More tools
              </AppText>
              <AppText variant="caption" color={colors.mutedForeground}>
                {secondary.length} additional administration {secondary.length === 1 ? "tool" : "tools"}
              </AppText>
            </View>
            {showMore ? (
              <ChevronUp size={19} color={colors.mutedForeground} />
            ) : (
              <ChevronDown size={19} color={colors.mutedForeground} />
            )}
          </Pressable>

          {showMore ? <View style={styles.grid}>{secondary.map(renderItem)}</View> : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
});
