import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createMaintenance,
  deleteAdminMaintenance,
  deleteUser,
  getAdminCharts,
  getFinancialSummary,
  getAdminMaintenance,
  updateAdminMaintenance,
  getAdminSummary,
  getUsers,
  updateUserRole,
  getAdminPayments,
} from "@/api/admin";
import { generateBills } from "@/api/billing";
import { getCurrentSociety, updateCurrentSociety } from "@/api/societies";
import type { GenerateBillsInput } from "@/types/api";

export const adminKeys = {
  all: ["admin"] as const,
  users: ["admin", "users"] as const,
  maintenance: ["admin", "maintenance"] as const,
  payments: (params?: unknown) => ["admin", "payments", params] as const,
  currentSociety: ["admin", "current-society"] as const,
  financialSummary: ["admin", "financial-summary"] as const,
  charts: ["admin", "charts"] as const,
  summary: ["admin", "summary"] as const,
  billing: {
    all: ["admin", "billing"] as const,
    generate: ["admin", "billing", "generate"] as const,
  },
};

export function useAdminSummary() {
  return useQuery({
    queryKey: adminKeys.summary,
    queryFn: getAdminSummary,
    staleTime: 60 * 1000,
  });
}

export function useAdminUsers(enabled = true) {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: getUsers,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useAdminMaintenance(enabled = true) {
  return useQuery({
    queryKey: adminKeys.maintenance,
    queryFn: getAdminMaintenance,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useAdminPayments(params?: Parameters<typeof getAdminPayments>[0], enabled = true) {
  return useQuery({
    queryKey: adminKeys.payments(params),
    queryFn: () => getAdminPayments(params),
    staleTime: 30 * 1000,
    enabled,
  });
}

export function useCurrentSociety() {
  return useQuery({
    queryKey: adminKeys.currentSociety,
    queryFn: getCurrentSociety,
    staleTime: 60 * 1000,
  });
}

export function useUpdateCurrentSociety() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCurrentSociety,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.currentSociety });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useFinancialSummary() {
  return useQuery({
    queryKey: adminKeys.financialSummary,
    queryFn: getFinancialSummary,
    staleTime: 60 * 1000,
  });
}

export function useAdminCharts() {
  return useQuery({
    queryKey: adminKeys.charts,
    queryFn: getAdminCharts,
    staleTime: 60 * 1000,
  });
}

export function useCreateMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createMaintenance,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
    },
  });
}

export function useUpdateAdminMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateAdminMaintenance>[1] }) => updateAdminMaintenance(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
    },
  });
}

export function useDeleteAdminMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAdminMaintenance,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["billing"] });
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: "admin" | "resident" }) =>
      updateUserRole(id, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useGenerateBills() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ input, idempotencyKey }: { input: GenerateBillsInput; idempotencyKey?: string }) =>
      generateBills(input, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.maintenance });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: adminKeys.billing.all });
    },
  });
}
