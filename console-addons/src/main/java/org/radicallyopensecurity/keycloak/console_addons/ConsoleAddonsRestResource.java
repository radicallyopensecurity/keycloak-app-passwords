package org.radicallyopensecurity.keycloak.console_addons;

import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.CacheControl;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.services.managers.AppAuthManager;
import org.keycloak.services.managers.AuthenticationManager;
import org.keycloak.services.resources.admin.AdminAuth;
import org.keycloak.services.resources.admin.fgap.AdminPermissions;
import org.radicallyopensecurity.keycloak.console_addons.dtos.Console;
import org.radicallyopensecurity.keycloak.console_addons.dtos.ConsolePageDto;

public class ConsoleAddonsRestResource {

    private static final String SILENT_CHECK_SSO = """
    <!doctype html>
    <html>
      <body>
        <script>
          parent.postMessage(location.href, location.origin)
        </script>
      </body>
    </html>
    """;

    private final KeycloakSession session;
    private final List<ConsolePageDto> pages;

    public ConsoleAddonsRestResource(KeycloakSession session, List<ConsolePageDto> pages) {
        this.session = session;
        this.pages = pages;
    }

    @GET
    @Path("/pages")
    @Produces(MediaType.APPLICATION_JSON)
    public Response list(@QueryParam("console") Console console) {
        if (console == null) {
            throw new BadRequestException("console must be account or admin");
        }

        CacheControl cache = new CacheControl();
        cache.setNoCache(true);

        RealmModel realm = session.getContext().getRealm();
        List<ConsolePageDto> candidates = ConsoleAddonsUtils.forConsole(pages, console);
        Map<ConsolePageDto, List<String>> roles = new HashMap<>();
        for (ConsolePageDto page : candidates) {
            List<String> all = new ArrayList<>(page.roles == null ? List.of() : page.roles);
            if (page.enabledBy != null) {
                all.addAll(ConsoleAddonsUtils.switchRoles(realm.getAttribute(page.enabledBy)));
            }
            roles.put(page, all);
        }

        AuthenticationManager.AuthResult auth = roles
            .values()
            .stream()
            .anyMatch(list -> !list.isEmpty())
            ? authenticate()
            : null;
        boolean managesRealm = console == Console.ADMIN && canManageRealm(realm, auth);
        List<ConsolePageDto> listed = candidates
            .stream()
            .filter(page -> ConsoleAddonsUtils.isEnabled(page, realm.getAttribute(page.enabledBy)))
            .filter(page -> roles.get(page).isEmpty() || managesRealm || isGranted(roles.get(page), realm, auth))
            .toList();
        boolean client = realm.getClientByClientId(console.clientId) != null;

        return Response.ok(Map.of("client", client, "pages", listed))
            .cacheControl(cache)
            .build();
    }

    @GET
    @Path("/silent-check-sso")
    @Produces(MediaType.TEXT_HTML)
    public Response silentCheckSso() {
        CacheControl cache = new CacheControl();
        cache.setNoStore(true);

        return Response.ok(SILENT_CHECK_SSO).cacheControl(cache).header("Referrer-Policy", "no-referrer").build();
    }

    private static boolean isGranted(List<String> roles, RealmModel realm, AuthenticationManager.AuthResult auth) {
        return auth != null && roles.stream().anyMatch(role -> ConsoleAddonsUtils.hasRole(realm, auth.user(), role));
    }

    private boolean canManageRealm(RealmModel realm, AuthenticationManager.AuthResult auth) {
        if (auth == null) {
            return false;
        }

        AdminAuth admin = new AdminAuth(realm, auth.token(), auth.user(), auth.client());
        return AdminPermissions.evaluator(session, realm, admin).realm().canManageRealm();
    }

    private AuthenticationManager.AuthResult authenticate() {
        try {
            return new AppAuthManager.BearerTokenAuthenticator(session).authenticate();
        } catch (RuntimeException e) {
            return null;
        }
    }
}
