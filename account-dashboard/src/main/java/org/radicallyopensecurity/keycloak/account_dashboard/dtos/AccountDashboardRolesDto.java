package org.radicallyopensecurity.keycloak.account_dashboard.dtos;

import java.util.List;

public class AccountDashboardRolesDto {

    public boolean write;
    public String appsRole;
    public List<AccountDashboardRoleDto> apps;

    public AccountDashboardRolesDto() {}

    public AccountDashboardRolesDto(boolean write, String appsRole, List<AccountDashboardRoleDto> apps) {
        this.write = write;
        this.appsRole = appsRole;
        this.apps = apps;
    }
}
