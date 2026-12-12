import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";

import { resetPasswordWithToken } from "@/api/auth";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { BrandLockup } from "@/components/common/brand-mark";
import { Button } from "@/components/common/button";
import { ScrollScreen } from "@/components/common/screen";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";

function strength(password: string) {
  return [password.length >= 8, /[A-Za-z]/.test(password), /\d/.test(password)].filter(Boolean).length;
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();
  const { colors, spacing } = useAppTheme();
  const token = typeof params.token === "string" ? params.token : "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const level = strength(password);
  const mismatch = confirm.length > 0 && password !== confirm;
  const valid = token.length > 0 && level === 3 && password === confirm;
  const label = useMemo(() => level === 0 ? "Use 8+ characters with letters and numbers" : level === 3 ? "Strong password" : "Add 8 characters, letters and numbers", [level]);

  const submit = async () => {
    if (!valid) return;
    setLoading(true); setError(null);
    try { await resetPasswordWithToken({ token, newPassword: password }); setDone(true); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setLoading(false); }
  };

  return <ScrollScreen keyboard bottomInset={false} contentContainerStyle={{ flexGrow: 1, paddingTop: spacing.xxl }}><View style={{ gap: spacing.xl }}><Pressable accessibilityRole="button" accessibilityLabel="Back to sign in" onPress={() => router.replace("/(auth)/login")} hitSlop={10}><ArrowLeft size={22} color={colors.foreground} /></Pressable><BrandLockup subtitle="Account recovery" size={46} />{done ? <View style={{ gap: spacing.md, alignItems: "center" }}><CheckCircle2 size={48} color={colors.success} /><AppText variant="title" align="center">Password updated</AppText><AppText variant="body" color={colors.mutedForeground} align="center">Your reset link has been used successfully. Sign in with your new password.</AppText><Button label="Back to sign in" onPress={() => router.replace("/(auth)/login")} /></View> : <><View style={{ gap: spacing.xs }}><AppText variant="title">Create a new password</AppText><AppText variant="body" color={colors.mutedForeground}>Reset links expire after 30 minutes.</AppText></View>{!token ? <AlertBanner tone="danger" message="This reset link is missing or invalid." /> : null}{error ? <AlertBanner tone="danger" message={error} /> : null}<TextField label="New password" icon={Lock} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" placeholder="New password" /><AppText variant="caption" color={level === 3 ? colors.success : colors.mutedForeground}>{label}</AppText><TextField label="Confirm password" icon={Lock} value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" autoComplete="new-password" placeholder="Repeat password" error={mismatch ? "Passwords do not match" : undefined} /><Button label="Update password" loading={loading} disabled={!valid || loading} onPress={() => void submit()} /></>}</View></ScrollScreen>;
}
