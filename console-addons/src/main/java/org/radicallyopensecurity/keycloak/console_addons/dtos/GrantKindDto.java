package org.radicallyopensecurity.keycloak.console_addons.dtos;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class GrantKindDto {

    public String kind;
    public String label;
    public List<Item> items;

    public GrantKindDto() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Item {

        public String id;
        public String label;

        public Item() {}
    }
}
