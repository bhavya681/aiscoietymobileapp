import {
  CheckCircle2,
  FileText,
  Plus,
  Search,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { IconButton } from "@/components/common/misc";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { useAdminUsers } from "@/features/admin/queries";
import { useGenerateBills } from "@/features/billing/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import type { EligibleBillingMember, GenerateBillsInput } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, formatMonth } from "@/utils/format";

const PERIOD_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function createBillingIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ??
    `mobile-billing-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function buildBillingPeriods(count = 18): { key: string; label: string }[] {
  const now = new Date();
  const periods: { key: string; label: string }[] = [];

  for (let i = 0; i < count; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    periods.push({
      key: `${date.getFullYear()}-${month}`,
      label: `${PERIOD_MONTHS[date.getMonth()]} ${date.getFullYear()}`,
    });
  }

  return periods;
}

function getCurrentBillingPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function BulkBillingScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const usersQuery = useAdminUsers(canManage);
  const generateMutation = useGenerateBills();

  const periods = useMemo(() => buildBillingPeriods(), []);
  const [billingPeriod, setBillingPeriod] = useState(getCurrentBillingPeriod());
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(10);
    if (d < new Date()) d.setMonth(d.getMonth() + 1);
    return d.toISOString().split("T")[0];
  });
  const [baseAmount, setBaseAmount] = useState("");
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [selectedResidents, setSelectedResidents] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<EligibleBillingMember[] | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const generationKeyRef = useRef<string | null>(null);

  const users = useMemo(() => usersQuery.data?.members ?? [], [usersQuery.data]);
  const residents = useMemo(
    () => users.filter((u) => u.role === "resident"),
    [users]
  );

  const filteredResidents = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return residents;
    return residents.filter((user) =>
      [user.name, user.email, user.flat, user.address]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    );
  }, [residents, search]);

  const allSelected =
    filteredResidents.length > 0 &&
    filteredResidents.every((r) => selectedResidents.has(r._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedResidents(new Set());
    } else {
      setSelectedResidents(new Set(filteredResidents.map((r) => r._id)));
    }
  };

  const toggleResident = (userId: string) => {
    setSelectedResidents((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const validate = (): boolean => {
    if (selectedResidents.size === 0) {
      Alert.alert("No residents selected", "Please select at least one resident.");
      return false;
    }
    if (!baseAmount || Number(baseAmount) <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount.");
      return false;
    }
    if (reason.trim().length === 0) {
      Alert.alert("Reason required", "Add a short reason for generating these bills.");
      return false;
    }
    return true;
  };

  const buildInput = (preview: boolean): GenerateBillsInput => ({
    billingPeriod,
    amount: Number(baseAmount),
    dueDate,
    reason: reason.trim(),
    userIds: Array.from(selectedResidents),
    preview,
  });

  const handlePreview = async () => {
    if (!validate()) return;

    try {
      const result = await generateMutation.mutateAsync({ input: buildInput(true), idempotencyKey: createBillingIdempotencyKey() });
      setPreviewData(result.eligible);
      setPreviewVisible(true);
    } catch (error) {
      Alert.alert("Preview failed", errorMessage(error));
    }
  };

  const handleGenerate = () => {
    if (!validate()) return;

    Alert.alert(
      "Generate bills",
      `Create ${selectedResidents.size} maintenance bill${selectedResidents.size > 1 ? "s" : ""} for ${formatMonth(billingPeriod)}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Generate",
          onPress: async () => {
            try {
              const idempotencyKey = generationKeyRef.current ?? createBillingIdempotencyKey();
              generationKeyRef.current = idempotencyKey;
              const result = await generateMutation.mutateAsync({ input: buildInput(false), idempotencyKey });
              const created = result.created.length;
              const skipped = result.skipped.length;
              setNotice(
                `Generated ${created} bill${created === 1 ? "" : "s"}${
                  skipped > 0 ? `, ${skipped} skipped` : ""
                }.`
              );
              setSelectedResidents(new Set());
              setBaseAmount("");
              setReason("");
              generationKeyRef.current = null;
            } catch (error) {
              Alert.alert("Generation failed", errorMessage(error));
            }
          },
        },
      ]
    );
  };

  if (!canManage) {
    return (
      <Screen>
        <ScreenHeader
          padded
          showBack
          title="Bulk Billing"
          subtitle="Generate bills for multiple residents"
          onBack={onBack}
        />
        <Card style={{ margin: spacing.xl }}>
          <EmptyState
            icon={Users}
            title="Society admin access only"
            description="This area is limited to the owner or admins of the active society."
            actionLabel="Go back"
            onAction={onBack}
          />
        </Card>
      </Screen>
    );
  }

  const pending = generateMutation.isPending;

  return (
    <Screen>
      <ScreenHeader
        showBack
        title="Bulk Billing"
        subtitle="Generate maintenance bills for multiple residents"
        onBack={onBack}
      />

      {notice ? (
        <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} />
      ) : null}
      {generateMutation.isError ? (
        <AlertBanner
          tone="danger"
          message={errorMessage(generateMutation.error)}
          actionLabel="Dismiss"
          onAction={() => generateMutation.reset()}
        />
      ) : null}

      <ScrollView
        contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.huge }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ gap: spacing.lg }}>
          <SectionHeader title="Billing details" />

          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" color={colors.mutedForeground}>
              Billing period
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {periods.map((period) => {
                const active = billingPeriod === period.key;
                return (
                  <Pressable
                    key={period.key}
                    onPress={() => setBillingPeriod(period.key)}
                    style={[
                      styles.periodChip,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <AppText
                      variant="label"
                      weight="600"
                      color={active ? colors.primaryForeground : colors.foreground}
                    >
                      {period.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <TextField
            label="Due date"
            value={dueDate}
            onChangeText={setDueDate}
            placeholder="YYYY-MM-DD"
            autoCapitalize="none"
          />

          <TextField
            label="Amount per resident (₹)"
            keyboardType="numeric"
            value={baseAmount}
            onChangeText={setBaseAmount}
            placeholder="e.g., 4000"
          />

          <TextField
            label="Reason"
            value={reason}
            onChangeText={setReason}
            placeholder="e.g., Monthly maintenance for this period"
            multiline
          />
        </Card>

        <SectionHeader title={`Residents (${selectedResidents.size} selected)`} />

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <TextField
                icon={Search}
                value={search}
                onChangeText={setSearch}
                placeholder="Search residents..."
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <Button
              label={allSelected ? "Clear" : "All"}
              variant="outline"
              size="sm"
              fullWidth={false}
              icon={allSelected ? XCircle : UserCheck}
              onPress={toggleSelectAll}
              disabled={usersQuery.isLoading || filteredResidents.length === 0}
            />
          </View>

          {usersQuery.isLoading && !usersQuery.data ? (
            <View style={{ gap: spacing.sm }}>
              {[0, 1, 2, 3, 4].map((index) => (
                <Skeleton key={index} height={68} radius={radius.md} />
              ))}
            </View>
          ) : usersQuery.isError && !usersQuery.data ? (
            <AlertBanner
              tone="danger"
              message={errorMessage(usersQuery.error)}
              actionLabel="Retry"
              onAction={() => void usersQuery.refetch()}
            />
          ) : filteredResidents.length === 0 ? (
            <Card>
              <EmptyState
                icon={Users}
                title={search ? "No matches" : "No residents"}
                description={
                  search ? "Try a different search." : "Add residents from the Members tab."
                }
              />
            </Card>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {filteredResidents.map((item) => {
                const isSelected = selectedResidents.has(item._id);
                return (
                  <Pressable
                    key={item._id}
                    onPress={() => toggleResident(item._id)}
                    style={{
                      backgroundColor: isSelected ? colors.primarySoft : colors.card,
                      borderRadius: radius.md,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: isSelected ? colors.primary : colors.border,
                      padding: spacing.md,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: spacing.md,
                    }}
                  >
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderColor: isSelected ? colors.primary : colors.border,
                        backgroundColor: isSelected ? colors.primary : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {isSelected ? (
                        <CheckCircle2 size={14} color={colors.primaryForeground} />
                      ) : null}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="bodySmall" weight="600">
                        {item.name}
                      </AppText>
                      <AppText variant="caption" color={colors.mutedForeground}>
                        {item.email}
                      </AppText>
                      {item.flat ? (
                        <AppText variant="caption" color={colors.primary}>
                          Flat: {item.flat}
                        </AppText>
                      ) : null}
                    </View>
                    <Badge
                      label={formatCurrency(Number(baseAmount) || 0)}
                      tone={isSelected ? "success" : "neutral"}
                      size="sm"
                    />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button
              label="Preview"
              variant="outline"
              icon={FileText}
              onPress={handlePreview}
              disabled={
                selectedResidents.size === 0 ||
                !baseAmount ||
                reason.trim().length === 0 ||
                pending
              }
              loading={pending && previewVisible}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="Generate"
              icon={Plus}
              onPress={handleGenerate}
              disabled={
                selectedResidents.size === 0 ||
                !baseAmount ||
                reason.trim().length === 0 ||
                pending
              }
              loading={pending && !previewVisible}
            />
          </View>
        </View>
      </ScrollView>

      {previewVisible && previewData ? (
        <PreviewModal
          visible={previewVisible}
          onClose={() => setPreviewVisible(false)}
          members={previewData}
          amount={Number(baseAmount) || 0}
          billingPeriod={billingPeriod}
          dueDate={dueDate}
        />
      ) : null}
    </Screen>
  );
}

function PreviewModal({
  visible,
  onClose,
  members,
  amount,
  billingPeriod,
  dueDate,
}: {
  visible: boolean;
  onClose: () => void;
  members: EligibleBillingMember[];
  amount: number;
  billingPeriod: string;
  dueDate: string;
}) {
  const { colors, spacing, radius } = useAppTheme();

  if (!visible) return null;

  return (
    <View style={styles.modalOverlay}>
      <View style={[styles.modal, { backgroundColor: colors.card, borderRadius: radius.xl }]}>
        <View style={styles.modalHeader}>
          <AppText variant="label" weight="700">
            Preview: {members.length} bill{members.length === 1 ? "" : "s"}
          </AppText>
          <IconButton icon={XCircle} onPress={onClose} accessibilityLabel="Close preview" />
        </View>

        <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.xs, marginBottom: spacing.md }}>
            <AppText variant="micro" color={colors.mutedForeground}>
              Billing period: {formatMonth(billingPeriod)}
            </AppText>
            <AppText variant="micro" color={colors.mutedForeground}>
              Due date: {formatDate(dueDate)}
            </AppText>
          </View>

          {members.map((member) => (
            <View key={member.userId} style={styles.previewRow}>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="bodySmall" weight="600" numberOfLines={1}>
                  {member.name}
                </AppText>
                <AppText variant="micro" color={colors.mutedForeground} numberOfLines={1}>
                  {member.flat || member.email}
                </AppText>
              </View>
              <AppText variant="bodySmall" weight="600">
                {formatCurrency(amount)}
              </AppText>
            </View>
          ))}
        </ScrollView>

        <View style={styles.totalRow}>
          <AppText variant="bodySmall" weight="600">
            Total
          </AppText>
          <AppText variant="body" weight="700">
            {formatCurrency(members.length * amount)}
          </AppText>
        </View>

        <Button label="Close" variant="outline" onPress={onClose} style={{ marginTop: spacing.md }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  periodChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modalOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    maxHeight: "85%",
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(120,120,120,0.25)",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(120,120,120,0.4)",
    marginTop: 8,
  },
});
