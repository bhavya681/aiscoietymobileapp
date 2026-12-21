import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Alert, Platform } from "react-native";

import { api, getAuthToken } from "@/api/client";
import { MOBILE_CLIENT_HEADER, MOBILE_CLIENT_VALUE } from "@/constants/config";
import type { ApiEnvelope } from "@/types/api";
import { resolveApiUrl } from "@/utils/pdf";

export type SetupMode = "all_or_nothing" | "valid_only";
export type SetupSource = "quick_setup" | "excel_import";

export type QuickWingInput = {
  name: string;
  floors: number;
  startFloor: number;
  flatsPerFloor: number;
  flatPrefix?: string;
  flatSuffix?: string;
  customNumbers?: string;
  excludedFloors?: string;
  excludedNumbers?: string;
  bhkType?: string;
  carpetArea?: number | string;
  builtupArea?: number | string;
  occupancyStatus?: string;
  parkingAvailable?: boolean | string;
  parkingSlots?: number | string;
  parkingType?: string;
};

export type QuickBuildingInput = {
  name: string;
  details?: string;
  wings: QuickWingInput[];
};

export type SetupPreviewRow = {
  rowNumber: number;
  buildingName: string;
  wingName: string;
  flatNumber: string;
  bhkType: string;
  carpetArea?: number | null;
  builtupArea?: number | null;
  occupancyStatus?: string;
  parkingAvailable?: boolean;
  parkingSlots?: number;
  parkingType?: string;
  parkingNumber?: string;
  floor?: string;
  ownerName?: string;
  ownerPhone?: string;
  maintenanceEnabled?: boolean;
  maintenanceCalculationType?: "fixed" | "per_sqft";
  maintenanceAreaBasis?: "carpet" | "builtup";
  maintenanceAmount?: number | null;
  maintenanceParkingChargePerSlot?: number | null;
  maintenanceRentalSurchargePercent?: number | null;
  maintenanceEffectiveFrom?: string | null;
  action: "create" | "reuse" | "invalid" | "duplicate";
  errors: string[];
};

export type SetupSummary = Record<string, number> & {
  create?: number;
  reuse?: number;
  invalid?: number;
  duplicate?: number;
};

export type SetupPreview = {
  setupId: string;
  source: SetupSource;
  mode: SetupMode;
  rows: SetupPreviewRow[];
  summary: SetupSummary;
  idempotencyKey: string;
};

export type SetupResult = {
  buildingsCreated: number;
  wingsCreated: number;
  flatsCreated: number;
  reused: number;
  skipped: number;
};

export type SetupHistoryItem = {
  _id: string;
  source: SetupSource;
  mode: SetupMode;
  status: "preview" | "running" | "completed" | "failed";
  // Backend stores preview action counts for previews and the execution
  // result ({ flatsCreated, reused, skipped, ... }) after completion.
  summary?: Record<string, number> | null;
  validationErrors?: unknown[];
  createdAt: string;
  completedAt?: string | null;
};

function idempotencyKey(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function previewStructure(input: {
  buildings?: QuickBuildingInput[];
  rows?: Partial<SetupPreviewRow>[];
  mode: SetupMode;
  source?: SetupSource;
  idempotencyKey?: string;
}): Promise<SetupPreview> {
  const key = input.idempotencyKey ?? idempotencyKey(input.source === "excel_import" ? "mobile-excel" : "mobile-quick");
  const response = await api.post<ApiEnvelope<Omit<SetupPreview, "idempotencyKey">>>(
    "/society-structure/setup/preview",
    { buildings: input.buildings, rows: input.rows, mode: input.mode, idempotencyKey: key },
  );
  return { ...response.data, idempotencyKey: key };
}

export async function previewExcel(uri: string, name: string, mode: SetupMode): Promise<SetupPreview> {
  const key = idempotencyKey("mobile-excel");
  const form = new FormData();
  form.append("file", { uri, name: name || "society-structure.xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } as unknown as Blob);
  form.append("mode", mode);
  form.append("idempotencyKey", key);
  const response = await api.post<ApiEnvelope<Omit<SetupPreview, "idempotencyKey">>>(
    "/society-structure/setup/preview",
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return { ...response.data, idempotencyKey: key };
}

export async function executeStructureSetup(input: {
  setupId: string;
  idempotencyKey: string;
  rows: Partial<SetupPreviewRow>[];
}): Promise<SetupResult> {
  const response = await api.post<ApiEnvelope<{ result: SetupResult }>>(
    "/society-structure/setup/execute",
    { setupId: input.setupId, confirm: true, rows: input.rows },
    { headers: { "Idempotency-Key": input.idempotencyKey } },
  );
  return response.data.result;
}

export async function getStructureSetupHistory(): Promise<SetupHistoryItem[]> {
  const response = await api.get<ApiEnvelope<{ history?: SetupHistoryItem[] }>>(
    "/society-structure/setup/history",
  );
  return response.data.history ?? [];
}

export async function downloadStructureTemplate(): Promise<void> {
  const token = getAuthToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const filename = "homora-building-flat-template.xlsx";
  const templateUrl = resolveApiUrl("/society-structure/setup/template");
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    [MOBILE_CLIENT_HEADER]: MOBILE_CLIENT_VALUE,
  };
  // Transitional compatibility for deployments that only read the token
  // cookie (mirrors src/api/client.ts); never sent on web.
  if (Platform.OS !== "web") headers.Cookie = `token=${token}`;

  if (Platform.OS === "web") {
    const response = await fetch(templateUrl, { headers });
    if (!response.ok) throw new Error("Could not download the Excel template.");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }
  const target = `${FileSystem.cacheDirectory ?? ""}${filename}`;
  const response = await FileSystem.downloadAsync(templateUrl, target, { headers });
  if (response.status < 200 || response.status >= 300) throw new Error("Could not download the Excel template.");
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert("Template downloaded", `The template is available in app storage at ${response.uri}.`);
    return;
  }
  await Sharing.shareAsync(response.uri, { mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", dialogTitle: "Save or share HOMORA template" });
}
