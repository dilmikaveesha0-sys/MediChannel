package com.medichannel.backend.service;

import com.medichannel.backend.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final FeedbackRepository feedbackRepository;
    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;

    public ReportService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            FeedbackRepository feedbackRepository,
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            PatientRepository patientRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
    }

    public Map<String, Object> getManagerReports() {
        Map<String, Object> report = new LinkedHashMap<>();
        long totalAppointments = appointmentRepository.count();
        long noShowCount = appointmentRepository.findAll().stream()
                .filter(a -> "NO_SHOW".equals(a.getStatus()))
                .count();
        double noShowRate = totalAppointments == 0 ? 0.0 : (noShowCount * 100.0) / totalAppointments;

        BigDecimal totalRevenue = appointmentRepository.sumPaidRevenue();

        List<Map<String, Object>> perDay = appointmentRepository.countAppointmentsPerDay().stream()
                .limit(14)
                .map(row -> Map.<String, Object>of("date", row[0].toString(), "count", row[1]))
                .toList();

        List<Map<String, Object>> byType = appointmentRepository.countAppointmentsBySessionType().stream()
                .map(row -> Map.<String, Object>of("sessionType", row[0], "count", row[1]))
                .toList();

        List<Map<String, Object>> topDoctors = appointmentRepository.findTopDoctorsByAppointments().stream()
                .limit(10)
                .map(row -> Map.<String, Object>of("doctorId", row[0], "doctorName", row[1], "appointments", row[2]))
                .toList();

        List<Map<String, Object>> ratings = feedbackRepository.findAverageRatingPerDoctor().stream()
                .map(row -> Map.<String, Object>of(
                        "doctorId", row[0],
                        "doctorName", row[1],
                        "averageRating", Math.round(((Double) row[2]) * 10.0) / 10.0,
                        "reviewCount", row[3]
                ))
                .toList();

        LocalDate today = LocalDate.now(COLOMBO_ZONE);
        long todaysSessionsCount = sessionRepository.findBySessionDateOrderByStartTimeAsc(today).size();

        report.put("totalAppointments", totalAppointments);
        report.put("noShowCount", noShowCount);
        report.put("noShowRatePercent", Math.round(noShowRate * 10.0) / 10.0);
        report.put("totalPaidRevenue", totalRevenue);
        report.put("todaysSessionsCount", todaysSessionsCount);
        report.put("appointmentsPerDay", perDay);
        report.put("appointmentsByType", byType);
        report.put("topDoctors", topDoctors);
        report.put("averageRatingPerDoctor", ratings);
        return report;
    }

    public Map<String, Object> getAdminDashboard() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("activeUsers", userRepository.countByStatus("ACTIVE"));
        stats.put("inactiveUsers", userRepository.countByStatus("INACTIVE"));
        stats.put("customers", userRepository.countByRole("CUSTOMER"));
        stats.put("doctors", doctorRepository.count());
        stats.put("managers", userRepository.countByRole("MANAGER"));
        stats.put("patients", patientRepository.count());
        stats.put("sessions", sessionRepository.count());
        stats.put("appointments", appointmentRepository.count());
        return stats;
    }
}
