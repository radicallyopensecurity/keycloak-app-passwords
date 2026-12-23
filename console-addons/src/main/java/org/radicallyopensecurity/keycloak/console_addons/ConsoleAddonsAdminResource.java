package org.radicallyopensecurity.keycloak.console_addons;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.io.IOException;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;
import org.keycloak.events.admin.OperationType;
import org.keycloak.events.admin.ResourceType;
import org.keycloak.models.ClientModel;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.services.resources.admin.AdminEventBuilder;
import org.keycloak.services.resources.admin.fgap.AdminPermissionEvaluator;
import org.radicallyopensecurity.keycloak.console_addons.dtos.AvailableRoleDto;
import org.radicallyopensecurity.keycloak.console_addons.dtos.CustomRoleDto;
import org.radicallyopensecurity.keycloak.console_addons.dtos.CustomRolesDto;
import org.radicallyopensecurity.keycloak.console_addons.dtos.GrantKindDto;

public class ConsoleAddonsAdminResource {

    static final String CLIENT_PREFIX = "addon-";
    static final String CUSTOM_PREFIX = "custom-";
    static final String ADMIN_READ = "admin-read";
    static final String ADMIN_WRITE = "admin-write";
    static final String GRANTS_ATTRIBUTE = "console-addons.grants";
    static final String GRANT_PREFIX = "grant.";

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final TypeReference<List<GrantKindDto>> GRANT_KINDS = new TypeReference<>() {};

    private static final Pattern NAME = Pattern.compile("^custom-[a-z0-9]+(-[a-z0-9]+)*$");
    private static final int MAX_NAME = 64;
    private static final int MAX_DESCRIPTION = 255;

    private final KeycloakSession session;
    private final RealmModel realm;
    private final AdminPermissionEvaluator auth;
    private final AdminEventBuilder adminEvent;

    public ConsoleAddonsAdminResource(
        KeycloakSession session,
        RealmModel realm,
        AdminPermissionEvaluator auth,
        AdminEventBuilder adminEvent
    ) {
        this.session = session;
        this.realm = realm;
        this.auth = auth;
        this.adminEvent = adminEvent.resource(ResourceType.CLIENT_ROLE);
    }

    @GET
    @Path("/custom-roles/{clientId}")
    @Produces(MediaType.APPLICATION_JSON)
    public CustomRolesDto list(@PathParam("clientId") String clientId) {
        ClientModel client = client(clientId);
        requireRead(client);

        List<AvailableRoleDto> available = client
            .getRolesStream()
            .filter(role -> !isCustom(role))
            .sorted(Comparator.comparing(RoleModel::getName))
            .map(role -> new AvailableRoleDto(role.getName(), role.getDescription()))
            .toList();

        List<CustomRoleDto> roles = client
            .getRolesStream()
            .filter(ConsoleAddonsAdminResource::isCustom)
            .sorted(Comparator.comparing(RoleModel::getName))
            .map(role -> dto(client, role))
            .toList();

        return new CustomRolesDto(canWrite(client), available, roles, grantKinds(client));
    }

    @POST
    @Path("/custom-roles/{clientId}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public CustomRoleDto create(@PathParam("clientId") String clientId, CustomRoleDto request) {
        ClientModel client = client(clientId);
        requireWrite(client);

        if (request == null || request.name == null) {
            throw new BadRequestException("Expected a role with a name");
        }
        if (request.name.length() > MAX_NAME || !NAME.matcher(request.name).matches()) {
            throw new BadRequestException("A custom role is named custom-, then lower case letters, digits and dashes");
        }
        if (client.getRole(request.name) != null) {
            throw new ClientErrorException("Role " + request.name + " exists", Response.Status.CONFLICT);
        }

        Set<RoleModel> composites = composites(client, request.roles);
        String description = description(request.description);
        Map<String, List<String>> grants = grants(client, request.grants);

        RoleModel role = client.addRole(request.name);
        role.setDescription(description);
        composites.forEach(role::addCompositeRole);
        storeGrants(role, grants);

        CustomRoleDto stored = dto(client, role);
        emit(OperationType.CREATE, client, stored);
        return stored;
    }

    @PUT
    @Path("/custom-roles/{clientId}/{name}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public CustomRoleDto update(
        @PathParam("clientId") String clientId,
        @PathParam("name") String name,
        CustomRoleDto request
    ) {
        ClientModel client = client(clientId);
        requireWrite(client);
        RoleModel role = customRole(client, name);

        if (request == null) {
            throw new BadRequestException("Expected a role");
        }

        Set<RoleModel> composites = composites(client, request.roles);
        String description = description(request.description);
        Map<String, List<String>> grants = grants(client, request.grants);

        if (!Objects.equals(role.getDescription(), description)) {
            role.setDescription(description);
        }

        role.getCompositesStream()
            .filter(composite -> !composites.contains(composite))
            .toList()
            .forEach(role::removeCompositeRole);
        composites.forEach(role::addCompositeRole);
        storeGrants(role, grants);

        CustomRoleDto stored = dto(client, role);
        emit(OperationType.UPDATE, client, stored);
        return stored;
    }

    @DELETE
    @Path("/custom-roles/{clientId}/{name}")
    public Response delete(@PathParam("clientId") String clientId, @PathParam("name") String name) {
        ClientModel client = client(clientId);
        requireWrite(client);
        RoleModel role = customRole(client, name);

        CustomRoleDto removed = dto(client, role);
        client.removeRole(role);
        emit(OperationType.DELETE, client, removed);
        return Response.noContent().build();
    }

