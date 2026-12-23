package org.radicallyopensecurity.keycloak.account_dashboard;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.provider.ProviderEventListener;
import org.mockito.ArgumentCaptor;
import org.radicallyopensecurity.keycloak.account_dashboard.config.AccountDashboardConfig;

class AccountDashboardRolesTest {

    @Test
    void registersMigrationHookWithoutChangingNewRealms() {
        KeycloakSessionFactory factory = mock(KeycloakSessionFactory.class);
        RealmModel realm = mock(RealmModel.class);
        RealmModel.RealmPostCreateEvent event = mock(RealmModel.RealmPostCreateEvent.class);
        when(event.getCreatedRealm()).thenReturn(realm);
        ArgumentCaptor<ProviderEventListener> listener = ArgumentCaptor.forClass(ProviderEventListener.class);

        new AccountDashboardAdminResourceProviderFactory().postInit(factory);
        verify(factory).register(listener.capture());
        listener.getValue().onEvent(event);

        verifyNoInteractions(realm);
    }

    @Test
    void explicitSetupCreatesRolesAndPermissions() {
        RealmModel realm = mock(RealmModel.class);
        ClientModel client = mock(ClientModel.class);
        ClientModel management = mock(ClientModel.class);
        RoleModel queryRealms = mock(RoleModel.class);
        AtomicReference<ClientModel> existing = new AtomicReference<>();
        Map<String, RoleModel> roles = new HashMap<>();
        when(realm.getName()).thenReturn("test");
        when(realm.getClientByClientId(AccountDashboardRoles.CLIENT_ID)).thenAnswer(invocation -> existing.get());
        when(realm.addClient(AccountDashboardRoles.CLIENT_ID)).thenAnswer(invocation -> {
            existing.set(client);
            return client;
        });
        when(realm.getClientByClientId(Constants.REALM_MANAGEMENT_CLIENT_ID)).thenReturn(management);
        when(management.getRole("query-realms")).thenReturn(queryRealms);
        when(client.getRole(anyString())).thenAnswer(invocation -> roles.get(invocation.getArgument(0)));
        when(client.addRole(anyString())).thenAnswer(invocation -> {
            RoleModel role = mock(RoleModel.class);
            roles.put(invocation.getArgument(0), role);
            return role;
        });
        AccountDashboardConfig config = AccountDashboardUtils.parseConfig(
            """
            {"enabled": true, "apps": [
                {"type": "custom", "id": "mail", "name": "Mail", "url": "https://mail.example.com", "restricted": true},
                {"type": "category", "id": "work", "name": "Work", "restricted": true, "apps": []}
            ]}
            """
        );

        AccountDashboardRoles.enable(realm, config);

        verify(realm).addClient(AccountDashboardRoles.CLIENT_ID);
        verify(client).setAttribute("roles.version", "1");
        verify(roles.get("admin-write")).addCompositeRole(roles.get("admin-read"));
        verify(roles.get("admin-read")).addCompositeRole(queryRealms);
        assertTrue(roles.containsKey("user-read"));
        assertTrue(roles.containsKey("user-app-mail-read"));
        assertTrue(roles.containsKey("user-group-work-read"));
    }
}
