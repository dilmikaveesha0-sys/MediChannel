# IT404050 Full Stack Development — Assignment 2 (Group)
# MediChannel: Hospital Channelling and Appointment System
### A Secure, Real-Time Full-Stack System Built with Next.js, Spring Boot and PostgreSQL

| Field | Details |
| :--- | :--- |
| **Client** | Lanka Care Hospital, Colombo |
| **Group Number & Name** | `[Enter Group Number & Name]` |
| **Live Frontend URL (Vercel)** | `[Enter Live Vercel URL]` |
| **Live API URL (Render / Railway)** | `[Enter Live Spring Boot URL]` |
| **GitHub Repository Link** | `[Enter GitHub Repository URL]` |
| **Submission Date** | On or before 5 December 2026 |

| No. | Student Name | Student ID | GitHub Username | Main Responsibility |
| :--- | :--- | :--- | :--- | :--- |
| 1 (Leader) | `[Member 1 Name]` | `[ID]` | `[GitHub]` | Integration, GitHub, Security & Authentication |
| 2 | `[Member 2 Name]` | `[ID]` | `[GitHub]` | PostgreSQL & Database Design |
| 3 | `[Member 3 Name]` | `[ID]` | `[GitHub]` | Spring Boot Backend, Business Rules & APIs |
| 4 | `[Member 4 Name]` | `[ID]` | `[GitHub]` | Next.js Frontend & UI/UX |
| 5 | `[Member 5 Name]` | `[ID]` | `[GitHub]` | WebSockets, Testing & Documentation |

---

## 1. Introduction

### 1.1 Client Background and Problem Statement
Lanka Care Hospital in Colombo manages approximately 40 visiting consultants across 15 medical specialisations and conducts more than 120 channelling sessions per week, including both physical outpatient clinics and remote online consultations. Prior to **MediChannel**, the hospital relied on manual telephone bookings recorded in paper registers, spreadsheets for patient records, and doctors' personal messaging applications for online consultations.

This manual workflow created five severe operational and security problems:
1. **Duplicate and conflicting appointment numbers:** Concurrent phone bookings occasionally assigned the same channelling number twice or exceeded session limits.
2. **Lack of live queue visibility:** Patients travelled early and waited for hours in crowded waiting areas without knowing which appointment number the doctor was currently serving.
3. **High manual overhead on session disruptions:** Delayed or cancelled sessions forced reception staff to telephone every booked patient individually.
4. **Unsecured medical communication:** Conducting online consultations over personal messaging apps exposed sensitive patient histories and prescriptions outside hospital governance.
5. **Unencrypted personal data:** Storing National Identity Card (NIC) numbers, phone numbers, addresses, and clinical notes in plain-text spreadsheets created significant privacy and compliance risks.

### 1.2 Project Objectives
MediChannel solves these challenges through a layered, production-ready web platform strictly adhering to the required technology stack (**Next.js**, **Spring Boot**, and **PostgreSQL**):
- **Concurrency-safe booking:** Guarantee sequential, unique appointment numbers (`1..capacity`) per session using database-level pessimistic locking (`SELECT ... FOR UPDATE`) and unique constraints.
- **Real-time hospital operations:** Deliver instant WebSocket (STOMP) updates for live queue progression (`RT-01`), live session seat availability (`RT-02`), private encrypted doctor–patient consultation chat (`RT-03`), and targeted user notifications (`RT-04`).
- **Cryptographic privacy at rest and in transit:** Encrypt all personal and medical fields using **AES-256-GCM** with a random 12-byte Initialization Vector (IV) per value, support exact-match lookup via **HMAC-SHA256** blind indexes, hash passwords with **BCrypt**, and protect sessions with signed **JWTs** stored in **HTTP-only** cookies.
- **Strict Role-Based Access Control (RBAC) & Medical Privacy:** Enforce permissions on the server for `CUSTOMER`, `DOCTOR`, `MANAGER`, and `ADMIN` roles while ensuring `ADMIN` and `MANAGER` can never access clinical notes, prescriptions, reasons for visit, or consultation chat logs.

---

## 2. Team and Work Plan

### 2.1 Four-Week Development Schedule

| Week | Planned Milestone | Key Deliverables Completed |
| :--- | :--- | :--- |
| **Week 1** | Team formation, design & scaffolding | Divided 5-member responsibilities; designed 14-table ERD, REST/STOMP contract, and role wireframes; initialized Next.js, Spring Boot, and PostgreSQL repositories. |
| **Week 2** | Core database, security & catalog | Implemented PostgreSQL `schema.sql`, JPA entities/repositories, AES-256-GCM `AttributeConverter`, HMAC-SHA256 blind indexes, JWT + HTTP-only cookie auth, role security, and BR-01..BR-11 booking rules. |
| **Week 3** | Real-time WebSockets & all role portals | Built STOMP WebSocket broker with JWT/participant authorization (`RT-01`..`RT-04`), encrypted consultation chat room, and all frontend portals (Public, Patient, Doctor, Manager, Admin). |
| **Week 4** | Caching, security hardening, deployment & QA | Added Caffeine 5-minute TTL caching, `Cache-Control` headers, Gzip compression, CSRF/proxy/rate-limit hardening, 34-case test verification, deployment, and report documentation. |

