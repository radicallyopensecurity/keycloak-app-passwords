package org.radicallyopensecurity.keycloak.account_dashboard;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;
import java.util.Map;
import org.keycloak.events.admin.OperationType;
import org.keycloak.events.admin.ResourceType;
import org.keycloak.models.GroupModel;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.services.resources.admin.AdminEventBuilder;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfig;
import org.radicallyopensecurity.keycloak.account_dashboard.dtos.AccountDashboardAppDto;
import org.radicallyopensecurity.keycloak.account_dashboard.dtos.AccountDashboardRoleDto;
import org.radicallyopensecurity.keycloak.account_dashboard.dtos.AccountDashboardRolesDto;

public class AccountDashboardAdminResource {

    private final KeycloakSession session;
    private final RealmModel realm;
    private final AdminPermissionEvaluator auth;
    private final AdminEventBuilder adminEvent;

    public AccountDashboardAdminResource(
        KeycloakSession session,
        RealmModel realm,
        AdminPermissionEvaluator auth,
        AdminEventBuilder adminEvent
    ) {
        this.session = session;
        this.realm = realm;
        this.auth = auth;
        this.adminEvent = adminEvent.resource(ResourceType.REALM);
    }

    @GET
    @Path("/config")
    @Produces(MediaType.APPLICATION_JSON)
    public AccountDashboardConfig get() {
        AccountDashboardRoles.requireRead(auth, realm);
        return AccountDashboardUtils.readConfig(realm);
    }

    @GET
    @Path("/roles")
    @Produces(MediaType.APPLICATION_JSON)
    public AccountDashboardRolesDto roles() {
        AccountDashboardRoles.requireRead(auth, realm);

        List<AccountDashboardRoleDto> apps = AccountDashboardRoles.apps(AccountDashboardUtils.readConfig(realm))
            .stream()
            .filter(AccountDashboardRoles::hasOwnRole)
            .map(app -> {
                RoleModel role = AccountDashboardRoles.findAppRole(realm, app.id);
                if (role == null) {
                    return new AccountDashboardRoleDto(app.id, null, 0, 0);
                }
                return new AccountDashboardRoleDto(
                    app.id,
                    role.getName(),
                    AccountDashboardRoles.groupCount(session, realm, role),
                    AccountDashboardRoles.userCount(session, realm, role)
                );
            })
            .toList();

        return new AccountDashboardRolesDto(
            AccountDashboardRoles.canWrite(auth, realm),
            AccountDashboardRoles.APPS_READ,
            apps
        );
    }

    @GET
    @Path("/preview")
    @Produces(MediaType.APPLICATION_JSON)
    public List<AccountDashboardAppDto> preview(@QueryParam("group") String groupId) {
        AccountDashboardRoles.requireRead(auth, realm);

        AccountDashboardConfig config = AccountDashboardUtils.readConfig(realm);
        if (groupId == null || groupId.isBlank()) {
            return AccountDashboardUtils.tiles(config, realm, null);
        }

        GroupModel group = session.groups().getGroupById(realm, groupId);
        if (group == null) {
            throw new NotFoundException();
        }

        RoleModel defaults = realm.getDefaultRole();
        return AccountDashboardUtils.tiles(
            config,
            realm,
            role -> group.hasRole(role) || (defaults != null && defaults.hasRole(role))
        );
    }

    @PUT
    @Path("/config")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public AccountDashboardConfig replace(JsonNode body, @QueryParam("createClient") boolean createClient) {
        AccountDashboardRoles.requireWrite(auth, realm);

        if (body == null || !body.isObject()) {
            throw new BadRequestException("Expected a config");
        }

        AccountDashboardConfig previous = AccountDashboardUtils.readConfig(realm);
        AccountDashboardConfig config;

        try {
            config = AccountDashboardUtils.parseConfig(body.toString());
            AccountDashboardUtils.validate(config);
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw new BadRequestException(e.getMessage());
        }

        boolean needsClient = AccountDashboardRoles.needsClient(realm, config);
        if (needsClient && !createClient) {
            throw new WebApplicationException(
                Response.status(Response.Status.CONFLICT)
                    .type(MediaType.APPLICATION_JSON)
                    .entity(Map.of("error", "client-missing", "client", AccountDashboardRoles.CLIENT_ID))
                    .build()
            );
        }

        try {
            AccountDashboardUtils.writeConfig(realm, config);
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw new BadRequestException(e.getMessage());
        }

        AccountDashboardConfig stored = AccountDashboardUtils.readConfig(realm);
        if (needsClient) {
            AccountDashboardRoles.enable(realm, stored);
        } else {
            AccountDashboardRoles.sync(realm, previous, stored);
        }
        adminEvent
            .operation(OperationType.UPDATE)
            .resourcePath("account-dashboard", "config")
            .representation(stored)
            .success();

        return stored;
    }
}
