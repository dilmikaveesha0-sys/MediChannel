# MediChannel — Hospital Channelling & Appointment System

A secure, real-time full-stack hospital channelling and online consultation platform for **Lanka Care Hospital, Colombo**, built with **Next.js (App Router)**, **Spring Boot (REST + STOMP WebSockets)**, and **PostgreSQL**.

## Live URLs
- **Frontend (Netlify):** https://peaceful-jelly-1c65e5.netlify.app
- **Backend API & WebSockets (Render Docker):** https://medichannel.onrender.com
- **API Health Check:** https://medichannel.onrender.com/api/health

## Architecture & Tech Stack
- **Frontend:** Next.js 16 (App Router, TypeScript, Tailwind CSS), Node.js Route Handlers for HTTP-only Secure Cookie authentication, `@stomp/stompjs` for live WebSockets.
- **Backend:** Spring Boot 4 (Java 21), Spring Security (JWT + Role/Ownership enforcement), Spring Data JPA, STOMP WebSockets, Caffeine TTL Caching, Gzip Compression.
- **Database:** PostgreSQL (`database/schema.sql`, `database/seed.sql`) with AES-256-GCM encryption at rest for personal & medical fields and HMAC-SHA256 blind indexes for login/search/uniqueness.

## Roles
- **Guest:** Search doctors/sessions, view live numbers left, read hospital notices & approved feedback, register, sign in.
- **CUSTOMER (Patient):** Book physical/online appointments, track live queue ("Now Serving" & patients ahead), cancel unpaid appointments (>= 3h before), join private online consultation chat, view/print prescriptions, submit feedback, manage profile.
- **DOCTOR:** View own sessions & patient lists, start/end sessions, call next patient, mark `COMPLETED` / `NO_SHOW`, conduct encrypted online consultations, write diagnosis/advice/prescription/notes.
- **MANAGER:** Manage specialisations, rooms, doctor profiles, sessions (create, edit, delay, cancel), reception check-in (`ARRIVED`), payments (`CASH`/`CARD`), walk-in bookings, notices, feedback moderation, and SQL/JPA reports.
- **ADMIN:** Create `DOCTOR` and `MANAGER` accounts, search/filter/paginate users, activate/deactivate accounts (except own), reset staff temporary passwords, view immutable audit logs (no medical data).

## Required Environment Variables

### Backend (`backend/`)
| Variable | Description |
| :--- | :--- |
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC URL (e.g. `jdbc:postgresql://localhost:5432/medichannel_db`) |
| `SPRING_DATASOURCE_USERNAME` | PostgreSQL username |
| `SPRING_DATASOURCE_PASSWORD` | PostgreSQL password |
| `MEDICHANNEL_AES_KEY` | Base64-encoded 32-byte (256-bit) AES-GCM key |
| `MEDICHANNEL_JWT_SECRET_BASE64` | Base64-encoded 256-bit+ HMAC secret for JWT signing |
| `MEDICHANNEL_EMAIL_HMAC_SECRET` | Secret key for HMAC-SHA256 email blind index |
| `MEDICHANNEL_NIC_HMAC_SECRET` | Secret key for HMAC-SHA256 NIC blind index |
| `MEDICHANNEL_ADMIN_EMAIL` | Initial ADMIN email created at startup |
| `MEDICHANNEL_ADMIN_PASSWORD` | Initial ADMIN password created at startup |
| `APP_CORS_ALLOWED_ORIGINS` | Allowed frontend origin (e.g. `http://localhost:3000` or deployed frontend URL) |
| `MEDICHANNEL_SEED_ENABLED` | `true` to seed initial sample data on empty database |

### Frontend (`frontend/`)
| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Backend base URL (e.g. `http://localhost:8080`) |
| `NEXT_PUBLIC_WS_URL` | Optional WebSocket broker URL (e.g. `ws://localhost:8080/ws` or `wss://.../ws`) |

## Running Locally
1. Create PostgreSQL database `medichannel_db` and run `database/schema.sql`.
2. Export the backend environment variables and run:
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
3. Run the Next.js frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000`.
