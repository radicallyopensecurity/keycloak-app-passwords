package org.radicallyopensecurity.keycloak.template;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.http.simple.SimpleHttp;
import org.keycloak.http.simple.SimpleHttpResponse;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.RealmRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.ScopeMappingRepresentation;
import org.keycloak.testframework.annotations.InjectAdminClient;
import org.keycloak.testframework.annotations.InjectRealm;
import org.keycloak.testframework.annotations.InjectSimpleHttp;
import org.keycloak.testframework.annotations.KeycloakIntegrationTest;
import org.keycloak.testframework.realm.ClientBuilder;
import org.keycloak.testframework.realm.ManagedRealm;
import org.keycloak.testframework.realm.RealmBuilder;
import org.keycloak.testframework.realm.RealmConfig;
import org.keycloak.testframework.realm.UserBuilder;
import org.keycloak.testframework.server.KeycloakServerConfig;
import org.keycloak.testframework.server.KeycloakServerConfigBuilder;

@KeycloakIntegrationTest(config = TemplateIntegrationTest.ServerConfig.class)
class TemplateIntegrationTest {

    private static final String CLIENT_ID = "template-test-client";
    private static final String PASSWORD = "test-password";

    @InjectRealm(config = TestRealm.class)
    ManagedRealm realm;

    @InjectSimpleHttp
    SimpleHttp http;

    @InjectAdminClient
    Keycloak adminClient;

    private static final String CONFIG = """
    {"version": 1, "enabled": true, "greeting": "Hello", "notices": [
        {"id": "everyone", "text": "For everyone"},
        {"id": "staff", "text": "For staff", "restricted": true}
    ]}
    """;

    public static class ServerConfig implements KeycloakServerConfig {

        @Override
        public KeycloakServerConfigBuilder configure(KeycloakServerConfigBuilder config) {
            return config.dependencyCurrentProject();
        }
    }

    public static class TestRealm implements RealmConfig {

        @Override
        public RealmBuilder configure(RealmBuilder realm) {
            var scope = new ScopeMappingRepresentation();
            scope.setClient(CLIENT_ID);
            scope.role("manage-realm");
            realm.build().setClientScopeMappings(Map.of("realm-management", List.of(scope)));

            return realm
                .name("template-test")
                .clients(
                    ClientBuilder.create(CLIENT_ID)
                        .publicClient(true)
                        .fullScopeEnabled(false)
                        .defaultClientScopes("basic", "roles", "kc-admin-api")
                        .directAccessGrantsEnabled(true)
                        .build()
                )
                .users(
                    user("plain").build(),
                    user("staffer").build(),
                    user("nobody").build(),
                    user("reader").build(),
                    user("manager").clientRoles("realm-management", "manage-realm").build()
                );
        }

        private static UserBuilder user(String name) {
            return UserBuilder.create(name)
                .enabled(true)
                .email(name + "@example.test")
                .firstName(name)
                .lastName("User")
                .password(PASSWORD)
                .requiredActions();
        }
    }

    private String userId(String name) {
        return realm.admin().users().search(name, true).get(0).getId();
    }

    private void grant(String user, String role) {
        realm
            .admin()
            .users()
            .get(userId(user))
            .roles()
            .clientLevel(addonClient().getId())
            .add(List.of(addonRole(role)));
    }

    private void setUp() throws IOException {
        assertEquals(
            200,
            putConfig(CONFIG, adminClient.tokenManager().getAccessTokenString(), "config?createClient=true")
        );
        grant("plain", "user-read");
        grant("staffer", "user-read");
        grant("staffer", "user-notice-staff");
        grant("reader", "admin-read");
    }

    private ClientRepresentation addonClient() {
        return realm.admin().clients().findByClientId(TemplateRoles.CLIENT_ID).stream().findFirst().orElseThrow();
    }

    private RoleRepresentation addonRole(String name) {
        return realm.admin().clients().get(addonClient().getId()).roles().get(name).toRepresentation();
    }

    private List<String> addonRoleNames() {
        return realm
            .admin()
            .clients()
            .get(addonClient().getId())
            .roles()
            .list()
            .stream()
            .map(RoleRepresentation::getName)
            .sorted()
            .toList();
    }

