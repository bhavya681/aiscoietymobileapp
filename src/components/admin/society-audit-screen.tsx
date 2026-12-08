import { Bell, History, ShieldAlert, Users, FileText, ChevronRight, Search } from "lucide-react-native";
import { FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useState } from "react";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from "@/features/notifications/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { isPlatformAdmin, useAuthStore } from "@/store/auth-store";
import type { Notification } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatDateTime } from "@/utils/format";

type AuditTab = "notifications" | "audit";

const TABS: { key: AuditTab; label: string }[] = [
  { key: "notifications", label: "Notifications" },
  { key: "audit", label: "Audit Logs" },
];

function NotificationSkeleton() {
  return (
    <View style={{ gap: 8, padding: 16, backgroundColor: "transparent" }}>
      <Skeleton style={{ height: 16, width: "60%", borderRadius: 8 }} />
      <Skeleton style={{ height: 14, width: "80%", borderRadius: 8 }} />
      <Skeleton style={{ height: 12, width: "40%", borderRadius: 8 }} />
    </View>
  );
}

export function SocietyAuditScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const platformAdmin = isPlatformAdmin(useAuthStore((state) => state.user));

  const [activeTab, setActiveTab] = useState<AuditTab>("notifications");
  const [search, setSearch] = useState("");

  const notificationsQuery = useNotifications({ limit: 50 });
  const unreadCount = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const notifications = notificationsQuery.data ?? [];
  const isLoading = notificationsQuery.isLoading && notifications.length === 0;
  const hasError = notificationsQuery.isError;

  const filtered = notifications.filter((n) => {
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return [n.title, n.message, n.type].some((f) => (f ?? "").toLowerCase().includes(needle));
  });

  const handleMarkRead = (notification: Notification) => {
    if (!notification.read) markRead.mutate(notification._id);
  };

  const handleMarkAllRead = () => {
    const ids = notifications.filter((n) => !n.read).map((n) => n._id);
    if (ids.length > 0) markAllRead.mutate(ids);
  };

  const handleNotificationPress = (notification: Notification) => {
    handleMarkRead(notification);
  };

  return (
    <Screen>
      <ScreenHeader padded showBack title="Audit & Notifications" subtitle="Track society activity and updates" onBack={onBack} />
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
          <SegmentedControl options={TABS} value={activeTab} onChange={setActiveTab} />
          {activeTab === "notifications" && (
            <TextField
              icon={Search}
              value={search}
              onChangeText={setSearch}
              placeholder="Search notifications..."
              autoCapitalize="none"
              autoCorrect={false}
            />
          )}
        </View>

        {activeTab === "notifications" ? (
          <NotificationsView
            colors={colors}
            spacing={spacing}
            radius={radius}
            notifications={filtered}
            unreadCount={unreadCount}
            isLoading={isLoading}
            hasError={hasError}
            error={notificationsQuery.error}
            refetch={() => void notificationsQuery.refetch()}
            markRead={handleMarkRead}
            markAllRead={handleMarkAllRead}
            onPress={handleNotificationPress}
            busy={markRead.isPending || markAllRead.isPending}
          />
        ) : (
          <AuditView colors={colors} spacing={spacing} radius={radius} platformAdmin={platformAdmin} />
        )}
      </View>
    </Screen>
  );
}

function NotificationsView({
  colors,
  spacing,
  radius,
  notifications,
  unreadCount,
  isLoading,
  hasError,
  error,
  refetch,
  markRead,
  markAllRead,
  onPress,
  busy,
}: {
  colors: any;
  spacing: any;
  radius: any;
  notifications: Notification[];
  unreadCount: ReturnType<typeof useUnreadNotificationCount>;
  isLoading: boolean;
  hasError: boolean;
  error: unknown;
  refetch: () => void;
  markRead: (n: Notification) => void;
  markAllRead: () => void;
  onPress: (n: Notification) => void;
  busy: boolean;
}) {
  if (isLoading) {
    return (
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} showsVerticalScrollIndicator={false}>
        {[0, 1, 2, 3, 4].map((i) => <NotificationSkeleton key={i} />)}
      </ScrollView>
    );
  }

  if (hasError && notifications.length === 0) {
    return (
      <View style={{ padding: spacing.xl }}>
        <Card>
          <EmptyState
            icon={Bell}
            title="Unable to load notifications"
            description={errorMessage(error)}
            actionLabel="Retry"
            onAction={refetch}
          />
        </Card>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.huge, gap: spacing.lg }}

      showsVerticalScrollIndicator={false}
    >
      <View style={{ gap: spacing.sm }}>
        <AppText variant="bodySmall" weight="600">
          {notifications.length} total \u00B7 {unreadCount.count} unread
        </AppText>
        {unreadCount.count > 0 && (
          <Button
            label="Mark all read"
            variant="ghost"
            size="sm"
            onPress={markAllRead}
            loading={busy}
          />
        )}
      </View>

      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
      ) : (
        <FlatList<Notification>
          data={notifications}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onPress(item)}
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
                <View style={[{ backgroundColor: colors.muted }, styles.iconWrapper]}>
                  <Bell size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <AppText variant="bodySmall" weight={item.read ? "500" : "700"} numberOfLines={2}>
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
                </View>
                <ChevronRight size={20} color={colors.mutedForeground} />
              </View>
            </Pressable>
          )}
          ListEmptyComponent={<EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />}
        />
      )}
    </ScrollView>
  );
}

function AuditView({ colors, spacing, radius, platformAdmin }: { colors: any; spacing: any; radius: any; platformAdmin: boolean }) {
  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.xl }}
      showsVerticalScrollIndicator={false}
    >
      <Card style={{ gap: spacing.md, backgroundColor: colors.warningSoft }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}>
          <ShieldAlert size={24} color={colors.warning} strokeWidth={2} />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="bodySmall" weight="600">Society-level audit logs</AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              The backend does not expose a society-scoped audit log endpoint. Audit events are recorded at platform level.
            </AppText>
          </View>
        </View>
      </Card>

      {platformAdmin ? (
        <Button
          label="View platform audit logs"
          icon={History}
          variant="outline"
          onPress={() => {}}
        />
      ) : (
        <Button
          label="Switch to Website Admin"
          icon={ShieldAlert}
          variant="outline"
          onPress={() => {}}
        />
      )}
    </ScrollView>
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


