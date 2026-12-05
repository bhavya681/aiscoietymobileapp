import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getFinancialPeriods,
  lockExpiredFinancialPeriods,
  requestOverride,
  getOverrideRequests,
  reviewOverride,
  getOverrideRequestsForReview,
} from "@/api/financial-periods";

export const financialPeriodKeys = {
  all: ["financial-periods"] as const,
  list: (params?: { societyId: string; status?: string; page?: number; limit?: number }) =>
    ["financial-periods", "list", params ?? {}] as const,
  overrides: {
    all: ["financial-periods", "overrides"] as const,
    requests: (params?: { status?: string; page?: number; limit?: number }) =>
      ["financial-periods", "overrides", "requests", params ?? {}] as const,
    review: (params?: { societyId: string; status?: string; page?: number; limit?: number }) =>
      ["financial-periods", "overrides", "review", params ?? {}] as const,
  },
};

export function useFinancialPeriods(params?: {
  societyId: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: financialPeriodKeys.list(params),
    queryFn: () => getFinancialPeriods(params),
    enabled: Boolean(params?.societyId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useLockExpiredFinancialPeriods() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lockExpiredFinancialPeriods,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialPeriodKeys.all });
    },
  });
}

export function useRequestOverride() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: requestOverride,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialPeriodKeys.overrides.all });
    },
  });
}

export function useOverrideRequests(params?: {
  status?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: financialPeriodKeys.overrides.requests(params),
    queryFn: () => getOverrideRequests(params),
    staleTime: 60 * 1000,
  });
}

export function useReviewOverride() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reviewOverride,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialPeriodKeys.overrides.all });
    },
  });
}

export function useOverrideRequestsForReview(params?: {
  societyId: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: financialPeriodKeys.overrides.review(params),
    queryFn: () => getOverrideRequestsForReview(params),
    enabled: Boolean(params?.societyId),
    staleTime: 60 * 1000,
  });
}