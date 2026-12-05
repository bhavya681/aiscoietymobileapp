import { CheckCircle2, FileText, Plus, Search, UserCheck, Users, XCircle } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, View } from "react-native";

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
import { SegmentedControl } from "@/components/common/segmented-control";
import { TextField } from "@/components/common/text-field";
import { useAdminUsers } from "@/features/admin/queries";
import { useGenerateBills } from "@/features/billing/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { canManageActiveSociety, useAuthStore } from "@/store/auth-store";
import type { Bill, GenerateBillsInput } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, formatMonth } from "@/utils/format";

const BILLING_PERIODS = [
  { key: "2025-01", label: "Jan 2025" },
  { key: "2025-02", label: "Feb 2025" },
  { key: "2025-03", label: "Mar 2025" },
  { key: "2025-04", label: "Apr 2025" },
  { key: "2025-05", label: "May 2025" },
  { key: "2025-06", label: "Jun 2025" },
  { key: "2025-07", label: "Jul 2025" },
  { key: "2025-08", label: "Aug 2025" },
  { key: "2025-09", label: "Sep 2025" },
  { key: "2025-10", label: "Oct 2025" },
  { key: "2025-11", label: "Nov 2025" },
  { key: "2025-12", label: "Dec 2025" },
  { key: "2026-01", label: "Jan 2026" },
  { key: "2026-02", label: "Feb 2026" },
  { key: "2026-03", label: "Mar 2026" },
  { key: "2026-04", label: "Apr 2026" },
  { key: "2026-05", label: "May 2026" },
  { key: "2026-06", label: "Jun 2026" },
  { key: "2026-07", label: "Jul 2026" },
  { key: "2026-08", label: "Aug 2026" },
  { key: "2026-09", label: "Sep 2026" },
  { key: "2026-10", label: "Oct 2026" },
  { key: "2026-11", label: "Nov 2026" },
  { key: "2026-12", label: "Dec 2026" },
];

