package org.radicallyopensecurity.keycloak.template.dtos;

import java.util.List;

public class TemplateRolesDto {

    public boolean write;
    public String readRole;
    public List<TemplateRoleDto> notices;

    public TemplateRolesDto(boolean write, String readRole, List<TemplateRoleDto> notices) {
        this.write = write;
        this.readRole = readRole;
        this.notices = notices;
    }
}
