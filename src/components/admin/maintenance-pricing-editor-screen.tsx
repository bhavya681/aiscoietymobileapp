import { useRouter } from "expo-router";
import {
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useState } from "react";
import {
  AlertTriangle,
  Plus,
  Trash2,
} from "lucide-react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import {
  useCreatePricingPlan,
  usePricingPlan,
  useUpdatePricingPlan,
} from "@/features/maintenance-pricing/queries";
import type {
  AmountMode,
  Occupancy,
  ParkingBandInput,
  PricingRule,
  RentalBasis,
  RentalMode,
  RuleConditions,
  RuleInput,
  VersionInput,
} from "@/api/pricing";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";
import { formatCurrency } from "@/utils/format";

const today = () => new Date().toISOString().slice(0, 10);

type RuleDraft = {
  _id?: string;
  isNew: boolean;
  name: string;
  description: string;
  priority: string;
  enabled: boolean;
  effectiveFrom: string;
  effectiveTo: string;
  flatType: string;
  areaBasis: "auto" | "carpet" | "builtup";
  areaMin: string;
  areaMax: string;
  parkingAvailable: "any" | "yes" | "no";
  parkingSlotsMin: string;
  parkingSlotsMax: string;
  parkingType: string;
  occupancy: string;
  amountMode: AmountMode;
  baseAmount: string;
  perSqftRate: string;
  additionalCharge: string;
  isDefault: boolean;
};

type ParkingDraft = {
  minSlots: string;
  maxSlots: string;
  chargeType: "per_slot" | "fixed";
  charge: string;
  parkingTypes: string;
};

type RentalDraft = {
  enabled: boolean;
  mode: RentalMode;
  percent: string;
  fixed: string;
  basis: RentalBasis;
  effectiveFrom: string;
  effectiveTo: string;
};

type EditorForm = {
  planName: string;
  planDescription: string;
  planEffectiveFrom: string;
  planEffectiveTo: string;
  versionName: string;
  versionDescription: string;
  versionEffectiveFrom: string;
  versionEffectiveTo: string;
  rules: RuleDraft[];
  parking: ParkingDraft[];
  rental: RentalDraft;
  defaultRuleId: string | null;
};

function emptyRule(): RuleDraft {
  return {
    _id: undefined,
    isNew: true,
    name: "",
    description: "",
    priority: "1",
    enabled: true,
    effectiveFrom: today(),
    effectiveTo: "",
    flatType: "any",
    areaBasis: "carpet",
    areaMin: "",
    areaMax: "",
    parkingAvailable: "any",
    parkingSlotsMin: "",
    parkingSlotsMax: "",
    parkingType: "any",
    occupancy: "any",
    amountMode: "fixed",
    baseAmount: "",
    perSqftRate: "",
    additionalCharge: "",
    isDefault: false,
  };
}

function emptyParking(): ParkingDraft {
  return {
    minSlots: "0",
    maxSlots: "",
    chargeType: "per_slot",
    charge: "",
    parkingTypes: "",
  };
}

function emptyRental(): RentalDraft {
  return {
    enabled: false,
    mode: "percentage",
    percent: "0",
    fixed: "0",
    basis: "base",
    effectiveFrom: today(),
    effectiveTo: "",
  };
}

function emptyForm(): EditorForm {
  return {
    planName: "",
    planDescription: "",
    planEffectiveFrom: today(),
    planEffectiveTo: "",
    versionName: "",
    versionDescription: "",
    versionEffectiveFrom: today(),
    versionEffectiveTo: "",
    rules: [],
    parking: [],
    rental: emptyRental(),
    defaultRuleId: null,
  };
}

function rupeesToPaise(value: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

function paiseToRupees(value?: number | null): string {
  if (value == null) return "";
  return String(value / 100);
}

function numberOrNull(value: string): number | null {
  const parsed = Number(value);
  return value.trim() && Number.isFinite(parsed) ? parsed : null;
}

function parseList(value: string): string | string[] | "any" {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "any") return "any";
  return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
}

function parseOccupancy(value: string): Occupancy | Occupancy[] | "any" {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "any") return "any";
  const parts = trimmed
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (parts.length === 1) return parts[0] as Occupancy;
  return parts as Occupancy[];
}

