package org.radicallyopensecurity.keycloak.template;

import org.keycloak.models.KeycloakSession;
import org.keycloak.services.resource.RealmResourceProvider;

public final class TemplateRestResourceProvider implements RealmResourceProvider {

    private final KeycloakSession session;

    public TemplateRestResourceProvider(KeycloakSession session) {
        this.session = session;
    }

    @Override
    public Object getResource() {
        return new TemplateRestResource(session);
    }

    @Override
    public void close() {}
}
