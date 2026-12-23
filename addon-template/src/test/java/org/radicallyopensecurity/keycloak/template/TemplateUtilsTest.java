package org.radicallyopensecurity.keycloak.template;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.radicallyopensecurity.keycloak.template.config.TemplateConfig;
import org.radicallyopensecurity.keycloak.template.config.TemplateNotice;

class TemplateUtilsTest {

    private static TemplateNotice notice(String id, String text) {
        TemplateNotice notice = new TemplateNotice();
        notice.id = id;
        notice.text = text;
        return notice;
    }

    @Test
    void aRealmWithoutConfigGetsTheDefaults() {
        TemplateConfig config = TemplateUtils.parseConfig(null);

        assertEquals(TemplateConfig.VERSION, config.version);
        assertFalse(config.enabled);
        assertEquals("Welcome", config.greeting);
        assertEquals(List.of(), config.notices);
    }

    @Test
    void keepsWhatTheStoredConfigSets() {
        TemplateConfig config = TemplateUtils.parseConfig(
            "{\"version\":1,\"enabled\":false,\"greeting\":\"Hi\",\"notices\":[{\"id\":\"a\",\"text\":\"A\"}]}"
        );

        assertFalse(config.enabled);
        assertEquals("Hi", config.greeting);
        assertEquals("a", config.notices.get(0).id);
    }

    @Test
    void refusesAConfigFromANewerRelease() {
        assertThrows(IllegalStateException.class, () -> TemplateUtils.parseConfig("{\"version\":2}"));
    }

    @Test
    void refusesWhatIsNotAConfig() {
        assertThrows(IllegalStateException.class, () -> TemplateUtils.parseConfig("[]"));
    }

    @Test
    void refusesABadNoticeId() {
        TemplateConfig config = TemplateConfig.withDefaults();
        config.notices = List.of(notice("Not An Id", "text"));

        assertThrows(IllegalArgumentException.class, () -> TemplateUtils.validate(config));
    }

    @Test
    void refusesTwoNoticesWithOneId() {
        TemplateConfig config = TemplateConfig.withDefaults();
        config.notices = List.of(notice("a", "one"), notice("a", "two"));

        assertThrows(IllegalArgumentException.class, () -> TemplateUtils.validate(config));
    }

    @Test
    void refusesANoticeWithoutText() {
        TemplateConfig config = TemplateConfig.withDefaults();
        config.notices = List.of(notice("a", " "));

        assertThrows(IllegalArgumentException.class, () -> TemplateUtils.validate(config));
    }
}
