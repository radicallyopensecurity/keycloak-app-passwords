package org.radicallyopensecurity.keycloak.app_passwords;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.http.simple.SimpleHttp;
import org.keycloak.http.simple.SimpleHttpResponse;
import org.keycloak.representations.idm.AdminEventRepresentation;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.GroupRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.ScopeMappingRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.keycloak.representations.userprofile.config.UPAttribute;
import org.keycloak.representations.userprofile.config.UPAttributePermissions;
import org.keycloak.representations.userprofile.config.UPConfig;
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

@KeycloakIntegrationTest(config = AppPasswordIntegrationTest.ServerConfig.class)
class AppPasswordIntegrationTest {

    private static final String CLIENT_ID = "console-addons";

    private static final String ALLOWED_USER = "allowed-user";
    private static final String DENIED_USER = "denied-user";
    private static final String READER = "reader";
    private static final String MANAGER = "manager";
    private static final String USER_PASSWORD = "test-password";

    private static final String ALLOWED_GROUP = "staff";
    private static final String SMS_GROUP = "sms";
    private static final String MAIL_ROLE = "custom-email";
    private static final String SMS_ROLE = "custom-sms";

    private static final String ATTRIBUTE_NAME = "emailPassword";
    private static final String CREATED_ATTRIBUTE = "emailPasswordCreated";

    private static final String ALLOWED_ORIGIN = "https://app.example.test";
    private static final String DENIED_ORIGIN = "https://evil.example.test";

    @InjectRealm(config = TestRealm.class)
    ManagedRealm realm;

    @InjectRealm(ref = "fresh")
    ManagedRealm fresh;

    @InjectSimpleHttp
    SimpleHttp http;

    @InjectAdminClient
    Keycloak adminClient;

