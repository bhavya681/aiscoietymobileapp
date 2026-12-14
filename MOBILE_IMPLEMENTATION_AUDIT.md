# HOMORA mobile integration audit

## Implemented

- Existing Expo Router architecture, authentication, SecureStore session, API
  client, society switching, billing, payments, notifications, and admin flows
  were preserved.
- Society joining supports resident flat assignment and committee/Watchman role
  applications through the backend application APIs.
- Mobile applicant status and admin approval screens use real backend data.
- Watchman duty start/end now controls native location tracking. Locations are
  timestamped, queued durably, retried after connectivity returns, and uploaded
  with idempotency keys only while a duty is active.
- QR patrol scanning uses `expo-camera` and always submits the scanned token and
  current coordinates to the backend for validation.
- Visitor controls are role-aware: residents approve/reject; Watchmen register
  visitors and confirm entry/exit.
- Finance Controls exposes backend charge heads, rate revisions, approved UPI
  configuration, cheque lifecycle records, and auditor queries.
- Skeleton, retry, empty, refresh, error, and success states remain in the
  existing compact mobile design system.

## Native configuration

The app now includes SDK-compatible `expo-location`, `expo-task-manager`, and
`expo-camera` dependencies. `app.json` configures background location,
foreground service, camera, notifications, and boot permissions. A new Android
development/preview build is required; Expo Go cannot validate the complete
background task behavior.

## Verification

- `npx tsc --noEmit`: passed.
- Targeted ESLint for the changed native, Watchman, visitor, finance, and admin
  files: passed with no errors or warnings.
- `npx expo config --type public`: passed and confirmed
  `ACCESS_BACKGROUND_LOCATION`, foreground service, boot, notification, and
  camera permissions.
- `git diff --check`: passed.
- `npx expo export --platform web`: not completed because the existing generated
  `dist` directory was locked by Windows (`EPERM`); this is separate from the
  TypeScript and native Expo config checks.

## Required physical-device verification

- Build and install the `preview` APK using the existing EAS project.
- Verify permission prompts, active-duty foreground notification, background
  updates while locked, reconnect/offline queue replay, duty-end stop, and
  Android force-stop behavior.
- Verify QR scanning on a physical camera and backend replay/distance rejection.
- Confirm push notification credentials and production backend deployment before
  release.

The app intentionally does not claim guaranteed tracking after Android force-stop
or permission revocation; the backend remains the source of truth.