function conditionsFromDraft(rule: RuleDraft): RuleConditions {
  return {
    flatType: parseList(rule.flatType),
    ...(rule.areaBasis !== "auto" ? { areaBasis: rule.areaBasis } : {}),
    areaMin: numberOrNull(rule.areaMin),
    areaMax: numberOrNull(rule.areaMax),
    areaMinExclusive: false,
    areaMaxExclusive: false,
    parkingAvailable:
      rule.parkingAvailable === "yes" ? true : rule.parkingAvailable === "no" ? false : "any",
    parkingSlotsMin: numberOrNull(rule.parkingSlotsMin),
    parkingSlotsMax: numberOrNull(rule.parkingSlotsMax),
    parkingType: parseList(rule.parkingType),
    occupancy: parseOccupancy(rule.occupancy),
    buildingId: null,
    wingId: null,
    custom: [],
  };
}

function ruleFromDraft(rule: RuleDraft): RuleInput {
  return {
    _id: rule.isNew ? undefined : rule._id,
    name: rule.name.trim(),
    description: rule.description.trim() || undefined,
    priority: Number(rule.priority),
    enabled: rule.enabled,
    effectiveFrom: rule.effectiveFrom,
    effectiveTo: rule.effectiveTo || null,
    conditions: conditionsFromDraft(rule),
    amountMode: rule.amountMode,
    baseAmountPaise: rupeesToPaise(rule.baseAmount),
    perSqftRatePaise: rupeesToPaise(rule.perSqftRate),
    additionalChargePaise: rupeesToPaise(rule.additionalCharge),
    isDefault: rule.isDefault,
  };
}

function parkingFromDraft(band: ParkingDraft): ParkingBandInput {
  const parkingTypes = parseList(band.parkingTypes);
  return {
    minSlots: Math.max(0, Math.trunc(numberOrNull(band.minSlots) ?? 0)),
    maxSlots: numberOrNull(band.maxSlots),
    chargePerSlotPaise:
      band.chargeType === "per_slot" ? rupeesToPaise(band.charge) : 0,
    fixedChargePaise:
      band.chargeType === "fixed" ? rupeesToPaise(band.charge) : null,
    parkingTypes: parkingTypes === "any" ? null : (parkingTypes as string[]),
  };
}

function rentalFromDraft(rental: RentalDraft): NonNullable<VersionInput["rentalSurcharge"]> {
  return {
    enabled: rental.enabled,
    mode: rental.mode,
    percent: Number(rental.percent) || 0,
    fixedPaise: rupeesToPaise(rental.fixed),
    basis: rental.basis,
    effectiveFrom: rental.effectiveFrom,
    effectiveTo: rental.effectiveTo || null,
  };
}

