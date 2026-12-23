package org.radicallyopensecurity.keycloak.account_dashboard;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.ws.rs.core.Response;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.http.simple.SimpleHttp;
import org.keycloak.http.simple.SimpleHttpResponse;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.GroupRepresentation;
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

@KeycloakIntegrationTest(config = AccountDashboardIntegrationTest.ServerConfig.class)
class AccountDashboardIntegrationTest {

    private static final String CLIENT_ID = "account-dashboard-test-client";
    private static final String PASSWORD = "test-password";

    @InjectRealm(config = TestRealm.class)
    ManagedRealm realm;

    @InjectRealm(ref = "fresh", config = FreshRealm.class)
    ManagedRealm fresh;

    @InjectRealm(ref = "switched", config = SwitchedRealm.class)
    ManagedRealm switched;

    @InjectSimpleHttp
    SimpleHttp http;

    @InjectAdminClient
    Keycloak adminClient;

    private static final String CONFIG = """
    {"version": 1, "enabled": true, "apps": [
        {"type": "custom", "id": "mail", "name": "Mail", "url": "https://mail.example.com", "restricted": true},
        {"type": "custom", "id": "docs", "name": "Docs", "url": "https://docs.example.com"},
        {"type": "client", "id": "board", "clientId": "board", "clientRoles": ["boss"]}
    ]}
    """;

    public static class ServerConfig implements KeycloakServerConfig {

        @Override
        public KeycloakServerConfigBuilder configure(KeycloakServerConfigBuilder config) {
            return config.dependencyCurrentProject();
        }
    }

    public static class FreshRealm implements RealmConfig {

        @Override
        public RealmBuilder configure(RealmBuilder realm) {
            return realm.name("account-dashboard-fresh");
        }
    }

    public static class SwitchedRealm implements RealmConfig {

