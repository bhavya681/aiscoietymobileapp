import { useRouter } from "expo-router";
import {
  Building2,
  MessageSquareText,
  RefreshCw,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { IconButton } from "@/components/common/misc";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { ChatSkeleton } from "@/components/common/skeleton";
import { SocietyChatComposer } from "@/components/society-chat/society-chat-composer";
import { SocietyMessageBubble } from "@/components/society-chat/society-message-bubble";
import { useSocietyChat } from "@/features/society-chat/use-society-chat";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";

export default function SocietyChatScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const hasSociety = (user?.societies?.length ?? 0) > 0;
  const activeSocietyName = user?.activeSociety?.name;

  const {
    messages,
    myUserId,
    activeSocietyId,
    loading,
    refreshing,
    error,
    sendError,
    sending,
    send,
    clearSendError,
    refetch,
  } = useSocietyChat(hasSociety);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const previousCountRef = useRef(0);
  const [draft, setDraft] = useState<{
    societyId: string | null;
    value: string;
  }>({ societyId: activeSocietyId, value: "" });

  const input = draft.societyId === activeSocietyId ? draft.value : "";
  const setInput = (value: string) =>
    setDraft({ societyId: activeSocietyId, value });

  useEffect(() => {
    if (messages.length > previousCountRef.current) {
      const timer = setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 80);

      previousCountRef.current = messages.length;
      return () => clearTimeout(timer);
    }

    previousCountRef.current = messages.length;
    return undefined;
  }, [messages.length]);

  const handleSend = async () => {
    const sent = await send(input);

    if (sent) {
      setInput("");
    }
  };

  if (!hasSociety) {
    return (
      <Screen edges={["top"]}>
        <ScreenHeader
          padded
          eyebrow="Community"
          title="Society chat"
          subtitle="Talk with members of your active society."
        />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={Building2}
            title="No society yet"
            description="Create or join a society before using group chat."
            actionLabel="Set up society"
            onAction={() => router.replace("/onboarding")}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.header,
            {
              paddingHorizontal: spacing.xl,
              paddingTop: spacing.sm,
              paddingBottom: spacing.md,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.md,
              backgroundColor: colors.primarySoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MessageSquareText size={19} color={colors.primary} strokeWidth={1.9} />
          </View>

          <View style={{ flex: 1, gap: 1 }}>
            <AppText weight="600" style={{ fontSize: 17, letterSpacing: -0.3 }}>
              Society chat
            </AppText>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: activeSocietyId ? colors.success : colors.mutedForeground,
                }}
              />
              <AppText variant="micro" color={colors.mutedForeground} numberOfLines={1}>
                {activeSocietyName ?? "Active society"}
              </AppText>
            </View>
          </View>

          <IconButton
            icon={RefreshCw}
            accessibilityLabel="Refresh messages"
            onPress={() => {
              void refetch();
            }}
            filled
            disabled={refreshing}
          />
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.lg,
            paddingBottom: spacing.xl,
            gap: spacing.md,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => {
            scrollRef.current?.scrollToEnd({ animated: false });
          }}
        >
          {sendError ? (
            <AlertBanner
              tone="danger"
              message={sendError}
              onDismiss={clearSendError}
            />
          ) : null}

          {error ? (
            <AlertBanner
              tone="danger"
              message={error}
              actionLabel="Retry"
              onAction={() => {
                void refetch();
              }}
            />
          ) : null}

          {loading && messages.length === 0 ? (
            <ChatSkeleton />
          ) : messages.length === 0 ? (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <EmptyState
                icon={MessageSquareText}
                title="No messages yet"
                description="Start the conversation for your society. Messages refresh automatically."
              />
            </View>
          ) : (
            messages.map((message, index) => {
              const previous = messages[index - 1];
              const showAvatar =
                !previous ||
                previous.sender._id !== message.sender._id ||
                new Date(message.createdAt).getTime() -
                  new Date(previous.createdAt).getTime() >
                  5 * 60 * 1000;

              return (
                <SocietyMessageBubble
                  key={message._id}
                  message={message}
                  isMine={message.sender._id === myUserId}
                  showAvatar={showAvatar}
                />
              );
            })
          )}
        </ScrollView>

        <SocietyChatComposer
          value={input}
          onChangeText={setInput}
          onSend={() => {
            void handleSend();
          }}
          sending={sending}
          disabled={!activeSocietyId}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});