import { api } from "@/api/client";
import type { ApiEnvelope } from "@/types/api";

export type ReportGenerateResponse = {
  id: string;
  fileName: string;
  reportType: string;
  mimeType: string;
  generatedAt: string;
  downloadEndpoint: string;
  summary?: {
    recordCount?: number;
    totalOutstanding?: number;
  };
};

export async function generateAiReport(input: {
  prompt: string;
  format?: "pdf";
}): Promise<ReportGenerateResponse> {
  const response = await api.post<ApiEnvelope<ReportGenerateResponse>>(
    "/ai/reports/generate",
    { prompt: input.prompt, format: input.format ?? "pdf" }
  );
  return response.data;
}

export async function getAiReport(id: string): Promise<ReportGenerateResponse> {
  const response = await api.get<ApiEnvelope<ReportGenerateResponse>>(
    `/ai/reports/${id}`
  );
  return response.data;
}

export async function listAiReports(): Promise<ReportGenerateResponse[]> {
  const response = await api.get<ApiEnvelope<ReportGenerateResponse[]>>(
    "/ai/reports"
  );
  return response.data;
}