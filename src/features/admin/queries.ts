import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createMaintenance,
  deleteUser,
  getAdminMaintenance,
  getUsers,
  updateUserRole,
} from "@/api/admin";
import { generateBills } from "@/api/billing";
import type { GenerateBillsInput } from "@/types/api";

export const adminKeys = {
  all: ["admin"] as const,
  users: ["admin", "users"] as const,
  maintenance: ["admin", "maintenance"] as const,
  billing: {
    all: ["admin", "billing"] as const,
    generate: ["admin", "billing", "generate"] as const,
  },
};

export function useAdminUsers(enabled = true) {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: getUsers,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useAdminMaintenance() {
  return useQuery({
    queryKey: adminKeys.maintenance,
    queryFn: getAdminMaintenance,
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