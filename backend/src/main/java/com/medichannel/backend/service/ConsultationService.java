
package com.medichannel.backend.service;

import com.medichannel.backend.dto.ConsultationRequest;
import com.medichannel.backend.dto.ConsultationResponse;
import com.medichannel.backend.entity.Consultation;
import com.medichannel.backend.repository.ConsultationRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;

@Service
public class ConsultationService {

    private final ConsultationRepository consultationRepository;
    private final AppointmentService appointmentService;

    public ConsultationService(
            ConsultationRepository consultationRepository,
            AppointmentService appointmentService) {

        this.consultationRepository = consultationRepository;
        this.appointmentService = appointmentService;
    }

    @Transactional
    public ConsultationResponse completeConsultation(
            ConsultationRequest request,
            Long userId) {

        if (consultationRepository.findByAppointmentId(
                request.getAppointmentId()).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Consultation already exists for this appointment"
            );
        }

        // Verify doctor ownership and complete the appointment.
        // Both operations participate in the same transaction.
        appointmentService.completeConsultation(
                request.getAppointmentId(),
                userId
        );

        Consultation consultation = new Consultation();

        consultation.setAppointmentId(request.getAppointmentId());
        consultation.setDiagnosis(request.getDiagnosis());
        consultation.setAdvice(request.getAdvice());
        consultation.setPrescription(request.getPrescription());
        consultation.setConsultationNotes(request.getConsultationNotes());
        consultation.setCreatedAt(OffsetDateTime.now());

        Consultation saved = consultationRepository.save(consultation);

        return convertToResponse(saved);
    }

    private ConsultationResponse convertToResponse(
            Consultation consultation) {

        return new ConsultationResponse(
                consultation.getId(),
                consultation.getAppointmentId(),
                consultation.getDiagnosis(),
                consultation.getAdvice(),
                consultation.getPrescription(),
                consultation.getConsultationNotes(),
                consultation.getCreatedAt()
        );
    }
}
