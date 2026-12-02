
package com.medichannel.backend.controller;

import com.medichannel.backend.dto.FeedbackResponse;
import com.medichannel.backend.service.FeedbackService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @GetMapping
    public List<FeedbackResponse> getFeedback(
            Authentication authentication) {

        return feedbackService.getFeedback(authentication);
    }
}
