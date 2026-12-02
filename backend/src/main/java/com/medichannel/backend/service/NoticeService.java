package com.medichannel.backend.service;

import com.medichannel.backend.dto.NoticeRequest;
import com.medichannel.backend.dto.NoticeResponse;
import com.medichannel.backend.entity.Notice;
import com.medichannel.backend.repository.NoticeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class NoticeService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");
    private final NoticeRepository noticeRepository;

    public NoticeService(NoticeRepository noticeRepository) {
        this.noticeRepository = noticeRepository;
    }

    public List<NoticeResponse> getPublicNotices() {
        return noticeRepository.findActiveNotices(OffsetDateTime.now(COLOMBO_ZONE))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<NoticeResponse> getAllNotices() {
        return noticeRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public NoticeResponse createNotice(NoticeRequest request) {
        Notice notice = new Notice();
        notice.setTitle(request.getTitle().trim());
        notice.setContent(request.getContent().trim());
        notice.setExpiresAt(request.getExpiresAt());
        notice.setIsPublished(request.getIsPublished() != null ? request.getIsPublished() : true);
        notice.setCreatedAt(OffsetDateTime.now(COLOMBO_ZONE));
        return toResponse(noticeRepository.save(notice));
    }

    @Transactional
    public NoticeResponse updateNotice(Long id, NoticeRequest request) {
        Notice notice = noticeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notice not found"));
        notice.setTitle(request.getTitle().trim());
        notice.setContent(request.getContent().trim());
        notice.setExpiresAt(request.getExpiresAt());
        if (request.getIsPublished() != null) {
            notice.setIsPublished(request.getIsPublished());
        }
        return toResponse(noticeRepository.save(notice));
    }

    @Transactional
    public void deleteNotice(Long id) {
        if (!noticeRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notice not found");
        }
        noticeRepository.deleteById(id);
    }

    private NoticeResponse toResponse(Notice n) {
        return new NoticeResponse(n.getId(), n.getTitle(), n.getContent(), n.getCreatedAt(), n.getExpiresAt(), n.getIsPublished());
    }
}
