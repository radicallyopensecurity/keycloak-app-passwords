package org.radicallyopensecurity.keycloak.account_dashboard.dtos;

import java.util.List;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardSettings;

public class AccountDashboardDto {

    public AccountDashboardSettings settings;
    public List<AccountDashboardAppDto> apps;

    public AccountDashboardDto(AccountDashboardSettings settings, List<AccountDashboardAppDto> apps) {
        this.settings = settings;
        this.apps = apps;
    }
}