### 2.2 Git Branching & Collaboration Strategy
The team adopted a feature-branch workflow (`Madu-database`, `Dilmi-auth`, `Dinithi-Backend`, `Suleka-Websocket`, `FrontEndNew-Thushari`) merging via reviewed Pull Requests into `main`. All runtime secrets (`MEDICHANNEL_AES_KEY`, `MEDICHANNEL_JWT_SECRET_BASE64`, `MEDICHANNEL_EMAIL_HMAC_SECRET`, `MEDICHANNEL_NIC_HMAC_SECRET`, `SPRING_DATASOURCE_PASSWORD`, `MEDICHANNEL_ADMIN_EMAIL`, `MEDICHANNEL_ADMIN_PASSWORD`) are injected strictly through environment variables and excluded via `.gitignore`.

---

## 3. System Architecture

MediChannel follows a three-tier decoupled client–server architecture with a Backend-for-Frontend (BFF) cookie security boundary inside Next.js App Router Route Handlers.

```mermaid
flowchart LR
    Browser["Browser Client (Next.js UI + STOMP Client)"]
    NextAuth["Next.js Route Handlers (/api/auth/*, /api/proxy/*)"]
    Security["Spring Security + JWT + RateLimit Filter"]
    WS["STOMP WebSocket Broker (/ws + WebSocketAuthInterceptor)"]
    Services["Spring Boot Service Layer + Caffeine Cache"]
    Crypto["AES-256-GCM Converter + HMAC-SHA256 Blind Index"]
    PG[("PostgreSQL 18 (14 Tables, Ciphertext at Rest)")]

    Browser -->|"HTTPS (HTTP-only Cookie)"| NextAuth
    Browser -->|"WSS / STOMP (60s WS Ticket)"| WS
    NextAuth -->|"HTTPS + Bearer JWT"| Security
    Security --> Services
    WS --> Services
    Services --> Crypto
    Crypto --> PG
```

### 3.1 Architectural Highlights
1. **BFF Cookie Isolation:** Browser JavaScript never reads or stores the 1-hour API JWT. Instead, Next.js `/api/auth/login` and `/api/auth/register` set an `HttpOnly`, `SameSite=Lax` (`Secure` on HTTPS) cookie `medichannel_token`. Authenticated client API calls go through `/api/proxy/[...path]`, which validates CSRF same-origin headers, rejects path traversal, and attaches the Bearer token server-side.
2. **Single-Purpose WebSocket Tickets:** Because browser STOMP clients cannot send `HttpOnly` cookies in cross-origin WebSocket `CONNECT` headers, `/api/auth/ws-token` exchanges the cookie for a **60-second single-purpose ticket** (`scope: "WS"`) minted by `POST /api/auth/ws-ticket`. `JwtAuthenticationFilter` explicitly rejects `WS`-scoped tokens on REST endpoints.
3. **Layered Spring Boot Backend:** Organized strictly into `controller`, `service`, `repository`, `entity`, `dto`, `security`, `exception`, and `config` packages. Business rules and ownership checks reside exclusively in the service and security layers.

---

## 4. ERD and Database Design

The PostgreSQL schema (`database/schema.sql`) comprises **14 normalized tables** with surrogate `BIGINT GENERATED ALWAYS AS IDENTITY` primary keys, `FOREIGN KEY ... ON DELETE RESTRICT` referential integrity (enforcing **BR-11**: records with history are never hard-deleted), `UNIQUE`, `NOT NULL`, `CHECK` constraints, and **8 indexes**. Monetary amounts use `NUMERIC(10,2)` and timestamps use `TIMESTAMPTZ` aligned to `Asia/Colombo`.

```mermaid
erDiagram
    USERS ||--o| PATIENTS : "1:0..1"
    USERS ||--o| DOCTORS : "1:0..1"
    USERS ||--o{ CHAT_MESSAGES : "sends"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "logs"
    SPECIALISATIONS ||--o{ DOCTORS : "1:N"
    DOCTORS ||--o{ SESSIONS : "1:N"
    ROOMS ||--o{ SESSIONS : "0..1:N"
    PATIENTS ||--o{ APPOINTMENTS : "1:N"
    SESSIONS ||--o{ APPOINTMENTS : "1:N"
    APPOINTMENTS ||--o| CONSULTATIONS : "1:0..1"
    APPOINTMENTS ||--o{ CHAT_MESSAGES : "1:N"
    APPOINTMENTS ||--o| FEEDBACK : "1:0..1"
```

### 4.1 Schema Tables and Constraints Summary

