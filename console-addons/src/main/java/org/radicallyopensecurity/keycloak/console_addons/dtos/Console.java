package org.radicallyopensecurity.keycloak.console_addons.dtos;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.ws.rs.BadRequestException;

public enum Console {
    @JsonProperty("account")
    ACCOUNT("console-addons"),

    @JsonProperty("admin")
    ADMIN("console-addons-admin");

    public final String clientId;

    Console(String clientId) {
        this.clientId = clientId;
    }

    public static Console fromString(String value) {
        for (Console console : values()) {
            if (console.name().equalsIgnoreCase(value)) {
                return console;
            }
        }
        throw new BadRequestException("console must be account or admin");
    }
}
