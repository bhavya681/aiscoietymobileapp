import { api } from "@/api/client";
import type {
  AdminMaintenanceRecord,
  AdminMaintenanceResponse,
  AdminUser,
  ApiEnvelope,
  CreateMaintenanceResponse,
  MaintenanceRecord,
  MembershipRole,
  SocietyMember,
  SocietyPaymentsResponse,
  UpdateRoleResponse,
  UsersResponse,
} from "@/types/api";

export async function getUsers(): Promise<{ members: AdminUser[]; inviteCode?: string }> {
  const response = await api.get<ApiEnvelope<UsersResponse>>("/admin/users");

  return {
    members: response.data.members ?? response.data.users ?? [],
    inviteCode: response.data.inviteCode,
  };
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/admin/users/${id}`);
}

export async function updateUserRole(
  id: string,
  role: "admin" | "resident"
): Promise<SocietyMember | { _id?: string; role: MembershipRole; flat?: string | null }> {
  const response = await api.put<ApiEnvelope<UpdateRoleResponse>>(
    `/admin/users/${id}/role`,
    { role }
  );

  return response.data.membership ?? response.data.user ?? { role };
}

export async function getAdminMaintenance(): Promise<
  AdminMaintenanceRecord[]
> {
  const response = await api.get<ApiEnvelope<AdminMaintenanceResponse>>(
    "/admin/maintenance"
  );

  return response.data.maintenance ?? [];
}

export async function getAdminPayments(params?: {
  status?: string;
  paymentMethod?: string;
  reference?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}): Promise<SocietyPaymentsResponse> {
  const response = await api.get<ApiEnvelope<SocietyPaymentsResponse>>(
    "/admin/payments",
    { params }
  );
  return response.data;
}

export async function createMaintenance(input: {
  userId: string;
  amount: number;
  dueDate: string;
}): Promise<MaintenanceRecord> {
  const response = await api.post<ApiEnvelope<CreateMaintenanceResponse>>(
    "/admin/maintenance",
    input
  );

  return response.data.maintenance;
}

export async function updateAdminMaintenance(
  id: string,
  input: { amount?: number; pendingAmount?: number; dueDate?: string; status?: "pending" | "paid" | "overdue"; paymentMethod?: string }
): Promise<MaintenanceRecord> {
  const response = await api.patch<ApiEnvelope<{ maintenance: MaintenanceRecord }>>(
    `/admin/maintenance/${id}`,
    input
  );
  return response.data.maintenance;
}

export async function deleteAdminMaintenance(id: string): Promise<void> {
  await api.delete(`/admin/maintenance/${id}`);
}

export async function getFinancialSummary() {
  const response = await api.get('/admin/financial-summary');
  return response.data;
}

export async function getAdminCharts() {
  const response = await api.get('/admin/charts');
  return response.data;
}

export async function getAdminSummary() {
  const response = await api.get("/admin/summary");
  return response.data;
}

export async function getMemberOutstandingReport() {
  const response = await api.get("/admin/reports/member-outstanding");
  return response.data;
}

export async function getCollectionReport() {
  const response = await api.get("/admin/reports/collection");
  return response.data;
}

export async function getAgingReport() {
  const response = await api.get("/admin/reports/aging");
  return response.data;
}

export async function getAuditLogs(params?: {
  action?: string;
  entityType?: string;
  actorId?: string;
  page?: number;
  limit?: number;
}) {
  const response = await api.get("/audit-logs", { params });
  return response.data;
}

