import { api } from "@/api/client";
import type { ApiEnvelope } from "@/types/api";

export type WatchmanAssignment = {
  _id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  employeeId: string;
  shiftName: string;
  shiftStart: string;
  shiftEnd: string;
  patrolArea: string;
  active: boolean;
};

export type WatchmanLive = {
  assignmentId: string;
  userId: string;
  name: string;
  employeeId: string;
  shiftName: string;
  patrolArea: string;
  dutyId: string | null;
  dutyStatus: string;
  trackingStatus: string;
  location: { latitude: number; longitude: number; accuracy: number | null; recordedAt: string } | null;
};

export type PatrolCheckpoint = {
  _id: string;
  name: string;
  description: string;
  area: string;
  active: boolean;
  expectedFrequencyMinutes: number;
};

export async function getWatchmanAssignments() {
  const response = await api.get<ApiEnvelope<{ assignments: WatchmanAssignment[] }>>("/admin/security/assignments");
  return response.data.assignments ?? [];
}

export async function assignWatchman(input: { userId: string; employeeId?: string; shiftName?: string; shiftStart?: string; shiftEnd?: string; patrolArea?: string }) {
  const response = await api.post<ApiEnvelope<{ assignment: WatchmanAssignment }>>("/admin/security/assignments", input);
  return response.data.assignment;
}

export async function updateWatchmanAssignment(id: string, input: { active?: boolean; reason?: string }) {
  const response = await api.patch<ApiEnvelope<{ assignment: WatchmanAssignment }>>(`/admin/security/assignments/${id}`, input);
  return response.data.assignment;
}

export async function getWatchmanLive() {
  const response = await api.get<ApiEnvelope<{ watchmen: WatchmanLive[] }>>("/admin/security/live");
  return response.data.watchmen ?? [];
}

export async function getPatrolCheckpoints() {
  const response = await api.get<ApiEnvelope<{ checkpoints: PatrolCheckpoint[] }>>("/admin/security/checkpoints");
  return response.data.checkpoints ?? [];
}

export async function createPatrolCheckpoint(input: { name: string; area?: string; description?: string }) {
  const response = await api.post<ApiEnvelope<{ checkpoint: PatrolCheckpoint & { token?: string } }>>("/admin/security/checkpoints", input);
  return response.data.checkpoint;
}

export async function updatePatrolCheckpoint(id: string, input: { active?: boolean }) {
  const response = await api.patch<ApiEnvelope<{ checkpoint: PatrolCheckpoint }>>(`/admin/security/checkpoints/${id}`, input);
  return response.data.checkpoint;
}

export type GuardDuty = { _id: string; status: string; shiftName?: string; startTime?: string; endTime?: string } | null;

export async function getCurrentGuardDuty() {
  const response = await api.get<ApiEnvelope<{ duty: GuardDuty }>>("/guard/duty/current");
  return response.data.duty;
}

export async function startGuardDuty(position?: { latitude: number; longitude: number; accuracy?: number }) {
  const response = await api.post<ApiEnvelope<{ duty: GuardDuty }>>("/guard/duty/start", position ?? {});
  return response.data.duty;
}

export async function endGuardDuty(position?: { latitude: number; longitude: number; accuracy?: number }) {
  const response = await api.post<ApiEnvelope<{ duty: GuardDuty }>>("/guard/duty/end", position ?? {});
  return response.data.duty;
}

export async function syncGuardLocation(input: { dutyId: string; latitude: number; longitude: number; accuracy?: number }) {
  await api.post("/guard/location", { ...input, recordedAt: new Date().toISOString(), idempotencyKey: `mobile-${input.dutyId}-${Date.now()}`, source: "mobile" });
}

export async function scanGuardCheckpoint(input: { dutyId: string; token: string; latitude: number; longitude: number; accuracy?: number }) {
  const response = await api.post<ApiEnvelope<{ checkpoint: { _id: string; name: string } }>>("/guard/checkpoints/scan", { ...input, scannedAt: new Date().toISOString() });
  return response.data.checkpoint;
}

export type SecurityFlat = { _id: string; number: string; bhkType: string; building: string; wing: string };
export type VisitorRequest = { _id: string; visitorName: string; visitorPhone?: string; deliveryCompany?: string; deliveryCategory?: string; purpose?: string; status: string; requestedAt: string; flatId?: SecurityFlat | string };

export async function getVisitorRequests() {
  const response = await api.get<ApiEnvelope<{ requests: VisitorRequest[] }>>("/security/visitors");
  return response.data.requests ?? [];
}

export async function getSecurityFlats() {
  const response = await api.get<ApiEnvelope<{ flats: SecurityFlat[] }>>("/security/flats");
  return response.data.flats ?? [];
}

export async function createVisitorRequest(input: { flatId: string; visitorName: string; visitorPhone?: string; deliveryCompany?: string; deliveryCategory?: "visitor" | "delivery"; purpose?: string }) {
  const response = await api.post<ApiEnvelope<{ request: VisitorRequest }>>("/security/visitors", input);
  return response.data.request;
}

export async function updateVisitorRequest(id: string, action: "approve" | "reject" | "entry" | "exit") {
  const response = await api.patch<ApiEnvelope<{ request: VisitorRequest }>>(`/security/visitors/${id}`, { action });
  return response.data.request;
}
