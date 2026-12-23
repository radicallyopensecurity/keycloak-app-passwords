package org.radicallyopensecurity.keycloak.app_passwords.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class AppPasswordConfigAttribute {

    public String password;
    public String created;
    public String label;
    public Integer length;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    public String renamedFrom;

    public AppPasswordConfigAttribute() {}

    public AppPasswordConfigAttribute(String password, String created) {
        this.password = password;
        this.created = created;
    }
}
