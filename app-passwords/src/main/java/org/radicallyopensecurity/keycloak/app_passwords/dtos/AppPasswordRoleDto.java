package org.radicallyopensecurity.keycloak.app_passwords.dtos;

import java.util.List;

public class AppPasswordRoleDto {

    public String password;
    public List<String> roles;

    public AppPasswordRoleDto() {}

    public AppPasswordRoleDto(String password, List<String> roles) {
        this.password = password;
        this.roles = roles;
    }
}
