package org.radicallyopensecurity.keycloak.account_dashboard;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.ws.rs.NotAuthorizedException;
import java.io.IOException;
import java.net.URI;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Predicate;
import java.util.regex.Pattern;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.models.UserModel;
import org.keycloak.services.managers.AppAuthManager;
import org.keycloak.services.managers.Auth;
import org.keycloak.services.managers.AuthenticationManager;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardClientApp;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfig;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigApp;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigCategory;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigItem;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardCustomApp;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardSettings;
import org.radicallyopensecurity.keycloak.account_dashboard.dtos.AccountDashboardAppDto;

public class AccountDashboardUtils {

    private static final Pattern ID = Pattern.compile("[a-z0-9][a-z0-9-]*");

    static final String ATTRIBUTE = "account-dashboard.config";
    static final String PAGE = "account-dashboard.account";
    private static final int MAX_NAME = 128;
    private static final int MAX_CLIENT_ID = 255;
    private static final ObjectMapper MAPPER = new ObjectMapper();

    static AccountDashboardConfig readConfig(RealmModel realm) {
        return parseConfig(realm.getAttribute(ATTRIBUTE));
    }

    static AccountDashboardConfig parseConfig(String json) {
        AccountDashboardConfig config = AccountDashboardConfig.withDefaults();

        if (json == null || json.isBlank()) {
            return config;
        }

        try {
            ObjectNode node = (ObjectNode) MAPPER.readTree(json);
            int version = node.path("version").asInt(1);

            if (version > AccountDashboardConfig.VERSION) {
                throw new IllegalStateException(
                    "Realm attribute " +
                        ATTRIBUTE +
                        " is version " +
                        version +
                        ", this release reads up to " +
                        AccountDashboardConfig.VERSION
                );
            }

            AccountDashboardConfig stored = MAPPER.treeToValue(migrate(node, version), AccountDashboardConfig.class);

            if (stored.apps != null) {
                config.apps = stored.apps;
            }

            if (stored.enabled != null) {
                config.enabled = stored.enabled;
            }

            config.settings = AccountDashboardSettings.complete(stored.settings);
        } catch (IOException | ClassCastException e) {
            throw new IllegalStateException("Realm attribute " + ATTRIBUTE + " is not a config", e);
        }

        return config;
    }

    static ObjectNode migrate(ObjectNode node, int version) {
        // No config migrations in the first release.
        return node;
    }

    static void writeConfig(RealmModel realm, AccountDashboardConfig config) {
        AccountDashboardConfig clean = AccountDashboardConfig.withDefaults();

        clean.apps = config.apps == null ? List.of() : config.apps;

        if (config.enabled != null) {
            clean.enabled = config.enabled;
        }

        clean.settings = AccountDashboardSettings.complete(config.settings);

        validate(clean);

        try {
            realm.setAttribute(ATTRIBUTE, MAPPER.writeValueAsString(clean));
        } catch (IOException e) {
            throw new IllegalStateException("Config not serializable", e);
        }
        writePageSwitch(realm, clean);
    }

    static void writePageSwitch(RealmModel realm, AccountDashboardConfig config) {
        ObjectNode node = MAPPER.createObjectNode().put("enabled", !Boolean.FALSE.equals(config.enabled));
        List<String> roles = AccountDashboardRoles.apps(config)
            .stream()
            .filter(AccountDashboardRoles::hasClientRoles)
            .map(app -> (AccountDashboardClientApp) app)
            .flatMap(app -> app.clientRoles.stream().map(role -> app.clientId + "/" + role))
            .distinct()
            .toList();
        if (!roles.isEmpty()) {
            roles.forEach(node.putArray("roles")::add);
        }
        String value = node.toString();
        if (!value.equals(realm.getAttribute(PAGE))) {
            realm.setAttribute(PAGE, value);
        }
    }

    static void validate(AccountDashboardConfig config) {
        Set<String> names = new HashSet<>();
        Set<String> categoryIds = new HashSet<>();
        List<AccountDashboardConfigApp> apps = new ArrayList<>();

        for (AccountDashboardConfigItem item : config.apps) {
            if (item == null) {
                throw new IllegalArgumentException("An entry has no type: custom, client or category");
            }

            if (item instanceof AccountDashboardConfigCategory category) {
                if (category.name == null || category.name.isBlank()) {
                    throw new IllegalArgumentException("A category has no name");
                }

                if (category.name.length() > MAX_NAME) {
                    throw new IllegalArgumentException("Category name too long: " + category.name);
                }

                if (!names.add(category.name.trim())) {
                    throw new IllegalArgumentException("Category listed twice: " + category.name);
                }

                if (category.id != null && !ID.matcher(category.id).matches()) {
                    throw new IllegalArgumentException(
                        "Group id must be lower case letters, digits and dashes: " + category.id
                    );
                }

                if (category.id != null && !categoryIds.add(category.id)) {
                    throw new IllegalArgumentException("Group id listed twice: " + category.id);
                }

                if (Boolean.TRUE.equals(category.restricted) && category.id == null) {
                    throw new IllegalArgumentException("Group " + category.name + " is restricted and needs an id");
                }

                for (AccountDashboardConfigApp app : appsOf(category)) {
                    if (app == null) {
                        throw new IllegalArgumentException(
                            "An app in " + category.name + " has no type: custom or client"
                        );
                    }

                    apps.add(app);
                }
            } else {
                apps.add((AccountDashboardConfigApp) item);
            }
        }

        validate(apps);
    }