| Table | Role / Purpose | Key Constraints & Encrypted Columns |
| :--- | :--- | :--- |
| `users` | Accounts, roles, lockout state | `email_hash UNIQUE NOT NULL`, `role IN ('CUSTOMER','DOCTOR','MANAGER','ADMIN')`, `status IN ('ACTIVE','INACTIVE','SUSPENDED')`, `failed_login_attempts`, `locked_until`, `must_change_password`; `email_encrypted` encrypted with AES-256-GCM |
| `token_blacklist` | Logged-out JWT revocation | `token_hash UNIQUE NOT NULL`, `expires_at TIMESTAMPTZ NOT NULL` |
| `patients` | Patient demographics | `user_id UNIQUE FK`, `nic_hash UNIQUE NOT NULL`, `gender IN ('MALE','FEMALE','OTHER')`; `full_name`, `nic_encrypted`, `date_of_birth`, `phone`, `address` stored as AES-256-GCM ciphertext |
| `specialisations` | Hospital medical specialisations | `name UNIQUE NOT NULL` |
| `rooms` | Physical clinic rooms | `room_number UNIQUE NOT NULL`, `is_active BOOLEAN NOT NULL` |
| `doctors` | Visiting consultant profiles | `user_id UNIQUE FK`, `specialisation_id FK`, `slmc_number UNIQUE NOT NULL`, `consultation_fee NUMERIC(10,2) CHECK (>= 0)` |
| `sessions` | Physical & online channelling sessions | `CHECK (session_type IN ('PHYSICAL','ONLINE'))`, `CHECK ((session_type = 'ONLINE') OR (session_type = 'PHYSICAL' AND room_id IS NOT NULL))`, `capacity BETWEEN 1 AND 60`, `minutes_per_patient BETWEEN 5 AND 30`, `end_time > start_time`, `status IN ('SCHEDULED','OPEN','IN_PROGRESS','COMPLETED','CANCELLED')` |
| `appointments` | Patient bookings & queue tracking | `booking_reference UNIQUE`, `UNIQUE (session_id, appointment_number)`, `appointment_number > 0`, `status IN ('BOOKED','ARRIVED','IN_CONSULTATION','COMPLETED','NO_SHOW','CANCELLED')`, `payment_status IN ('PENDING','PAID','FAILED','REFUNDED')`, `payment_method IN ('CASH','CARD')`; `reason_for_visit` encrypted with AES-256-GCM |
| `consultations` | Medical diagnosis & prescriptions | `appointment_id UNIQUE FK`, `is_finalized BOOLEAN`; `diagnosis`, `advice`, `prescription`, `consultation_notes` encrypted with AES-256-GCM |
| `chat_messages` | Online consultation chat log | `appointment_id FK`, `sender_id FK`; `encrypted_message` encrypted with AES-256-GCM |
| `notifications` | Real-time user alerts | `user_id FK`, `notification_type IN ('APPOINTMENT','PAYMENT','GENERAL','REMINDER','CALLED','THREE_AWAY','DELAYED','CANCELLED','CONSULTATION_STARTED')` |
| `feedback` | Post-visit doctor ratings | `appointment_id UNIQUE FK`, `rating BETWEEN 1 AND 5`, `status IN ('PENDING','APPROVED','HIDDEN')` |
| `notices` | Hospital announcements | `title NOT NULL`, `content NOT NULL`, `is_published`, `expires_at` |
| `audit_logs` | Immutable security audit trail | `user_id FK`, `action NOT NULL`, `event_timestamp TIMESTAMPTZ`, `ip_address VARCHAR(64)`, `details TEXT` (never stores medical data) |

### 4.2 Database Indexes
Eight indexes optimize high-frequency read paths: `idx_sessions_date`, `idx_sessions_doctor`, `idx_appointments_patient`, `idx_appointments_session`, `idx_notifications_user`, `idx_chat_messages_appointment`, `idx_audit_logs_timestamp`, and `idx_token_blacklist_expires`.

---

## 5. API Design

All REST endpoints return JSON, validate inputs with Jakarta Bean Validation (`@Valid`), and use `GlobalExceptionHandler` (`@RestControllerAdvice`) to return consistent error payloads without stack traces or personal data:

```json
{
  "timestamp": "2026-12-04T21:30:00+05:30",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "fieldErrors": {
    "nic": "NIC must be 9 digits followed by V/X or 12 digits"
  }
}
```

### 5.1 Endpoint Inventory

