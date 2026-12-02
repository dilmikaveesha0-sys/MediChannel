package com.medichannel.backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class SessionDelayRequest {
    @NotNull(message = "Delay minutes is required")
    @Min(value = 0, message = "Delay minutes cannot be negative")
    private Integer delayMinutes;

    public Integer getDelayMinutes() { return delayMinutes; }
    public void setDelayMinutes(Integer delayMinutes) { this.delayMinutes = delayMinutes; }
}
