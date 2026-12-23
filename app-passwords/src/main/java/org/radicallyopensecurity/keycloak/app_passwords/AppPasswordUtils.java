package org.radicallyopensecurity.keycloak.app_passwords;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.NotAuthorizedException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import java.io.IOException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.keycloak.events.EventBuilder;
import org.keycloak.models.*;
import org.keycloak.representations.userprofile.config.UPAttribute;
import org.keycloak.representations.userprofile.config.UPConfig;
import org.keycloak.services.managers.AppAuthManager;
import org.keycloak.services.managers.Auth;
import org.keycloak.services.managers.AuthenticationManager;
import org.keycloak.userprofile.UserProfileProvider;
import org.passay.data.EnglishCharacterData;
import org.passay.generate.PasswordGenerator;
import org.passay.rule.CharacterRule;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfig;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfigAttribute;

public class AppPasswordUtils {

    private static final List<CharacterRule> PasswordRules = List.of(
        new CharacterRule(EnglishCharacterData.UpperCase, 2),
        new CharacterRule(EnglishCharacterData.LowerCase, 2),
        new CharacterRule(EnglishCharacterData.Digit, 2)
    );

    static final String EXTRA_CLIENT = "app-passwords.additional-client";
    static final String ATTRIBUTE = "app-passwords.config";
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final Pattern USER_ATTRIBUTE = Pattern.compile("[A-Za-z0-9_.-]{1,255}");
    private static final int MIN_LENGTH = 14;
    private static final int MAX_LENGTH = 256;
    static final int DEFAULT_LENGTH = 32;
    private static final int MAX_LABEL = 128;

    static AppPasswordConfig readConfig(RealmModel realm) {
        return parseConfig(realm.getAttribute(ATTRIBUTE));
    }

    static AppPasswordConfig parseConfig(String json) {
        AppPasswordConfig config = AppPasswordConfig.withDefaults();

        if (json == null || json.isBlank()) {
            return config;
        }

        try {
            ObjectNode node = (ObjectNode) MAPPER.readTree(json);
            int version = node.path("version").asInt(1);
            if (version > AppPasswordConfig.VERSION) {
                throw new IllegalStateException(
                    "Realm attribute " +
                        ATTRIBUTE +
                        " is version " +
                        version +
                        ", this release reads up to " +
                        AppPasswordConfig.VERSION
                );
            }

            AppPasswordConfig stored = MAPPER.treeToValue(migrate(node, version), AppPasswordConfig.class);

            if (stored.enabled != null) {
                config.enabled = stored.enabled;
            }

            if (stored.passwords != null) {
                config.passwords = stored.passwords;
            }
        } catch (IOException | ClassCastException e) {
            throw new IllegalStateException("Realm attribute " + ATTRIBUTE + " is not a config", e);
        }

        return config;
    }

    static ObjectNode migrate(ObjectNode node, int version) {
        // No config migrations in the first release.
        return node;
    }

    static void writeConfig(RealmModel realm, AppPasswordConfig config) {
        if (config.version != null && config.version != AppPasswordConfig.VERSION) {
            throw new IllegalArgumentException(
                "Config is version " + config.version + ", this release writes " + AppPasswordConfig.VERSION
            );
        }

        AppPasswordConfig clean = AppPasswordConfig.withDefaults();

        if (config.enabled != null) {
            clean.enabled = config.enabled;
        }

        if (config.passwords != null) {
            clean.passwords = config.passwords;
        }

        validate(clean);

        try {
            realm.setAttribute(ATTRIBUTE, MAPPER.writeValueAsString(clean));
        } catch (IOException e) {
            throw new IllegalStateException("Config not serializable", e);
        }
    }

    static void validate(AppPasswordConfig config) {
        Set<String> names = new HashSet<>();

        for (AppPasswordConfigAttribute item : config.passwords) {
            for (String name : new String[] { item.password, item.created }) {
                if (name == null || !USER_ATTRIBUTE.matcher(name).matches()) {
                    throw new IllegalArgumentException("Not a user attribute name: " + name);
                }

                if (!names.add(name)) {
                    throw new IllegalArgumentException("User attribute used twice: " + name);
                }
            }

            if (item.length != null && (item.length < MIN_LENGTH || item.length > MAX_LENGTH)) {
                throw new IllegalArgumentException(
                    "Length of " + item.password + " must be between " + MIN_LENGTH + " and " + MAX_LENGTH
                );
            }

            if (item.label != null && item.label.length() > MAX_LABEL) {
                throw new IllegalArgumentException("Label of " + item.password + " is too long");
            }
        }
    }

