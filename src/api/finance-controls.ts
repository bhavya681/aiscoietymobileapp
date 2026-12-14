import { api } from "@/api/client";
import type { ApiEnvelope } from "@/types/api";

export type ChargeHead = { _id: string; name: string; description?: string; calculationType: string; amountPaise: number; approvalStatus?: string; effectiveFrom: string; billingFrequency?: string };
export type RateRevision = { _id: string; previousAmountPaise: number; newAmountPaise: number; effectiveDate: string; reason: string; approvalStatus?: string; chargeHeadId?: { name?: string } | string };
export type PaymentConfig = { _id: string; upiId: string; accountHolderName: string; qrPayload: string; paymentInstructions?: string; status: string; revision?: number };
export type ChequeRecord = { _id: string; chequeNumber: string; bank: string; amountPaise: number; chequeDate: string; status: string; remarks?: string; userId?: { name?: string } | string; billId?: { billNumber?: string } | string };
export type AuditQuery = { _id: string; queryNumber: string; description: string; status: string; priority: string; createdAt?: string; raisedBy?: { name?: string } | string; relatedBillId?: { billNumber?: string } | string };

export async function getChargeHeads() {
  const response = await api.get<ApiEnvelope<{ chargeHeads?: ChargeHead[] }>>("/admin/maintenance/charge-heads");
  return response.data.chargeHeads ?? [];
}

export async function createChargeHead(input: { name: string; description?: string; calculationType: string; amountPaise: number; effectiveFrom: string; billingFrequency?: string }) {
  const response = await api.post<ApiEnvelope<{ chargeHead: ChargeHead }>>("/admin/maintenance/charge-heads", input);
  return response.data.chargeHead;
}

export async function getRateRevisions() {
  const response = await api.get<ApiEnvelope<{ revisions?: RateRevision[] }>>("/admin/maintenance/revisions");
  return response.data.revisions ?? [];
}

export async function createRateRevision(input: { chargeHeadId: string; newAmountPaise: number; effectiveDate: string; reason: string; supportingDocumentUrl?: string }) {
  const response = await api.post<ApiEnvelope<{ revision: RateRevision }>>("/admin/maintenance/revisions", input);
  return response.data.revision;
}

export async function getApprovedPaymentConfig() {
  const response = await api.get<ApiEnvelope<{ paymentConfig: PaymentConfig | null }>>("/admin/payment-config");
  return response.data.paymentConfig;
}

export async function submitPaymentConfig(input: { upiId: string; accountHolderName: string; paymentInstructions?: string; bankDetails?: Record<string, string> }) {
  const response = await api.post<ApiEnvelope<{ paymentConfig: PaymentConfig }>>("/admin/payment-config", input);
  return response.data.paymentConfig;
}

export async function getCheques(status?: string) {
  const response = await api.get<ApiEnvelope<{ cheques?: ChequeRecord[] }>>("/payments/cheques", { params: status ? { status } : undefined });
  return response.data.cheques ?? [];
}

export async function createCheque(input: { userId: string; flatId?: string; billId?: string; chequeNumber: string; bank: string; amountPaise: number; chequeDate: string; remarks?: string }) {
  const response = await api.post<ApiEnvelope<{ cheque: ChequeRecord }>>("/payments/cheques", input);
  return response.data.cheque;
}

export async function getAuditQueries(status?: string) {
  const response = await api.get<ApiEnvelope<{ queries?: AuditQuery[] }>>("/admin/audit-queries", { params: status ? { status } : undefined });
  return response.data.queries ?? [];
}

export async function updateAuditQuery(id: string, input: { status: string; note?: string }) {
  const response = await api.patch<ApiEnvelope<{ query: AuditQuery }>>(`/admin/audit-queries/${id}`, input);
  return response.data.query;
}