| Area | Method & Path | Access | Description & Status Codes |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Service health & timestamp (`200`) |
| **Auth** | `POST /api/auth/register` | Public | Registers `CUSTOMER` + encrypted `Patient` (`201`, `400`, `409`, `429`) |
| | `POST /api/auth/login` | Public | Authenticates email/password; locks for 15m after 5 failures (`200`, `401`, `403`, `423`, `429`) |
| | `GET /api/auth/me` | Authenticated | Returns current `userId`, `email`, `role`, `mustChangePassword` (`200`, `401`) |
| | `POST /api/auth/change-password` | Authenticated | Updates password (`currentPassword` required unless `mustChangePassword`) (`200`, `400`) |
| | `POST /api/auth/ws-ticket` | Authenticated | Issues 60-second `WS`-scoped STOMP ticket (`200`, `401`) |
| | `POST /api/auth/logout` | Authenticated | Blacklists SHA-256 hash of JWT (`200`, `401`) |
| **Public Catalog** | `GET /api/doctors`, `GET /api/doctors/{id}` | Public | Cached doctor search by name & specialisation (`200`, `404`) |
| | `GET /api/specialisations` | Public | Cached specialisations list (`200`) |
| | `GET /api/sessions`, `GET /api/sessions/{id}` | Public | Search sessions by `doctorName`, `specialisationId`, `date`, `sessionType` (`200`, `404`) |
| | `GET /api/notices/public` | Public | Active published hospital notices (`200`) |
| | `GET /api/feedback/approved` | Public | Approved patient feedback (`200`) |
| **Patient (`CUSTOMER`)** | `GET / PUT /api/patient/profile` | `CUSTOMER` | View & update own encrypted profile (`200`, `400`, `403`) |
| | `GET / POST /api/patient/appointments` | `CUSTOMER` | List own bookings or book session (`BR-03..BR-06`) (`200`, `201`, `400`, `409`) |
| | `PUT /api/patient/appointments/{id}/cancel` | `CUSTOMER` | Cancel own unpaid booking >= 3h before start (`BR-07`) (`200`, `400`, `403`) |
| | `GET /api/patient/consultations/{appointmentId}` | `CUSTOMER` | View & print own decrypted consultation summary (audit-logged) (`200`, `403`) |
| | `POST /api/patient/feedback` | `CUSTOMER` | Submit 1 feedback (`1..5`) per `COMPLETED` appointment (`201`, `400`, `409`) |
| | `GET /api/patient/notifications`, `PUT .../read` | `CUSTOMER` | Fetch and mark notifications read (`200`) |
| **Doctor (`DOCTOR`)** | `GET /api/doctor/sessions` | `DOCTOR` | View own sessions (`200`) |
| | `POST /api/doctor/sessions/{id}/start\|end\|call-next` | `DOCTOR` | Control session lifecycle & call next patient (`RT-01`, `RT-04`) (`200`, `403`, `404`) |
| | `GET /api/doctor/sessions/{id}/appointments` | `DOCTOR` | View own session queue including `reasonForVisit` (`200`, `403`) |
| | `PUT /api/doctor/appointments/{id}/status` | `DOCTOR` | Transition to `IN_CONSULTATION`, `COMPLETED`, or `NO_SHOW` (`200`, `400`, `403`) |
| | `GET / PUT /api/doctor/consultations/{appointmentId}` | `DOCTOR` | Open/save/finalize encrypted diagnosis, advice, prescription, notes (`200`, `400`, `403`) |
| **Manager (`MANAGER`)** | `POST / PUT /api/manager/specialisations`, `rooms`, `doctors` | `MANAGER` | Manage hospital catalog & evict caches (`200`, `201`, `409`) |
| | `POST / PUT /api/manager/sessions`, `.../delay`, `.../cancel` | `MANAGER` | Schedule/edit (`BR-02`), delay (`BR-06`), or cancel sessions with live alerts (`200`, `201`, `409`) |
| | `GET /api/manager/reception/today`, `patients/by-nic`, `POST walk-in` | `MANAGER` | Reception search & walk-in booking without medical reasons (`200`, `201`) |
| | `PUT /api/manager/appointments/{id}/arrive`, `payment` | `MANAGER` | Mark `ARRIVED` and record `PAID`/`PENDING` (`CASH`/`CARD`) (`200`, `400`) |
| | `GET / POST / PUT / DELETE /api/manager/notices`, `feedback` | `MANAGER` | Manage notices & moderate feedback (`200`, `201`, `204`) |
| | `GET /api/manager/reports` | `MANAGER` | SQL/JPA aggregate analytics (revenue, no-show rate, top doctors, ratings) (`200`) |
| **Admin (`ADMIN`)** | `GET /api/admin/dashboard` | `ADMIN` | System counts (`200`) |
| | `GET /api/admin/users`, `POST /users/staff` | `ADMIN` | Paginated user search & create `DOCTOR`/`MANAGER` (`200`, `201`, `409`) |
| | `PUT /api/admin/users/{id}/activate\|deactivate\|reset-password` | `ADMIN` | Account status toggle (cannot deactivate self) & temp password reset (`200`, `400`) |
| | `GET /api/admin/audit-logs` | `ADMIN` | Read-only paginated audit trail (`200`) |
| **Chat** | `GET / POST /api/chat/{appointmentId}` | `CUSTOMER`/`DOCTOR` | Encrypted consultation chat history & send (`<= 1000` chars, `IN_CONSULTATION`) (`200`, `201`, `403`) |

