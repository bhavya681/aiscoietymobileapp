# SocietyAI Mobile — Implementation Report

## Overview

The Expo/React Native app (`aiscoietymibileapp`) now mirrors the web app
(`aiscoietyproject`) feature set for residents, society admins, and platform
admins. All data comes from the existing backend; no financial calculation is
duplicated on-device and no API was invented.

Validation: `npx tsc --noEmit` and `npx expo lint` both pass with zero errors
and zero warnings.

## Feature Parity Matrix

| Area | Web feature | Mobile status | Notes |
|---|---|---|---|
| Auth & session | Login, signup, logout, profile | Complete | JWT in SecureStore, 401 auto-logout |
| Society context | List/switch/create/join, members | Complete | Active society + roles |
| Resident dashboard | Balance, breakdown, activity | Complete | Principal / interest / penalty / outstanding |
| Maintenance bills | Pending, history, pay, invoice | Complete | Pay flow + invoice view |
| Invoice PDF | Backend `/maintenance/invoice/[id]/pdf` | Complete | Downloaded/shared via backend PDF |
| Receipt PDF | Backend `/maintenance/receipt/[id]/pdf` | Partial | Helper exists (`downloadReceiptPdf`) but not surfaced in UI |
| Payments | History + receipts | Complete | |
| Notifications | List + mark read | Complete | Mark-all-read sends per-id PATCH requests |
| Society chat | Messages | Complete | |
| AI assistant | `/ai/chat` | Complete | |
| Admin ledger | Maintenance list + raise bill | Complete | |
| Admin members | List, roles, invite, remove | Complete | |
| Bulk billing | Generate with preview | Complete | Required `reason`, dynamic periods, eligible/skipped result handling |
| Interest | Config, preview, calculate, history, waive, reverse | Complete | Correct `/interest/waiver` + `/interest/reversal` paths |
| Penalty | Config, apply, waive, adjust | Complete | Correct request bodies |
| Payment verification | Platform-only endpoint | N/A | Society "Payments" tab removed — backend has no society-admin verify route |
| Financial reports | Collection, member-outstanding, aging | Complete | No CSV export (backend exposes no CSV endpoints) |
| Financial periods | Lock, override request/review | Complete | Society + platform flows |
| Platform admin | Dashboard, societies, payments, interest, waivers, reversals, audit, users, analytics, alerts, health | Complete | `src/components/admin/platform-admin-screen.tsx` |
| Branding | SocietyAI name/logo | Complete | "homora" fully replaced |
| Admin mode switch | Society ⇄ Platform | Complete | Visible only to platform admins |

## Key Implementation Notes

- **API contracts** fixed for interest waiver/reversal paths, platform payment
  verification, notification read-all, report shapes, interest/penalty config
  identifiers (`id`), and bulk-billing generate response (`eligible`,
  `created: Bill[]`, `skipped`, `totalAmountPaise`).
- **Platform admin** is reachable from the admin screen; `/main-admin` redirects
  to `/admin`. The mode switch is shown to platform admins and disabled for
  non-platform admins.
- **Financial source of truth** remains the backend; the mobile app only
  formats paise values to INR.

## Known Limitations

1. Society admins cannot verify payments because no backend endpoint exists;
   verification is platform-admin only.
2. Report CSV export was removed because the backend exposes no CSV endpoints.
3. Receipt PDF download is implemented at the helper level but not yet exposed
   on the payment history UI.
4. No automated test suite; verification is TypeScript + ESLint.

## Environment

- `EXPO_PUBLIC_API_URL` configured via `.env`.
- Expo SDK 58 / React Native 0.88 / React 19.
