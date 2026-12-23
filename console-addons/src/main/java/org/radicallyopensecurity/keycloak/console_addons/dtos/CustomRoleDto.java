package org.radicallyopensecurity.keycloak.console_addons.dtos;

import java.util.List;
import java.util.Map;

public class CustomRoleDto {

    public String name;
    public String description;
    public List<String> roles;
    public Map<String, List<String>> grants;

    public CustomRoleDto() {}

    public CustomRoleDto(String name, String description, List<String> roles, Map<String, List<String>> grants) {
        this.name = name;
        this.description = description;
        this.roles = roles;
        this.grants = grants;
    }
}
