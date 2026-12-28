# Backend Technical Document — API, Database Models & RBAC Engine

> **Package:** `avani-sop-server` (`server/`) · **Version:** 1.0.0  
> **Last Updated:** 2026-12-28

---

## 1. Technology Stack & Exact Dependencies

| Category | Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime & Language** | Node.js + `typescript` | `^5.7.3` | Compiled (`tsc`) to `dist/` using `NodeNext` modules |
| **Web Framework** | `express` | `^4.21.2` | REST API routing & static/media serving |
| **Database ODM** | `mongoose` | `^8.9.5` | MongoDB schemas, validation, indexes & binary buffers |
| **Authentication** | `jsonwebtoken` + `bcryptjs` | `^9.0.2` / `^2.4.3` | 7-day Bearer JWTs & salted password hashing |
| **File Uploads** | `multer` | `^1.4.5-lts.1` | Multipart image parsing (memory storage, 10MB limit) |
| **Validation** | `zod` | `^3.24.1` | Schema validation dependency |
| **CORS & Env** | `cors`, `dotenv` | `^2.8.5` / `^16.4.7` | Cross-origin support (Vercel + APK) & `.env` loading |
| **Dev Runner** | `tsx` | `^4.19.2` | Hot-reload dev server & seed script runner |
| **Built-in Node APIs** | `crypto`, `fetch`, `fs`, `path` | Node built-in | FCM HTTP v1 JWT signing & HTTP calls (zero extra deps) |

---

## 2. Server Bootstrap & Middleware

- **`server/src/server.ts`:** Loads `.env`, calls `connectDB()`, binds Express to `process.env.PORT || 5000`, and starts the background reminder interval (`processTaskReminders()` every **60 seconds**).
- **`server/src/config/db.ts`:** Connects Mongoose to `MONGODB_URI` and **redacts credentials** in log output (`mongodb+srv://user:***@host/...`).
- **`server/src/app.ts`:**
  - `cors({ origin: true, credentials: true })` — dynamically allows Vercel web origin, local dev, and Capacitor APK origin.
  - `express.json()` & `express.urlencoded({ extended: true })`.
  - `GET /uploads/:filename` — streams binary image from MongoDB `MediaFile` collection (`Cache-Control: public, max-age=86400`), falling back to local disk `express.static(uploadDir)`.
  - `GET /health` — Render health check returning `{ status: 'ok', service: 'AVANI Retail SOP Engine', timestamp }`.
  - Central error handler (`middleware/errorHandler.ts`).
- **`server/src/middleware/auth.ts`:**
  - `authenticate` — verifies Bearer JWT and attaches authoritative `User` record to `req.user`.
  - `authorizeRoles(...roles)` — role guard.
  - `requirePermission(permission)` — granular RBAC guard.
- **`server/src/middleware/upload.ts`:**
  - `multer.memoryStorage()` accepting `image/*` MIME types up to **10MB**.
  - `persistUploadedFile(file, userId)` persists binary buffer to MongoDB `MediaFile`, attempts a best-effort local disk copy, and returns `/uploads/<filename>`.

---

## 3. MongoDB / Mongoose Data Models (9 Collections)

### 3.1 `Organization` (`server/src/models/Organization.ts`)
- `name` (`String`, required), `code` (`String`, required, unique, uppercase), `isActive` (`Boolean`, default `true`), timestamps.

### 3.2 `Store` (`server/src/models/Store.ts`)
- `organizationId` (ref `Organization`, required)
- `storeCode` (`String`, unique, uppercase), `name` (`String`, required)
- `address`: `{ street, city, state, zip }`
- `operatingHours`: `{ openTime: "09:30", closeTime: "21:30", handoverShiftTime: "15:00" }`
- `isActive`, timestamps.

### 3.3 `Department` (`server/src/models/Department.ts`)
- `storeId` (ref `Store`, required), `name`, `code` (uppercase), `floorNumber` (default `1`), `supervisorId` (ref `User`), `isActive`, timestamps.
- **Unique index:** `{ storeId: 1, code: 1 }`.

