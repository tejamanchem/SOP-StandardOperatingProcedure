# AVANI Retail SOP Automation and Management Platform

An intelligent retail operations platform designed specifically for AVANI multi-branch clothing showrooms. Features automated SOP lifecycle management, mobile-first checklist execution, multi-modal photographic evidence capture, AI computer vision verification, multi-tier escalation tracking, and an extensible cloud ERP integration framework.

---

## System Architecture

```
                          ┌────────────────────────────────┐
                          │   AVANI Retail Operations Hub  │
                          │   React + TypeScript + Vite    │
                          └──────────────┬─────────────────┘
                                         │ REST & WebSockets
                                         ▼
                          ┌────────────────────────────────┐
                          │  Modular Monolith API Gateway  │
                          │   Node.js / Express / TS       │
                          └──────┬───────────────┬─────────┘
                                 │               │
            ┌────────────────────┼───────────────┼────────────────────┐
            ▼                    ▼               ▼                    ▼
   ┌─────────────────┐  ┌─────────────────┐ ┌─────────┐    ┌─────────────────┐
   │ Task Assignment │  │   AI Vision     │ │ BullMQ  │    │ Pluggable Cloud │
   │ & Randomizer    │  │  Verification   │ │ Deadlines│   │  ERP Adapter    │
   │ Engine          │  │  (Rubric-based) │ │ & Queues │   │  (HMAC Webhook) │
   └────────┬────────┘  └────────┬────────┘ └────┬────┘    └────────┬────────┘
            │                    │               │                  │
            └────────────────────┼───────────────┴──────────────────┘
                                 ▼
                     ┌───────────────────────┐
                     │ MongoDB Atlas Cluster │
                     │ & S3 / Object Storage │
                     └───────────────────────┘
```

---

## Quick Start Guide

### 1. Requirements
- Node.js (v18+)
- MongoDB running on `mongodb://localhost:27017`

### 2. Seed Database with Real AVANI Data
To initialize the organization, flagship store, departments, user roles, SOP library templates, and active sample tasks:

```bash
cd server
npm run seed
```

### 3. Start Backend API Server
```bash
cd server
npm run dev
# Server running at http://localhost:5000 (Health check: http://localhost:5000/health)
```

### 4. Start Frontend Client
```bash
cd client
npm run dev
# Client running at http://localhost:5173
```

---

## Instant Demo Personas & Credentials

The platform includes a **1-click Quick Persona Switcher** on both the login screen and the navbar, allowing you to test every workflow across roles seamlessly:

| Persona | Role | Email | Password | Key Responsibilities |
| :--- | :--- | :--- | :--- | :--- |
| **Rajesh Varma** | Owner / COO | `coo@avani.com` | `pass123` | Exception analytics, high-risk approvals, compliance rate |
| **Suresh Reddy** | Store Manager | `storemanager@avani.com` | `pass123` | Floor command, task dispatch, escalations, review desk |
| **Pooja Sharma** | Floor Supervisor | `supervisor@avani.com` | `pass123` | Ethnic wear & trial room supervision, random audits |
| **Anita Deshmukh** | Retail Associate | `anita@avani.com` | `pass123` | Mobile checklist, photo capture, AI instant feedback |
| **Rahul Verma** | Retail Associate | `rahul@avani.com` | `pass123` | Mannequin styling, display pleating uniformity |
| **Priya Iyer** | Billing Cashier | `priya@avani.com` | `pass123` | Opening POS verification, cash drawer reconciliation |
| **Kiran Rao** | Super Admin | `admin@avani.com` | `admin123` | Org management, SOP authoring, ERP webhook configs |

---

## Initial SOP Library Templates
- `SOP-OPEN-01`: Showroom Morning Opening Readiness
- `SOP-TRIAL-01`: Trial Room Hygiene & Garment Recovery
- `SOP-POS-01`: Billing Counter & POS Peripheral Verification
- `SOP-DISP-01`: Mannequin Styling & Saree Pleating Uniformity
- `SOP-RAND-01`: Surprise Cleanliness & Floor Coverage Audit
- `SOP-CLOSE-01`: Night Store Closing & Cash Vault Reconciliation
