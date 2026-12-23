package org.radicallyopensecurity.keycloak.console_addons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.networknt.schema.Error;
import com.networknt.schema.Schema;
import com.networknt.schema.SchemaRegistry;
import com.networknt.schema.SpecificationVersion;
import com.networknt.schema.path.NodePath;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.jboss.logging.Logger;
import org.keycloak.models.ClientModel;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.models.UserModel;
import org.radicallyopensecurity.keycloak.console_addons.dtos.Console;
import org.radicallyopensecurity.keycloak.console_addons.dtos.ConsolePageDto;

public class ConsoleAddonsUtils {

    static final String DESCRIPTOR = "META-INF/keycloak-console-addons.json";
    static final String DESCRIPTOR_SCHEMA = "META-INF/keycloak-console-addons/schema.json";
    static final String RESOURCES = "theme-resources/resources/";

    private static final Logger logger = Logger.getLogger(ConsoleAddonsUtils.class);

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String ENABLED = "enabled";
    private static final String WILDCARD = "*";
    private static final String ROLES = "roles";
    private static final String ROLE_REFERENCE = "[^/]+(/[^/]+)*/([^/*]+\\*?|\\*)";
    private static final Schema SCHEMA = loadSchema();

    private static Schema loadSchema() {
        try (InputStream in = ConsoleAddonsUtils.class.getClassLoader().getResourceAsStream(DESCRIPTOR_SCHEMA)) {
            return SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12).getSchema(in);
        } catch (IOException e) {
            throw new RuntimeException("Failed to read " + DESCRIPTOR_SCHEMA, e);
        }
    }

    static List<ConsolePageDto> loadPages(ClassLoader loader) {
        List<ConsolePageDto> pages = new ArrayList<>();

        try {
            for (URL url : Collections.list(loader.getResources(DESCRIPTOR))) {
                try (InputStream in = url.openStream()) {
                    List<ConsolePageDto> found = validPages(MAPPER.readTree(in), url.toString());
                    found.forEach(page -> page.version = version(loader, page));
                    pages.addAll(found);
                } catch (IOException e) {
                    logger.errorf(e, "Skipping console pages descriptor %s", url);
                }
            }
        } catch (IOException e) {
            throw new RuntimeException("Failed to list " + DESCRIPTOR, e);
        }

        return unique(pages);
    }

    static String version(ClassLoader loader, ConsolePageDto page) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            List<String> files = new ArrayList<>();
            files.add(page.module);
            if (page.styles != null) {
                files.addAll(page.styles);
            }
            for (String file : files) {
                try (InputStream in = loader.getResourceAsStream(RESOURCES + file)) {
                    if (in == null) {
                        return null;
                    }
                    digest.update(in.readAllBytes());
                } catch (IOException e) {
                    return null;
                }
            }
            return HexFormat.of().formatHex(digest.digest()).substring(0, 12);
        } catch (NoSuchAlgorithmException e) {
            return null;
        }
    }

    static List<ConsolePageDto> validPages(JsonNode descriptor, String source) {
        Map<Integer, List<String>> problems = new HashMap<>();

        for (Error error : SCHEMA.validate(descriptor)) {
            NodePath location = error.getInstanceLocation();
            if (location.getNameCount() < 2 || !(location.getElement(1) instanceof Integer index)) {
                logger.errorf("Skipping console pages descriptor %s: %s", source, error.getMessage());
                return List.of();
            }
            problems.computeIfAbsent(index, key -> new ArrayList<>()).add(error.getMessage());
        }

        List<ConsolePageDto> valid = new ArrayList<>();
        JsonNode pages = descriptor.path("pages");

        for (int index = 0; index < pages.size(); index++) {
            if (problems.containsKey(index)) {
                logger.errorf("Skipping console page from %s: %s", source, String.join(", ", problems.get(index)));
                continue;
            }

            try {
                valid.add(MAPPER.treeToValue(pages.get(index), ConsolePageDto.class));
            } catch (IOException e) {
                logger.errorf(e, "Skipping console page from %s", source);
            }
        }

        return valid;
    }

    static List<ConsolePageDto> unique(List<ConsolePageDto> pages) {
        Set<String> seen = new HashSet<>();
        List<ConsolePageDto> result = new ArrayList<>();

        for (ConsolePageDto page : pages) {
            if (seen.add(page.console + "/" + page.id)) {
                result.add(page);
            } else {
                logger.errorf("Skipping duplicate console page %s/%s", page.console, page.id);
            }
        }

        return result;
    }

    static List<ConsolePageDto> forConsole(List<ConsolePageDto> pages, Console console) {
        return pages
            .stream()
            .filter(page -> page.console == console)
            .sorted(
                Comparator.comparingInt((ConsolePageDto page) -> page.order == null ? 0 : page.order).thenComparing(
                    page -> page.id
                )
            )
            .toList();
    }

    static boolean isEnabled(ConsolePageDto page, String json) {
        if (page.enabledBy == null || json == null || json.isBlank()) {
            return true;
        }

        try {
            JsonNode node = MAPPER.readTree(json);
            if (!node.isObject()) {
                return hidden(page, "is not a JSON object");
            }

            JsonNode value = node.path(ENABLED);
            if (!value.isMissingNode() && !value.isNull() && !value.isBoolean()) {
                return hidden(page, "has an enabled that is not true or false");
            }

            return !value.isBoolean() || value.asBoolean();
        } catch (IOException e) {
            return hidden(page, "is not JSON");
        }
    }

    static List<String> switchRoles(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }

        try {
            JsonNode roles = MAPPER.readTree(json).path(ROLES);
            if (!roles.isArray()) {
                return List.of();
            }

            List<String> names = new ArrayList<>();
            for (JsonNode role : roles) {
                if (role.isTextual() && role.asText().matches(ROLE_REFERENCE)) {
                    names.add(role.asText());
                }
            }
            return names;
        } catch (IOException e) {
            return List.of();
        }
    }

    static boolean hasRole(RealmModel realm, UserModel user, String reference) {
        int slash = reference.lastIndexOf('/');
        String clientId = reference.substring(0, slash);
        String name = reference.substring(slash + 1);

        ClientModel client = realm.getClientByClientId(clientId);
        if (client == null) {
            logger.warnf("Client %s of role %s does not exist in realm %s", clientId, reference, realm.getName());
            return false;
        }

        if (name.endsWith(WILDCARD)) {
            String prefix = name.substring(0, name.length() - WILDCARD.length());
            return client
                .getRolesStream()
                .filter(role -> role.getName().startsWith(prefix))
                .anyMatch(user::hasRole);
        }

        RoleModel role = client.getRole(name);
        if (role == null) {
            logger.warnf("Role %s does not exist in realm %s", reference, realm.getName());
            return false;
        }

        return user.hasRole(role);
    }

    private static boolean hidden(ConsolePageDto page, String problem) {
        logger.warnf("Realm attribute %s %s, page %s/%s is hidden", page.enabledBy, problem, page.console, page.id);
        return false;
    }
}
