package org.radicallyopensecurity.keycloak.template.dtos;

import java.util.List;

public class TemplateDto {

    public String greeting;
    public List<TemplateNoticeDto> notices;

    public TemplateDto(String greeting, List<TemplateNoticeDto> notices) {
        this.greeting = greeting;
        this.notices = notices;
    }
}
