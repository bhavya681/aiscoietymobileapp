import { api } from "@/api/client";
import type { ApiEnvelope } from "@/types/api";

export type PlanStatus = "draft" | "active" | "inactive";
export type VersionStatus = "draft" | "active" | "superseded" | "inactive";
export type AmountMode = "fixed" | "per_sqft";
export type PricingAreaBasis = "carpet" | "builtup";
export type RentalMode = "percentage" | "fixed";
export type RentalBasis =
  | "base"
  | "area"
  | "parking"
  | "other"
  | "base_and_area"
  | "base_and_parking"
  | "base_and_other"
  | "total";
export type ParkingType = "open" | "covered" | "stilt" | "basement" | "secured" | "other";
export type Occupancy = "owner_occupied" | "rented" | "vacant" | "unknown";
export type MatchStatus = "matched" | "default" | "multiple" | "no_match";

export const PARKING_TYPES: ParkingType[] = ["open", "covered", "stilt", "basement", "secured", "other"];
export const OCCUPANCIES: Occupancy[] = ["owner_occupied", "rented", "vacant", "unknown"];
export const RENTAL_BASES: RentalBasis[] = [
  "base",
  "area",
  "parking",
  "other",
  "base_and_area",
  "base_and_parking",
  "base_and_other",
  "total",
];

export type RuleConditions = {
  flatType?: string | string[] | "any" | null;
  areaBasis?: PricingAreaBasis | null;
  areaMin?: number | null;
  areaMax?: number | null;
  areaMinExclusive?: boolean;
  areaMaxExclusive?: boolean;
  parkingAvailable?: boolean | "any" | null;
  parkingSlotsMin?: number | null;
  parkingSlotsMax?: number | null;
  parkingType?: string | string[] | "any" | null;
  occupancy?: Occupancy | Occupancy[] | "any" | null;
  buildingId?: string | null;
  wingId?: string | null;
  custom?: { field: string; operator: string; value: unknown }[];
};

export type PricingRule = {
  _id: string;
  name: string;
  description?: string;
  priority: number;
  enabled: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  conditions: RuleConditions;
  amountMode: AmountMode;
  baseAmountPaise: number;
  perSqftRatePaise: number;
  additionalChargePaise: number;
  isDefault: boolean;
};

export type ParkingBand = {
  _id?: string;
  minSlots: number;
  maxSlots: number | null;
  chargePerSlotPaise: number;
  fixedChargePaise: number | null;
  parkingTypes: string[] | null;
};

export type RentalSurcharge = {
  enabled: boolean;
  mode: RentalMode;
  percent: number;
  fixedPaise: number;
  basis: RentalBasis;
  effectiveFrom: string;
  effectiveTo: string | null;
};

export type PlanVersion = {
  _id: string;
  planId: string;
  version: number;
  status: VersionStatus;
  name: string;
  description?: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  rules: PricingRule[];
  parkingCharges: ParkingBand[];
  rentalSurcharge: RentalSurcharge;
  defaultRuleId: string | null;
  currency: "INR";
  activatedAt?: string | null;
  deactivatedAt?: string | null;
};

export type VersionMeta = {
  _id: string;
  planId: string;
  version: number;
  status: VersionStatus;
  name: string;
  description: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  ruleCount: number;
  parkingBandCount: number;
  activatedAt: string | null;
  deactivatedAt: string | null;
  createdAt: string;
};

export type PlanMeta = {
  _id: string;
  societyId: string;
  name: string;
  description: string;
  status: PlanStatus;
  activeVersionId: string | null;
  currentVersionNumber: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
  updatedAt: string;
  activatedAt: string | null;
  deactivatedAt: string | null;
};

export type PlanSummary = {
  _id: string;
  societyId: string;
  name: string;
  description: string;
  status: PlanStatus;
  activeVersionId: string | null;
  currentVersionNumber: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  activatedAt: string | null;
  deactivatedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  currentVersion: {
    _id: string;
    version: number;
    status: string;
    ruleCount: number;
    parkingBandCount: number;
  } | null;
  draftVersion: { _id: string; version: number; status: string; ruleCount: number } | null;
};

