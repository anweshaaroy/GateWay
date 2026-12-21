# GateWay — Smart Campus Access & Visitor Pre-Approval System

[![React](https://img.shields.io/badge/React-19.x-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.x_PWA-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520.0-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)

> **Role-based digital visitor clearance, automated boarding-pass e-ticketing, and real-time optical QR checkpoint verification platform** — built as an installable Progressive Web App (PWA) for residential university campuses.
>
> - **Live Web App:** [`https://gateway.iitrpr-portal.workers.dev`](https://gateway.iitrpr-portal.workers.dev)
> - **Live Backend API:** [`https://gateway-eyqt.onrender.com/api`](https://gateway-eyqt.onrender.com/api)

---

## Executive Overview

Manual paper registers at university gates suffer from unverified guest entries, tampered logs, slow queue clearance, and zero host accountability. **GateWay** digitizes the entire visitor lifecycle across three tightly coupled portals:

| Role | Portal | Core Responsibilities |
| :--- | :--- | :--- |
| **Campus Resident** (`Student`, `Faculty`, `Staff`) | `ResidentPortal` | Pre-register visitors, attach government ID proof, specify group headcount (up to 30), bind hostel/room details, and track live pass status. |
| **Security Desk Officer** (`Admin`) | `AdminDesk` | Inspect KYC documents in high resolution, approve/reject requests (auto-dispatching e-Ticket or rejection emails), and manage perimeter blacklists. |
| **Gate Terminal Guard** (`Guard`) | `GuardTerminal` | Scan QR passes via camera or image upload, verify 4-digit gate passcodes, log Check-In / Check-Out, issue walk-in spot passes, monitor overstays, and export CSV audit logs. |

---

## Key Capabilities & Engineering Highlights

### 1. Institutional Zero-Trust Authentication & Session Security
- **Google Identity Services SSO:** Restricted strictly to verified institutional Google Workspace accounts (`@iitrpr.ac.in`), with server-side token verification (`google-auth-library`) and role-based JWT issuance.
- **Role-Specific Onboarding:** Residents select `Student`, `Faculty`, or `Staff`, with dynamic Student Roll / Entry Number validation.
- **Auto-Expiring Session Guard:** Built-in 10-minute frontend session countdown timer with automatic token cleanup and `/api/auth/me` verification on reload.

### 2. Dual-Party KYC & Protected Document Vault
- **Format Validation:** Enforces 12-digit Aadhaar or alphanumeric Passport formatting alongside `.jpg`, `.jpeg`, and `.pdf` proof uploads via `multer`.
- **Authenticated File Streaming:** Uploaded ID documents are never served statically; every preview or download passes through `GET /api/documents/:filename` with JWT and role authorization.
- **Interactive Document Console (`LargeDocModal`):** Security officers can zoom, pan, reset canvas, and rotate documents by $90^\circ$ increments during clearance review.

### 3. Compact Digital Boarding-Pass (e-Ticket) Email System
- **Single-Screen e-Ticket Layout:** Approving a request automatically dispatches a compact, 2-column institutional boarding-pass HTML email (`backend/src/services/passEmail.js`) engineered for mobile and desktop Gmail without vertical scrolling.
- **Instant Glance Verification:** Displays the **4-digit Gate Passcode** in the email subject line and a high-contrast badge alongside Visitor Name, Group Headcount, Host Resident & Hostel/Room, Purpose, Validity Dates, and a `Scan at Gate` QR code.
- **Dual-Recipient & Reliable Delivery:** Sends simultaneously to **both** the visitor and host resident via **Brevo HTTPS API** (port 443, bypassing cloud SMTP port blocks) with automatic **Nodemailer SMTP** fallback for local development.
- **Automated Rejection Notices:** Rejecting a pass emails the exact admin-provided reason and next steps to both parties.

### 4. Widescreen Guard Terminal & Optical QR Scanner 2.0
- **Zero-Scroll 9-Column Checkpoint Table:** Responsive widescreen layout (`max-w-[1720px]` / `2xl:max-w-[1920px]`) fits Passcode, Visitor, Host Details, Purpose, Clearance, Gate Status, Check-In, Check-Out, and Actions in one desktop view.
- **Optical Scanning & Fallback:** Multi-camera auto-detection (`Html5Qrcode.getCameras()`) with rear-camera priority on mobile, plus an **Upload QR Image** decoder.
- **Real-Time Gate Actions:** Queries `GET /api/guard/verify/:value` against MongoDB for 4-digit passcodes, Pass IDs, or 64-character `qrToken` hashes; supports instant Check-In, Check-Out, Overstay Alerts, Walk-In Spot Passes, and RFC-compliant CSV audit export.
- **Double-Click Protection:** Approval actions lock the active row (`approvingId`) with a loading indicator to prevent duplicate API calls.

### 5. Cross-Platform 1-Click PWA Experience
- **Early Prompt Capture & Auto-Updates:** Captures `beforeinstallprompt` in `index.html` and registers the Workbox Service Worker immediately (`registerSW({ immediate: true })`) with `autoUpdate` enabled.
- **In-Card 1-Click Download (`LoginModal` + Header + Footer):** Provides a clean, non-intrusive `Download App` action that triggers the native browser PWA install prompt when available, or downloads a 1-click desktop app launcher (`.url`) with instant visual confirmation.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    FRONTEND (React 19 + Vite 8 PWA)                     │
│   LoginModal  •  ResidentPortal  •  AdminDesk  •  GuardTerminal  • UI   │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ HTTPS + Bearer JWT
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     BACKEND API (Node.js + Express)                     │
│   /api/auth   •   /api/visitors   •   /api/passes   •   /api/admin      │
│   /api/guard  •   /api/documents  •   /api/health                       │
└──────────────┬──────────────────────────────────────────┬───────────────┘
               │                                          │
               ▼                                          ▼
┌──────────────────────────────┐         ┌────────────────────────────────┐
│        MongoDB Atlas         │         │    Brevo HTTPS API / SMTP      │
│ Users • Visitors • AuditLogs │         │  e-Ticket QR & Rejection Mail  │
└──────────────────────────────┘         └────────────────────────────────┘
```

---

## API Endpoints Reference

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & MongoDB connection health check |
| `POST` | `/api/auth/google-login` | Public (Rate-limited) | Verify Google ID token, enforce institutional domain, issue JWT |
| `GET` | `/api/auth/me` | Authenticated | Validate active session & return user profile |
| `GET` | `/api/visitors` | Authenticated | List visitor passes scoped to user/role |
| `GET` | `/api/visitors/:id` | Authenticated | Get single visitor pass details |
| `POST` | `/api/passes/create-request` | Resident | Submit pre-approval request with KYC document |
| `POST` | `/api/passes/send-email/:id` | Resident / Admin | Dispatch or resend approved QR pass email |
| `GET` | `/api/admin/stats` | `admin` | Dashboard counts & demographic breakdown |
| `GET` | `/api/admin/visitors` | `admin` | List all visitor requests for review |
| `GET` | `/api/admin/audit-logs` | `admin` | Retrieve security audit trail |
| `PATCH` | `/api/admin/approve/:id` | `admin` | Approve request, generate QR/passcode, & email pass |
| `PATCH` | `/api/admin/reject/:id` | `admin` | Reject request with reason & notify recipients |
| `PATCH` | `/api/admin/blacklist/:id` | `admin` | Toggle visitor blacklist status |
| `GET` | `/api/guard/verify/:value` | `guard`, `admin` | Verify 4-digit passcode, Pass ID, or 64-char `qrToken` |
| `GET` | `/api/guard/search` | `guard`, `admin` | Search passes by passcode, name, host, or email |
| `POST` | `/api/guard/spot-pass` | `guard`, `admin` | Issue instant walk-in spot pass with KYC upload |
| `PATCH` | `/api/guard/gate-status/:visitorId` | `guard`, `admin` | Update Check-In / Check-Out gate status |
| `POST` | `/api/guard/check-in/:id` | `guard`, `admin` | Mark visitor as `Inside Campus` |
| `POST` | `/api/guard/check-out/:id` | `guard`, `admin` | Mark visitor as `Completed` |
| `GET` | `/api/guard/audit.csv` | `guard`, `admin` | Export timestamped perimeter log as CSV |
| `GET` | `/api/documents/:filename` | Authenticated | Authorized KYC document streaming |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `19.x`, Vite `8.x`, Tailwind CSS `3.x`, `vite-plugin-pwa`, Lucide React, Axios |
| **QR & Auth** | `html5-qrcode`, `qrcode.react`, `@react-oauth/google`, `jwt-decode` |
| **Backend** | Node.js `>=20`, Express `4.x`, MongoDB + Mongoose `8.x`, `jsonwebtoken`, `google-auth-library` |
| **Email & Security** | Brevo HTTPS API, Nodemailer, `qrcode`, `multer`, `helmet`, `cors`, `express-rate-limit` |

---

## Project Structure

```
GateWay/
├── public/                     # PWA icons (192x192, 512x512, maskable, apple-touch-icon, favicon)
├── src/
│   ├── components/
│   │   ├── LoginModal.jsx      # Role routing, Google SSO, & 1-click PWA download card
│   │   ├── ResidentPortal.jsx  # Pre-registration form, hostel binding, & live pass preview
│   │   ├── AdminDesk.jsx       # Approval queue, double-click lock, blacklist, & analytics
│   │   ├── GuardTerminal.jsx   # Widescreen checkpoint table, QR scanner, spot pass, & CSV export
│   │   ├── InstallPrompt.jsx   # usePwaInstall hook for native prompt & 1-click shortcut download
│   │   └── Modals.jsx          # LargeDocModal (zoom/rotate) & QrGeneratedModal
│   ├── App.jsx                 # Global state, session timer, header/footer, & layout shell
│   └── main.jsx                # React mount & immediate Service Worker registration
├── backend/
│   └── src/
│       ├── config/             # MongoDB connection
│       ├── controllers/        # Auth, visitor, pass, admin, guard, & document controllers
│       ├── middleware/         # JWT verification, RBAC, Multer uploads, & error handler
│       ├── models/             # User, Visitor, & AuditLog Mongoose schemas
│       ├── routes/             # Express route modules
│       ├── services/           # passEmail.js (compact e-Ticket & rejection email engine)
│       ├── utils/              # Audit logger & HTTP error helpers
│       ├── app.js              # Helmet, CORS, rate limiting, & API route mounting
│       └── server.js           # Environment validation & server bootstrap
├── index.html                  # PWA meta tags & early beforeinstallprompt listener
├── package.json                # Frontend dependencies & scripts
└── vite.config.js              # Vite & VitePWA manifest/workbox configuration
```

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20.0.0` and **npm** `>= 10.0.0`
- **MongoDB** (local instance or MongoDB Atlas)
- **Google OAuth 2.0 Client ID**

### 1. Clone & Install
```bash
git clone <repository-url>
cd GateWay
npm install
cd backend && npm install && cd ..
```

### 2. Environment Variables

**Frontend (`.env` in project root):**
```env
VITE_BACKEND_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```

**Backend (`backend/.env`):**
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_random_secret_at_least_32_characters
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173

GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
ALLOWED_INSTITUTIONAL_DOMAINS=iitrpr.ac.in
REQUIRE_WORKSPACE_HOSTED_DOMAIN=true
GOOGLE_ADMIN_EMAIL=admin@iitrpr.ac.in
GOOGLE_GUARD_EMAIL=guard@iitrpr.ac.in

BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=noreply@example.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_app_password
```

### 3. Run Locally
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend && npm run dev

# Terminal 2 — Frontend PWA (http://localhost:5173)
npm run dev
```

---

## Production Deployment

- **Frontend (Cloudflare Pages / Workers):** Connected to `main` for automatic builds, or deploy manually:
  ```powershell
  npm run build
  npx wrangler pages deploy dist --project-name gateway-iitrpr
  ```
- **Backend (Render Web Service):** Connected to `main` with `backend/` as the root directory and `npm start` as the start command.

---

## Security & Privacy

- **Zero Static Document Exposure:** KYC files are stored outside public directories and streamed only via JWT-authenticated `/api/documents/:filename` endpoints.
- **Data Minimization & Sanitization:** National ID numbers are masked on persistence; uploads are restricted to `.jpg`, `.jpeg`, and `.pdf`.
- **Hardened HTTP Layer:** Protected by `helmet` headers, strict CORS allowlisting, `express-rate-limit` on authentication routes (40 requests / 15 min), and 64-character cryptographic `qrToken` hashes.
