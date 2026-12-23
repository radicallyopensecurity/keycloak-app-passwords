package org.radicallyopensecurity.keycloak.app_passwords;

import jakarta.ws.rs.ForbiddenException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.keycloak.Config;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.models.UserModel;
import org.keycloak.services.resources.admin.AdminAuth;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfig;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfigAttribute;

public final class AppPasswordRoles {

    static final String CLIENT_ID = "addon-app-passwords";
    static final String ADMIN_READ = "admin-read";
    static final String ADMIN_WRITE = "admin-write";

    static final int VERSION = 1;

    private static final String VERSION_ATTRIBUTE = "roles.version";
    private static final String QUERY_REALMS = "query-realms";

    private AppPasswordRoles() {}

    static void migrate(RealmModel realm) {
        // No role migrations in the first release.
    }

    static boolean isManaged(RealmModel realm) {
        return !Config.getAdminRealm().equals(realm.getName());
    }

    static ClientModel client(RealmModel realm) {
        return realm.getClientByClientId(CLIENT_ID);
    }

    static void sync(
        RealmModel realm,
        AppPasswordConfig previous,
        AppPasswordConfig stored,
        Map<String, String> renames
    ) {
        if (!isManaged(realm)) {
            return;
        }

        ClientModel client = client(realm);
        if (client == null) {
            return;
        }

        Set<String> kept = stored.passwords
            .stream()
            .map(password -> password.password)
            .collect(Collectors.toSet());

        renames.forEach((renamed, from) -> {
            if (!kept.contains(from) && kept.contains(renamed)) {
                AppPasswordGrants.rename(client, from, renamed);
            }
        });

        AppPasswordGrants.remove(
            client,
            previous.passwords
                .stream()
                .map(password -> password.password)
                .filter(password -> !kept.contains(password))
                .collect(Collectors.toSet())
        );

        declare(client, stored);
    }

    static void declare(ClientModel client, AppPasswordConfig config) {
        Map<String, String> items = new LinkedHashMap<>();
        config.passwords.forEach(password ->
            items.put(password.password, password.label == null ? password.password : password.label)
        );
        AppPasswordGrants.declare(client, "App passwords", items);
    }

    static boolean needsClient(RealmModel realm, AppPasswordConfig config) {
        return isManaged(realm) && Boolean.TRUE.equals(config.enabled) && client(realm) == null;
    }

    static void createClient(RealmModel realm, AppPasswordConfig config) {
        if (!isManaged(realm) || client(realm) != null) {
            return;
        }
        ClientModel client = newClient(realm);
        declare(client, config);
    }

    static boolean mayHave(RealmModel realm, UserModel user, AppPasswordConfigAttribute password) {
        ClientModel client = client(realm);
        return client != null && AppPasswordGrants.granted(client, user, password.password);
    }

    static List<String> granting(RealmModel realm, String password) {
        ClientModel client = client(realm);
        return client == null
            ? List.of()
            : AppPasswordGrants.granting(client, password).stream().map(RoleModel::getName).sorted().toList();
    }

    static boolean canRead(AdminPermissionEvaluator auth, RealmModel realm) {
        return auth.realm().canManageRealm() || hasAdminRole(auth.adminAuth(), realm, ADMIN_READ);
    }

    static boolean canWrite(AdminPermissionEvaluator auth, RealmModel realm) {
        return auth.realm().canManageRealm() || hasAdminRole(auth.adminAuth(), realm, ADMIN_WRITE);
    }

    static void requireRead(AdminPermissionEvaluator auth, RealmModel realm) {
        if (!canRead(auth, realm)) {
            throw new ForbiddenException();
        }
    }

    static void requireWrite(AdminPermissionEvaluator auth, RealmModel realm) {
        if (!canWrite(auth, realm)) {
            throw new ForbiddenException();
        }
    }

    private static boolean hasAdminRole(AdminAuth admin, RealmModel realm, String name) {
        if (!admin.getRealm().getId().equals(realm.getId())) {
            return false;
        }

        ClientModel client = client(realm);
        RoleModel role = client == null ? null : client.getRole(name);
        return role != null && admin.getUser().hasRole(role);
    }

    private static ClientModel newClient(RealmModel realm) {
        ClientModel client = realm.addClient(CLIENT_ID);
        client.setName("App passwords");
        client.setDescription("Holds the roles of the app passwords extension");
        client.setProtocol("openid-connect");
        client.setPublicClient(true);
        client.setStandardFlowEnabled(false);
        client.setImplicitFlowEnabled(false);
        client.setDirectAccessGrantsEnabled(false);
        client.setServiceAccountsEnabled(false);
        client.setFullScopeAllowed(false);
        client.setAttribute(VERSION_ATTRIBUTE, Integer.toString(VERSION));

        RoleModel read = role(client, ADMIN_READ, "View the app password settings");
        RoleModel write = role(client, ADMIN_WRITE, "Change the app password settings");
        write.addCompositeRole(read);

        ClientModel management = realm.getClientByClientId(Constants.REALM_MANAGEMENT_CLIENT_ID);
        RoleModel queryRealms = management == null ? null : management.getRole(QUERY_REALMS);
        if (queryRealms != null) {
            read.addCompositeRole(queryRealms);
        }
        return client;
    }

    private static RoleModel role(ClientModel client, String name, String description) {
        RoleModel role = client.getRole(name);
        if (role == null) {
            role = client.addRole(name);
        }
        if (role.getDescription() == null || role.getDescription().isBlank()) {
            role.setDescription(description);
        }
        return role;
    }
}