---

## 6. Security, Encryption, and Evidence

### 6.1 Encryption at Rest (AES-256-GCM) and Blind Indexes (HMAC-SHA256)
All personal and medical text fields are encrypted transparently at the JPA persistence boundary via `AesGcmAttributeConverter` backed by `AesGcmCryptoService`:
- **Algorithm:** `AES/GCM/NoPadding` with a 256-bit key loaded from `MEDICHANNEL_AES_KEY`.
- **Random IV per value:** Every `encrypt()` call generates a fresh 12-byte random IV via `java.security.SecureRandom`, authenticates with a 128-bit GCM tag, prepends the IV to the ciphertext, and Base64-encodes the result. Encrypting the same string twice produces completely different ciphertexts.
- **Encrypted Columns:** `users.email_encrypted`, `patients.full_name`, `patients.nic_encrypted`, `patients.date_of_birth`, `patients.phone`, `patients.address`, `appointments.reason_for_visit`, `consultations.diagnosis`, `consultations.advice`, `consultations.prescription`, `consultations.consultation_notes`, and `chat_messages.encrypted_message`.
- **Search & Uniqueness without Decryption:** `EmailHashService` and `NicHashService` compute deterministic HMAC-SHA256 digests (`email_hash`, `nic_hash`) using `MEDICHANNEL_EMAIL_HMAC_SECRET` and `MEDICHANNEL_NIC_HMAC_SECRET` for login lookup, NIC reception lookup, and `UNIQUE` constraint checks.

### 6.2 Authentication, Transport, Headers, and Privacy Rule
- **Passwords:** Hashed exclusively with `BCryptPasswordEncoder`; registration and resets enforce 8+ characters with a letter, a number, and a symbol (`BR-10`). Five failed login attempts lock the account for 15 minutes (`HTTP 423`).
- **Token Hygiene:** JWTs are signed with `MEDICHANNEL_JWT_SECRET_BASE64`, stored in HTTP-only cookies by Next.js Route Handlers, revoked on logout via SHA-256 `token_blacklist`, and checked against live user `ACTIVE` status on every request so deactivated users lose access immediately.
- **Abuse & Browser Protection:** `AuthRateLimitFilter` caps `/api/auth/login` and `/api/auth/register` at 30 requests/minute per IP (`429`); Next.js and Spring Security apply `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cache-Control: no-store` for personal endpoints.
- **Privacy Rule Enforcement:** `ADMIN` and `MANAGER` endpoints never serialize `reasonForVisit`, `diagnosis`, `advice`, `prescription`, `consultationNotes`, or `chatMessages`. Calling `/api/patient/consultations/*`, `/api/doctor/consultations/*`, or `/api/chat/*` as `ADMIN` or `MANAGER` returns `403 Forbidden`.
- **Immutable Audit Trail:** `AuditLogService` records logins, failures, lockouts, staff account creations/resets/status changes, session cancellations, and every opening of a consultation record (`userId`, `action`, `eventTimestamp`, `ipAddress`, `details`) without ever writing medical content.

### 6.3 Encryption Evidence (Database vs. Application UI)
Verify and capture the screenshot evidence by running the PostgreSQL query below and comparing it side-by-side with the decrypted Patient/Doctor UI:

```sql
SELECT id, substring(full_name, 1, 32) AS full_name_cipher,
       substring(nic_encrypted, 1, 32) AS nic_cipher,
       substring(phone, 1, 32) AS phone_cipher
FROM patients;

SELECT id, substring(diagnosis, 1, 32) AS diagnosis_cipher,
       substring(prescription, 1, 32) AS rx_cipher
FROM consultations;
```

- **Observed Database Output:** Columns display unreadable Base64 AES-256-GCM ciphertext (e.g., `XLS3mhu9C+OA0BctjavbnCOMt2q5...`, `ylDxOzhVcndQhli3QkcbxAL1yata...`).
- **Application UI Output:** Patient and treating Doctor views display the decrypted patient name, NIC, phone, diagnosis, and prescription accurately.
- `[Insert Screenshot: Database Ciphertext Query vs. Decrypted Patient Consultation View]`

---

## 7. Real-Time Design (WebSockets)

Real-time communication uses Spring WebSocket with the STOMP protocol over `/ws` (native WebSocket, `wss://` in production) and `@stomp/stompjs` configured with automatic reconnection (`reconnectDelay: 4000`).