    private ClientModel client(String clientId) {
        if (clientId == null || !clientId.startsWith(CLIENT_PREFIX)) {
            throw new NotFoundException();
        }

        ClientModel client = realm.getClientByClientId(clientId);
        if (client == null) {
            if (!auth.realm().canManageRealm()) {
                throw new ForbiddenException();
            }
            throw new NotFoundException();
        }
        return client;
    }

    private RoleModel customRole(ClientModel client, String name) {
        RoleModel role = name == null ? null : client.getRole(name);
        if (role == null || !isCustom(role)) {
            throw new NotFoundException();
        }
        return role;
    }

    private static Set<RoleModel> composites(ClientModel client, List<String> names) {
        Set<RoleModel> roles = new LinkedHashSet<>();
        if (names == null) {
            return roles;
        }

        for (String name : names) {
            RoleModel role = name == null ? null : client.getRole(name);
            if (role == null) {
                throw new BadRequestException("No role " + name + " on " + client.getClientId());
            }
            if (isCustom(role)) {
                throw new BadRequestException("A custom role cannot hold another custom role: " + name);
            }
            roles.add(role);
        }
        return roles;
    }

    static List<GrantKindDto> grantKinds(ClientModel client) {
        String json = client.getAttribute(GRANTS_ATTRIBUTE);
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            List<GrantKindDto> kinds = MAPPER.readValue(json, GRANT_KINDS);
            return kinds == null ? List.of() : kinds;
        } catch (IOException e) {
            return List.of();
        }
    }

    private static Map<String, List<String>> grants(ClientModel client, Map<String, List<String>> given) {
        Map<String, List<String>> clean = new TreeMap<>();
        if (given == null) {
            return clean;
        }

        Map<String, Set<String>> declared = new LinkedHashMap<>();
        for (GrantKindDto kind : grantKinds(client)) {
            Set<String> ids = new LinkedHashSet<>();
            if (kind.items != null) {
                kind.items.forEach(item -> ids.add(item.id));
            }
            declared.put(kind.kind, ids);
        }

        given.forEach((kind, ids) -> {
            Set<String> allowed = declared.get(kind);
            if (allowed == null) {
                throw new BadRequestException("No grant kind " + kind + " on " + client.getClientId());
            }
            Set<String> kept = new LinkedHashSet<>();
            for (String id : ids == null ? List.<String>of() : ids) {
                if (!allowed.contains(id)) {
                    throw new BadRequestException("No " + kind + " " + id + " on " + client.getClientId());
                }
                kept.add(id);
            }
            if (!kept.isEmpty()) {
                clean.put(kind, List.copyOf(kept));
            }
        });
        return clean;
    }

    private static void storeGrants(RoleModel role, Map<String, List<String>> grants) {
        role.getAttributes()
            .keySet()
            .stream()
            .filter(name -> name.startsWith(GRANT_PREFIX))
            .filter(name -> !grants.containsKey(name.substring(GRANT_PREFIX.length())))
            .toList()
            .forEach(role::removeAttribute);
        grants.forEach((kind, ids) -> role.setAttribute(GRANT_PREFIX + kind, ids));
    }

    private static String description(String description) {
        if (description == null || description.isBlank()) {
            return null;
        }
        String trimmed = description.trim();
        if (trimmed.length() > MAX_DESCRIPTION) {
            throw new BadRequestException("The description is longer than " + MAX_DESCRIPTION + " characters");
        }
        return trimmed;
    }

    private static boolean isCustom(RoleModel role) {
        return role.getName().startsWith(CUSTOM_PREFIX);
    }

    private static CustomRoleDto dto(ClientModel client, RoleModel role) {
        List<String> roles = role
            .getCompositesStream()
            .filter(composite -> composite.isClientRole() && client.getId().equals(composite.getContainerId()))
            .map(RoleModel::getName)
            .sorted()
            .toList();
        Map<String, List<String>> grants = new TreeMap<>();
        role.getAttributes().forEach((name, values) -> {
            if (name.startsWith(GRANT_PREFIX) && !values.isEmpty()) {
                grants.put(name.substring(GRANT_PREFIX.length()), values.stream().sorted().toList());
            }
        });
        return new CustomRoleDto(role.getName(), role.getDescription(), roles, grants);
    }

    private boolean canRead(ClientModel client) {
        return canWrite(client) || hasRole(client, ADMIN_READ);
    }

    private boolean canWrite(ClientModel client) {
        return auth.realm().canManageRealm() || hasRole(client, ADMIN_WRITE);
    }

    private void requireRead(ClientModel client) {
        if (!canRead(client)) {
            throw new ForbiddenException();
        }
    }

    private void requireWrite(ClientModel client) {
        if (!canWrite(client)) {
            throw new ForbiddenException();
        }
    }

    private boolean hasRole(ClientModel client, String name) {
        if (!auth.adminAuth().getRealm().getId().equals(realm.getId())) {
            return false;
        }
        RoleModel role = client.getRole(name);
        return role != null && auth.adminAuth().getUser().hasRole(role);
    }

    private void emit(OperationType operation, ClientModel client, CustomRoleDto representation) {
        adminEvent
            .clone(session)
            .operation(operation)
            .resourcePath("clients", client.getId(), "roles", representation.name)
            .representation(representation)
            .success();
    }
}
