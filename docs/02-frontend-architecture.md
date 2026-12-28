# Frontend Technical Document — Web Dashboard & Android Mobile App

> **Package:** `avani-sop-client` (`client/`) · **Version:** 1.0.0  
> **Last Updated:** 2026-12-28

---

## 1. Technology Stack & Exact Dependencies

| Category | Library / Tool | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | `react`, `react-dom` | `^18.3.1` | Component rendering & hooks |
| **Language** | `typescript` | `^5.7.3` | Strict static typing |
| **Bundler / Dev Server** | `vite` + `@vitejs/plugin-react` | `^6.0.7` / `^4.3.4` | Fast HMR dev server & production bundle |
| **Styling** | `tailwindcss` + `postcss` + `autoprefixer` | `^3.4.17` | Utility-first responsive UI |
| **Style Utilities** | `clsx`, `tailwind-merge` | `^2.1.1` / `^3.5.0` | Conditional class merging |
| **Icons** | `lucide-react` | `^1.16.0` | Vector UI icons across web & mobile |
| **Mobile Runtime** | `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` | `^9.2.1` | Native Android WebView packaging |
| **Native Alerts Plugin** | `@capacitor/local-notifications` | `^9.0.1` | Android notification channels, banners & ringtones |

### Android Native Build Targets (`client/android/`)
- **App ID:** `com.avani.sop` · **App Name:** `AVANI SOP`
- **Minimum SDK:** API `26` (Android 8.0+)
- **Compile / Target SDK:** API `37`
- **Gradle Wrapper:** `9.8.2` · **Android Gradle Plugin:** `9.4.1` · **Java:** `21` (Temurin)
- **Node.js Required by Capacitor 9 CLI:** `>= 24.0.0`
- **Declared Permissions (`AndroidManifest.xml`):**
  - `android.permission.INTERNET`
  - `android.permission.POST_NOTIFICATIONS` *(Android 13+ runtime prompt)*
  - `android.permission.VIBRATE`
- **Branding Assets:** Custom seamless emerald-and-gold AVANI icons (`mipmap-mdpi` through `mipmap-xxxhdpi` for standard, round, and adaptive foreground), adaptive background `#012728`, and 11 portrait/landscape splash screens (`drawable*/splash.png`).

---

## 2. Dual-Mode Architecture (Web vs. Mobile APK)

Rather than maintaining two separate repositories or showing a shrunken desktop table on phones, `client/src/App.tsx` switches at runtime:

```ts
// client/src/mobile/useIsMobileApp.ts
export function isMobileApp(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get('mode') === 'mobile';
  }
  return false;
}
```

- **Desktop Web (`isMobileApp() === false`):** Renders `<AppContent />` (persistent navy sidebar + 12 full pages).
- **Android APK / `?mode=mobile` (`isMobileApp() === true`):** Renders `<MobileApp />` (Material 3 bottom bar + dedicated native screens).
- Both share `AuthContext`, `api.ts`, `types.ts`, `auth/*`, and `usePermissions()`.

---

## 3. Web Browser Application Modules (`client/src/pages/`)

| Page File | Module Purpose | Access Level |
| :--- | :--- | :--- |
| `AnalyticsView.tsx` | KPI summary cards, pie & bar charts, store compliance trends | Protected by `VIEW_ANALYTICS` |
| `SOPManagementView.tsx` | SOP template catalog, categories, checklists & creation | Protected by SOP permissions |
| `DispatchTasksView.tsx` | Guided SOP dispatch workflow & history (excludes Super Admins) | Protected by dispatch permissions |
| `TaskMonitoringView.tsx` | Full-width responsive task table with multi-filters & tabs | Protected by task monitoring permissions |
| `TaskDetailView.tsx` | Full-page task overview, checklist, evidence gallery & timeline | Scoped by role & store/dept |
| `SubmissionsView.tsx` | Review desk listing Awaiting Review, Approved, Rejected & Fix | Scoped by role |
| `SubmissionDetailView.tsx` | Photo inspection & **Super Admin-only** Approve/Reject/Fix actions | Approval restricted to `SUPER_ADMIN` |
| `MyTasksView.tsx` | Personal assigned queue & execution trigger | All operational roles |
| `StoresTeamsView.tsx` | Stores, departments, teams & staff directory | Protected by scope |
| `IntegrationsView.tsx` | ERP API & webhook configuration UI *(preserved placeholder)* | Admin only |
| `NotificationsView.tsx` | Full notification center with filters & read/unread controls | All authenticated users |
| `SettingsView.tsx` | My Profile, avatar upload, shift status, notification prefs & 4-tier RBAC matrix | Personal + Executive tabs |

### Supporting Web Components (`client/src/components/`)
- **Layout & Navigation:** `Sidebar.tsx`, `Header.tsx`, `Navbar.tsx`, `NotificationPopover.tsx`
- **Data Visualizations:** `PieChart.tsx`, `BarChart.tsx`, `StatusBadge.tsx`, `CountdownTimer.tsx`
- **Modals:** `TaskExecutionModal.tsx`, `ReviewModal.tsx`, `TaskAssignmentModal.tsx`
- **Access Control:** `ProtectedRoute.tsx`, `PermissionGate.tsx`, `AccessDenied.tsx`

---

## 4. Native Mobile App Modules (`client/src/mobile/`)

