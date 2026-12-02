
package com.medichannel.backend.service;

import com.medichannel.backend.dto.NoticeResponse;
import com.medichannel.backend.entity.Notice;
import com.medichannel.backend.repository.NoticeRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class NoticeService {

    private final NoticeRepository noticeRepository;

    public NoticeService(NoticeRepository noticeRepository) {
        this.noticeRepository = noticeRepository;
    }

    public List<NoticeResponse> getNotices(
            Authentication authentication) {

        if (authentication == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        boolean isManager = authentication.getAuthorities().stream()
                .anyMatch(a ->
                        a.getAuthority().equals("ROLE_MANAGER"));

        boolean isCustomerOrDoctor =
                authentication.getAuthorities().stream()
                        .anyMatch(a ->
                                a.getAuthority().equals("ROLE_CUSTOMER")
                                || a.getAuthority().equals("ROLE_DOCTOR"));

        List<Notice> notices;

        if (isManager) {
            notices = noticeRepository.findAll();
        } else if (isCustomerOrDoctor) {
            notices = noticeRepository.findPublishedAndNotExpired();
        } else {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to view notices"
            );
        }

        return notices.stream()
                .map(this::convertToResponse)
                .toList();
    }

    private NoticeResponse convertToResponse(Notice notice) {

        return new NoticeResponse(
                notice.getId(),
                notice.getTitle(),
                notice.getContent(),
                notice.getCreatedAt(),
                notice.getExpiresAt(),
                notice.getIsPublished()
        );
    }
}
