package org.radicallyopensecurity.keycloak.console_addons;

import java.util.List;
import org.keycloak.Config;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.models.RealmModel;
import org.keycloak.models.utils.KeycloakModelUtils;
import org.keycloak.models.utils.PostMigrationEvent;
import org.keycloak.services.resource.RealmResourceProvider;
import org.keycloak.services.resource.RealmResourceProviderFactory;
import org.radicallyopensecurity.keycloak.console_addons.dtos.ConsolePageDto;

public final class ConsoleAddonsRestResourceProviderFactory implements RealmResourceProviderFactory {

    static final String ID = "console-addons";
    private List<ConsolePageDto> pages = List.of();

    @Override
    public RealmResourceProvider create(KeycloakSession session) {
        return new ConsoleAddonsRestResourceProvider(session, pages);
    }

    @Override
    public void init(Config.Scope scope) {}

    @Override
    public void postInit(KeycloakSessionFactory factory) {
        this.pages = ConsoleAddonsUtils.loadPages(ConsoleAddonsRestResourceProviderFactory.class.getClassLoader());
        factory.register(event -> {
            if (event instanceof PostMigrationEvent) {
                KeycloakModelUtils.runJobInTransaction(factory, session ->
                    session.realms().getRealmsStream().forEach(ConsoleAddonsClients::ensure)
                );
            }
            if (event instanceof RealmModel.RealmPostCreateEvent created) {
                ConsoleAddonsClients.ensure(created.getCreatedRealm());
            }
        });
    }

    @Override
    public void close() {}

    @Override
    public String getId() {
        return ID;
    }
}
