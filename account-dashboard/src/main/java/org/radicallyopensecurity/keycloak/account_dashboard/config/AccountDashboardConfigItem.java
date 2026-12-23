package org.radicallyopensecurity.keycloak.account_dashboard.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

@JsonIgnoreProperties(ignoreUnknown = true)
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = AccountDashboardCustomApp.class, name = "custom"),
    @JsonSubTypes.Type(value = AccountDashboardClientApp.class, name = "client"),
    @JsonSubTypes.Type(value = AccountDashboardConfigCategory.class, name = "category"),
})
public abstract class AccountDashboardConfigItem {}