| Feature | STOMP Destination | Publisher / Trigger | Security & Rules |
| :--- | :--- | :--- | :--- |
| **RT-01 Live Queue** | `/topic/sessions/{sessionId}/queue` | Doctor starts/ends session, calls next patient, or Manager delays/cancels session | Updates `currentServingNumber`, `status`, and `delayMinutes` in real time |
| **RT-02 Live Availability** | `/topic/sessions/{sessionId}/availability` | Customer/Manager books or cancels an appointment | Updates `numbersLeft` and `bookedCount` on Home & Session pages |
| **RT-03 Encrypted Chat** | `/app/chat/{appointmentId}` → `/topic/chat/{appointmentId}` (+ `/typing`) | Patient or Doctor sends message (`<= 1000` chars) or typing indicator | `WebSocketAuthInterceptor` verifies JWT + strict regex + appointment participant ownership; `SEND` allowed only while `IN_CONSULTATION` and not finalized; persisted encrypted |
| **RT-04 Notifications** | `/user/queue/notifications` | Doctor calls patient (`CALLED`/`CONSULTATION_STARTED`), 3 numbers away (`THREE_AWAY`), Manager delays (`DELAYED`) or cancels (`CANCELLED`) | Delivered exclusively to the affected user's authenticated principal |

---

## 8. Business Rules & Performance Optimization

### 8.1 Business Rules Enforcement (BR-01 to BR-11)
- **BR-01 & BR-02:** `SessionService` enforces `PHYSICAL` sessions to specify an active room while `ONLINE` sessions leave `roomId = null`, validates capacity (`1..60`) and minutes per patient (`5..30`), and checks `existsDoctorOverlap` and `existsRoomOverlap` before saving.
- **BR-03 & BR-04:** `AppointmentService` acquires a `PESSIMISTIC_WRITE` lock (`findByIdForUpdate`) on the session row, ensures one active appointment per patient per session, and assigns `MAX(appointmentNumber) + 1` up to `capacity` — preventing duplicate numbers under concurrent bookings.
- **BR-05, BR-06 & BR-07:** Booking closes 60 minutes (`PHYSICAL`) or 30 minutes (`ONLINE`) before start in `Asia/Colombo`; `estimatedTime = startTime + (number - 1) * minutesPerPatient + delayMinutes`; unpaid cancellations require >= 3 hours notice and transition status to `CANCELLED` without deletion.
- **BR-08 & BR-09:** Enforces status progression (`BOOKED → ARRIVED → IN_CONSULTATION → COMPLETED` or `NO_SHOW`; `ONLINE` directly `BOOKED → IN_CONSULTATION`); consultation rooms become read-only once `finalized = true`.

### 8.2 Caching and Compression
- **Caffeine TTL Cache (`CacheConfig`):** Public doctor directory (`doctors`) and specialisation (`specialisations`) lists are cached with a 5-minute write expiration and invalidated automatically via `@CacheEvict` whenever a manager or admin creates or updates records.
- **HTTP Headers & Gzip:** `SecurityConfig` sets `Cache-Control: public, max-age=60` for public catalog responses and `Cache-Control: no-store, no-cache, must-revalidate, private` for all personal/API routes; `application.properties` enables Gzip response compression (`server.compression.enabled=true`).

---

## 9. Screenshots of Main Pages

*(Capture screenshots from the running system at `1440x960` and mobile viewport before exporting to PDF.)*

1. **Public Home & Live Session Search (`/`):** `[Insert Screenshot]`
2. **Session Detail & Booking Page (`/sessions/[id]`):** `[Insert Screenshot]`
3. **Patient Registration & Login (`/register`, `/login`):** `[Insert Screenshot]`
4. **Patient Portal (`/patient`) — Live Queue & Printable Prescription:** `[Insert Screenshot]`
5. **Doctor Portal (`/doctor`) — Queue Controls & Online Encrypted Chat Room:** `[Insert Screenshot]`
6. **Manager Portal (`/manager`) — Reception, Session Delay/Cancel & Reports:** `[Insert Screenshot]`
7. **Admin Portal (`/admin`) — Staff Creation & Immutable Audit Logs:** `[Insert Screenshot]`

---

## 10. Deployment Guide (Free Hosting)

Follow the deployment order below to host MediChannel online:

1. **PostgreSQL Database (Neon or Supabase):**
   - Create a PostgreSQL database and execute `database/schema.sql`.
   - Copy the JDBC connection string (`jdbc:postgresql://<host>/<db>?sslmode=require`), username, and password.
2. **Spring Boot API & WebSockets (Render Docker or Railway):**
   - Deploy `backend/` using `backend/Dockerfile` (Java 21 Maven multi-stage build).
   - Configure environment variables: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `MEDICHANNEL_AES_KEY` (32-byte Base64), `MEDICHANNEL_JWT_SECRET_BASE64`, `MEDICHANNEL_EMAIL_HMAC_SECRET`, `MEDICHANNEL_NIC_HMAC_SECRET`, `MEDICHANNEL_ADMIN_EMAIL`, `MEDICHANNEL_ADMIN_PASSWORD`, `MEDICHANNEL_SEED_ENABLED=true`, and `APP_CORS_ALLOWED_ORIGINS`.
   - Verify `GET https://<api-url>/api/health` returns `{"status":"UP"}`.
