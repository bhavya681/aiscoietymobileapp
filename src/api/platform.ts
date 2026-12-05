import { api } from "@/api/client";
import type {
  ApiEnvelope,
  PlatformSociety,
  PlatformSocietyDetail,
  PlatformFinancials,
  PlatformPayment,
  PlatformPaymentsResponse,
  PlatformUsersResponse,
  PlatformAnalytics,
  PlatformHealth,
} from "@/types/api";

export async function getPlatformDashboard() {
  const response = await api.get("/platform/dashboard");
  return response.data;
}

export async function getPlatformSocieties(params?: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get<ApiEnvelope<{
    societies: PlatformSociety[];
    total: number;
    page: number;
    limit: number;
  }>>("/platform/societies", { params });
  return response.data;
}

export async function getPlatformSocietyDetail(id: string): Promise<PlatformSocietyDetail> {
  const response = await api.get<ApiEnvelope<{ society: PlatformSocietyDetail }>>(
    `/platform/societies/${id}`
  );
  return response.data.society;
}

export async function getPlatformSocietyFinancials(id: string): Promise<PlatformFinancials> {
  const response = await api.get<ApiEnvelope<{ financials: PlatformFinancials }>>(
    `/platform/societies/${id}/financials`
  );
  return response.data.financials;
}

export async function getPlatformPayments(params?: {
  societyId?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformPaymentsResponse> {
  const response = await api.get<ApiEnvelope<PlatformPaymentsResponse>>(
    "/platform/payments",
    { params }
  );
  return response.data;
}

export async function verifyPlatformPayment(
  paymentId: string,
  action: "approve" | "reject",
  reason?: string
): Promise<PlatformPayment> {
  const response = await api.post<ApiEnvelope<{ payment: PlatformPayment }>>(
    `/platform/payments/${paymentId}/verify`,
    { action, reason }
  );
  return response.data.payment;
}

export async function getPlatformInterest(params?: {
  societyId?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get("/platform/interest", { params });
  return response.data;
}

export async function getPlatformWaivers(params?: {
  societyId?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get("/platform/waivers", { params });
  return response.data;
}

export async function getPlatformReversals(params?: {
  societyId?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get("/platform/reversals", { params });
  return response.data;
}

export async function getPlatformAudit(params?: {
  societyId?: string;
  action?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get("/platform/audit", { params });
  return response.data;
}

export async function getPlatformUsers(params?: {
  search?: string;
  role?: string;
  platformAdmin?: boolean;
  page?: number;
  limit?: number;
}): Promise<PlatformUsersResponse> {
  const response = await api.get<ApiEnvelope<PlatformUsersResponse>>(
    "/platform/users",
    { params }
  );
  return response.data;
}

export async function getPlatformUserDetail(id: string) {
  const response = await api.get(`/platform/users/${id}`);
  return response.data;
}

export async function setPlatformAdmin(
  id: string,
  value: boolean,
  reason?: string
) {
  const response = await api.put(`/platform/users/${id}/platform-admin`, {
    value,
    reason,
  });
  return response.data;
}

export async function getPlatformAnalytics(params?: {
  societyId?: string;
}): Promise<PlatformAnalytics> {
  const response = await api.get<ApiEnvelope<{ analytics: PlatformAnalytics }>>(
    "/platform/analytics",
    { params }
  );
  return response.data.analytics;
}

export async function getPlatformAlerts(params?: {
  societyId?: string;
  severity?: string;
  acknowledged?: boolean;
  page?: number;
  limit?: number;
}) {
  const response = await api.get("/platform/alerts", { params });
  return response.data;
}

export async function getPlatformHealth(): Promise<PlatformHealth> {
  const response = await api.get<ApiEnvelope<{ health: PlatformHealth }>>(
    "/platform/health"
  );
  return response.data.health;
}