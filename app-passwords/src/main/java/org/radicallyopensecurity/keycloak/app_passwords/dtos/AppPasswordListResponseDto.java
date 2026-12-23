package org.radicallyopensecurity.keycloak.app_passwords.dtos;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.ALWAYS)
public class AppPasswordListResponseDto {

    public String name;
    public String created;
    public String label;

    public AppPasswordListResponseDto(String attribute, String created, String label) {
        this.name = attribute;
        this.created = created;
        this.label = label;
    }
}
