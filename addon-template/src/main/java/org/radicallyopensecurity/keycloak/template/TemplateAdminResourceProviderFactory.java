package org.radicallyopensecurity.keycloak.template;

import org.keycloak.Config;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.models.RealmModel;
import org.keycloak.models.utils.KeycloakModelUtils;
import org.keycloak.models.utils.PostMigrationEvent;
import org.keycloak.services.resources.admin.AdminEventBuilder;
import org.keycloak.services.resources.admin.ext.AdminRealmResourceProvider;
import org.keycloak.services.resources.admin.ext.AdminRealmResourceProviderFactory;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.radicallyopensecurity.keycloak.template.config.TemplateConfig;

public final class TemplateAdminResourceProviderFactory implements AdminRealmResourceProviderFactory {

    static final String ID = "template";

    @Override
    public AdminRealmResourceProvider create(KeycloakSession session) {
        return new AdminRealmResourceProvider() {
            @Override
            public Object getResource(
                KeycloakSession session,
                RealmModel realm,
                AdminPermissionEvaluator auth,
                AdminEventBuilder adminEvent
            ) {
                return new TemplateAdminResource(session, realm, auth, adminEvent);
            }

            @Override
            public void close() {}
        };
    }

    @Override
    public void init(Config.Scope scope) {}

    @Override
    public void postInit(KeycloakSessionFactory factory) {
        factory.register(event -> {
            if (event instanceof PostMigrationEvent) {
                KeycloakModelUtils.runJobInTransaction(factory, session ->
                    session.realms().getRealmsStream().forEach(TemplateAdminResourceProviderFactory::migrateRoles)
                );
            }
            if (event instanceof RealmModel.RealmPostCreateEvent created) {
                migrateRoles(created.getCreatedRealm());
            }
        });
    }

    private static void migrateRoles(RealmModel realm) {
        TemplateConfig config;
        try {
            config = TemplateUtils.readConfig(realm);
        } catch (IllegalStateException e) {
            TemplateRoles.migrate(realm, null);
            return;
        }
        TemplateUtils.writePageSwitch(realm, config);
        TemplateRoles.migrate(realm, config);
    }

    @Override
    public void close() {}

    @Override
    public String getId() {
        return ID;
    }
}
