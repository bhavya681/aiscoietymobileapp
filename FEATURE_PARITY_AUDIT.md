# SocietyAI Mobile App — Feature Parity Audit

## Phase 1: Existing Mobile Features Audit

| Feature Area | Existing Mobile Status | Web API Available | Mobile Work Required |
|---|---|---|---|
| **Authentication** | ✅ Login, signup, logout, session restore via SecureStore | ✅ `/api/users/login`, `/api/users/signup`, `/api/users/logout`, `/api/users/profile` | Minor: Add refresh token handling if needed |
| **Society Context** | ✅ Society switching, membership roles, active society | ✅ `/api/societies`, `/api/societies/current`, `/api/societies/switch` | None |
| **Resident Dashboard** | ✅ Balance card, recent activity, quick actions, society info | ✅ `/api/maintenance/pending`, `/api/maintenance/history` | Enhance: Add principal/interest/penalty breakdown, notifications |
| **Maintenance Bills (Resident)** | ✅ View pending bills, pay full amount, view invoice | ✅ `/api/maintenance/pending`, `/api/maintenance/history`, `/api/maintenance/invoice/[id]`, `/api/maintenance/pay/[id]` | Add: Partial payments, principal/interest/penalty breakdown, overdue status |
| **Payment History (Resident)** | ✅ Filter by period, view receipts | ✅ `/api/maintenance/history` (used as payment history) | Add: Payment verification status, rejection reasons, receipt PDFs |
| **Invoice PDF** | ✅ Client-side PDF generation via expo-print | ✅ `/api/maintenance/invoice/[id]/pdf`, `/api/maintenance/receipt/[id]/pdf` | Replace: Use real backend PDF endpoints |
| **Receipt PDF** | ❌ Not implemented | ✅ `/api/maintenance/receipt/[id]/pdf` | Implement: Download/share backend receipt PDF |
| **Admin Dashboard** | ✅ Ledger view, member management, raise individual bills | ✅ `/api/admin/maintenance` (GET/POST), `/api/admin/users` | Add: Bulk billing, interest config, penalty config, payment verification, reports |
| **Bulk Billing** | ❌ Not implemented | ✅ `/api/billing/generate` (POST/GET) | Implement: Full bulk billing UI with preview, selection, confirmation |
| **Interest Management** | ✅ Implemented (config, preview, calculate, history, waiver, reversal) | ✅ `/api/billing/interest/config` (GET/POST), `/api/billing/interest/preview`, `/api/billing/interest/calculate`, `/api/billing/interest/history`, `/api/billing/interest/waiver`, `/api/billing/interest/reversal` | Done |
| **Penalty Management** | ✅ Implemented (config, apply, waive, adjust) | ✅ `/api/billing/penalty/config` (GET/POST), `/api/billing/penalty/apply`, `/api/billing/penalty/waive`, `/api/billing/penalty/adjust` | Done |
| **Payment Verification** | ✅ Platform admin only (society tab removed) | ✅ `/api/platform/payments/[id]/verify` — no society-admin endpoint exists | Platform-only by design |
| **Financial Reports** | ✅ Implemented (collection, member-outstanding, aging) | ✅ `/api/admin/reports/collection`, `/api/admin/reports/member-outstanding`, `/api/admin/reports/aging` | Done; no CSV export (backend has none) |
| **Financial Period Locking** | ✅ Implemented (periods, lock, override request/review) | ✅ `/api/platform/financial-periods` (GET/POST), `/api/platform/financial-periods/override/request`, `/api/platform/financial-periods/override/review` | Done |
| **Notifications** | ✅ Implemented (list, per-id read, mark-all via per-id PATCH) | ✅ `/api/notifications` (GET), `/api/notifications/[id]` (PATCH) | Done |
| **Platform Main Admin** | ✅ Implemented (dashboard, societies, payments, insights, users, audit, health) | ✅ `/api/platform/*` | Done — `platform-admin-screen.tsx` |
| **Official Branding** | ✅ App name "SocietyAI", official logo, shared theme | ✅ `mainlogo.png` in web public/ | Done |

## Phase 2: Web API Endpoint Discovery Summary

### Resident-Facing Endpoints (Society-Scoped)
- `GET /api/maintenance/pending` — Pending maintenance bills
- `GET /api/maintenance/history` — Payment/bill history
- `GET /api/maintenance/invoice/[id]` — Invoice details
- `GET /api/maintenance/invoice/[id]/pdf` — Invoice PDF (binary)
- `GET /api/maintenance/receipt/[id]/pdf` — Receipt PDF (binary)
- `POST /api/maintenance/pay/[id]` — Submit payment
- `GET /api/billing/[id]` — Bill details (with interest/penalty breakdown)
- `GET /api/notifications` — User notifications
- `PATCH /api/notifications/[id]` — Mark notification read

