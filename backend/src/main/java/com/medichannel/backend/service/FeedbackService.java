
package com.medichannel.backend.service;

import com.medichannel.backend.dto.FeedbackResponse;
import com.medichannel.backend.entity.Feedback;
import com.medichannel.backend.repository.FeedbackRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;

    public FeedbackService(FeedbackRepository feedbackRepository) {
        this.feedbackRepository = feedbackRepository;
    }

    public List<FeedbackResponse> getFeedback(
            Authentication authentication) {

        if (authentication == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        Long userId = Long.valueOf(authentication.getName());

        boolean isCustomer = authentication.getAuthorities().stream()
                .anyMatch(a ->
                        a.getAuthority().equals("ROLE_CUSTOMER"));

        boolean isManager = authentication.getAuthorities().stream()
                .anyMatch(a ->
                        a.getAuthority().equals("ROLE_MANAGER"));

        List<Feedback> feedbackList;

        if (isManager) {
            feedbackList = feedbackRepository.findAll();
        } else if (isCustomer) {
            feedbackList =
                    feedbackRepository.findByCustomerUserId(userId);
        } else {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to view feedback"
            );
        }

        return feedbackList.stream()
                .map(this::convertToResponse)
                .toList();
    }

    private FeedbackResponse convertToResponse(Feedback feedback) {

        return new FeedbackResponse(
                feedback.getId(),
                feedback.getAppointmentId(),
                feedback.getRating(),
                feedback.getComment(),
                feedback.getStatus(),
                feedback.getCreatedAt()
        );
    }
}
