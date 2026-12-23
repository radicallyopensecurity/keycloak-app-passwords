package org.radicallyopensecurity.keycloak.account_dashboard.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AccountDashboardConfig {

    public static final int VERSION = 1;
    public Integer version;
    public Boolean enabled;
    public AccountDashboardSettings settings;
    public List<AccountDashboardConfigItem> apps;

    public static AccountDashboardConfig withDefaults() {
        AccountDashboardConfig config = new AccountDashboardConfig();
        config.version = VERSION;
        config.enabled = false;
        config.settings = AccountDashboardSettings.withDefaults();
        config.apps = List.of();
        return config;
    }
}