    static void validate(List<AccountDashboardConfigApp> apps) {
        Set<String> ids = new HashSet<>();

        for (AccountDashboardConfigApp app : apps) {
            if (app.id == null || !ID.matcher(app.id).matches()) {
                throw new IllegalArgumentException("App id must be lower case letters, digits and dashes: " + app.id);
            }

            if (!ids.add(app.id)) {
                throw new IllegalArgumentException("App id listed twice: " + app.id);
            }

            if (app.icon != null && !isHttps(app.icon)) {
                throw new IllegalArgumentException("App " + app.id + " needs an https icon url");
            }

            if (app instanceof AccountDashboardClientApp client) {
                if (client.clientId == null || client.clientId.isBlank() || client.clientId.length() > MAX_CLIENT_ID) {
                    throw new IllegalArgumentException("App " + app.id + " needs its client's clientId");
                }

                if (client.clientRoles != null) {
                    for (String role : client.clientRoles) {
                        if (role == null || role.isBlank()) {
                            throw new IllegalArgumentException("App " + app.id + " lists a blank client role");
                        }
                    }

                    if (!client.clientRoles.isEmpty() && Boolean.TRUE.equals(client.restricted)) {
                        throw new IllegalArgumentException(
                            "App " + app.id + " is restricted and lists client roles, choose one"
                        );
                    }
                }
            } else if (app instanceof AccountDashboardCustomApp custom) {
                if (custom.name == null || custom.name.isBlank()) {
                    throw new IllegalArgumentException("App " + app.id + " has no name");
                }

                if (!isHttps(custom.url)) {
                    throw new IllegalArgumentException("App " + app.id + " needs an https url");
                }
            }
        }
    }

    private static boolean isHttps(String url) {
        try {
            URI uri = URI.create(url);
            return "https".equals(uri.getScheme()) && uri.getHost() != null;
        } catch (IllegalArgumentException | NullPointerException e) {
            return false;
        }
    }

    static List<AccountDashboardAppDto> visibleApps(
        AccountDashboardConfig config,
        KeycloakSession session,
        RealmModel realm,
        UserModel user
    ) {
        if (Boolean.FALSE.equals(config.enabled)) {
            return List.of();
        }
        return tiles(config, realm, user::hasRole);
    }

    static List<AccountDashboardAppDto> tiles(
        AccountDashboardConfig config,
        RealmModel realm,
        Predicate<RoleModel> has
    ) {
        List<AccountDashboardAppDto> visible = new ArrayList<>();

        for (AccountDashboardConfigItem item : config.apps) {
            if (item instanceof AccountDashboardConfigApp app) {
                addVisible(visible, app, null, realm, has);
            }
        }

        for (AccountDashboardConfigItem item : config.apps) {
            if (item instanceof AccountDashboardConfigCategory category) {
                for (AccountDashboardConfigApp app : appsOf(category)) {
                    addVisible(visible, app, category, realm, has);
                }
            }
        }

        return visible;
    }

    private static void addVisible(
        List<AccountDashboardAppDto> visible,
        AccountDashboardConfigApp app,
        AccountDashboardConfigCategory category,
        RealmModel realm,
        Predicate<RoleModel> has
    ) {
        if (has == null || AccountDashboardRoles.maySee(realm, has, app, category)) {
            AccountDashboardAppDto tile = tile(app, category == null ? null : category.name, realm);
            if (tile != null) {
                visible.add(tile);
            }
        }
    }

    private static List<AccountDashboardConfigApp> appsOf(AccountDashboardConfigCategory category) {
        return category.apps == null ? List.of() : category.apps;
    }

    static AccountDashboardAppDto tile(AccountDashboardConfigApp app, String category, RealmModel realm) {
        if (app instanceof AccountDashboardCustomApp custom) {
            return new AccountDashboardAppDto(
                custom.id,
                custom.name,
                custom.url,
                custom.description,
                custom.icon,
                category
            );
        }

        ClientModel client = realm.getClientByClientId(((AccountDashboardClientApp) app).clientId);
        String url = client == null ? null : homeUrl(client);

        return url == null
            ? null
            : new AccountDashboardAppDto(app.id, clientName(client), url, null, app.icon, category);
    }

    static String clientName(ClientModel client) {
        String name = client.getName();
        return name == null || name.isBlank() || name.startsWith("${") ? client.getClientId() : name;
    }

    static String homeUrl(ClientModel client) {
        String base = client.getBaseUrl();

        if (base == null || base.isBlank() || base.contains("${")) {
            return null;
        }

        if (isHttps(base)) {
            return base;
        }

        String root = client.getRootUrl();
        if (root == null || root.contains("${")) {
            return null;
        }

        String joined = root.replaceAll("/+$", "") + "/" + base.replaceAll("^/+", "");

        return isHttps(joined) ? joined : null;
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
