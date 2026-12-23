package org.radicallyopensecurity.keycloak.console_addons;

import java.util.Set;
import org.keycloak.Config;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.RealmModel;
import org.keycloak.models.utils.KeycloakModelUtils;
import org.keycloak.protocol.oidc.OIDCLoginProtocol;
import org.radicallyopensecurity.keycloak.console_addons.dtos.Console;

public final class ConsoleAddonsClients {

    static final String VERSION_ATTRIBUTE = "console-addons.version";
    static final int VERSION = 1;

    private ConsoleAddonsClients() {}

    static void ensure(RealmModel realm) {
        if (Config.getAdminRealm().equals(realm.getName())) {
            return;
        }

        for (Console console : Console.values()) {
            if (realm.getClientByClientId(console.clientId) == null) {
                create(realm, console);
            }
        }
    }

    private static void create(RealmModel realm, Console console) {
        ClientModel client = realm.addClient(console.clientId);
        client.setName(console == Console.ACCOUNT ? "Console addons" : "Console addons admin");
        client.setDescription("Signs in the console addons pages of the " + console.name().toLowerCase() + " console");
        client.setProtocol(OIDCLoginProtocol.LOGIN_PROTOCOL);
        client.setPublicClient(true);
        client.setStandardFlowEnabled(true);
        client.setImplicitFlowEnabled(false);
        client.setDirectAccessGrantsEnabled(false);
        client.setServiceAccountsEnabled(false);
        client.setFullScopeAllowed(console == Console.ADMIN);
        if (console == Console.ADMIN) {
            var scope = KeycloakModelUtils.getClientScopeByName(realm, Constants.KEYCLOAK_ADMIN_API_SCOPE);
            if (scope != null) {
                client.addClientScope(scope, true);
            }
        }
        client.setRootUrl("${authBaseUrl}");
        client.setRedirectUris(Set.of("/realms/" + realm.getName() + "/console-addons/silent-check-sso"));
        client.setWebOrigins(Set.of("+"));
        client.setAttribute("pkce.code.challenge.method", "S256");
        client.setAttribute(VERSION_ATTRIBUTE, Integer.toString(VERSION));
    }
}