function formFromDetail(
  planName: string,
  planDescription: string,
  planEffectiveFrom: string,
  planEffectiveTo: string | null,
  version: {
    _id: string;
    version: number;
    name: string;
    description?: string;
    effectiveFrom: string;
    effectiveTo: string | null;
    rules: PricingRule[];
    parkingCharges: ParkingBandInput[];
    rentalSurcharge: NonNullable<VersionInput["rentalSurcharge"]>;
    defaultRuleId: string | null;
  }
): EditorForm {
  return {
    planName,
    planDescription,
    planEffectiveFrom,
    planEffectiveTo: planEffectiveTo ?? "",
    versionName: version.name || `Version ${version.version}`,
    versionDescription: version.description ?? "",
    versionEffectiveFrom: version.effectiveFrom,
    versionEffectiveTo: version.effectiveTo ?? "",
    rules: version.rules.map((rule) => ({
      _id: rule._id,
      isNew: false,
      name: rule.name,
      description: rule.description ?? "",
      priority: String(rule.priority),
      enabled: rule.enabled,
      effectiveFrom: rule.effectiveFrom,
      effectiveTo: rule.effectiveTo ?? "",
      flatType: Array.isArray(rule.conditions.flatType)
        ? rule.conditions.flatType.join(", ")
        : rule.conditions.flatType === "any"
          ? "any"
          : rule.conditions.flatType ?? "any",
      areaBasis:
        rule.conditions.areaBasis === "carpet" || rule.conditions.areaBasis === "builtup"
          ? rule.conditions.areaBasis
          : "auto",
      areaMin: rule.conditions.areaMin != null ? String(rule.conditions.areaMin) : "",
      areaMax: rule.conditions.areaMax != null ? String(rule.conditions.areaMax) : "",
      parkingAvailable:
        rule.conditions.parkingAvailable === true
          ? "yes"
          : rule.conditions.parkingAvailable === false
            ? "no"
            : "any",
      parkingSlotsMin:
        rule.conditions.parkingSlotsMin != null
          ? String(rule.conditions.parkingSlotsMin)
          : "",
      parkingSlotsMax:
        rule.conditions.parkingSlotsMax != null
          ? String(rule.conditions.parkingSlotsMax)
          : "",
      parkingType: Array.isArray(rule.conditions.parkingType)
        ? rule.conditions.parkingType.join(", ")
        : rule.conditions.parkingType === "any"
          ? "any"
          : rule.conditions.parkingType ?? "any",
      occupancy: Array.isArray(rule.conditions.occupancy)
        ? rule.conditions.occupancy.join(", ")
        : rule.conditions.occupancy === "any"
          ? "any"
          : rule.conditions.occupancy ?? "any",
      amountMode: rule.amountMode,
      baseAmount: paiseToRupees(rule.baseAmountPaise),
      perSqftRate: paiseToRupees(rule.perSqftRatePaise),
      additionalCharge: paiseToRupees(rule.additionalChargePaise),
      isDefault: rule.isDefault,
    })),
    parking: version.parkingCharges.map((band) => ({
      minSlots: String(band.minSlots),
      maxSlots: band.maxSlots != null ? String(band.maxSlots) : "",
      chargeType: band.fixedChargePaise != null ? "fixed" : "per_slot",
      charge: paiseToRupees(
        band.fixedChargePaise != null ? band.fixedChargePaise : band.chargePerSlotPaise
      ),
      parkingTypes: band.parkingTypes?.join(", ") ?? "",
    })),
    rental: {
      enabled: version.rentalSurcharge.enabled,
      mode: version.rentalSurcharge.mode,
      percent: String(version.rentalSurcharge.percent),
      fixed: paiseToRupees(version.rentalSurcharge.fixedPaise),
      basis: version.rentalSurcharge.basis,
      effectiveFrom: version.rentalSurcharge.effectiveFrom,
      effectiveTo: version.rentalSurcharge.effectiveTo ?? "",
    },
    defaultRuleId: version.defaultRuleId,
  };
}

