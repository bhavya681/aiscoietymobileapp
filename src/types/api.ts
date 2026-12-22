export type AccountRole = "admin" | "resident";
export type MembershipRole =
  | "owner"
  | "admin"
  | "chairman"
  | "secretary"
  | "treasurer"
  | "accountant"
  | "internal_auditor"
  | "external_auditor"
  | "watchman"
  | "resident";

export type MaintenanceStatus = "pending" | "paid" | "overdue";

export type PaymentMethod = "upi" | "bank_transfer" | "cash" | "other";

export type SocietySummary = {
  _id: string;
  name: string;
  slug: string;
  role: MembershipRole;
  flat?: string | null;
  status?: "active" | "invited";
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
  activeFlatId?: string | null;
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
  activeFlatId?: string | null;
  activeSociety?: SocietySummary | ActiveSociety | null;
  societies?: SocietySummary[];
};

export type MaintenanceRecord = {
  _id: string;
  userId: string;
  societyId?: string | null;
  billId?: string | null;
  flatId?: string | null;
  flatNumber?: string | null;
  buildingName?: string | null;
  wingName?: string | null;
  billingPeriod?: string;
  monthlyAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: MaintenanceStatus;
  paidAt?: string | null;
  paymentMethod?: string | null;
  paymentId?: string | null;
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
  paymentId?: string | null;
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

export type ChatReport = {
  id?: string;
  reportType: string;
  title: string;
  filename: string;
  downloadPath: string;
  generatedAt: string;
  periodLabel?: string;
  societyName: string;
  rowCount: number;
  summary?: { label: string; value: string }[];
  notes?: string | null;
};

export type ChatResponse = {
  message: string;
  /** OpenUI Lang program. Rendered by the safe client-side parser. */
  ui?: string | null;
  toolCalls?: ChatToolCall[];
  source?: ChatSource;
  confirmation?: ChatConfirmation | null;
  report?: ChatReport | null;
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
  flatId?: string;
  relationship?: AssociationRelationship;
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

export type FlatStatus = "vacant" | "occupied" | "pending_approval";
export type AssociationRelationship =
  | "owner"
  | "tenant"
  | "family_member"
  | "authorized_occupant";
export type AssociationStatus = "pending" | "approved" | "rejected";

export type Occupancy = "owner_occupied" | "rented" | "vacant" | "unknown";

export type FlatCreateInput = {
  number: string;
  bhkType: string;
  carpetArea?: number | null;
  builtupArea?: number | null;
  occupancyStatus?: Occupancy | null;
  parkingAvailable?: boolean | null;
  parkingSlots?: number | null;
  parkingType?: string | null;
  parkingNumber?: string | null;
};

export type MaintenanceCreateInput = {
  enabled: boolean;
  calculationType: "fixed" | "per_sqft";
  areaBasis?: "carpet" | "builtup" | null;
  amount: number;
  parkingChargePerSlot?: number;
  rentalSurchargePercent?: number;
};

export type SocietyFlat = {
  _id: string;
  societyId?: string;
  buildingId?: string | { _id: string; name: string };
  wingId?: string | { _id: string; name: string };
  number: string;
  bhkType: string;
  carpetArea?: number | null;
  builtupArea?: number | null;
  occupancyStatus?: Occupancy | null;
  status: FlatStatus;
  active: boolean;
  parkingAvailable?: boolean | null;
  parkingSlots?: number | null;
  parkingType?: string | null;
  parkingNumber?: string | null;
};

export type SocietyWing = {
  _id: string;
  name: string;
  active: boolean;
  buildingId: string;
  flats: SocietyFlat[];
};

export type SocietyBuilding = {
  _id: string;
  name: string;
  details?: string;
  active: boolean;
  wings: SocietyWing[];
};

export type FlatAssociation = {
  _id: string;
  societyId: string;
  flatId: SocietyFlat | string;
  userId?: SocietyMember | string;
  relationship: AssociationRelationship;
  status: AssociationStatus;
  isPrimary?: boolean;
  remarks?: string;
  requestedAt?: string;
  createdAt?: string;
  reviewedAt?: string | null;
};

export type MyFlat = FlatAssociation & {
  flatId: SocietyFlat;
  buildingName?: string;
  wingName?: string;
};

export type MyFlatsResponse = {
  society: CurrentSociety;
  flats: MyFlat[];
  associations: FlatAssociation[];
  bills: Bill[];
  maintenance: MaintenanceRecord[];
};

export type SocietyHierarchyResponse = { hierarchy: SocietyBuilding[] };

export type MaintenanceConfiguration = {
  _id: string;
  societyId: string;
  scope: "society" | "building" | "wing" | "flat";
  scopeId?: string | null;
  bhkType: string;
  amountPaise: number;
  amount?: number | null;
  calculationType?: "fixed" | "per_sqft" | null;
  areaBasis?: "carpet" | "builtup" | null;
  parkingChargePerSlotPaise?: number | null;
  parkingChargePerSlot?: number | null;
  rentalSurchargePercent?: number | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  createdAt?: string;
};

export type GenerateFlatBillsInput = {
  billingPeriod: string;
  dueDate: string;
  reason?: string;
  amount?: number;
  flatIds?: string[];
  usePricing?: boolean;
};

export type GenerateFlatBillsResponse = {
  created: { billId: string; flatId: string; flat: string; amountPaise: number }[];
  skipped: string[];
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
  id?: string;
  billNumber: string;
  societyId: string;
  userId: string;
  membershipId?: string;
  flat?: string;
  financialYear?: string;
  billingPeriod: string;
  principalPaise: number;
  interestPaise: number;
  penaltyPaise: number;
  paidPrincipalPaise: number;
  paidInterestPaise: number;
  paidPenaltyPaise: number;
  waivedInterestPaise: number;
  waivedPenaltyPaise: number;
  interestDuePaise?: number;
  penaltyDuePaise?: number;
  outstandingPrincipalPaise?: number;
  outstandingPaise: number;
  totalPayablePaise?: number;
  dueDate: string;
  issueDate: string;
  status: BillStatus;
  reason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  source?: "bill" | "maintenance";
};

export type EligibleBillingMember = {
  userId: string;
  membershipId: string;
  name: string;
  email: string;
  flat: string;
  role: MembershipRole;
};

export type SkippedBillingMember = {
  userId?: string;
  membershipId?: string;
  name?: string;
  reason: string;
};

export type GenerateBillsInput = {
  billingPeriod: string;
  amount: number;
  dueDate: string;
  reason: string;
  userIds?: string[];
  preview?: boolean;
};

export type GenerateBillsResponse = {
  ok: boolean;
  preview: boolean;
  billingPeriod: string;
  eligible: EligibleBillingMember[];
  created: Bill[];
  skipped: SkippedBillingMember[];
  totalAmountPaise: number;
  replayed?: boolean;
  idempotencyKey?: string;
};

export type InterestConfig = {
  id: string;
  societyId: string;
  version: number;
  annualRateBasisPoints: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  gracePeriodDays: number;
  dayCountConvention: "actual/365" | "actual/360" | "30/360";
  roundingPolicy: "round" | "floor" | "ceil";
  description?: string;
  createdBy?: string;
  createdAt?: string;
};

export type InterestPreviewCalculation = {
  formulaVersion: string;
  configured: boolean;
  principalPaise: number;
  periodStart: string | null;
  periodEnd: string;
  firstAccrualDate: string | null;
  openingPrincipalPaise: number;
  totalPrincipalReductionPaise: number;
  closingPrincipalPaise: number;
  chargedDays: number;
  interestPaise: number;
  configVersions: number[];
  dayCountConvention: string;
  roundingPolicy: string;
  annualRateBasisPoints: number | string;
  segments: unknown[];
};

export type InterestPreview = {
  eligible: boolean;
  reason: string;
  bill: Bill;
  calculation: InterestPreviewCalculation;
  alreadyPostedPaise: number;
  incrementalPaise: number;
  interestDuePaise: number;
  totalDuePaise: number;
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
  id: string;
  societyId: string;
  version: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  mode: "fixed" | "percent";
  fixedAmountPaise: number;
  percentBasisPoints: number;
  gracePeriodDays: number;
  description?: string;
  createdBy?: string;
  createdAt?: string;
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

export type PlatformDashboard = {
  overview: {
    totalSocieties: number;
    totalUsers: number;
    activeMembers: number;
    totalBills: number;
    totalBilled: string;
    totalCollected: string;
    totalOutstanding: string;
    totalPayments: number;
    totalPaymentsAmount: string;
    interestCalculations: number;
    interestWaivers: number;
    interestDue: string;
    interestTotal: string;
    interestPaid: string;
    interestWaived: string;
    auditLogs: number;
    legacyMaintenance: { total: number; open: number };
  };
  usersByRole: Record<string, number>;
  societiesByStatus: { maintenance: number; count: number }[];
};

export type PlatformSociety = {
  _id: string;
  name: string;
  slug: string;
  address: string;
  monthlyMaintenance: number;
  createdAt: string;
  owner: { _id: string; name: string; email: string } | null;
  memberCount: number;
  billCount: number;
  outstandingPaise: number;
  outstanding: string;
  paymentCount: number;
  paymentAmount: string;
};

export type PlatformSocietiesResponse = {
  societies: PlatformSociety[];
  total: number;
  page: number;
  limit: number;
};

export type PlatformSocietyMember = {
  _id: string;
  role: MembershipRole;
  flat: string;
  joinedAt: string;
  user: { _id: string; name: string; email: string; phone?: string };
};

export type PlatformSocietyInterestConfig = {
  _id: string;
  version: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  annualRateBasisPoints: number;
  gracePeriodDays: number;
  dayCountConvention: string;
  roundingPolicy: string;
  description: string;
  createdBy: string;
  createdAt: string;
};

export type PlatformSocietyDetail = {
  society: {
    _id: string;
    name: string;
    slug: string;
    address: string;
    monthlyMaintenance: number;
    createdAt: string;
  };
  members: PlatformSocietyMember[];
  summary: {
    memberCount: number;
    bills: {
      total: number;
      billed: string;
      collected: string;
      outstanding: string;
      interestTotal: string;
      interestPaid: string;
      interestWaived: string;
      interestDue: string;
    };
    payments: { total: number; amount: string };
    interestCalculations: { count: number; totalInterest: string };
    waivers: { count: number; totalWaived: string };
    interestConfigs: PlatformSocietyInterestConfig[];
    auditLogsCount: number;
    maintenance: { total: number; open: number };
  };
};

export type PlatformSocietyFinancials = {
  society: { _id: string; name: string; slug: string };
  periods: FinancialPeriod[];
  overrideRequests: OverrideRequest[];
};

export type PlatformBill = {
  _id: string;
  billNumber: string;
  society: { _id: string; name: string; slug: string } | null;
  user: { _id: string; name: string; email: string } | null;
  flat: string;
  billingPeriod: string;
  financialYear?: string;
  amount: string;
  principalPaise: number;
  paidPrincipalPaise: number;
  outstandingPrincipalPaise: number;
  interestPaise: number;
  paidInterestPaise: number;
  waivedInterestPaise: number;
  penaltyPaise: number;
  paidPenaltyPaise: number;
  waivedPenaltyPaise: number;
  outstandingPaise: number;
  totalPayablePaise: number;
  status: BillStatus;
  paymentStatus: string;
  dueDate: string;
  issueDate: string;
  reason: string;
  createdAt: string;
  updatedAt: string;
};

export type PlatformBillsResponse = {
  bills: PlatformBill[];
  total: number;
  page: number;
  limit: number;
};

export type PlatformPayment = {
  _id: string;
  society: { _id: string; name: string; slug: string } | null;
  user: { _id: string; name: string; email: string } | null;
  flat: string;
  amount: string;
  amountPaise: number;
  paymentMethod: string;
  verificationStatus: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
  transactionId: string | null;
  billNumber: string;
  status: string;
  reversed: boolean;
  reversedAt: string | null;
  reversalReason: string;
  reversalReference: string;
  createdAt: string;
  paymentDate: string;
};

export type PlatformPaymentsResponse = {
  payments: PlatformPayment[];
  total: number;
  page: number;
  limit: number;
};

export type SocietyPaymentsResponse = PlatformPaymentsResponse;

export type PlatformInterestCalculation = {
  _id: string;
  society: { name: string; slug: string };
  bill: { _id: string; billNumber: string };
  user: { name: string; email: string };
  calculationReference: string;
  periodStart: string;
  periodEnd: string;
  asOfDate: string;
  interestGenerated: string;
  formulaVersion: string;
  status: string;
  actor: { name: string; email: string };
  reason: string;
  requestId: string;
  calculationTimestamp: string;
  createdAt: string;
};

export type PlatformInterestResponse = {
  summary: {
    totalInterestGenerated: string;
    totalInterestPaid: string;
    totalInterestWaived: string;
    totalInterestOutstanding: string;
    activeCalculations: number;
  };
  societies: {
    _id: string;
    name: string;
    slug: string;
    interestCalculations: number;
    totalInterestGenerated: string;
    interestConfigCount: number;
    latestConfigVersion: number;
  }[];
  calculations: {
    list: PlatformInterestCalculation[];
    total: number;
    page: number;
    limit: number;
  };
};

export type PlatformWaiver = {
  _id: string;
  society: { name: string; slug: string };
  bill: { _id: string; billNumber: string };
  user: { name: string; email: string };
  calculation: { _id: string; reference: string } | null;
  amount: string;
  amountPaise: number;
  reason: string;
  waiverReference: string;
  actor: { name: string; email: string };
  requestId: string;
  createdAt: string;
};

export type PlatformWaiversResponse = {
  summary: { totalWaivers: number; totalWaivedAmount: string };
  waivers: {
    list: PlatformWaiver[];
    total: number;
    page: number;
    limit: number;
  };
};

export type PlatformReversal = {
  _id: string;
  society: { name: string; slug: string };
  allocation: { _id: string; principal: string; interest: string; total: string };
  payment: { _id: string; transactionId: string };
  bill: { _id: string; billNumber: string };
  user: { name: string; email: string };
  reversedAt: string | null;
  reversalReason: string;
  reversalReference: string;
  reversedBy: { name: string; email: string };
  createdAt: string;
};

export type PlatformReversalsResponse = {
  reversals: {
    list: PlatformReversal[];
    total: number;
    page: number;
    limit: number;
  };
};

export type PlatformAuditLog = {
  _id: string;
  society: { name: string; slug: string };
  actor: { name: string; email: string };
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  reason: string;
  requestId: string;
  createdAt: string;
};

export type PlatformAuditResponse = {
  logs: {
    list: PlatformAuditLog[];
    total: number;
    page: number;
    limit: number;
  };
  filters: {
    actions: string[];
    entityTypes: string[];
    topActors: { actor: { name: string; email: string }; count: number }[];
  };
};

export type PlatformUserSociety = {
  _id: string;
  name: string;
  slug: string;
  role: MembershipRole;
  flat: string;
  status: string;
};

export type PlatformUser = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address: string;
  role: AccountRole;
  platformAdmin: boolean;
  activeSocietyId: string | null;
  activeSociety: { _id: string; name: string; slug: string; role: string } | null;
  societies: PlatformUserSociety[];
  ownedSocieties: { _id: string; name: string; slug: string }[];
  adminSocieties: { _id: string; name: string; slug: string }[];
  createdAt: string;
};

export type PlatformUsersResponse = {
  users: PlatformUser[];
  total: number;
  page: number;
  limit: number;
};

export type PlatformAnalytics = {
  societyGrowth: { month: string; count: number }[];
  userGrowth: { month: string; count: number }[];
  collectionEfficiency: {
    totalBilled: string;
    totalCollected: string;
    totalOutstanding: string;
    collectionRate: string;
  };
  paymentSuccessRate: {
    total: number;
    successful: number;
    failed: number;
    pending: number;
    reversed: number;
    successRate: string;
  };
  overdueRatio: {
    overdueCount: number;
    totalCount: number;
    overdueAmount: string;
    totalOutstanding: string;
    overduePercentage: string;
  };
  interestTrends: { month: string; calculations: number; totalInterest: string }[];
  waiverTrends: { month: string; count: number; totalWaived: string }[];
  reversalTrends: { month: string; count: number; totalReversed: string }[];
  activeSocietiesTrend: {
    _id: string;
    name: string;
    slug: string;
    memberCount: number;
    billCount: number;
    collected: number;
    outstanding: number;
  }[];
  societyComparison: {
    _id: string;
    name: string;
    slug: string;
    memberCount: number;
    billCount: number;
    collected: string;
    outstanding: string;
  }[];
};

export type PlatformAlert = {
  id: string;
  severity: "critical" | "warning" | "info";
  category: string;
  title: string;
  description: string;
  societyId?: string;
  societyName?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  createdAt: string;
  acknowledged: boolean;
};

export type PlatformAlertsResponse = {
  alerts: {
    list: PlatformAlert[];
    total: number;
    page: number;
    limit: number;
  };
  summary: { critical: number; warning: number; info: number };
};

export type PlatformHealth = {
  status: "healthy" | "degraded";
  checks: {
    database: { status: string; latency: string; healthy: boolean };
    memory: { used: number; total: number; external: number };
    uptime: { seconds: number; human: string };
    node: { version: string; platform: string; arch: string };
  };
  timestamp: string;
};
