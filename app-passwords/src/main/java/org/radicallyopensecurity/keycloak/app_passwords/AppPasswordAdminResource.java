package org.radicallyopensecurity.keycloak.app_passwords;

import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.keycloak.events.admin.OperationType;
import org.keycloak.events.admin.ResourceType;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.services.resources.admin.AdminEventBuilder;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.keycloak.util.JsonSerialization;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfig;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfigAttribute;
import org.radicallyopensecurity.keycloak.app_passwords.dtos.AppPasswordRoleDto;
import org.radicallyopensecurity.keycloak.app_passwords.dtos.AppPasswordRolesDto;

public class AppPasswordAdminResource {

    private static final String RESOURCE = "app-passwords";
    private static final String CLIENT_MISSING = "client-missing";

    private final KeycloakSession session;
    private final RealmModel realm;
    private final AdminPermissionEvaluator auth;
    private final AdminEventBuilder adminEvent;

    public AppPasswordAdminResource(
        KeycloakSession session,
        RealmModel realm,
        AdminPermissionEvaluator auth,
        AdminEventBuilder adminEvent
    ) {
        this.session = session;
        this.realm = realm;
        this.auth = auth;
        this.adminEvent = adminEvent.resource(ResourceType.CUSTOM);
    }

    @GET
    @Path("/config")
    @Produces(MediaType.APPLICATION_JSON)
    public AppPasswordConfig get() {
        AppPasswordRoles.requireRead(auth, realm);

        return AppPasswordUtils.readConfig(realm);
    }

    @PUT
    @Path("/config")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public AppPasswordConfig replace(AppPasswordConfig config, @QueryParam("createClient") boolean createClient) {
        AppPasswordRoles.requireWrite(auth, realm);

        if (config == null) {
            throw new BadRequestException("Expected a config");
        }

        if (AppPasswordRoles.needsClient(realm, config) && !createClient) {
            throw new WebApplicationException(
                Response.status(Response.Status.CONFLICT)
                    .type(MediaType.APPLICATION_JSON)
                    .entity(Map.of("error", CLIENT_MISSING, "client", AppPasswordRoles.CLIENT_ID))
                    .build()
            );
        }

        AppPasswordConfig previous = AppPasswordUtils.readConfig(realm);

        try {
            AppPasswordUtils.writeConfig(realm, config);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(e.getMessage());
        }

        AppPasswordConfig stored = AppPasswordUtils.readConfig(realm);

        if (AppPasswordRoles.needsClient(realm, stored)) {
            AppPasswordRoles.createClient(realm, stored);
            emit(OperationType.CREATE, Map.of("clientId", AppPasswordRoles.CLIENT_ID), RESOURCE, "client");
        }

        Map<String, String> renames = renames(config);
        AppPasswordRoles.sync(realm, previous, stored, renames);
        copyValues(previous, stored, renames);
        emitChanges(previous, stored);

        return stored;
    }

    @GET
    @Path("/roles")
    @Produces(MediaType.APPLICATION_JSON)
    public AppPasswordRolesDto roles() {
        AppPasswordRoles.requireRead(auth, realm);

        List<AppPasswordRoleDto> passwords = AppPasswordUtils.readConfig(realm)
            .passwords.stream()
            .map(password ->
                new AppPasswordRoleDto(password.password, AppPasswordRoles.granting(realm, password.password))
            )
            .toList();

        return new AppPasswordRolesDto(
            AppPasswordRoles.canWrite(auth, realm),
            AppPasswordRoles.client(realm) != null,
            passwords
        );
    }

    private void copyValues(AppPasswordConfig previous, AppPasswordConfig stored, Map<String, String> renames) {
        Map<String, AppPasswordConfigAttribute> before = byName(previous.passwords);
        Map<String, AppPasswordConfigAttribute> after = byName(stored.passwords);

        renames.forEach((renamed, from) -> {
            AppPasswordConfigAttribute old = before.get(from);
            AppPasswordConfigAttribute current = after.get(renamed);
            if (old == null || current == null || after.containsKey(from)) {
                return;
            }

            AppPasswordUtils.copyAttribute(session, realm, old.password, current.password);
            AppPasswordUtils.copyAttribute(session, realm, old.created, current.created);
        });

        after.forEach((name, current) -> {
            AppPasswordConfigAttribute old = before.get(name);
            if (old != null && !renames.containsKey(name)) {
                AppPasswordUtils.copyAttribute(session, realm, old.created, current.created);
            }
        });
    }

    private static Map<String, String> renames(AppPasswordConfig config) {
        Map<String, String> renames = new LinkedHashMap<>();

        if (config.passwords != null) {
            for (AppPasswordConfigAttribute item : config.passwords) {
                if (item.renamedFrom != null && !item.renamedFrom.equals(item.password)) {
                    renames.put(item.password, item.renamedFrom);
                }
            }
        }

        return renames;
    }

    private void emitChanges(AppPasswordConfig previous, AppPasswordConfig stored) {
        if (!Objects.equals(previous.enabled, stored.enabled)) {
            emit(OperationType.UPDATE, Map.of("enabled", stored.enabled), RESOURCE, "enabled");
        }

        Map<String, AppPasswordConfigAttribute> before = byName(previous.passwords);
        Map<String, AppPasswordConfigAttribute> after = byName(stored.passwords);

        for (Map.Entry<String, AppPasswordConfigAttribute> entry : after.entrySet()) {
            AppPasswordConfigAttribute old = before.get(entry.getKey());

            if (old == null) {
                emit(OperationType.CREATE, entry.getValue(), RESOURCE, "passwords", entry.getKey());
            } else if (!sameJson(old, entry.getValue())) {
                emit(OperationType.UPDATE, entry.getValue(), RESOURCE, "passwords", entry.getKey());
            }
        }

        for (Map.Entry<String, AppPasswordConfigAttribute> entry : before.entrySet()) {
            if (!after.containsKey(entry.getKey())) {
                emit(OperationType.DELETE, entry.getValue(), RESOURCE, "passwords", entry.getKey());
            }
        }

        List<String> keptBefore = before.keySet().stream().filter(after::containsKey).toList();
        List<String> keptAfter = after.keySet().stream().filter(before::containsKey).toList();

        if (!keptBefore.equals(keptAfter)) {
            emit(OperationType.UPDATE, List.copyOf(after.keySet()), RESOURCE, "passwords");
        }
    }

    private void emit(OperationType operation, Object representation, String... path) {
        adminEvent.clone(session).operation(operation).resourcePath(path).representation(representation).success();
    }

    private static Map<String, AppPasswordConfigAttribute> byName(List<AppPasswordConfigAttribute> passwords) {
        Map<String, AppPasswordConfigAttribute> map = new LinkedHashMap<>();

        if (passwords != null) {
            for (AppPasswordConfigAttribute item : passwords) {
                map.put(item.password, item);
            }
        }

        return map;
    }

    private static boolean sameJson(Object a, Object b) {
        return JsonSerialization.mapper.valueToTree(a).equals(JsonSerialization.mapper.valueToTree(b));
    }
}
