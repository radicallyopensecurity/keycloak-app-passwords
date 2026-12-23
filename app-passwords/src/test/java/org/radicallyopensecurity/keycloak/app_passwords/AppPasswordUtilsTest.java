package org.radicallyopensecurity.keycloak.app_passwords;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import jakarta.ws.rs.NotFoundException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.keycloak.events.EventBuilder;
import org.keycloak.models.KeycloakSession;
import org.keycloak.representations.userprofile.config.UPAttribute;
import org.keycloak.representations.userprofile.config.UPConfig;
import org.keycloak.userprofile.UserProfileProvider;
import org.mockito.junit.jupiter.MockitoExtension;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfig;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfigAttribute;

@ExtendWith(MockitoExtension.class)
class AppPasswordUtilsTest {

    @Test
    void parseConfigReadsTheStoredConfig() {
        AppPasswordConfig config = AppPasswordUtils.parseConfig(
            """
            {
              "version": 1,
              "enabled": false,
              "passwords": [
                {"password": "somePassword", "created": "somePasswordCreatedAt", "label": "Mail", "length": 24}
              ]
            }
            """
        );

        assertFalse(config.enabled);
        assertEquals(1, config.passwords.size());
        assertEquals(24, config.passwords.getFirst().length);
        assertEquals("somePassword", config.passwords.getFirst().password);
        assertEquals("somePasswordCreatedAt", config.passwords.getFirst().created);
        assertEquals("Mail", config.passwords.getFirst().label);
    }

    @Test
    void parseConfigUsesDefaultsWithoutAStoredConfig() {
        AppPasswordConfig config = AppPasswordUtils.parseConfig(null);

        assertFalse(config.enabled);
        assertTrue(config.passwords.isEmpty());
    }

    @Test
    void parseConfigRefusesANewerVersion() {
        assertThrows(IllegalStateException.class, () -> AppPasswordUtils.parseConfig("{\"version\": 2}"));
    }

    @Test
    void validateRejectsAShortLength() {
        AppPasswordConfig config = configWithAttribute("mailPassword", "mailPasswordCreated");
        config.passwords.getFirst().length = 13;

        assertThrows(IllegalArgumentException.class, () -> AppPasswordUtils.validate(config));
    }

    @Test
    void validateRejectsALongLength() {
        AppPasswordConfig config = configWithAttribute("mailPassword", "mailPasswordCreated");
        config.passwords.getFirst().length = 257;

        assertThrows(IllegalArgumentException.class, () -> AppPasswordUtils.validate(config));
    }

    @Test
    void validateRejectsASharedAttribute() {
        AppPasswordConfig config = AppPasswordConfig.withDefaults();
        config.passwords = List.of(
            new AppPasswordConfigAttribute("mailPassword", "created"),
            new AppPasswordConfigAttribute("smsPassword", "created")
        );

        assertThrows(IllegalArgumentException.class, () -> AppPasswordUtils.validate(config));
    }

    @Test
    void validateRejectsABadAttributeName() {
        AppPasswordConfig config = AppPasswordConfig.withDefaults();
        config.passwords = List.of(new AppPasswordConfigAttribute("mail password", "created"));

        assertThrows(IllegalArgumentException.class, () -> AppPasswordUtils.validate(config));
    }

    @Test
    void getAttributeFindsAttribute() {
        AppPasswordConfig config = configWithAttribute("somePassword1", "somePasswordCreated1");

        AppPasswordConfigAttribute attribute = AppPasswordUtils.getAttribute(config, "somePassword1");

        assertNotNull(attribute);
        assertEquals("somePassword1", attribute.password);
        assertEquals("somePasswordCreated1", attribute.created);
    }

    @Test
    void getAttributeReturnsNullWhenMissing() {
        AppPasswordConfig config = configWithAttribute("somePassword2", "somePasswordCreated2");

        AppPasswordConfigAttribute attribute = AppPasswordUtils.getAttribute(config, "otherPassword");

        assertNull(attribute);
    }

    @Test
    void generateSecurePasswordReturnsRequestedLength() {
        String password = AppPasswordUtils.generateSecurePassword(32);

        assertEquals(32, password.length());
    }

    @Test
    void generateSecurePasswordRejectsTooShortPassword() {
        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class, () ->
            AppPasswordUtils.generateSecurePassword(13)
        );

        assertEquals("Password length must be at least 14", exception.getMessage());
    }

    @Test
    void generateSecurePasswordContainsRequiredCharacterTypes() {
        String password = AppPasswordUtils.generateSecurePassword(32);

        long uppercase = password.chars().filter(Character::isUpperCase).count();

        long lowercase = password.chars().filter(Character::isLowerCase).count();

        long digits = password.chars().filter(Character::isDigit).count();

        assertTrue(uppercase >= 2);
        assertTrue(lowercase >= 2);
        assertTrue(digits >= 2);
    }

    @Test
    void requireAttributeReturnsAttribute() {
        AppPasswordConfig config = new AppPasswordConfig();
        config.passwords = List.of(new AppPasswordConfigAttribute("somePassword", "somePasswordCreated"));

        EventBuilder event = mock(EventBuilder.class);

        AppPasswordConfigAttribute attribute = AppPasswordUtils.requireAttribute(
            config,
            "somePassword",
            event,
            sessionDeclaring("somePassword", "somePasswordCreated")
        );

        assertEquals("somePassword", attribute.password);
        verifyNoInteractions(event);
    }

    @Test
    void requireAttributeRefusesAPasswordTheUserProfileLacks() {
        AppPasswordConfig config = new AppPasswordConfig();
        config.passwords = List.of(new AppPasswordConfigAttribute("somePassword", "somePasswordCreated"));

        assertThrows(NotFoundException.class, () ->
            AppPasswordUtils.requireAttribute(
                config,
                "somePassword",
                mock(EventBuilder.class),
                sessionDeclaring("somePassword")
            )
        );
    }

    private static KeycloakSession sessionDeclaring(String... names) {
        UPConfig profile = new UPConfig();
        for (String name : names) {
            profile.addOrReplaceAttribute(new UPAttribute(name));
        }
        UserProfileProvider provider = mock(UserProfileProvider.class);
        when(provider.getConfiguration()).thenReturn(profile);
        KeycloakSession session = mock(KeycloakSession.class);
        when(session.getProvider(UserProfileProvider.class)).thenReturn(provider);
        return session;
    }

    private static AppPasswordConfig configWithAttribute(String password, String created) {
        AppPasswordConfig config = new AppPasswordConfig();
        config.passwords = List.of(new AppPasswordConfigAttribute(password, created));
        return config;
    }
}
