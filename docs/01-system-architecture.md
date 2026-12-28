# AVANI Retail SOP Platform — Total System Architecture

> **Version:** 1.0.0 · **Last Updated:** 2026-12-28  
> **Repository:** https://github.com/tejamanchem/SOP-StandardOperatingProcedure

---

## 1. Executive Summary

The **AVANI Retail SOP Platform** is a full-stack retail operations system that runs as **two tailored client experiences** backed by **one shared API and database**:

1. **Desktop Web Dashboard** (hosted on **Vercel**) — full sidebar enterprise portal for analytics, SOP authoring, task dispatching, monitoring, evidence review, stores/teams, integrations, and governance settings.
2. **Native Android Mobile App (APK)** (built with **Capacitor 9** via **GitHub Actions**) — dedicated screen-by-screen mobile companion with Material 3 bottom navigation, touch-friendly checklists, camera/gallery evidence capture, Super Admin approval queue, 3-step dispatch bottom sheet, profile editing, and native Android notification alerts.

Both clients connect to a single **Node.js + Express + TypeScript** backend deployed on **Render**, persisted in **MongoDB Atlas (`avaniSOP`)**. Uploaded photos and profile avatars are stored directly in MongoDB (`MediaFile`) so they survive container restarts on cloud hosting.

---

## 2. Live Topology & Environments

| Layer | Technology / Service | Production Location | Local Dev Location |
| :--- | :--- | :--- | :--- |
| **Web Frontend** | React 18 + Vite 6 + Tailwind CSS 3 | `https://sop-standard-operating-procedure.vercel.app` | `http://localhost:5174` *(or `5173`)* |
| **Mobile Preview (Web)** | Same React bundle (`?mode=mobile`) | `https://sop-standard-operating-procedure.vercel.app/?mode=mobile` | `http://localhost:5174/?mode=mobile` |
| **Android Mobile App** | Capacitor 9.2.1 (`com.avani.sop`) | APK built via GitHub Actions (`avani-sop-android-apk`) | Same APK or Android Studio (`client/android/`) |
| **Backend API** | Node.js + Express 4 + TypeScript | Render Web Service (`avani-sop-api`, port `10000`) | `http://localhost:5000` |
| **Database & Media** | MongoDB Atlas (Mongoose 8.9.5) | Atlas DB `avaniSOP` (including `mediafiles` binary store) | `server/.env` `MONGODB_URI` |
| **Push (Active Now)** | `@capacitor/local-notifications@9.0.1` | On-device Android channel `avani_sop_alerts_v2` | Works on Android device |
| **Push (Optional FCM)** | Firebase Cloud Messaging (HTTP v1) | Activated when `FIREBASE_SERVICE_ACCOUNT_JSON` + `google-services.json` are supplied | Safe no-op if unconfigured |

---

## 3. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Applications (Single Codebase: client/)"]
        Web["Desktop Web Browser\n(Vercel · Sidebar Dashboard)"]
        MobWeb["Mobile Web Preview\n(?mode=mobile)"]
        APK["Android APK (com.avani.sop)\nCapacitor 9 Native Shell"]
    end

    subgraph RuntimeSwitch["Runtime Detection (useIsMobileApp.ts)"]
        Switch{"Capacitor.isNativePlatform()\nor ?mode=mobile"}
    end

    Web --> Switch
    MobWeb --> Switch
    APK --> Switch

    Switch -->|"false"| WebUI["Web AppContent\n(Sidebar + 12 Pages)"]
    Switch -->|"true"| MobUI["Native MobileApp\n(Bottom Nav + 7 Mobile Screens)"]

    subgraph SharedClient["Shared Frontend Core"]
        API["api.ts (API_ORIGIN + resolveAssetUrl)"]
        AuthCtx["AuthContext (JWT in localStorage)"]
        RBACClient["client/src/auth/* + usePermissions"]
    end

    WebUI --> SharedClient
    MobUI --> SharedClient
    MobUI --> LocalNotif["@capacitor/local-notifications\n(avani_sop_alerts_v2)"]

    subgraph Backend["Backend Server (Render · server/)"]
        Express["Express 4 API (/api/v1/* + /health)"]
        AuthMW["JWT Auth + requirePermission Middleware"]
        RBACServer["server/src/auth/* (AccessControlService)"]
        ReminderJob["Background Reminder Engine\n(setInterval every 60s)"]
        PushSvc["push.service.ts\n(Optional FCM HTTP v1)"]
        MediaRoute["GET /uploads/:filename\n(MongoDB → Disk fallback)"]
    end

    API -->|"HTTPS JSON + Multipart"| Express
    API -->|"Image Requests"| MediaRoute
    Express --> AuthMW --> RBACServer
    ReminderJob --> PushSvc

    subgraph Data["Persistence Layer (MongoDB Atlas · avaniSOP)"]
        ColCore["Organizations · Stores · Departments\nUsers · SOPDefinitions · SOPInstances"]
        ColOps["Notifications · AuditLogs"]
        ColMedia["MediaFiles (Binary Buffers)"]
    end

    RBACServer --> ColCore
    RBACServer --> ColOps
    MediaRoute --> ColMedia
    PushSvc -.->|"If FIREBASE_SERVICE_ACCOUNT_JSON set"| FCM["Firebase Cloud Messaging"]
    FCM -.-> APK
