package org.radicallyopensecurity.keycloak.account_dashboard;

import org.keycloak.Config;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.services.resource.RealmResourceProvider;
import org.keycloak.services.resource.RealmResourceProviderFactory;

public final class AccountDashboardRestResourceProviderFactory implements RealmResourceProviderFactory {

    static final String ID = "account-dashboard";

    @Override
    public RealmResourceProvider create(KeycloakSession session) {
        return new AccountDashboardRestResourceProvider(session);
    }

    @Override
    public void init(Config.Scope scope) {}

    @Override
    public void postInit(KeycloakSessionFactory keycloakSessionFactory) {}

    @Override
    public void close() {}

    @Override
    public String getId() {
        return ID;
    }
}
