import { useRouter } from "expo-router";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { requestPasswordReset } from "@/api/auth";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { BrandLockup } from "@/components/common/brand-mark";
import { Button } from "@/components/common/button";
import { ScrollScreen } from "@/components/common/screen";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!email.trim()) return;
    setLoading(true); setError(null); setMessage(null);
    try { setMessage(await requestPasswordReset(email.trim().toLowerCase()) ?? "If an account exists, a reset link has been sent."); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setLoading(false); }
  };

  return <ScrollScreen keyboard bottomInset={false} contentContainerStyle={{ flexGrow: 1, paddingTop: spacing.xxl }}><View style={{ gap: spacing.xl }}><Pressable accessibilityRole="button" accessibilityLabel="Back to sign in" onPress={() => router.back()} hitSlop={10}><ArrowLeft size={22} color={colors.foreground} /></Pressable><BrandLockup subtitle="Account recovery" size={46} /><View style={{ gap: spacing.xs }}><AppText variant="title">Forgot password?</AppText><AppText variant="body" color={colors.mutedForeground}>Enter your email and we&apos;ll send a secure reset link if an account exists.</AppText></View>{error ? <AlertBanner tone="danger" message={error} /> : null}{message ? <AlertBanner tone="success" message={message} /> : null}<TextField label="Email" icon={Mail} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@example.com" />{!message ? <Button label="Send reset link" icon={ArrowRight} iconPosition="right" loading={loading} disabled={loading || !email.trim()} onPress={() => void submit()} /> : <Button label="Back to sign in" onPress={() => router.replace("/(auth)/login")} variant="outline" />}</View></ScrollScreen>;
}
