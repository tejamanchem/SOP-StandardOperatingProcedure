# AVANI Retail SOP Platform — Business & Functional Document

> **Product:** AVANI Retail SOP Automation & Operations Platform  
> **Version:** 1.0.0 · **Last Updated:** 2026-12-28

---

## 1. Business Problem & Objectives

Luxury fashion retail showrooms depend on consistent execution across opening readiness, visual merchandising, trial room hygiene, billing peripheral checks, cleanliness audits, and night closing vault reconciliation. Managing these over paper checklists or WhatsApp creates three core problems:

1. **No accountability or proof:** Managers cannot verify whether tasks were actually done on time or to visual standard.
2. **Delayed visibility:** Overdue opening/closing tasks go unnoticed until customers or executives spot issues.
3. **Role confusion:** Clear separation between who *creates*, who *assigns*, who *executes*, and who *approves* work is missing.

### Platform Objectives
- **Standardize execution** with versioned, checklist-driven SOP templates and mandatory photo evidence.
- **Accelerate field execution** via a dedicated Android mobile app designed for one-handed showroom use.
- **Enforce strict governance** through a 4-tier RBAC hierarchy with exclusive executive sign-off.
- **Maintain full auditability** with immutable activity logs covering every dispatch, blocked assignment, submission, approval, rejection, and role change.

---

## 2. Organizational Hierarchy & User Personas

| Tier | Role Code | Responsibilities | Key Restrictions |
| :--- | :--- | :--- | :--- |
| **1** | `SUPER_ADMIN` *(+ `OWNER_COO`)* | Organization-wide analytics, SOP authoring, dispatch to Store Managers/Supervisors/Employees, **exclusive approval/rejection/fix authority**, direct task finish, user & role governance | **Can NEVER be assigned a task** by anyone (including themselves) |
| **2** | `STORE_MANAGER` | Assigned showroom analytics & monitoring, shift oversight, dispatch to Floor Supervisors/Associates & Employees within assigned store, view store submissions | Cannot assign upward or to Super Admin; cannot approve/reject submissions |
| **3** | `FLOOR_ASSOCIATE` / `FLOOR_SUPERVISOR` | Department/team task monitoring, dispatch to Employees within assigned store & department, track submission progress | Cannot assign to Store Managers or Super Admins; cannot approve/reject submissions |
| **4** | `EMPLOYEE` | View assigned queue (**My Tasks**), clock in/out of shift, check off items, upload live photo evidence, submit tasks, resubmit fixes, manage personal profile | Cannot dispatch tasks, approve submissions, or alter role/store scope |

### Default Seeded Retail Roles (Flagship Showroom: Banjara Hills, Hyderabad)
- **Super Admin:** Kiran Rao (`AVN-ADM-001`)
- **Owner / COO:** Rajesh Varma (`AVN-EXEC-001`)
- **Regional Manager:** Meera Nambiar (`AVN-REG-001`)
- **Store Manager:** Suresh Reddy (`AVN-MGR-001`)
- **Floor Supervisor:** Pooja Sharma (`AVN-SUP-001`) — *Women's Ethnic & Sarees / Trial Rooms*
- **Retail & Billing Associates:** Anita Deshmukh (`AVN-EMP-101`), Rahul Verma (`AVN-EMP-102`), Priya Iyer (`AVN-EMP-103`)

---

## 3. Core Retail SOP Categories & Templates

The catalog supports 7 operational categories:
- `OPENING` — Showroom Morning Opening Readiness (`SOP-OPEN-01`)
- `CLOSING` — Night Store Closing & Cash Vault Reconciliation (`SOP-CLOSE-01`)
- `DAILY_OPS` — Trial Room Hygiene & Garment Recovery (`SOP-TRIAL-01`), Mannequin Styling & Saree Pleating (`SOP-DISP-01`)
- `RANDOM_AUDIT` — Surprise Cleanliness & Floor Coverage Audit (`SOP-RAND-01`)
- `URGENT` — Billing Counter & POS Peripheral Verification (`SOP-POS-01`)
- `FACILITY` & `ERP_TRIGGERED` — Maintenance and future ERP-event workflows (e.g., GRN stock inward)

Each SOP definition supports versioning, checklists (with `isRequired` and `requiresPhoto` flags), minimum/maximum photo rules, acknowledgment SLA (`ackDeadlineMinutes`, default **10 min**), completion SLA (`completionDeadlineMinutes`, default **30 min**), and escalation target roles.

---

## 4. End-to-End Business Workflows

