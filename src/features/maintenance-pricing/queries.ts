import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  activatePricingPlan,
  createPricingPlan,
  deletePricingPlan,
  deactivatePricingPlan,
  getMatchedFlats,
  getPricingPlan,
  getPricingPlans,
  previewPricingPlan,
  updatePricingPlan,
type MatchedFlatsResponse,
  type PlanInput,
  type PlanMeta,
  type PricingPreview,
  type VersionInput,
  type VersionMeta,
} from "@/api/pricing";

export const pricingKeys = {
  all: ["maintenance", "pricing"] as const,
  plans: ["maintenance", "pricing", "plans"] as const,
  plan: (planId: string) => ["maintenance", "pricing", "plan", planId] as const,
  preview: (planId: string, versionId?: string) =>
    ["maintenance", "pricing", "preview", planId, versionId ?? "current"] as const,
  matchedFlats: (planId: string, versionId?: string, ruleId?: string) =>
    ["maintenance", "pricing", "matched-flats", planId, versionId ?? "current", ruleId ?? "all"] as const,
};

type PreviewResult = {
  plan: PlanMeta;
  version: VersionMeta | null;
  preview: PricingPreview | null;
};

function invalidatePricing(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: pricingKeys.plans });
  queryClient.invalidateQueries({ queryKey: pricingKeys.all });
}

export function usePricingPlans() {
  return useQuery({
    queryKey: pricingKeys.plans,
    queryFn: getPricingPlans,
    staleTime: 30_000,
  });
}

export function usePricingPlan(planId: string | undefined) {
  return useQuery({
    queryKey: pricingKeys.plan(planId ?? "unknown"),
    queryFn: () => getPricingPlan(planId as string),
    enabled: Boolean(planId),
    staleTime: 30_000,
  });
}

export function useCreatePricingPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PlanInput) => createPricingPlan(input),
    onSuccess: (detail) => {
      queryClient.setQueryData(pricingKeys.plan(detail.plan._id), detail);
      invalidatePricing(queryClient);
    },
  });
}

export function useUpdatePricingPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      input,
    }: {
      planId: string;
      input: {
        name?: string;
        description?: string;
        effectiveFrom?: string;
        effectiveTo?: string | null;
        version?: VersionInput;
      };
    }) => updatePricingPlan(planId, input),
    onSuccess: (detail) => {
      queryClient.setQueryData(pricingKeys.plan(detail.plan._id), detail);
      invalidatePricing(queryClient);
    },
  });
}

export function useActivatePricingPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, versionId }: { planId: string; versionId?: string }) =>
      activatePricingPlan(planId, versionId),
    onSuccess: (detail) => {
      queryClient.setQueryData(pricingKeys.plan(detail.plan._id), detail);
      invalidatePricing(queryClient);
    },
  });
}

export function useDeactivatePricingPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivatePricingPlan,
    onSuccess: (detail) => {
      queryClient.setQueryData(pricingKeys.plan(detail.plan._id), detail);
      invalidatePricing(queryClient);
    },
  });
}

export function useDeletePricingPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePricingPlan,
    onSuccess: () => invalidatePricing(queryClient),
  });
}

export function usePreviewPricingPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      input,
    }: {
      planId: string;
      input: { versionId?: string; includeFlats?: boolean; calculationDate?: string };
    }): Promise<PreviewResult> =>
      previewPricingPlan(planId, input),
    onSuccess: (result, variables) => {
      queryClient.setQueryData(
        pricingKeys.preview(variables.planId, variables.input.versionId),
        result.preview
      );
    },
  });
}

export function useMatchedFlats(
  planId: string | undefined,
  options: { versionId?: string; ruleId?: string; calculationDate?: string; enabled?: boolean } = {}
) {
  const { versionId, ruleId, calculationDate, enabled = true } = options;
  return useQuery({
    queryKey: pricingKeys.matchedFlats(planId ?? "unknown", versionId, ruleId),
    queryFn: (): Promise<MatchedFlatsResponse> =>
      getMatchedFlats(planId as string, { versionId, ruleId, calculationDate }),
    enabled: enabled && Boolean(planId),
    staleTime: 30_000,
  });
}