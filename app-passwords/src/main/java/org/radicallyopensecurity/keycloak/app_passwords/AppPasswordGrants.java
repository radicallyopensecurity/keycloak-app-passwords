package org.radicallyopensecurity.keycloak.app_passwords;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.keycloak.models.ClientModel;
import org.keycloak.models.RoleModel;
import org.keycloak.models.UserModel;

public final class AppPasswordGrants {

    static final String ATTRIBUTE = "console-addons.grants";
    static final String KIND = "passwords";
    static final String PREFIX = "grant.";

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private AppPasswordGrants() {}

    static void declare(ClientModel client, String label, Map<String, String> items) {
        Map<String, Object> kind = Map.of(
            "kind",
            KIND,
            "label",
            label,
            "items",
            items
                .entrySet()
                .stream()
                .map(item -> Map.of("id", item.getKey(), "label", item.getValue()))
                .toList()
        );
        try {
            String json = MAPPER.writeValueAsString(List.of(kind));
            if (!json.equals(client.getAttribute(ATTRIBUTE))) {
                client.setAttribute(ATTRIBUTE, json);
            }
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    static List<RoleModel> granting(ClientModel client, String id) {
        return client
            .getRolesStream()
            .filter(role -> role.getAttributeStream(PREFIX + KIND).anyMatch(id::equals))
            .toList();
    }

    static boolean granted(ClientModel client, UserModel user, String id) {
        return granting(client, id).stream().anyMatch(user::hasRole);
    }

    static void rename(ClientModel client, String from, String to) {
        for (RoleModel role : granting(client, from)) {
            role.setAttribute(
                PREFIX + KIND,
                role
                    .getAttributeStream(PREFIX + KIND)
                    .map(id -> id.equals(from) ? to : id)
                    .distinct()
                    .toList()
            );
        }
    }

    static void remove(ClientModel client, Set<String> ids) {
        client.getRolesStream().forEach(role -> {
            List<String> current = role.getAttributeStream(PREFIX + KIND).toList();
            List<String> kept = current
                .stream()
                .filter(id -> !ids.contains(id))
                .toList();
            if (Objects.equals(current, kept)) {
                return;
            }
            if (kept.isEmpty()) {
                role.removeAttribute(PREFIX + KIND);
            } else {
                role.setAttribute(PREFIX + KIND, kept);
            }
        });
    }
}
