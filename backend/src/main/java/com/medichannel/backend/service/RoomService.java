
package com.medichannel.backend.service;

import com.medichannel.backend.dto.RoomResponse;
import com.medichannel.backend.entity.Room;
import com.medichannel.backend.repository.RoomRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class RoomService {

    private final RoomRepository roomRepository;

    public RoomService(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    public List<RoomResponse> getAllRooms() {

        requireManagerRole();

        return roomRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    private RoomResponse convertToResponse(Room room) {

        return new RoomResponse(
                room.getId(),
                room.getRoomNumber(),
                room.getRoomName(),
                room.getLocationDescription(),
                room.getIsActive()
        );
    }

    private void requireManagerRole() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        boolean isManager = authentication.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority ->
                        authority.equals("ROLE_MANAGER"));

        if (!isManager) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only managers can access room management"
            );
        }
    }
}
