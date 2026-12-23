package org.radicallyopensecurity.keycloak.console_addons.dtos;

public class AvailableRoleDto {

    public String name;
    public String description;

    public AvailableRoleDto() {}

    public AvailableRoleDto(String name, String description) {
        this.name = name;
        this.description = description;
    }
}
