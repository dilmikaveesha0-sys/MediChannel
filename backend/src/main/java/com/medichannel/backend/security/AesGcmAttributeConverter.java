package com.medichannel.backend.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * JPA AttributeConverter that transparently encrypts/decrypts String columns using AES-256-GCM.
 */
@Converter
public class AesGcmAttributeConverter implements AttributeConverter<String, String> {

    @Override
    public String convertToDatabaseColumn(String attribute) {
        if (attribute == null) {
            return null;
        }
        AesGcmCryptoService service = AesGcmCryptoService.getInstance();
        if (service == null) {
            throw new IllegalStateException("AesGcmCryptoService is not initialized");
        }
        return service.encrypt(attribute);
    }

    @Override
    public String convertToEntityAttribute(String dbData) {
        if (dbData == null) {
            return null;
        }
        AesGcmCryptoService service = AesGcmCryptoService.getInstance();
        if (service == null) {
            throw new IllegalStateException("AesGcmCryptoService is not initialized");
        }
        return service.decrypt(dbData);
    }
}