export function MaintenancePricingEditorScreen({
  planId,
  onBack,
}: {
  planId?: string;
  onBack: () => void;
}) {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const query = usePricingPlan(planId);
  const create = useCreatePricingPlan();
  const update = useUpdatePricingPlan();
  const [form, setForm] = useState<EditorForm>(emptyForm);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [ruleEditor, setRuleEditor] = useState<RuleDraft | null>(null);
  const [parkingEditor, setParkingEditor] = useState<ParkingDraft | null>(null);
  const [parkingIndex, setParkingIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const detail = query.data;
  const baseVersion = detail?.draftVersion ?? detail?.activeVersion ?? detail?.currentVersion ?? null;
  const loadedVersionId = baseVersion?._id ?? null;
  const currentLoadedKey = planId && loadedVersionId ? `${planId}:${loadedVersionId}` : null;

  if (planId && detail && baseVersion && currentLoadedKey && loadedKey !== currentLoadedKey) {
    setLoadedKey(currentLoadedKey);
    setForm(
      formFromDetail(
        detail.plan.name,
        detail.plan.description,
        detail.plan.effectiveFrom,
        detail.plan.effectiveTo,
        baseVersion
      )
    );
  }

  const addRule = () => {
    setRuleEditor({ ...emptyRule(), _id: `new-${form.rules.length + 1}`, isDefault: form.rules.length === 0 });
  };

  const duplicateRule = (rule: RuleDraft) => {
    setRuleEditor({
      ...rule,
      _id: `new-${rule._id ?? "copy"}-${form.rules.length + 1}`,
      isNew: true,
      isDefault: false,
      name: `${rule.name || "Area slab"} copy`,
    });
  };

  const saveRule = (rule: RuleDraft) => {
    setForm((current) => {
      const nextRules = current.rules.some((item) => item._id === rule._id)
        ? current.rules.map((item) => (item._id === rule._id ? rule : item))
        : [...current.rules, rule];
      const rules = rule.isDefault
        ? nextRules.map((item) => ({ ...item, isDefault: item._id === rule._id }))
        : nextRules;
      const defaultRuleId = rules.some((item) => item.isDefault)
        ? rules.find((item) => item.isDefault)?._id ?? null
        : current.defaultRuleId;
      return { ...current, rules, defaultRuleId };
    });
    setRuleEditor(null);
  };

  const deleteRule = (id: string) => {
    setForm((current) => {
      const rules = current.rules.filter((rule) => rule._id !== id);
      const defaultRuleId =
        current.defaultRuleId === id ? rules.find((rule) => rule.isDefault)?._id ?? rules[0]?._id ?? null : current.defaultRuleId;
      return { ...current, rules, defaultRuleId };
    });
  };

  const save = () => {
    const validation = validateForm(form);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    const version: VersionInput = {
      name: form.versionName.trim() || "Version",
      description: form.versionDescription.trim() || undefined,
      effectiveFrom: form.versionEffectiveFrom || form.planEffectiveFrom,
      effectiveTo: form.versionEffectiveTo || null,
      rules: form.rules.map(ruleFromDraft),
      parkingCharges: form.parking.map(parkingFromDraft),
      rentalSurcharge: rentalFromDraft(form.rental),
      defaultRuleId: form.defaultRuleId,
    };
    const input = {
      name: form.planName.trim(),
      description: form.planDescription.trim() || undefined,
      effectiveFrom: form.planEffectiveFrom,
      effectiveTo: form.planEffectiveTo || null,
      version,
    };
    if (planId) {
      update.mutate(
        { planId, input },
        {
          onSuccess: () => onBack(),
          onError: (err) => setError(errorMessage(err)),
        }
      );
    } else {
      create.mutate(input, {
        onSuccess: (detail) => router.replace(`/admin/pricing/${detail.plan._id}` as never),
        onError: (err) => setError(errorMessage(err)),
      });
    }
  };

  if (planId && query.isLoading) {
    return (
      <ScrollScreen header={<ScreenHeader showBack title="Pricing plan" onBack={onBack} />}>
        <EmptyState title="Loading plan" description="Preparing the editor." compact />
      </ScrollScreen>
    );
  }

  if (planId && query.isError) {
    return (
      <ScrollScreen header={<ScreenHeader showBack title="Pricing plan" onBack={onBack} />}>
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      </ScrollScreen>
    );
  }

  const busy = create.isPending || update.isPending;

  return (
    <ScrollScreen
      refreshing={query.isRefetching}
      onRefresh={() => query.refetch()}
      header={
        <ScreenHeader
          showBack
          title={planId ? "Edit pricing plan" : "Create pricing plan"}
          eyebrow="Maintenance pricing"
          subtitle={planId ? "Draft changes are saved as a new version." : "Start with a versioned plan."}
          onBack={onBack}
        />
      }
    >
      <View style={{ gap: spacing.md }}>
        {error ? <AppText variant="caption" color={colors.destructive}>{error}</AppText> : null}

        <Card style={{ gap: spacing.sm }}>
          <AppText variant="body" weight="700">Plan details</AppText>
          <TextField label="Plan name" value={form.planName} onChangeText={(value) => setForm({ ...form, planName: value })} placeholder="Monthly maintenance" />
          <TextField label="Description" value={form.planDescription} onChangeText={(value) => setForm({ ...form, planDescription: value })} multiline placeholder="What this plan covers" />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <TextField label="Effective from" value={form.planEffectiveFrom} onChangeText={(value) => setForm({ ...form, planEffectiveFrom: value })} placeholder="YYYY-MM-DD" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="Effective to" value={form.planEffectiveTo} onChangeText={(value) => setForm({ ...form, planEffectiveTo: value })} placeholder="Optional" />
            </View>
          </View>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <AppText variant="body" weight="700">Version</AppText>
          <TextField label="Version name" value={form.versionName} onChangeText={(value) => setForm({ ...form, versionName: value })} placeholder="2027 maintenance" />
          <TextField label="Version description" value={form.versionDescription} onChangeText={(value) => setForm({ ...form, versionDescription: value })} multiline placeholder="Notes for this version" />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <TextField label="Effective from" value={form.versionEffectiveFrom} onChangeText={(value) => setForm({ ...form, versionEffectiveFrom: value })} placeholder="YYYY-MM-DD" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="Effective to" value={form.versionEffectiveTo} onChangeText={(value) => setForm({ ...form, versionEffectiveTo: value })} placeholder="Optional" />
            </View>
          </View>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}>
            <AppText variant="body" weight="700">Rules</AppText>
            <Button label="Add area slab" icon={Plus} size="sm" variant="secondary" onPress={addRule} />
          </View>
          <AppText variant="caption" color={colors.mutedForeground}>
            Add one slab for each BHK/RK + area + parking combination. Duplicate a slab to create the next range quickly.
          </AppText>
          {form.rules.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No rules yet"
              description="Add at least one rule to calculate maintenance."
              compact
            />
          ) : (
            form.rules.map((rule, index) => (
              <RuleDraftRow
                key={rule._id ?? `new-${index}`}
                rule={rule}
                onEdit={() => setRuleEditor(rule)}
                onDuplicate={() => duplicateRule(rule)}
                onDelete={() => rule._id && deleteRule(rule._id)}
              />
            ))
          )}
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}>
            <AppText variant="body" weight="700">Parking bands</AppText>
            <Button label="Add band" icon={Plus} size="sm" variant="secondary" onPress={() => { setParkingIndex(null); setParkingEditor(emptyParking()); }} />
          </View>
          {form.parking.length === 0 ? (
            <AppText variant="caption" color={colors.mutedForeground}>No parking bands.</AppText>
          ) : (
            form.parking.map((band, index) => (
              <ParkingDraftRow
                key={index}
                band={band}
                onEdit={() => { setParkingIndex(index); setParkingEditor(band); }}
                onDelete={() => setForm((current) => ({ ...current, parking: current.parking.filter((_, itemIndex) => itemIndex !== index) }))}
              />
            ))
          )}
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <AppText variant="body" weight="700">Rental surcharge</AppText>
          <SegmentedControl
            options={[
              { key: "no", label: "Off" },
              { key: "on", label: "On" },
            ]}
            value={form.rental.enabled ? "on" : "no"}
            onChange={(value) => setForm({ ...form, rental: { ...form.rental, enabled: value === "on" } })}
          />
          {form.rental.enabled ? (
            <>
              <SegmentedControl
                options={[
                  { key: "percentage", label: "Percentage" },
                  { key: "fixed", label: "Fixed" },
                ]}
                value={form.rental.mode}
                onChange={(value) => setForm({ ...form, rental: { ...form.rental, mode: value } })}
              />
              {form.rental.mode === "percentage" ? (
                <TextField
                  label="Percent"
                  value={form.rental.percent}
                  onChangeText={(value) => setForm({ ...form, rental: { ...form.rental, percent: value } })}
                  keyboardType="number-pad"
                  placeholder="10"
                />
              ) : (
                <TextField
                  label="Fixed amount (₹)"
                  value={form.rental.fixed}
                  onChangeText={(value) => setForm({ ...form, rental: { ...form.rental, fixed: value } })}
                  keyboardType="decimal-pad"
                  placeholder="250"
                />
              )}
              <SegmentedControl
                options={[
                  { key: "base", label: "Base" },
                  { key: "area", label: "Area" },
                  { key: "parking", label: "Parking" },
                  { key: "total", label: "Total" },
                ]}
                value={form.rental.basis}
                onChange={(value) => setForm({ ...form, rental: { ...form.rental, basis: value } })}
              />
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <TextField label="Effective from" value={form.rental.effectiveFrom} onChangeText={(value) => setForm({ ...form, rental: { ...form.rental, effectiveFrom: value } })} placeholder="YYYY-MM-DD" />
                </View>
                <View style={{ flex: 1 }}>
                  <TextField label="Effective to" value={form.rental.effectiveTo} onChangeText={(value) => setForm({ ...form, rental: { ...form.rental, effectiveTo: value } })} placeholder="Optional" />
                </View>
              </View>
            </>
          ) : null}
        </Card>

        <View style={{ gap: spacing.sm }}>
          <Button
            label={planId ? "Save changes" : "Create plan"}
            loading={busy}
            onPress={save}
          />
          <Button label="Cancel" variant="ghost" onPress={onBack} disabled={busy} />
        </View>
        <AppText variant="caption" color={colors.mutedForeground} align="center">
          Saving creates or updates a draft version. Activate it from the plan detail screen to apply it.
        </AppText>
      </View>

      {ruleEditor ? (
        <RuleEditorSheet
          key={ruleEditor._id ?? "new-rule"}
          visible
          initial={ruleEditor}
          onClose={() => setRuleEditor(null)}
          onSave={saveRule}
          onDelete={(id) => deleteRule(id)}
        />
      ) : null}
      {parkingEditor ? (
        <ParkingEditorSheet
          key={parkingIndex == null ? "new-parking" : `edit-parking-${parkingIndex}`}
          visible
          initial={parkingEditor}
          onClose={() => {
            setParkingEditor(null);
            setParkingIndex(null);
          }}
          onSave={(band) => {
            setForm((current) => ({
              ...current,
              parking:
                parkingIndex == null
                  ? [...current.parking, band]
                  : current.parking.map((item, index) => (index === parkingIndex ? band : item)),
            }));
            setParkingEditor(null);
            setParkingIndex(null);
          }}
        />
      ) : null}
    </ScrollScreen>
  );
}

