# GateWay

> **Smart Campus Access & Visitor Pre-Approval System (IIT Ropar)**  
> An enterprise-grade, role-based digital verification and access management platform engineered to automate visitor sponsorships, enforce institutional identity policies, deliver compact digital boarding-pass e-tickets, and provide real-time optical QR authentication at physical campus checkpoints.
>
> **Live Portal:** [`https://gateway.iitrpr-portal.workers.dev`](https://gateway.iitrpr-portal.workers.dev)  
> **Live API:** [`https://gateway-eyqt.onrender.com/api`](https://gateway-eyqt.onrender.com/api)  
> **Installable PWA:** 1-Click App Download & Installation across Windows/macOS, Android, and iOS.

---

## 🏛 Executive Overview

Manual gate registers in large university campuses and residential institutions frequently lead to security vulnerabilities, manual record tampering, long perimeter queues, and an absence of host accountability.

**GateWay** establishes an end-to-end cryptographic and optical verification workflow connecting three operational stakeholders:

1. **Campus Residents (Host Sponsors):** Students, faculty, and staff who initiate pre-approved visitor clearance accompanied by digital identity proofs and family/group headcount.
2. **Security Desk Officers (Admins):** Administrative supervisors who inspect KYC documents, approve or reject visitor clearance (triggering automated e-Pass or rejection emails), and enforce perimeter blacklist policies.
3. **Gate Terminal Guards:** Checkpoint personnel armed with optical QR scanning and 4-digit passcode verification to execute instant check-in, check-out, spot walk-in passes, and group headcount validation.

---

## ⚡ Key Highlights & Capabilities

- **Zero-Trust Institutional Google SSO:** Strict domain whitelisting (`@iitrpr.ac.in`) via Google Identity Services + server-verified JWT authentication, paired with a 10-minute active session timer.
- **Role-Based Access Control (RBAC):** Dedicated workflows and backend route guards for **Residents** (`student`, `faculty`, `official`), **Security Admins** (`admin`), and **Gate Guards** (`guard`).
- **Dual-Party KYC Verification & Secure Document Vault:** Validates 12-digit Aadhaar / alphanumeric Passport numbers with `.jpg`, `.jpeg`, and `.pdf` uploads served exclusively through authenticated `/api/documents/:filename` endpoints (never exposed statically).
- **Compact Boarding-Pass Email Automation:** Upon approval, both the visitor and host receive a compact, single-screen **Digital Boarding Pass (e-Ticket)** email containing the 4-digit Gate Passcode, QR code, and visit details via Brevo HTTPS API (with Nodemailer SMTP fallback). Rejection notifications include the admin's reason.
- **Family & Group Headcount Management:** Supports single-lead pre-registration for visiting families and groups (up to 30 members) without filling repetitive individual forms.
- **Official IIT Ropar Hostels Integration:** Structured selector covering *Satluj, Beas, Chenab, Raavi, Brahmaputra South, Brahmaputra North, T6, Chintpurni, Faculty Enclave,* and *Guest House* with room number binding.
- **Live Hardware Optical Scanning 2.0:** Multi-camera auto-detection (`Html5Qrcode.getCameras()`), rear-camera priority on mobile, dynamic bounding boxes, and an **"Upload QR Image"** fallback option.
- **Widescreen Guard Terminal & Overstay Sentinel:** Full-width 9-column checkpoint table displaying all pass details without horizontal scrolling, real-time overstay detection, spot walk-in pass issuance, and RFC-compliant CSV audit export.
- **Interactive KYC Document Console:** Built-in viewer with zoom in/out, canvas reset, and continuous $90^\circ$ image rotation.
- **1-Click Progressive Web App (PWA):** Instant `Download App` button inside the login portal, header, and footer—triggering native browser installation where supported or 1-click desktop app shortcut download.

---

## 🔄 System Architecture & Event Pipeline

```
┌─────────────────────────────────────────────────────────────────────────┐
│                             GATEWAY PLATFORM                            │
│                 [ React 19 + Vite PWA + Google OAuth ]                  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
                       ┌───────────────────────────┐
                       │      LoginModal.jsx       │
                       │  (@iitrpr.ac.in SSO +     │
                       │   1-Click PWA Download)   │
                       └─────────────┬─────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         │                           │                           │
         ▼                           ▼                           ▼
┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────┐
│   RESIDENT PORTAL   │   │  ADMIN SECURITY     │   │   GUARD TERMINAL    │
│ ResidentPortal.jsx  │   │  AdminDesk.jsx      │   │  GuardTerminal.jsx  │
├─────────────────────┤   ├─────────────────────┤   ├─────────────────────┤
│ • Visitor & KYC Form│   │ • Pending Queue     │   │ • Optical QR Scanner│
│ • Group Headcount   │   │ • Approve / Reject  │   │ • Passcode Search   │
│ • Hostel & Room     │   │ • Blacklist Toggle  │   │ • Check-IN / OUT    │
│ • ID Proof Upload   │   │ • Live Demographics │   │ • Spot Walk-In Pass │
│ • Live Pass Preview │   │ • Doc Inspector     │   │ • Overstay & CSV Log│
└──────────┬──────────┘   └──────────┬──────────┘   └──────────┬──────────┘
           │                         │                         │
           └─────────────────────────┼─────────────────────────┘
                                     │ HTTPS / JWT
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        EXPRESS REST API (Node.js)                       │
│     /api/auth  •  /api/visitors  •  /api/passes  •  /api/admin          │
│     /api/guard  •  /api/documents  •  /api/health                       │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │                                         │
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│        MongoDB (Atlas)        │         │     Brevo HTTPS / SMTP        │
│ Users • Visitors • AuditLogs  │         │  Digital Boarding Pass Email  │
└───────────────────────────────┘         └───────────────────────────────┘
```

---

## 📦 Component & Module Breakdown

### Frontend (`src/`)
| File | Responsibility |
| :--- | :--- |
| [`src/App.jsx`](src/App.jsx) | Global state controller, JWT session restoration, 10-minute auto-logout timer, widescreen layout shell, header/footer PWA install triggers. |
| [`src/components/LoginModal.jsx`](src/components/LoginModal.jsx) | Role selector (`Resident`, `Security Admin`, `Security Guard`), resident sub-categories (`Student`, `Faculty`, `Staff`), Roll/Entry No. binding, Google Sign-In, and in-card 1-click PWA `Download App` box. |
| [`src/components/ResidentPortal.jsx`](src/components/ResidentPortal.jsx) | Visitor pre-registration, Aadhaar/Passport validation, group headcount counter, IIT Ropar hostel selector, ID proof upload, and live pass preview. |
| [`src/components/AdminDesk.jsx`](src/components/AdminDesk.jsx) | Pre-clearance approval/rejection queue with double-click lock (`approvingId`), group size badges, blacklist security toggle, demographic analytics, and document inspection trigger. |
| [`src/components/GuardTerminal.jsx`](src/components/GuardTerminal.jsx) | Widescreen 9-column checkpoint table, `html5-qrcode` camera & image scanner, passcode/visitor search, check-in/check-out actions, overstay alerts, spot pass modal, and CSV audit export. |
| [`src/components/InstallPrompt.jsx`](src/components/InstallPrompt.jsx) | Captures `beforeinstallprompt` early via `window.deferredPwaPrompt` and provides `usePwaInstall()` hook for native install or 1-click `.url` app shortcut download. |
| [`src/components/Modals.jsx`](src/components/Modals.jsx) | `LargeDocModal` (zoom, pan, $90^\circ$ rotation) and `QrGeneratedModal` (Level-H SVG QR pass display). |

### Backend (`backend/src/`)
| File / Folder | Responsibility |
| :--- | :--- |
| `src/server.js` | Loads environment variables, validates `JWT_SECRET` ($\ge 32$ chars), connects to MongoDB, and starts the Express server with graceful shutdown. |
| `src/app.js` | Configures `helmet`, `cors` (whitelisting localhost & production frontend), JSON body parsing, `morgan` logging, health check, and API route mounting. |
| `src/routes/` | Modular route definitions (`authRoutes.js`, `visitorRoutes.js`, `passRoutes.js`, `adminRoutes.js`, `guardRoutes.js`, `documentRoutes.js`). |
| `src/controllers/` | Business logic for Google OAuth + JWT issuance, visitor CRUD, admin approval/rejection/blacklist, guard verification/spot-passes/CSV export, and protected document streaming. |
| `src/services/passEmail.js` | Generates QR codes and sends compact 2-column Digital Boarding Pass (approved) and rejection emails to both visitor and host via Brevo HTTPS API or Nodemailer SMTP. |

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MongoDB connection health status |
| `POST` | `/api/auth/google-login` | Public (Rate-limited) | Verify Google ID token, enforce `@iitrpr.ac.in`, issue JWT |
| `GET` | `/api/auth/me` | Authenticated | Validate active session & return current user profile |
| `GET` | `/api/visitors` | Authenticated | List visitor passes scoped to current user / role |
| `GET` | `/api/visitors/:id` | Authenticated | Fetch single visitor pass details |
| `POST` | `/api/passes/create-request` | Resident (`student`/`faculty`/`official`) | Submit new visitor pre-approval request with KYC document |
| `POST` | `/api/passes/send-email/:id` | Resident / Admin | Trigger or resend approved QR pass email |
| `GET` | `/api/admin/stats` | `admin` | Dashboard statistics & demographic metrics |
| `GET` | `/api/admin/visitors` | `admin` | List all visitor requests for clearance review |
| `GET` | `/api/admin/audit-logs` | `admin` | Retrieve security audit trail |
| `PATCH` | `/api/admin/approve/:id` | `admin` | Approve pending pass, generate QR/passcode, & email pass |
| `PATCH` | `/api/admin/reject/:id` | `admin` | Reject pass with reason & send rejection email |
| `PATCH` | `/api/admin/blacklist/:id` | `admin` | Toggle visitor blacklist status |
| `GET` | `/api/guard/verify/:value` | `guard`, `admin` | Verify 4-digit passcode, Pass ID, or 64-char `qrToken` |
| `GET` | `/api/guard/search` | `guard`, `admin` | Search visitors by passcode, name, host, or email |
| `POST` | `/api/guard/spot-pass` | `guard`, `admin` | Issue instant walk-in spot pass with KYC upload |
| `PATCH` | `/api/guard/gate-status/:visitorId` | `guard`, `admin` | Update gate status (`Inside Campus` / `Completed`) |
| `POST` | `/api/guard/check-in/:id` | `guard`, `admin` | Shortcut endpoint to mark visitor Check-In |
| `POST` | `/api/guard/check-out/:id` | `guard`, `admin` | Shortcut endpoint to mark visitor Check-Out |
| `GET` | `/api/guard/audit.csv` | `guard`, `admin` | Export timestamped perimeter log as CSV |
| `GET` | `/api/documents/:filename` | Authenticated | Authorized retrieval of uploaded KYC ID documents |

---

## 🛠 Tech Stack & Dependencies

### Frontend
| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React | `^19.2.8` | Component-based state architecture |
| **Build Tool** | Vite | `^8.3.0` | Fast HMR and production bundling |
| **PWA Engine** | `vite-plugin-pwa` | `^2.0.0` | Service worker, precaching, and Web App Manifest |
| **Styling** | Tailwind CSS | `^3.4.17` | Responsive utility-first styling |
| **Icons** | Lucide React | `^1.55.0` | Clean vector iconography |
| **QR Scanner** | `html5-qrcode` | `^2.3.8` | Multi-camera optical QR scanning & image decoding |
| **QR Generator** | `qrcode.react` | `^4.2.0` | Level-H SVG QR code rendering |
| **Auth** | `@react-oauth/google` | `^0.13.5` | Google Identity Services OAuth 2.0 |
| **HTTP Client** | Axios | `^1.20.0` | Backend API communication |

### Backend
| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime & Server** | Express.js (Node.js) | `^4.21.2` | REST API routing & middleware pipeline |
| **Database** | MongoDB + Mongoose | `^8.9.5` | Persistent storage for users, passes, & audit logs |
| **Authentication** | `google-auth-library` + `jsonwebtoken` | `^9.15.1` / `^9.0.2` | Google token verification & JWT signing |
| **Email & QR** | Brevo API / `nodemailer` + `qrcode` | `^6.10.0` / `^1.5.4` | Automated e-Ticket pass delivery & PNG QR generation |
| **Security & Uploads** | `helmet`, `cors`, `express-rate-limit`, `multer` | Latest | Security headers, origin control, rate limiting, & file handling |

---

## 📁 Project Structure

```
GateWay/
├── public/
│   ├── favicon.svg                   # Brand vector icon
│   ├── apple-touch-icon.png          # iOS home screen icon (180x180)
│   ├── pwa-192x192.png               # Android/Desktop PWA icon (192x192)
│   ├── pwa-512x512.png               # Splash screen & desktop icon (512x512)
│   ├── pwa-maskable-192x192.png      # Android adaptive maskable icon
│   └── pwa-maskable-512x512.png      # Android adaptive maskable icon
├── src/
│   ├── components/
│   │   ├── LoginModal.jsx            # Institutional SSO + 1-click PWA download
│   │   ├── ResidentPortal.jsx        # Visitor pre-registration & hostels
│   │   ├── AdminDesk.jsx             # Security officer approval & analytics
│   │   ├── GuardTerminal.jsx         # Optical QR scanner & checkpoint logs
│   │   ├── InstallPrompt.jsx         # Cross-device PWA install hook
│   │   └── Modals.jsx                # Document inspector & QR pass modal
│   ├── App.jsx                       # Root state controller & session timer
│   ├── main.jsx                      # React mount & immediate SW registration
│   └── index.css                     # Tailwind CSS directives
├── backend/
│   ├── src/
│   │   ├── config/                   # MongoDB connection setup
│   │   ├── controllers/              # Route handlers (auth, visitor, admin, guard, pass, docs)
│   │   ├── middleware/               # JWT auth, role checks, multer upload, error handler
│   │   ├── models/                   # Mongoose schemas (User, Visitor, AuditLog)
│   │   ├── routes/                   # Express API routers
│   │   ├── services/                 # Email service (passEmail.js)
│   │   ├── utils/                    # Audit logger & HTTP error helpers
│   │   ├── app.js                    # Express app configuration
│   │   └── server.js                 # Server bootstrap & graceful shutdown
│   └── package.json                  # Backend dependencies & scripts
├── index.html                        # HTML entry with PWA meta & early prompt capture
├── package.json                      # Frontend dependencies & scripts
├── tailwind.config.js                # Tailwind configuration
└── vite.config.js                    # Vite + VitePWA configuration
```

---

## 💻 Local Development Setup

### 1. Prerequisites
- **Node.js**: `v20.0.0` or higher
- **npm**: `v10.0.0` or higher
- **MongoDB**: Local instance or MongoDB Atlas connection string

### 2. Clone & Install Dependencies
```bash
git clone https://github.com/anweshaaroy/GateWay.git
cd GateWay

# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

### 3. Environment Configuration

**Frontend (`.env` in root `GateWay/`):**
```env
VITE_BACKEND_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```

**Backend (`backend/.env`):**
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/gateway
JWT_SECRET=your_random_secret_with_at_least_32_characters
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173

# Google Institutional Auth & Role Whitelists
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
ALLOWED_INSTITUTIONAL_DOMAINS=iitrpr.ac.in
REQUIRE_WORKSPACE_HOSTED_DOMAIN=true
GOOGLE_ADMIN_EMAIL=admin@iitrpr.ac.in
GOOGLE_GUARD_EMAIL=guard@iitrpr.ac.in

# Email Delivery (Brevo HTTPS API recommended for production, SMTP fallback for local)
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=sender@example.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@iitrpr.ac.in
SMTP_PASS=your_app_password
```

### 4. Run Locally
Open two terminals:

**Terminal 1 — Backend API:**
```bash
cd backend
npm run dev
```
*(Runs at `http://localhost:5000`)*

**Terminal 2 — Frontend PWA:**
```bash
npm run dev
```
*(Runs at `http://localhost:5173`)*

---

## 🚀 Production Deployment

### Frontend (Cloudflare Pages / Workers)
- **Live URL:** [`https://gateway.iitrpr-portal.workers.dev`](https://gateway.iitrpr-portal.workers.dev)
- **Auto-Deployment:** Connected to GitHub branch `main`. Pushing to `main` triggers an automatic build and deployment.
- **Manual CLI Deploy:**
  ```powershell
  npm run build
  npx wrangler pages deploy dist --project-name gateway-iitrpr
  ```

### Backend (Render Web Service)
- **Live API:** [`https://gateway-eyqt.onrender.com/api`](https://gateway-eyqt.onrender.com/api)
- **Auto-Deployment:** Connected to GitHub branch `main`. Pushing commits to `main` automatically redeploys the Express backend.

---

## 🔒 Security & Privacy Standards

- **Authenticated Document Streaming:** Uploaded KYC files are stored outside static web roots and served only via `/api/documents/:filename` after JWT and role verification.
- **ID Redaction & Input Validation:** Sensitive national identification numbers are masked on pass persistence, and uploads are restricted to `.jpg`, `.jpeg`, and `.pdf`.
- **Rate Limiting & Security Headers:** Authentication routes are protected by `express-rate-limit` (40 requests / 15 min) alongside `helmet` HTTP security headers and strict CORS origin allowlisting.
- **Cryptographic Tokens:** QR passes embed 64-character hexadecimal `qrToken` hashes paired with 4-digit gate passcodes.

---

## 👥 Contributors

- **Anwesha Roy** ([@anweshaaroy](https://github.com/anweshaaroy)) — *Project Architecture, Institutional SSO (`LoginModal.jsx`), Resident Sponsorship Portal & Family Headcount (`ResidentPortal.jsx`), Security Admin Clearance Desk (`AdminDesk.jsx`), Automated Email Pass System, Cloudflare CI/CD Deployment*
- **Kirti Kumari** ([@kirtikumari2004](https://github.com/kirtikumari2004)) — *Guard Checkpoint Terminal (`GuardTerminal.jsx`), Hardware Optical QR Scanner 2.0, Document Inspection & Pass QR Engines (`Modals.jsx`), Cross-Device PWA Installer (`InstallPrompt.jsx`)*
