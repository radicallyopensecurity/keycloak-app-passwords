package org.radicallyopensecurity.keycloak.template.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class TemplateConfig {

    public static final int VERSION = 1;
    public Integer version;
    public Boolean enabled;
    public String greeting;
    public List<TemplateNotice> notices;

    public static TemplateConfig withDefaults() {
        TemplateConfig config = new TemplateConfig();
        config.version = VERSION;
        config.enabled = false;
        config.greeting = "Welcome";
        config.notices = List.of();
        return config;
    }
}
