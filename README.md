# AVANI Retail SOP Platform

A full-stack retail Standard Operating Procedure (SOP) automation and operations platform running as **two tailored client experiences** on top of a single shared API and database:

- **Desktop Web Dashboard** (Vercel): https://sop-standard-operating-procedure.vercel.app
- **Mobile UI Preview (Web):** https://sop-standard-operating-procedure.vercel.app/?mode=mobile
- **Native Android App (APK):** Built via GitHub Actions (`.github/workflows/build-android-apk.yml`) using **Capacitor 9**
- **Backend API (Render):** Node.js + Express + TypeScript + MongoDB Atlas (`avaniSOP`)

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| [System Architecture](./docs/01-system-architecture.md) | Total architecture, Mermaid diagrams, repo layout, CI/CD & env reference |
| [Frontend Technical Document](./docs/02-frontend-architecture.md) | React/Vite web dashboard, Capacitor Android native screens, notifications & icons |
| [Backend Technical Document](./docs/03-backend-architecture.md) | Express API, all 9 Mongoose models (incl. `MediaFile`), RBAC engine & reminders |
| [External Services & Models](./docs/04-external-services-and-models.md) | Active cloud services, AI/LLM status, optional FCM push & ERP integration status |
| [Business & Functional Document](./docs/05-business-document.md) | Business goals, 4-tier hierarchy, SOP workflows, KPIs & roadmap |
| [Mobile App Prototype (HTML)](./docs/prototypes/avani_mobile_app_prototype.html) | Interactive native Android prototype (open in browser to explore all screens & roles) |

---

## Quick Local Development

```bash
# Install dependencies
npm install --prefix server
npm install --prefix client

# Configure server/.env (copy from server/.env.example) and seed Atlas/local DB
npm run seed

# Start backend (http://localhost:5000) and frontend (http://localhost:5173)
npm run server:dev
npm run client:dev
```

## Build Android APK (No Local Android Studio Required)
1. Open **GitHub → Actions → Build Android APK → Run workflow**.
2. Enter your deployed Render HTTPS origin in `api_origin` (no trailing slash, no `/api/v1`).
3. Leave `allow_cleartext` unchecked (`false`) for production HTTPS builds.
4. Download the `avani-sop-android-apk` artifact and extract `app-debug.apk`.
