package org.radicallyopensecurity.keycloak.app_passwords.dtos;

import java.util.List;

public class AppPasswordRolesDto {

    public boolean write;
    public boolean client;
    public List<AppPasswordRoleDto> passwords;

    public AppPasswordRolesDto() {}

    public AppPasswordRolesDto(boolean write, boolean client, List<AppPasswordRoleDto> passwords) {
        this.write = write;
        this.client = client;
        this.passwords = passwords;
    }
}
