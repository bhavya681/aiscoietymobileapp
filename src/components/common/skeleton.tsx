import { useEffect } from "react";
import {
  type DimensionValue,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useAppTheme } from "@/hooks/use-app-theme";

type SkeletonProps = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

export function Skeleton({ width = "100%", height = 14, radius, style }: SkeletonProps) {
  const { colors, radius: themeRadius } = useAppTheme();
  const pulse = useSharedValue(0.5);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 850, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [pulse]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius ?? themeRadius.sm,
          backgroundColor: colors.skeleton,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

type SkeletonLinesProps = {
  lines?: number;
  widths?: DimensionValue[];
  height?: number;
  gap?: number;
};

export function SkeletonLines({
  lines = 3,
  widths,
  height = 12,
  gap = 8,
}: SkeletonLinesProps) {
  return (
    <View style={{ gap }}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={widths?.[index] ?? "100%"} height={height} />
      ))}
    </View>
  );
}

export function SkeletonList({
  count = 3,
  rows,
  height = 72,
  gap = 8,
}: {
  count?: number;
  rows?: number;
  height?: number;
  gap?: number;
}) {
  const { radius } = useAppTheme();

  return (
    <View style={{ gap }}>
      {Array.from({ length: rows ?? count }, (_, index) => (
        <Skeleton key={index} height={height} radius={radius.lg} />
      ))}
    </View>
  );
}

export function SkeletonHeader({ back = true }: { back?: boolean }) {
  const { radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.md }}>
      {back ? <Skeleton width={38} height={38} radius={radius.pill} /> : null}
      <View style={{ gap: 8 }}>
        <Skeleton width="26%" height={10} />
        <Skeleton width="58%" height={23} />
        <Skeleton width="78%" height={12} />
      </View>
    </View>
  );
}

export function BootSkeleton() {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.xxl,
        gap: spacing.xl,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <Skeleton width={44} height={44} radius={radius.lg} />
        <View style={{ flex: 1 }}>
          <SkeletonLines lines={2} widths={["42%", "28%"]} height={11} />
        </View>
      </View>
      <View style={{ gap: spacing.sm }}>
        <Skeleton width="64%" height={28} />
        <Skeleton width="46%" height={13} />
      </View>
      <Skeleton height={188} radius={radius.xl} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Skeleton height={82} radius={radius.lg} style={{ flex: 1 }} />
        <Skeleton height={82} radius={radius.lg} style={{ flex: 1 }} />
      </View>
      <SkeletonList count={3} height={64} />
    </View>
  );
}

export function DashboardSkeleton() {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.md }}>
      <Skeleton height={196} radius={radius.xl} />
      <Skeleton height={88} radius={radius.lg} />
      <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} height={72} radius={radius.md} style={{ flex: 1 }} />
        ))}
      </View>
      <Skeleton height={74} radius={radius.lg} />
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: spacing.lg,
          gap: spacing.md,
        }}
      >
        <SkeletonLines lines={3} widths={["50%", "100%", "80%"]} />
      </View>
    </View>
  );
}

export function ListSkeleton({
  filter = false,
  rows = 3,
}: {
  filter?: boolean;
  rows?: number;
}) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.md }}>
      <Skeleton height={140} radius={radius.lg} />
      {filter ? <Skeleton height={44} radius={radius.md} /> : null}
      <Skeleton width="38%" height={12} />
      <View
        style={{
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          overflow: "hidden",
        }}
      >
        {Array.from({ length: rows }, (_, index) => (
          <View
            key={index}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.md,
              padding: spacing.lg,
              borderBottomWidth: index === rows - 1 ? 0 : StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
            }}
          >
            <Skeleton width={36} height={36} radius={radius.sm} />
            <View style={{ flex: 1 }}>
              <SkeletonLines lines={2} widths={["52%", "72%"]} height={10} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export function DetailSkeleton() {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.md }}>
      <Skeleton height={170} radius={radius.lg} />
      <Skeleton width="34%" height={12} />
      <View
        style={{
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: spacing.lg,
          gap: spacing.md,
        }}
      >
        <SkeletonLines lines={5} widths={["90%", "70%", "86%", "64%", "78%"]} height={11} />
      </View>
      <Skeleton width="28%" height={12} />
      <Skeleton height={140} radius={radius.lg} />
    </View>
  );
}

export function ProfileSkeleton() {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.lg }}>
      <SkeletonHeader back={false} />
      <View
        style={{
          borderRadius: radius.xl,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: spacing.lg,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
        }}
      >
        <Skeleton width={54} height={54} radius={radius.pill} />
        <View style={{ flex: 1 }}>
          <SkeletonLines lines={3} widths={["54%", "72%", "40%"]} height={10} />
        </View>
      </View>
      {[0, 1, 2].map((section) => (
        <View key={section} style={{ gap: spacing.sm }}>
          <Skeleton width="30%" height={11} />
          <View
            style={{
              borderRadius: radius.lg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.border,
              padding: spacing.lg,
              gap: spacing.md,
            }}
          >
            <SkeletonLines lines={2} widths={["62%", "82%"]} height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function SocietiesSkeleton() {
  const { spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.lg }}>
      <SkeletonHeader />
      <SkeletonList count={3} height={78} />
      <Skeleton width="36%" height={12} />
      <SkeletonList count={2} height={76} />
    </View>
  );
}

export function SettingsSkeleton() {
  const { radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.lg }}>
      <SkeletonHeader />
      <Skeleton width="24%" height={12} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} height={132} radius={radius.lg} style={{ flex: 1 }} />
        ))}
      </View>
      <Skeleton width="28%" height={12} />
      <Skeleton height={128} radius={radius.lg} />
      <Skeleton height={172} radius={radius.xl} />
    </View>
  );
}

export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  const { radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.lg }}>
      <SkeletonHeader back={false} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Skeleton height={44} radius={radius.md} style={{ flex: 1 }} />
        <Skeleton height={44} radius={radius.md} style={{ flex: 1 }} />
      </View>
      <Skeleton height={164} radius={radius.lg} />
      <Skeleton height={52} radius={radius.md} />
      {Array.from({ length: fields }, (_, index) => (
        <Skeleton key={index} height={60} radius={radius.md} />
      ))}
    </View>
  );
}

export function AuthSkeleton() {
  const { radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.xl, paddingTop: spacing.xxl }}>
      <Skeleton width={168} height={46} radius={radius.md} />
      <View style={{ gap: 8 }}>
        <Skeleton width="62%" height={28} />
        <Skeleton width="88%" height={14} />
      </View>
      <Skeleton height={62} radius={radius.md} />
      <Skeleton height={62} radius={radius.md} />
      <Skeleton height={52} radius={radius.md} />
      <Skeleton width="54%" height={12} />
    </View>
  );
}

export function ChatSkeleton() {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.md }}>
      <Skeleton width="76%" height={68} radius={radius.lg} />
      <Skeleton width="62%" height={54} radius={radius.lg} style={{ alignSelf: "flex-end" }} />
      <Skeleton width="84%" height={92} radius={radius.lg} />
      <Skeleton width="58%" height={48} radius={radius.md} />
      <View
        style={{
          marginTop: spacing.xl,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: spacing.md,
          gap: 10,
        }}
      >
        <Skeleton height={44} radius={radius.md} />
      </View>
    </View>
  );
}
