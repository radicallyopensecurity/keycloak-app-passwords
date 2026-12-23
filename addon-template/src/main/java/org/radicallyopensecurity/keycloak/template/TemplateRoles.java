package org.radicallyopensecurity.keycloak.template;

import jakarta.ws.rs.ForbiddenException;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.jboss.logging.Logger;
import org.keycloak.Config;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.models.UserModel;
import org.keycloak.services.resources.admin.AdminAuth;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.radicallyopensecurity.keycloak.template.config.TemplateConfig;
import org.radicallyopensecurity.keycloak.template.config.TemplateNotice;

public final class TemplateRoles {

    static final String CLIENT_ID = "addon-template";
    static final String ADMIN_READ = "admin-read";
    static final String ADMIN_WRITE = "admin-write";
    static final String USER_READ = "user-read";
    static final String NOTICE_PREFIX = "user-notice-";
    static final int VERSION = 1;

    private static final String VERSION_ATTRIBUTE = "roles.version";
    private static final String QUERY_REALMS = "query-realms";

    private static final Logger logger = Logger.getLogger(TemplateRoles.class);

    private TemplateRoles() {}

    static boolean isManaged(RealmModel realm) {
        return !Config.getAdminRealm().equals(realm.getName());
    }

    static ClientModel client(RealmModel realm) {
        return realm.getClientByClientId(CLIENT_ID);
    }

    static String noticeRole(String id) {
        return NOTICE_PREFIX + id;
    }

    static boolean hasOwnRole(TemplateNotice notice) {
        return Boolean.TRUE.equals(notice.restricted);
    }

    static void migrate(RealmModel realm, TemplateConfig config) {
        if (!isManaged(realm)) {
            return;
        }

        ClientModel client = client(realm);
        if (client == null) {
            return;
        }

        String stored = client.getAttribute(VERSION_ATTRIBUTE);
        int version = stored == null ? 0 : Integer.parseInt(stored);
        if (version > VERSION) {
            logger.warnf(
                "Client %s of realm %s has roles version %d, this release knows up to %d, leaving its roles alone",
                CLIENT_ID,
                realm.getName(),
                version,
                VERSION
            );
            return;
        }

        if (version < 1) {
            RoleModel read = role(client, ADMIN_READ, "View the template settings");
            RoleModel write = role(client, ADMIN_WRITE, "Change the template settings");
            write.addCompositeRole(read);
            role(client, USER_READ, "See the template page and its notices that have no role of their own");

            ClientModel management = realm.getClientByClientId(Constants.REALM_MANAGEMENT_CLIENT_ID);
            RoleModel queryRealms = management == null ? null : management.getRole(QUERY_REALMS);
            if (queryRealms != null) {
                read.addCompositeRole(queryRealms);
            }
            version = 1;
        }

        client.setAttribute(VERSION_ATTRIBUTE, Integer.toString(version));

        if (config != null) {
            for (TemplateNotice notice : config.notices) {
                if (hasOwnRole(notice)) {
                    role(client, noticeRole(notice.id), description(notice));
                }
            }
        }
    }

    static void sync(RealmModel realm, TemplateConfig previous, TemplateConfig stored) {
        if (!isManaged(realm)) {
            return;
        }

        ClientModel client = client(realm);
        if (client == null) {
            return;
        }

        Set<String> kept = stored.notices
            .stream()
            .filter(TemplateRoles::hasOwnRole)
            .map(notice -> notice.id)
            .collect(Collectors.toSet());

        for (TemplateNotice notice : previous.notices) {
            if (hasOwnRole(notice) && !kept.contains(notice.id)) {
                RoleModel role = client.getRole(noticeRole(notice.id));
                if (role != null) {
                    client.removeRole(role);
                }
            }
        }

        for (TemplateNotice notice : stored.notices) {
            if (hasOwnRole(notice)) {
                RoleModel role = role(client, noticeRole(notice.id), description(notice));
                if (!Objects.equals(role.getDescription(), description(notice))) {
                    role.setDescription(description(notice));
                }
            }
        }
    }

    static boolean mayRead(RealmModel realm, UserModel user) {
        ClientModel client = client(realm);
        if (client == null) {
            return false;
        }
        return client
            .getRolesStream()
            .filter(role -> role.getName().startsWith("user-"))
            .anyMatch(user::hasRole);
    }

    static boolean maySee(RealmModel realm, UserModel user, TemplateNotice notice) {
        ClientModel client = client(realm);
        if (client == null) {
            return false;
        }

        RoleModel role = client.getRole(hasOwnRole(notice) ? noticeRole(notice.id) : USER_READ);
        return role != null && user.hasRole(role);
    }

    static RoleModel findNoticeRole(RealmModel realm, String id) {
        ClientModel client = client(realm);
        return client == null ? null : client.getRole(noticeRole(id));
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

    static void createClient(RealmModel realm, TemplateConfig config) {
        if (!isManaged(realm) || client(realm) != null) {
            return;
        }
        addClient(realm);
        migrate(realm, config);
    }

    private static ClientModel addClient(RealmModel realm) {
        ClientModel client = realm.addClient(CLIENT_ID);
        client.setName("Template");
        client.setDescription("Holds the roles of the template extension");
        client.setProtocol("openid-connect");
        client.setPublicClient(true);
        client.setStandardFlowEnabled(false);
        client.setImplicitFlowEnabled(false);
        client.setDirectAccessGrantsEnabled(false);
        client.setServiceAccountsEnabled(false);
        client.setFullScopeAllowed(false);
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

    private static String description(TemplateNotice notice) {
        return "See the " + notice.id + " notice on the template page";
    }
}
