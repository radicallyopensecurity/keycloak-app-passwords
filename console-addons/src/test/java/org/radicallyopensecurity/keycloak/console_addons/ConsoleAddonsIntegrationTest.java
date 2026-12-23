package org.radicallyopensecurity.keycloak.console_addons;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.keycloak.http.simple.SimpleHttp;
import org.keycloak.http.simple.SimpleHttpRequest;
import org.keycloak.http.simple.SimpleHttpResponse;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.ScopeMappingRepresentation;
import org.keycloak.testframework.annotations.InjectRealm;
import org.keycloak.testframework.annotations.InjectSimpleHttp;
import org.keycloak.testframework.annotations.KeycloakIntegrationTest;
import org.keycloak.testframework.realm.ClientBuilder;
import org.keycloak.testframework.realm.GroupBuilder;
import org.keycloak.testframework.realm.ManagedRealm;
import org.keycloak.testframework.realm.RealmBuilder;
import org.keycloak.testframework.realm.RealmConfig;
import org.keycloak.testframework.realm.UserBuilder;
import org.keycloak.testframework.server.KeycloakServerConfig;
import org.keycloak.testframework.server.KeycloakServerConfigBuilder;

@KeycloakIntegrationTest(config = ConsoleAddonsIntegrationTest.ServerConfig.class)
class ConsoleAddonsIntegrationTest {

    @InjectRealm
    ManagedRealm realm;

    @InjectRealm(ref = "addons", config = AddonsRealmConfig.class)
    ManagedRealm addons;

    @InjectRealm(ref = "bare")
    ManagedRealm bare;

    @InjectSimpleHttp
    SimpleHttp http;

    private static final String PASSWORD = "password";

    public static class ServerConfig implements KeycloakServerConfig {

        @Override
        public KeycloakServerConfigBuilder configure(KeycloakServerConfigBuilder config) {
            return config.dependencyCurrentProject();
        }
    }

    public static class AddonsRealmConfig implements RealmConfig {

        @Override
        public RealmBuilder configure(RealmBuilder realm) {
            var scope = new ScopeMappingRepresentation();
            scope.setClient("console-addons");
            scope.role("manage-realm");
            realm.build().setClientScopeMappings(Map.of("realm-management", List.of(scope)));

            return realm
                .clients(
                    ClientBuilder.create("console-addons")
                        .publicClient()
                        .fullScopeEnabled(false)
                        .defaultClientScopes("basic", "roles", "kc-admin-api")
                        .directAccessGrantsEnabled(),
                    ClientBuilder.create("addon-test").publicClient()
                )
                .clientRoles("addon-test", "user-staff", "admin-read", "admin-write")
                .groups(
                    GroupBuilder.create("staff")
                        .clientRoles("addon-test", "user-staff")
                        .subGroups(GroupBuilder.create("team")),
                    GroupBuilder.create("guests")
                )
                .users(
                    user("member").groups("/staff/team"),
                    user("guest").groups("/guests"),
                    user("reader").clientRoles("addon-test", "admin-read"),
                    user("viewer")
                        .clientRoles("addon-test", "admin-read")
                        .clientRoles("realm-management", "query-realms"),
                    user("writer")
                        .clientRoles("addon-test", "admin-write")
                        .clientRoles("realm-management", "query-realms"),
                    user("manager").clientRoles("realm-management", "manage-realm")
                );
        }

        private static UserBuilder user(String username) {
            return UserBuilder.create(username)
                .name("Test", username)
                .email(username + "@example.org")
                .emailVerified(true)
                .password(PASSWORD);
        }
    }

    private String token(String username) throws IOException {
        JsonNode response = http
            .doPost(addons.getBaseUrl() + "/protocol/openid-connect/token")
            .param("grant_type", "password")
            .param("client_id", "console-addons")
            .param("username", username)
            .param("password", PASSWORD)
            .asJson();

        assertTrue(response.hasNonNull("access_token"), response.toString());
        return response.get("access_token").asText();
    }

    private List<String> accountPageIds(String token) throws IOException {
        return pageIds("account", token);
    }

