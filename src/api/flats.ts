import { api } from "@/api/client";
import type {
  ApiEnvelope,
  AssociationRelationship,
  FlatAssociation,
  FlatCreateInput,
  MaintenanceConfiguration,
  MaintenanceCreateInput,
  MyFlatsResponse,
  SocietyBuilding,
  SocietyFlat,
} from "@/types/api";

export async function getMyFlats(): Promise<MyFlatsResponse> {
  const response = await api.get<ApiEnvelope<MyFlatsResponse>>("/my-flats");
  return response.data;
}

export async function setActiveFlat(flatId: string): Promise<string> {
  const response = await api.post<ApiEnvelope<{ activeFlatId: string }>>(
    "/my-flats/active",
    { flatId }
  );
  return response.data.activeFlatId;
}

export async function getFlatAssociations(): Promise<FlatAssociation[]> {
  const response = await api.get<ApiEnvelope<{ associations?: FlatAssociation[] }>>(
    "/flat-associations"
  );
  return response.data.associations ?? [];
}

export async function requestFlatAssociation(input: {
  flatId: string;
  relationship: AssociationRelationship;
}): Promise<FlatAssociation> {
  const response = await api.post<ApiEnvelope<{ association: FlatAssociation }>>(
    "/flat-associations",
    input
  );
  return response.data.association;
}

export async function reviewFlatAssociation(
  associationId: string,
  input: { action: "approve" | "reject"; remarks?: string }
): Promise<FlatAssociation> {
  const response = await api.patch<ApiEnvelope<{ association: FlatAssociation }>>(
    `/flat-associations/${associationId}`,
    input
  );
  return response.data.association;
}

export async function getSocietyHierarchy(): Promise<SocietyBuilding[]> {
  const response = await api.get<ApiEnvelope<{ hierarchy?: SocietyBuilding[] }>>(
    "/society-structure"
  );
  return response.data.hierarchy ?? [];
}

export async function createBuilding(input: { name: string; details?: string }) {
  const response = await api.post<ApiEnvelope<{ building: SocietyBuilding }>>(
    "/society-structure",
    input
  );
  return response.data.building;
}

export async function updateBuilding(
  buildingId: string,
  input: { name?: string; details?: string; active?: boolean }
) {
  const response = await api.patch<ApiEnvelope<{ building: SocietyBuilding }>>(
    `/society-structure/${buildingId}`,
    input
  );
  return response.data.building;
}

export async function deleteBuilding(buildingId: string) {
  await api.delete(`/society-structure/${buildingId}`);
}

export async function createWing(buildingId: string, input: { name: string; details?: string }) {
  const response = await api.post<ApiEnvelope<{ wing: SocietyBuilding["wings"][number] }>>(
    `/society-structure/${buildingId}/wings`,
    input
  );
  return response.data.wing;
}

export async function updateWing(
  wingId: string,
  input: { name?: string; details?: string; active?: boolean }
) {
  const response = await api.patch<ApiEnvelope<{ wing: SocietyBuilding["wings"][number] }>>(
    `/society-structure/wings/${wingId}`,
    input
  );
  return response.data.wing;
}

export async function deleteWing(wingId: string) {
  await api.delete(`/society-structure/wings/${wingId}`);
}

export async function createFlats(
  wingId: string,
  input:
    | FlatCreateInput
    | { flats: FlatCreateInput[]; maintenance?: MaintenanceCreateInput }
) {
  const response = await api.post<ApiEnvelope<{ flats: SocietyFlat[] }>>(
    `/society-structure/wings/${wingId}/flats`,
    input
  );
  return response.data.flats;
}

export async function updateFlat(
  flatId: string,
  input: {
    number?: string;
    bhkType?: string;
    carpetArea?: number;
    builtupArea?: number;
    occupancyStatus?: SocietyFlat["occupancyStatus"];
    parkingAvailable?: boolean;
    parkingSlots?: number;
    parkingType?: string | null;
    parkingNumber?: string | null;
    status?: SocietyFlat["status"];
    active?: boolean;
  }
) {
  const response = await api.patch<ApiEnvelope<{ flat: SocietyFlat }>>(
    `/society-structure/flats/${flatId}`,
    input
  );
  return response.data.flat;
}

export async function deleteFlat(flatId: string) {
  await api.delete(`/society-structure/flats/${flatId}`);
}

export async function getMaintenanceConfigurations(): Promise<MaintenanceConfiguration[]> {
  const response = await api.get<ApiEnvelope<{ configurations?: MaintenanceConfiguration[] }>>(
    "/maintenance-config"
  );
  return response.data.configurations ?? [];
}

export async function createMaintenanceConfiguration(input: {
  scope: MaintenanceConfiguration["scope"];
  scopeId?: string;
  bhkType: string;
  amount: number;
  calculationType?: MaintenanceConfiguration["calculationType"];
  areaBasis?: MaintenanceConfiguration["areaBasis"];
  parkingChargePerSlot?: number;
  rentalSurchargePercent?: number;
  effectiveFrom: string;
}) {
  const response = await api.post<ApiEnvelope<{ configuration: MaintenanceConfiguration }>>(
    "/maintenance-config",
    input
  );
  return response.data.configuration;
}

export async function getAdminTransferData() {
  const response = await api.get<ApiEnvelope<{
    currentAdmin: { userId?: { _id: string; name: string; email: string; phone?: string }; role: string } | null;
    eligibleMembers: { userId: { _id: string; name: string; email: string; phone?: string } | string; role: string }[];
    transfers: unknown[];
  }>>("/society-admin-transfer");
  return response.data;
}

export async function transferSocietyAdmin(input: { toUserId: string; reason?: string }) {
  const response = await api.post<ApiEnvelope<{ transfer: unknown }>>(
    "/society-admin-transfer",
    input
  );
  return response.data.transfer;
}
