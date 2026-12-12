import { api } from "@/api/client";
import type {
  ApiEnvelope,
  PlatformAlertsResponse,
  PlatformAnalytics,
  PlatformAuditResponse,
  PlatformBillsResponse,
  GenerateBillsInput,
  GenerateBillsResponse,
  PlatformDashboard,
  PlatformHealth,
  PlatformInterestResponse,
  PlatformPaymentsResponse,
  PlatformReversalsResponse,
  PlatformSocietiesResponse,
  PlatformSocietyDetail,
  PlatformSocietyFinancials,
  PlatformUser,
  PlatformUsersResponse,
  PlatformWaiversResponse,
} from "@/types/api";

export async function getPlatformDashboard(): Promise<PlatformDashboard> {
  const response = await api.get<ApiEnvelope<PlatformDashboard>>(
    "/platform/dashboard"
  );
  return response.data;
}

export async function getPlatformSocieties(params?: {
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformSocietiesResponse> {
  const response = await api.get<ApiEnvelope<PlatformSocietiesResponse>>(
    "/platform/societies",
    { params }
  );
  return response.data;
}

export async function getPlatformSocietyDetail(
  id: string
): Promise<PlatformSocietyDetail> {
  const response = await api.get<ApiEnvelope<PlatformSocietyDetail>>(
    `/platform/societies/${id}`
  );
  return response.data;
}

export async function getPlatformPayments(params?: {
  society?: string;
  user?: string;
  status?: string;
  paymentMethod?: string;
  reference?: string;
  transactionId?: string;
  fromDate?: string;
  toDate?: string;
  minAmount?: number;
  maxAmount?: number;
  page?: number;
  limit?: number;
}): Promise<PlatformPaymentsResponse> {
  const response = await api.get<ApiEnvelope<PlatformPaymentsResponse>>(
    "/platform/payments",
    { params }
  );
  return response.data;
}

export async function getPlatformBills(params?: {
  society?: string;
  status?: string;
  reference?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformBillsResponse> {
  const response = await api.get<ApiEnvelope<PlatformBillsResponse>>(
    "/platform/bills",
    { params }
  );
  return response.data;
}

export async function generatePlatformBills(
  input: GenerateBillsInput & { societyId: string }
): Promise<GenerateBillsResponse> {
  const response = await api.post<ApiEnvelope<GenerateBillsResponse>>(
    "/platform/bills/generate",
    input
  );
  return response.data;
}

export async function verifyPlatformPayment(
  paymentId: string,
  verificationStatus: "verified" | "rejected",
  reason?: string
): Promise<{ verificationStatus: string; verifiedBy?: string; verifiedAt?: string }> {
  const response = await api.patch<ApiEnvelope<{
    verificationStatus: string;
    verifiedBy?: string;
    verifiedAt?: string;
  }>>(`/platform/payments/${paymentId}/verify`, { verificationStatus, reason });
  return response.data;
}

export async function getPlatformInterest(params?: {
  society?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformInterestResponse> {
  const response = await api.get<ApiEnvelope<PlatformInterestResponse>>(
    "/platform/interest",
    { params }
  );
  return response.data;
}

export async function getPlatformWaivers(params?: {
  society?: string;
  actor?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformWaiversResponse> {
  const response = await api.get<ApiEnvelope<PlatformWaiversResponse>>(
    "/platform/waivers",
    { params }
  );
  return response.data;
}

export async function getPlatformReversals(params?: {
  society?: string;
  payment?: string;
  actor?: string;
  allocation?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformReversalsResponse> {
  const response = await api.get<ApiEnvelope<PlatformReversalsResponse>>(
    "/platform/reversals",
    { params }
  );
  return response.data;
}

export async function getPlatformAudit(params?: {
  society?: string;
  action?: string;
  entityType?: string;
  actor?: string;
  entityId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformAuditResponse> {
  const response = await api.get<ApiEnvelope<PlatformAuditResponse>>(
    "/platform/audit",
    { params }
  );
  return response.data;
}

export async function getPlatformUsers(params?: {
  search?: string;
  role?: string;
  platformAdmin?: boolean;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}): Promise<PlatformUsersResponse> {
  const response = await api.get<ApiEnvelope<PlatformUsersResponse>>(
    "/platform/users",
    { params }
  );
  return response.data;
}

export async function getPlatformUserDetail(id: string): Promise<PlatformUser> {
  const response = await api.get<ApiEnvelope<{ user: PlatformUser }>>(
    `/platform/users/${id}`
  );
  return response.data.user;
}

export async function setPlatformAdmin(
  id: string,
  platformAdmin: boolean,
  reason: string
): Promise<{ platformAdmin: boolean }> {
  const response = await api.patch<ApiEnvelope<{ platformAdmin: boolean }>>(
    `/platform/users/${id}/platform-admin`,
    { platformAdmin, reason }
  );
  return response.data;
}

export async function getPlatformAnalytics(params?: {
  society?: string;
  fromDate?: string;
  toDate?: string;
}): Promise<PlatformAnalytics> {
  const response = await api.get<ApiEnvelope<PlatformAnalytics>>(
    "/platform/analytics",
    { params }
  );
  return response.data;
}

export async function getPlatformAlerts(params?: {
  severity?: string;
  category?: string;
  acknowledged?: boolean;
  page?: number;
  limit?: number;
}): Promise<PlatformAlertsResponse> {
  const response = await api.get<ApiEnvelope<PlatformAlertsResponse>>(
    "/platform/alerts",
    { params }
  );
  return response.data;
}

export async function getPlatformSocietyFinancials(id: string): Promise<PlatformSocietyFinancials> {
  const response = await api.get<ApiEnvelope<PlatformSocietyFinancials>>(
    `/platform/societies/${id}/financials`
  );
  return response.data;
}

export async function getPlatformHealth(): Promise<PlatformHealth> {
  const response = await api.get<ApiEnvelope<PlatformHealth>>(
    "/platform/health"
  );
  return response.data;
}
