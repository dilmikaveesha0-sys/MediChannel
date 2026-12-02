package com.medichannel.backend.service;

import com.medichannel.backend.dto.SpecialisationRequest;
import com.medichannel.backend.dto.SpecialisationResponse;
import com.medichannel.backend.entity.Specialisation;
import com.medichannel.backend.repository.SpecialisationRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class SpecialisationService {

    private final SpecialisationRepository specialisationRepository;

    public SpecialisationService(SpecialisationRepository specialisationRepository) {
        this.specialisationRepository = specialisationRepository;
    }

    @Cacheable("specialisations")
    public List<SpecialisationResponse> getAllSpecialisations() {
        return specialisationRepository.findAll()
                .stream()
                .map(s -> new SpecialisationResponse(s.getId(), s.getName(), s.getDescription()))
                .toList();
    }

    @Transactional
    @CacheEvict(value = {"specialisations", "doctors"}, allEntries = true)
    public SpecialisationResponse createSpecialisation(SpecialisationRequest request) {
        Specialisation s = new Specialisation();
        s.setName(request.getName().trim());
        s.setDescription(request.getDescription());
        Specialisation saved = specialisationRepository.save(s);
        return new SpecialisationResponse(saved.getId(), saved.getName(), saved.getDescription());
    }

    @Transactional
    @CacheEvict(value = {"specialisations", "doctors"}, allEntries = true)
    public SpecialisationResponse updateSpecialisation(Long id, SpecialisationRequest request) {
        Specialisation s = specialisationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Specialisation not found"));
        s.setName(request.getName().trim());
        s.setDescription(request.getDescription());
        Specialisation saved = specialisationRepository.save(s);
        return new SpecialisationResponse(saved.getId(), saved.getName(), saved.getDescription());
    }
}
