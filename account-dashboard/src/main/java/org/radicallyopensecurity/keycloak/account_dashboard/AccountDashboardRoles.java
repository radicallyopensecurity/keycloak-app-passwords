package org.radicallyopensecurity.keycloak.account_dashboard;

import jakarta.ws.rs.ForbiddenException;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.keycloak.Config;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.services.resources.admin.AdminAuth;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardClientApp;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfig;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigApp;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigCategory;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigItem;

public final class AccountDashboardRoles {

    static final String CLIENT_ID = "addon-account-dashboard";
    static final String ADMIN_READ = "admin-read";
    static final String ADMIN_WRITE = "admin-write";
    static final String APPS_READ = "user-read";
    static final String APP_PREFIX = "user-app-";
    static final String GROUP_PREFIX = "user-group-";
    static final String READ_SUFFIX = "-read";

    static final int VERSION = 1;

    private static final String VERSION_ATTRIBUTE = "roles.version";
    private static final String QUERY_REALMS = "query-realms";

    private AccountDashboardRoles() {}

    static void migrate(RealmModel realm) {
        // No role migrations in the first release.
    }

    static boolean isManaged(RealmModel realm) {
        return !Config.getAdminRealm().equals(realm.getName());
    }

    static ClientModel client(RealmModel realm) {
        return realm.getClientByClientId(CLIENT_ID);
    }

    static String appRole(String id) {
        return APP_PREFIX + id + READ_SUFFIX;
    }

    static String groupRole(String id) {
        return GROUP_PREFIX + id + READ_SUFFIX;
    }

    static boolean hasGroupRole(AccountDashboardConfigCategory category) {
        return Boolean.TRUE.equals(category.restricted) && category.id != null && !category.id.isBlank();
    }

    static List<AccountDashboardConfigCategory> categories(AccountDashboardConfig config) {
        List<AccountDashboardConfigCategory> categories = new ArrayList<>();

        for (AccountDashboardConfigItem item : config.apps) {
            if (item instanceof AccountDashboardConfigCategory category) {
                categories.add(category);
            }
        }

        return categories;
    }

    static boolean hasClientRoles(AccountDashboardConfigApp app) {
        if (app instanceof AccountDashboardClientApp client) {
            return client.clientRoles != null && !client.clientRoles.isEmpty();
        }
        return false;
    }

    static boolean hasOwnRole(AccountDashboardConfigApp app) {
        return Boolean.TRUE.equals(app.restricted) && !hasClientRoles(app);
    }

    static List<AccountDashboardConfigApp> apps(AccountDashboardConfig config) {
        List<AccountDashboardConfigApp> apps = new ArrayList<>();

        for (AccountDashboardConfigItem item : config.apps) {
            if (item instanceof AccountDashboardConfigApp app) {
                apps.add(app);
            } else if (item instanceof AccountDashboardConfigCategory category && category.apps != null) {
                apps.addAll(category.apps);
            }
        }

        return apps;
    }

    static boolean needsClient(RealmModel realm, AccountDashboardConfig config) {
        return isManaged(realm) && Boolean.TRUE.equals(config.enabled) && client(realm) == null;
    }

    static void enable(RealmModel realm, AccountDashboardConfig config) {
        if (!isManaged(realm)) {
            return;
        }

        if (client(realm) == null) {
            createClient(realm);
        }
        sync(realm, AccountDashboardConfig.withDefaults(), config);
    }