### 3.4 `User` (`server/src/models/User.ts`)
- `organizationId` (ref `Organization`), `storeId` (ref `Store`), `departmentId` (ref `Department`)
- `employeeId` (unique, uppercase), `fullName`, `email` (unique, lowercase), `phone`, `avatarUrl`, `jobTitle`
- `passwordHash` (bcrypt hash; instance method `comparePassword()`)
- `role`: enum `['SUPER_ADMIN', 'OWNER_COO', 'REGIONAL_MANAGER', 'STORE_MANAGER', 'FLOOR_ASSOCIATE', 'FLOOR_SUPERVISOR', 'EMPLOYEE']`
- `isActive`, `maxConcurrentTasks` (default `3`)
- `pushTokens`: `[String]` (stores Android FCM device tokens for optional background push)
- `notificationPreferences`: `{ taskAssigned, taskDueSoon, taskOverdue, submissionReviews, emailAlerts }`
- `currentShift`: `{ isClockedIn, clockInTime, clockOutTime }`
- Timestamps.

### 3.5 `SOPDefinition` (`server/src/models/SOPDefinition.ts`)
- `organizationId`, `code` (unique, uppercase), `title`, `description`
- `category`: `'OPENING' | 'CLOSING' | 'DAILY_OPS' | 'RANDOM_AUDIT' | 'FACILITY' | 'URGENT' | 'ERP_TRIGGERED'`
- `priority`: `'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'`
- `triggerType`: `'FIXED_SCHEDULE' | 'RANDOM_WINDOW' | 'EVENT_TRIGGERED' | 'MANUAL' | 'ERP_TRIGGERED'`
- `scheduleConfig`: `{ fixedTime, randomFrequencyPerDay, windowStart, windowEnd }`
- `applicableDepartments`: `[String]`, `applicableRoles`: `[String]`, `currentVersion`, `isActive`
- `versions`: embedded array containing `version`, `instructions`, `checklistItems[]` (`id`, `text`, `isRequired`, `requiresPhoto`, `guidelines`), `minPhotos`, `maxPhotos`, `aiVerificationEnabled` *(legacy schema flag)*, `aiCriteria[]` *(legacy)*, `timing` (`ackDeadlineMinutes`, `completionDeadlineMinutes`), `escalationRole`, `publishedAt`, `publishedBy`.

### 3.6 `SOPInstance` (`server/src/models/SOPInstance.ts`)
- References: `organizationId`, `storeId`, `departmentId`, `sopDefinitionId`, `sopVersion`, `assignedUserId`, `assignedByUserId`
- Snapshot: `title`, `category`, `priority`, `checklistSnapshot[]`
- State: `status` (`CREATED`, `ASSIGNED`, `ACKNOWLEDGED`, `IN_PROGRESS`, `SUBMITTED`, `AI_VERIFICATION`, `AI_VERIFIED`, `CORRECTION_REQUIRED`, `HUMAN_REVIEW`, `APPROVED`, `REJECTED`, `CANCELLED`), `isOverdue`, `escalationLevel`
- `timestamps`: `{ assignedAt, ackDeadline, acknowledgedAt, completionDeadline, startedAt, submittedAt, verifiedAt, closedAt }`
- `submission`: `{ checklistAnswers: Map<string, boolean>, photoEvidenceUrls: string[], employeeNotes: string }`
- `aiResult`: *(legacy optional subdocument — not populated in active manual-approval flow)*
- `humanReview`: `{ reviewerUserId, decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED', remarks, reviewedAt }`
- **Indexes:** `{ storeId: 1, status: 1 }`, `{ assignedUserId: 1, status: 1 }`, `{ 'timestamps.ackDeadline': 1 }`, `{ 'timestamps.completionDeadline': 1 }`.

