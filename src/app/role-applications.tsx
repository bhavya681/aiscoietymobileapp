import { useCallback, useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, ChevronRight, ClipboardList, RefreshCw, Send, ShieldCheck } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";

import {
  getRoleApplicationOptions,
  getRoleApplications,
  submitRoleApplication,
  type AvailableRole,
  type RoleApplicationOptions,
  type SocietyRoleApplication,
} from "@/api/societies";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SectionHeader } from "@/components/common/section-header";
import { Sheet } from "@/components/common/sheet";
import { SkeletonList } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";

const roleLabel = (role: string) => role.replaceAll("_", " ");

function statusTone(status: SocietyRoleApplication["status"]) {
  if (status === "approved") return "success" as const;
  if (status === "rejected" || status === "cancelled" || status === "revoked") return "danger" as const;
  return "warning" as const;
}

export default function RoleApplicationsPage() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const [applications, setApplications] = useState<SocietyRoleApplication[]>([]);
  const [options, setOptions] = useState<RoleApplicationOptions | null>(null);
  const [selectedRole, setSelectedRole] = useState<AvailableRole | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await refreshProfile();
      const [mine, available] = await Promise.all([
        getRoleApplications(true),
        getRoleApplicationOptions(),
      ]);
      setApplications(mine);
      setOptions(available);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const openRoles = useMemo(
    () => options?.roles.filter((role) => role.open) ?? [],
    [options?.roles],
  );

  const submit = async () => {
    if (!selectedRole) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitRoleApplication({ requestedRole: selectedRole.role, reason: reason.trim() });
      setSelectedRole(null);
      setReason("");
      setNotice(`${selectedRole.label} application submitted for admin approval.`);
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollScreen
      header={
        <ScreenHeader
          padded
          showBack
          title="Apply for a role"
          subtitle="Request an open society responsibility"
          onBack={() => router.back()}
          right={<Pressable onPress={() => void load()} accessibilityLabel="Refresh role applications"><RefreshCw size={18} color={colors.foreground} /></Pressable>}
        />
      }
      refreshing={loading}
      onRefresh={() => void load()}
    >
      {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}
      {error ? <AlertBanner tone="danger" message={error} onDismiss={() => setError(null)} /> : null}

      {loading ? (
        <SkeletonList rows={4} />
      ) : !options ? (
        <Card>
          <EmptyState icon={BriefcaseBusiness} title="Join a society first" description="Select or join an active society before requesting a role." actionLabel="Open societies" onAction={() => router.push("/societies")} />
        </Card>
      ) : (
        <>
          <Card style={{ gap: spacing.sm, backgroundColor: colors.primarySoft, borderColor: colors.primary + "35" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <View style={{ width: 38, height: 38, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary }}>
                <BriefcaseBusiness size={18} color={colors.primaryForeground} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodySmall" weight="700">{options.society.name}</AppText>
                <AppText variant="caption" color={colors.mutedForeground}>Current role: {roleLabel(options.currentRole)}</AppText>
              </View>
              <Badge label="Approval required" tone="warning" dot={false} />
            </View>
            <AppText variant="caption" color={colors.mutedForeground}>Your permissions will not change until an authorised society administrator approves the request.</AppText>
          </Card>

          <SectionHeader title="Open roles" caption="Occupied roles and pending duplicate requests are hidden." />
          {openRoles.length === 0 ? (
            <Card>
              <EmptyState icon={ShieldCheck} title="No roles are open" description="There are no available roles to request in this society right now." compact />
            </Card>
          ) : (
            <View style={{ gap: spacing.md }}>
              {openRoles.map((role) => <RoleCard key={role.role} role={role} onApply={() => { setSelectedRole(role); setReason(""); }} />)}
            </View>
          )}

          <SectionHeader title="My applications" caption="Track requests submitted across your societies." />
          {applications.length === 0 ? (
            <Card><EmptyState icon={ClipboardList} title="No applications yet" description="Your submitted role requests will appear here." compact /></Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {applications.map((application) => <ApplicationRow key={application._id} application={application} />)}
            </View>
          )}
        </>
      )}

      <Sheet
        visible={Boolean(selectedRole)}
        onClose={() => !submitting && setSelectedRole(null)}
        title={selectedRole ? `Apply for ${selectedRole.label}` : "Confirm application"}
        description={selectedRole ? `Submit a request to ${options?.society.name}. An administrator must approve it before access changes.` : undefined}
        footer={
          <View style={{ gap: spacing.sm }}>
            <Button label={submitting ? "Submitting..." : "Submit application"} icon={Send} loading={submitting} disabled={submitting} onPress={() => void submit()} />
            <Button label="Cancel" variant="outline" disabled={submitting} onPress={() => setSelectedRole(null)} />
          </View>
        }
      >
        <TextField label="Reason (optional)" value={reason} onChangeText={setReason} placeholder="Why would you like this responsibility?" multiline numberOfLines={5} maxLength={2000} />
        <AppText variant="caption" color={colors.mutedForeground}>The request will be stored and sent to society administrators. You cannot assign the role yourself.</AppText>
      </Sheet>
    </ScrollScreen>
  );
}

function RoleCard({ role, onApply }: { role: AvailableRole; onApply: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <Card style={{ gap: spacing.md, borderRadius: radius.lg }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}>
        <View style={{ width: 38, height: 38, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft }}><ShieldCheck size={18} color={colors.primary} /></View>
        <View style={{ flex: 1, gap: 2 }}><AppText variant="body" weight="700" style={{ textTransform: "capitalize" }}>{role.label}</AppText><Badge label="Open" tone="success" dot={false} /></View>
      </View>
      <AppText variant="caption" color={colors.mutedForeground}>{role.description}</AppText>
      <View style={{ gap: spacing.xs }}><AppText variant="micro" weight="700" color={colors.mutedForeground}>RESPONSIBILITIES</AppText>{role.responsibilities.map((item) => <AppText key={item} variant="caption" color={colors.foreground}>• {item}</AppText>)}</View>
      <View style={{ gap: spacing.xs }}><AppText variant="micro" weight="700" color={colors.mutedForeground}>REQUIRED PERMISSIONS</AppText><View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>{role.permissions.map((item) => <Badge key={item} label={item} tone="neutral" dot={false} />)}</View></View>
      <Button label={`Apply for ${role.label}`} icon={ChevronRight} iconPosition="right" onPress={onApply} />
    </Card>
  );
}

function ApplicationRow({ application }: { application: SocietyRoleApplication }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <Card style={{ gap: spacing.xs, borderRadius: radius.lg }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}><AppText variant="bodySmall" weight="700" style={{ textTransform: "capitalize" }}>{roleLabel(application.requestedRole)}</AppText><AppText variant="caption" color={colors.mutedForeground}>{application.society?.name ?? "Society"}</AppText></View>
        <Badge label={roleLabel(application.status)} tone={statusTone(application.status)} dot={false} />
      </View>
      {application.reason ? <AppText variant="caption" color={colors.foreground}>{application.reason}</AppText> : null}
      <AppText variant="micro" color={colors.mutedForeground}>{application.createdAt ? `Submitted ${new Date(application.createdAt).toLocaleString()}` : ""}{application.reviewReason ? ` · ${application.reviewReason}` : ""}</AppText>
    </Card>
  );
}