    static void sync(RealmModel realm, AccountDashboardConfig previous, AccountDashboardConfig stored) {
        if (!isManaged(realm)) {
            return;
        }

        ClientModel client = client(realm);
        if (client == null) {
            return;
        }

        Set<String> kept = apps(stored)
            .stream()
            .filter(AccountDashboardRoles::hasOwnRole)
            .map(app -> app.id)
            .collect(Collectors.toSet());

        for (AccountDashboardConfigApp app : apps(previous)) {
            if (hasOwnRole(app) && !kept.contains(app.id)) {
                RoleModel role = client.getRole(appRole(app.id));
                if (role != null) {
                    client.removeRole(role);
                }
            }
        }

        for (AccountDashboardConfigApp app : apps(stored)) {
            if (hasOwnRole(app)) {
                role(client, appRole(app.id), description(app));
            }
        }

        Set<String> keptGroups = categories(stored)
            .stream()
            .filter(AccountDashboardRoles::hasGroupRole)
            .map(category -> category.id)
            .collect(Collectors.toSet());

        for (AccountDashboardConfigCategory category : categories(previous)) {
            if (hasGroupRole(category) && !keptGroups.contains(category.id)) {
                RoleModel role = client.getRole(groupRole(category.id));
                if (role != null) {
                    client.removeRole(role);
                }
            }
        }

        for (AccountDashboardConfigCategory category : categories(stored)) {
            if (hasGroupRole(category)) {
                RoleModel role = role(client, groupRole(category.id), description(category));
                if (!Objects.equals(role.getDescription(), description(category))) {
                    role.setDescription(description(category));
                }
            }
        }
    }

    static boolean maySee(
        RealmModel realm,
        Predicate<RoleModel> has,
        AccountDashboardConfigApp app,
        AccountDashboardConfigCategory category
    ) {
        if (hasClientRoles(app)) {
            AccountDashboardClientApp clientApp = (AccountDashboardClientApp) app;
            ClientModel target = realm.getClientByClientId(clientApp.clientId);
            if (target == null) {
                return false;
            }
            return clientApp.clientRoles
                .stream()
                .map(target::getRole)
                .anyMatch(role -> role != null && has.test(role));
        }

        ClientModel client = client(realm);
        if (client == null) {
            return false;
        }

        RoleModel role = client.getRole(requiredRole(app, category));
        return role != null && has.test(role);
    }

    static String requiredRole(AccountDashboardConfigApp app, AccountDashboardConfigCategory category) {
        if (hasOwnRole(app)) {
            return appRole(app.id);
        }
        if (category != null && hasGroupRole(category)) {
            return groupRole(category.id);
        }
        return APPS_READ;
    }

    static RoleModel findAppRole(RealmModel realm, String id) {
        ClientModel client = client(realm);
        return client == null ? null : client.getRole(appRole(id));
    }

    static long groupCount(KeycloakSession session, RealmModel realm, RoleModel role) {
        return session.groups().getGroupsByRoleStream(realm, role, -1, -1).count();
    }

    static long userCount(KeycloakSession session, RealmModel realm, RoleModel role) {
        return session.users().getRoleMembersStream(realm, role).count();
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

    private static ClientModel createClient(RealmModel realm) {
        ClientModel client = realm.addClient(CLIENT_ID);
        client.setName("Account dashboard");
        client.setDescription("Holds the roles of the account dashboard extension");
        client.setProtocol("openid-connect");
        client.setPublicClient(true);
        client.setStandardFlowEnabled(false);
        client.setImplicitFlowEnabled(false);
        client.setDirectAccessGrantsEnabled(false);
        client.setServiceAccountsEnabled(false);
        client.setFullScopeAllowed(false);
        client.setAttribute(VERSION_ATTRIBUTE, Integer.toString(VERSION));

        RoleModel read = role(client, ADMIN_READ, "View the account dashboard settings");
        RoleModel write = role(client, ADMIN_WRITE, "Change the account dashboard settings");
        write.addCompositeRole(read);
        role(client, APPS_READ, "See the account dashboard and its apps that have no role of their own");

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

    private static String description(AccountDashboardConfigCategory category) {
        return "See the apps of the " + category.name + " group on the account dashboard";
    }

    private static String description(AccountDashboardConfigApp app) {
        return "See the " + app.id + " app on the account dashboard";
    }
}
