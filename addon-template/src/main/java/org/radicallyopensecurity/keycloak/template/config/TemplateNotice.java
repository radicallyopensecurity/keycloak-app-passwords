package org.radicallyopensecurity.keycloak.template.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class TemplateNotice {

    public String id;
    public String text;
    public Boolean restricted;
}
