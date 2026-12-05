export type AccountRole = "admin" | "resident";
export type MembershipRole = "owner" | "admin" | "resident";

export type MaintenanceStatus = "pending" | "paid" | "overdue";

export type PaymentMethod = "upi" | "bank_transfer" | "cash" | "other";

export type SocietySummary = {
  _id: string;
  name: string;
  slug: string;
  role: MembershipRole;
  flat?: string | null;
};

export type SocietyListItem = {
  _id: string;
  name: string;
  slug: string;
  role: MembershipRole;
  flat?: string | null;
};

export type ActiveSociety = {
  _id: string;
  name: string;
  slug: string;
  role?: MembershipRole;
  flat?: string | null;
};

export type CurrentSociety = {
  _id: string;
  name: string;
  slug: string;
  inviteCode?: string;
  address?: string | null;
  monthlyMaintenance?: number | null;
  role: MembershipRole;
  flat?: string | null;
};

export type Profile = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: AccountRole;
  platformAdmin?: boolean;
  activeSocietyId?: string | null;
  activeSociety?: SocietySummary | ActiveSociety | null;
  societies?: SocietySummary[];
  createdAt?: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  phone?: string;
  address?: string;
  activeSocietyId?: string | null;
  activeSociety?: SocietySummary | ActiveSociety | null;
  societies?: SocietySummary[];
};

export type MaintenanceRecord = {
  _id: string;
  userId: string;
  monthlyAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: MaintenanceStatus;
  paidAt?: string | null;
  paymentMethod?: string | null;
  createdAt?: string;
};

export type Invoice = {
  _id: string;
  invoiceNumber: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: "unpaid" | "paid" | "overdue";
};

export type ProfileResponse = {
  profile: Profile;
};

export type PendingResponse = {
  totalPending: number;
  monthlyAmount: number;
  nextDueDate: string | null;
  maintenance: MaintenanceRecord[];
};

export type HistoryResponse = {
  history: MaintenanceRecord[];
};

export type InvoiceResponse = {
  invoice: Invoice | null;
  maintenance: MaintenanceRecord;
};

export type PaymentResponse = {
  amount: number;
  transactionId: string;
};

export type ChatConfirmation = {
  id: string;
  amount: number;
  maintenanceId: string;
};

export type ChatToolCall = {
  name: string;
  status: "success" | "error" | "unauthorized" | "unknown";
};

export type ChatSource = "rag" | "tool" | "both" | "none" | "confirmation";

export type ChatResponse = {
  message: string;
  /** OpenUI Lang program. Rendered by the safe client-side parser. */
  ui?: string | null;
  toolCalls?: ChatToolCall[];
  source?: ChatSource;
  confirmation?: ChatConfirmation | null;
  payment?: PaymentResponse & { method?: PaymentMethod | string };
};

export type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type SocietyMember = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  flat?: string | null;
  role: MembershipRole;
  joinedAt?: string | null;
};

export type MemberLookupUser = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  alreadyMember?: boolean;
};

export type AdminUser = SocietyMember;

export type AdminMaintenanceRecord = Omit<MaintenanceRecord, "userId"> & {
  userId:
    | string
    | {
        _id: string;
        name: string;
        email: string;
        address?: string;
      };
};

export type UsersResponse = {
  users?: AdminUser[];
  members?: AdminUser[];
  inviteCode?: string;
};

export type MembersResponse = {
  members: SocietyMember[];
  inviteCode?: string;
};

export type AdminMaintenanceResponse = {
  maintenance: AdminMaintenanceRecord[];
};

export type CreateMaintenanceResponse = {
  maintenance: MaintenanceRecord;
};

export type UpdateRoleResponse = {
  user?: SocietyMember;
  membership?: { _id?: string; userId?: string; role: MembershipRole; flat?: string | null };
};

export type ApiEnvelope<T> = T & {
  success: boolean;
  message?: string;
};

export type LoginUser = AuthUser;

export type LoginResponse = {
  token: string | null;
  user?: LoginUser;
  message?: string;
};

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  societyMode: "create" | "join";
  societyName?: string;
  inviteCode?: string;
};

export type SignupResponse = {
  user: AuthUser;
  society?: { name: string; role: MembershipRole } | null;
  message?: string;
};

