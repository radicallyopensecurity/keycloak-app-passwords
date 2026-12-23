package org.radicallyopensecurity.keycloak.template;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.ws.rs.NotAuthorizedException;
import java.io.IOException;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.services.managers.AppAuthManager;
import org.keycloak.services.managers.Auth;
import org.keycloak.services.managers.AuthenticationManager;
import org.radicallyopensecurity.keycloak.template.config.TemplateConfig;
import org.radicallyopensecurity.keycloak.template.config.TemplateNotice;

public class TemplateUtils {

    private static final Pattern ID = Pattern.compile("[a-z0-9][a-z0-9-]*");

    static final String ATTRIBUTE = "template.config";
    static final String PAGE = "template.account";
    private static final int MAX_TEXT = 1024;
    private static final ObjectMapper MAPPER = new ObjectMapper();

    static TemplateConfig readConfig(RealmModel realm) {
        return parseConfig(realm.getAttribute(ATTRIBUTE));
    }

    static TemplateConfig parseConfig(String json) {
        TemplateConfig config = TemplateConfig.withDefaults();

        if (json == null || json.isBlank()) {
            return config;
        }

        try {
            ObjectNode node = (ObjectNode) MAPPER.readTree(json);
            int version = node.path("version").asInt(1);

            if (version > TemplateConfig.VERSION) {
                throw new IllegalStateException(
                    "Realm attribute " +
                        ATTRIBUTE +
                        " is version " +
                        version +
                        ", this release reads up to " +
                        TemplateConfig.VERSION
                );
            }

            TemplateConfig stored = MAPPER.treeToValue(migrate(node, version), TemplateConfig.class);

            if (stored.enabled != null) {
                config.enabled = stored.enabled;
            }

            if (stored.greeting != null) {
                config.greeting = stored.greeting;
            }

            if (stored.notices != null) {
                config.notices = stored.notices;
            }
        } catch (IOException | ClassCastException e) {
            throw new IllegalStateException("Realm attribute " + ATTRIBUTE + " is not a config", e);
        }

        return config;
    }

    static ObjectNode migrate(ObjectNode node, int version) {
        node.put("version", TemplateConfig.VERSION);
        return node;
    }

    static void writeConfig(RealmModel realm, TemplateConfig config) {
        TemplateConfig clean = TemplateConfig.withDefaults();

        if (config.enabled != null) {
            clean.enabled = config.enabled;
        }

        if (config.greeting != null) {
            clean.greeting = config.greeting.strip();
        }

        clean.notices = config.notices == null ? List.of() : config.notices;

        validate(clean);

        try {
            realm.setAttribute(ATTRIBUTE, MAPPER.writeValueAsString(clean));
        } catch (IOException e) {
            throw new IllegalStateException("Config not serializable", e);
        }
        writePageSwitch(realm, clean);
    }

    static void writePageSwitch(RealmModel realm, TemplateConfig config) {
        String value = MAPPER.createObjectNode().put("enabled", !Boolean.FALSE.equals(config.enabled)).toString();
        if (!value.equals(realm.getAttribute(PAGE))) {
            realm.setAttribute(PAGE, value);
        }
    }

    static void validate(TemplateConfig config) {
        if (config.greeting.length() > MAX_TEXT) {
            throw new IllegalArgumentException("The greeting is longer than " + MAX_TEXT + " characters");
        }

        Set<String> ids = new HashSet<>();
        for (TemplateNotice notice : config.notices) {
            if (notice == null || notice.id == null || !ID.matcher(notice.id).matches()) {
                throw new IllegalArgumentException("A notice id is lower case letters, digits and dashes");
            }
            if (!ids.add(notice.id)) {
                throw new IllegalArgumentException("Two notices have the id " + notice.id);
            }
            if (notice.text == null || notice.text.isBlank()) {
                throw new IllegalArgumentException("Notice " + notice.id + " has no text");
            }
            if (notice.text.length() > MAX_TEXT) {
                throw new IllegalArgumentException(
                    "Notice " + notice.id + " is longer than " + MAX_TEXT + " characters"
                );
            }
        }
    }

    static Auth requireAuth(KeycloakSession session) {
        AuthenticationManager.AuthResult authResult = new AppAuthManager.BearerTokenAuthenticator(
            session
        ).authenticate();

        if (authResult == null) {
            throw new NotAuthorizedException("Bearer");
        }

        RealmModel realm = session.getContext().getRealm();
        ClientModel client = realm.getClientByClientId(Constants.ACCOUNT_MANAGEMENT_CLIENT_ID);

        return new Auth(realm, authResult.token(), authResult.user(), client, authResult.session(), false);
    }
}