    private String token(String name) throws IOException {
        try (
            SimpleHttpResponse response = http
                .doPost(realm.getBaseUrl() + "/protocol/openid-connect/token")
                .param("grant_type", "password")
                .param("client_id", CLIENT_ID)
                .param("username", name)
                .param("password", PASSWORD)
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            return response.asJson().get("access_token").asText();
        }
    }

    private String adminUrl(String path) {
        return adminUrl(realm.getName(), path);
    }

    private String adminUrl(String realmName, String path) {
        String server = realm.getBaseUrl().substring(0, realm.getBaseUrl().indexOf("/realms/"));
        return server + "/admin/realms/" + realmName + "/template/" + path;
    }

    private int putConfig(String json) throws IOException {
        return putConfig(json, adminClient.tokenManager().getAccessTokenString());
    }

    private int putConfig(String json, String token) throws IOException {
        return putConfig(json, token, "config");
    }

    private int putConfig(String json, String token, String path) throws IOException {
        try (
            SimpleHttpResponse response = http
                .doPut(adminUrl(path))
                .json(new ObjectMapper().readTree(json))
                .auth(token)
                .asResponse()
        ) {
            return response.getStatus();
        }
    }

    private SimpleHttpResponse account(String name) throws IOException {
        return http
            .doGet(realm.getBaseUrl() + "/template")
            .auth(token(name))
            .asResponse();
    }

    private List<String> visibleNotices(String name) throws IOException {
        try (SimpleHttpResponse response = account(name)) {
            assertEquals(200, response.getStatus());
            List<String> ids = new ArrayList<>();
            for (JsonNode notice : response.asJson().get("notices")) {
                ids.add(notice.get("id").asText());
            }
            return ids;
        }
    }

    @Test
    void eachUserSeesTheNoticesTheirRolesAllow() throws IOException {
        setUp();

        assertEquals(List.of("everyone"), visibleNotices("plain"));
        assertEquals(List.of("everyone", "staff"), visibleNotices("staffer"));
    }

    @Test
    void aUserWithoutAUserRoleHasNoPage() throws IOException {
        setUp();

        try (SimpleHttpResponse response = account("nobody")) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void aRealmManagerChangesTheConfigButHasNoPage() throws IOException {
        setUp();

        assertEquals(200, putConfig(CONFIG, token("manager")));
        try (SimpleHttpResponse response = account("manager")) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void keepsARoleForEachRestrictedNotice() throws IOException {
        setUp();

        assertEquals(List.of("admin-read", "admin-write", "user-notice-staff", "user-read"), addonRoleNames());
        assertEquals(200, putConfig(CONFIG.replace(", \"restricted\": true", "")));
        assertEquals(List.of("admin-read", "admin-write", "user-read"), addonRoleNames());
        assertEquals(List.of("everyone", "staff"), visibleNotices("plain"));
    }

    @Test
    void aReaderSeesTheConfigButCannotChangeIt() throws IOException {
        setUp();
        String token = token("reader");

        try (SimpleHttpResponse response = http.doGet(adminUrl("config")).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());
        }
        try (SimpleHttpResponse response = http.doGet(adminUrl("roles")).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());
            JsonNode body = response.asJson();
            assertFalse(body.get("write").asBoolean());
            assertEquals("user-notice-staff", body.get("notices").get(0).get("role").asText());
            assertEquals(1, body.get("notices").get(0).get("users").asInt());
        }
        assertEquals(403, putConfig(CONFIG, token));
    }

    @Test
    void turningTheTemplateOffClosesThePage() throws IOException {
        setUp();

        assertEquals(200, putConfig(CONFIG.replace("\"enabled\": true", "\"enabled\": false")));
        try (SimpleHttpResponse response = account("plain")) {
            assertEquals(403, response.getStatus());
        }
        assertEquals("{\"enabled\":false}", realm.admin().toRepresentation().getAttributes().get(TemplateUtils.PAGE));
    }

    @Test
    void refusesABadConfig() throws IOException {
        assertEquals(400, putConfig("{\"version\": 1, \"notices\": [{\"id\": \"Bad Id\", \"text\": \"x\"}]}"));
        assertEquals(400, putConfig("{\"version\": 2}"));
    }

