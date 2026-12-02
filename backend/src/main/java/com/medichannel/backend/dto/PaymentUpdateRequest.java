package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class PaymentUpdateRequest {

    @NotBlank(message = "Payment status is required")
    @Pattern(regexp = "^(PENDING|PAID|FAILED|REFUNDED)$", message = "Invalid payment status")
    private String paymentStatus;

    @Pattern(regexp = "^(CASH|CARD)$", message = "Payment method must be CASH or CARD")
    private String paymentMethod;

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
}