        @Override
        public RealmBuilder configure(RealmBuilder realm) {
            return realm.name("account-dashboard-switched");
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
                .name("account-dashboard-test")
                .clients(
                    ClientBuilder.create(CLIENT_ID)
                        .publicClient(true)
                        .fullScopeEnabled(false)
                        .defaultClientScopes("basic", "roles", "kc-admin-api")
                        .directAccessGrantsEnabled(true)
                        .build(),
                    ClientBuilder.create("board").publicClient(true).baseUrl("https://board.example.com").build()
                )
                .clientRoles("board", "boss")
                .users(
                    user("plain").build(),
                    user("mailer").build(),
                    user("boss").clientRoles("board", "boss").build(),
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

    private void setUp() throws IOException {
        try (SimpleHttpResponse response = put(realm, "?createClient=true", CONFIG)) {
            assertEquals(200, response.getStatus());
        }

        String addon = addonClient().getId();

        for (String name : List.of("plain", "mailer", "boss")) {
            realm
                .admin()
                .users()
                .get(userId(name))
                .roles()
                .clientLevel(addon)
                .add(List.of(addonRole("user-read")));
        }
        realm
            .admin()
            .users()
            .get(userId("reader"))
            .roles()
            .clientLevel(addon)
            .add(List.of(addonRole("admin-read")));

        if (realm.admin().groups().groups("mail", 0, 1).isEmpty()) {
            GroupRepresentation mail = new GroupRepresentation();
            mail.setName("mail");

            try (Response response = realm.admin().groups().add(mail)) {
                assertEquals(201, response.getStatus());
            }

            String mailId = realm.admin().groups().groups("mail", 0, 1).get(0).getId();

            GroupRepresentation staff = new GroupRepresentation();
            staff.setName("staff");

            try (Response response = realm.admin().groups().group(mailId).subGroup(staff)) {
                assertEquals(201, response.getStatus());
            }

            String staffId = realm.admin().groups().group(mailId).getSubGroups(0, 10, true).get(0).getId();

            realm.admin().users().get(userId("mailer")).joinGroup(staffId);
        }

        String mailId = realm.admin().groups().groups("mail", 0, 1).get(0).getId();
        realm
            .admin()
            .groups()
            .group(mailId)
            .roles()
            .clientLevel(addon)
            .add(List.of(addonRole("user-app-mail-read")));
    }

    private ClientRepresentation addonClient() {
        return realm
            .admin()
            .clients()
            .findByClientId(AccountDashboardRoles.CLIENT_ID)
            .stream()
            .findFirst()
            .orElseThrow();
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

    private String configUrl() {
        return realm.getBaseUrl().replace("/realms/", "/admin/realms/") + "/account-dashboard/config";
    }

    private int putConfig(String json) throws IOException {
        return putConfig(json, adminClient.tokenManager().getAccessTokenString());
    }

    private static String configUrl(ManagedRealm in) {
        return in.getBaseUrl().replace("/realms/", "/admin/realms/") + "/account-dashboard/config";
    }

    private SimpleHttpResponse put(ManagedRealm in, String query, String json) throws IOException {
        return http
            .doPut(configUrl(in) + query)
            .json(new ObjectMapper().readTree(json))
            .auth(adminClient.tokenManager().getAccessTokenString())
            .asResponse();
    }

    private static boolean hasAddonClient(ManagedRealm in) {
        return !in.admin().clients().findByClientId(AccountDashboardRoles.CLIENT_ID).isEmpty();
    }

    private int putConfig(String json, String token) throws IOException {
        try (
            SimpleHttpResponse response = http
                .doPut(configUrl())
                .json(new ObjectMapper().readTree(json))
                .auth(token)
                .asResponse()
        ) {
            return response.getStatus();
        }
    }

    private List<String> visibleApps(String name) throws IOException {
        String token = token(name);

        try (
            SimpleHttpResponse response = http
                .doGet(realm.getBaseUrl() + "/account-dashboard")
                .auth(token)
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            List<String> ids = new ArrayList<>();

            for (JsonNode app : response.asJson().get("apps")) {
                ids.add(app.get("id").asText());
            }

            return ids;
        }
    }

    @Test
    void eachUserSeesTheAppsTheirRolesAllow() throws IOException {
        setUp();

        assertEquals(List.of("docs"), visibleApps("plain"));
        assertEquals(List.of("mail", "docs"), visibleApps("mailer"));
        assertEquals(List.of("docs", "board"), visibleApps("boss"));
        assertEquals(List.of(), visibleApps("nobody"));
    }

    @Test
    void aRealmManagerSeesNoAppWithoutARole() throws IOException {
        setUp();

        assertEquals(200, putConfig(CONFIG, token("manager")));
        assertEquals(List.of(), visibleApps("manager"));
    }

    @Test
    void keepsARoleForEachRestrictedApp() throws IOException {
        setUp();

        assertEquals(List.of("admin-read", "admin-write", "user-app-mail-read", "user-read"), addonRoleNames());

        assertEquals(200, putConfig(CONFIG.replace(", \"restricted\": true", "")));

        assertEquals(List.of("admin-read", "admin-write", "user-read"), addonRoleNames());
        assertEquals(List.of("mail", "docs"), visibleApps("plain"));
    }

    @Test
    void aReaderSeesTheConfigButCannotChangeIt() throws IOException {
        setUp();
        String token = token("reader");

        try (SimpleHttpResponse response = http.doGet(configUrl()).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());
        }

        String rolesUrl = configUrl().replace("/config", "/roles");

        try (SimpleHttpResponse response = http.doGet(rolesUrl).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();
            assertFalse(body.get("write").asBoolean());
            assertEquals("user-app-mail-read", body.get("apps").get(0).get("role").asText());
            assertEquals(1, body.get("apps").get(0).get("groups").asInt());
        }

        assertEquals(403, putConfig(CONFIG, token));
    }

    @Test
    void needsAToken() throws IOException {
        try (SimpleHttpResponse response = http.doGet(realm.getBaseUrl() + "/account-dashboard").asResponse()) {
            assertEquals(401, response.getStatus());
        }
    }

    @Test
    void storesTheConfigOnTheRealm() throws IOException {
        setUp();

        try (
            SimpleHttpResponse response = http
                .doGet(configUrl())
                .auth(adminClient.tokenManager().getAccessTokenString())
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            JsonNode config = response.asJson();

            assertEquals(1, config.get("version").asInt());
            assertEquals("mail", config.get("apps").get(0).get("id").asText());
        }

        assertTrue(
            realm.admin().toRepresentation().getAttributes().get("account-dashboard.config").contains("\"docs\"")
        );
    }

    @Test
    void listsTheAppsOutsideACategoryFirstAndEachWithItsCategory() throws IOException {
        setUp();
        assertEquals(
            200,
            putConfig(
                """
                {"version": 1, "enabled": true, "apps": [
                    {"type": "category", "name": "Tools", "apps": [
                        {"type": "custom", "id": "tools", "name": "Tools", "url": "https://tools.example.com"}
                    ]},
                    {"type": "custom", "id": "docs", "name": "Docs", "url": "https://docs.example.com"}
                ]}
                """
            )
        );

        try (
            SimpleHttpResponse response = http
                .doGet(realm.getBaseUrl() + "/account-dashboard")
                .auth(token("plain"))
                .asResponse()
        ) {
            JsonNode body = response.asJson();

            assertEquals("docs", body.get("apps").get(0).get("id").asText());
            assertFalse(body.get("apps").get(0).has("category"));
            assertEquals("tools", body.get("apps").get(1).get("id").asText());
            assertEquals("Tools", body.get("apps").get(1).get("category").asText());
            assertTrue(body.get("settings").get("showName").asBoolean());
        }
    }

    @Test
    void rejectsAConfigItCannotShow() throws IOException {
        assertEquals(
            400,
            putConfig(
                """
                {"apps": [{"type": "custom", "id": "mail", "name": "Mail", "url": "http://mail.example.com"}]}
                """
            )
        );
        assertEquals(
            400,
            putConfig(
                """
                {"version": 2, "apps": []}
                """
            )
        );
    }

    @Test
    void keepsTheConfigFromUsers() throws IOException {
        try (SimpleHttpResponse response = http.doGet(configUrl()).auth(token("plain")).asResponse()) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void aNewRealmHasNoClientAndRefusesAnUnconfirmedEnable() throws IOException {
        assertFalse(hasAddonClient(fresh));

        try (SimpleHttpResponse response = put(fresh, "", CONFIG)) {
            assertEquals(409, response.getStatus());
            JsonNode body = response.asJson();
            assertEquals("client-missing", body.get("error").asText());
            assertEquals(AccountDashboardRoles.CLIENT_ID, body.get("client").asText());
        }

        assertFalse(hasAddonClient(fresh));
        assertNull(fresh.admin().toRepresentation().getAttributes().get("account-dashboard.config"));

        try (SimpleHttpResponse response = put(fresh, "", CONFIG.replace("\"enabled\": true", "\"enabled\": false"))) {
            assertEquals(200, response.getStatus());
        }

        assertFalse(hasAddonClient(fresh));
    }

    @Test
    void aConfirmedEnableCreatesTheClientAndADisableKeepsIt() throws IOException {
        try (SimpleHttpResponse response = put(switched, "?createClient=true", CONFIG)) {
            assertEquals(200, response.getStatus());
            assertTrue(response.asJson().get("enabled").asBoolean());
        }

        ClientRepresentation client = switched.admin().clients().findByClientId(AccountDashboardRoles.CLIENT_ID).get(0);
        assertEquals(
            List.of("admin-read", "admin-write", "user-app-mail-read", "user-read"),
            switched
                .admin()
                .clients()
                .get(client.getId())
                .roles()
                .list()
                .stream()
                .map(RoleRepresentation::getName)
                .sorted()
                .toList()
        );

        try (
            SimpleHttpResponse response = put(switched, "", CONFIG.replace("\"enabled\": true", "\"enabled\": false"))
        ) {
            assertEquals(200, response.getStatus());
        }

        assertTrue(hasAddonClient(switched));

        try (SimpleHttpResponse response = put(switched, "", CONFIG)) {
            assertEquals(200, response.getStatus());
        }
    }

    private static final String GROUPED = """
    {"version": 1, "enabled": true, "apps": [
        {"type": "custom", "id": "docs", "name": "Docs", "url": "https://docs.example.com"},
        {"type": "category", "id": "work", "name": "Work", "restricted": true, "apps": [
            {"type": "custom", "id": "wiki", "name": "Wiki", "url": "https://wiki.example.com"},
            {"type": "custom", "id": "mail", "name": "Mail", "url": "https://mail.example.com", "restricted": true}
        ]}
    ]}
    """;

    private String groupId(String path) {
        return realm.admin().getGroupByPath(path).getId();
    }

    private List<String> previewIds(String query) throws IOException {
        String url = configUrl().replace("/config", "/preview") + query;

        try (
            SimpleHttpResponse response = http
                .doGet(url)
                .auth(adminClient.tokenManager().getAccessTokenString())
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            List<String> ids = new ArrayList<>();

            for (JsonNode app : response.asJson()) {
                ids.add(app.get("id").asText());
            }

            return ids;
        }
    }

    @Test
    void aRestrictedGroupShowsItsOpenAppsOnlyWithTheGroupRole() throws IOException {
        setUp();
        assertEquals(200, putConfig(GROUPED));

        assertTrue(addonRoleNames().contains("user-group-work-read"));
        assertEquals(List.of("docs"), visibleApps("plain"));
        assertEquals(List.of("docs", "mail"), visibleApps("mailer"));

        realm
            .admin()
            .users()
            .get(userId("boss"))
            .roles()
            .clientLevel(addonClient().getId())
            .add(List.of(addonRole("user-group-work-read")));

        assertEquals(List.of("docs", "wiki"), visibleApps("boss"));
    }

    @Test
    void keepsTheGroupRoleWithTheGroupId() throws IOException {
        setUp();
        assertEquals(200, putConfig(GROUPED));
        assertTrue(addonRoleNames().contains("user-group-work-read"));

        assertEquals(200, putConfig(GROUPED.replace("\"id\": \"work\"", "\"id\": \"office\"")));
        assertTrue(addonRoleNames().contains("user-group-office-read"));
        assertFalse(addonRoleNames().contains("user-group-work-read"));

        assertEquals(200, putConfig(CONFIG));
        assertTrue(
            addonRoleNames()
                .stream()
                .noneMatch(name -> name.startsWith("user-group-"))
        );
    }

    @Test
    void refusesARestrictedGroupWithoutAnId() throws IOException {
        setUp();

        assertEquals(400, putConfig(GROUPED.replace("\"id\": \"work\", ", "")));
    }

    @Test
    void previewsTheDashboardForAGroupWithItsParents() throws IOException {
        setUp();
        assertEquals(200, putConfig(GROUPED));

        assertEquals(List.of("docs", "wiki", "mail"), previewIds(""));
        assertEquals(List.of("mail"), previewIds("?group=" + groupId("/mail")));
        assertEquals(List.of("mail"), previewIds("?group=" + groupId("/mail/staff")));

        String url = configUrl().replace("/config", "/preview") + "?group=missing";
        try (
            SimpleHttpResponse response = http
                .doGet(url)
                .auth(adminClient.tokenManager().getAccessTokenString())
                .asResponse()
        ) {
            assertEquals(404, response.getStatus());
        }

        try (
            SimpleHttpResponse response = http
                .doGet(configUrl().replace("/config", "/preview"))
                .auth(token("reader"))
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
        }
    }
}