### Society Admin Endpoints (Require owner/admin role)
- `GET /api/admin/users` — Society members
- `PUT /api/admin/users/[id]/role` — Update member role
- `DELETE /api/admin/users/[id]` — Remove member
- `GET /api/admin/maintenance` — All society maintenance
- `POST /api/admin/maintenance` — Create individual maintenance
- `POST /api/billing/generate` — Bulk bill generation (with preview)
- `GET /api/billing/interest/config` — List interest configurations
- `POST /api/billing/interest/config` — Create interest configuration
- `POST /api/billing/interest/preview` — Preview interest calculation
- `POST /api/billing/interest/calculate` — Apply interest to bill
- `GET /api/billing/interest/history` — Interest calculation/waiver history
- `POST /api/billing/interest/waiver` — Waive interest
- `POST /api/billing/interest/reversal` — Reverse interest
- `GET /api/billing/penalty/config` — List penalty configurations
- `POST /api/billing/penalty/config` — Create penalty configuration
- `POST /api/billing/penalty/apply` — Apply penalty to bill
- `POST /api/billing/penalty/waive` — Waive penalty
- `POST /api/billing/penalty/adjust` — Adjust penalty amount
- `GET /api/admin/reports/collection` — Collection summary
- `GET /api/admin/reports/member-outstanding` — Member-wise outstanding
- `GET /api/admin/reports/aging` — Aging analysis

### Platform Main Admin Endpoints (Require platformAdmin=true)
- `GET /api/platform/dashboard` — Platform overview
- `GET /api/platform/societies` — All societies
- `GET /api/platform/societies/[id]` — Society detail
- `GET /api/platform/societies/[id]/financials` — Society financials
- `GET /api/platform/payments` — All payments
- `GET /api/platform/payments/[id]/verify` — Verify payment
- `GET /api/platform/interest` — Interest across platform
- `GET /api/platform/waivers` — Waivers across platform
- `GET /api/platform/reversals` — Reversals across platform
- `GET /api/platform/audit` — Audit logs
- `GET /api/platform/users` — All users
- `GET /api/platform/users/[id]` — User detail
- `PUT /api/platform/users/[id]/platform-admin` — Grant/revoke platform admin
- `GET /api/platform/analytics` — Platform analytics
- `GET /api/platform/alerts` — Platform alerts
- `GET /api/platform/health` — Health check
- `GET /api/platform/financial-periods` — Financial periods (with societyId param)
- `POST /api/platform/financial-periods` — Lock expired periods
- `GET /api/platform/financial-periods/override/request` — List override requests (society admin)
- `POST /api/platform/financial-periods/override/request` — Create override request (society admin)
- `GET /api/platform/financial-periods/override/review` — List override requests for review (platform admin)
- `POST /api/platform/financial-periods/override/review` — Approve/reject override (platform admin)

### Society Management
- `GET /api/societies` — User's societies
- `POST /api/societies` — Create society
- `POST /api/societies/join` — Join society
- `POST /api/societies/switch` — Switch active society
- `GET /api/societies/current` — Current society detail
- `GET /api/societies/members` — Society members
- `GET /api/societies/members/lookup` — Lookup user by email
- `POST /api/societies/members` — Add member
- `PATCH /api/societies/members/[userId]` — Update member
- `DELETE /api/societies/members/[userId]` — Remove member

## Phase 3: Auth & Society Context — Current State

### Already Implemented ✅
- JWT Bearer token auth via `expo-secure-store`
- Session persistence with versioned schema
- Auto-hydration on app start
- 401 handling → auto logout
- Society switching with cache invalidation
- Role detection: `canManageActiveSociety`, `isPlatformAdmin`
- Offline mode with cached profile

### Needed Enhancements
- Token refresh if backend supports it
- Better session expiry UX (currently just shows banner)
- Biometric lock option for SecureStore (optional)

## Missing Mobile API Service Layer

The mobile app needs typed API functions for:
1. **Billing** — `billing.ts` with generate, get bill, interest, penalty
2. **Notifications** — `notifications.ts` with list, mark read
3. **Reports** — `reports.ts` with collection, member-outstanding, aging
4. **Financial Periods** — `financial-periods.ts` with list, override request
5. **Platform Admin** — Extend `platform.ts` with missing endpoints
6. **PDF Download** — Helper for binary PDF responses

## New Dependencies Needed

| Package | Purpose | Status |
|---|---|---|
| `expo-file-system` | Save PDFs to device | Not installed |
| `expo-document-picker` | Share/save PDFs | Not installed |
| `react-native-view-shot` | Optional: capture views | Not needed |
| `@react-native-community/checkbox` | Bulk selection UI | Not installed |

Actually, `expo-sharing` and `expo-print` are already installed. For saving PDFs, `expo-file-system` would be useful.

## Branding Updates Needed

