import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Check, ReceiptText, RotateCcw } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Card } from "@/components/common/card";
import { ScrollScreen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SettingsSkeleton } from "@/components/common/skeleton";
import { ThemeSwitch } from "@/components/common/theme-switch";
import {
  accentOptions,
  cornerOptions,
  cornerStyles,
  numeric,
  resolvePalette,
  type ColorScheme,
} from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useThemeStore } from "@/store/theme-store";

const THEME_CHOICES = [
  { key: "system" as const, label: "System", hint: "Auto" },
  { key: "light" as const, label: "Light", hint: "Day" },
  { key: "dark" as const, label: "Dark", hint: "Night" },
];

export default function AppearanceScreen() {
  const router = useRouter();
  const { colors, spacing, radius, scheme } = useAppTheme();
  const mode = useThemeStore((state) => state.mode);
  const accent = useThemeStore((state) => state.accent);
  const corners = useThemeStore((state) => state.corners);
  const hydrated = useThemeStore((state) => state.hydrated);
  const setMode = useThemeStore((state) => state.setMode);
  const setAccent = useThemeStore((state) => state.setAccent);
  const setCorners = useThemeStore((state) => state.setCorners);
  const reset = useThemeStore((state) => state.reset);

  const accentLabel =
    accentOptions.find((option) => option.key === accent)?.label ?? "Emerald";

  const choose = (apply: () => void) => {
    void Haptics.selectionAsync().catch(() => undefined);
    apply();
  };

  if (!hydrated) {
    return (
      <ScrollScreen>
        <SettingsSkeleton />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen>
      <ScreenHeader
        showBack
        eyebrow="Preferences"
        title="Appearance"
        subtitle="Theme, accent colour and corner shape apply across the entire app."
        onBack={() => router.back()}
        right={<ThemeSwitch compact />}
      />

      <SectionHeader title="Theme" caption="Follow your device or pick a side." />
      <View style={styles.themeRow}>
        {THEME_CHOICES.map((choice) => {
          const active = mode === choice.key;

          return (
            <Pressable
              key={choice.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${choice.label} theme`}
              onPress={() => choose(() => setMode(choice.key))}
              style={({ pressed }) => [
                styles.themeOption,
                {
                  borderColor: active ? colors.primary : colors.border,
                  borderWidth: 1,
                  borderRadius: radius.md,
                  backgroundColor: colors.card,
                  padding: 6,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <View style={{ height: 78 }}>
                {choice.key === "system" ? (
                  <View
                    style={[
                      styles.previewFrame,
                      { borderColor: colors.border, borderRadius: radius.sm },
                    ]}
                  >
                    <MiniPreview palette={resolvePalette("light", accent)} />
                    <View
                      style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.border }}
                    />
                    <MiniPreview palette={resolvePalette("dark", accent)} />
                  </View>
                ) : (
                  <View
                    style={[
                      styles.previewFrame,
                      { borderColor: colors.border, borderRadius: radius.sm },
                    ]}
                  >
                    <MiniPreview
                      palette={resolvePalette(
                        choice.key as ColorScheme,
                        accent
                      )}
                    />
                  </View>
                )}

                {active ? (
                  <View
                    style={[
                      styles.check,
                      { backgroundColor: colors.primary, borderRadius: radius.pill },
                    ]}
                  >
                    <Check size={11} color={colors.primaryForeground} strokeWidth={3} />
                  </View>
                ) : null}
              </View>

              <View style={{ paddingTop: 7, paddingBottom: 2, gap: 1 }}>
                <AppText variant="caption" weight="600" align="center">
                  {choice.label}
                </AppText>
                <AppText variant="micro" align="center" color={colors.mutedForeground}>
                  {choice.hint}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader
        title="Accent colour"
        caption={`${accentLabel} selected`}
      />
      <Card style={{ gap: spacing.md }}>
        <View style={styles.swatchGrid}>
          {accentOptions.map((option) => {
            const active = option.key === accent;
            const swatch = resolvePalette(scheme, option.key);

            return (
              <Pressable
                key={option.key}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${option.label} accent`}
                onPress={() => choose(() => setAccent(option.key))}
                style={({ pressed }) => [styles.swatchItem, { opacity: pressed ? 0.75 : 1 }]}
              >
                <View
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: swatch.primary,
                      borderColor: active ? colors.foreground : "transparent",
                      borderWidth: 2,
                    },
                  ]}
                >
                  {active ? (
                    <Check
                      size={15}
                      color={swatch.primaryForeground}
                      strokeWidth={3}
                    />
                  ) : null}
                </View>
                <AppText
                  variant="micro"
                  weight={active ? "700" : "500"}
                  color={active ? colors.foreground : colors.mutedForeground}
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <SectionHeader title="Corners" caption={cornerStyles[corners].description} />
      <View style={styles.cornerRow}>
        {cornerOptions.map((option) => {
          const active = option.key === corners;
          const shape = cornerStyles[option.key].radius;

          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${option.label} corners`}
              onPress={() => choose(() => setCorners(option.key))}
              style={({ pressed }) => [
                styles.cornerOption,
                {
                  backgroundColor: colors.card,
                  borderColor: active ? colors.primary : colors.border,
                  borderWidth: 1,
                  borderRadius: radius.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: shape.md,
                  backgroundColor: active ? colors.primarySoft : colors.muted,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: active ? colors.primary : colors.border,
                }}
              />
              <AppText
                variant="caption"
                weight={active ? "700" : "500"}
                color={active ? colors.primary : colors.foreground}
              >
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title="Live preview" />
      <LinearGradient
        colors={[colors.gradient[0], colors.gradient[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: radius.xl,
          padding: spacing.xl,
          gap: spacing.md,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <ReceiptText size={14} color={colors.primaryForeground} strokeWidth={2.2} />
          <AppText
            variant="monoLabel"
            style={{
              color: colors.primaryForeground,
              textTransform: "uppercase",
              opacity: 0.9,
            }}
          >
            Monthly maintenance
          </AppText>
        </View>

        <AppText
          style={{
            color: colors.primaryForeground,
            fontSize: 34,
            lineHeight: 40,
            fontWeight: "700",
            letterSpacing: -1.2,
            ...numeric,
          }}
        >
          ₹3,200
        </AppText>

        <AppText
          variant="bodySmall"
          style={{ color: colors.primaryForeground, opacity: 0.82 }}
        >
          Due 10 June · Paid via UPI
        </AppText>

        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: colors.primaryForeground,
            opacity: 0.25,
          }}
        />

        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <View
            style={{
              backgroundColor: colors.primaryForeground,
              borderRadius: radius.sm,
              paddingHorizontal: 14,
              paddingVertical: 9,
            }}
          >
            <AppText variant="label" weight="700" style={{ color: colors.primary }}>
              Pay now
            </AppText>
          </View>
          <View
            style={{
              borderWidth: 1,
              borderColor: colors.primaryForeground,
              opacity: 0.9,
              borderRadius: radius.sm,
              paddingHorizontal: 14,
              paddingVertical: 9,
            }}
          >
            <AppText
              variant="label"
              weight="600"
              style={{ color: colors.primaryForeground }}
            >
              View invoice
            </AppText>
          </View>
        </View>
      </LinearGradient>

      <Pressable
        accessibilityRole="button"
        onPress={() => choose(reset)}
        style={({ pressed }) => [
          styles.reset,
          {
            marginTop: spacing.xxl,
            borderColor: colors.border,
            borderRadius: radius.md,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <RotateCcw size={15} color={colors.mutedForeground} />
        <AppText variant="label" weight="600" color={colors.mutedForeground}>
          Reset appearance to defaults
        </AppText>
      </Pressable>
    </ScrollScreen>
  );
}

function MiniPreview({
  palette,
}: {
  palette: ReturnType<typeof resolvePalette>;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: palette.background, padding: 7, gap: 5 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <View
          style={{ width: 8, height: 8, borderRadius: 2.5, backgroundColor: palette.primary }}
        />
        <View
          style={{
            width: "44%",
            height: 3,
            borderRadius: 1.5,
            backgroundColor: palette.foreground,
            opacity: 0.7,
          }}
        />
        <View style={{ flex: 1 }} />
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: palette.muted,
          }}
        />
      </View>

      <View
        style={{
          flex: 1,
          backgroundColor: palette.card,
          borderRadius: 6,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: palette.border,
          padding: 5,
          justifyContent: "center",
          gap: 4,
        }}
      >
        <View
          style={{
            width: "38%",
            height: 5,
            borderRadius: 2,
            backgroundColor: palette.primary,
          }}
        />
        <View
          style={{ width: "70%", height: 3, borderRadius: 1.5, backgroundColor: palette.muted }}
        />
        <View
          style={{ width: "52%", height: 3, borderRadius: 1.5, backgroundColor: palette.muted }}
        />
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <View
          style={{ flex: 1, height: 7, borderRadius: 2.5, backgroundColor: palette.primary }}
        />
        <View
          style={{ flex: 1, height: 7, borderRadius: 2.5, backgroundColor: palette.muted }}
        />
        <View
          style={{ flex: 1, height: 7, borderRadius: 2.5, backgroundColor: palette.muted }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  themeRow: {
    flexDirection: "row",
    gap: 10,
  },
  themeOption: {
    flex: 1,
  },
  previewFrame: {
    flex: 1,
    flexDirection: "row",
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
  check: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 14,
  },
  swatchItem: {
    width: "33.33%",
    alignItems: "center",
    gap: 6,
  },
  swatch: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  cornerRow: {
    flexDirection: "row",
    gap: 10,
  },
  cornerOption: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
  },
  reset: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
