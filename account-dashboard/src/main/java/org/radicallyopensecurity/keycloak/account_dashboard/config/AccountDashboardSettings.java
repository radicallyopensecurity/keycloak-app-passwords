package org.radicallyopensecurity.keycloak.account_dashboard.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AccountDashboardSettings {

    public Boolean showIcon;
    public Boolean showName;
    public Boolean showDescription;
    public Boolean collapsibleCategories;

    public static AccountDashboardSettings withDefaults() {
        AccountDashboardSettings settings = new AccountDashboardSettings();
        settings.showIcon = true;
        settings.showName = true;
        settings.showDescription = true;
        settings.collapsibleCategories = true;
        return settings;
    }

    public static AccountDashboardSettings complete(AccountDashboardSettings settings) {
        AccountDashboardSettings complete = withDefaults();
        if (settings != null) {
            if (settings.showIcon != null) {
                complete.showIcon = settings.showIcon;
            }
            if (settings.showName != null) {
                complete.showName = settings.showName;
            }
            if (settings.showDescription != null) {
                complete.showDescription = settings.showDescription;
            }
            if (settings.collapsibleCategories != null) {
                complete.collapsibleCategories = settings.collapsibleCategories;
            }
        }
        return complete;
    }
}