    private static final Map<String, Object> CONFIG = Map.of(
        "version",
        1,
        "enabled",
        true,
        "passwords",
        List.of(
            Map.of("password", ATTRIBUTE_NAME, "created", CREATED_ATTRIBUTE),
            Map.of("password", "smsPassword", "created", "smsPasswordCreated", "length", 20)
        )
    );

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
                .name("app-password-test")
                .eventsEnabled(true)
                .enabledEventTypes("UPDATE_PROFILE")
                .adminEventsEnabled(true)
                .adminEventsDetailsEnabled(true)
                .groups(ALLOWED_GROUP, SMS_GROUP)
                .users(
                    UserBuilder.create(ALLOWED_USER)
                        .enabled(true)
                        .email("allowed@example.test")
                        .firstName("Allowed")
                        .lastName("User")
                        .password(USER_PASSWORD)
                        .requiredActions()
                        .build(),

                    UserBuilder.create(DENIED_USER)
                        .enabled(true)
                        .email("denied@example.test")
                        .firstName("Denied")
                        .lastName("User")
                        .password(USER_PASSWORD)
                        .realmRoles("default-roles-app-password-test")
                        .requiredActions()
                        .build(),

                    UserBuilder.create(READER)
                        .enabled(true)
                        .email("reader@example.test")
                        .firstName("Reader")
                        .lastName("User")
                        .password(USER_PASSWORD)
                        .requiredActions()
                        .build(),

                    UserBuilder.create(MANAGER)
                        .enabled(true)
                        .email("manager@example.test")
                        .firstName("Manager")
                        .lastName("User")
                        .password(USER_PASSWORD)
                        .clientRoles("realm-management", "manage-realm")
                        .requiredActions()
                        .build()
                )
                .clients(
                    ClientBuilder.create(CLIENT_ID)
                        .publicClient(true)
                        .fullScopeEnabled(false)
                        .defaultClientScopes("basic", "roles", "kc-admin-api")
                        .directAccessGrantsEnabled(true)
                        .build()
                );
        }
    }

    private void configureUserProfile() {
        UPConfig config = realm.admin().users().userProfile().getConfiguration();

        List<UPAttribute> attributes = new ArrayList<>(config.getAttributes());

        addManagedAttribute(attributes, "mailPassword");
        addManagedAttribute(attributes, ATTRIBUTE_NAME);
        addManagedAttribute(attributes, CREATED_ATTRIBUTE);
        addManagedAttribute(attributes, "smsPassword");
        addManagedAttribute(attributes, "smsPasswordCreated");

        config.setAttributes(attributes);

        realm.admin().users().userProfile().update(config);
    }

    private void addManagedAttribute(List<UPAttribute> attributes, String name) {
        boolean exists = attributes.stream().anyMatch(attribute -> name.equals(attribute.getName()));

        if (exists) {
            return;
        }

        UPAttribute attribute = new UPAttribute();
        attribute.setName(name);

        UPAttributePermissions permissions = new UPAttributePermissions();
        permissions.setView(Set.of("admin"));
        permissions.setEdit(Set.of("admin"));

        attribute.setPermissions(permissions);
        attributes.add(attribute);
    }

    private String generate(String token) throws IOException {
        try (
            SimpleHttpResponse response = http
                .doPost(endpoint())
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME))
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();

            assertNotNull(body.get("password"));

            return body.get("password").asText();
        }
    }

    private String obtainToken(String username) throws IOException {
        String tokenUrl = realm.getBaseUrl() + "/protocol/openid-connect/token";

        try (
            SimpleHttpResponse response = http
                .doPost(tokenUrl)
                .param("grant_type", "password")
                .param("client_id", CLIENT_ID)
                .param("username", username)
                .param("password", USER_PASSWORD)
                .asResponse()
        ) {
            assertEquals(200, response.getStatus(), () -> "Token request failed for " + username);

            JsonNode json = response.asJson();

            assertNotNull(json.get("access_token"));

            return json.get("access_token").asText();
        }
    }

    private void configureClientOrigins() {
        ClientRepresentation client = realm
            .admin()
            .clients()
            .findByClientId(CLIENT_ID)
            .stream()
            .findFirst()
            .orElseThrow();

        client.setWebOrigins(List.of(ALLOWED_ORIGIN));

        realm.admin().clients().get(client.getId()).update(client);
    }

    private void configureGroupMembership() {
        GroupRepresentation group = group(ALLOWED_GROUP);

        UserRepresentation allowed = findUser(ALLOWED_USER);
        UserRepresentation denied = findUser(DENIED_USER);

        realm.admin().users().get(allowed.getId()).joinGroup(group.getId());

        realm.admin().users().get(denied.getId()).leaveGroup(group.getId());
    }

    private void configureRoles() {
        String client = addonClient().getId();

        realm
            .admin()
            .groups()
            .group(group(ALLOWED_GROUP).getId())
            .roles()
            .clientLevel(client)
            .add(List.of(grantRole(MAIL_ROLE, ATTRIBUTE_NAME)));
        realm
            .admin()
            .groups()
            .group(group(SMS_GROUP).getId())
            .roles()
            .clientLevel(client)
            .add(List.of(grantRole(SMS_ROLE, "smsPassword")));
        realm
            .admin()
            .users()
            .get(findUser(READER).getId())
            .roles()
            .clientLevel(client)
            .add(List.of(addonRole(AppPasswordRoles.ADMIN_READ)));
    }

    private GroupRepresentation group(String name) {
        return realm
            .admin()
            .groups()
            .groups()
            .stream()
            .filter(g -> name.equals(g.getName()))
            .findFirst()
            .orElseThrow();
    }

    private ClientRepresentation addonClient() {
        return realm.admin().clients().findByClientId(AppPasswordRoles.CLIENT_ID).stream().findFirst().orElseThrow();
    }

    private RoleRepresentation addonRole(String name) {
        return realm.admin().clients().get(addonClient().getId()).roles().get(name).toRepresentation();
    }

    private RoleRepresentation grantRole(String name, String password) {
        var roles = realm.admin().clients().get(addonClient().getId()).roles();
        if (
            roles
                .list()
                .stream()
                .noneMatch(role -> name.equals(role.getName()))
        ) {
            roles.create(new RoleRepresentation(name, null, false));
        }
        RoleRepresentation role = roles.get(name).toRepresentation();
        role.setAttributes(Map.of(AppPasswordGrants.PREFIX + AppPasswordGrants.KIND, List.of(password)));
        roles.get(name).update(role);
        return roles.get(name).toRepresentation();
    }

    private List<String> grants(String name) {
        Map<String, List<String>> attributes = addonRole(name).getAttributes();
        return attributes == null
            ? List.of()
            : attributes.getOrDefault(AppPasswordGrants.PREFIX + AppPasswordGrants.KIND, List.of());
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

    private String adminEndpoint(String path) {
        return realm.getBaseUrl().replace("/realms/", "/admin/realms/") + "/app-password" + path;
    }

    private void clearAppPasswordAttributes() {
        clearAppPasswordAttributes(ALLOWED_USER);
        clearAppPasswordAttributes(DENIED_USER);
    }

    private void clearAppPasswordAttributes(String username) {
        UserRepresentation representation = findUser(username);

        Map<String, List<String>> attributes =
            representation.getAttributes() == null ? new HashMap<>() : new HashMap<>(representation.getAttributes());

        attributes.remove(ATTRIBUTE_NAME);
        attributes.remove(CREATED_ATTRIBUTE);

        representation.setAttributes(attributes);

        realm.admin().users().get(representation.getId()).update(representation);
    }

    private UserRepresentation allowedUser() {
        return findUser(ALLOWED_USER);
    }

    private UserRepresentation findUser(String username) {
        UserRepresentation user = realm
            .admin()
            .users()
            .searchByUsername(username, true)
            .stream()
            .findFirst()
            .orElseThrow();

        return realm.admin().users().get(user.getId()).toRepresentation();
    }

    private String passwordHash() {
        UserRepresentation user = allowedUser();

        if (user.getAttributes() == null) {
            return null;
        }

        List<String> values = user.getAttributes().get(ATTRIBUTE_NAME);

        return values == null || values.isEmpty() ? null : values.getFirst();
    }

    private String createdTimestamp() {
        UserRepresentation user = allowedUser();

        if (user.getAttributes() == null) {
            return null;
        }

        List<String> values = user.getAttributes().get(CREATED_ATTRIBUTE);

        return values == null || values.isEmpty() ? null : values.getFirst();
    }

    private String endpoint() {
        return realm.getBaseUrl() + "/app-password";
    }

    private String configEndpoint() {
        return realm.getBaseUrl().replace("/realms/", "/admin/realms/") + "/app-password/config";
    }

    private int putConfig(Object config) throws IOException {
        return putConfig(realm, config, false);
    }

    private int putConfig(ManagedRealm in, Object config, boolean createClient) throws IOException {
        String url =
            in.getBaseUrl().replace("/realms/", "/admin/realms/") +
            "/app-password/config" +
            (createClient ? "?createClient=true" : "");
        try (
            SimpleHttpResponse response = http
                .doPut(url)
                .auth(adminClient.tokenManager().getAccessTokenString())
                .json(config)
                .asResponse()
        ) {
            return response.getStatus();
        }
    }

    private List<String> listNames(String token) throws IOException {
        try (SimpleHttpResponse response = http.doGet(endpoint()).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());
            List<String> names = new ArrayList<>();
            for (JsonNode item : response.asJson()) {
                names.add(item.get("name").asText());
            }
            return names;
        }
    }

    private String endpoint(String path) {
        return endpoint() + path;
    }

    private HttpResponse<String> delete(String token, String name) throws Exception {
        String body = """
        {"name":"%s"}
        """.formatted(name);

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(endpoint()))
            .header("Authorization", "Bearer " + token)
            .header("Content-Type", "application/json")
            .method("DELETE", HttpRequest.BodyPublishers.ofString(body))
            .build();

        try (HttpClient client = HttpClient.newHttpClient()) {
            return client.send(request, HttpResponse.BodyHandlers.ofString());
        }
    }

    private ClientRepresentation addonClient(ManagedRealm in) {
        return in.admin().clients().findByClientId(AppPasswordRoles.CLIENT_ID).stream().findFirst().orElse(null);
    }

    private JsonNode storedConfig(ManagedRealm in) throws IOException {
        try (
            SimpleHttpResponse response = http
                .doGet(in.getBaseUrl().replace("/realms/", "/admin/realms/") + "/app-password/config")
                .auth(adminClient.tokenManager().getAccessTokenString())
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            return response.asJson();
        }
    }

    @BeforeEach
    void setup() throws IOException {
        assertEquals(200, putConfig(realm, CONFIG, true));
        configureClientOrigins();
        configureGroupMembership();
        configureRoles();
        configureUserProfile();
        clearAppPasswordAttributes();
    }

    @Test
    void aNewRealmStartsOffAndGetsItsClientOnlyAfterConfirming() throws Exception {
        assertNull(addonClient(fresh));
        assertFalse(storedConfig(fresh).get("enabled").asBoolean());

        Map<String, Object> off = new HashMap<>(CONFIG);
        off.put("enabled", false);
        assertEquals(200, putConfig(fresh, off, false));
        assertNull(addonClient(fresh));

        try (
            SimpleHttpResponse response = http
                .doPut(fresh.getBaseUrl().replace("/realms/", "/admin/realms/") + "/app-password/config")
                .auth(adminClient.tokenManager().getAccessTokenString())
                .json(CONFIG)
                .asResponse()
        ) {
            assertEquals(409, response.getStatus());
            assertEquals("client-missing", response.asJson().get("error").asText());
            assertEquals(AppPasswordRoles.CLIENT_ID, response.asJson().get("client").asText());
        }
        assertFalse(storedConfig(fresh).get("enabled").asBoolean());
        assertNull(addonClient(fresh));

        assertEquals(200, putConfig(fresh, CONFIG, true));
        assertTrue(storedConfig(fresh).get("enabled").asBoolean());

        ClientRepresentation client = addonClient(fresh);
        assertNotNull(client);
        assertEquals(
            List.of(AppPasswordRoles.ADMIN_READ, AppPasswordRoles.ADMIN_WRITE),
            fresh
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

        assertEquals(200, putConfig(fresh, off, false));
        assertNotNull(addonClient(fresh));
    }

    @Test
    void disablingKeepsTheClientAndEnablingAgainNeedsNoConfirmation() throws Exception {
        Map<String, Object> off = new HashMap<>(CONFIG);
        off.put("enabled", false);

        assertEquals(200, putConfig(off));
        assertNotNull(addonClient(realm));
        assertEquals(200, putConfig(CONFIG));
    }

    @Test
    void enablingAfterTheClientWasDeletedAsksAgain() throws Exception {
        realm.admin().clients().get(addonClient().getId()).remove();

        assertEquals(409, putConfig(CONFIG));
        assertNull(addonClient(realm));

        try (
            SimpleHttpResponse response = http
                .doGet(adminEndpoint("/roles"))
                .auth(adminClient.tokenManager().getAccessTokenString())
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            assertFalse(response.asJson().get("client").asBoolean());
            assertEquals(0, response.asJson().get("passwords").get(0).get("roles").size());
        }
    }

    @Test
    void savingTheConfigDropsTheGrantsOfARemovedPassword() throws Exception {
        assertEquals(
            List.of(AppPasswordRoles.ADMIN_READ, AppPasswordRoles.ADMIN_WRITE, MAIL_ROLE, SMS_ROLE),
            addonRoleNames()
        );

        Map<String, Object> mailOnly = Map.of(
            "version",
            1,
            "passwords",
            List.of(Map.of("password", ATTRIBUTE_NAME, "created", CREATED_ATTRIBUTE))
        );
        assertEquals(200, putConfig(mailOnly));

        assertEquals(List.of(ATTRIBUTE_NAME), grants(MAIL_ROLE));
        assertEquals(List.of(), grants(SMS_ROLE));
        assertFalse(
            realm
                .admin()
                .clients()
                .get(addonClient().getId())
                .toRepresentation()
                .getAttributes()
                .get(AppPasswordGrants.ATTRIBUTE)
                .contains("smsPassword")
        );
    }

    @Test
    void renamingAPasswordMovesItsGrantsAndCopiesTheValues() throws Exception {
        String token = obtainToken(ALLOWED_USER);
        String password = generate(token);
        String hash = passwordHash();

        Map<String, Object> renamed = Map.of(
            "version",
            1,
            "passwords",
            List.of(
                Map.of("password", "mailPassword", "created", CREATED_ATTRIBUTE, "renamedFrom", ATTRIBUTE_NAME),
                Map.of("password", "smsPassword", "created", "smsPasswordCreated", "length", 20)
            )
        );
        try {
            assertEquals(200, putConfig(renamed));

            assertEquals(List.of("mailPassword"), grants(MAIL_ROLE));

            Map<String, List<String>> attributes = allowedUser().getAttributes();
            assertEquals(List.of(hash), attributes.get("mailPassword"));
            assertEquals(List.of(hash), attributes.get(ATTRIBUTE_NAME));
        } finally {
            UserRepresentation user = allowedUser();
            Map<String, List<String>> attributes = new HashMap<>(user.getAttributes());
            attributes.remove("mailPassword");
            user.setAttributes(attributes);
            realm.admin().users().get(user.getId()).update(user);

            Map<String, Object> back = new HashMap<>(renamed);
            back.put(
                "passwords",
                List.of(
                    Map.of("password", ATTRIBUTE_NAME, "created", CREATED_ATTRIBUTE, "renamedFrom", "mailPassword"),
                    Map.of("password", "smsPassword", "created", "smsPasswordCreated", "length", 20)
                )
            );
            assertEquals(200, putConfig(back));
        }
        assertTrue(password.length() > 0);
    }

    @Test
    void listsTheRolesThatGrantEachPassword() throws Exception {
        try (
            SimpleHttpResponse response = http
                .doGet(adminEndpoint("/roles"))
                .auth(adminClient.tokenManager().getAccessTokenString())
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();
            assertTrue(body.get("write").asBoolean());

            JsonNode mail = body.get("passwords").get(0);
            assertEquals(MAIL_ROLE, mail.get("roles").get(0).asText());
            assertEquals(1, mail.get("roles").size());
        }
    }

    @Test
    void aReaderSeesTheConfigButCannotChangeIt() throws Exception {
        String token = obtainToken(READER);

        try (SimpleHttpResponse response = http.doGet(configEndpoint()).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());
        }

        try (SimpleHttpResponse response = http.doPut(configEndpoint()).auth(token).json(CONFIG).asResponse()) {
            assertEquals(403, response.getStatus());
        }

        try (SimpleHttpResponse response = http.doGet(adminEndpoint("/roles")).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());
            assertFalse(response.asJson().get("write").asBoolean());
        }
    }

    @Test
    void aRealmManagerChangesTheConfigButHasNoPasswordOfTheirOwn() throws Exception {
        String token = obtainToken(MANAGER);

        try (SimpleHttpResponse response = http.doPut(configEndpoint()).auth(token).json(CONFIG).asResponse()) {
            assertEquals(200, response.getStatus());
        }

        try (SimpleHttpResponse response = http.doGet(endpoint("/enabled")).auth(token).asResponse()) {
            assertFalse(response.asJson().get("enabled").asBoolean());
        }
    }

    @Test
    void aUserWithoutAdminRolesCannotReadTheConfig() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (SimpleHttpResponse response = http.doGet(configEndpoint()).auth(token).asResponse()) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void unauthenticatedRequestReturns401() throws Exception {
        try (SimpleHttpResponse response = http.doGet(endpoint()).asResponse()) {
            assertEquals(401, response.getStatus());
        }
    }

    @Test
    void invalidBearerTokenReturns401() throws Exception {
        try (SimpleHttpResponse response = http.doGet(endpoint()).auth("not-a-valid-token").asResponse()) {
            assertEquals(401, response.getStatus());
        }
    }

    @Test
    void userWithoutThePasswordsRoleReturns403() throws Exception {
        String token = obtainToken(DENIED_USER);

        try (SimpleHttpResponse response = http.doGet(endpoint()).auth(token).asResponse()) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void enabledReturnsTrueForAllowedUser() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (SimpleHttpResponse response = http.doGet(endpoint("/enabled")).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();

            assertTrue(body.get("enabled").asBoolean());
        }
    }

    @Test
    void enabledReturnsFalseForDeniedUser() throws Exception {
        String token = obtainToken(DENIED_USER);

        try (SimpleHttpResponse response = http.doGet(endpoint("/enabled")).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();

            assertFalse(body.get("enabled").asBoolean());
        }
    }

    @Test
    void generationRecordsTheCallingClient() throws Exception {
        realm.admin().clearEvents();
        generate(obtainToken(ALLOWED_USER));
        var events = realm
            .admin()
            .getEvents()
            .stream()
            .filter(
                event ->
                    event.getDetails() != null && "app-password-generate".equals(event.getDetails().get("operation"))
            )
            .toList();
        assertEquals(1, events.size());
        assertEquals(CLIENT_ID, events.getFirst().getClientId());
        assertEquals(allowedUser().getId(), events.getFirst().getUserId());
    }

    @Test
    void generateCreatesPasswordAndAttributes() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        JsonNode body;

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint())
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME))
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            assertTrue(response.getFirstHeader("Cache-Control").contains("no-store"));
            body = response.asJson();
        }

        assertNotNull(body);

        UserRepresentation user = allowedUser();

        Map<String, List<String>> attributes = user.getAttributes();

        assertNotNull(attributes);
        assertTrue(attributes.containsKey(ATTRIBUTE_NAME));
        assertTrue(attributes.containsKey(CREATED_ATTRIBUTE));

        String storedHash = attributes.get(ATTRIBUTE_NAME).getFirst();
        String created = attributes.get(CREATED_ATTRIBUTE).getFirst();

        assertNotNull(storedHash);
        assertFalse(storedHash.isBlank());

        assertNotNull(created);
        assertFalse(created.isBlank());

        String plainText = body.get("password").asText();

        assertNotNull(plainText);
        assertEquals(AppPasswordUtils.DEFAULT_LENGTH, plainText.length());
        assertNotEquals(plainText, storedHash);
    }

    @Test
    void regenerateReplacesExistingPassword() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        String firstPassword = generate(token);
        String firstHash = passwordHash();

        String secondPassword = generate(token);
        String secondHash = passwordHash();

        assertNotEquals(firstPassword, secondPassword);
        assertNotEquals(firstHash, secondHash);
    }

    @Test
    void generateUnknownAttributeReturns404() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint())
                .auth(token)
                .json(Map.of("name", "does-not-exist"))
                .asResponse()
        ) {
            assertEquals(404, response.getStatus());
        }
    }

    @Test
    void generateBlankAttributeReturns400() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (SimpleHttpResponse response = http.doPost(endpoint()).auth(token).json(Map.of("name", "")).asResponse()) {
            assertEquals(400, response.getStatus());
        }
    }

    @Test
    void generateMissingAttributeReturns400() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (SimpleHttpResponse response = http.doPost(endpoint()).auth(token).json(Map.of()).asResponse()) {
            assertEquals(400, response.getStatus());
        }
    }

    @Test
    void checkCorrectPasswordReturnsTrue() throws Exception {
        String token = obtainToken(ALLOWED_USER);
        String password = generate(token);

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint("/check"))
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME, "password", password))
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();

            assertTrue(body.get("success").asBoolean());
        }
    }

    @Test
    void checkWrongPasswordReturnsFalse() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        generate(token);

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint("/check"))
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME, "password", "definitely-wrong"))
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();

            assertFalse(body.get("success").asBoolean());
        }
    }

    @Test
    void checkWithoutGeneratedPasswordReturnsFalse() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint("/check"))
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME, "password", "anything"))
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();

            assertFalse(body.get("success").asBoolean());
        }
    }

    @Test
    void checkUnknownAttributeReturns404() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint("/check"))
                .auth(token)
                .json(Map.of("name", "does-not-exist", "password", "anything"))
                .asResponse()
        ) {
            assertEquals(404, response.getStatus());
        }
    }

    @Test
    void checkDeniedUserReturns403() throws Exception {
        String token = obtainToken(DENIED_USER);

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint("/check"))
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME, "password", "anything"))
                .asResponse()
        ) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void listReturnsConfiguredPasswordMetadata() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        generate(token);

        try (SimpleHttpResponse response = http.doGet(endpoint()).auth(token).asResponse()) {
            assertEquals(200, response.getStatus());

            JsonNode body = response.asJson();

            assertTrue(body.isArray());
            assertFalse(body.isEmpty());

            JsonNode entry = body.get(0);

            assertEquals(ATTRIBUTE_NAME, entry.get("name").asText());
            assertFalse(entry.get("created").isNull());
            assertFalse(entry.get("created").asText().isBlank());
        }
    }

    @Test
    void switchedOffRefusesChangesAndFailsChecks() throws Exception {
        String token = obtainToken(ALLOWED_USER);
        String password = generate(token);

        Map<String, Object> off = new HashMap<>(CONFIG);
        off.put("enabled", false);
        assertEquals(200, putConfig(off));

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint())
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME))
                .asResponse()
        ) {
            assertEquals(403, response.getStatus());
        }

        assertEquals(403, delete(token, ATTRIBUTE_NAME).statusCode());
        assertFalse(checkPassword(token, password));

        try (SimpleHttpResponse response = http.doGet(endpoint("/enabled")).auth(token).asResponse()) {
            assertFalse(response.asJson().get("enabled").asBoolean());
        }

        assertEquals(List.of(ATTRIBUTE_NAME), listNames(token));
        assertNotNull(passwordHash());

        assertEquals(200, putConfig(CONFIG));
        assertTrue(checkPassword(token, password));
    }

    private boolean checkPassword(String token, String password) throws IOException {
        try (
            SimpleHttpResponse response = http
                .doPost(endpoint("/check"))
                .auth(token)
                .json(Map.of("name", ATTRIBUTE_NAME, "password", password))
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            return response.asJson().get("success").asBoolean();
        }
    }

    @Test
    void deleteRemovesStoredPassword() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        generate(token);

        assertNotNull(passwordHash());
        assertNotNull(createdTimestamp());

        HttpResponse<String> response = delete(token, ATTRIBUTE_NAME);

        assertEquals(204, response.statusCode());

        UserRepresentation user = allowedUser();

        Map<String, List<String>> attributes = user.getAttributes();

        if (attributes != null) {
            assertFalse(attributes.containsKey(ATTRIBUTE_NAME));
            assertFalse(attributes.containsKey(CREATED_ATTRIBUTE));
        }
    }

    @Test
    void deleteUnknownAttributeReturns404() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        HttpResponse<String> response = delete(token, "does-not-exist");

        assertEquals(404, response.statusCode());
    }

    @Test
    void deleteDeniedUserReturns403() throws Exception {
        String token = obtainToken(DENIED_USER);

        HttpResponse<String> response = delete(token, ATTRIBUTE_NAME);

        assertEquals(403, response.statusCode());
    }

    @Test
    void allowedCorsOriginIsReturned() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (
            SimpleHttpResponse response = http
                .doGet(endpoint("/enabled"))
                .auth(token)
                .header("Origin", ALLOWED_ORIGIN)
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            assertEquals(ALLOWED_ORIGIN, response.getFirstHeader("Access-Control-Allow-Origin"));
        }
    }

    @Test
    void forbiddenCorsOriginReturns403() throws Exception {
        String token = obtainToken(ALLOWED_USER);

        try (
            SimpleHttpResponse response = http
                .doGet(endpoint("/enabled"))
                .auth(token)
                .header("Origin", DENIED_ORIGIN)
                .asResponse()
        ) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void rootPreflightSupportsExpectedMethods() throws Exception {
        try (
            SimpleHttpResponse response = http
                .doOptions(endpoint())
                .header("Origin", ALLOWED_ORIGIN)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "Authorization, Content-Type")
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            String methods = response.getFirstHeader("Access-Control-Allow-Methods");

            assertNotNull(methods);
            assertTrue(methods.contains("GET"));
            assertTrue(methods.contains("POST"));
            assertTrue(methods.contains("DELETE"));
        }
    }

    @Test
    void checkPreflightSupportsPost() throws Exception {
        try (
            SimpleHttpResponse response = http
                .doOptions(endpoint("/check"))
                .header("Origin", ALLOWED_ORIGIN)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "Authorization, Content-Type")
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            String methods = response.getFirstHeader("Access-Control-Allow-Methods");

            assertNotNull(methods);
            assertTrue(methods.contains("POST"));
        }
    }

    @Test
    void enabledPreflightSupportsGet() throws Exception {
        try (
            SimpleHttpResponse response = http
                .doOptions(endpoint("/enabled"))
                .header("Origin", ALLOWED_ORIGIN)
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization")
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());

            String methods = response.getFirstHeader("Access-Control-Allow-Methods");

            assertNotNull(methods);
            assertTrue(methods.contains("GET"));
        }
    }

    @Test
    void aPasswordWithoutItsUserProfileAttributesStaysHidden() throws Exception {
        Map<String, Object> config = new HashMap<>(CONFIG);
        config.put(
            "passwords",
            List.of(
                Map.of(
                    "password",
                    ATTRIBUTE_NAME,
                    "created",
                    CREATED_ATTRIBUTE,
                    "groups",
                    List.of("/" + ALLOWED_GROUP)
                ),
                Map.of("password", "vpnPassword", "created", "vpnPasswordCreated")
            )
        );
        assertEquals(200, putConfig(config));

        String token = obtainToken(ALLOWED_USER);
        assertEquals(List.of(ATTRIBUTE_NAME), listNames(token));

        try (
            SimpleHttpResponse response = http
                .doPost(endpoint())
                .auth(token)
                .json(Map.of("name", "vpnPassword"))
                .asResponse()
        ) {
            assertEquals(404, response.getStatus());
        }
    }

    @Test
    void listShowsOnlyThePasswordsTheUserMayHave() throws Exception {
        assertEquals(List.of(ATTRIBUTE_NAME), listNames(obtainToken(ALLOWED_USER)));
    }

    @Test
    void generatingAPasswordTheUserMayNotHaveReturns403() throws Exception {
        try (
            SimpleHttpResponse response = http
                .doPost(endpoint())
                .auth(obtainToken(ALLOWED_USER))
                .json(Map.of("name", "smsPassword"))
                .asResponse()
        ) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void aGroupGrantsItsPassword() throws Exception {
        GroupRepresentation group = realm
            .admin()
            .groups()
            .groups()
            .stream()
            .filter(g -> SMS_GROUP.equals(g.getName()))
            .findFirst()
            .orElseThrow();
        var user = realm.admin().users().get(findUser(DENIED_USER).getId());
        user.joinGroup(group.getId());
        try {
            String token = obtainToken(DENIED_USER);
            assertEquals(List.of("smsPassword"), listNames(token));
            try (
                SimpleHttpResponse response = http
                    .doPost(endpoint())
                    .auth(token)
                    .json(Map.of("name", "smsPassword"))
                    .asResponse()
            ) {
                assertEquals(200, response.getStatus());
                assertEquals(20, response.asJson().get("password").asText().length());
            }
        } finally {
            user.leaveGroup(group.getId());
        }
        try (SimpleHttpResponse response = http.doGet(endpoint()).auth(obtainToken(DENIED_USER)).asResponse()) {
            assertEquals(403, response.getStatus());
        }
    }

    @Test
    void adminReadsTheVersionedConfig() throws Exception {
        try (
            SimpleHttpResponse response = http
                .doGet(configEndpoint())
                .auth(adminClient.tokenManager().getAccessTokenString())
                .asResponse()
        ) {
            assertEquals(200, response.getStatus());
            JsonNode body = response.asJson();
            assertEquals(1, body.get("version").asInt());
            assertEquals(2, body.get("passwords").size());
        }
    }

    @Test
    void adminConfigRejectsWhatCannotWork() throws Exception {
        assertEquals(
            400,
            putConfig(Map.of("passwords", List.of(Map.of("password", "a", "created", "aCreated", "length", 8))))
        );
        assertEquals(400, putConfig(Map.of("version", 2)));
        assertEquals(
            400,
            putConfig(
                Map.of(
                    "passwords",
                    List.of(Map.of("password", "a", "created", "shared"), Map.of("password", "b", "created", "shared"))
                )
            )
        );
    }

    private List<AdminEventRepresentation> customEvents() {
        return realm
            .admin()
            .getAdminEvents()
            .stream()
            .filter(event -> "CUSTOM".equals(event.getResourceType()))
            .toList();
    }

    private Set<String> customEventKeys() {
        Set<String> keys = new TreeSet<>();
        for (AdminEventRepresentation event : customEvents()) {
            keys.add(event.getOperationType() + " " + event.getResourcePath());
        }
        return keys;
    }

    @Test
    void eachPasswordChangeRecordsItsOwnAdminEvent() throws Exception {
        realm.admin().clearAdminEvents();

        assertEquals(
            200,
            putConfig(
                Map.of(
                    "version",
                    1,
                    "enabled",
                    true,
                    "passwords",
                    List.of(
                        Map.of(
                            "password",
                            ATTRIBUTE_NAME,
                            "created",
                            CREATED_ATTRIBUTE,
                            "groups",
                            List.of("/" + ALLOWED_GROUP),
                            "length",
                            40
                        ),
                        Map.of("password", "vpnPassword", "created", "vpnPasswordCreated")
                    )
                )
            )
        );

        assertEquals(
            Set.of(
                "UPDATE app-passwords/passwords/" + ATTRIBUTE_NAME,
                "DELETE app-passwords/passwords/smsPassword",
                "CREATE app-passwords/passwords/vpnPassword"
            ),
            customEventKeys()
        );

        AdminEventRepresentation deleted = customEvents()
            .stream()
            .filter(event -> "DELETE".equals(event.getOperationType()))
            .findFirst()
            .orElseThrow();
        assertTrue(deleted.getRepresentation().contains("smsPasswordCreated"));
        assertNotNull(deleted.getAuthDetails().getUserId());
    }

    @Test
    void reorderingRecordsTheNewOrder() throws Exception {
        realm.admin().clearAdminEvents();

        List<?> passwords = (List<?>) CONFIG.get("passwords");
        assertEquals(
            200,
            putConfig(Map.of("version", 1, "enabled", true, "passwords", List.of(passwords.get(1), passwords.get(0))))
        );

        List<AdminEventRepresentation> events = customEvents();
        assertEquals(Set.of("UPDATE app-passwords/passwords"), customEventKeys());
        assertEquals("[\"smsPassword\",\"" + ATTRIBUTE_NAME + "\"]", events.getFirst().getRepresentation());
    }

    @Test
    void switchingOffRecordsTheAdminWhoDidIt() throws Exception {
        realm.admin().clearAdminEvents();

        Map<String, Object> off = new HashMap<>(CONFIG);
        off.put("enabled", false);
        assertEquals(200, putConfig(off));

        List<AdminEventRepresentation> events = customEvents();
        assertEquals(Set.of("UPDATE app-passwords/enabled"), customEventKeys());
        assertNotNull(events.getFirst().getAuthDetails().getRealmId());
        assertNotNull(events.getFirst().getAuthDetails().getUserId());
    }

    @Test
    void savingWithoutChangesOrFailingRecordsNothing() throws Exception {
        realm.admin().clearAdminEvents();

        assertEquals(200, putConfig(CONFIG));
        assertEquals(400, putConfig(Map.of("version", 2)));

        assertTrue(customEvents().isEmpty());
    }

    @Test
    void usersCannotReadTheConfig() throws Exception {
        try (SimpleHttpResponse response = http.doGet(configEndpoint()).auth(obtainToken(ALLOWED_USER)).asResponse()) {
            assertEquals(403, response.getStatus());
        }
    }
}