### 3.7 `Notification` (`server/src/models/Notification.ts`)
- `recipientUserId` (ref `User`, indexed)
- `type`: `'TASK_ASSIGNED' | 'TASK_DUE_SOON' | 'TASK_OVERDUE' | 'TASK_SUBMITTED' | 'SUBMISSION_APPROVED' | 'SUBMISSION_REJECTED' | 'RESUBMISSION_REQUESTED' | 'TASK_REASSIGNED' | 'TASK_ESCALATED'`
- `title`, `message`, `relatedEntityType` (`'TASK' | 'SUBMISSION' | 'SOP'`), `relatedEntityId`, `actionUrl`
- `isRead` (default `false`), `readAt`, `deduplicationKey` (prevents duplicate alerts)
- **Compound Index:** `{ recipientUserId: 1, isRead: 1, createdAt: -1 }`.

### 3.8 `AuditLog` (`server/src/models/AuditLog.ts`)
- `organizationId`, `storeId`, `actorId`, `actorName`, `actorRole`, `action`, `entityType`, `entityId`, `details` (`Mixed`), `ipAddress`, `createdAt` (immutable — no `updatedAt`).
- **Indexes:** `{ entityId: 1, createdAt: -1 }`, `{ storeId: 1, createdAt: -1 }`.

### 3.9 `MediaFile` (`server/src/models/MediaFile.ts`)
- `filename` (`String`, unique, indexed), `mimeType`, `size`, `data` (`Buffer`), `uploadedBy` (ref `User`), `createdAt`.
- Persists uploaded evidence photos and profile avatars directly inside MongoDB so files survive Render container restarts.

---

## 4. Complete REST API Reference (`/api/v1`)

### System & Media
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Health check for Render |
| `GET` | `/uploads/:filename` | Public | Serves image buffer from MongoDB `MediaFile` (disk fallback) |

### Auth & User Governance (`/api/v1/auth`)
| Method | Endpoint | Auth / Permission | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/login` | Public | Returns 7-day JWT + user profile |
| `GET` | `/demo-accounts` | Public | Lists demo account metadata *(recommend disabling in public prod)* |
| `GET` | `/me` | Authenticated | Hydrates active user profile |
| `PUT` | `/profile` | Authenticated | Updates `fullName`, `email`, `phone`, `jobTitle`, `avatarUrl`, `notificationPreferences` *(blocks modifying `role`, `storeId`, `departmentId`, `organizationId` with `403`)* |
| `POST` | `/avatar` | Authenticated | Uploads profile photo (`avatar` multipart) to `MediaFile` |
| `POST` | `/shift/clock-in` | Authenticated | Sets `currentShift.isClockedIn = true` |
| `POST` | `/shift/clock-out` | Authenticated | Sets `currentShift.isClockedIn = false` + `clockOutTime` |
| `GET` | `/users` | `MANAGE_USERS` | Lists organization users (Super Admin) |
| `POST` | `/users` | `MANAGE_USERS` | Creates a new user |
| `PATCH` | `/users/:userId/role` | `MANAGE_ROLES` | Updates role & scope with audit log |
| `PATCH` | `/users/:userId/status` | `MANAGE_USERS` | Activates/deactivates user account |

### Stores & Staff (`/api/v1/stores`)
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Authenticated | Lists authorized stores |
| `GET` | `/staff/assignable` | Authenticated | Assignable staff excluding `SUPER_ADMIN` & `OWNER_COO`, scoped to requester |
| `GET` | `/:storeId` | Authenticated | Store details |
| `GET` | `/:storeId/departments` | Authenticated | Store departments |
| `GET` | `/:storeId/staff` | Authenticated | Scoped store staff list |

### SOP Catalog (`/api/v1/sops`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Authenticated | Search/filter SOP templates |
| `GET` | `/:sopId` | Authenticated | Single SOP definition |
| `POST` | `/` | `SUPER_ADMIN`, `OWNER_COO` | Creates a new SOP template |

### Tasks & Evidence (`/api/v1/tasks`)
| Method | Endpoint | Auth / Permission | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/my-tasks` | Authenticated | Tasks assigned to requester |
| `GET` | `/store-overview` | Authenticated | Scope-filtered tasks (`buildTaskScopeFilter`) |
| `GET` | `/:taskId` | Authenticated | Single task with scope validation |
| `POST` | `/assign` | Admin / Manager / Floor roles | Dispatches task; rejects `SUPER_ADMIN`/`OWNER_COO` targets (`403` + `TASK_ASSIGNMENT_BLOCKED` audit) |
| `POST` | `/:taskId/acknowledge` | Authenticated | Starts task (`IN_PROGRESS`) |
| `POST` | `/upload-photo` | Authenticated | Saves photo (`photo` multipart) to MongoDB `MediaFile` |
| `POST` | `/:taskId/submit` | Authenticated | Saves submission & notifies Super Admins. Accepts **both** `{ checklistAnswers, photoEvidenceUrls, employeeNotes }` and legacy `{ checklistResponses, photos, notes }` |
| `POST` | `/:taskId/review` | `APPROVE_SUBMISSION` (`SUPER_ADMIN`) | `APPROVED`, `REJECTED` (mandatory `remarks`), or `CORRECTION_REQUIRED` |
| `POST` | `/:taskId/manual-approve` | `APPROVE_SUBMISSION` (`SUPER_ADMIN`) | Direct executive finish/sign-off |
| `POST` | `/:taskId/reassign` | `REASSIGN_TASK` | Reassigns task (blocks `SUPER_ADMIN` targets) |