function RuleDraftRow({
  rule,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  rule: RuleDraft;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 4 }}>
      <AppText variant="bodySmall" weight="600">
        {rule.name || "Untitled rule"} · P{rule.priority || "0"}
      </AppText>
      <AppText variant="caption" color={colors.mutedForeground}>
        {rule.flatType !== "any" ? `Type: ${rule.flatType}` : "All types"}
        {rule.areaMin || rule.areaMax ? ` · ${rule.areaBasis === "builtup" ? "Built-up" : rule.areaBasis === "carpet" ? "Carpet" : "Stored"} area` : ""}
        {rule.areaMin || rule.areaMax ? ` · Area ${rule.areaMin || "0"}–${rule.areaMax || "∞"}` : ""}
        {rule.occupancy !== "any" ? ` · ${rule.occupancy}` : ""}
      </AppText>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Badge label={rule.amountMode === "per_sqft" ? "Per sq ft" : "Fixed"} tone="info" />
        {rule.isDefault ? <Badge label="Default" tone="success" /> : null}
        {rule.enabled ? null : <Badge label="Disabled" tone="neutral" />}
        <View style={{ flexDirection: "row", marginLeft: "auto" }}>
          <Button label="Edit" size="sm" variant="ghost" onPress={onEdit} />
          <Button label="Duplicate" size="sm" variant="ghost" onPress={onDuplicate} />
          <Button label="Delete" size="sm" variant="ghost" onPress={onDelete} />
        </View>
      </View>
    </View>
  );
}