    private List<String> pageIds(String console, String token) throws IOException {
        SimpleHttpRequest request = http.doGet(addons.getBaseUrl() + "/console-addons/pages?console=" + console);
        if (token != null) {
            request.auth(token);
        }

        try (SimpleHttpResponse response = request.asResponse()) {
            assertEquals(200, response.getStatus());

            List<String> ids = new ArrayList<>();
            response
                .asJson()
                .get("pages")
                .forEach(page -> ids.add(page.get("id").asText()));
            return ids;
        }
    }

    private String url(String console) {
        return realm.getBaseUrl() + "/console-addons/pages" + (console == null ? "" : "?console=" + console);
    }

    @Test
    void listsAConsolesPagesWithoutAuthentication() throws IOException {
        try (SimpleHttpResponse response = http.doGet(url("account")).asResponse()) {
            assertEquals(200, response.getStatus());

            JsonNode pages = response.asJson().get("pages");
            assertTrue(pages.isArray());
            pages.forEach(page -> assertEquals("account", page.get("console").asText()));
            pages.forEach(page -> {
                if (page.get("id").asText().equals("test-first")) {
                    assertTrue(page.get("version").asText().matches("[0-9a-f]{12}"));
                }
            });
        }
    }

    @Test
    void servesTheSilentCheckSsoPage() throws IOException {
        try (
            SimpleHttpResponse response = http
                .doGet(addons.getBaseUrl() + "/console-addons/silent-check-sso")
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            assertTrue(response.getFirstHeader("Content-Type").startsWith("text/html"));
            assertTrue(response.asString().contains("parent.postMessage(location.href, location.origin)"));
        }
    }

    private ClientRepresentation client(ManagedRealm in, String clientId) {
        return in.admin().clients().findByClientId(clientId).stream().findFirst().orElse(null);
    }

    private boolean reportsClient(ManagedRealm in, String console) throws IOException {
        try (
            SimpleHttpResponse response = http
                .doGet(in.getBaseUrl() + "/console-addons/pages?console=" + console)
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            return response.asJson().get("client").asBoolean();
        }
    }

    @Test
    void createsBothClientsInANewRealm() {
        for (String clientId : List.of("console-addons", "console-addons-admin")) {
            ClientRepresentation client = client(realm, clientId);

            assertNotNull(client, clientId);
            assertEquals(
                clientId.equals("console-addons-admin"),
                client.getDefaultClientScopes().contains("kc-admin-api")
            );
            assertTrue(client.isPublicClient());
            assertTrue(client.isStandardFlowEnabled());
            assertFalse(client.isDirectAccessGrantsEnabled());
            assertFalse(client.isImplicitFlowEnabled());
            assertEquals("${authBaseUrl}", client.getRootUrl());
            assertEquals(
                List.of("/realms/" + realm.getName() + "/console-addons/silent-check-sso"),
                client.getRedirectUris()
            );
            assertEquals(List.of("+"), client.getWebOrigins());
            assertEquals("S256", client.getAttributes().get("pkce.code.challenge.method"));
        }

        assertFalse(client(realm, "console-addons").isFullScopeAllowed());
        assertTrue(client(realm, "console-addons-admin").isFullScopeAllowed());
    }

    @Test
    void leavesAnExistingClientAsItIs() throws IOException {
        assertTrue(client(addons, "console-addons").isDirectAccessGrantsEnabled());
        assertNotNull(client(addons, "console-addons-admin"));
        assertTrue(reportsClient(addons, "account"));
        assertTrue(reportsClient(addons, "admin"));
    }

    @Test
    void reportsAMissingClient() throws IOException {
        for (String clientId : List.of("console-addons", "console-addons-admin")) {
            ClientRepresentation client = client(bare, clientId);
            if (client != null) {
                bare.admin().clients().get(client.getId()).remove();
            }
        }

        assertFalse(reportsClient(bare, "account"));
        assertFalse(reportsClient(bare, "admin"));
    }

    @Test
    void listsARolePageForAMemberOfASubgroupOfAGroupWithTheRole() throws IOException {
        assertEquals(List.of("test-first", "test-page", "test-staff"), accountPageIds(token("member")));
    }

