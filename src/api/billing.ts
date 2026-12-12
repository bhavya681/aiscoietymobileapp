import { api } from "@/api/client";
import type {
  ApiEnvelope,
  Bill,
  GenerateBillsInput,
  GenerateBillsResponse,
  InterestConfig,
  InterestPreview,
  InterestCalculation,
  InterestHistory,
  InterestWaiverInput,
  InterestReversalInput,
  PenaltyConfig,
  PenaltyCharge,
  GenerateFlatBillsInput,
  GenerateFlatBillsResponse,
} from "@/types/api";

export async function generateFlatBills(input: GenerateFlatBillsInput): Promise<GenerateFlatBillsResponse> {
  const response = await api.post<ApiEnvelope<GenerateFlatBillsResponse>>(
    "/billing/generate-flats",
    input
  );
  return response.data;
}

export async function getBills(params?: {
  all?: boolean | string;
  page?: number;
  limit?: number;
  billingPeriod?: string;
  status?: string;
  userId?: string;
}): Promise<{ bills: Bill[]; total?: number; page?: number; limit?: number }> {
  const response = await api.get<ApiEnvelope<{ bills: Bill[]; total?: number; page?: number; limit?: number }>>(
    "/billing",
    { params }
  );
  return response.data;
}

export async function updateBill(
  billId: string,
  input: { amount?: number; dueDate?: string; reason?: string; status?: string }
): Promise<Bill> {
  const response = await api.patch<ApiEnvelope<{ bill: Bill }>>(
    `/billing/${billId}`,
    input
  );
  return response.data.bill;
}

export async function generateBills(
  input: GenerateBillsInput,
  idempotencyKey?: string
): Promise<GenerateBillsResponse> {
  const headers: Record<string, string> = {};
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const response = await api.post<ApiEnvelope<GenerateBillsResponse>>(
    "/billing/generate",
    input,
    { headers }
  );

  return response.data;
}

export async function getBill(billId: string): Promise<Bill> {
  const response = await api.get<ApiEnvelope<{ bill: Bill }>>(
    `/billing/${billId}`
  );

  return response.data.bill;
}

export async function getInterestConfigs(): Promise<InterestConfig[]> {
  const response = await api.get<ApiEnvelope<{ configurations: InterestConfig[] }>>(
    "/billing/interest/config"
  );

  return response.data.configurations ?? [];
}

export async function createInterestConfig(input: {
  annualRatePercent: string | number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  gracePeriodDays: number;
  dayCountConvention: "actual/365" | "actual/360" | "30/360";
  roundingPolicy: "round" | "floor" | "ceil";
  description?: string;
  reason: string;
}): Promise<InterestConfig> {
  const response = await api.post<ApiEnvelope<{ configuration: InterestConfig }>>(
    "/billing/interest/config",
    input
  );

  return response.data.configuration;
}

export async function previewInterest(input: {
  billId: string;
  asOfDate: string;
}): Promise<InterestPreview> {
  const response = await api.post<ApiEnvelope<InterestPreview>>(
    "/billing/interest/preview",
    input
  );

  return response.data;
}

export async function calculateInterest(input: {
  billId: string;
  asOfDate: string;
  recalculate?: boolean;
  reason?: string;
}): Promise<{ calculation: InterestCalculation; replayed: boolean; bill?: Bill }> {
  const response = await api.post<ApiEnvelope<{
    calculation: InterestCalculation;
    replayed: boolean;
    bill?: Bill;
  }>>(
    "/billing/interest/calculate",
    input
  );

  return response.data;
}

export async function getInterestHistory(params?: {
  billId?: string;
  page?: number;
  limit?: number;
}): Promise<InterestHistory> {
  const response = await api.get<ApiEnvelope<{
    calculations: InterestCalculation[];
    waivers: InterestCalculation[];
    total: number;
    page: number;
    limit: number;
  }>>("/billing/interest/history", { params });

  return {
    calculations: response.data.calculations ?? [],
    waivers: response.data.waivers ?? [],
  };
}

export async function waiveInterest(input: InterestWaiverInput): Promise<{ ok: boolean; waivedAmountPaise?: number }> {
  const response = await api.post<ApiEnvelope<{ ok: boolean; waivedAmountPaise?: number }>>(
    "/billing/interest/waiver",
    input
  );

  return response.data;
}

export async function reverseInterest(input: InterestReversalInput): Promise<{ ok: boolean }> {
  const response = await api.post<ApiEnvelope<{ ok: boolean }>>(
    "/billing/interest/reversal",
    input
  );

  return response.data;
}

export async function getPenaltyConfigs(): Promise<PenaltyConfig[]> {
  const response = await api.get<ApiEnvelope<{ configurations: PenaltyConfig[] }>>(
    "/billing/penalty/config"
  );

  return response.data.configurations ?? [];
}

export async function createPenaltyConfig(input: {
  effectiveFrom: string;
  effectiveTo?: string | null;
  mode: "fixed" | "percent";
  fixedAmount?: number;
  percent?: number | string;
  gracePeriodDays: number;
  description?: string;
  reason: string;
}): Promise<PenaltyConfig> {
  const response = await api.post<ApiEnvelope<{ configuration: PenaltyConfig }>>(
    "/billing/penalty/config",
    input
  );

  return response.data.configuration;
}

export async function applyPenalty(input: {
  billId: string;
  asOfDate: string;
  reason?: string;
}): Promise<{ ok: boolean; penaltyPaise?: number; chargeId?: string; replayed?: boolean }> {
  const response = await api.post<ApiEnvelope<{
    ok: boolean;
    penaltyPaise?: number;
    chargeId?: string;
    replayed?: boolean;
  }>>("/billing/penalty/apply", input);

  return response.data;
}

export async function waivePenalty(input: {
  billId: string;
  amountPaise: number;
  reason: string;
}): Promise<{ ok: boolean; waivedAmountPaise?: number; chargeId?: string }> {
  const response = await api.post<ApiEnvelope<{
    ok: boolean;
    waivedAmountPaise?: number;
    chargeId?: string;
  }>>("/billing/penalty/waive", input);

  return response.data;
}

export async function adjustPenalty(input: {
  billId: string;
  newAmountPaise: number;
  reason: string;
}): Promise<{ ok: boolean; newAmountPaise?: number; chargeId?: string }> {
  const response = await api.post<ApiEnvelope<{
    ok: boolean;
    newAmountPaise?: number;
    chargeId?: string;
  }>>("/billing/penalty/adjust", input);

  return response.data;
}

export async function getPenaltyCharges(params?: {
  societyId?: string;
  billId?: string;
}): Promise<PenaltyCharge[]> {
  const response = await api.get<ApiEnvelope<{ charges: PenaltyCharge[] }>>(
    "/billing/penalty/charges",
    { params }
  );

  return response.data.charges ?? [];
}
