
package com.medichannel.backend.controller;

import com.medichannel.backend.dto.DoctorRegisterRequest;
import com.medichannel.backend.dto.DoctorResponse;
import com.medichannel.backend.service.DoctorService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/manager/doctors")
public class AdminDoctorController {

    private final DoctorService doctorService;

    public AdminDoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DoctorResponse createDoctor(
            @Valid @RequestBody DoctorRegisterRequest request
    ) {
        return doctorService.createDoctor(request);
    }
}
