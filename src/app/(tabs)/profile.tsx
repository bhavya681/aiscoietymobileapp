import {
  Building2,
  Info,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  Sun,
  Trash2,
  UserPlus,
  UserPen,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ListRow } from "@/components/common/list-row";
import { ScrollScreen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { ProfileSkeleton } from "@/components/common/skeleton";
import { ThemeSwitch } from "@/components/common/theme-switch";
import { ChangePasswordSheet } from "@/components/profile/change-password-sheet";
import { EditProfileSheet } from "@/components/profile/edit-profile-sheet";
import { ProfileCard } from "@/components/profile/profile-card";
import { AdminModeSelector } from "@/components/admin/admin-mode-selector";
import { APP_NAME } from "@/constants/config";
import { SOCIETY } from "@/constants/society";
import { accentOptions } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canUseSocietyWorkspace, isPlatformAdmin, useAuthStore } from "@/store/auth-store";
import { useThemeStore } from "@/store/theme-store";
import { errorMessage } from "@/utils/errors";

const MODE_LABELS = {
  system: "System theme",
  light: "Light theme",
  dark: "Dark theme",
} as const;

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, isDark, spacing } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const adminMode = useAuthStore((state) => state.adminMode);
  const setAdminMode = useAuthStore((state) => state.setAdminMode);
  const hydrated = useAuthStore((state) => state.hydrated);
  const signOut = useAuthStore((state) => state.signOut);
  const deleteAccount = useAuthStore((state) => state.deleteAccount);
  const mode = useThemeStore((state) => state.mode);
  const accent = useThemeStore((state) => state.accent);

  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleWorkspaceChange = (next: Parameters<typeof setAdminMode>[0]) => {
    setAdminMode(next);
    if (next !== "resident") {
      router.push("/admin");
    }
  };

  if (!hydrated || !user) {
    return (
      <ScrollScreen>
        <ProfileSkeleton />
      </ScrollScreen>
    );
  }

  const version = "1.0.0";

  const handleSignOut = async () => {
    setSigningOut(true);

    try {
      await signOut();
      router.replace("/(auth)/login");
    } finally {
      setSigningOut(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete account permanently?",
      "Your profile, maintenance records and payment history will be removed. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete account",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setDeleting(true);

              try {
                await deleteAccount();
                router.replace("/(auth)/login");
              } catch (error) {
                Alert.alert("Could not delete account", errorMessage(error));
              } finally {
                setDeleting(false);
              }
            })();
          },
        },
      ]
    );
  };

  return (
    <ScrollScreen>
      <ScreenHeader
        eyebrow="Account"
        title="Profile"
        subtitle="Manage your details, security and app preferences."
      />

      {notice ? (
        <View style={{ marginBottom: spacing.lg }}>
          <AlertBanner
            tone="success"
            message={notice}
            onDismiss={() => setNotice(null)}
          />
        </View>
      ) : null}

      <ProfileCard user={user} onEdit={() => setEditing(true)} />

      <SectionHeader title="Society" />
      <Card style={{ paddingVertical: 0 }}>
        <ListRow
          title="My societies"
          subtitle={`${user.activeSociety?.name ?? "No active society"} · ${
            user.societies?.length ?? 0
          } membership${(user.societies?.length ?? 0) === 1 ? "" : "s"}`}
          icon={Building2}
          onPress={() => router.push("/societies")}
          last
        />
        <ListRow
          title="My flats"
          subtitle="Switch your active flat and track requests"
          icon={Building2}
          onPress={() => router.push("/my-flats")}
          last
        />
        <ListRow
          title="Apply for a role"
          subtitle="Request committee access in your active society"
          icon={UserPlus}
          onPress={() => router.push("/role-applications" as never)}
          last
        />
      </Card>

      <SectionHeader title="Account" />
      <Card style={{ paddingVertical: 0 }}>
        <ListRow
          title="Edit profile"
          subtitle="Name, phone and address"
          icon={UserPen}
          onPress={() => setEditing(true)}
        />
        <ListRow
          title="Change password"
          subtitle="Update your sign-in password"
          icon={KeyRound}
          onPress={() => setChangingPassword(true)}
          last
        />
      </Card>

      <SectionHeader title="Preferences" />
      <Card style={{ paddingVertical: 0 }}>
        <ListRow
          title={isDark ? "Dark mode is on" : "Dark mode is off"}
          subtitle="Tap the switch to change instantly"
          icon={isDark ? Moon : Sun}
          right={<ThemeSwitch compact />}
          showChevron={false}
        />
        <ListRow
          title="Appearance"
          subtitle={`${MODE_LABELS[mode]} · ${
            accentOptions.find((option) => option.key === accent)?.label ?? "Default"
          } accent`}
          icon={Palette}
          onPress={() => router.push("/appearance")}
          last
        />
      </Card>

      {canUseSocietyWorkspace(user) || isPlatformAdmin(user) ? (
        <>
          <SectionHeader title="Administration" />
          <Card style={{ padding: spacing.md, gap: spacing.md }}>
            <AdminModeSelector
              currentMode={adminMode}
              onChange={handleWorkspaceChange}
              isSocietyAdmin={canUseSocietyWorkspace(user)}
              isPlatformAdmin={isPlatformAdmin(user)}
              activeSociety={user.activeSociety}
              societyCount={user.societies?.length ?? 0}
              onOpenSocieties={() => router.push("/societies")}
            />
          </Card>
        </>
      ) : null}

      <SectionHeader title="About" />
      <Card style={{ gap: spacing.md }}>
        <View style={{ gap: 2 }}>
          <AppText variant="body" weight="600">
            {SOCIETY.name}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {SOCIETY.legalName}
          </AppText>
        </View>

        <View
          style={{
            height: 1,
            backgroundColor: colors.border,
          }}
        />

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Info size={14} color={colors.mutedForeground} />
          <AppText
            variant="caption"
            color={colors.mutedForeground}
            style={{ flex: 1, lineHeight: 18 }}
          >
            {SOCIETY.supportNote}
          </AppText>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText variant="caption" color={colors.mutedForeground}>
            {APP_NAME} for mobile
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            v{version}
          </AppText>
        </View>
      </Card>

      <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
        <Button
          label="Sign out"
          icon={LogOut}
          variant="outline"
          onPress={handleSignOut}
          loading={signingOut}
        />

        <Card style={{ paddingVertical: 0, marginTop: spacing.sm }}>
          <ListRow
            title="Delete account"
            subtitle="Permanently remove your account and records"
            icon={Trash2}
            destructive
            onPress={deleting ? undefined : handleDelete}
            right={
              deleting ? (
                <AppText variant="caption" color={colors.destructive}>
                  Deleting…
                </AppText>
              ) : undefined
            }
            last
          />
        </Card>
      </View>

      {editing ? (
        <EditProfileSheet
          visible
          user={user}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            setNotice("Your profile has been updated.");
          }}
        />
      ) : null}

      {changingPassword ? (
        <ChangePasswordSheet
          visible
          onClose={() => setChangingPassword(false)}
        />
      ) : null}
    </ScrollScreen>
  );
}
