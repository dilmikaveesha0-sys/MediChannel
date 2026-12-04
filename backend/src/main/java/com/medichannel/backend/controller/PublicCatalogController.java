package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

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
        return doctorService.getAllDoctors().stream()
                .filter(d -> name == null || name.isBlank()
                        || d.getDisplayName().toLowerCase().contains(name.trim().toLowerCase()))
                .filter(d -> specialisationId == null || d.getSpecialisationId().equals(specialisationId))
                .toList();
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
    public ResponseEntity<List<SessionResponse>> searchSessions(
            @RequestParam(required = false) String doctorName,
            @RequestParam(required = false) Long specialisationId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String sessionType,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        List<SessionResponse> fullList = sessionService.searchSessions(doctorName, specialisationId, date, sessionType);

        if (page == null && size == null) {
            return ResponseEntity.ok()
                    .header("X-Total-Count", String.valueOf(fullList.size()))
                    .body(fullList);
        }

        int safePage = Math.max(page != null ? page : 0, 0);
        int safeSize = Math.min(Math.max(size != null ? size : 20, 1), 100);
        int fromIndex = Math.min(safePage * safeSize, fullList.size());
        int toIndex = Math.min(fromIndex + safeSize, fullList.size());
        int totalPages = (int) Math.ceil((double) fullList.size() / safeSize);

        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(fullList.size()))
                .header("X-Total-Pages", String.valueOf(totalPages))
                .header("X-Page", String.valueOf(safePage))
                .header("X-Page-Size", String.valueOf(safeSize))
                .body(fullList.subList(fromIndex, toIndex));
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
