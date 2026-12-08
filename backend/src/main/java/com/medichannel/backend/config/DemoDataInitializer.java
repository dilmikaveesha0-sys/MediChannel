package com.medichannel.backend.config;

import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;
import com.medichannel.backend.service.EmailHashService;
import com.medichannel.backend.service.NicHashService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;

/**
 * Seeds realistic fictional sample data (when enabled and empty) using the runtime AES-256-GCM & HMAC keys.
 */
@Configuration
public class DemoDataInitializer {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Bean
    @Order(2)
    public CommandLineRunner seedDemoData(
            UserRepository userRepository,
            PatientRepository patientRepository,
            SpecialisationRepository specialisationRepository,
            RoomRepository roomRepository,
            DoctorRepository doctorRepository,
            SessionRepository sessionRepository,
            AppointmentRepository appointmentRepository,
            ConsultationRepository consultationRepository,
            ChatMessageRepository chatMessageRepository,
            FeedbackRepository feedbackRepository,
            NoticeRepository noticeRepository,
            NotificationRepository notificationRepository,
            EmailHashService emailHashService,
            NicHashService nicHashService,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            if (!seedEnabled || doctorRepository.count() > 0) {
                return;
            }

            OffsetDateTime now = OffsetDateTime.now(COLOMBO_ZONE);
            LocalDate today = LocalDate.now(COLOMBO_ZONE);

            // Specialisations
            Specialisation cardiology = ensureSpec(specialisationRepository, "Cardiology", "Heart and cardiovascular care");
            Specialisation dermatology = ensureSpec(specialisationRepository, "Dermatology", "Skin, hair, and nail care");
            Specialisation general = ensureSpec(specialisationRepository, "General Medicine", "Primary care and general consultations");

            // Rooms
            Room r101 = ensureRoom(roomRepository, "R101", "Cardiology Suite 1", "First Floor, East Wing");
            Room r102 = ensureRoom(roomRepository, "R102", "OPD Room 2", "First Floor, West Wing");

            // Manager
            ensureUser(userRepository, emailHashService, passwordEncoder,
                    "manager@medichannel.lk", "Manager@123", "MANAGER", now);

            // Doctors
            User doc1User = ensureUser(userRepository, emailHashService, passwordEncoder,
                    "dr.silva@medichannel.lk", "Doctor@123", "DOCTOR", now);
            User doc2User = ensureUser(userRepository, emailHashService, passwordEncoder,
                    "dr.perera@medichannel.lk", "Doctor@123", "DOCTOR", now);
            User doc3User = ensureUser(userRepository, emailHashService, passwordEncoder,
                    "dr.fernando@medichannel.lk", "Doctor@123", "DOCTOR", now);

            Doctor doc1 = createDoctor(doctorRepository, doc1User.getId(), cardiology.getId(),
                    "SLMC-1042", "MBBS, MD (Cardiology)", "Dr. Nimal Silva", new BigDecimal("3500.00"),
                    "Senior Consultant Cardiologist with 15 years of clinical experience.");
            Doctor doc2 = createDoctor(doctorRepository, doc2User.getId(), dermatology.getId(),
                    "SLMC-2088", "MBBS, MD (Dermatology)", "Dr. Kavindi Perera", new BigDecimal("2800.00"),
                    "Consultant Dermatologist specialising in clinical and tele-dermatology.");
            Doctor doc3 = createDoctor(doctorRepository, doc3User.getId(), general.getId(),
                    "SLMC-3115", "MBBS, DFM", "Dr. Ruwan Fernando", new BigDecimal("2000.00"),
                    "Family Physician offering physical and online primary care consultations.");

            // Customers (Patients)
            User cust1User = ensureUser(userRepository, emailHashService, passwordEncoder,
                    "patient1@medichannel.lk", "Patient@123", "CUSTOMER", now);
            User cust2User = ensureUser(userRepository, emailHashService, passwordEncoder,
                    "patient2@medichannel.lk", "Patient@123", "CUSTOMER", now);

            Patient p1 = createPatient(patientRepository, nicHashService, cust1User.getId(),
                    "Kasun Jayawardena", "199512345678", "1995-04-18", "MALE", "0771234567", "42 Galle Road, Colombo 03");
            Patient p2 = createPatient(patientRepository, nicHashService, cust2User.getId(),
                    "Amaya Wickramasinghe", "985432109V", "1998-09-22", "FEMALE", "0719876543", "18 Kandy Road, Kadawatha");

            // Sessions (Upcoming Physical, Today Physical, Upcoming Online, Past Completed)
            Session s1 = createSession(sessionRepository, doc1.getId(), r101.getId(), today.plusDays(1),
                    LocalTime.of(9, 0), LocalTime.of(12, 0), "PHYSICAL", 20, 15, new BigDecimal("3500.00"), "SCHEDULED");
            Session s2 = createSession(sessionRepository, doc2.getId(), null, today.plusDays(1),
                    LocalTime.of(14, 0), LocalTime.of(16, 30), "ONLINE", 15, 10, new BigDecimal("2800.00"), "SCHEDULED");
            Session s3 = createSession(sessionRepository, doc3.getId(), r102.getId(), today,
                    LocalTime.of(16, 0), LocalTime.of(19, 0), "PHYSICAL", 25, 10, new BigDecimal("2000.00"), "OPEN");
            Session sPast = createSession(sessionRepository, doc1.getId(), r101.getId(), today.minusDays(2),
                    LocalTime.of(9, 0), LocalTime.of(11, 0), "PHYSICAL", 10, 15, new BigDecimal("3500.00"), "COMPLETED");
            Session sOnlineLive = createSession(sessionRepository, doc3.getId(), null, today,
                    LocalTime.of(20, 0), LocalTime.of(22, 0), "ONLINE", 12, 15, new BigDecimal("2000.00"), "IN_PROGRESS");
            sOnlineLive.setCurrentServingNumber(1);
            sessionRepository.save(sOnlineLive);

            // Appointments covering all statuses
            Appointment aCompleted = createAppt(appointmentRepository, "MC-DEMO-1001", p1.getId(), sPast.getId(), 1,
                    "Routine blood pressure checkup", LocalTime.of(9, 0), "COMPLETED", "PAID", "CARD",
                    new BigDecimal("3500.00"), now.minusDays(3));
            createAppt(appointmentRepository, "MC-DEMO-1002", p2.getId(), sPast.getId(), 2,
                    "Chest tightness after exercise", LocalTime.of(9, 15), "NO_SHOW", "PENDING", null,
                    new BigDecimal("3500.00"), now.minusDays(3));
            createAppt(appointmentRepository, "MC-DEMO-1003", p1.getId(), s1.getId(), 1,
                    "Follow-up ECG review", LocalTime.of(9, 0), "BOOKED", "PENDING", null,
                    new BigDecimal("3500.00"), now);
            createAppt(appointmentRepository, "MC-DEMO-1004", p2.getId(), s3.getId(), 1,
                    "Persistent cough and fever", LocalTime.of(16, 0), "ARRIVED", "PAID", "CASH",
                    new BigDecimal("2000.00"), now);
            Appointment aOnlineLive = createAppt(appointmentRepository, "MC-DEMO-1005", p1.getId(), sOnlineLive.getId(), 1,
                    "Online follow-up on medication", LocalTime.of(20, 0), "IN_CONSULTATION", "PAID", "CARD",
                    new BigDecimal("2000.00"), now);
            createAppt(appointmentRepository, "MC-DEMO-1006", p2.getId(), s2.getId(), 1,
                    "Skin rash consultation", LocalTime.of(14, 0), "CANCELLED", "PENDING", null,
                    new BigDecimal("2800.00"), now.minusHours(2));

            // Encrypted Consultation record
            Consultation c = new Consultation();
            c.setAppointmentId(aCompleted.getId());
            c.setDiagnosis("Mild essential hypertension (well controlled)");
            c.setAdvice("Reduce sodium intake, walk 30 minutes daily, monitor BP twice weekly.");
            c.setPrescription("Tab. Losartan 50mg - 1 tablet once daily in the morning for 30 days.");
            c.setConsultationNotes("BP 128/82 mmHg. Heart sounds normal.");
            c.setFinalized(true);
            c.setCreatedAt(now.minusDays(2));
            c.setEndedAt(now.minusDays(2));
            consultationRepository.save(c);

            // Encrypted Chat Message
            ChatMessage cm = new ChatMessage();
            cm.setAppointmentId(aOnlineLive.getId());
            cm.setSenderId(doc3User.getId());
            cm.setMessage("Hello Kasun, welcome to your online consultation. How are you feeling today?");
            cm.setSentAt(now.minusMinutes(5));
            chatMessageRepository.save(cm);

            // Feedback
            Feedback fb = new Feedback();
            fb.setAppointmentId(aCompleted.getId());
            fb.setRating((short) 5);
            fb.setComment("Very attentive doctor and clear live queue updates.");
            fb.setStatus("APPROVED");
            fb.setCreatedAt(now.minusDays(1));
            feedbackRepository.save(fb);

            // Notices
            if (noticeRepository.count() == 0) {
                Notice n = new Notice();
                n.setTitle("Welcome to MediChannel — Lanka Care Hospital");
                n.setContent("Book physical or online doctor consultations, follow the live queue, and consult securely online.");
                n.setIsPublished(true);
                n.setCreatedAt(now);
                n.setExpiresAt(now.plusYears(1));
                noticeRepository.save(n);
            }

            // Notification
            Notification notif = new Notification();
            notif.setUserId(cust1User.getId());
            notif.setNotificationType("CONSULTATION_STARTED");
            notif.setMessage("Your online consultation with Dr. Ruwan Fernando has started.");
            notif.setIsRead(false);
            notif.setCreatedAt(now);
            notificationRepository.save(notif);
        };
    }

    private Specialisation ensureSpec(SpecialisationRepository repo, String name, String desc) {
        return repo.findAll().stream()
                .filter(s -> s.getName().equalsIgnoreCase(name))
                .findFirst()
                .orElseGet(() -> {
                    Specialisation s = new Specialisation();
                    s.setName(name);
                    s.setDescription(desc);
                    return repo.save(s);
                });
    }

    private Room ensureRoom(RoomRepository repo, String num, String name, String loc) {
        return repo.findAll().stream()
                .filter(r -> r.getRoomNumber().equalsIgnoreCase(num))
                .findFirst()
                .orElseGet(() -> {
                    Room r = new Room();
                    r.setRoomNumber(num);
                    r.setRoomName(name);
                    r.setLocationDescription(loc);
                    r.setIsActive(true);
                    return repo.save(r);
                });
    }

    private User ensureUser(UserRepository repo, EmailHashService hasher, PasswordEncoder encoder,
                            String email, String rawPass, String role, OffsetDateTime now) {
        String hash = hasher.hashEmail(email);
        return repo.findByEmailHash(hash).orElseGet(() -> {
            User u = new User();
            u.setEmailHash(hash);
            u.setEmail(email);
            u.setPasswordHash(encoder.encode(rawPass));
            u.setRole(role);
            u.setStatus("ACTIVE");
            u.setFailedLoginAttempts(0);
            u.setMustChangePassword(false);
            u.setCreatedAt(now);
            return repo.save(u);
        });
    }

    private Doctor createDoctor(DoctorRepository repo, Long userId, Long specId, String slmc,
                                String quals, String name, BigDecimal fee, String bio) {
        Doctor d = new Doctor();
        d.setUserId(userId);
        d.setSpecialisationId(specId);
        d.setSlmcNumber(slmc);
        d.setQualifications(quals);
        d.setDisplayName(name);
        d.setConsultationFee(fee);
        d.setBio(bio);
        return repo.save(d);
    }

    private Patient createPatient(PatientRepository repo, NicHashService hasher, Long userId,
                                  String name, String nic, String dob, String gender, String phone, String address) {
        Patient p = new Patient();
        p.setUserId(userId);
        p.setFullName(name);
        p.setNic(nic);
        p.setNicHash(hasher.hashNic(nic));
        p.setDateOfBirth(dob);
        p.setGender(gender);
        p.setPhone(phone);
        p.setAddress(address);
        return repo.save(p);
    }

    private Session createSession(SessionRepository repo, Long docId, Long roomId, LocalDate date,
                                  LocalTime start, LocalTime end, String type, int cap, int mpp, BigDecimal fee, String status) {
        Session s = new Session();
        s.setDoctorId(docId);
        s.setRoomId(roomId);
        s.setSessionDate(date);
        s.setStartTime(start);
        s.setEndTime(end);
        s.setSessionType(type);
        s.setCapacity(cap);
        s.setMinutesPerPatient(mpp);
        s.setDelayMinutes(0);
        s.setCurrentServingNumber(0);
        s.setConsultationFee(fee);
        s.setStatus(status);
        return repo.save(s);
    }

    private Appointment createAppt(AppointmentRepository repo, String ref, Long patId, Long sessId, int num,
                                   String reason, LocalTime est, String status, String payStatus, String payMethod,
                                   BigDecimal amount, OffsetDateTime bookedAt) {
        Appointment a = new Appointment();
        a.setBookingReference(ref);
        a.setPatientId(patId);
        a.setSessionId(sessId);
        a.setAppointmentNumber(num);
        a.setReasonForVisit(reason);
        a.setEstimatedTime(est);
        a.setStatus(status);
        a.setPaymentStatus(payStatus);
        a.setPaymentMethod(payMethod);
        a.setAmount(amount);
        a.setBookedAt(bookedAt);
        return repo.save(a);
    }
}
