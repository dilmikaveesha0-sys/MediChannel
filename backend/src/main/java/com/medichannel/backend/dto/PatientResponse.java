package com.medichannel.backend.dto;

public class PatientResponse {
    private Long id;
    private Long userId;
    private String fullName;
    private String nic;
    private String dateOfBirth;
    private String gender;
    private String phone;
    private String address;

    public PatientResponse(Long id, Long userId, String fullName, String nic, String dateOfBirth, String gender, String phone, String address) {
        this.id = id;
        this.userId = userId;
        this.fullName = fullName;
        this.nic = nic;
        this.dateOfBirth = dateOfBirth;
        this.gender = gender;
        this.phone = phone;
        this.address = address;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
    public String getNic() { return nic; }
    public String getDateOfBirth() { return dateOfBirth; }
    public String getGender() { return gender; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }
}
