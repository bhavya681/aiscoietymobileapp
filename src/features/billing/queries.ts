import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  generateBills,
  getBills,
  getBill,
  updateBill,
  getInterestConfigs,
  createInterestConfig,
  previewInterest,
  calculateInterest,
  getInterestHistory,
  waiveInterest,
  reverseInterest,
  getPenaltyConfigs,
  createPenaltyConfig,
  applyPenalty,
  waivePenalty,
  adjustPenalty,
  getPenaltyCharges,
} from "@/api/billing";
import type { GenerateBillsInput } from "@/types/api";
import { useAuthStore } from "@/store/auth-store";

export const billingKeys = {
  all: ["billing"] as const,
  generate: ["billing", "generate"] as const,
  list: (params?: unknown, societyId?: string | null) => ["billing", "list", params, societyId ?? null] as const,
  bill: (id: string) => ["billing", "bill", id] as const,
  interest: {
    all: ["billing", "interest"] as const,
    configs: ["billing", "interest", "configs"] as const,
    preview: (billId: string, asOfDate: string) => ["billing", "interest", "preview", billId, asOfDate] as const,
    calculate: ["billing", "interest", "calculate"] as const,
    history: (params?: { billId?: string; page?: number; limit?: number }) => ["billing", "interest", "history", params] as const,
  },
  penalty: {
    all: ["billing", "penalty"] as const,
    configs: ["billing", "penalty", "configs"] as const,
    apply: ["billing", "penalty", "apply"] as const,
    charges: (params?: { societyId?: string; billId?: string }) => ["billing", "penalty", "charges", params] as const,
  },
};

export function useGenerateBills() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ input, idempotencyKey }: { input: GenerateBillsInput; idempotencyKey?: string }) =>
      generateBills(input, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useSocietyBills(
  params?: Parameters<typeof getBills>[0],
  enabled = true
) {
  const activeSocietyId = useAuthStore((state) => state.user?.activeSocietyId ?? state.user?.activeSociety?._id ?? null);

  return useQuery({
    queryKey: billingKeys.list(params, activeSocietyId),
    queryFn: () => getBills({ ...params, all: true }),
    staleTime: 30 * 1000,
    enabled,
  });
}

export function useBill(billId: string | undefined) {
  return useQuery({
    queryKey: billingKeys.bill(billId ?? "unknown"),
    queryFn: () => getBill(billId as string),
    enabled: Boolean(billId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ billId, input }: { billId: string; input: Parameters<typeof updateBill>[1] }) =>
      updateBill(billId, input),
    onSuccess: (_bill, variables) => {
      queryClient.invalidateQueries({ queryKey: ["billing", "list"] });
      queryClient.invalidateQueries({ queryKey: billingKeys.bill(variables.billId) });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["platform"] });
    },
  });
}

export function useInterestConfigs() {
  return useQuery({
    queryKey: billingKeys.interest.configs,
    queryFn: getInterestConfigs,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateInterestConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createInterestConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.interest.configs });
    },
  });
}

export function usePreviewInterest(billId: string | undefined, asOfDate: string | undefined) {
  return useQuery({
    queryKey: billingKeys.interest.preview(billId ?? "", asOfDate ?? ""),
    queryFn: () => previewInterest({ billId: billId as string, asOfDate: asOfDate as string }),
    enabled: Boolean(billId && asOfDate),
  });
}

export function useCalculateInterest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: calculateInterest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.interest.history({}) });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useInterestHistory(params?: { billId?: string; page?: number; limit?: number }) {
  return useQuery({
    queryKey: billingKeys.interest.history(params),
    queryFn: () => getInterestHistory(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useWaiveInterest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: waiveInterest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.interest.history({}) });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useReverseInterest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reverseInterest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.interest.history({}) });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function usePenaltyConfigs() {
  return useQuery({
    queryKey: billingKeys.penalty.configs,
    queryFn: getPenaltyConfigs,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreatePenaltyConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPenaltyConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.penalty.configs });
    },
  });
}

export function useApplyPenalty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: applyPenalty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.penalty.charges({}) });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useWaivePenalty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: waivePenalty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.penalty.charges({}) });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useAdjustPenalty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adjustPenalty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.penalty.charges({}) });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function usePenaltyCharges(params?: { societyId?: string; billId?: string }) {
  return useQuery({
    queryKey: billingKeys.penalty.charges(params),
    queryFn: () => getPenaltyCharges(params),
    staleTime: 5 * 60 * 1000,
  });
}
