package org.radicallyopensecurity.keycloak.console_addons.dtos;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonTypeInfo(
    use = JsonTypeInfo.Id.NAME,
    include = JsonTypeInfo.As.EXISTING_PROPERTY,
    property = "console",
    visible = true,
    defaultImpl = Void.class
)
@JsonSubTypes({
    @JsonSubTypes.Type(value = AccountConsolePageDto.class, name = "account"),
    @JsonSubTypes.Type(value = AdminConsolePageDto.class, name = "admin"),
})
public abstract class ConsolePageDto {

    public Console console;
    public String id;

    public String label;

    public String group;

    public String module;

    public List<String> styles;

    public Integer order;

    public String version;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    public String enabledBy;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    public List<String> roles;

    protected ConsolePageDto(Console console) {
        this.console = console;
    }
}
