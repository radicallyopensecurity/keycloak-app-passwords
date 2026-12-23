package org.radicallyopensecurity.keycloak.account_dashboard.dtos;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class AccountDashboardAppDto {

    public String id;
    public String name;
    public String url;
    public String description;
    public String icon;
    public String category;

    public AccountDashboardAppDto(
        String id,
        String name,
        String url,
        String description,
        String icon,
        String category
    ) {
        this.id = id;
        this.name = name;
        this.url = url;
        this.description = description;
        this.icon = icon;
        this.category = category;
    }
}
