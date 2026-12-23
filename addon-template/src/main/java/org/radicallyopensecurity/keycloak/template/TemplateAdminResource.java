package org.radicallyopensecurity.keycloak.template;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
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
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.services.resources.admin.AdminEventBuilder;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.radicallyopensecurity.keycloak.template.config.TemplateConfig;
import org.radicallyopensecurity.keycloak.template.dtos.TemplateRoleDto;
import org.radicallyopensecurity.keycloak.template.dtos.TemplateRolesDto;

public class TemplateAdminResource {

    private final KeycloakSession session;
    private final RealmModel realm;
    private final AdminPermissionEvaluator auth;
    private final AdminEventBuilder adminEvent;

    public TemplateAdminResource(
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
    public TemplateConfig get() {
        TemplateRoles.requireRead(auth, realm);
        return TemplateUtils.readConfig(realm);
    }

    @GET
    @Path("/roles")
    @Produces(MediaType.APPLICATION_JSON)
    public TemplateRolesDto roles() {
        TemplateRoles.requireRead(auth, realm);

        List<TemplateRoleDto> notices = TemplateUtils.readConfig(realm)
            .notices.stream()
            .filter(TemplateRoles::hasOwnRole)
            .map(notice -> {
                RoleModel role = TemplateRoles.findNoticeRole(realm, notice.id);
                if (role == null) {
                    return new TemplateRoleDto(notice.id, null, 0, 0);
                }
                return new TemplateRoleDto(
                    notice.id,
                    role.getName(),
                    TemplateRoles.groupCount(session, realm, role),
                    TemplateRoles.userCount(session, realm, role)
                );
            })
            .toList();

        return new TemplateRolesDto(TemplateRoles.canWrite(auth, realm), TemplateRoles.USER_READ, notices);
    }

    @PUT
    @Path("/config")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public TemplateConfig replace(JsonNode body, @QueryParam("createClient") boolean createClient) {
        TemplateRoles.requireWrite(auth, realm);

        if (body == null || !body.isObject()) {
            throw new BadRequestException("Expected a config");
        }

        TemplateConfig previous = TemplateUtils.readConfig(realm);
        TemplateConfig config;

        try {
            config = TemplateUtils.parseConfig(body.toString());
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw new BadRequestException(e.getMessage());
        }

        boolean needsClient = Boolean.TRUE.equals(config.enabled) && TemplateRoles.client(realm) == null;
        if (needsClient && !createClient) {
            throw new WebApplicationException(
                Response.status(Response.Status.CONFLICT)
                    .type(MediaType.APPLICATION_JSON)
                    .entity(Map.of("error", "client-missing", "client", TemplateRoles.CLIENT_ID))
                    .build()
            );
        }

        try {
            TemplateUtils.writeConfig(realm, config);
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw new BadRequestException(e.getMessage());
        }

        TemplateConfig stored = TemplateUtils.readConfig(realm);
        if (needsClient) {
            TemplateRoles.createClient(realm, stored);
        }
        TemplateRoles.sync(realm, previous, stored);
        adminEvent.operation(OperationType.UPDATE).resourcePath("template", "config").representation(stored).success();

        return stored;
    }
}
