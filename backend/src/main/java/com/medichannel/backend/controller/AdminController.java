
package com.medichannel.backend.controller;

import com.medichannel.backend.service.UserService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/users")
public class AdminController {

    private final UserService userService;

    public AdminController(UserService userService) {
        this.userService = userService;
    }

    // ACTIVATE USER
    @PutMapping("/{userId}/activate")
    public ResponseEntity<String> activateUser(
            @PathVariable Long userId) {

        userService.updateUserStatus(userId, "ACTIVE");

        return ResponseEntity.ok(
                "User account activated successfully"
        );
    }

    // DEACTIVATE USER
    @PutMapping("/{userId}/deactivate")
    public ResponseEntity<String> deactivateUser(
            @PathVariable Long userId) {

        userService.updateUserStatus(userId, "INACTIVE");

        return ResponseEntity.ok(
                "User account deactivated successfully"
        );
    }
}
