import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createBuilding,
  createFlats,
  createMaintenanceConfiguration,
  createWing,
  deleteBuilding,
  deleteFlat,
  deleteWing,
  getAdminTransferData,
  getFlatAssociations,
  getMaintenanceConfigurations,
  getMyFlats,
  getSocietyHierarchy,
  requestFlatAssociation,
  reviewFlatAssociation,
  setActiveFlat,
  transferSocietyAdmin,
  updateBuilding,
  updateFlat,
  updateWing,
} from "@/api/flats";
import { generateFlatBills } from "@/api/billing";
import type { AssociationRelationship, GenerateFlatBillsInput, SocietyFlat } from "@/types/api";

export const flatKeys = {
  all: ["flats"] as const,
  mine: ["flats", "mine"] as const,
  associations: ["flats", "associations"] as const,
  hierarchy: ["society", "hierarchy"] as const,
  configuration: ["maintenance", "configuration"] as const,
  transfer: ["society", "admin-transfer"] as const,
};

export function useMyFlats() {
  return useQuery({ queryKey: flatKeys.mine, queryFn: getMyFlats, staleTime: 30_000 });
}

export function useFlatAssociations(enabled = true) {
  return useQuery({ queryKey: flatKeys.associations, queryFn: getFlatAssociations, enabled, staleTime: 30_000 });
}

export function useSocietyHierarchy(enabled = true) {
  return useQuery({ queryKey: flatKeys.hierarchy, queryFn: getSocietyHierarchy, enabled, staleTime: 30_000 });
}

export function useSetActiveFlat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setActiveFlat,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flatKeys.mine });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useRequestFlatAssociation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { flatId: string; relationship: AssociationRelationship }) => requestFlatAssociation(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flatKeys.mine });
      queryClient.invalidateQueries({ queryKey: flatKeys.associations });
      queryClient.invalidateQueries({ queryKey: flatKeys.hierarchy });
    },
  });
}

export function useReviewFlatAssociation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ associationId, action, remarks }: { associationId: string; action: "approve" | "reject"; remarks?: string }) =>
      reviewFlatAssociation(associationId, { action, remarks }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flatKeys.all });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useStructureMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: flatKeys.hierarchy });
  return {
    createBuilding: useMutation({ mutationFn: createBuilding, onSuccess: invalidate }),
    updateBuilding: useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateBuilding>[1] }) => updateBuilding(id, input), onSuccess: invalidate }),
    deleteBuilding: useMutation({ mutationFn: deleteBuilding, onSuccess: invalidate }),
    createWing: useMutation({ mutationFn: ({ buildingId, input }: { buildingId: string; input: Parameters<typeof createWing>[1] }) => createWing(buildingId, input), onSuccess: invalidate }),
    updateWing: useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateWing>[1] }) => updateWing(id, input), onSuccess: invalidate }),
    deleteWing: useMutation({ mutationFn: deleteWing, onSuccess: invalidate }),
    createFlats: useMutation({ mutationFn: ({ wingId, input }: { wingId: string; input: Parameters<typeof createFlats>[1] }) => createFlats(wingId, input), onSuccess: invalidate }),
    updateFlat: useMutation({ mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateFlat>[1] }) => updateFlat(id, input), onSuccess: invalidate }),
    deleteFlat: useMutation({ mutationFn: deleteFlat, onSuccess: invalidate }),
  };
}

export function useMaintenanceConfigurations(enabled = true) {
  return useQuery({ queryKey: flatKeys.configuration, queryFn: getMaintenanceConfigurations, enabled });
}

export function useCreateMaintenanceConfiguration() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: createMaintenanceConfiguration, onSuccess: () => queryClient.invalidateQueries({ queryKey: flatKeys.configuration }) });
}

export function useAdminTransferData(enabled = true) {
  return useQuery({ queryKey: flatKeys.transfer, queryFn: getAdminTransferData, enabled });
}

export function useTransferSocietyAdmin() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: transferSocietyAdmin, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["profile"] }) });
}

export function useGenerateFlatBills() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: GenerateFlatBillsInput) => generateFlatBills(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function flatLabel(flat: SocietyFlat) {
  return `${flat.number} · ${flat.bhkType}`;
}
