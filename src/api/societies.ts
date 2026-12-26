import { api } from "@/api/client";
import {
  SOCIETY_CHAT_PAGE_SIZE,
} from "@/constants/config";
import type {
  ApiEnvelope,
  CurrentSociety,
  MemberLookupUser,
  MembershipRole,
  SocietyChatMessage,
  SocietyChatMessageResponse,
  SocietyChatMessagesResponse,
  SocietyListItem,
  SocietyMember,
  SocietySummary,
  SocietyBuilding,
  AssociationRelationship,
} from "@/types/api";

export type JoinSocietyResult = {
  society: SocietySummary;
  pendingApproval?: boolean;
  request?: { _id: string; flatId: string; status: string };
};

export type SocietyRoleApplication = {
  _id: string;
  requestedRole: string;
  applicationType: "resident" | "role";
  status: "pending" | "under_review" | "approved" | "rejected" | "cancelled" | "revoked";
  reason?: string;
  applicantId?: string;
  applicant?: { _id?: string; name: string; email: string; phone?: string };
  society?: { _id: string; name: string };
  contact?: string;
  reviewedAt?: string | null;
  createdAt?: string;
  reviewReason?: string;
};

export type AvailableRole = {
  role: string;
  label: string;
  description: string;
  responsibilities: string[];
  permissions: string[];
  open: boolean;
  pending: boolean;
};

export type RoleApplicationOptions = {
  society: { _id: string; name: string };
  currentRole: string;
  roles: AvailableRole[];
};

export async function getRoleApplications(
  mine = false,
  status?: SocietyRoleApplication["status"]
): Promise<SocietyRoleApplication[]> {
  const params = new URLSearchParams();
  if (mine) params.set("mine", "1");
  if (status) params.set("status", status);
  const response = await api.get<ApiEnvelope<{ applications?: SocietyRoleApplication[] }>>(
    `/societies/role-applications${params.toString() ? `?${params.toString()}` : ""}`
  );
  return response.data.applications ?? [];
}

export async function getRoleApplicationOptions(): Promise<RoleApplicationOptions> {
  const response = await api.get<ApiEnvelope<RoleApplicationOptions>>(
    "/societies/role-applications?options=1"
  );
  return response.data;
}

export async function submitRoleApplication(input: {
  inviteCode?: string;
  requestedRole: string;
  reason?: string;
  contact?: string;
  flatId?: string;
  relationship?: string;
  details?: Record<string, unknown>;
}): Promise<SocietyRoleApplication> {
  const response = await api.post<ApiEnvelope<{ application: SocietyRoleApplication }>>(
    "/societies/role-applications", input
  );
  return response.data.application;
}

export async function reviewRoleApplication(applicationId: string, action: "approve" | "reject" | "revoke", reason?: string): Promise<void> {
  await api.patch(`/societies/role-applications/${applicationId}`, { action, reason });
}

export type JoinSocietyPreview = {
  society: { _id: string; name: string; slug: string };
  hierarchy: SocietyBuilding[];
};

export async function getSocieties(): Promise<{
  societies: SocietySummary[];
  activeSocietyId: string | null;
}> {
  const response = await api.get<
    ApiEnvelope<{ societies?: SocietySummary[]; activeSocietyId?: string | null }>
  >("/societies");

  return {
    societies: response.data.societies ?? [],
    activeSocietyId: response.data.activeSocietyId ?? null,
  };
}

export async function createSociety(input: {
  name: string;
  address?: string;
}): Promise<SocietyListItem & { inviteCode?: string }> {
  const response = await api.post<
    ApiEnvelope<{ society: SocietyListItem & { inviteCode?: string } }>
  >("/societies", input);

  return response.data.society;
}

export async function getJoinSocietyPreview(inviteCode: string): Promise<JoinSocietyPreview> {
  const response = await api.get<ApiEnvelope<JoinSocietyPreview>>("/societies/join", {
    params: { inviteCode: inviteCode.trim().toUpperCase() },
  });
  return response.data;
}

export async function joinSociety(input: { inviteCode: string; flatId: string; relationship: AssociationRelationship }): Promise<JoinSocietyResult> {
  const response = await api.post<ApiEnvelope<JoinSocietyResult>>(
    "/societies/join",
    input
  );

  return response.data;
}

export async function switchSociety(societyId: string): Promise<string> {
  const response = await api.post<ApiEnvelope<{ societyId: string }>>(
    "/societies/switch",
    { societyId }
  );

  return response.data.societyId;
}

export async function getCurrentSociety(): Promise<{
  society: CurrentSociety;
  canManage: boolean;
}> {
  const response = await api.get<
    ApiEnvelope<{ society: CurrentSociety; canManage?: boolean }>
  >("/societies/current");

  return {
    society: response.data.society,
    canManage: response.data.canManage ?? false,
  };
}

export async function updateCurrentSociety(input: {
  name?: string;
  address?: string;
  monthlyMaintenance?: number;
}): Promise<{ society: CurrentSociety; canManage: boolean }> {
  const response = await api.patch<
    ApiEnvelope<{ society: CurrentSociety; canManage?: boolean }>
  >("/societies/current", input);

  return {
    society: response.data.society,
    canManage: response.data.canManage ?? true,
  };
}

export async function getSocietyMembers(): Promise<{
  members: SocietyMember[];
  inviteCode?: string;
}> {
  const response = await api.get<
    ApiEnvelope<{ members?: SocietyMember[]; inviteCode?: string }>
  >("/societies/members");

  return {
    members: response.data.members ?? [],
    inviteCode: response.data.inviteCode,
  };
}

export async function lookupMember(
  email: string
): Promise<MemberLookupUser | null> {
  const response = await api.get<
    ApiEnvelope<{ user?: MemberLookupUser | null }>
  >(`/societies/members/lookup`, { params: { email } });

  return response.data.user ?? null;
}

export async function addSocietyMember(input: {
  email: string;
  role: "resident" | "admin";
  flat?: string;
}): Promise<SocietyMember> {
  const response = await api.post<ApiEnvelope<{ member: SocietyMember }>>(
    "/societies/members",
    input
  );

  return response.data.member;
}

export async function updateSocietyMember(
  userId: string,
  input: { role?: "admin" | "resident"; flat?: string }
): Promise<{ _id?: string; userId?: string; role: MembershipRole; flat?: string | null }> {
  const response = await api.patch<
    ApiEnvelope<{ membership: { _id?: string; userId?: string; role: MembershipRole; flat?: string | null } }>
  >(`/societies/members/${userId}`, input);

  return response.data.membership;
}

export async function removeSocietyMember(userId: string): Promise<void> {
  await api.delete(`/societies/members/${userId}`);
}

export async function getSocietyChatMessages(input?: {
  since?: string | null;
  limit?: number;
}): Promise<SocietyChatMessagesResponse> {
  const response = await api.get<ApiEnvelope<SocietyChatMessagesResponse>>(
    "/societies/chat/messages",
    {
      params: {
        ...(input?.since ? { since: input.since } : {}),
        limit: input?.limit ?? SOCIETY_CHAT_PAGE_SIZE,
      },
    }
  );

  return {
    messages: response.data.messages ?? [],
  };
}

export async function sendSocietyChatMessage(
  text: string
): Promise<SocietyChatMessage> {
  const response = await api.post<ApiEnvelope<SocietyChatMessageResponse>>(
    "/societies/chat/messages",
    { text }
  );

  return response.data.message;
}