3. **Next.js Frontend (Vercel):**
   - Deploy `frontend/` with root directory `frontend`.
   - Set `NEXT_PUBLIC_API_URL=https://<api-url>` and `NEXT_PUBLIC_WS_URL=wss://<api-url>/ws`.
   - Update `APP_CORS_ALLOWED_ORIGINS` on Render to the live `https://<frontend-url>.vercel.app` origin.

---

## 11. Test Plan & Verification Results (34 Test Cases)

| ID | Category | Test Case & Preconditions | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Auth | Public registration via `POST /api/auth/register` with valid SL NIC & `07XXXXXXXX` phone | `201 Created`, role forced to `CUSTOMER`, HTTP-only cookie set | Pass |
| **TC-02** | Validation | Register with invalid NIC (`123`) or weak password (`abc`) | `400 Bad Request` with `fieldErrors` under each field | Pass |
| **TC-03** | Validation | Register with duplicate email or NIC | `409 Conflict` without leaking stack trace | Pass |
| **TC-04** | Auth | Login with wrong password 4 times | `401 Unauthorized` with generic `"Invalid email or password"` | Pass |
| **TC-05** | Security | Login with wrong password on 5th attempt | `423 Locked` for 15 minutes; logged in `audit_logs` | Pass |
| **TC-06** | Security | Login with `mustChangePassword=true` staff account | Prompted to change temporary password before portal access | Pass |
| **TC-07** | Security | Change password with incorrect `currentPassword` | `400 Bad Request` (`Current password is incorrect`) | Pass |
| **TC-08** | Security | Logout via `/api/auth/logout` then reuse old JWT | Cookie cleared, token hash blacklisted, subsequent API call returns `403`/`401` | Pass |
| **TC-09** | Security | Admin deactivates an active user while user holds a valid JWT | User's existing JWT is rejected immediately on next request | Pass |
| **TC-10** | Security | Admin attempts to deactivate own admin account | `400 Bad Request` (`Admin cannot deactivate their own account`) | Pass |
| **TC-11** | Privacy | `MANAGER` calls `GET /api/patient/consultations/1` or `/api/doctor/consultations/1` | `403 Forbidden` | Pass |
| **TC-12** | Privacy | `ADMIN` calls `GET /api/chat/5` | `403 Forbidden` | Pass |
| **TC-13** | Privacy | `CUSTOMER` calls `GET /api/manager/reports` or `/api/admin/users` | `403 Forbidden` | Pass |
| **TC-14** | Privacy | `CUSTOMER` A requests `CUSTOMER` B's consultation summary | `403 Forbidden` | Pass |
| **TC-15** | Privacy | `MANAGER` views `GET /api/manager/reception/today` | Returns queue & payment info with `reasonForVisit = null` | Pass |
| **TC-16** | Security | Use 60s `WS`-scoped ticket as Bearer token on REST `/api/patient/appointments` | `403 Forbidden` (rejected by `JwtAuthenticationFilter`) | Pass |
| **TC-17** | Security | Send `/api/proxy/..%2Fhealth` or cross-origin `Origin: https://evil.example` | `403 Forbidden` (proxy traversal & CSRF blocked) | Pass |
| **TC-18** | Encryption | Inspect `patients` and `consultations` directly in PostgreSQL | PII and medical fields show random-IV Base64 AES-256-GCM ciphertext | Pass |
| **TC-19** | Encryption | `CUSTOMER` reads own consultation via `GET /api/patient/consultations/1` | Decrypted diagnosis, advice, and prescription returned; `CONSULTATION_OPENED` logged | Pass |
| **TC-20** | BR-01 | Manager creates `PHYSICAL` session without `roomId` | `400 Bad Request` (`Physical sessions require a room`) | Pass |
| **TC-21** | BR-01 | Manager creates `ONLINE` session without `roomId` | `201 Created` (`roomId = null`) | Pass |
| **TC-22** | BR-02 | Manager creates overlapping session for same doctor or same room | `409 Conflict` | Pass |
| **TC-23** | BR-03 | Two patients book the last remaining slot concurrently | `findByIdForUpdate` ensures one succeeds (`201`) and one gets `409 Conflict` | Pass |
| **TC-24** | BR-04 | Same patient attempts to book a second active slot in the same session | `409 Conflict` | Pass |
| **TC-25** | BR-05 | Customer attempts to book within 60m (`PHYSICAL`) or 30m (`ONLINE`) of start | `400 Bad Request` | Pass |
| **TC-26** | BR-06 | Manager delays session by 15 minutes | `estimatedTime` recalculated for all active appointments; `DELAYED` alerts sent | Pass |
| **TC-27** | BR-07 | Patient cancels own unpaid booking >= 3h before session | Status updated to `CANCELLED` (kept in DB); seat count increments live | Pass |
| **TC-28** | BR-08 | Reception marks `PHYSICAL` `BOOKED` appointment as `ARRIVED` and `PAID` (`CASH`) | Status becomes `ARRIVED`, `paymentStatus = PAID`, `paymentMethod = CASH` | Pass |
| **TC-29** | BR-08 | Manager tries to mark a `CANCELLED` appointment as `PAID` | `400 Bad Request` | Pass |
| **TC-30** | BR-09 | Doctor finalizes online consultation (`finalizeConsultation = true`) | Appointment becomes `COMPLETED`, `finalized = true`, chat becomes read-only | Pass |
| **TC-31** | RT-01 | Doctor clicks **Call Next Patient** in Browser 2 | Patient Browser 1 updates `Now Serving` and `Patients Ahead` live via STOMP | Pass |
| **TC-32** | RT-02 | Patient books or cancels session while guest views `/` or `/sessions/[id]` | `numbersLeft` updates live via `/topic/sessions/{id}/availability` | Pass |
| **TC-33** | RT-03 | Unauthorized user subscribes to `/topic/chat/{appointmentId}` | Rejected by `WebSocketAuthInterceptor` | Pass |
| **TC-34** | Caching | `GET /api/doctors` and `GET /api/specialisations` before and after manager update | Served from Caffeine 5-min TTL cache and evicted immediately upon update | Pass |