### Notifications & Dashboard (`/api/v1/notifications`, `/api/v1/dashboard`)
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/notifications` | Authenticated | Paginated notifications with filters |
| `GET` | `/notifications/unread-count` | Authenticated | Unread badge count |
| `POST` | `/notifications/register-token` | Authenticated | Stores Android FCM token on `User.pushTokens` |
| `POST` | `/notifications/unregister-token` | Authenticated | Removes FCM token on logout |
| `PATCH` | `/notifications/read-all` | Authenticated | Marks all user notifications read |
| `PATCH` | `/notifications/:id/read` | Authenticated | Marks single notification read |
| `DELETE` | `/notifications/:id` | Authenticated | Deletes single notification |
| `GET` | `/dashboard/metrics` | Authenticated | Scoped analytics summary metrics |

---

## 5. Centralized RBAC Engine (`server/src/auth/`)

- **`roles.ts`:** `UserRole` enum & `ROLE_HIERARCHY_LEVEL`.
- **`permissions.ts`:** Granular `Permission` enum.
- **`role-permissions.ts`:** Centralized role-to-permission matrix.
- **`scope-access.ts`:**
  - **Hard block:** `recipient.role === SUPER_ADMIN || OWNER_COO` → **always rejected (`403`)**, even when actor is `SUPER_ADMIN`.
  - **Store Manager:** Assigned store only, cannot assign to other Store Managers.
  - **Floor Associate / Supervisor:** Assigned store & department only, can assign only to `EMPLOYEE`.
  - **Employee:** Cannot dispatch or reassign.
- **`access-control.ts`:** `authorizeAssignment`, `authorizeSubmissionReview` (`SUPER_ADMIN` exclusive), and `buildTaskScopeFilter` for MongoDB queries.

---

## 6. Background Reminder & Push Engine
- `processTaskReminders()` runs every **60 seconds** inside `server.ts`, scanning open tasks (`ASSIGNED`, `ACKNOWLEDGED`, `IN_PROGRESS`, `CORRECTION_REQUIRED`).
- Generates deduplicated `TASK_DUE_SOON` (within 30 min) and `TASK_OVERDUE` notifications respecting each user's `notificationPreferences`.
- Every `createNotification()` call invokes `sendPushToUser()` (`push.service.ts`) asynchronously to dispatch FCM HTTP v1 pushes (using channel `avani_sop_alerts_v2`) when `FIREBASE_SERVICE_ACCOUNT_JSON` is configured.
