package org.radicallyopensecurity.keycloak.account_dashboard;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardClientApp;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfig;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigApp;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfigCategory;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardCustomApp;

class AccountDashboardUtilsTest {

    private static AccountDashboardCustomApp app(String id, String url) {
        AccountDashboardCustomApp app = new AccountDashboardCustomApp();
        app.id = id;
        app.name = id;
        app.url = url;
        return app;
    }

    @Test
    void parsesTheStoredConfig() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"apps": [
                {"type": "custom", "id": "mail", "name": "Mail", "url": "https://mail.example.com", "restricted": true},
                {"type": "custom", "id": "docs", "name": "Docs", "url": "https://docs.example.com"}
            ]}
            """
        );

        assertEquals(
            List.of("mail", "docs"),
            config.apps
                .stream()
                .map(app -> ((AccountDashboardConfigApp) app).id)
                .toList()
        );
        assertTrue(((AccountDashboardConfigApp) config.apps.get(0)).restricted);
    }

    @Test
    void rejectsTwoCategoriesWithOneName() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [{"type": "category", "name": "Docs"}, {"type": "category", "name": "Docs"}]}
            """
        );

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(config));
    }

    @Test
    void readsEachAppAsItsType() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [
                {"type": "client", "id": "grafana", "clientId": "grafana"},
                {"type": "custom", "id": "mail", "name": "Mail", "url": "https://mail.example.com"}
            ]}
            """
        );

        assertInstanceOf(AccountDashboardClientApp.class, config.apps.get(0));
        assertEquals("grafana", ((AccountDashboardClientApp) config.apps.get(0)).clientId);
        assertInstanceOf(AccountDashboardCustomApp.class, config.apps.get(1));
    }

    @Test
    void refusesAnAppWithoutAType() {
        assertThrows(IllegalStateException.class, () ->
            AccountDashboardUtils.parseConfig(
                """
                {"version": 1, "apps": [{"id": "mail", "name": "Mail", "url": "https://mail.example.com"}]}
                """
            )
        );
    }

    @Test
    void readsTheAppsInsideACategory() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [
                {"type": "custom", "id": "home", "name": "Home", "url": "https://home.example.com"},
                {"type": "category", "name": "Documents", "apps": [
                    {"type": "custom", "id": "docs", "name": "Docs", "url": "https://docs.example.com"}
                ]}
            ]}
            """
        );

        AccountDashboardConfigCategory category = assertInstanceOf(
            AccountDashboardConfigCategory.class,
            config.apps.get(1)
        );
        assertEquals("Documents", category.name);
        assertEquals("docs", category.apps.get(0).id);
        assertDoesNotThrow(() -> AccountDashboardUtils.validate(config));
    }

    @Test
    void refusesACategoryInsideACategory() {
        assertThrows(IllegalStateException.class, () ->
            AccountDashboardUtils.parseConfig(
                """
                {"version": 1, "apps": [{"type": "category", "name": "Outer", "apps": [{"type": "category", "name": "Inner"}]}]}
                """
            )
        );
    }

    @Test
    void rejectsAnAppIdInsideAndOutsideACategory() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [
                {"type": "custom", "id": "docs", "name": "Docs", "url": "https://docs.example.com"},
                {"type": "category", "name": "Documents", "apps": [
                    {"type": "custom", "id": "docs", "name": "Docs", "url": "https://docs.example.com"}
                ]}
            ]}
            """
        );

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(config));
    }

    @Test
    void rejectsAnAppInACategoryItCannotShow() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [{"type": "category", "name": "Mail", "apps": [
                {"type": "custom", "id": "mail", "name": "Mail", "url": "http://mail.example.com"}
            ]}]}
            """
        );

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(config));
    }

    @Test
    void showsEverythingByDefault() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            "{\"version\": 1, \"settings\": {\"showIcon\": false}}"
        );

        assertFalse(config.settings.showIcon);
        assertTrue(config.settings.showName);
        assertTrue(config.settings.showDescription);
        assertTrue(config.settings.collapsibleCategories);
    }

    @Test
    void isOffUntilSwitchedOn() {
        assertFalse(AccountDashboardUtils.parseConfig(null).enabled);
        assertFalse(AccountDashboardUtils.parseConfig("{\"apps\": []}").enabled);
        assertTrue(AccountDashboardUtils.parseConfig("{\"enabled\": true}").enabled);
    }

    @Test
    void hasNoAppsWithoutAStoredConfig() {
        assertEquals(List.of(), AccountDashboardUtils.parseConfig(null).apps);
        assertEquals(List.of(), AccountDashboardUtils.parseConfig("{}").apps);
    }

    @Test
    void acceptsValidApps() {
        assertDoesNotThrow(() -> AccountDashboardUtils.validate(List.of(app("mail", "https://mail.example.com"))));
    }

    @Test
    void rejectsAnUrlThatIsNotHttps() {
        assertThrows(IllegalArgumentException.class, () ->
            AccountDashboardUtils.validate(List.of(app("mail", "http://mail.example.com")))
        );
        assertThrows(IllegalArgumentException.class, () ->
            AccountDashboardUtils.validate(List.of(app("mail", "javascript:alert(1)")))
        );
    }

    @Test
    void rejectsAnIconThatIsNotHttps() {
        AccountDashboardCustomApp app = app("mail", "https://mail.example.com");
        app.icon = "data:image/svg+xml,<svg/>";

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(List.of(app)));
    }

    @Test
    void rejectsTwoAppsWithOneId() {
        assertThrows(IllegalArgumentException.class, () ->
            AccountDashboardUtils.validate(
                List.of(app("mail", "https://a.example.com"), app("mail", "https://b.example.com"))
            )
        );
    }

    @Test
    void readsTheClientRolesOfAClientApp() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [
                {"type": "client", "id": "grafana", "clientId": "grafana", "clientRoles": ["viewer"]}
            ]}
            """
        );

        assertEquals(List.of("viewer"), ((AccountDashboardClientApp) config.apps.get(0)).clientRoles);
        assertDoesNotThrow(() -> AccountDashboardUtils.validate(config));
    }

    @Test
    void rejectsAClientAppThatIsRestrictedAndListsClientRoles() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [
                {"type": "client", "id": "grafana", "clientId": "grafana",
                 "restricted": true, "clientRoles": ["viewer"]}
            ]}
            """
        );

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(config));
    }

    @Test
    void rejectsABlankClientRole() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [{"type": "client", "id": "grafana", "clientId": "grafana", "clientRoles": [" "]}]}
            """
        );

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(config));
    }

    @Test
    void givesOnlyARestrictedAppWithoutClientRolesItsOwnRole() {
        AccountDashboardCustomApp open = app("docs", "https://docs.example.com");
        AccountDashboardCustomApp restricted = app("mail", "https://mail.example.com");
        restricted.restricted = true;
        AccountDashboardClientApp roles = new AccountDashboardClientApp();
        roles.id = "grafana";
        roles.clientId = "grafana";
        roles.clientRoles = List.of("viewer");

        assertFalse(AccountDashboardRoles.hasOwnRole(open));
        assertTrue(AccountDashboardRoles.hasOwnRole(restricted));
        assertFalse(AccountDashboardRoles.hasOwnRole(roles));
        assertEquals("user-app-mail-read", AccountDashboardRoles.appRole("mail"));
    }

    @Test
    void namesTheGroupRole() {
        assertEquals("user-group-work-read", AccountDashboardRoles.groupRole("work"));
    }

    @Test
    void anUnrestrictedAppInARestrictedGroupNeedsTheGroupRole() {
        AccountDashboardConfigCategory work = new AccountDashboardConfigCategory();
        work.id = "work";
        work.name = "Work";
        work.restricted = true;
        AccountDashboardCustomApp open = app("docs", "https://docs.example.com");
        AccountDashboardCustomApp restricted = app("mail", "https://mail.example.com");
        restricted.restricted = true;

        assertEquals("user-group-work-read", AccountDashboardRoles.requiredRole(open, work));
        assertEquals("user-app-mail-read", AccountDashboardRoles.requiredRole(restricted, work));
        assertEquals(AccountDashboardRoles.APPS_READ, AccountDashboardRoles.requiredRole(open, null));

        work.restricted = false;
        assertEquals(AccountDashboardRoles.APPS_READ, AccountDashboardRoles.requiredRole(open, work));
    }

    @Test
    void aGroupWithoutAnIdHasNoRole() {
        AccountDashboardConfigCategory docs = new AccountDashboardConfigCategory();
        docs.name = "Docs";
        docs.restricted = true;

        assertFalse(AccountDashboardRoles.hasGroupRole(docs));
    }

    @Test
    void rejectsARestrictedGroupWithoutAnId() {
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [{"type": "category", "name": "Work", "restricted": true}]}
            """
        );

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(config));
    }

    @Test
    void rejectsABadOrRepeatedGroupId() {
        AccountDashboardConfig bad = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [{"type": "category", "id": "Work Stuff", "name": "Work"}]}
            """
        );
        AccountDashboardConfig twice = AccountDashboardUtils.parseConfig(
            """
            {"version": 1, "apps": [
              {"type": "category", "id": "work", "name": "Work"},
              {"type": "category", "id": "work", "name": "Office"}
            ]}
            """
        );

        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(bad));
        assertThrows(IllegalArgumentException.class, () -> AccountDashboardUtils.validate(twice));
    }
}