export type PlanDetail = {
  plan: PlanMeta;
  versions: VersionMeta[];
  currentVersion: PlanVersion | null;
  draftVersion: PlanVersion | null;
  activeVersion: PlanVersion | null;
};

export type PreviewGroup = {
  key: string;
  label: string;
  count: number;
  matchedCount: number;
  noMatchCount: number;
  totalPaise: number;
  baseMaintenancePaise: number;
  areaChargePaise: number;
  parkingChargePaise: number;
  rentalSurchargePaise: number;
  otherChargesPaise: number;
};

export type PreviewCalculation = {
  status: MatchStatus;
  appliedRuleId: string | null;
  appliedRuleName: string | null;
  appliedRulePriority: number | null;
  isDefault: boolean;
  matchedRuleIds: string[];
  conflict: boolean;
  warnings: string[];
  baseMaintenancePaise: number;
  areaChargePaise: number;
  parkingChargePaise: number;
  rentalSurchargePaise: number;
  otherChargesPaise: number;
  totalPaise: number;
};

export type PreviewFlat = {
  flatId: string | null;
  flatNumber: string;
  buildingId: string | null;
  buildingName: string | null;
  wingId: string | null;
  wingName: string | null;
  bhkType: string;
  areaSqft: number | null;
  parkingAvailable: boolean;
  parkingSlots: number;
  parkingType: string | null;
  occupancyStatus: Occupancy;
  occupantName: string | null;
  occupantEmail: string | null;
  occupantRelationship: string | null;
  isPrimary: boolean;
};

export type PreviewSampleBill = {
  ruleId: string;
  ruleName: string;
  priority: number;
  isDefault: boolean;
  flat: PreviewFlat;
  calculation: PreviewCalculation;
};

export type PricingPreview = {
  planId: string;
  planName: string;
  planVersionId: string;
  planVersion: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  totalFlats: number;
  matchedFlats: number;
  multipleMatchFlats: number;
  defaultFlats: number;
  noMatchFlats: number;
  estimatedMonthlyCollectionPaise: number;
  totals: PreviewCalculation;
  byRule: PreviewGroup[];
  sampleBills: PreviewSampleBill[];
  overlapPairs: { ruleA: string; ruleB: string; reason: string }[];
  warnings: string[];
  flats?: { flat: PreviewFlat; calculation: PreviewCalculation; status: MatchStatus }[];
};

export type MatchedFlatsResponse = {
  plan: PlanMeta;
  version: VersionMeta | null;
  ruleId: string | null;
  summary: {
    totalFlats: number;
    matchedFlats: number;
    noMatchFlats: number;
    multipleMatchFlats: number;
  } | null;
  flats: { flat: PreviewFlat; calculation: PreviewCalculation; status: MatchStatus }[];
};

export type RuleInput = {
  _id?: string;
  name: string;
  description?: string;
  priority: number;
  enabled: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  conditions: RuleConditions;
  amountMode: AmountMode;
  baseAmountPaise?: number;
  perSqftRatePaise?: number;
  additionalChargePaise?: number;
  isDefault?: boolean;
};

export type ParkingBandInput = {
  minSlots: number;
  maxSlots: number | null;
  chargePerSlotPaise: number;
  fixedChargePaise: number | null;
  parkingTypes: string[] | null;
};

export type RentalSurchargeInput = {
  enabled: boolean;
  mode: RentalMode;
  percent: number;
  fixedPaise: number;
  basis: RentalBasis;
  effectiveFrom: string;
  effectiveTo: string | null;
};

export type VersionInput = {
  name?: string;
  description?: string;
  effectiveFrom?: string;
  effectiveTo?: string | null;
  rules?: RuleInput[];
  parkingCharges?: ParkingBandInput[];
  rentalSurcharge?: RentalSurchargeInput;
  defaultRuleId?: string | null;
};

export type PlanInput = {
  name: string;
  description?: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  version: VersionInput;
};