    @Test
    void hidesARolePageWithoutAToken() throws IOException {
        assertEquals(List.of("test-first", "test-page"), accountPageIds(null));
    }

    @Test
    void hidesARolePageWithAnInvalidToken() throws IOException {
        assertEquals(List.of("test-first", "test-page"), accountPageIds("not-a-token"));
    }

    @Test
    void hidesARolePageFromAUserWithoutTheRole() throws IOException {
        assertEquals(List.of("test-first", "test-page"), accountPageIds(token("guest")));
    }

    @Test
    void hidesAnAccountRolePageFromAUserWhoCanManageTheRealm() throws IOException {
        assertEquals(List.of("test-first", "test-page"), accountPageIds(token("manager")));
    }

    @Test
    void listsAnAdminPageForARoleItsPrefixMatches() throws IOException {
        assertEquals(List.of("test-detail", "test-page"), pageIds("admin", token("reader")));
    }

    @Test
    void listsAnAdminRolePageForAUserWhoCanManageTheRealm() throws IOException {
        assertEquals(List.of("test-detail", "test-page"), pageIds("admin", token("manager")));
    }

    @Test
    void hidesAnAdminRolePageFromAUserWithoutTheRole() throws IOException {
        assertEquals(List.of("test-detail"), pageIds("admin", token("member")));
        assertEquals(List.of("test-detail"), pageIds("admin", null));
    }

    @Test
    void rejectsAnUnknownConsole() throws IOException {
        try (SimpleHttpResponse response = http.doGet(url("login")).asResponse()) {
            assertEquals(400, response.getStatus());
        }
    }

    @Test
    void rejectsAMissingConsole() throws IOException {
        try (SimpleHttpResponse response = http.doGet(url(null)).asResponse()) {
            assertEquals(400, response.getStatus());
        }
    }

    private String customRoles(String path) {
        return addons.getBaseUrl().replace("/realms/", "/admin/realms/") + "/console-addons/custom-roles/" + path;
    }

    private int status(SimpleHttpRequest request) throws IOException {
        try (SimpleHttpResponse response = request.asResponse()) {
            return response.getStatus();
        }
    }

    private JsonNode listCustomRoles(String username) throws IOException {
        try (SimpleHttpResponse response = http.doGet(customRoles("addon-test")).auth(token(username)).asResponse()) {
            assertEquals(200, response.getStatus());
            return response.asJson();
        }
    }

    private JsonNode customRole(JsonNode list, String name) {
        for (JsonNode role : list.get("roles")) {
            if (role.get("name").asText().equals(name)) {
                return role;
            }
        }
        return null;
    }

    @Test
    void aCustomRoleGrantsOnlyDeclaredItems() throws IOException {
        ClientRepresentation client = addons.admin().clients().findByClientId("addon-test").get(0);
        Map<String, String> attributes = new HashMap<>(
            client.getAttributes() == null ? Map.of() : client.getAttributes()
        );
        attributes.put(
            ConsoleAddonsAdminResource.GRANTS_ATTRIBUTE,
            "[{\"kind\":\"things\",\"label\":\"Things\",\"items\":[{\"id\":\"a\",\"label\":\"A\"},{\"id\":\"b\"}]}]"
        );
        client.setAttributes(attributes);
        addons.admin().clients().get(client.getId()).update(client);

        String token = token("writer");
        assertEquals(
            400,
            status(
                http
                    .doPost(customRoles("addon-test"))
                    .auth(token)
                    .json(Map.of("name", "custom-things", "grants", Map.of("things", List.of("c"))))
            )
        );
        assertEquals(
            400,
            status(
                http
                    .doPost(customRoles("addon-test"))
                    .auth(token)
                    .json(Map.of("name", "custom-things", "grants", Map.of("other", List.of("a"))))
            )
        );
        assertEquals(
            200,
            status(
                http
                    .doPost(customRoles("addon-test"))
                    .auth(token)
                    .json(Map.of("name", "custom-things", "grants", Map.of("things", List.of("a"))))
            )
        );

        JsonNode list = listCustomRoles("writer");
        assertEquals("things", list.get("grants").get(0).get("kind").asText());
        assertEquals("a", customRole(list, "custom-things").get("grants").get("things").get(0).asText());

        assertEquals(
            200,
            status(http.doPut(customRoles("addon-test/custom-things")).auth(token).json(Map.of("grants", Map.of())))
        );
        assertFalse(customRole(listCustomRoles("writer"), "custom-things").get("grants").has("things"));
        assertEquals(204, status(http.doDelete(customRoles("addon-test/custom-things")).auth(token)));
    }

