-- =========================================
-- MEDICHANNEL REFERENCE SEED DATA (FICTIONAL)
-- Note: Encrypted user/patient/consultation/chat records are seeded
-- automatically by DemoDataInitializer at backend startup when
-- app.seed.enabled=true so that AES-256-GCM ciphertext and HMAC-SHA256
-- hashes match the runtime environment secrets.
-- =========================================

BEGIN;

-- 1. SPECIALISATIONS
INSERT INTO public.specialisations (name, description) VALUES
('Cardiology', 'Heart, blood pressure, and cardiovascular specialist'),
('Dermatology', 'Skin, hair, and nail care specialist'),
('Pediatrics', 'Child and adolescent healthcare specialist'),
('General Medicine', 'Primary care, fever, and general medical consultations'),
('Neurology', 'Brain, spine, and nervous system specialist'),
('Orthopedics', 'Bone, joint, and musculoskeletal care')
ON CONFLICT (name) DO NOTHING;

-- 2. ROOMS
INSERT INTO public.rooms (room_number, room_name, location_description, is_active) VALUES
('R101', 'Cardiology Suite 1', 'First Floor, East Wing', TRUE),
('R102', 'Consultation Room 2', 'First Floor, East Wing', TRUE),
('R103', 'Pediatrics Suite', 'First Floor, West Wing', TRUE),
('R201', 'General OPD Room 1', 'Second Floor, North Wing', TRUE),
('R202', 'Orthopedics Room', 'Second Floor, South Wing', TRUE)
ON CONFLICT (room_number) DO NOTHING;

-- 3. NOTICES
INSERT INTO public.notices (title, content, expires_at, is_published)
SELECT
    'Welcome to MediChannel — Lanka Care Hospital',
    'Book physical or online doctor consultations, track the live queue in real time, and access your consultation summaries securely.',
    '2027-12-31 23:59:59+05:30',
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM public.notices WHERE title = 'Welcome to MediChannel — Lanka Care Hospital'
);

INSERT INTO public.notices (title, content, expires_at, is_published)
SELECT
    'Online Consultation Guidelines',
    'Please join your online consultation room 10 minutes before your estimated time. Your private chat room opens automatically when the doctor calls your number.',
    '2027-12-31 23:59:59+05:30',
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM public.notices WHERE title = 'Online Consultation Guidelines'
);

COMMIT;
