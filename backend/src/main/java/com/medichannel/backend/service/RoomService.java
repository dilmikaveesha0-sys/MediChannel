package com.medichannel.backend.service;

import com.medichannel.backend.dto.RoomRequest;
import com.medichannel.backend.dto.RoomResponse;
import com.medichannel.backend.entity.Room;
import com.medichannel.backend.repository.RoomRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class RoomService {

    private final RoomRepository roomRepository;

    public RoomService(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    public List<RoomResponse> getAllRooms() {
        return roomRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public RoomResponse createRoom(RoomRequest request) {
        Room room = new Room();
        room.setRoomNumber(request.getRoomNumber().trim());
        room.setRoomName(request.getRoomName());
        room.setLocationDescription(request.getLocationDescription());
        room.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
        return toResponse(roomRepository.save(room));
    }

    @Transactional
    public RoomResponse updateRoom(Long id, RoomRequest request) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
        room.setRoomNumber(request.getRoomNumber().trim());
        room.setRoomName(request.getRoomName());
        room.setLocationDescription(request.getLocationDescription());
        if (request.getIsActive() != null) {
            room.setIsActive(request.getIsActive());
        }
        return toResponse(roomRepository.save(room));
    }

    private RoomResponse toResponse(Room room) {
        return new RoomResponse(
                room.getId(),
                room.getRoomNumber(),
                room.getRoomName(),
                room.getLocationDescription(),
                room.getIsActive()
        );
    }
}