    @Test
    void writerManagesACustomRole() throws IOException {
        String token = token("writer");

        assertEquals(
            200,
            status(
                http
                    .doPost(customRoles("addon-test"))
                    .auth(token)
                    .json(Map.of("name", "custom-staff", "description", "Staff", "roles", List.of("user-staff")))
            )
        );

        JsonNode list = listCustomRoles("writer");
        assertTrue(list.get("write").asBoolean());
        List<String> available = new ArrayList<>();
        list.get("available").forEach(role -> available.add(role.get("name").asText()));
        assertEquals(List.of("admin-read", "admin-write", "user-staff"), available);
        assertEquals("Staff", customRole(list, "custom-staff").get("description").asText());
        assertEquals("user-staff", customRole(list, "custom-staff").get("roles").get(0).asText());

        assertEquals(
            200,
            status(
                http
                    .doPut(customRoles("addon-test/custom-staff"))
                    .auth(token)
                    .json(Map.of("roles", List.of("admin-read", "user-staff")))
            )
        );
        JsonNode updated = customRole(listCustomRoles("writer"), "custom-staff");
        assertEquals(2, updated.get("roles").size());
        assertFalse(updated.hasNonNull("description"));

        assertEquals(204, status(http.doDelete(customRoles("addon-test/custom-staff")).auth(token)));
        assertNull(customRole(listCustomRoles("writer"), "custom-staff"));
    }

    @Test
    void refusesAnythingButACustomRoleOfTheClientsOwnRoles() throws IOException {
        String token = token("writer");

        assertEquals(
            400,
            status(http.doPost(customRoles("addon-test")).auth(token).json(Map.of("name", "admin-everything")))
        );
        assertEquals(
            400,
            status(
                http
                    .doPost(customRoles("addon-test"))
                    .auth(token)
                    .json(Map.of("name", "custom-manage", "roles", List.of("manage-realm")))
            )
        );
        assertEquals(
            200,
            status(http.doPost(customRoles("addon-test")).auth(token).json(Map.of("name", "custom-inner")))
        );
        assertEquals(
            400,
            status(
                http
                    .doPost(customRoles("addon-test"))
                    .auth(token)
                    .json(Map.of("name", "custom-outer", "roles", List.of("custom-inner")))
            )
        );
        assertEquals(
            409,
            status(http.doPost(customRoles("addon-test")).auth(token).json(Map.of("name", "custom-inner")))
        );
        assertEquals(404, status(http.doDelete(customRoles("addon-test/admin-read")).auth(token)));
        assertEquals(204, status(http.doDelete(customRoles("addon-test/custom-inner")).auth(token)));
    }

    @Test
    void readerListsButCannotChangeCustomRoles() throws IOException {
        assertFalse(listCustomRoles("viewer").get("write").asBoolean());
        assertEquals(
            403,
            status(http.doPost(customRoles("addon-test")).auth(token("viewer")).json(Map.of("name", "custom-x")))
        );
    }

    @Test
    void managerCanChangeCustomRoles() throws IOException {
        assertTrue(listCustomRoles("manager").get("write").asBoolean());
    }

    @Test
    void customRolesOnlyExistOnAddonClients() throws IOException {
        assertEquals(404, status(http.doGet(customRoles("console-addons")).auth(token("manager"))));
        assertEquals(404, status(http.doGet(customRoles("addon-missing")).auth(token("manager"))));
        assertEquals(403, status(http.doGet(customRoles("addon-test")).auth(token("member"))));
    }
}
