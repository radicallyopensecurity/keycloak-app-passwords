package org.radicallyopensecurity.keycloak.account_dashboard.config;

import java.util.List;

public class AccountDashboardConfigCategory extends AccountDashboardConfigItem {

    public String id;
    public String name;
    public Boolean restricted;
    public List<AccountDashboardConfigApp> apps;
}
