package com.medichannel.backend.entity;

import com.medichannel.backend.security.AesGcmAttributeConverter;
import jakarta.persistence.*;

@Entity
@Table(name = "patients")
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, unique = true)
    private Long userId;

    @Convert(converter = AesGcmAttributeConverter.class)
    @Column(name = "full_name", nullable = false, columnDefinition = "text")
    private String fullName;

    @Convert(converter = AesGcmAttributeConverter.class)
    @Column(name = "nic_encrypted", nullable = false, columnDefinition = "text")
    private String nic;

    @Column(name = "nic_hash", nullable = false, unique = true, length = 128)
    private String nicHash;

    @Convert(converter = AesGcmAttributeConverter.class)
    @Column(name = "date_of_birth", nullable = false, columnDefinition = "text")
    private String dateOfBirth;

    @Column(name = "gender", nullable = false, length = 20)
    private String gender;

    @Convert(converter = AesGcmAttributeConverter.class)
    @Column(name = "phone", nullable = false, columnDefinition = "text")
    private String phone;

    @Convert(converter = AesGcmAttributeConverter.class)
    @Column(name = "address", columnDefinition = "text")
    private String address;

    public Patient() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getNic() {
        return nic;
    }

    public void setNic(String nic) {
        this.nic = nic;
    }

    public String getNicHash() {
        return nicHash;
    }

    public void setNicHash(String nicHash) {
        this.nicHash = nicHash;
    }

    public String getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(String dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }
}
