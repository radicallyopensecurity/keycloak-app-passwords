package org.radicallyopensecurity.keycloak.console_addons.dtos;

import java.util.List;

public class CustomRolesDto {

    public boolean write;
    public List<AvailableRoleDto> available;
    public List<CustomRoleDto> roles;
    public List<GrantKindDto> grants;

    public CustomRolesDto() {}

    public CustomRolesDto(
        boolean write,
        List<AvailableRoleDto> available,
        List<CustomRoleDto> roles,
        List<GrantKindDto> grants
    ) {
        this.write = write;
        this.available = available;
        this.roles = roles;
        this.grants = grants;
    }
}