export async function getPricingPlans(): Promise<PlanSummary[]> {
  const response = await api.get<ApiEnvelope<{ plans: PlanSummary[] }>>(
    "/admin/maintenance/pricing"
  );
  return response.data.plans ?? [];
}

export async function getPricingPlan(planId: string): Promise<PlanDetail> {
  const response = await api.get<ApiEnvelope<PlanDetail>>(`/admin/maintenance/pricing/${planId}`);
  return response.data;
}

export async function createPricingPlan(input: PlanInput): Promise<PlanDetail> {
  const response = await api.post<ApiEnvelope<{ plan: PlanDetail }>>(
    "/admin/maintenance/pricing",
    input
  );
  return response.data.plan;
}

export async function updatePricingPlan(
  planId: string,
  input: { name?: string; description?: string; effectiveFrom?: string; effectiveTo?: string | null; version?: VersionInput }
): Promise<PlanDetail> {
  const response = await api.patch<ApiEnvelope<{ plan: PlanDetail }>>(
    `/admin/maintenance/pricing/${planId}`,
    input
  );
  return response.data.plan;
}

export async function activatePricingPlan(planId: string, versionId?: string): Promise<PlanDetail> {
  const response = await api.post<ApiEnvelope<{ plan: PlanDetail }>>(
    `/admin/maintenance/pricing/${planId}/activate`,
    versionId ? { versionId } : {}
  );
  return response.data.plan;
}

export async function deactivatePricingPlan(planId: string): Promise<PlanDetail> {
  const response = await api.post<ApiEnvelope<{ plan: PlanDetail }>>(
    `/admin/maintenance/pricing/${planId}/deactivate`,
    {}
  );
  return response.data.plan;
}

export async function deletePricingPlan(planId: string): Promise<void> {
  await api.delete(`/admin/maintenance/pricing/${planId}`);
}

export async function previewPricingPlan(
  planId: string,
  input: { versionId?: string; includeFlats?: boolean; calculationDate?: string }
): Promise<{ plan: PlanMeta; version: VersionMeta | null; preview: PricingPreview | null }> {
  const response = await api.post<
    ApiEnvelope<{ plan: PlanMeta; version: VersionMeta | null; preview: PricingPreview | null }>
  >(`/admin/maintenance/pricing/${planId}/preview`, input);
  return response.data;
}

export async function getMatchedFlats(
  planId: string,
  input: { versionId?: string; ruleId?: string; calculationDate?: string }
): Promise<MatchedFlatsResponse> {
  const query = new URLSearchParams();
  if (input.versionId) query.set("versionId", input.versionId);
  if (input.ruleId) query.set("ruleId", input.ruleId);
  if (input.calculationDate) query.set("calculationDate", input.calculationDate);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  const response = await api.get<ApiEnvelope<MatchedFlatsResponse>>(
    `/admin/maintenance/pricing/${planId}/matched-flats${suffix}`
  );
  return response.data;
}

export async function getPricingRules(
  planId: string
): Promise<{ rules: PricingRule[]; version: VersionMeta | null }> {
  const response = await api.get<ApiEnvelope<{ rules: PricingRule[]; version: VersionMeta | null }>>(
    `/admin/maintenance/pricing/${planId}/rules`
  );
  return response.data;
}

export async function createPricingRule(planId: string, input: RuleInput): Promise<{ rule: PricingRule; versionId: string; version: number }> {
  const response = await api.post<
    ApiEnvelope<{ rule: PricingRule; versionId: string; version: number }>
  >(`/admin/maintenance/pricing/${planId}/rules`, input);
  return response.data;
}

export async function updatePricingRule(
  planId: string,
  ruleId: string,
  input: RuleInput
): Promise<{ rule: PricingRule; versionId: string; version: number }> {
  const response = await api.patch<
    ApiEnvelope<{ rule: PricingRule; versionId: string; version: number }>
  >(`/admin/maintenance/pricing/${planId}/rules/${ruleId}`, input);
  return response.data;
}

export async function deletePricingRule(planId: string, ruleId: string): Promise<void> {
  await api.delete(`/admin/maintenance/pricing/${planId}/rules/${ruleId}`);
}
