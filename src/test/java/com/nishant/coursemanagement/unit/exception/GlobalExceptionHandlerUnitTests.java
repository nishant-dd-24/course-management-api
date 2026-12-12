package com.nishant.coursemanagement.unit.exception;

import com.nishant.coursemanagement.exception.ErrorCode;
import com.nishant.coursemanagement.exception.GlobalExceptionHandler;
import com.nishant.coursemanagement.exception.response.ErrorResponse;
import com.nishant.coursemanagement.exception.response.ErrorResponseFactory;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.mock.web.MockHttpServletRequest;

import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerUnitTests {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler(new ErrorResponseFactory());

    @Test
    void shouldNotExposeDatabaseMessage_whenDataIntegrityViolation() {
        String databaseMessage = "ERROR: duplicate key value violates unique constraint \"users_email_key\" Detail: Key (email)=(a@b.c) already exists.";
        DataIntegrityViolationException ex = new DataIntegrityViolationException("could not execute statement", new SQLException(databaseMessage));
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/users/register");

        ErrorResponse response = handler.handleDataIntegrityViolation(ex, request);

        assertThat(response.status()).isEqualTo(409);
        assertThat(response.errorCode()).isEqualTo(ErrorCode.DATA_INTEGRITY_VIOLATION);
        assertThat(response.message()).isEqualTo("The request conflicts with existing data");
        assertThat(response.message()).doesNotContain("users_email_key", "duplicate key", "a@b.c");
    }
}
