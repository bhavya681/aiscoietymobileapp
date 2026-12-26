import { useRouter } from "expo-router";
import { AlertTriangle, Bell, Check, ChevronRight, Mail } from "lucide-react-native";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { Skeleton } from "@/components/common/skeleton";
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, useUnreadNotificationCount } from "@/features/notifications/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import type { Notification } from "@/types/api";
import { formatDateTime } from "@/utils/format";

function NotificationSkeleton() {
  return (
    <View style={{ gap: 8, padding: 16, backgroundColor: "transparent" }}>
      <Skeleton style={{ height: 16, width: "60%", borderRadius: 8 }} />
      <Skeleton style={{ height: 14, width: "80%", borderRadius: 8 }} />
      <Skeleton style={{ height: 12, width: "40%", borderRadius: 8 }} />
    </View>
  );
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);

  const notificationsQuery = useNotifications({ limit: 50 });
  const unreadCount = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const notifications = notificationsQuery.data ?? [];
  const isLoading = notificationsQuery.isLoading && notifications.length === 0;
  const hasError = notificationsQuery.isError;

  const handleMarkRead = (notification: Notification) => {
    if (!notification.read) {
      markRead.mutate(notification._id);
    }
  };

  const handleMarkAllRead = () => {
    const unreadIds = notifications
      .filter((notification) => !notification.read)
      .map((notification) => notification._id);

    if (unreadIds.length > 0) {
      markAllRead.mutate(unreadIds);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "payment":
      case "payment_received":
      case "payment_failed":
        return <Mail size={20} color={colors.primary} />;
      case "maintenance":
      case "maintenance_raised":
      case "maintenance_overdue":
        return <AlertTriangle size={20} color={colors.warning} />;
      case "system":
      case "announcement":
        return <Bell size={20} color={colors.info} />;
      default:
        return <Bell size={20} color={colors.mutedForeground} />;
    }
  };

  const getNotificationIconBg = (type: string) => {
    switch (type) {
      case "payment":
      case "payment_received":
      case "payment_failed":
        return colors.primarySoft;
      case "maintenance":
      case "maintenance_raised":
      case "maintenance_overdue":
        return colors.warningSoft;
      case "system":
      case "announcement":
        return colors.infoSoft;
      default:
        return colors.muted;
    }
  };

  const handleNotificationPress = (notification: Notification) => {
    handleMarkRead(notification);
    if (notification.type.includes("role") || notification.relatedType === "role_application") {
      void (async () => {
        const refreshed = await refreshProfile().catch(() => null);
        const activeRole = refreshed?.activeSociety?.role ?? user?.activeSociety?.role;
        if (notification.type === "role_application.approved" && activeRole === "watchman") {
          router.push("/watchman" as never);
        } else if (activeRole && ["owner", "admin", "chairman", "secretary", "treasurer"].includes(activeRole)) {
          router.push("/admin?mode=society&tab=roleApplications");
        } else {
          router.push("/role-applications" as never);
        }
      })();
      return;
    }
    if (notification.relatedId && notification.relatedType) {
      if (notification.relatedType === "maintenance") {
        router.push(`/invoice/${notification.relatedId}`);
      }
    }
  };

  if (isLoading) {
    return (
      <Screen>
        <ScreenHeader showBack compact title="Notifications" subtitle="Your updates and alerts" />
        <View style={{ gap: 12, paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
          {[...Array(5)].map((_, i) => <NotificationSkeleton key={i} />)}
        </View>
      </Screen>
    );
  }

  if (hasError && notifications.length === 0) {
    return (
      <Screen>
        <ScreenHeader showBack compact title="Notifications" subtitle="Your updates and alerts" />
        <EmptyState icon={Bell} title="Unable to load" description="Please try again later." actionLabel="Retry" onAction={() => notificationsQuery.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        showBack
        compact
        title="Notifications"
        subtitle={user ? `${notifications.length} total • ${unreadCount.count} unread` : "Your updates and alerts"}
        right={unreadCount.count > 0 ? (
          <Button label="Mark all read" variant="ghost" size="sm" onPress={handleMarkAllRead} icon={Check} />
        ) : null}
      />

      <View style={{ gap: 12, paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.huge }}>
        {notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
        ) : (
          <FlatList<Notification>
            data={notifications}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleNotificationPress(item)}
                style={({ pressed }) => [
                  styles.notificationCard,
                  {
                    backgroundColor: pressed ? colors.muted : item.read ? colors.card : colors.primarySoft,
                    borderLeftColor: item.read ? "transparent" : colors.primary,
                    borderLeftWidth: item.read ? 0 : 4,
                  },
                ]}
              >
                <View style={styles.notificationContent}>
                  <View style={[styles.iconWrapper, { backgroundColor: getNotificationIconBg(item.type) }]}>
                    {getNotificationIcon(item.type)}
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <AppText variant="bodySmall" weight={item.read ? "500" : "700"} color={item.read ? colors.foreground : colors.foreground} numberOfLines={2}>
                        {item.title}
                      </AppText>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        {!item.read && <Badge label="New" tone="info" size="sm" />}
                        <AppText variant="caption" color={colors.mutedForeground}>
                          {formatDateTime(item.createdAt)}
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="caption" color={colors.mutedForeground} numberOfLines={3}>
                      {item.message}
                    </AppText>
                    {item.relatedType && item.relatedId && (
                      <AppText variant="micro" color={colors.primary}>
                        Tap to view {item.relatedType}
                      </AppText>
                    )}
                  </View>
                  <ChevronRight size={20} color={colors.mutedForeground} />
                </View>
              </Pressable>
            )}
            ListEmptyComponent={<EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  notificationCard: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
    overflow: "hidden",
  },
  notificationContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