function getCurrentBillingPeriod(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function BulkBillingScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const me = useAuthStore((state) => state.user);
  const canManage = canManageActiveSociety(me);

  const usersQuery = useAdminUsers(canManage);
  const generateMutation = useGenerateBills();

  const [billingPeriod, setBillingPeriod] = useState(getCurrentBillingPeriod());
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(10);
    if (d < new Date()) d.setMonth(d.getMonth() + 1);
    return d.toISOString().split("T")[0];
  });
  const [baseAmount, setBaseAmount] = useState("");
  const [search, setSearch] = useState("");
  const [selectedResidents, setSelectedResidents] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<Bill[]>([]);

  const users = useMemo(() => usersQuery.data?.members ?? [], [usersQuery.data]);
  const residents = useMemo(
    () => users.filter((u) => u.role === "resident"),
    [users]
  );

  const filteredResidents = useMemo(
    () =>
      residents.filter((user) =>
        [user.name, user.email, user.flat, user.address].join(" ").toLowerCase().includes(search.toLowerCase())
      ),
    [residents, search]
  );

  const allSelected = filteredResidents.length > 0 && filteredResidents.every((r) => selectedResidents.has(r._id));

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

  const handlePreview = async () => {
    if (selectedResidents.size === 0) {
      Alert.alert("No residents selected", "Please select at least one resident to preview.");
      return;
    }
    if (!baseAmount || Number(baseAmount) <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount.");
      return;
    }

    const input: GenerateBillsInput = {
      billingPeriod,
      amount: Number(baseAmount),
      dueDate,
      userIds: Array.from(selectedResidents),
      preview: true,
    };

    try {
      const result = await generateMutation.mutateAsync({ input });
      setPreviewData(result.preview ?? []);
      setShowPreview(true);
    } catch (error) {
      Alert.alert("Preview failed", errorMessage(error));
    }
  };

  const handleGenerate = async () => {
    if (selectedResidents.size === 0) {
      Alert.alert("No residents selected", "Please select at least one resident to generate bills.");
      return;
    }
    if (!baseAmount || Number(baseAmount) <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount.");
      return;
    }

    Alert.alert(
      "Generate bills",
      `Create ${selectedResidents.size} maintenance bill${selectedResidents.size > 1 ? "s" : ""} for ${formatMonth(billingPeriod)}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Generate",
          onPress: async () => {
            const input: GenerateBillsInput = {
              billingPeriod,
              amount: Number(baseAmount),
              dueDate,
              userIds: Array.from(selectedResidents),
              preview: false,
            };

            try {
              const result = await generateMutation.mutateAsync({ input });
              setNotice(
                `Generated ${result.created} bill${result.created > 1 ? "s" : ""}${
                  result.failed.length > 0 ? `, ${result.failed.length} failed` : ""
                }.`
              );
              setSelectedResidents(new Set());
              setBaseAmount("");
              void usersQuery.refetch();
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
        <ScreenHeader padded showBack title="Bulk Billing" subtitle="Generate bills for multiple residents" onBack={onBack} />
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

  return (
    <Screen>
      <ScreenHeader showBack title="Bulk Billing" subtitle="Generate maintenance bills for multiple residents" onBack={onBack} />

      {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}
      {generateMutation.isError ? (
        <AlertBanner tone="danger" message={errorMessage(generateMutation.error)} actionLabel="Dismiss" onAction={() => generateMutation.reset()} />
      ) : null}

      <Card style={{ margin: spacing.xl, gap: spacing.lg }}>
        <SectionHeader title="Billing details" />

        <View style={{ gap: spacing.md }}>
          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" color={colors.mutedForeground}>Billing period</AppText>
            <SegmentedControl
              options={BILLING_PERIODS}
              value={billingPeriod}
              onChange={setBillingPeriod}
            />
          </View>

          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" color={colors.mutedForeground}>Due date</AppText>
            <TextField
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="YYYY-MM-DD"
            />
          </View>

          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" color={colors.mutedForeground}>Amount per resident (₹)</AppText>
            <TextField
              keyboardType="numeric"
              value={baseAmount}
              onChangeText={setBaseAmount}
              placeholder="e.g., 4000"
            />
          </View>
        </View>

        <SectionHeader title={`Residents (${selectedResidents.size} selected)`} />

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <TextField
              icon={Search}
              value={search}
              onChangeText={setSearch}
              placeholder="Search residents..."
              autoCapitalize="none"
              autoCorrect={false}
              style={{ flex: 1 }}
            />
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Button
                label={allSelected ? "Deselect all" : "Select all"}
                variant="outline"
                icon={allSelected ? XCircle : UserCheck}
                onPress={toggleSelectAll}
              />
            </View>
          </View>

          {filteredResidents.length === 0 ? (
            <Card>
              <EmptyState
                icon={Users}
                title={search ? "No matches" : "No residents"}
                description={search ? "Try a different search." : "Add residents from the Members tab."}
              />
            </Card>
          ) : (
            <FlatList
              data={filteredResidents}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => {
                const isSelected = selectedResidents.has(item._id);
                return (
                  <View
                    style={{
                      backgroundColor: isSelected ? colors.primarySoft : colors.card,
                      borderRadius: radius.md,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: isSelected ? colors.primary : colors.border,
                      padding: spacing.md,
                    }}
                  >
                    <Pressable onPress={() => toggleResident(item._id)} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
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
                        {isSelected && <CheckCircle2 size={14} color={colors.primaryForeground} />}
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="bodySmall" weight="600">{item.name}</AppText>
                        <AppText variant="caption" color={colors.mutedForeground}>{item.email}</AppText>
                        {item.flat && (
                          <AppText variant="caption" color={colors.primary}>Flat: {item.flat}</AppText>
                        )}
                      </View>
                      <Badge
                        label={formatCurrency(Number(baseAmount) || 0)}
                        tone={isSelected ? "success" : "neutral"}
                        size="sm"
                      />
                    </Pressable>
                  </View>
                );
              }}
              ListEmptyComponent={
                <Card>
                  <EmptyState icon={Search} title="No matches" description="Try a different search." />
                </Card>
              }
            />
          )}
        </View>

        <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button
              label="Preview"
              variant="outline"
              icon={FileText}
              onPress={handlePreview}
              disabled={selectedResidents.size === 0 || !baseAmount || generateMutation.isPending}
              loading={generateMutation.isPending && showPreview}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="Generate Bills"
              icon={Plus}
              onPress={handleGenerate}
              disabled={selectedResidents.size === 0 || !baseAmount || generateMutation.isPending}
              loading={generateMutation.isPending && !showPreview}
            />
          </View>
        </View>
      </Card>

      {showPreview && previewData.length > 0 && (
        <PreviewModal
          visible={showPreview}
          onClose={() => setShowPreview(false)}
          bills={previewData}
          billingPeriod={billingPeriod}
          dueDate={dueDate}
        />
      )}
    </Screen>
  );
}

function PreviewModal({
  visible,
  onClose,
  bills,
  billingPeriod,
  dueDate,
}: {
  visible: boolean;
  onClose: () => void;
  bills: Bill[];
  billingPeriod: string;
  dueDate: string;
}) {
  const { colors, spacing, radius } = useAppTheme();

  if (!visible) return null;

  return (
    <View style={styles.modalOverlay}>
      <View style={[styles.modal, { backgroundColor: colors.card, borderRadius: radius.xl }]}>
        <View style={styles.modalHeader}>
          <AppText variant="label" weight="700">Preview: {bills.length} bill{bills.length > 1 ? "s" : ""}</AppText>
          <IconButton icon={XCircle} onPress={onClose} accessibilityLabel="Close preview" />
        </View>

        <View style={styles.modalBody}>
          <View style={{ gap: spacing.xs, marginBottom: spacing.md }}>
            <AppText variant="micro" color={colors.mutedForeground}>Billing period: {billingPeriod}</AppText>
            <AppText variant="micro" color={colors.mutedForeground}>Due date: {formatDate(dueDate)}</AppText>
          </View>

          <FlatList
            data={bills.slice(0, 10)}
            keyExtractor={(item) => item.billNumber}
            renderItem={({ item }) => (
              <View style={styles.previewRow}>
                <AppText variant="caption" color={colors.mutedForeground}>{item.billNumber}</AppText>
                <AppText variant="bodySmall" weight="600">{formatCurrency(item.principalPaise / 100)}</AppText>
              </View>
            )}
          />

          {bills.length > 10 && (
            <AppText variant="caption" color={colors.mutedForeground} style={{ textAlign: "center", marginTop: spacing.sm }}>
              And {bills.length - 10} more...
            </AppText>
          )}

          <View style={styles.totalRow}>
            <AppText variant="bodySmall" weight="600">Total</AppText>
            <AppText variant="body" weight="700">{formatCurrency(bills.reduce((sum, b) => sum + b.principalPaise, 0) / 100)}</AppText>
          </View>

          <Button label="Close" variant="outline" onPress={onClose} style={{ marginTop: spacing.md }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    maxHeight: "85%",
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalBody: {
    gap: 12,
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.1)",
    marginTop: 8,
  },
});