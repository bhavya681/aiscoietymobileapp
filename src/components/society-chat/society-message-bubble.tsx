import { ShieldCheck, UserRound } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Avatar } from "@/components/common/avatar";
import { Badge } from "@/components/common/badge";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { SocietyChatMessage } from "@/types/api";
import { formatDateTime, membershipRoleLabel } from "@/utils/format";

type SocietyMessageBubbleProps = {
  message: SocietyChatMessage;
  isMine: boolean;
  showAvatar?: boolean;
};

export function SocietyMessageBubble({
  message,
  isMine,
  showAvatar = true,
}: SocietyMessageBubbleProps) {
  const { colors, radius, spacing } = useAppTheme();
  const roleTone =
    message.sender.role === "owner" || message.sender.role === "admin"
      ? "info"
      : "neutral";

  const bubble = (
    <View
      style={[
        styles.bubble,
        {
          backgroundColor: isMine ? colors.primary : colors.card,
          borderColor: isMine ? colors.primary : colors.border,
          borderBottomLeftRadius: isMine ? radius.lg : radius.xs,
          borderBottomRightRadius: isMine ? radius.xs : radius.lg,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm + 1,
        },
      ]}
    >
      <AppText
        variant="bodySmall"
        color={isMine ? colors.primaryForeground : colors.foreground}
        style={{ lineHeight: 21 }}
      >
        {message.text}
      </AppText>
      <AppText
        variant="micro"
        color={isMine ? colors.primaryForeground : colors.mutedForeground}
        style={{ marginTop: 4, opacity: isMine ? 0.8 : 1 }}
      >
        {formatDateTime(message.createdAt)}
      </AppText>
    </View>
  );

  if (isMine) {
    return (
      <View style={{ alignItems: "flex-end", gap: 4 }}>
        {bubble}
      </View>
    );
  }

  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
      {showAvatar ? (
        <Avatar name={message.sender.name} size={30} tone="muted" />
      ) : (
        <View style={{ width: 30 }} />
      )}

      <View style={{ flex: 1, gap: 4 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
          }}
        >
          <AppText variant="caption" weight="600" numberOfLines={1} style={{ flexShrink: 1 }}>
            {message.sender.name}
          </AppText>
          <Badge
            label={membershipRoleLabel(message.sender.role)}
            tone={roleTone}
            size="sm"
            dot={false}
          />
          {message.sender.role === "owner" ? (
            <ShieldCheck size={11} color={colors.primary} />
          ) : message.sender.role === "admin" ? (
            <UserRound size={11} color={colors.mutedForeground} />
          ) : null}
        </View>
        {bubble}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: "88%",
    borderWidth: StyleSheet.hairlineWidth,
  },
});