function ParkingDraftRow({
  band,
  onEdit,
  onDelete,
}: {
  band: ParkingDraft;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 4 }}>
      <AppText variant="bodySmall" weight="600">
        {band.minSlots}–{band.maxSlots || "∞"} slots ·{" "}
        {formatCurrency(Number(band.charge) || 0)} {band.chargeType === "fixed" ? "fixed" : "/slot"}
      </AppText>
      <AppText variant="caption" color={colors.mutedForeground}>
        {band.parkingTypes || "All types"}
      </AppText>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Button label="Edit" size="sm" variant="ghost" onPress={onEdit} />
        <Button label="Delete" size="sm" variant="ghost" onPress={onDelete} />
      </View>
    </View>
  );
}

function RuleEditorSheet({
  visible,
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  initial: RuleDraft;
  onClose: () => void;
  onSave: (rule: RuleDraft) => void;
  onDelete: (id: string) => void;
}) {
  const { colors, spacing } = useAppTheme();
  const [rule, setRule] = useState<RuleDraft>(initial);

  const update = (patch: Partial<RuleDraft>) => setRule((current) => ({ ...current, ...patch }));

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={initial.isNew ? "Add rule" : "Edit rule"}
      description="Conditions and amounts for this rule."
      footer={
        <>
          <Button label="Save rule" onPress={() => onSave(rule)} />
          <Button label="Cancel" variant="ghost" onPress={onClose} />
        </>
      }
    >
      <TextField label="Rule name" value={rule.name} onChangeText={(value) => update({ name: value })} placeholder="Base maintenance" />
      <TextField label="Description" value={rule.description} onChangeText={(value) => update({ description: value })} multiline placeholder="Optional" />
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField label="Priority" value={rule.priority} onChangeText={(value) => update({ priority: value })} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <SegmentedControl
            options={[
              { key: "on", label: "Enabled" },
              { key: "off", label: "Disabled" },
            ]}
            value={rule.enabled ? "on" : "off"}
            onChange={(value) => update({ enabled: value === "on" })}
          />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField label="Effective from" value={rule.effectiveFrom} onChangeText={(value) => update({ effectiveFrom: value })} placeholder="YYYY-MM-DD" />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Effective to" value={rule.effectiveTo} onChangeText={(value) => update({ effectiveTo: value })} placeholder="Optional" />
        </View>
      </View>

      <SegmentedControl
        options={[
          { key: "fixed", label: "Fixed" },
          { key: "per_sqft", label: "Per sq ft" },
        ]}
        value={rule.amountMode}
        onChange={(value) => update({ amountMode: value })}
      />
      <TextField
        label={rule.amountMode === "per_sqft" ? "Rate per sq ft (₹)" : "Monthly amount (₹)"}
        value={rule.amountMode === "per_sqft" ? rule.perSqftRate : rule.baseAmount}
        onChangeText={(value) =>
          update(
            rule.amountMode === "per_sqft"
              ? { perSqftRate: value }
              : { baseAmount: value }
          )
        }
        keyboardType="decimal-pad"
        placeholder="2500"
      />
      <TextField
        label="Additional charge (₹)"
        value={rule.additionalCharge}
        onChangeText={(value) => update({ additionalCharge: value })}
        keyboardType="decimal-pad"
        placeholder="0"
      />

      <AppText variant="label" weight="600">Conditions</AppText>
      <TextField label="Flat types (comma separated, or any)" value={rule.flatType} onChangeText={(value) => update({ flatType: value })} placeholder="2 BHK, 3 BHK" />
      <SegmentedControl
        options={[
          { key: "carpet", label: "Carpet area" },
          { key: "builtup", label: "Built-up area" },
          { key: "auto", label: "Stored/default" },
        ]}
        value={rule.areaBasis}
        onChange={(value) => update({ areaBasis: value })}
      />
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField label="Area min (sq ft)" value={rule.areaMin} onChangeText={(value) => update({ areaMin: value })} keyboardType="decimal-pad" placeholder="0" />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Area max (sq ft)" value={rule.areaMax} onChangeText={(value) => update({ areaMax: value })} keyboardType="decimal-pad" placeholder="∞" />
        </View>
      </View>
      <SegmentedControl
        options={[
          { key: "any", label: "Any" },
          { key: "yes", label: "Parking" },
          { key: "no", label: "No parking" },
        ]}
        value={rule.parkingAvailable}
        onChange={(value) => update({ parkingAvailable: value })}
      />
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField label="Parking slots min" value={rule.parkingSlotsMin} onChangeText={(value) => update({ parkingSlotsMin: value })} keyboardType="number-pad" placeholder="0" />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Parking slots max" value={rule.parkingSlotsMax} onChangeText={(value) => update({ parkingSlotsMax: value })} keyboardType="number-pad" placeholder="∞" />
        </View>
      </View>
      <TextField label="Parking types (comma separated, or any)" value={rule.parkingType} onChangeText={(value) => update({ parkingType: value })} placeholder="open, covered" />
      <ChipOptions
        options={[
          { key: "any", label: "Any" },
          { key: "owner_occupied", label: "Owner" },
          { key: "rented", label: "Rented" },
          { key: "vacant", label: "Vacant" },
          { key: "unknown", label: "Unknown" },
        ]}
        value={rule.occupancy}
        onChange={(value) => update({ occupancy: value })}
      />

      <ChipOptions
        options={[
          { key: "no", label: "Not default" },
          { key: "yes", label: "Default" },
        ]}
        value={rule.isDefault ? "yes" : "no"}
        onChange={(value) => update({ isDefault: value === "yes" })}
      />

      {initial._id ? (
        <Button
          label="Delete rule"
          variant="destructive"
          icon={Trash2}
          onPress={() => initial._id && onDelete(initial._id)}
        />
      ) : null}
      <AppText variant="caption" color={colors.mutedForeground}>
        Rules are ordered by priority. Lower priority numbers are evaluated first.
      </AppText>
    </Sheet>
  );
}