    static String generateSecurePassword(int length) {
        if (length < 14) {
            throw new IllegalArgumentException("Password length must be at least 14");
        }

        PasswordGenerator generator = new PasswordGenerator(length, AppPasswordUtils.PasswordRules);
        return generator.generate().toString();
    }

    static Auth requireAuth(KeycloakSession session) {
        AuthenticationManager.AuthResult authResult = new AppAuthManager.BearerTokenAuthenticator(
            session
        ).authenticate();

        if (authResult == null) {
            throw new NotAuthorizedException("Bearer");
        }

        RealmModel realm = session.getContext().getRealm();
        ClientModel client = authorizedClient(realm, authResult.token().getIssuedFor());
        if (!authResult.user().isEnabled()) {
            throw new ForbiddenException();
        }

        return new Auth(realm, authResult.token(), authResult.user(), client, authResult.session(), false);
    }

    static ClientModel authorizedClient(RealmModel realm, String issuedFor) {
        if (
            issuedFor == null ||
            issuedFor.isBlank() ||
            !("console-addons".equals(issuedFor) || issuedFor.equals(realm.getAttribute(EXTRA_CLIENT)))
        ) {
            throw new ForbiddenException();
        }
        ClientModel client = realm.getClientByClientId(issuedFor);
        if (client == null || !client.isEnabled()) {
            throw new ForbiddenException();
        }
        return client;
    }

    static AppPasswordConfigAttribute getAttribute(AppPasswordConfig config, String attributeName) {
        return config.passwords
            .stream()
            .filter(item -> item.password.equals(attributeName))
            .findFirst()
            .orElse(null);
    }

    static AppPasswordConfigAttribute requireAttribute(
        AppPasswordConfig config,
        String attributeName,
        EventBuilder event,
        KeycloakSession session
    ) {
        AppPasswordConfigAttribute attribute = getAttribute(config, attributeName);

        if (attribute == null || !isDeclared(attribute, session)) {
            event.error("Not Found");
            throw new NotFoundException();
        }

        return attribute;
    }

    static boolean isAllowed(AppPasswordConfigAttribute attribute, RealmModel realm, UserModel user) {
        return AppPasswordRoles.mayHave(realm, user, attribute);
    }

    static List<AppPasswordConfigAttribute> allowedAttributes(
        AppPasswordConfig config,
        KeycloakSession session,
        RealmModel realm,
        UserModel user
    ) {
        return config.passwords
            .stream()
            .filter(item -> isDeclared(item, session) && isAllowed(item, realm, user))
            .toList();
    }

    static boolean isDeclared(AppPasswordConfigAttribute attribute, KeycloakSession session) {
        UPConfig profile = session.getProvider(UserProfileProvider.class).getConfiguration();
        return (
            isProtected(profile.getAttribute(attribute.password)) &&
            isProtected(profile.getAttribute(attribute.created))
        );
    }

    static boolean isProtected(UPAttribute attribute) {
        if (attribute == null || attribute.getPermissions() == null) {
            return false;
        }
        var permissions = attribute.getPermissions();
        return (
            permissions.getEdit() != null &&
            permissions.getView() != null &&
            Set.of("admin").containsAll(permissions.getEdit()) &&
            Set.of("admin").containsAll(permissions.getView())
        );
    }

    static void copyAttribute(KeycloakSession session, RealmModel realm, String from, String to) {
        if (from.equals(to)) {
            return;
        }

        UPConfig profile = session.getProvider(UserProfileProvider.class).getConfiguration();
        if (!isProtected(profile.getAttribute(from)) || !isProtected(profile.getAttribute(to))) {
            throw new jakarta.ws.rs.BadRequestException("Declare admin-only profile attributes before renaming");
        }

        Map<String, String> search = new HashMap<>();
        search.put(UserModel.SEARCH, "*");
        search.put(UserModel.INCLUDE_SERVICE_ACCOUNT, Boolean.FALSE.toString());

        session
            .users()
            .searchForUserStream(realm, search)
            .filter(user -> user.getFirstAttribute(from) != null && user.getFirstAttribute(to) == null)
            .toList()
            .forEach(user -> user.setAttribute(to, user.getAttributeStream(from).toList()));
    }
}
