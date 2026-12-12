import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getFinancialPeriods,
  getOverrideRequests,
  lockExpiredFinancialPeriods,
  requestOverride,
  reviewOverride,
} from "@/api/financial-periods";
import {
  getPlatformAlerts,
  getPlatformAnalytics,
  getPlatformAudit,
  getPlatformBills,
  generatePlatformBills,
  getPlatformDashboard,
  getPlatformHealth,
  getPlatformInterest,
  getPlatformPayments,
  getPlatformReversals,
  getPlatformSocieties,
  getPlatformSocietyDetail,
  getPlatformSocietyFinancials,
  getPlatformUsers,
  getPlatformWaivers,
  setPlatformAdmin,
  verifyPlatformPayment,
} from "@/api/platform";
import type {
  OverrideRequestInput,
  OverrideReviewInput,
} from "@/types/api";

export const platformKeys = {
  all: ["platform"] as const,
  dashboard: ["platform", "dashboard"] as const,
  societies: (params?: unknown) => ["platform", "societies", params] as const,
  society: (id: string) => ["platform", "society", id] as const,
  payments: (params?: unknown) => ["platform", "payments", params] as const,
  bills: (params?: unknown) => ["platform", "bills", params] as const,
  users: (params?: unknown) => ["platform", "users", params] as const,
  analytics: (params?: unknown) => ["platform", "analytics", params] as const,
  alerts: (params?: unknown) => ["platform", "alerts", params] as const,
  audit: (params?: unknown) => ["platform", "audit", params] as const,
  interest: (params?: unknown) => ["platform", "interest", params] as const,
  waivers: (params?: unknown) => ["platform", "waivers", params] as const,
  reversals: (params?: unknown) => ["platform", "reversals", params] as const,
  health: ["platform", "health"] as const,
  financialPeriods: (params?: unknown) => ["platform", "financial-periods", params] as const,
  overrideRequests: (params?: unknown) => ["platform", "override-requests", params] as const,
};

export function usePlatformDashboard(enabled = true) {
  return useQuery({
    queryKey: platformKeys.dashboard,
    queryFn: getPlatformDashboard,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function usePlatformSocieties(
  params?: { search?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.societies(params),
    queryFn: () => getPlatformSocieties(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function usePlatformSocietyDetail(id: string | null) {
  return useQuery({
    queryKey: platformKeys.society(id ?? ""),
    queryFn: () => getPlatformSocietyDetail(id as string),
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
}

export function usePlatformSocietyFinancials(id: string | null) {
  return useQuery({
    queryKey: ["platform", "society-financials", id ?? ""],
    queryFn: () => getPlatformSocietyFinancials(id as string),
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
}

export function usePlatformPayments(
  params?: {
    society?: string;
    status?: string;
    paymentMethod?: string;
    reference?: string;
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.payments(params),
    queryFn: () => getPlatformPayments(params),
    staleTime: 30 * 1000,
    enabled,
  });
}

export function usePlatformBills(
  params?: { society?: string; status?: string; reference?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.bills(params),
    queryFn: () => getPlatformBills(params),
    staleTime: 30 * 1000,
    enabled,
  });
}

export function useGeneratePlatformBills() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generatePlatformBills,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.bills() });
      queryClient.invalidateQueries({ queryKey: platformKeys.all });
    },
  });
}

export function usePlatformUsers(
  params?: {
    search?: string;
    role?: string;
    platformAdmin?: boolean;
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.users(params),
    queryFn: () => getPlatformUsers(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function usePlatformAnalytics(
  params?: { society?: string; fromDate?: string; toDate?: string },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.analytics(params),
    queryFn: () => getPlatformAnalytics(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function usePlatformAlerts(
  params?: {
    severity?: string;
    category?: string;
    acknowledged?: boolean;
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.alerts(params),
    queryFn: () => getPlatformAlerts(params),
    staleTime: 30 * 1000,
    enabled,
  });
}

export function usePlatformAudit(
  params?: {
    society?: string;
    action?: string;
    entityType?: string;
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.audit(params),
    queryFn: () => getPlatformAudit(params),
    staleTime: 30 * 1000,
    enabled,
  });
}

export function usePlatformInterest(
  params?: { society?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.interest(params),
    queryFn: () => getPlatformInterest(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function usePlatformWaivers(
  params?: { society?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.waivers(params),
    queryFn: () => getPlatformWaivers(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function usePlatformReversals(
  params?: { society?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.reversals(params),
    queryFn: () => getPlatformReversals(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function usePlatformHealth(enabled = true) {
  return useQuery({
    queryKey: platformKeys.health,
    queryFn: getPlatformHealth,
    staleTime: 30 * 1000,
    enabled,
  });
}

export function useVerifyPlatformPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      paymentId,
      verificationStatus,
      reason,
    }: {
      paymentId: string;
      verificationStatus: "verified" | "rejected";
      reason?: string;
    }) => verifyPlatformPayment(paymentId, verificationStatus, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.all });
    },
  });
}

export function useSetPlatformAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      platformAdmin,
      reason,
    }: {
      id: string;
      platformAdmin: boolean;
      reason: string;
    }) => setPlatformAdmin(id, platformAdmin, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.all });
    },
  });
}

export function useFinancialPeriods(
  params?: { societyId?: string; status?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.financialPeriods(params),
    queryFn: () => getFinancialPeriods(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useLockFinancialPeriods() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => lockExpiredFinancialPeriods(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.all });
    },
  });
}

export function useOverrideRequests(
  params?: { status?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: platformKeys.overrideRequests(params),
    queryFn: () => getOverrideRequests(params),
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useRequestOverride() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: OverrideRequestInput) => requestOverride(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.all });
    },
  });
}

export function useReviewOverride() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: OverrideReviewInput) => reviewOverride(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.all });
    },
  });
}
