package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/**
 * Public read-only endpoints for guests and all authenticated users.
 */
@RestController
@RequestMapping("/api")
public class PublicCatalogController {

    private final DoctorService doctorService;
    private final SpecialisationService specialisationService;
    private final SessionService sessionService;
    private final NoticeService noticeService;
    private final FeedbackService feedbackService;

    public PublicCatalogController(
            DoctorService doctorService,
            SpecialisationService specialisationService,
            SessionService sessionService,
            NoticeService noticeService,
            FeedbackService feedbackService
    ) {
        this.doctorService = doctorService;
        this.specialisationService = specialisationService;
        this.sessionService = sessionService;
        this.noticeService = noticeService;
        this.feedbackService = feedbackService;
    }

    @GetMapping("/doctors")
    public List<DoctorResponse> searchDoctors(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) Long specialisationId
    ) {
        return doctorService.searchDoctors(name, specialisationId);
    }

    @GetMapping("/doctors/{id}")
    public DoctorResponse getDoctor(@PathVariable Long id) {
        return doctorService.getDoctorById(id);
    }

    @GetMapping("/specialisations")
    public List<SpecialisationResponse> getSpecialisations() {
        return specialisationService.getAllSpecialisations();
    }

    @GetMapping("/sessions")
    public List<SessionResponse> searchSessions(
            @RequestParam(required = false) String doctorName,
            @RequestParam(required = false) Long specialisationId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String sessionType
    ) {
        return sessionService.searchSessions(doctorName, specialisationId, date, sessionType);
    }

    @GetMapping("/sessions/{id}")
    public SessionResponse getSession(@PathVariable Long id) {
        return sessionService.getSessionById(id);
    }

    @GetMapping("/notices/public")
    public List<NoticeResponse> getPublicNotices() {
        return noticeService.getPublicNotices();
    }

    @GetMapping("/feedback/approved")
    public List<FeedbackResponse> getApprovedFeedback() {
        return feedbackService.getApprovedFeedback();
    }
}
