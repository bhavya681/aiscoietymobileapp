import { api } from "@/api/client";
import type {
  ApiEnvelope,
  FinancialPeriodsResponse,
  OverrideRequest,
  OverrideRequestInput,
  OverrideRequestsResponse,
  OverrideReviewInput,
} from "@/types/api";

export async function getFinancialPeriods(params?: {
  societyId?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<FinancialPeriodsResponse> {
  const response = await api.get<ApiEnvelope<FinancialPeriodsResponse>>(
    "/platform/financial-periods",
    { params }
  );

  return response.data;
}

export async function lockExpiredFinancialPeriods(): Promise<{
  lockedCount: number;
  societiesProcessed: number;
}> {
  const response = await api.post<ApiEnvelope<{
    lockedCount: number;
    societiesProcessed: number;
  }>>("/platform/financial-periods", {});

  return response.data;
}

export async function requestOverride(input: OverrideRequestInput): Promise<OverrideRequest> {
  const response = await api.post<ApiEnvelope<{ overrideRequest: OverrideRequest }>>(
    "/platform/financial-periods/override/request",
    input
  );

  return response.data.overrideRequest;
}

export async function getOverrideRequests(params?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<OverrideRequestsResponse> {
  const response = await api.get<ApiEnvelope<OverrideRequestsResponse>>(
    "/platform/financial-periods/override/request",
    { params }
  );

  return response.data;
}

export async function reviewOverride(input: OverrideReviewInput): Promise<OverrideRequest> {
  const response = await api.post<ApiEnvelope<{ overrideRequest: OverrideRequest }>>(
    "/platform/financial-periods/override/review",
    input
  );

  return response.data.overrideRequest;
}

export async function unlockFinancialPeriod(input: {
  societyId: string;
  periodId: string;
  action: "lock" | "unlock";
  reason: string;
}) {
  const response = await api.post<ApiEnvelope<{ period: any; message: string }>>(
    "/platform/financial-periods/override",
    input
  );
  return response.data;
}

export async function getFinancialPeriodOverrideHistory(params: {
  societyId: string;
  periodId?: string;
}) {
  const response = await api.get<ApiEnvelope<{ logs: any[]; message: string }>>(
    "/platform/financial-periods/override",
    { params }
  );
  return response.data;
}

export async function checkOverride(input: {
  financialPeriodId: string;
  operation: string;
  recordId?: string;
}) {
  const response = await api.post<ApiEnvelope<{
    allowed: boolean;
    overrideId?: string;
    expiresAt?: string;
    remainingUses?: number;
    reason?: string;
    message: string;
  }>>("/platform/financial-periods/override/check", input);
  return response.data;
}

export async function getOverrideRequestsForReview(params?: {
  societyId: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<OverrideRequestsResponse> {
  const response = await api.get<ApiEnvelope<OverrideRequestsResponse>>(
    "/platform/financial-periods/override/review",
    { params }
  );

  return response.data;
}