function ParkingEditorSheet({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: ParkingDraft;
  onClose: () => void;
  onSave: (band: ParkingDraft) => void;
}) {
  const { colors } = useAppTheme();
  const [band, setBand] = useState<ParkingDraft>(initial);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Parking band"
      description="Define how parking charges apply by slot count."
      footer={
        <>
          <Button label="Save band" onPress={() => onSave(band)} />
          <Button label="Cancel" variant="ghost" onPress={onClose} />
        </>
      }
    >
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <TextField label="Min slots" value={band.minSlots} onChangeText={(value) => setBand({ ...band, minSlots: value })} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Max slots" value={band.maxSlots} onChangeText={(value) => setBand({ ...band, maxSlots: value })} keyboardType="number-pad" placeholder="∞" />
        </View>
      </View>
      <SegmentedControl
        options={[
          { key: "per_slot", label: "Per slot" },
          { key: "fixed", label: "Fixed" },
        ]}
        value={band.chargeType}
        onChange={(value) => setBand({ ...band, chargeType: value })}
      />
      <TextField
        label={band.chargeType === "fixed" ? "Fixed charge (₹)" : "Charge per slot (₹)"}
        value={band.charge}
        onChangeText={(value) => setBand({ ...band, charge: value })}
        keyboardType="decimal-pad"
        placeholder="100"
      />
      <TextField label="Parking types (comma separated, or empty for all)" value={band.parkingTypes} onChangeText={(value) => setBand({ ...band, parkingTypes: value })} placeholder="open, covered" />
      <AppText variant="caption" color={colors.mutedForeground}>
        A fixed charge applies to the whole band. A per-slot charge multiplies by the number of slots.
      </AppText>
    </Sheet>
  );
}