```

---

## 4. Core End-to-End Flows

### 4.1 Task Execution & Evidence Review Flow (Web & Mobile)

```mermaid
sequenceDiagram
    participant Admin as Super Admin / Manager
    participant Staff as Employee / Associate
    participant API as Express API (Render)
    participant DB as MongoDB Atlas

    Admin->>API: POST /api/v1/tasks/assign
    API->>API: authorizeAssignment() (Blocks SUPER_ADMIN targets)
    API->>DB: Save SOPInstance + AuditLog + Notification(TASK_ASSIGNED)
    Staff->>API: GET /api/v1/notifications (10s poll on APK)
    API-->>Staff: TASK_ASSIGNED → Android Notification Banner + Sound
    Staff->>API: POST /api/v1/tasks/:id/acknowledge
    Staff->>API: POST /api/v1/tasks/upload-photo (multipart image)
    API->>DB: Save binary Buffer into MediaFile collection
    API-->>Staff: { fileUrl: "/uploads/evidence-xxx.jpg" }
    Staff->>API: POST /api/v1/tasks/:id/submit { checklistAnswers, photoEvidenceUrls, employeeNotes }
    API->>DB: Save submission + set status = SUBMITTED + notify SUPER_ADMIN
    Admin->>API: GET /uploads/evidence-xxx.jpg (Image Preview in Review)
    API->>DB: Stream MediaFile buffer (image/jpeg or image/png)
    Admin->>API: POST /api/v1/tasks/:id/review { decision, remarks }
    API->>API: authorizeSubmissionReview() (SUPER_ADMIN exclusive)
    API->>DB: Update status + humanReview + AuditLog + Notification to Staff
```

### 4.2 Task Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> ASSIGNED: Dispatched by authorized role
    ASSIGNED --> IN_PROGRESS: Acknowledge / Start
    IN_PROGRESS --> SUBMITTED: Submit checklist + photos
    SUBMITTED --> APPROVED: Super Admin Approves
    SUBMITTED --> REJECTED: Super Admin Rejects (mandatory remarks)
    SUBMITTED --> CORRECTION_REQUIRED: Super Admin Requests Fix
    CORRECTION_REQUIRED --> SUBMITTED: Staff updates & resubmits
    ASSIGNED --> APPROVED: Super Admin Manual Finish
    IN_PROGRESS --> APPROVED: Super Admin Manual Finish
    APPROVED --> [*]
```

---

## 5. Repository Structure