### 4.1 Shift Attendance
- All floor staff, supervisors, and managers can **Clock In / Clock Out** directly from the Mobile Home Screen (or Web Settings/Header), recording timestamps on their user record.

### 4.2 SOP Task Dispatch
1. Authorized user selects an SOP template and target staff member (within their authorized store/department scope).
2. System automatically filters out and blocks `SUPER_ADMIN` and `OWNER_COO` accounts from receiving tasks.
3. Upon persistence, an immutable `TASK_ASSIGNED` audit record and notification are created, triggering an in-app alert and Android notification banner on the recipient's device.

### 4.3 Task Execution & Evidence Submission (Mobile-First)
1. Recipient opens the task from the notification banner, **Home**, or **Tasks** screen.
2. Taps **Start Now / Acknowledge** (transitions `ASSIGNED → IN_PROGRESS`).
3. Completes large touch-friendly checklist items; attaches live camera or gallery photos; adds floor observations.
4. Optionally taps **Save** to persist a local draft on the device before finishing.
5. Taps **Submit Task** — mandatory checklist items are validated, images are persisted permanently in MongoDB, task status becomes `SUBMITTED`, and all active Super Admins are notified.

### 4.4 Executive Review & Sign-Off (Super Admin Exclusive)
- Super Admin opens **Approve** (mobile) or **Submissions** (web), inspects submitted **photos (with full-size zoom)**, **checklist answers**, and **employee notes**.
- Three decisions are supported:
  1. **Approve:** Marks task `APPROVED`, locks record, notifies employee.
  2. **Fix (`CORRECTION_REQUIRED`):** Returns task to employee for updated checklist/photos and resubmission.
  3. **Reject:** **Mandatory rejection reason required**; marks task `REJECTED` and sends feedback to employee.
- Super Admin also has direct **Finish** / **Approve & Finish Task** capability when closing operational items immediately.

### 4.5 SLA Tracking & Escalation Alerts
- Automated reminder checks evaluate every open task every 60 seconds:
  - **Due Soon Alert (`TASK_DUE_SOON`):** 30 minutes before completion deadline.
  - **Overdue SLA Alert (`TASK_OVERDUE`):** Immediately upon crossing completion deadline (flagged visually in red across KPI cards, task cards, and alert feeds).
- Users can toggle optional alert categories from **Profile → Push & In-App Alerts**.

---

## 5. Profile Management & Security Governance
- Every user can edit their own personal details (`Full Name`, `Work Email`, `Phone Number`, `Job Title`), upload/remove a profile photo, and configure notification preferences.
- **Anti-Tampering Rule:** Users cannot modify their `Role`, `Store`, `Department`, or `Organization` through profile settings — the backend rejects tampering attempts with `403 Forbidden`. Only `SUPER_ADMIN` can update user roles/scopes via dedicated governance endpoints, with full audit logging.

---

## 6. Key KPIs & Analytics Metrics
- **Total SOP Tasks** (scoped to store/org)
- **Active / Pending / In Progress / Submitted** counts
- **Overdue SLA Count** (tasks past deadline and not yet approved/submitted)
- **Approved / Completed Count**
- **Compliance Rate** (`Approved / Total × 100%`)
- Category, department, and submission review status visualizations (pie & bar charts on desktop web).

---

## 7. Known Scope Boundaries & Product Roadmap

| Item | Current State | Recommended Next Phase |
| :--- | :--- | :--- |
| **ERP Integration** | UI configuration screen (`IntegrationsView`) ready | Connect live cloud ERP webhooks (e.g. GRN → Stock Inward SOP) |
| **Killed-App Push (FCM)** | Backend HTTP v1 service ready; local Android notifications active | Add Firebase `google-services.json` + Render env var |
| **iOS Native App** | Works today via Safari *Add to Home Screen* (`?mode=mobile`) | Add PWA manifest now; add `@capacitor/ios` + TestFlight when ready (`$99/yr` Apple Developer) |
| **Object Storage** | Images persisted in MongoDB `MediaFile` (survives restarts) | Migrate to Cloudinary / S3 / R2 before exceeding Atlas M0 512MB limit |
| **Google Play Distribution** | Signed debug APK built via GitHub Actions | Create release keystore (`.jks`) and build signed `.aab` bundle |
| **Automated Scheduling** | Manual dispatch + background reminder checks | Add cron-based auto-dispatch for fixed-time & random daily audits |
| **Demo Accounts API** | `/api/v1/auth/demo-accounts` active for testing | Disable/gate before public customer launch |
