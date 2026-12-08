# MediChannel — Week 16 Presentation & Live Demo Script

**Total Duration:** ~30 minutes (10 min Slides, 10 min Live Demo, 10 min Q&A)

---

## Part 1: Slide Deck Outline (10 Minutes, ~10–12 Slides)

1. **Title Slide:** Group number & name, MediChannel — Lanka Care Hospital Channelling & Appointment System, member names & roles.
2. **Problem Statement & Objectives (Member 1):** Paper registers, double-booked numbers, lack of live queue visibility, unencrypted spreadsheets, insecure personal messaging apps for telehealth.
3. **Team & Git Workflow (Member 1):** 5-member responsibilities, branch-per-feature + PR workflow, 60+ commits, environment-variable secret hygiene.
4. **System Architecture (Member 1 & Member 3):** Next.js 16 App Router (Vercel) + Node.js HTTP-only cookie route handlers ↔ Spring Boot 4 REST + STOMP WebSockets (Render Docker) ↔ PostgreSQL 18 (Neon).
5. **Database Design & ERD (Member 2):** 14 tables, `CHECK`/`UNIQUE`/`FK` constraints, `NUMERIC(10,2)` money, `Asia/Colombo` timezone, 8 indexes, ciphertext columns.
6. **Authentication, RBAC & Privacy Rule (Member 1):** 4 roles (`CUSTOMER`, `DOCTOR`, `MANAGER`, `ADMIN`), 5-attempt lockout, 60s WS-scoped tickets, `ADMIN`/`MANAGER` blocked from medical data.
7. **AES-256-GCM Encryption & Blind Indexes (Member 1 & Member 2):** Random 12-byte IV per encryption via `AesGcmAttributeConverter` + HMAC-SHA256 blind indexes (`email_hash`, `nic_hash`).
8. **Business Rules & Concurrency (Member 3):** BR-01 to BR-11, pessimistic write lock (`findByIdForUpdate`) guaranteeing unique sequential numbers under concurrent booking.
9. **Real-Time WebSockets & Caching (Member 5):** STOMP `/ws` topics (`RT-01` queue, `RT-02` availability, `RT-03` encrypted chat + typing, `RT-04` notifications) and Caffeine 5-min TTL caching + `Cache-Control: no-store`.
10. **Frontend UX & Role Portals (Member 4):** Pale-sage "Forest Quiet" responsive UI, per-field validation, loading/error/empty states across Guest, Patient, Doctor, Manager, and Admin portals.
11. **Testing & Verification Summary (Member 5):** 34 test cases covering RBAC, booking rules, encryption, WebSockets, and attack resistance.
12. **Conclusion & Reflection (All):** Lessons learned, challenges solved, Q&A readiness.

---

## Part 2: Live Demo Checklist (10 Minutes, Hosted URLs)

Open the live Spring Boot API `/api/health` a few minutes before presenting so Render wakes up.

1. **Physical & Online Booking (Member 4 & Member 3):**
   - Search doctors/sessions on `/` → open a `PHYSICAL` session → book as `CUSTOMER` → receive booking reference (`MC-...`), appointment number, estimated time, and room.
   - Open an `ONLINE` session and book a second appointment.
2. **Live Queue in Two Browsers (Member 5 & Member 3):**
   - Browser 1 (Patient on `/patient`) and Browser 2 (Doctor on `/doctor` in Incognito).
   - Doctor clicks **Start Session** and **Call Next Patient** → show Browser 1's **Now Serving** number, **Patients Ahead**, and **Alerts** bell update instantaneously without refresh.
3. **Online Consultation Chat & Prescription (Member 5 & Member 4):**
   - Doctor opens the `ONLINE` patient's consultation room → Patient clicks **Join Online Consultation**.
   - Show **Connected** status, live **Typing...** indicator, real-time encrypted messaging, then Doctor enters Diagnosis/Advice/Prescription and clicks **End Consultation & Finalize** → show chat becomes read-only and Patient views & prints the prescription.
4. **Session Cancellation Notification (Member 3):**
   - Manager logs into `/manager`, clicks **Cancel** on a test session → show Patient receives a live `CANCELLED` notification and appointment status updates.
5. **Encrypted Data in PostgreSQL (Member 2 & Member 1):**
   - Show Neon/PostgreSQL query output (`patients.full_name`, `patients.nic_encrypted`, `consultations.diagnosis`, `chat_messages.encrypted_message`) displaying unreadable Base64 AES-256-GCM ciphertext alongside the decrypted values in the UI.
6. **Permission & Privacy Enforcement (Member 1):**
   - Show a `CUSTOMER` blocked from `/manager` and `/admin`, and show `MANAGER` receiving `403 Forbidden` when requesting `/api/patient/consultations/1`.
