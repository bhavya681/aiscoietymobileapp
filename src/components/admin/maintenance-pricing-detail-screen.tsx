import { useRouter } from "expo-router";
import { Alert, StyleSheet, View } from "react-native";
import { useMemo, useState } from "react";
import { CheckCircle2, Pencil, Play, Trash2 } from "lucide-react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SkeletonList } from "@/components/common/skeleton";
import {
  useActivatePricingPlan,
  useDeletePricingPlan,
  useDeactivatePricingPlan,
  useMatchedFlats,
  usePreviewPricingPlan,
  usePricingPlan,
} from "@/features/maintenance-pricing/queries";
import type { MatchedFlatsResponse, PricingPreview, PricingRule, VersionMeta } from "@/api/pricing";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { StatusTone } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, titleCase } from "@/utils/format";

const OCCUPANCY_LABEL: Record<string, string> = {
  owner_occupied: "Owner occupied",
  rented: "Rented",
  vacant: "Vacant",
  unknown: "Unknown",
};

function statusTone(status: string): StatusTone {
  if (status === "active") return "success";
  if (status === "draft") return "warning";
  if (status === "inactive") return "neutral";
  return "info";
}

function ruleAmount(rule: PricingRule): string {
  if (rule.amountMode === "per_sqft") {
    return `${formatCurrency(rule.perSqftRatePaise / 100)}/sq ft`;
  }
  return `${formatCurrency(rule.baseAmountPaise / 100)}/month`;
}

function conditionSummary(conditions: PricingRule["conditions"]): string {
  const parts: string[] = [];
  if (conditions.flatType && conditions.flatType !== "any") {
    const value = Array.isArray(conditions.flatType) ? conditions.flatType.join(", ") : conditions.flatType;
    parts.push(`Type: ${value}`);
  }
  if (conditions.areaMin != null || conditions.areaMax != null) {
    const min = conditions.areaMin != null ? `${conditions.areaMin} sq ft` : "any";
    const max = conditions.areaMax != null ? `${conditions.areaMax} sq ft` : "any";
    const basis = conditions.areaBasis === "builtup" ? "Built-up" : conditions.areaBasis === "carpet" ? "Carpet" : "Stored/default";
    parts.push(`${basis} area: ${min} – ${max}`);
  }
  if (conditions.parkingAvailable && conditions.parkingAvailable !== "any") {
    parts.push(`Parking: ${conditions.parkingAvailable ? "required" : "not required"}`);
  }
  if (conditions.parkingSlotsMin != null || conditions.parkingSlotsMax != null) {
    const min = conditions.parkingSlotsMin ?? 0;
    const max = conditions.parkingSlotsMax ?? "∞";
    parts.push(`Slots: ${min}–${max}`);
  }
  if (conditions.parkingType && conditions.parkingType !== "any") {
    const value = Array.isArray(conditions.parkingType) ? conditions.parkingType.join(", ") : conditions.parkingType;
    parts.push(`Parking type: ${value}`);
  }
  if (conditions.occupancy && conditions.occupancy !== "any") {
    const value = Array.isArray(conditions.occupancy)
      ? conditions.occupancy.map((item) => OCCUPANCY_LABEL[item] ?? item).join(", ")
      : OCCUPANCY_LABEL[conditions.occupancy] ?? conditions.occupancy;
    parts.push(`Occupancy: ${value}`);
  }
  return parts.length ? parts.join(" · ") : "All flats";
}

