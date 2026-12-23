package org.radicallyopensecurity.keycloak.app_passwords.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AppPasswordConfig {

    public static final int VERSION = 1;
    public Integer version;
    public Boolean enabled;
    public List<AppPasswordConfigAttribute> passwords;

    public static AppPasswordConfig withDefaults() {
        AppPasswordConfig config = new AppPasswordConfig();
        config.version = VERSION;
        config.enabled = false;
        config.passwords = List.of();
        return config;
    }
}
