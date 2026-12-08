import { Users, Filter, Search, ShieldAlert, Building2, Mail, Phone } from "lucide-react-native";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useState } from "react";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { usePlatformUsers } from "@/features/platform/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { formatDateTime, StatusTone } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import type { PlatformUser } from "@/types/api";

type UserFilter = "all" | "platform_admin" | "society_admin" | "resident";

const USER_FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "platform_admin" as const, label: "Platform Admins" },
  { key: "society_admin" as const, label: "Society Admins" },
  { key: "resident" as const, label: "Residents" },
];

export function PlatformUsersScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [filter, setFilter] = useState<UserFilter>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const users = usePlatformUsers({ limit: 50 });

  const loading = users.isLoading && !users.data;
  const rows = users.data?.users ?? [];

  const filtered = rows.filter((user) => {
    if (filter !== "all") {
      const role = user.platformAdmin ? "platform_admin" : user.role === "admin" ? "society_admin" : "resident";
      if (role !== filter) return false;
    }
    if (search && !user.name.toLowerCase().includes(search.toLowerCase()) && !user.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const onRefresh = () => {
    setRefreshing(true);
    void users.refetch().finally(() => setRefreshing(false));
  };

  if (users.isError && !users.data) {
    return (
      <Screen>
        <ScreenHeader padded showBack title="Users" subtitle="Platform user management" onBack={onBack} />
        <ErrorState message={errorMessage(users.error)} onRetry={() => void users.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader padded showBack title="Users" subtitle="Platform user management" onBack={onBack} />
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <Skeleton height={56} radius={8} />
            <Skeleton height={32} radius={4} width="40%" />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
            <TextField label="Search" placeholder="Search name, email..." value={search} onChangeText={setSearch} icon={Search} />
            <SegmentedControl options={USER_FILTERS} value={filter} onChange={setFilter} />
          </View>
        )}
        {users.data ? (
          <>
            {users.data.users && (
              <View style={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.sm }}>
                <AppText variant="caption" color={colors.mutedForeground} weight="600">
                  {users.data.users.length} users
                </AppText>
              </View>
            )}
            <FlatList
              data={filtered}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => <UserRow user={item} colors={colors} spacing={spacing} radius={radius} />}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              ListEmptyComponent={
                <EmptyState icon={Users} title="No users found" description="Try adjusting your search or filter." />
              }
              contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.md }}
            />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function UserRow({ user, colors, spacing, radius }: { user: PlatformUser; colors: any; spacing: any; radius: any }) {
  const role = user.platformAdmin ? "platform_admin" : user.role === "admin" ? "society_admin" : "resident";

  const roleConfig: Record<string, { label: string; color: string; tone: StatusTone; icon: any }> = {
    platform_admin: { label: "Platform Admin", color: colors.destructive, tone: "danger", icon: ShieldAlert },
    society_admin: { label: "Society Admin", color: colors.warning, tone: "warning", icon: Building2 },
    resident: { label: "Resident", color: colors.success, tone: "success", icon: Users },
  };

  const config = roleConfig[role] ?? roleConfig.resident;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {user.name}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {user.email}
          </AppText>
        </View>
        <View style={styles.badges}>
          <Badge label={config.label} tone={config.tone} size="sm" />
          <Badge label={user.platformAdmin ? "Platform admin" : "Standard"} tone="info" size="sm" />
        </View>
      </View>
      <View style={styles.details}>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Phone
          </AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {user.phone ?? "—"}
          </AppText>
        </View>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Societies
          </AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {user.societies.length > 0 ? user.societies.map((s) => s.name).join(", ") : "None"}
          </AppText>
        </View>
        <View style={styles.detail}>
          <AppText variant="micro" color={colors.mutedForeground} weight="600">
            Joined
          </AppText>
          <AppText variant="bodySmall" weight="600" color={colors.foreground}>
            {formatDateTime(user.createdAt)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 12,
    marginHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  badges: {
    flexDirection: "row",
    gap: 8,
  },
  details: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "transparent",
  },
  detail: {
    flex: 1,
    minWidth: 140,
    gap: 2,
  },
});
