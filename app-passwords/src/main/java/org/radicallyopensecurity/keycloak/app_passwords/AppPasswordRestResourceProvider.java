package org.radicallyopensecurity.keycloak.app_passwords;

import org.keycloak.models.KeycloakSession;
import org.keycloak.services.resource.RealmResourceProvider;

public final class AppPasswordRestResourceProvider implements RealmResourceProvider {

    private final KeycloakSession session;

    public AppPasswordRestResourceProvider(KeycloakSession session) {
        this.session = session;
    }

    @Override
    public Object getResource() {
        return new AppPasswordRestResource(session);
    }

    @Override
    public void close() {}
}
