package org.radicallyopensecurity.keycloak.console_addons;

import java.util.List;
import org.keycloak.models.KeycloakSession;
import org.keycloak.services.resource.RealmResourceProvider;
import org.radicallyopensecurity.keycloak.console_addons.dtos.ConsolePageDto;

public final class ConsoleAddonsRestResourceProvider implements RealmResourceProvider {

    private final KeycloakSession session;
    private final List<ConsolePageDto> pages;

    public ConsoleAddonsRestResourceProvider(KeycloakSession session, List<ConsolePageDto> pages) {
        this.session = session;
        this.pages = pages;
    }

    @Override
    public Object getResource() {
        return new ConsoleAddonsRestResource(session, pages);
    }

    @Override
    public void close() {}
}