export function MaintenancePricingDetailScreen({ planId, onBack }: { planId: string; onBack: () => void }) {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const query = usePricingPlan(planId);
  const previewMutation = usePreviewPricingPlan();
  const activate = useActivatePricingPlan();
  const deactivate = useDeactivatePricingPlan();
  const remove = useDeletePricingPlan();
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [previewVersionId, setPreviewVersionId] = useState<string | undefined>(undefined);
  const [preview, setPreview] = useState<PricingPreview | null>(null);

  const detail = query.data;
  const plan = detail?.plan;
  const current = detail?.currentVersion ?? null;
  const draft = detail?.draftVersion ?? null;
  const active = detail?.activeVersion ?? null;
  const activePreviewVersionId =
    previewVersionId ?? draft?._id ?? active?._id ?? current?._id;
  const matchedQuery = useMatchedFlats(planId, {
    versionId: activePreviewVersionId,
    ruleId: selectedRuleId ?? undefined,
    enabled: Boolean(selectedRuleId) && Boolean(activePreviewVersionId),
  });

  const rules = useMemo(
    () => [...(current?.rules ?? [])].sort((a, b) => a.priority - b.priority),
    [current?.rules]
  );

  const runPreview = (versionId?: string) => {
    const target = versionId ?? activePreviewVersionId;
    if (!target || previewMutation.isPending) return;
    setPreviewVersionId(target);
    previewMutation.mutate(
      { planId, input: { versionId: target, includeFlats: true } },
      {
        onSuccess: (result) => {
          setPreview(result.preview);
          if (result.version?._id) setPreviewVersionId(result.version._id);
          setSelectedRuleId(null);
        },
        onError: (error) => Alert.alert("Preview failed", errorMessage(error)),
      }
    );
  };

  const activateDraft = () => {
    if (!draft) return;
    Alert.alert("Activate draft?", `Version ${draft.version} will become the active pricing version.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Activate",
        onPress: () =>
          activate.mutate(
            { planId, versionId: draft._id },
            {
              onSuccess: () => Alert.alert("Plan activated", "Bills will use this version from its effective date."),
              onError: (error) => Alert.alert("Could not activate", errorMessage(error)),
            }
          ),
      },
    ]);
  };

  const deactivatePlan = () => {
    Alert.alert("Deactivate plan?", "Active pricing will stop and no new bills will use this plan.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Deactivate",
        style: "destructive",
        onPress: () =>
          deactivate.mutate(planId, {
            onSuccess: () => Alert.alert("Plan deactivated", "The plan is now inactive."),
            onError: (error) => Alert.alert("Could not deactivate", errorMessage(error)),
          }),
      },
    ]);
  };

  const deletePlan = () => {
    Alert.alert("Delete plan?", "This removes the pricing plan and its versions. This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          remove.mutate(planId, {
            onSuccess: () => router.replace("/admin/pricing" as never),
            onError: (error) => Alert.alert("Could not delete", errorMessage(error)),
          }),
      },
    ]);
  };

  if (query.isLoading) {
    return (
      <ScrollScreen header={<ScreenHeader showBack title="Pricing plan" onBack={onBack} />}>
        <SkeletonList count={5} height={100} />
      </ScrollScreen>
    );
  }

  if (query.isError || !plan) {
    return (
      <ScrollScreen header={<ScreenHeader showBack title="Pricing plan" onBack={onBack} />}>
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen
      refreshing={query.isRefetching}
      onRefresh={() => query.refetch()}
      header={
        <ScreenHeader
          showBack
          title={plan.name}
          eyebrow="Maintenance pricing"
          subtitle={`Version ${current?.version ?? plan.currentVersionNumber} · ${titleCase(plan.status)}`}
          onBack={onBack}
          right={
            <Button
              label="Edit"
              icon={Pencil}
              size="sm"
onPress={() => router.push(`/admin/pricing/${plan._id}/edit` as never)}
            />
          }
        />
      }
    >
      <View style={{ gap: spacing.md }}>
        <Card tone="primary" style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm }}>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="body" weight="700">
                {plan.description || "No description"}
              </AppText>
              <AppText variant="caption" color={colors.mutedForeground}>
                Effective {formatDate(plan.effectiveFrom)}
                {plan.effectiveTo ? ` → ${formatDate(plan.effectiveTo)}` : " → ongoing"}
              </AppText>
            </View>
            <Badge label={titleCase(plan.status)} tone={statusTone(plan.status)} />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
            <Badge label={`Current v${current?.version ?? plan.currentVersionNumber}`} tone="neutral" />
            {draft ? <Badge label={`Draft v${draft.version}`} tone="warning" /> : null}
            {active ? <Badge label={`Active v${active.version}`} tone="success" /> : null}
          </View>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <AppText variant="body" weight="700">Versions</AppText>
          {detail.versions.length === 0 ? (
            <AppText variant="caption" color={colors.mutedForeground}>No versions yet.</AppText>
          ) : (
            detail.versions.map((version) => (
              <VersionRow
                key={version._id}
                version={version}
                current={current?._id === version._id}
                draft={draft?._id === version._id}
                onPreview={() => runPreview(version._id)}
              />
            ))
          )}
          <Button
            label="Preview current version"
            icon={Play}
            variant="secondary"
            onPress={() => runPreview()}
            loading={previewMutation.isPending}
          />
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <AppText variant="body" weight="700">Rules</AppText>
          {rules.length === 0 ? (
            <AppText variant="caption" color={colors.mutedForeground}>No rules in this version.</AppText>
          ) : (
            rules.map((rule) => (
              <RuleRow
                key={rule._id}
                rule={rule}
                selected={selectedRuleId === rule._id}
                onSelect={() => setSelectedRuleId(rule._id)}
              />
            ))
          )}
        </Card>

        {current ? (
          <Card style={{ gap: spacing.sm }}>
            <AppText variant="body" weight="700">Parking bands</AppText>
            {current.parkingCharges.length === 0 ? (
              <AppText variant="caption" color={colors.mutedForeground}>No parking bands.</AppText>
            ) : (
              current.parkingCharges.map((band, index) => (
                <AppText key={`${band._id ?? index}`} variant="bodySmall">
                  {band.minSlots}–{band.maxSlots ?? "∞"} slots:{" "}
                  {band.fixedChargePaise != null
                    ? `${formatCurrency(band.fixedChargePaise / 100)} fixed`
                    : `${formatCurrency(band.chargePerSlotPaise / 100)}/slot`}
                  {band.parkingTypes?.length ? ` · ${band.parkingTypes.join(", ")}` : ""}
                </AppText>
              ))
            )}
          </Card>
        ) : null}

        {current ? (
          <Card style={{ gap: spacing.sm }}>
            <AppText variant="body" weight="700">Rental surcharge</AppText>
            {current.rentalSurcharge.enabled ? (
              <>
                <AppText variant="bodySmall">
                  {current.rentalSurcharge.mode === "percentage"
                    ? `${current.rentalSurcharge.percent}% of ${titleCase(current.rentalSurcharge.basis)}`
                    : `${formatCurrency(current.rentalSurcharge.fixedPaise / 100)} fixed`}
                </AppText>
                <AppText variant="caption" color={colors.mutedForeground}>
                  Effective {formatDate(current.rentalSurcharge.effectiveFrom)}
                  {current.rentalSurcharge.effectiveTo ? ` → ${formatDate(current.rentalSurcharge.effectiveTo)}` : " → ongoing"}
                </AppText>
              </>
            ) : (
              <AppText variant="caption" color={colors.mutedForeground}>No rental surcharge.</AppText>
            )}
          </Card>
        ) : null}

        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="body" weight="700">Preview calculation</AppText>
              <AppText variant="caption" color={colors.mutedForeground}>
                Match every flat against the selected version.
              </AppText>
            </View>
            <Button
              label="Preview"
              icon={Play}
              size="sm"
              loading={previewMutation.isPending}
              onPress={() => runPreview()}
            />
          </View>
          {previewMutation.isError ? <AppText variant="caption" color={colors.destructive}>{errorMessage(previewMutation.error)}</AppText> : null}
          {preview ? <PreviewResult preview={preview} /> : null}
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="body" weight="700">Matched flats by rule</AppText>
              <AppText variant="caption" color={colors.mutedForeground}>
                Select a rule to see exactly which flats it matched.
              </AppText>
            </View>
            <Badge label={rules.length ? `${rules.length} rules` : "No rules"} tone="info" />
          </View>
          {rules.length === 0 ? (
            <AppText variant="caption" color={colors.mutedForeground}>Add rules before inspecting matches.</AppText>
          ) : (
            <View style={{ gap: spacing.xs }}>
              {rules.map((rule) => (
                <Button
                  key={rule._id}
                  label={`${rule.name} · ${ruleAmount(rule)}`}
                  variant="outline"
                  size="sm"
                  onPress={() => setSelectedRuleId(rule._id)}
                />
              ))}
            </View>
          )}
          {selectedRuleId ? (
            matchedQuery.isLoading ? (
              <SkeletonList count={4} height={64} />
            ) : matchedQuery.isError ? (
              <AppText variant="caption" color={colors.destructive}>{errorMessage(matchedQuery.error)}</AppText>
            ) : matchedQuery.data ? (
              <MatchedFlatsList data={matchedQuery.data} />
            ) : null
          ) : null}
        </Card>

        {draft ? (
          <Button
            label={`Activate draft v${draft.version}`}
            icon={CheckCircle2}
            onPress={activateDraft}
          />
        ) : null}
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Button
            label="Edit plan"
            icon={Pencil}
            style={{ flex: 1 }}
            onPress={() => router.push(`/admin/pricing/${plan._id}/edit` as never)}
          />
          <Button
            label="Deactivate"
            variant="destructive"
            style={{ flex: 1 }}
            onPress={deactivatePlan}
          />
        </View>
        <Button
          label="Delete plan"
          variant="outline"
          icon={Trash2}
          onPress={deletePlan}
          disabled={remove.isPending}
        />
        <AppText variant="caption" color={colors.mutedForeground} align="center">
          Draft versions are not applied until activated. Check the effective date before relying on a preview.
        </AppText>
      </View>
    </ScrollScreen>
  );
}

function VersionRow({
  version,
  current,
  draft,
  onPreview,
}: {
  version: VersionMeta;
  current: boolean;
  draft: boolean;
  onPreview: () => void;
}) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.xs, paddingVertical: spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodySmall" weight="600">
            Version {version.version}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {formatDate(version.effectiveFrom)}
            {version.effectiveTo ? ` → ${formatDate(version.effectiveTo)}` : " → ongoing"}
          </AppText>
        </View>
        <View style={{ flexDirection: "row", gap: spacing.xs, alignItems: "center" }}>
          {draft ? <Badge label="Draft" tone="warning" /> : null}
          {current ? <Badge label="Current" tone="success" /> : null}
          <Badge label={titleCase(version.status)} tone={statusTone(version.status)} />
        </View>
      </View>
      <AppText variant="caption" color={colors.mutedForeground}>
        {version.ruleCount} rules · {version.parkingBandCount} parking bands
      </AppText>
      <Button label="Use for preview" size="sm" variant="ghost" onPress={onPreview} />
    </View>
  );
}

function RuleRow({
  rule,
  selected,
  onSelect,
}: {
  rule: PricingRule;
  selected: boolean;
  onSelect: () => void;
}) {
  const { colors, spacing } = useAppTheme();
  return (
    <Card
      onPress={onSelect}
      style={{
        gap: spacing.xs,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primarySoft : colors.card,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodySmall" weight="600">
            {rule.name}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground}>
            {conditionSummary(rule.conditions)}
          </AppText>
        </View>
        <Badge label={`P${rule.priority}`} tone="neutral" />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, alignItems: "center" }}>
        <AppText variant="bodySmall" weight="600">{ruleAmount(rule)}</AppText>
        {rule.isDefault ? <Badge label="Default" tone="success" /> : null}
        {rule.enabled ? null : <Badge label="Disabled" tone="neutral" />}
      </View>
    </Card>
  );
}

function PreviewResult({ preview }: { preview: PricingPreview }) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        <PreviewMetric label="Matched" value={String(preview.matchedFlats)} />
        <PreviewMetric label="Multiple" value={String(preview.multipleMatchFlats)} />
        <PreviewMetric label="Default" value={String(preview.defaultFlats)} />
        <PreviewMetric label="No match" value={String(preview.noMatchFlats)} />
        <PreviewMetric label="Collection" value={formatCurrency(preview.estimatedMonthlyCollectionPaise / 100)} wide />
      </View>
      {(preview.warnings ?? []).map((warning) => (
        <AppText key={warning} variant="caption" color={colors.warning}>
          {warning}
        </AppText>
      ))}
      {(preview.overlapPairs ?? []).map((pair) => (
        <AppText key={`${pair.ruleA}-${pair.ruleB}`} variant="caption" color={colors.warning}>
          {pair.ruleA} × {pair.ruleB}: {pair.reason}
        </AppText>
      ))}
      <AppText variant="label" weight="600">By rule</AppText>
      {(preview.byRule ?? []).map((group) => (
        <View key={group.key} style={{ gap: 2 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
            <AppText variant="bodySmall" numberOfLines={2}>
              {group.label}
            </AppText>
            <AppText variant="bodySmall" weight="600">
              {formatCurrency(group.totalPaise / 100)}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.mutedForeground}>
            {group.count} flats · {group.matchedCount} matched · {group.noMatchCount} no match
          </AppText>
        </View>
      ))}
      {preview.sampleBills?.length ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="label" weight="600">Sample bills</AppText>
          {preview.sampleBills.slice(0, 5).map((bill, index) => (
            <Card key={`${bill.flat.flatId ?? bill.flat.flatNumber}-${index}`} style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
                <AppText variant="bodySmall" weight="600">
                  {bill.flat.flatNumber} · {bill.flat.bhkType}
                </AppText>
                <AppText variant="bodySmall" weight="700">
                  {formatCurrency(bill.calculation.totalPaise / 100)}
                </AppText>
              </View>
              <AppText variant="caption" color={colors.mutedForeground}>
                {bill.ruleName} · {bill.calculation.status}
              </AppText>
              <AppText variant="caption">
                Base {formatCurrency(bill.calculation.baseMaintenancePaise / 100)} · Area{" "}
                {formatCurrency(bill.calculation.areaChargePaise / 100)} · Parking{" "}
                {formatCurrency(bill.calculation.parkingChargePaise / 100)} · Rental{" "}
                {formatCurrency(bill.calculation.rentalSurchargePaise / 100)}
              </AppText>
            </Card>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function PreviewMetric({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  const { colors, spacing } = useAppTheme();
  return (
    <View
      style={{
        flex: wide ? 1 : 0,
        minWidth: wide ? "100%" : 96,
        gap: 2,
        padding: spacing.sm,
        borderRadius: 12,
        backgroundColor: colors.muted,
      }}
    >
      <AppText variant="caption" color={colors.mutedForeground}>
        {label}
      </AppText>
      <AppText variant="bodySmall" weight="700">
        {value}
      </AppText>
    </View>
  );
}

function MatchedFlatsList({ data }: { data: MatchedFlatsResponse }) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      {data.summary ? (
        <AppText variant="caption" color={colors.mutedForeground}>
          {data.summary.totalFlats} flats · {data.summary.matchedFlats} matched · {data.summary.noMatchFlats} no match
        </AppText>
      ) : null}
      {data.flats.slice(0, 100).map((entry, index) => (
        <Card key={`${entry.flat.flatId ?? entry.flat.flatNumber}-${index}`} style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
            <AppText variant="bodySmall" weight="600">
              {entry.flat.flatNumber} · {entry.flat.bhkType}
            </AppText>
            <AppText variant="bodySmall" weight="700">
              {formatCurrency(entry.calculation.totalPaise / 100)}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.mutedForeground}>
            {entry.calculation.appliedRuleName ?? "No matching rule"} · {entry.calculation.status}
          </AppText>
          {entry.calculation.warnings.length > 0 ? (
            <AppText variant="caption" color={colors.warning}>
              {entry.calculation.warnings.join(" · ")}
            </AppText>
          ) : null}
        </Card>
      ))}
      {data.flats.length > 100 ? (
        <AppText variant="caption" color={colors.mutedForeground}>
          Showing the first 100 of {data.flats.length} flats.
        </AppText>
      ) : null}
    </View>
  );
}
