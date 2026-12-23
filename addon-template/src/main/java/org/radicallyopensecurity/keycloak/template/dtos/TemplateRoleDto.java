package org.radicallyopensecurity.keycloak.template.dtos;

public class TemplateRoleDto {

    public String id;
    public String role;
    public long groups;
    public long users;

    public TemplateRoleDto(String id, String role, long groups, long users) {
        this.id = id;
        this.role = role;
        this.groups = groups;
        this.users = users;
    }
}