```text
SOP-StandardOperatingProcedure/
├── .github/workflows/
│   └── build-android-apk.yml        # Cloud APK build (Node 24 + Java 21 + Android SDK)
├── render.yaml                      # Render Blueprint for backend API
├── .gitignore                       # Blocks node_modules, .env, dist, runtime uploads
├── package.json                     # Convenience workspace scripts
├── README.md                        # Project overview & doc index
│
├── docs/                            # Complete platform documentation
│   ├── 01-system-architecture.md
│   ├── 02-frontend-architecture.md
│   ├── 03-backend-architecture.md
│   ├── 04-external-services-and-models.md
│   ├── 05-business-document.md
│   └── prototypes/
│       └── avani_mobile_app_prototype.html
│
├── client/                          # React 18 + Vite 6 + Capacitor 9
│   ├── capacitor.config.ts          # appId: com.avani.sop, appName: AVANI SOP
│   ├── .env.example                 # VITE_API_ORIGIN template
│   ├── index.html                   # viewport-fit=cover, favicon, fonts
│   ├── public/avani-logo.jpg        # Brand logo (web, login & favicon)
│   ├── android/                     # Generated Capacitor Android Gradle project
│   │   └── app/src/main/res/        # Custom AVANI launcher icons & splash screens
│   └── src/
│       ├── api.ts                   # API client + API_ORIGIN + resolveAssetUrl()
│       ├── App.tsx                  # Dual-mode switch (MobileApp vs. AppContent)
│       ├── types.ts                 # Shared TypeScript interfaces
│       ├── auth/                    # Client RBAC mirrors
│       ├── context/AuthContext.tsx  # Session, login/logout, shift clock-in/out
│       ├── hooks/usePermissions.ts  # Role & permission helpers
│       ├── components/              # Web dashboard components & modals
│       ├── pages/                   # 12 dedicated desktop web views
│       └── mobile/                  # 13 dedicated native mobile app files
│
└── server/                          # Node.js + Express 4 + Mongoose 8
    ├── .env.example                 # Env template (keep real secrets out of Git)
    ├── tsconfig.json                # NodeNext TypeScript config -> dist/
    └── src/
        ├── server.ts                # Entry point + 60s reminder scheduler
        ├── app.ts                   # Express setup, CORS, /uploads, routes, /health
        ├── config/db.ts             # MongoDB connection (credentials redacted in logs)
        ├── auth/                    # Centralized RBAC engine & scope filters
        ├── middleware/              # JWT auth, requirePermission, upload, errorHandler
        ├── models/                  # 9 Mongoose schemas (incl. MediaFile)
        ├── modules/                 # Feature modules (auth, stores, sops, tasks, dashboard, notifications)
        └── scripts/seed.ts          # Initial org, store, departments, 8 users, 6 SOPs
```

---

## 6. CI/CD & Deployment Pipeline

```mermaid
flowchart LR
    Dev["Push to GitHub (main)"] --> Vercel["Vercel Auto-Deploy\n(Root: client → dist/)"]
    Dev --> Render["Render Auto-Deploy\n(render.yaml → server/)"]
    Dev --> GHA["GitHub Actions (Manual Trigger)\nBuild Android APK"]
    GHA --> Artifact["Download: avani-sop-android-apk.zip\n→ app-debug.apk"]
```

### Environment Variables Reference

| Location | Variable | Purpose |
| :--- | :--- | :--- |
| **Render (`server/`)** | `NODE_ENV` | `production` |
| **Render (`server/`)** | `PORT` | `10000` (set in `render.yaml`) |
| **Render (`server/`)** | `MONGODB_URI` | MongoDB Atlas SRV URI *(no prefix, no quotes)* |
| **Render (`server/`)** | `JWT_SECRET` | Auto-generated secret signing 7-day JWTs |
| **Render (`server/`)** | `CLIENT_URL` | `https://sop-standard-operating-procedure.vercel.app` |
| **Render (`server/`)** | `UPLOAD_DIR` | `uploads` (disk fallback directory) |
| **Render *(optional)*** | `FIREBASE_SERVICE_ACCOUNT_JSON` | Enables killed-app FCM HTTP v1 push notifications |
| **Vercel (`client/`)** | `VITE_API_ORIGIN` | Deployed Render HTTPS origin *(no trailing slash, no `/api/v1`)* |
| **GitHub Actions Input** | `api_origin` | Render HTTPS origin baked into APK build |
| **GitHub Actions Input** | `allow_cleartext` | `false` for production HTTPS; `true` only for local LAN HTTP |

---

## 7. Related Documents

- [Frontend Technical Document](./02-frontend-architecture.md)
- [Backend Technical Document](./03-backend-architecture.md)
- [External Services, Integrations & Models](./04-external-services-and-models.md)
- [Business & Functional Document](./05-business-document.md)
- [Interactive Mobile App Prototype](./prototypes/avani_mobile_app_prototype.html)