    @Test
    void needsAToken() throws IOException {
        try (SimpleHttpResponse response = http.doGet(realm.getBaseUrl() + "/template").asResponse()) {
            assertEquals(401, response.getStatus());
        }
    }

    private interface FreshRealmTest {
        void run(String name) throws IOException;
    }

    private void inFreshRealm(String name, FreshRealmTest test) throws IOException {
        RealmRepresentation representation = new RealmRepresentation();
        representation.setRealm(name);
        representation.setEnabled(true);
        adminClient.realms().create(representation);
        try {
            test.run(name);
        } finally {
            adminClient.realm(name).remove();
        }
    }

    private SimpleHttpResponse putFresh(String name, String path, String json) throws IOException {
        return http
            .doPut(adminUrl(name, path))
            .json(new ObjectMapper().readTree(json))
            .auth(adminClient.tokenManager().getAccessTokenString())
            .asResponse();
    }

    private String configAttribute(String name) {
        Map<String, String> attributes = adminClient.realm(name).toRepresentation().getAttributes();
        return attributes == null ? null : attributes.get(TemplateUtils.ATTRIBUTE);
    }

    private boolean hasAddonClient(String name) {
        return !adminClient.realm(name).clients().findByClientId(TemplateRoles.CLIENT_ID).isEmpty();
    }

    private List<String> addonRoleNames(String name) {
        ClientRepresentation client = adminClient
            .realm(name)
            .clients()
            .findByClientId(TemplateRoles.CLIENT_ID)
            .stream()
            .findFirst()
            .orElseThrow();
        return adminClient
            .realm(name)
            .clients()
            .get(client.getId())
            .roles()
            .list()
            .stream()
            .map(RoleRepresentation::getName)
            .sorted()
            .toList();
    }

    @Test
    void aNewRealmHasNoAddonClient() throws IOException {
        inFreshRealm("template-new", name -> assertFalse(hasAddonClient(name)));
    }

    @Test
    void enablingWithoutConfirmationIsRefusedAndStoresNothing() throws IOException {
        inFreshRealm("template-refused", name -> {
            try (SimpleHttpResponse response = putFresh(name, "config", CONFIG)) {
                assertEquals(409, response.getStatus());
                JsonNode body = response.asJson();
                assertEquals("client-missing", body.get("error").asText());
                assertEquals(TemplateRoles.CLIENT_ID, body.get("client").asText());
            }
            assertFalse(hasAddonClient(name));
            assertNull(configAttribute(name));
        });
    }

    @Test
    void aDisabledSaveWithoutTheClientJustSaves() throws IOException {
        inFreshRealm("template-disabled", name -> {
            try (SimpleHttpResponse response = putFresh(name, "config", CONFIG.replace("true,", "false,"))) {
                assertEquals(200, response.getStatus());
            }
            assertFalse(hasAddonClient(name));
            assertNotNull(configAttribute(name));
        });
    }

    @Test
    void enablingWithConfirmationCreatesTheClientAndItsRoles() throws IOException {
        inFreshRealm("template-created", name -> {
            try (SimpleHttpResponse response = putFresh(name, "config?createClient=true", CONFIG)) {
                assertEquals(200, response.getStatus());
                assertTrue(response.asJson().get("enabled").asBoolean());
            }
            assertEquals(List.of("admin-read", "admin-write", "user-notice-staff", "user-read"), addonRoleNames(name));
        });
    }

    @Test
    void disablingKeepsTheClient() throws IOException {
        inFreshRealm("template-kept", name -> {
            try (SimpleHttpResponse response = putFresh(name, "config?createClient=true", CONFIG)) {
                assertEquals(200, response.getStatus());
            }
            try (SimpleHttpResponse response = putFresh(name, "config", CONFIG.replace("true,", "false,"))) {
                assertEquals(200, response.getStatus());
            }
            assertTrue(hasAddonClient(name));
            assertEquals(List.of("admin-read", "admin-write", "user-notice-staff", "user-read"), addonRoleNames(name));
        });
    }
}
