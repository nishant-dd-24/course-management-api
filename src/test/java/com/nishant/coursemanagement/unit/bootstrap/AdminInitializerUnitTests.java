package com.nishant.coursemanagement.unit.bootstrap;

import com.nishant.coursemanagement.bootstrap.AdminInitializer;
import com.nishant.coursemanagement.entity.User;
import com.nishant.coursemanagement.repository.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import static com.nishant.coursemanagement.entity.Role.ADMIN;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminInitializerUnitTests {

    private static final String EMAIL = "admin@example.com";
    private static final String NAME = "Admin";
    private static final String PASSWORD = "s3cure-admin-pass";
    private static final ApplicationArguments NO_ARGS = new DefaultApplicationArguments();

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AdminInitializer adminInitializer;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(adminInitializer, "adminEmail", EMAIL);
        ReflectionTestUtils.setField(adminInitializer, "adminName", NAME);
        ReflectionTestUtils.setField(adminInitializer, "adminPassword", PASSWORD);
    }

    @Test
    void shouldCreateAdmin_whenPasswordConfigured() {
        when(userRepository.existsByEmail(EMAIL)).thenReturn(false);
        when(passwordEncoder.encode(PASSWORD)).thenReturn("encoded");

        adminInitializer.run(NO_ARGS);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getEmail()).isEqualTo(EMAIL);
        assertThat(captor.getValue().getPassword()).isEqualTo("encoded");
        assertThat(captor.getValue().getRole()).isEqualTo(ADMIN);
    }

    @Test
    void shouldSkip_whenPasswordBlank() {
        ReflectionTestUtils.setField(adminInitializer, "adminPassword", "");

        adminInitializer.run(NO_ARGS);

        verify(userRepository, never()).save(any());
        verify(userRepository, never()).existsByEmail(any());
    }

    @Test
    void shouldSkip_whenPasswordShorterThanMinimum() {
        ReflectionTestUtils.setField(adminInitializer, "adminPassword", "short");

        adminInitializer.run(NO_ARGS);

        verify(userRepository, never()).save(any());
    }

    @Test
    void shouldSkip_whenAdminAlreadyExists() {
        when(userRepository.existsByEmail(EMAIL)).thenReturn(true);

        adminInitializer.run(NO_ARGS);

        verify(userRepository, never()).save(any());
    }
}
