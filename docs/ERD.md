# MediChannel — Entity-Relationship Diagram & Database Design

**Database Engine:** PostgreSQL 18 (`medichannel_db`, schema `public`)  
**Source Schema:** [`database/schema.sql`](../database/schema.sql)

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o| PATIENTS : "has profile"
    USERS ||--o| DOCTORS : "has profile"
    USERS ||--o{ CHAT_MESSAGES : "sends"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "triggers"

    SPECIALISATIONS ||--o{ DOCTORS : "categorises"
    DOCTORS ||--o{ SESSIONS : "conducts"
    ROOMS ||--o{ SESSIONS : "hosts (PHYSICAL)"

    PATIENTS ||--o{ APPOINTMENTS : "books"
    SESSIONS ||--o{ APPOINTMENTS : "contains"

    APPOINTMENTS ||--o| CONSULTATIONS : "has record"
    APPOINTMENTS ||--o{ CHAT_MESSAGES : "has messages"
    APPOINTMENTS ||--o| FEEDBACK : "receives"

    USERS {
        bigint id PK
        varchar email_hash UK
        text email_encrypted
        text password_hash
        varchar role
        varchar status
        int failed_login_attempts
        timestamptz locked_until
        boolean must_change_password
        timestamptz created_at
    }

    TOKEN_BLACKLIST {
        bigint id PK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz created_at
    }

    PATIENTS {
        bigint id PK
        bigint user_id FK
        text full_name
        text nic_encrypted
        varchar nic_hash UK
        text date_of_birth
        varchar gender
        text phone
        text address
    }

    SPECIALISATIONS {
        bigint id PK
        varchar name UK
        text description
    }

    ROOMS {
        bigint id PK
        varchar room_number UK
        varchar room_name
        text location_description
        boolean is_active
    }

    DOCTORS {
        bigint id PK
        bigint user_id FK
        bigint specialisation_id FK
        varchar slmc_number UK
        text qualifications
        varchar display_name
        numeric consultation_fee
        text bio
    }

    SESSIONS {
        bigint id PK
        bigint doctor_id FK
        bigint room_id FK
        date session_date
        time start_time
        time end_time
        varchar session_type
        int capacity
        int minutes_per_patient
        int delay_minutes
        int current_serving_number
        numeric consultation_fee
        varchar status
    }

    APPOINTMENTS {
        bigint id PK
        varchar booking_reference UK
        bigint patient_id FK
        bigint session_id FK
        int appointment_number
        text reason_for_visit
        time estimated_time
        varchar status
        varchar payment_status
        varchar payment_method
        numeric amount
        timestamptz booked_at
    }

    CONSULTATIONS {
        bigint id PK
        bigint appointment_id FK
        text diagnosis
        text advice
        text prescription
        text consultation_notes
        boolean is_finalized
        timestamptz created_at
        timestamptz ended_at
    }

    CHAT_MESSAGES {
        bigint id PK
        bigint appointment_id FK
        bigint sender_id FK
        text encrypted_message
        timestamptz sent_at
    }

    NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        text message
        varchar notification_type
        boolean is_read
        timestamptz created_at
    }

    FEEDBACK {
        bigint id PK
        bigint appointment_id FK
        smallint rating
        text comment
        varchar status
        timestamptz created_at
    }

    NOTICES {
        bigint id PK
        varchar title
        text content
        timestamptz created_at
        timestamptz expires_at
        boolean is_published
    }

    AUDIT_LOGS {
        bigint id PK
        bigint user_id FK
        varchar action
        timestamptz event_timestamp
        varchar ip_address
        text details
    }
```

## 2. Table Summary & Key Constraints

| Table | Purpose | Key Constraints |
| :--- | :--- | :--- |
| `users` | Authentication & RBAC accounts | `email_hash UNIQUE NOT NULL`, `role IN ('CUSTOMER','DOCTOR','MANAGER','ADMIN')`, `status IN ('ACTIVE','INACTIVE','SUSPENDED')` |
| `token_blacklist` | Revoked JWT hashes on logout | `token_hash UNIQUE NOT NULL` |
| `patients` | Encrypted patient demographics | `user_id UNIQUE FK`, `nic_hash UNIQUE NOT NULL`, `gender IN ('MALE','FEMALE','OTHER')`; PII stored as AES-256-GCM ciphertext |
| `specialisations` | Medical specialties | `name UNIQUE NOT NULL` |
| `rooms` | Physical clinic rooms | `room_number UNIQUE NOT NULL` |
| `doctors` | Visiting consultant profiles | `user_id UNIQUE FK`, `specialisation_id FK`, `slmc_number UNIQUE NOT NULL`, `consultation_fee >= 0` (`NUMERIC(10,2)`) |
| `sessions` | Channelling sessions (`PHYSICAL`/`ONLINE`) | `room_id` nullable for `ONLINE` via `CHECK`, `capacity BETWEEN 1 AND 60`, `minutes_per_patient BETWEEN 5 AND 30`, `end_time > start_time`, `status IN ('SCHEDULED','OPEN','IN_PROGRESS','COMPLETED','CANCELLED')` |
| `appointments` | Patient bookings & queue numbers | `booking_reference UNIQUE`, `UNIQUE(session_id, appointment_number)`, `appointment_number > 0`, `status IN ('BOOKED','ARRIVED','IN_CONSULTATION','COMPLETED','NO_SHOW','CANCELLED')`, `payment_status IN ('PENDING','PAID','FAILED','REFUNDED')`, `payment_method IN ('CASH','CARD')` |
| `consultations` | Encrypted diagnosis, advice, prescription & notes | `appointment_id UNIQUE FK`, `is_finalized BOOLEAN NOT NULL DEFAULT FALSE` |
| `chat_messages` | Encrypted real-time online consultation chat | `appointment_id FK`, `sender_id FK`, `encrypted_message TEXT NOT NULL` |
| `notifications` | User-targeted queue & session alerts | `user_id FK`, `notification_type IN ('APPOINTMENT','PAYMENT','GENERAL','REMINDER','CALLED','THREE_AWAY','DELAYED','CANCELLED','CONSULTATION_STARTED')` |
| `feedback` | Post-visit patient ratings (1 per appointment) | `appointment_id UNIQUE FK`, `rating BETWEEN 1 AND 5`, `status IN ('PENDING','APPROVED','HIDDEN')` |
| `notices` | Hospital announcements | `title NOT NULL`, `content NOT NULL`, `is_published BOOLEAN` |
| `audit_logs` | Immutable security & access log (no medical data) | `user_id FK`, `action NOT NULL`, `event_timestamp TIMESTAMPTZ` |

## 3. Indexes

1. `idx_sessions_date` on `public.sessions(session_date)` — speeds up daily session filtering.
2. `idx_sessions_doctor` on `public.sessions(doctor_id)` — speeds up doctor schedule lookups.
3. `idx_appointments_patient` on `public.appointments(patient_id)` — speeds up "My Appointments" queries.
4. `idx_appointments_session` on `public.appointments(session_id)` — speeds up queue & capacity queries.
5. `idx_notifications_user` on `public.notifications(user_id)` — speeds up user notification feeds.
6. `idx_chat_messages_appointment` on `public.chat_messages(appointment_id)` — speeds up chat history loading.
7. `idx_audit_logs_timestamp` on `public.audit_logs(event_timestamp DESC)` — speeds up paginated audit log sorting.
8. `idx_token_blacklist_expires` on `public.token_blacklist(expires_at)` — supports token expiry cleanup.
