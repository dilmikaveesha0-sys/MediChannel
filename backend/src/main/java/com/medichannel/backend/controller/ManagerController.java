package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manager")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerController {

    private final SpecialisationService specialisationService;
    private final RoomService roomService;
    private final DoctorService doctorService;
    private final SessionService sessionService;
    private final AppointmentService appointmentService;
    private final PatientService patientService;
    private final NoticeService noticeService;
    private final FeedbackService feedbackService;
    private final ReportService reportService;

    public ManagerController(
            SpecialisationService specialisationService,
            RoomService roomService,
            DoctorService doctorService,
            SessionService sessionService,
            AppointmentService appointmentService,
            PatientService patientService,
            NoticeService noticeService,
            FeedbackService feedbackService,
            ReportService reportService
    ) {
        this.specialisationService = specialisationService;
        this.roomService = roomService;
        this.doctorService = doctorService;
        this.sessionService = sessionService;
        this.appointmentService = appointmentService;
        this.patientService = patientService;
        this.noticeService = noticeService;
        this.feedbackService = feedbackService;
        this.reportService = reportService;
    }

    // Specialisations
    @PostMapping("/specialisations")
    @ResponseStatus(HttpStatus.CREATED)
    public SpecialisationResponse createSpecialisation(@Valid @RequestBody SpecialisationRequest request) {
        return specialisationService.createSpecialisation(request);
    }

    @PutMapping("/specialisations/{id}")
    public SpecialisationResponse updateSpecialisation(@PathVariable Long id, @Valid @RequestBody SpecialisationRequest request) {
        return specialisationService.updateSpecialisation(id, request);
    }

    // Rooms
    @GetMapping("/rooms")
    public List<RoomResponse> getAllRooms() {
        return roomService.getAllRooms();
    }

    @PostMapping("/rooms")
    @ResponseStatus(HttpStatus.CREATED)
    public RoomResponse createRoom(@Valid @RequestBody RoomRequest request) {
        return roomService.createRoom(request);
    }

    @PutMapping("/rooms/{id}")
    public RoomResponse updateRoom(@PathVariable Long id, @Valid @RequestBody RoomRequest request) {
        return roomService.updateRoom(id, request);
    }

    // Doctor Profiles
    @PostMapping("/doctors")
    @ResponseStatus(HttpStatus.CREATED)
    public DoctorResponse createDoctor(@Valid @RequestBody DoctorRequest request) {
        return doctorService.createDoctor(request);
    }

    @PutMapping("/doctors/{id}")
    public DoctorResponse updateDoctor(@PathVariable Long id, @Valid @RequestBody DoctorRequest request) {
        return doctorService.updateDoctor(id, request);
    }

    // Sessions
    @PostMapping("/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionResponse createSession(@Valid @RequestBody SessionRequest request) {
        return sessionService.createSession(request);
    }

    @PutMapping("/sessions/{id}")
    public SessionResponse updateSession(@PathVariable Long id, @Valid @RequestBody SessionRequest request) {
        return sessionService.updateSession(id, request);
    }

    @PutMapping("/sessions/{id}/delay")
    public SessionResponse delaySession(@PathVariable Long id, @Valid @RequestBody SessionDelayRequest request) {
        return sessionService.delaySession(id, request.getDelayMinutes());
    }

    @PutMapping("/sessions/{id}/cancel")
    public SessionResponse cancelSession(@PathVariable Long id) {
        return sessionService.cancelSession(id);
    }

    // Reception & Walk-in
    @GetMapping("/reception/today")
    public List<AppointmentResponse> getTodaysAppointments() {
        return appointmentService.getTodaysAppointmentsForReception();
    }

   @GetMapping("/patients")
    public ResponseEntity<List<PatientResponse>> getPatients(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        if (page == null && size == null) {
            List<PatientResponse> all = patientService.getAllPatients();
            return ResponseEntity.ok()
                    .header("X-Total-Count", String.valueOf(all.size()))
                    .body(all);
        }

        int p = (page != null) ? page : 0;
        int s = (size != null) ? size : 20;
        Page<PatientResponse> result = patientService.getPatientsPage(p, s);

        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(result.getTotalElements()))
                .header("X-Total-Pages", String.valueOf(result.getTotalPages()))
                .header("X-Page", String.valueOf(result.getNumber()))
                .header("X-Page-Size", String.valueOf(result.getSize()))
                .body(result.getContent());
    }

    @GetMapping("/patients/by-nic")
    public PatientResponse findPatientByNic(@RequestParam String nic) {
        return patientService.findByNic(nic);
    }

    @PostMapping("/reception/walk-in")
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentResponse bookWalkIn(@Valid @RequestBody AppointmentRequest request) {
        return appointmentService.bookWalkIn(request);
    }

    @PutMapping("/appointments/{id}/arrive")
    public AppointmentResponse markArrived(@PathVariable Long id) {
        return appointmentService.markArrived(id);
    }

    @PutMapping("/appointments/{id}/payment")
    public AppointmentResponse updatePayment(@PathVariable Long id, @Valid @RequestBody PaymentUpdateRequest request) {
        return appointmentService.updatePayment(id, request);
    }

    // Notices
    @GetMapping("/notices")
    public List<NoticeResponse> getAllNotices() {
        return noticeService.getAllNotices();
    }

    @PostMapping("/notices")
    @ResponseStatus(HttpStatus.CREATED)
    public NoticeResponse createNotice(@Valid @RequestBody NoticeRequest request) {
        return noticeService.createNotice(request);
    }

    @PutMapping("/notices/{id}")
    public NoticeResponse updateNotice(@PathVariable Long id, @Valid @RequestBody NoticeRequest request) {
        return noticeService.updateNotice(id, request);
    }

    @DeleteMapping("/notices/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNotice(@PathVariable Long id) {
        noticeService.deleteNotice(id);
    }

    // Feedback Moderation
    @GetMapping("/feedback")
    public List<FeedbackResponse> getAllFeedback() {
        return feedbackService.getAllFeedback();
    }

    @PutMapping("/feedback/{id}/status")
    public FeedbackResponse updateFeedbackStatus(@PathVariable Long id, @RequestParam String status) {
        return feedbackService.updateFeedbackStatus(id, status);
    }

    @DeleteMapping("/feedback/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFeedback(@PathVariable Long id) {
        feedbackService.deleteFeedback(id);
    }

    // Dashboard & Reports
    @GetMapping("/reports")
    public Map<String, Object> getReports() {
        return reportService.getManagerReports();
    }
}
