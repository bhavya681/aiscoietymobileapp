import { api } from "@/api/client";
import type {
  ApiEnvelope,
  CollectionReport,
  MemberOutstandingReport,
  AgingReport,
} from "@/types/api";

export async function getCollectionReport(): Promise<CollectionReport> {
  const response = await api.get<ApiEnvelope<CollectionReport>>(
    "/admin/reports/collection"
  );

  return response.data;
}

export async function getMemberOutstandingReport(): Promise<MemberOutstandingReport> {
  const response = await api.get<ApiEnvelope<MemberOutstandingReport>>(
    "/admin/reports/member-outstanding"
  );

  return response.data;
}

export async function getAgingReport(): Promise<AgingReport> {
  const response = await api.get<ApiEnvelope<AgingReport>>(
    "/admin/reports/aging"
  );

  return response.data;
}

export async function exportCollectionReportCsv(): Promise<Blob> {
  const response = await api.get("/admin/reports/collection/export", {
    responseType: "blob",
  });

  return response.data as Blob;
}

export async function exportMemberOutstandingCsv(): Promise<Blob> {
  const response = await api.get("/admin/reports/member-outstanding/export", {
    responseType: "blob",
  });

  return response.data as Blob;
}

export async function exportAgingReportCsv(): Promise<Blob> {
  const response = await api.get("/admin/reports/aging/export", {
    responseType: "blob",
  });

  return response.data as Blob;
}