export type UpdateProfileInput = {
  name?: string;
  phone?: string;
  address?: string;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export type SocietiesResponse = {
  societies: SocietySummary[];
  activeSocietyId?: string | null;
};

export type SocietyChatSender = {
  _id: string;
  name: string;
  role: MembershipRole;
};

export type SocietyChatMessage = {
  _id: string;
  text: string;
  sender: SocietyChatSender;
  createdAt: string;
};

export type SocietyChatMessagesResponse = {
  messages: SocietyChatMessage[];
};

export type SocietyChatMessageResponse = {
  message: SocietyChatMessage;
};

export type BillStatus = "draft" | "issued" | "partially_paid" | "paid" | "overdue" | "cancelled";

export type Bill = {
  _id: string;
  billNumber: string;
  societyId: string;
  userId: string;
  billingPeriod: string;
  principalPaise: number;
  interestPaise: number;
  penaltyPaise: number;
  paidPrincipalPaise: number;
  paidInterestPaise: number;
  paidPenaltyPaise: number;
  waivedInterestPaise: number;
  waivedPenaltyPaise: number;
  outstandingPaise: number;
  dueDate: string;
  issueDate: string;
  status: BillStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type GenerateBillsInput = {
  billingPeriod: string;
  amount: number;
  dueDate: string;
  userIds?: string[];
  preview?: boolean;
};

export type GenerateBillsResponse = {
  preview?: Bill[];
  created: number;
  failed: { userId: string; reason: string }[];
  replayed?: boolean;
  idempotencyKey?: string;
};

export type InterestConfig = {
  _id: string;
  societyId: string;
  version: number;
  annualRateBasisPoints: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  gracePeriodDays: number;
  dayCountConvention: "actual/365" | "actual/360" | "30/360";
  roundingPolicy: "round" | "floor" | "ceil";
  description?: string;
  createdBy: string;
  createdAt: string;
};

export type InterestPreview = {
  billId: string;
  asOfDate: string;
  principalPaise: number;
  interestRateAnnual: number;
  days: number;
  interestPaise: number;
  configVersion: number;
};

export type InterestCalculation = {
  _id: string;
  billId: string;
  societyId: string;
  userId: string;
  configVersion: number;
  asOfDate: string;
  principalPaise: number;
  interestPaise: number;
  interestRateAnnual: number;
  days: number;
  dayCountConvention: string;
  roundingPolicy: string;
  status: "active" | "waived" | "reversed";
  actorId: string;
  reason?: string;
  createdAt: string;
  waivedAt?: string;
  waivedBy?: string;
  waiverReason?: string;
  reversedAt?: string;
  reversedBy?: string;
  reversalReason?: string;
};

export type InterestHistory = {
  calculations: InterestCalculation[];
  waivers: InterestCalculation[];
};

export type InterestWaiverInput = {
  billId: string;
  amount: number;
  reason: string;
  calculationId?: string;
};

export type InterestReversalInput = {
  allocationId: string;
  reason: string;
};

export type PenaltyConfig = {
  _id: string;
  societyId: string;
  version: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  mode: "fixed" | "percent";
  fixedAmountPaise: number;
  percentBasisPoints: number;
  gracePeriodDays: number;
  description?: string;
  createdBy: string;
  createdAt: string;
};

export type PenaltyCharge = {
  _id: string;
  societyId: string;
  billId: string;
  userId: string;
  configVersion: number;
  status: "active" | "superseded" | "waived" | "adjusted";
  asOfDate: string;
  chargeDate: string;
  principalAtCalculationPaise: number;
  amountPaise: number;
  originalAmountPaise: number;
  waivedAmountPaise: number;
  calculationReference: string;
  reason?: string;
  actorId: string;
  requestId?: string;
  waivedAt?: string;
  waivedBy?: string;
  waiverReason?: string;
  adjustedAt?: string;
  adjustedBy?: string;
  adjustmentReason?: string;
  createdAt: string;
  updatedAt: string;
};

export type Notification = {
  _id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  relatedId?: string;
  relatedType?: string;
};

export type NotificationsResponse = {
  notifications: Notification[];
};

export type CollectionReport = {
  totalBilledPaise: number;
  totalCollectedPaise: number;
  totalOutstandingPaise: number;
  collectionRate: number;
};

export type MemberOutstanding = {
  _id: string;
  name: string;
  email: string;
  flat: string;
  totalOutstandingPaise: number;
  overdueCount: number;
  oldestDueDate: string | null;
};

export type MemberOutstandingReport = {
  members: MemberOutstanding[];
};

export type AgingBucket = {
  bucket: string;
  count: number;
  amountPaise: number;
};

export type AgingReport = {
  buckets: AgingBucket[];
};

export type FinancialPeriod = {
  _id: string;
  societyId: string;
  financialYear: string;
  month: number;
  periodStart: string;
  periodEnd: string;
  status: "open" | "locked";
  lockedAt?: string;
  lockedBy?: string;
};

export type FinancialPeriodsResponse = {
  periods: FinancialPeriod[];
  total: number;
  page: number;
  limit: number;
};

export type OverrideOperation =
  | "bill_generation"
  | "bill_modification"
  | "payment_recording"
  | "payment_reversal"
  | "interest_calculation"
  | "interest_waiver"
  | "penalty_application"
  | "penalty_waiver"
  | "balance_restoration"
  | "financial_correction";

export type OverrideRequest = {
  _id: string;
  societyId: string;
  financialPeriodId: string;
  requestedBy: string;
  requestedOperation: OverrideOperation;
  reason: string;
  affectedRecords: string[];
  status: "pending" | "approved" | "rejected" | "expired" | "used";
  expiresAt: string;
  maxUses: number;
  useCount: number;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewReason?: string;
  createdAt: string;
  updatedAt: string;
};

export type OverrideRequestInput = {
  financialPeriodId: string;
  operation: OverrideOperation;
  reason: string;
  affectedRecordIds?: string[];
  maxUses?: number;
  expiresInHours?: number;
};

export type OverrideRequestsResponse = {
  requests: OverrideRequest[];
  total: number;
  page: number;
  limit: number;
};

export type OverrideReviewInput = {
  requestId: string;
  action: "approve" | "reject";
  reason: string;
  maxUses?: number;
  expiresInHours?: number;
};

export type PlatformSociety = {
  _id: string;
  name: string;
  slug: string;
  inviteCode: string;
  address?: string;
  monthlyMaintenance: number;
  ownerId: string;
  createdAt: string;
  memberCount?: number;
  status?: string;
};

export type PlatformSocietyDetail = PlatformSociety & {
  owner: { _id: string; name: string; email: string };
  members: { _id: string; name: string; email: string; role: MembershipRole; flat?: string }[];
};

export type PlatformFinancials = {
  totalBilledPaise: number;
  totalCollectedPaise: number;
  totalOutstandingPaise: number;
  interestCollectedPaise: number;
  interestOutstandingPaise: number;
  penaltyCollectedPaise: number;
  penaltyOutstandingPaise: number;
  collectionRate: number;
};

export type PlatformPayment = {
  _id: string;
  societyId: string;
  userId: string;
  billId?: string;
  amountPaise: number;
  paymentMethod: string;
  transactionId?: string;
  status: "pending" | "verified" | "rejected" | "reversed";
  paymentDate: string;
  verifiedAt?: string;
  verifiedBy?: string;
  rejectionReason?: string;
  createdAt: string;
};

export type PlatformPaymentsResponse = {
  payments: PlatformPayment[];
  total: number;
  page: number;
  limit: number;
};

export type PlatformInterest = InterestCalculation & { societyName: string; memberName: string };

export type PlatformWaiver = InterestCalculation & { societyName: string; memberName: string };

export type PlatformReversal = InterestCalculation & { societyName: string; memberName: string };

export type PlatformAuditLog = {
  _id: string;
  societyId: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  reason?: string;
  requestId?: string;
  createdAt: string;
};

export type PlatformUsersResponse = {
  users: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    address?: string;
    role: AccountRole;
    platformAdmin: boolean;
    activeSocietyId?: string;
    societies: SocietySummary[];
    createdAt: string;
  }[];
  total: number;
  page: number;
  limit: number;
};

export type PlatformAnalytics = {
  totalSocieties: number;
  totalMembers: number;
  totalBilledPaise: number;
  totalCollectedPaise: number;
  totalOutstandingPaise: number;
  averageCollectionRate: number;
  societiesByStatus: Record<string, number>;
  monthlyTrends: { month: string; billed: number; collected: number }[];
};

export type PlatformAlert = {
  _id: string;
  type: string;
  societyId: string;
  societyName: string;
  message: string;
  severity: "info" | "warning" | "critical";
  acknowledged: boolean;
  createdAt: string;
};

export type PlatformHealth = {
  status: "healthy" | "degraded" | "down";
  checks: Record<string, { status: string; message?: string }>;
  timestamp: string;
};
