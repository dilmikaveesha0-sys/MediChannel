-- =========================================
-- MEDICHANNEL DATABASE SCHEMA
-- PostgreSQL
-- =========================================

-- Drop existing tables in dependency order when resetting cleanly
-- (Commented out for safe idempotent runs; uncomment for full reset)
-- DROP TABLE IF EXISTS public.token_blacklist, public.audit_logs, public.notices,
--     public.feedback, public.notifications, public.chat_messages,
--     public.consultations, public.appointments, public.sessions,
--     public.doctors, public.rooms, public.specialisations,
--     public.patients, public.users CASCADE;

-- 1. USERS
CREATE TABLE IF NOT EXISTS public.users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email_hash VARCHAR(128) NOT NULL UNIQUE,
    email_encrypted TEXT,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT users_role_check
        CHECK (role IN ('CUSTOMER', 'DOCTOR', 'MANAGER', 'ADMIN')),

    CONSTRAINT users_status_check
        CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED'))
);

-- 2. TOKEN BLACKLIST (JWT Logout Revocation)
CREATE TABLE IF NOT EXISTS public.token_blacklist (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. PATIENTS (Personal fields encrypted at rest with AES-256-GCM)
CREATE TABLE IF NOT EXISTS public.patients (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    nic_encrypted TEXT NOT NULL,
    nic_hash VARCHAR(128) NOT NULL UNIQUE,
    date_of_birth TEXT NOT NULL,
    gender VARCHAR(20) NOT NULL,
    phone TEXT NOT NULL,
    address TEXT,

    CONSTRAINT fk_patient_user
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE RESTRICT,

    CONSTRAINT patients_gender_check
        CHECK (gender IN ('MALE', 'FEMALE', 'OTHER'))
);

-- 4. SPECIALISATIONS
CREATE TABLE IF NOT EXISTS public.specialisations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

-- 5. ROOMS
CREATE TABLE IF NOT EXISTS public.rooms (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_number VARCHAR(30) NOT NULL UNIQUE,
    room_name VARCHAR(100),
    location_description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 6. DOCTORS
CREATE TABLE IF NOT EXISTS public.doctors (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    specialisation_id BIGINT NOT NULL,
    slmc_number VARCHAR(50) NOT NULL UNIQUE,
    qualifications TEXT NOT NULL,
    display_name VARCHAR(150) NOT NULL,
    consultation_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
    bio TEXT,

    CONSTRAINT fk_doctor_specialisation
        FOREIGN KEY (specialisation_id)
        REFERENCES public.specialisations(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_doctor_user
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE RESTRICT,

    CONSTRAINT doctors_fee_check
        CHECK (consultation_fee >= 0)
);

-- 7. SESSIONS (BR-01: PHYSICAL requires room_id; ONLINE does not)
CREATE TABLE IF NOT EXISTS public.sessions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    doctor_id BIGINT NOT NULL,
    room_id BIGINT,
    session_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    session_type VARCHAR(20) NOT NULL,
    capacity INTEGER NOT NULL,
    minutes_per_patient INTEGER NOT NULL DEFAULT 15,
    delay_minutes INTEGER NOT NULL DEFAULT 0,
    current_serving_number INTEGER NOT NULL DEFAULT 0,
    consultation_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',

    CONSTRAINT fk_session_doctor
        FOREIGN KEY (doctor_id)
        REFERENCES public.doctors(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_session_room
        FOREIGN KEY (room_id)
        REFERENCES public.rooms(id)
        ON DELETE RESTRICT,

    CONSTRAINT sessions_session_type_check
        CHECK (session_type IN ('PHYSICAL', 'ONLINE')),

    CONSTRAINT sessions_room_requirement_check
        CHECK ((session_type = 'ONLINE') OR (session_type = 'PHYSICAL' AND room_id IS NOT NULL)),

    CONSTRAINT sessions_capacity_check
        CHECK (capacity >= 1 AND capacity <= 60),

    CONSTRAINT sessions_minutes_per_patient_check
        CHECK (minutes_per_patient >= 5 AND minutes_per_patient <= 30),

    CONSTRAINT sessions_delay_check
        CHECK (delay_minutes >= 0),

    CONSTRAINT sessions_consultation_fee_check
        CHECK (consultation_fee >= 0),

    CONSTRAINT sessions_status_check
        CHECK (status IN ('SCHEDULED', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),

    CONSTRAINT chk_session_time
        CHECK (end_time > start_time)
);

-- 8. APPOINTMENTS (reason_for_visit encrypted at rest with AES-256-GCM)
CREATE TABLE IF NOT EXISTS public.appointments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_reference VARCHAR(32) NOT NULL UNIQUE,
    patient_id BIGINT NOT NULL,
    session_id BIGINT NOT NULL,
    appointment_number INTEGER NOT NULL,
    reason_for_visit TEXT,
    estimated_time TIME,
    status VARCHAR(20) NOT NULL DEFAULT 'BOOKED',
    payment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    payment_method VARCHAR(20),
    amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    booked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_appointment_number
        UNIQUE (session_id, appointment_number),

    CONSTRAINT fk_appointment_patient
        FOREIGN KEY (patient_id)
        REFERENCES public.patients(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_appointment_session
        FOREIGN KEY (session_id)
        REFERENCES public.sessions(id)
        ON DELETE RESTRICT,

    CONSTRAINT appointments_appointment_number_check
        CHECK (appointment_number > 0),

    CONSTRAINT appointments_status_check
        CHECK (status IN (
            'BOOKED', 'ARRIVED', 'IN_CONSULTATION',
            'COMPLETED', 'NO_SHOW', 'CANCELLED'
        )),

    CONSTRAINT appointments_payment_status_check
        CHECK (payment_status IN (
            'PENDING', 'PAID', 'FAILED', 'REFUNDED'
        )),

    CONSTRAINT appointments_payment_method_check
        CHECK (payment_method IS NULL OR payment_method IN ('CASH', 'CARD')),

    CONSTRAINT appointments_amount_check
        CHECK (amount >= 0)
);

-- 9. CONSULTATIONS (Medical fields encrypted at rest with AES-256-GCM)
CREATE TABLE IF NOT EXISTS public.consultations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id BIGINT NOT NULL UNIQUE,
    diagnosis TEXT,
    advice TEXT,
    prescription TEXT,
    consultation_notes TEXT,
    is_finalized BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMPTZ,

    CONSTRAINT fk_consultation_appointment
        FOREIGN KEY (appointment_id)
        REFERENCES public.appointments(id)
        ON DELETE RESTRICT
);

-- 10. CHAT MESSAGES (Message encrypted at rest with AES-256-GCM)
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,
    encrypted_message TEXT NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_chat_appointment
        FOREIGN KEY (appointment_id)
        REFERENCES public.appointments(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_chat_sender
        FOREIGN KEY (sender_id)
        REFERENCES public.users(id)
        ON DELETE RESTRICT
);

-- 11. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(30) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE RESTRICT,

    CONSTRAINT notifications_notification_type_check
        CHECK (notification_type IN (
            'APPOINTMENT', 'PAYMENT', 'GENERAL', 'REMINDER',
            'CALLED', 'THREE_AWAY', 'DELAYED', 'CANCELLED', 'CONSULTATION_STARTED'
        ))
);

-- 12. FEEDBACK
CREATE TABLE IF NOT EXISTS public.feedback (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id BIGINT NOT NULL UNIQUE,
    rating SMALLINT NOT NULL,
    comment TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_feedback_appointment
        FOREIGN KEY (appointment_id)
        REFERENCES public.appointments(id)
        ON DELETE RESTRICT,

    CONSTRAINT feedback_rating_check
        CHECK (rating >= 1 AND rating <= 5),

    CONSTRAINT feedback_status_check
        CHECK (status IN ('PENDING', 'APPROVED', 'HIDDEN'))
);

-- 13. NOTICES
CREATE TABLE IF NOT EXISTS public.notices (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ,
    is_published BOOLEAN NOT NULL DEFAULT TRUE
);

-- 14. AUDIT LOGS (Immutable log; never contains medical data)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT,
    action VARCHAR(150) NOT NULL,
    event_timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(64),
    details TEXT,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE RESTRICT
);

-- =========================================
-- INDEXES
-- =========================================

CREATE INDEX IF NOT EXISTS idx_sessions_date
ON public.sessions(session_date);

CREATE INDEX IF NOT EXISTS idx_sessions_doctor
ON public.sessions(doctor_id);

CREATE INDEX IF NOT EXISTS idx_appointments_patient
ON public.appointments(patient_id);

CREATE INDEX IF NOT EXISTS idx_appointments_session
ON public.appointments(session_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user
ON public.notifications(user_id);

CREATE INDEX IF NOT EXISTS idx_chat_messages_appointment
ON public.chat_messages(appointment_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp
ON public.audit_logs(event_timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_token_blacklist_expires
ON public.token_blacklist(expires_at);

-- =========================================
-- END OF MEDICHANNEL DATABASE SCHEMA
-- =========================================