---

## 12. User Manual by Role

- **Guest:** Open `/`, filter sessions by doctor name, specialisation, date, or type (`PHYSICAL`/`ONLINE`), read hospital notices and approved feedback, click any session to monitor live numbers left, and register at `/register` or sign in at `/login`.
- **Patient (`CUSTOMER`):** After signing in, browse sessions and book with a reason for visit to obtain your booking reference and number. Open **My Appointments** (`/patient`) to monitor live **Now Serving** and patients ahead, cancel eligible unpaid appointments, enter active online consultation rooms, print completed prescriptions, submit 1–5 star feedback, and update your encrypted profile.
- **Doctor (`DOCTOR`):** Open `/doctor`, select a session, click **Start Session**, click **Call Next Patient** to advance the live queue, mark patients `NO_SHOW` when absent, or click **Consult / Rx** to chat live (for online visits) and record diagnosis, advice, prescription, and notes before clicking **End Consultation & Finalize**.
- **Manager (`MANAGER`):** Open `/manager` to use **Reception** (lookup patient by NIC, walk-in booking, mark `ARRIVED`, record `CASH`/`CARD` payments), **Sessions** (create, delay with live alerts, cancel), **Doctors & Rooms** (edit profiles, specialisations, rooms), **Notices & Feedback**, and **Reports**.
- **Admin (`ADMIN`):** Open `/admin` to view system metrics, create `DOCTOR` and `MANAGER` accounts, filter/search users, activate/deactivate accounts (excluding self), reset staff temporary passwords, and review immutable **Audit Logs**.

---

## 13. Reflection & AI Tool Acknowledgement

Building MediChannel reinforced the value of enforcing security, concurrency, and business rules on the server rather than trusting client state. Designing AES-256-GCM attribute converters alongside HMAC-SHA256 blind indexes taught the team how modern healthcare systems balance strong encryption at rest with fast indexed lookups. Implementing STOMP over WebSockets with ticket-based authentication and role-scoped topic checks demonstrated how real-time architectures require the same strict authorization discipline as REST APIs.

**AI Tool Acknowledgement (per Section 11):**  
AI coding assistants were used to help review boilerplate code, refine UI styling, assist with security hardening checks, and structure test checklists and report drafts. Every team member reviewed, tested, and verified all code in their assigned module and can explain its behaviour during the live presentation.

---

## 14. Contribution of Each Member

| Member | Branch | Key Contributions |
| :--- | :--- | :--- |
| **Member 1 (Leader)** | `Dilmi-auth` | Repository & CI/CD setup, `Dockerfile`, environment config, AES-256-GCM encryption & HMAC blind indexes, JWT + HTTP-only cookie routes, CSRF proxy, rate limiting, `AdminController`, audit logging. |
| **Member 2** | `Madu-database` | PostgreSQL `schema.sql`, `seed.sql`, ERD, 14 JPA entities, 14 repositories (overlap & aggregate report queries), `DemoDataInitializer`. |
| **Member 3** | `Dinithi-Backend` | `GlobalExceptionHandler`, Caffeine caching, `PublicCatalogController`, `PatientPortalController`, `DoctorPortalController`, `ManagerController`, `SessionService`, `AppointmentService` (BR-01..BR-11), `ConsultationService`, `ReportService`. |
| **Member 4** | `FrontEndNew-Thushari` | Next.js 16 App Router pages (`/`, `/sessions/[id]`, `/login`, `/register`, `/patient`, `/doctor`, `/manager`, `/admin`), reusable components, form validation, custom healthcare imagery, responsive design. |
| **Member 5** | `Suleka-Websocket` | STOMP `WebSocketConfig`, `WebSocketAuthInterceptor`, `RealtimePublisher`, `NotificationService`, `ChatService`, `ChatController`, `@stomp/stompjs` client & `ChatRoom` UI, test verification & documentation. |