| File | Responsibility |
| :--- | :--- |
| `useIsMobileApp.ts` | Detects Capacitor native runtime or `?mode=mobile` query param |
| `mobileTypes.ts` | Mobile tab/screen types, status badge colors, relative time & initials helpers |
| `MobileApp.tsx` | Native shell, Material 3 bottom nav bar, **+ Dispatch** FAB, 10s polling, toast host |
| `MobileLoginScreen.tsx` | Branded Navy/Gold sign-in screen connected to `useAuth().login()` |
| `MobileHomeScreen.tsx` | Greeting header, live **Shift Clock-In/Out**, 2×2 KPI tiles, priority hero card, role feed |
| `MobileTasksScreen.tsx` | Sticky search bar, horizontal status chips (`All`, `Pending`, `Active`, `Submitted`, `Overdue`, `Done`, `Rejected`) |
| `MobileTaskCard.tsx` | Stacked mobile card with colored status accent bar, progress bar, due timer & photo count |
| `MobileExecuteScreen.tsx` | Full-screen push flow, tap-to-check checklist, **Capture Photo** & **From Gallery** upload, lightbox zoom, local draft save (`localStorage`), `Submit Task`, and Super Admin `Finish` / `Approve & Finish Task` |
| `MobileApprovalsScreen.tsx` | Super Admin review queue with photo zoom, checklist pass/fail summary, **Approve**, **Fix** (`CORRECTION_REQUIRED`), and **Reject** bottom sheet (mandatory reason) |
| `MobileDispatchSheet.tsx` | 3-step bottom sheet wizard (`SOP → Staff → Confirm`), excludes `SUPER_ADMIN` & `OWNER_COO` |
| `MobileAlertsScreen.tsx` | `Today` / `Earlier` grouped alert feed, `Mark all read`, deep link to task/approval |
| `MobileProfileScreen.tsx` | Avatar upload/remove, **Edit Profile** bottom sheet (`fullName`, `email`, `phone`, `jobTitle`), locked scope card, live notification toggles, **Test Sound** button, Sign Out |
| `nativeNotifications.ts` | Android channel setup (`avani_sop_alerts_v2`), permission prompt, system banner trigger, tap listener & test sound utility |

### Bottom Navigation Adaptation
- **Super Admin:** `Home` · `Tasks` · `Approve` (badge) · `Alerts` (badge) · `Profile` + **+ Dispatch** FAB
- **Store Manager / Floor Supervisor:** `Home` · `Tasks` · `Alerts` (badge) · `Profile` + **+ Dispatch** FAB
- **Employee:** `Home` · `Tasks` · `Alerts` (badge) · `Profile` *(no Dispatch, no Approve)*

---

## 5. API Client, Media Resolution & State

### `client/src/api.ts`
- `API_ORIGIN` is read from `import.meta.env.VITE_API_ORIGIN` (trailing slash stripped).
  - In local web dev (`VITE_API_ORIGIN` empty), Vite proxies `/api` and `/uploads` to `http://localhost:5000`.
  - In Vercel production and the Android APK, `VITE_API_ORIGIN` points to the Render HTTPS origin.
- `resolveAssetUrl(url)` leaves absolute URLs (`http://`, `https://`, `data:`, `blob:`) intact and prefixes relative paths (`/uploads/...`) with `API_ORIGIN` so images load identically on web and inside the Capacitor WebView.
- Authorization uses `Authorization: Bearer <token>` read from `localStorage` (`avani_token`).

### `client/src/context/AuthContext.tsx`
- Stores JWT in `localStorage` (`avani_token`), hydrates user via `GET /api/v1/auth/me` on startup.
- Exposes `user`, `loading`, `login`, `logout`, `toggleShift`, `refreshUser`, and `updateUser`.

### `client/src/mobile/nativeNotifications.ts`
- Deletes legacy silent channel `avani_sop_alerts` and creates **`avani_sop_alerts_v2`** with `importance: 5`, `vibration: true`, `lights: true`, `lightColor: '#F5C451'`.
- **Important Android behavior:** `sound` is intentionally omitted so Android binds the device's **default system notification ringtone** (passing `sound: 'default'` in Capacitor LocalNotifications wrongly searches for a missing `res/raw/default` file).
- Tracks seen notification IDs per user in `localStorage` (`avani_seen_notifs_<userId>`) so old alerts aren't re-popped on login.

---

## 6. Safe-Area & Responsive Details
- `client/index.html` sets `viewport-fit=cover` so content spans cleanly around Android notches and gesture bars.
- `client/src/index.css` provides `.mobile-safe-top`, `.mobile-safe-bottom`, and `.no-scrollbar`.
- Local execution drafts are saved under `localStorage` key `avani_draft_<taskId>` and cleared automatically upon successful submission or Super Admin finish.

---

## 7. Build & Release Commands

```bash
# Local Web Dev
cd client && npm run dev

# Production Web Build
cd client && npm run build

# Build & Sync into Android Project
cd client && VITE_API_ORIGIN=https://<render-url> npm run cap:sync

# Open in Android Studio (if installed locally)
cd client && npm run cap:open
```

In CI, `.github/workflows/build-android-apk.yml` automates Node 24, Java 21, Android SDK license acceptance, `npm ci`, `npm run build`, `npx cap sync android`, production `network_security_config.xml` (`cleartextTrafficPermitted="false"` when `allow_cleartext` is `false`), `./gradlew assembleDebug`, and artifact upload (`avani-sop-android-apk`).

---

## 8. Prototype Reference
The approved interactive HTML prototype used to design the native mobile screens is version-controlled at [`docs/prototypes/avani_mobile_app_prototype.html`](./prototypes/avani_mobile_app_prototype.html).
