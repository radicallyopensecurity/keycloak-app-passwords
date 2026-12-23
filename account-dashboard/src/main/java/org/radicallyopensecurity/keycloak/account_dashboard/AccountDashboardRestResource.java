package org.radicallyopensecurity.keycloak.account_dashboard;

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
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfig;
import org.radicallyopensecurity.keycloak.account_dashboard.dtos.AccountDashboardAppDto;
import org.radicallyopensecurity.keycloak.account_dashboard.dtos.AccountDashboardDto;

public class AccountDashboardRestResource {

    private final KeycloakSession session;

    public AccountDashboardRestResource(KeycloakSession session) {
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
    public Response list() {
        Auth auth = AccountDashboardUtils.requireAuth(session);

        Cors cors = Cors.builder().checkAllowedOrigins(auth.getToken()).auth();

        AccountDashboardConfig config = AccountDashboardUtils.readConfig(auth.getRealm());
        List<AccountDashboardAppDto> apps = AccountDashboardUtils.visibleApps(
            config,
            session,
            auth.getRealm(),
            auth.getUser()
        );

        return cors.add(Response.ok(new AccountDashboardDto(config.settings, apps)));
    }
}
