import { Image, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";

const LOGO = require("../../../assets/images/mainlogo-white.png");

/**
 * Homora brand mark. Uses the official main logo artwork so branding stays
 * consistent across every screen. A soft light backdrop keeps the logo
 * readable in dark mode where the artwork itself is dark.
 */
export function BrandMark({ size = 44 }: { size?: number }) {
  const radius = size * 0.28;
  const padding = Math.max(2, Math.round(size * 0.08));

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        padding,
        backgroundColor: "#F4F7F5",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: "rgba(0,0,0,0.06)",
      }}
    >
      <Image
        source={LOGO}
        style={{ width: size - padding * 2, height: size - padding * 2, borderRadius: radius - padding }}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

export function BrandLockup({
  subtitle,
  size = 40,
}: {
  subtitle?: string;
  size?: number;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.row}>
      <BrandMark size={size} />
      <View style={{ gap: 2 }}>
        <View style={styles.wordmark}>
          <AppText
            variant="label"
            weight="800"
            style={{ fontSize: 18, letterSpacing: -0.5 }}
          >
            homora
          </AppText>
        </View>
        {subtitle ? (
          <AppText
            variant="micro"
            color={colors.mutedForeground}
            style={{ letterSpacing: 0.5, textTransform: "uppercase" }}
            numberOfLines={1}
          >
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  wordmark: {
    flexDirection: "row",
    alignItems: "baseline",
  },
});