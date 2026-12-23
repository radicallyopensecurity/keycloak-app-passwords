package org.radicallyopensecurity.keycloak.account_dashboard;

import org.keycloak.models.KeycloakSession;
import org.keycloak.services.resource.RealmResourceProvider;

public final class AccountDashboardRestResourceProvider implements RealmResourceProvider {

    private final KeycloakSession session;

    public AccountDashboardRestResourceProvider(KeycloakSession session) {
        this.session = session;
    }

    @Override
    public Object getResource() {
        return new AccountDashboardRestResource(session);
    }

    @Override
    public void close() {}
}
