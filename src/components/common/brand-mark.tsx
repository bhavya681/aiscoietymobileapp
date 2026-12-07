import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { AppText } from "@/components/common/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";

const LOGO = require("../../../assets/images/mainlogo-square.png");

/**
 * SocietyAI brand mark. Uses the official square logo artwork so it never
 * crops or stretches, with a soft light backdrop that keeps it readable in
 * dark mode. The container is constrained and clips its content so the logo
 * can never overflow its bounds.
 */
export function BrandMark({
  size = 44,
  style,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const radius = Math.round(size * 0.28);
  const padding = Math.max(2, Math.round(size * 0.06));
  const inner = Math.max(0, size - padding * 2);

  return (
    <View
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: radius,
          padding,
        },
        style,
      ]}
    >
      <Image
        source={LOGO}
        style={{ width: inner, height: inner }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        accessibilityLabel="SocietyAI"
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
      <View style={styles.text}>
        <AppText
          variant="label"
          weight="800"
          numberOfLines={1}
          ellipsizeMode="tail"
          style={styles.wordmark}
        >
          SocietyAI
        </AppText>
        {subtitle ? (
          <AppText
            variant="micro"
            color={colors.mutedForeground}
            numberOfLines={1}
            ellipsizeMode="tail"
            style={styles.subtitle}
          >
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    flexShrink: 0,
    backgroundColor: "#F4F7F5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.06)",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
    minWidth: 0,
  },
  text: {
    flexShrink: 1,
    minWidth: 0,
    gap: 2,
  },
  wordmark: {
    fontSize: 18,
    letterSpacing: -0.5,
  },
  subtitle: {
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});
