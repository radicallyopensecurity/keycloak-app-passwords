package org.radicallyopensecurity.keycloak.template;

import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.OPTIONS;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;
import org.keycloak.models.KeycloakSession;
import org.keycloak.services.cors.Cors;
import org.keycloak.services.managers.Auth;
import org.radicallyopensecurity.keycloak.template.config.TemplateConfig;
import org.radicallyopensecurity.keycloak.template.dtos.TemplateDto;
import org.radicallyopensecurity.keycloak.template.dtos.TemplateNoticeDto;

public class TemplateRestResource {

    private final KeycloakSession session;

    public TemplateRestResource(KeycloakSession session) {
        this.session = session;
    }

    @OPTIONS
    @Path("")
    public Response optionsRoot() {
        return Cors.builder().preflight().allowedMethods("GET").auth().add(Response.ok());
    }

    @GET
    @Path("")
    @Produces(MediaType.APPLICATION_JSON)
    public Response get() {
        Auth auth = TemplateUtils.requireAuth(session);

        Cors cors = Cors.builder().checkAllowedOrigins(auth.getToken()).auth();

        TemplateConfig config = TemplateUtils.readConfig(auth.getRealm());
        if (Boolean.FALSE.equals(config.enabled) || !TemplateRoles.mayRead(auth.getRealm(), auth.getUser())) {
            throw new ForbiddenException();
        }

        List<TemplateNoticeDto> notices = config.notices
            .stream()
            .filter(notice -> TemplateRoles.maySee(auth.getRealm(), auth.getUser(), notice))
            .map(notice -> new TemplateNoticeDto(notice.id, notice.text))
            .toList();

        return cors.add(Response.ok(new TemplateDto(config.greeting, notices)));
    }
}
