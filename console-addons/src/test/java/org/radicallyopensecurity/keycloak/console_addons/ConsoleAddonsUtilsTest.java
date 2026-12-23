package org.radicallyopensecurity.keycloak.console_addons;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.radicallyopensecurity.keycloak.console_addons.dtos.AccountConsolePageDto;
import org.radicallyopensecurity.keycloak.console_addons.dtos.AdminConsolePageDto;
import org.radicallyopensecurity.keycloak.console_addons.dtos.Console;
import org.radicallyopensecurity.keycloak.console_addons.dtos.ConsolePageDto;

class ConsoleAddonsUtilsTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private static ObjectNode pageJson(String console, String id, String module) {
        return MAPPER.createObjectNode()
            .put("console", console)
            .put("id", id)
            .put("label", id + "Title")
            .put("module", module);
    }

    private static List<String> validIds(ObjectNode... pages) {
        ArrayNode list = MAPPER.createArrayNode();
        for (ObjectNode page : pages) {
            list.add(page);
        }

        return ConsoleAddonsUtils.validPages(MAPPER.createObjectNode().set("pages", list), "test")
            .stream()
            .map(page -> page.id)
            .toList();
    }

    private static ConsolePageDto page(Console console, String id, String module) {
        ConsolePageDto page = console == Console.ADMIN ? new AdminConsolePageDto() : new AccountConsolePageDto();
        page.id = id;
        page.label = id + "Title";
        page.module = module;
        return page;
    }

    @Test
    void loadsTheTestDescriptor() {
        List<ConsolePageDto> pages = ConsoleAddonsUtils.loadPages(Thread.currentThread().getContextClassLoader());

        assertEquals(5, pages.size());
    }

    @Test
    void versionsAPageByItsFiles() {
        List<ConsolePageDto> pages = ConsoleAddonsUtils.loadPages(Thread.currentThread().getContextClassLoader());

        ConsolePageDto first = pages
            .stream()
            .filter(page -> page.id.equals("test-first"))
            .findFirst()
            .orElseThrow();
        ConsolePageDto staff = pages
            .stream()
            .filter(page -> page.id.equals("test-staff"))
            .findFirst()
            .orElseThrow();

        assertTrue(first.version.matches("[0-9a-f]{12}"));
        assertNull(staff.version);
    }

    @Test
    void ordersByOrderThenId() {
        List<ConsolePageDto> pages = ConsoleAddonsUtils.loadPages(Thread.currentThread().getContextClassLoader());

        List<String> ids = ConsoleAddonsUtils.forConsole(pages, Console.ACCOUNT)
            .stream()
            .map(page -> page.id)
            .toList();

        assertEquals(List.of("test-first", "test-page", "test-staff"), ids);
        assertEquals(
            List.of("test-detail", "test-page"),
            ConsoleAddonsUtils.forConsole(pages, Console.ADMIN)
                .stream()
                .map(page -> page.id)
                .toList()
        );
    }

    @Test
    void filtersByConsole() {
        List<ConsolePageDto> pages = ConsoleAddonsUtils.loadPages(Thread.currentThread().getContextClassLoader());

        List<ConsolePageDto> admin = ConsoleAddonsUtils.forConsole(pages, Console.ADMIN);

        assertEquals(2, admin.size());
        assertEquals(List.of("addon-test/admin-*"), admin.get(1).roles);
    }

    @Test
    void acceptsAValidPage() {
        assertEquals(
            List.of("sample-addon"),
            validIds(pageJson("account", "sample-addon", "keycloak-sample-addon/account.js"))
        );
    }

    @Test
    void skipsAPageWithAnUnknownConsole() {
        assertEquals(List.of("b"), validIds(pageJson("login", "a", "x/a.js"), pageJson("account", "b", "x/b.js")));
    }

    @Test
    void rejectsAModuleOutsideTheResources() {
        for (String module : List.of("../a.js", "/a.js", "https://evil.example/a.js", "a//b.js")) {
            assertEquals(List.of(), validIds(pageJson("account", "a", module)), module);
        }
    }

    @Test
    void skipsInvalidPagesAndKeepsTheRest() {
        assertEquals(
            List.of("good"),
            validIds(pageJson("account", "good", "x/good.js"), pageJson("account", "bad", "../bad.js"))
        );
    }

    @Test
    void rejectsAFieldOfTheOtherConsole() {
        ObjectNode admin = pageJson("admin", "b", "x/b.js").put("index", true);

        assertEquals(List.of(), validIds(admin));
    }

    @Test
    void rejectsAnUnknownField() {
        assertEquals(List.of(), validIds(pageJson("admin", "a", "x/a.js").put("path", "a")));
    }

    @Test
    void skipsADescriptorWithoutPages() {
        assertEquals(List.of(), ConsoleAddonsUtils.validPages(MAPPER.createObjectNode(), "test"));
    }

    @Test
    void keepsTheFirstOfTwoPagesWithTheSameId() {
        List<ConsolePageDto> pages = ConsoleAddonsUtils.unique(
            List.of(
                page(Console.ACCOUNT, "same", "first/page.js"),
                page(Console.ACCOUNT, "same", "second/page.js"),
                page(Console.ADMIN, "same", "admin/page.js")
            )
        );

        assertEquals(2, pages.size());
        assertEquals("first/page.js", pages.get(0).module);
    }

    private static ConsolePageDto switchable() {
        ConsolePageDto page = page(Console.ACCOUNT, "dashboard", "dashboard/account/dashboard.js");
        page.enabledBy = "dashboard.config";
        return page;
    }

    @Test
    void showsASwitchedPageUnlessItsFieldIsFalseOrBroken() {
        ConsolePageDto page = switchable();

        assertTrue(ConsoleAddonsUtils.isEnabled(page, null));
        assertTrue(ConsoleAddonsUtils.isEnabled(page, "{}"));
        assertTrue(ConsoleAddonsUtils.isEnabled(page, "{\"enabled\": true}"));
        assertTrue(ConsoleAddonsUtils.isEnabled(page, "{\"enabled\": null}"));
        assertFalse(ConsoleAddonsUtils.isEnabled(page, "not json"));
        assertFalse(ConsoleAddonsUtils.isEnabled(page, "{\"enabled\": false}"));
    }

    @Test
    void hidesAPageWhoseAttributeIsMalformed() {
        for (String json : List.of(
            "[]",
            "[{\"enabled\": true}]",
            "\"enabled\"",
            "{\"enabled\": \"false\"}",
            "{\"enabled\": \"true\"}",
            "{\"enabled\": 1}"
        )) {
            assertFalse(ConsoleAddonsUtils.isEnabled(switchable(), json), json);
        }
    }

    @Test
    void ignoresTheAttributeOfAPageWithoutEnabledBy() {
        ConsolePageDto page = page(Console.ACCOUNT, "always", "always/account/always.js");

        assertTrue(ConsoleAddonsUtils.isEnabled(page, "{\"enabled\": false}"));
    }

    @Test
    void readsTheRolesASwitchAdds() {
        assertEquals(
            List.of("grafana/viewer", "team/addon/user-*"),
            ConsoleAddonsUtils.switchRoles(
                "{\"enabled\": true, \"roles\": [\"grafana/viewer\", \"team/addon/user-*\", \"no-client\", 3]}"
            )
        );
        assertEquals(List.of(), ConsoleAddonsUtils.switchRoles("{\"enabled\": true}"));
        assertEquals(List.of(), ConsoleAddonsUtils.switchRoles("{\"roles\": \"grafana/viewer\"}"));
        assertEquals(List.of(), ConsoleAddonsUtils.switchRoles("not json"));
        assertEquals(List.of(), ConsoleAddonsUtils.switchRoles(null));
    }

    @Test
    void acceptsRolesOnBothConsoles() {
        ObjectNode account = pageJson("account", "a", "x/a.js");
        account.putArray("roles").add("addon-test/user-a").add("team/addon/user-a");
        ObjectNode admin = pageJson("admin", "b", "x/b.js");
        admin.putArray("roles").add("addon-test/admin-*").add("addon-test/*");

        assertEquals(List.of("a", "b"), validIds(account, admin));
    }

    @Test
    void rejectsARoleThatIsNoClientRole() {
        for (String role : List.of("user-a", "/user-a", "addon-test/", "addon-test/a*b", "addon-test/**", "")) {
            ObjectNode page = pageJson("account", "a", "x/a.js");
            page.putArray("roles").add(role);

            assertEquals(List.of(), validIds(page), role);
        }
    }

    @Test
    void rejectsAnEnabledByThatIsNoAttributeName() {
        assertEquals(List.of(), validIds(pageJson("account", "a", "x/a.js").put("enabledBy", "not an attribute")));
    }
}