function ChipOptions<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: string;
  onChange: (value: T) => void;
}) {
  const { colors, radius, spacing } = useAppTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.key)}
            style={{
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs,
              borderRadius: radius.pill,
              backgroundColor: active ? colors.primarySoft : colors.muted,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: active ? colors.primary : colors.border,
            }}
          >
            <AppText variant="caption" weight={active ? "600" : "500"} color={active ? colors.primary : colors.mutedForeground}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function validateForm(form: EditorForm): string | null {
  if (!form.planName.trim()) return "Plan name is required.";
  if (!form.planEffectiveFrom) return "Plan effective from date is required.";
  if (form.planEffectiveTo && form.planEffectiveTo < form.planEffectiveFrom) {
    return "Plan effective to must be on or after effective from.";
  }
  if (!form.versionEffectiveFrom) return "Version effective from date is required.";
  if (form.versionEffectiveTo && form.versionEffectiveTo < form.versionEffectiveFrom) {
    return "Version effective to must be on or after effective from.";
  }
  if (form.rules.length === 0) return "Add at least one rule.";
  if (form.rules.some((rule) => !rule.name.trim())) return "Every rule needs a name.";
  if (form.rules.some((rule) => !rule.effectiveFrom)) return "Every rule needs an effective from date.";
  if (form.rules.some((rule) => rule.effectiveTo && rule.effectiveTo < rule.effectiveFrom)) {
    return "Rule effective to must be on or after effective from.";
  }
  if (form.rules.some((rule) => !Number.isFinite(Number(rule.priority)) || Number(rule.priority) < 0)) {
    return "Rule priorities must be non-negative numbers.";
  }
  if (form.rules.some((rule) => rule.amountMode === "fixed" && !rule.baseAmount.trim())) {
    return "Fixed rules need a monthly amount.";
  }
  if (form.rules.some((rule) => rule.amountMode === "per_sqft" && !rule.perSqftRate.trim())) {
    return "Per sq ft rules need a rate.";
  }
  if (form.parking.some((band) => numberOrNull(band.minSlots) == null || numberOrNull(band.minSlots)! < 0)) {
    return "Parking bands need a valid minimum slot count.";
  }
  if (form.parking.some((band) => band.maxSlots && (numberOrNull(band.maxSlots) == null || numberOrNull(band.maxSlots)! < numberOrNull(band.minSlots)!))) {
    return "Parking max slots must be greater than or equal to min slots.";
  }
  if (form.rental.enabled && form.rental.mode === "percentage" && (Number(form.rental.percent) < 0 || Number(form.rental.percent) > 100)) {
    return "Rental percentage must be between 0 and 100.";
  }
  return null;
}
