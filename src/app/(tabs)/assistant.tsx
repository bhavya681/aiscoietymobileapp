import {
  BookOpen,
  CheckCircle2,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  Building2,
  BarChart2,
  ShieldAlert,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { BrandMark } from "@/components/common/brand-mark";
import { IconButton } from "@/components/common/misc";
import { Screen } from "@/components/common/screen";
import { ChatSkeleton } from "@/components/common/skeleton";
import { ChatComposer } from "@/components/assistant/chat-composer";
import { MessageBubble } from "@/components/assistant/message-bubble";
import { SuggestionChips } from "@/components/assistant/suggestion-chips";
import { TypingIndicator } from "@/components/assistant/typing-indicator";
import {
  QUICK_PROMPTS,
  QUICK_PROMPTS_SOCIETY_ADMIN,
  QUICK_PROMPTS_PLATFORM_ADMIN,
} from "@/constants/society";
import { useAssistant } from "@/features/assistant/use-assistant";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAuthStore } from "@/store/auth-store";
import { formatCurrency } from "@/utils/format";

export default function AssistantScreen() {
  const hydrated = useHydrated();
  const { colors, radius, spacing } = useAppTheme();
  const adminMode = useAuthStore((state) => state.adminMode);
  const {
    messages,
    pending,
    lastPayment,
    send,
    confirm,
    cancelConfirmation,
    reset,
    clearLastPayment,
  } = useAssistant();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [input, setInput] = useState("");

  const hasConversation = messages.length > 0;

  const quickPrompts = adminMode === "platform"
    ? QUICK_PROMPTS_PLATFORM_ADMIN
    : adminMode === "society"
      ? QUICK_PROMPTS_SOCIETY_ADMIN
      : QUICK_PROMPTS;

  const capabilities = adminMode === "platform"
    ? [
        { icon: Building2, text: "Platform-wide society overview" },
        { icon: BarChart2, text: "Cross-society analytics and trends" },
        { icon: ShieldAlert, text: "Platform admin tools and settings" },
      ]
    : adminMode === "society"
      ? [
          { icon: Users, text: "Society member management" },
          { icon: Wallet, text: "Bulk billing and collection reports" },
          { icon: BookOpen, text: "Financial period and policy config" },
        ]
      : [
          { icon: TrendingUp, text: "Live balance and upcoming due dates" },
          { icon: CheckCircle2, text: "Payment history with invoice details" },
          { icon: BookOpen, text: "Society policies, timings and late fees" },
        ];

  const emptyTitle = adminMode === "platform"
    ? "Platform administration"
    : adminMode === "society"
      ? "Society management"
      : "Ask about your account";

  const emptyDescription = adminMode === "platform"
    ? "Manage societies, view analytics, and oversee platform operations."
    : adminMode === "society"
      ? "Manage members, generate bills, configure policies, and view reports."
      : "Get clear answers about pending dues, invoices, receipts and society policies. Every answer is grounded in your records.";

  useEffect(() => {
    if (!hasConversation && !pending) {
      return;
    }

    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);

    return () => clearTimeout(timer);
  }, [messages.length, pending, hasConversation]);

  const handleSend = async (text?: string) => {
    const value = (text ?? input).trim();

    if (!value || pending) {
      return;
    }

    if (!text) {
      setInput("");
    }

    await send(value);
  };

  const handleReset = () => {
    Alert.alert(
      "Clear conversation?",
      "This removes the chat from this device. Your payments and records are not affected.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Clear", style: "destructive", onPress: reset },
      ]
    );
  };

  if (!hydrated) {
    return (
      <Screen edges={["top"]}>
        <ChatSkeleton />
      </Screen>
    );
  }

  const s = styles(colors, radius, spacing);

  return (
    <Screen edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.sm,
            paddingBottom: spacing.md,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.border,
          }}
        >
          <BrandMark size={40} />

          <View style={{ flex: 1, gap: 1 }}>
            <AppText weight="600" style={{ fontSize: 17, letterSpacing: -0.3 }}>
              Assistant
            </AppText>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: colors.success,
                }}
              />
              <AppText variant="micro" color={colors.mutedForeground}>
                Answers from your society records
              </AppText>
            </View>
          </View>

          <IconButton
            icon={Trash2}
            accessibilityLabel="Clear conversation"
            onPress={handleReset}
            disabled={!hasConversation || pending}
          />
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.lg,
            paddingBottom: spacing.xl,
            gap: spacing.lg,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => {
            if (hasConversation) {
              scrollRef.current?.scrollToEnd({ animated: false });
            }
          }}
        >
          {lastPayment ? (
            <AlertBanner
              tone="success"
              title="Payment recorded"
              message={`${formatCurrency(lastPayment.amount)} was recorded successfully${
                lastPayment.transactionId
                  ? ` · ${lastPayment.transactionId}`
                  : ""
              }.`}
              onDismiss={clearLastPayment}
            />
          ) : null}

          {!hasConversation ? (
            <View style={s.emptyContainer}>
              <View style={s.emptyCard}>
                <View style={s.emptyHeader}>
                  <View style={s.emptyAvatar}>
                    <BrandMark size={36} />
                  </View>
                  <View style={s.emptyTitleWrapper}>
                    <AppText
                      variant="micro"
                      color={colors.mutedForeground}
                      style={{ letterSpacing: 0.7, textTransform: "uppercase" }}
                    >
                      {adminMode === "platform" ? "Platform" : adminMode === "society" ? "Society" : "Society"} Assistant
                    </AppText>
                    <AppText
                      style={{
                        fontSize: 22,
                        lineHeight: 28,
                        fontWeight: "700",
                        letterSpacing: -0.6,
                        color: colors.foreground,
                      }}
                    >
                      {emptyTitle}
                    </AppText>
                  </View>
                </View>

                <AppText
                  variant="bodySmall"
                  color={colors.mutedForeground}
                  style={{ lineHeight: 22, marginTop: spacing.sm }}
                >
                  {emptyDescription}
                </AppText>

                <View style={s.divider} />

                <View style={s.capabilitiesList}>
                  {capabilities.map((cap, index) => (
                    <Capability key={index} icon={cap.icon} text={cap.text} />
                  ))}
                </View>
              </View>

              <View style={s.suggestionsSection}>
                <AppText variant="label" color={colors.mutedForeground} style={s.sectionLabel}>
                  Try asking
                </AppText>
                <SuggestionChips
                  suggestions={quickPrompts}
                  onSelect={(suggestion) => {
                    void handleSend(suggestion);
                  }}
                  disabled={pending}
                />
              </View>

              <AppText
                variant="micro"
                color={colors.mutedForeground}
                align="center"
                style={{ lineHeight: 17, paddingHorizontal: spacing.lg, marginTop: spacing.md }}
              >
                The assistant can prepare a payment, but nothing is recorded until
                you confirm. It never moves money on its own.
              </AppText>
            </View>
          ) : (
            <>
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  pending={pending}
                  onConfirm={confirm}
                  onCancelConfirmation={cancelConfirmation}
                />
              ))}
              {pending ? <TypingIndicator /> : null}
            </>
          )}
        </ScrollView>

        <ChatComposer
          value={input}
          onChangeText={setInput}
          onSend={() => {
            void handleSend();
          }}
          pending={pending}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Capability({
  icon: Icon,
  text,
}: {
  icon: any;
  text: string;
}) {
  const { colors, radius } = useAppTheme();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: radius.pill,
          backgroundColor: colors.successSoft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon size={13} color={colors.success} strokeWidth={2.1} />
      </View>
      <AppText
        variant="caption"
        color={colors.mutedForeground}
        style={{ flex: 1 }}
      >
        {text}
      </AppText>
    </View>
  );
}

const styles = (colors: any, radius: any, spacing: any) =>
  StyleSheet.create({
    emptyContainer: {
      gap: spacing.lg,
      paddingBottom: spacing.xl,
    },
    emptyCard: {
      backgroundColor: colors.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      borderRadius: radius.xl + 4,
      padding: spacing.xl + 4,
      gap: spacing.md,
    },
    emptyHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    emptyAvatar: {
      width: 56,
      height: 56,
      borderRadius: 18,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyTitleWrapper: {
      flex: 1,
      gap: 2,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginVertical: spacing.xs,
    },
    capabilitiesList: {
      gap: 10,
      marginTop: spacing.xs,
    },
    suggestionsSection: {
      gap: spacing.sm,
      paddingHorizontal: spacing.xs,
    },
    sectionLabel: {
      marginBottom: spacing.xs,
    },
  });