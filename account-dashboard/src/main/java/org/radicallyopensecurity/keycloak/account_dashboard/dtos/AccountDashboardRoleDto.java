package org.radicallyopensecurity.keycloak.account_dashboard.dtos;

public class AccountDashboardRoleDto {

    public String id;
    public String role;
    public long groups;
    public long users;

    public AccountDashboardRoleDto() {}

    public AccountDashboardRoleDto(String id, String role, long groups, long users) {
        this.id = id;
        this.role = role;
        this.groups = groups;
        this.users = users;
    }
}
