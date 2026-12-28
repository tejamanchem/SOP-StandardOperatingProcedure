# External Services, Integrations & Models Inventory

> **Last Updated:** 2026-12-28  
> This document transparently distinguishes between **active integrations**, **optional/ready integrations**, and **legacy schema placeholders** — no unimplemented AI/cloud model is represented as live.

---

## 1. AI / Machine Learning Models Status

**Current Status: No external AI or LLM model is actively called in production.**

- Automated AI photo verification was **removed at the business's request** and replaced with **manual Super Admin review and sign-off** (employees upload photo evidence + checklist → Super Admin inspects and approves, requests fixes, or rejects).
- **Legacy schema fields retained (for backward compatibility / future opt-in):**
  - `SOPDefinition.versions[].aiVerificationEnabled` (`Boolean`)
  - `SOPDefinition.versions[].aiCriteria` (`string[]`)
  - `SOPInstance.aiResult` (`overallOutcome`, `confidence`, `observations`, `criteriaDetails`, `reviewedAt`)
  - `TaskStatus` enum includes legacy values `'AI_VERIFICATION'` and `'AI_VERIFIED'`.
- **Database Models (Mongoose / MongoDB):** The platform uses **9 application data models** (not ML models), documented in [`03-backend-architecture.md`](./03-backend-architecture.md#3-mongodb--mongoose-data-models-9-collections): `Organization`, `Store`, `Department`, `User`, `SOPDefinition`, `SOPInstance`, `Notification`, `AuditLog`, and `MediaFile`.
- **Future AI Option:** If automated photo verification is reintroduced later, it can plug in between `SUBMITTED` and `HUMAN_REVIEW` using a vision API (e.g., Gemini Vision) writing directly into the existing `SOPInstance.aiResult` subdocument without changing database structure.

---

## 2. Cloud Hosting & Infrastructure Services (Active)

| Service | Role | Configuration | Status |
| :--- | :--- | :--- | :--- |
| **MongoDB Atlas** | Managed cloud database (`avaniSOP`) + binary image store (`mediafiles`) | Cluster `TejaDB` · Env var `MONGODB_URI` on Render & local `server/.env` | **Active** |
| **Render** | Backend API hosting (`avani-sop-api`, Node.js free tier) | Defined by [`render.yaml`](../render.yaml) · Health check `/health` · Auto-deploys `main` | **Active** |
| **Vercel** | Web frontend hosting (`client/dist`) | `https://sop-standard-operating-procedure.vercel.app` · Env var `VITE_API_ORIGIN` | **Active** |
| **GitHub** | Source control (`tejamanchem/SOP-StandardOperatingProcedure`) | Branch `main` | **Active** |
| **GitHub Actions** | Cloud Android APK build pipeline | [`.github/workflows/build-android-apk.yml`](../.github/workflows/build-android-apk.yml) (`ubuntu-latest`, Node 24, Java 21, Android SDK) | **Active** |

### Operational Notes on Free Tiers
- **Render free tier:** Sleeps after ~15 minutes of inactivity; first API call wakes it in ~30–60 seconds.
- **Persistent images:** Solved without paid Render Disks or S3 by storing uploaded binaries in MongoDB `MediaFile`. Monitor MongoDB Atlas M0's **512MB** free storage limit as photo volume grows — migrate to **Cloudinary**, **AWS S3**, or **Cloudflare R2** for high-volume multi-store rollout.
- **Background reminders:** `setInterval` in `server.ts` runs while Render is awake. For guaranteed 24/7 SLA alerts even during sleep, upgrade Render to an always-on plan or trigger reminders via an external cron job.

---

## 3. External Assets & Fonts (Client)

| Dependency | URL / Source | Used For |
| :--- | :--- | :--- |
| **Google Fonts** | `fonts.googleapis.com` (`Cinzel`, `Plus Jakarta Sans`) | Display & body typography on web (`client/index.html`) with system font fallbacks inside offline/mobile WebViews |
| **Unsplash** *(seeded data only)* | `images.unsplash.com` | Sample placeholder image URLs in `seed.ts` only — real submissions upload to MongoDB `MediaFile` |

---

## 4. Push Notification Services

| Mechanism | Status | Notes |
| :--- | :--- | :--- |
| **`@capacitor/local-notifications@9.0.1`** | **Active Now** | Native Android heads-up banner, vibration, gold LED, and system default ringtone via channel `avani_sop_alerts_v2`. Fires on 10-second polling while app is open/backgrounded. Requires **no** Firebase setup. |
| **Firebase Cloud Messaging (FCM HTTP v1)** | **Backend Ready (Optional)** | Required **only** for notifications when the Android app is **completely force-closed/killed**. Backend (`push.service.ts` + `/api/v1/notifications/register-token` + `User.pushTokens`) is already built. To enable: create a Firebase project, place `google-services.json` in `client/android/app/`, and set `FIREBASE_SERVICE_ACCOUNT_JSON` on Render. |
| **Web Notification API** | **Active in Browser** | Fallback when running `?mode=mobile` in desktop/mobile browsers (sound depends on browser/OS settings). |
| **Email / SMS / WhatsApp** | **Not Implemented** | `notificationPreferences.emailAlerts` flag exists on `User`, ready for future SendGrid / SES / Twilio integration. |

---

## 5. ERP Integration (Preserved Placeholder)

- **UI Location:** `client/src/pages/IntegrationsView.tsx` (accessible to executives on desktop web).
- **Current Status:** Configuration UI & planned webhook contract only (`https://api.avani-retail.com/api/v1/integrations/erp-webhook` displayed as example). **No live ERP webhook listener or outbound ERP connector is currently mounted** in `server/src/app.ts`.
- **Planned Event Flow (GRN / Stock Inward example):**
  1. Cloud ERP emits event (e.g., *Goods Receipt Note Created*).
  2. Authenticated webhook endpoint maps event → relevant `Store` + `SOPDefinition` (`triggerType: 'ERP_TRIGGERED'`).
  3. Backend creates `SOPInstance` and dispatches to eligible store staff (never `SUPER_ADMIN`).
  4. Staff executes checklist + uploads photos; Super Admin reviews and approves.
  5. Audit trail records completion for ERP callback/reporting.

---

## 6. Third-Party Package Summary

- **Frontend (`client/package.json`):** `react`, `react-dom`, `lucide-react`, `clsx`, `tailwind-merge`, `@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications`, `@capacitor/cli`, `vite`, `tailwindcss`, `typescript`.
- **Backend (`server/package.json`):** `express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `multer`, `cors`, `dotenv`, `zod`, `tsx`, `typescript`.

---

## 7. Security & Hygiene Checklist for Production

1. **Rotate Credentials:** Rotate the MongoDB Atlas password if ever pasted into chats or commits, and replace `server/.env.example` with placeholders only.
2. **Disable Demo Accounts Endpoint:** Consider removing or gating `GET /api/v1/auth/demo-accounts` before broad public exposure.
3. **Move Media at Scale:** Migrate `MediaFile` binary storage from MongoDB Atlas M0 to S3 / R2 / Cloudinary once total uploaded images approach Atlas storage limits.
4. **Signed Release Build:** For Google Play Store distribution, generate a release keystore (`.jks`) and build an **`.aab`** bundle with `cleartextTrafficPermitted="false"`.