1. **App name**: Change from "homora" to "SocietyAI" in `app.json`
2. **Logo**: Already have `mainlogo.png` and `mainlogo-white.png` in assets
3. **Colors**: Extract from web app's theme (need to check)
4. **Splash screen**: Update to use official logo

## Navigation Structure Changes

### Current Tabs (Resident)
1. Home (Dashboard)
2. Maintenance
3. Payments
4. Society Chat
5. Profile

### New Screens Needed
- **Resident**: Notifications tab/screen, Invoice PDF viewer, Payment verification status
- **Society Admin**: 
  - Bulk Billing screen
  - Interest Management screen (config, preview, calculate, history, waive)
  - Penalty Management screen (config, apply, waive, adjust)
  - Payment Verification screen
  - Financial Reports screen (collection, member-outstanding, aging)
  - Financial Periods screen (locked periods, override requests)
- **Platform Main Admin**:
  - Full dashboard with society list
  - Override Review screen
  - Financial Periods management
  - Platform analytics/alerts

### Navigation Strategy
- Keep existing tab structure for residents
- Add "Notifications" as a tab or stack screen accessible from header
- Admin features: Stack under `/admin` route (already exists)
- Platform admin: Stack under `/main-admin` route (exists, needs expansion)
- Society switcher: Already in header, works well

## Data Model Extensions Needed

### Types to Add (`src/types/api.ts`)
```typescript
// Billing
export type Bill = { ... }; // Detailed bill with principal/interest/penalty breakdown
export type GenerateBillsInput = { billingPeriod, amount, dueDate, userIds?, preview? };
export type GenerateBillsResponse = { preview?: Bill[]; created: number; failed: [] };

// Interest
export type InterestConfig = { ... };
export type InterestPreview = { ... };
export type InterestCalculation = { ... };
export type InterestHistory = { calculations: [], waivers: [] };

// Penalty
export type PenaltyConfig = { ... };
export type PenaltyCharge = { ... };

// Notifications
export type Notification = { _id, type, title, message, read, createdAt, relatedId?, relatedType? };

// Reports
export type CollectionReport = { totalBilledPaise, totalCollectedPaise, totalOutstandingPaise, collectionRate };
export type MemberOutstanding = { _id, name, email, flat, totalOutstandingPaise, overdueCount, oldestDueDate };
export type AgingBucket = { bucket, count, amountPaise };

// Financial Periods
export type FinancialPeriod = { _id, societyId, financialYear, month, periodStart, periodEnd, status };
export type OverrideRequest = { _id, societyId, financialPeriodId, requestedBy, requestedOperation, reason, status, expiresAt, maxUses, reviewedBy?, reviewedAt?, reviewReason? };

// Platform Admin
export type PlatformSociety = { ... };
export type PlatformPayment = { ... };
```

## Implementation Priority Order

1. **API Service Layer** — Create typed API functions for all new endpoints
2. **Types** — Extend `src/types/api.ts` with all new types
3. **Resident Dashboard Enhancement** — Add interest/penalty breakdown, notifications
4. **PDF Integration** — Replace client-side PDF with backend PDF endpoints
5. **Notifications** — Full notification center
6. **Society Admin: Bulk Billing** — Complete billing generation flow
7. **Society Admin: Interest Management** — Config, preview, calculate, history, waive
8. **Society Admin: Penalty Management** — Config, apply, waive, adjust
9. **Society Admin: Payment Verification** — Pending payments, verify/reject
10. **Society Admin: Financial Reports** — Collection, member-outstanding, aging, CSV export
11. **Financial Periods & Overrides** — Society admin override requests, Platform admin review
12. **Platform Main Admin Screens** — Complete screen set
13. **Branding** — Update app name, logo, colors
14. **Testing** — Run lint, typecheck, manual verification
## Newly Added Web Features (2026-12)
- Admin financial summary: GET /api/admin/financial-summary
- Admin charts: GET /api/admin/charts
- PageHeader component for admin layout
- Notification management endpoints


## Completion Status (final)

All items in the implementation priority list above are complete, except the
items explicitly noted below. See `SOCIETYAI_MOBILE_IMPLEMENTATION_REPORT.md`
for the full parity matrix.

- **Status:** Resident, society-admin, and platform-admin flows implemented.
- **Validation:** `npx tsc --noEmit` and `npx expo lint` pass (0 errors/warnings).
- **Corrected contracts:** interest waiver/reversal paths, notification
  read-all, platform payment verification, report shapes, interest/penalty
  config `id` field, bulk-billing generate request/response.
- **Intentionally not implemented:**
  - Society-admin payment verification (no backend endpoint; platform-only).
  - Report CSV export (no backend CSV endpoints).
  - Receipt PDF surfaced in UI (helper exists but unused).
- **Admin financial summary/charts:** web-only additions (`/api/admin/financial-summary`,
  `/api/admin/charts`); mobile ledger derives its tiles from `/admin/maintenance`,
  so these endpoints are not currently called.
