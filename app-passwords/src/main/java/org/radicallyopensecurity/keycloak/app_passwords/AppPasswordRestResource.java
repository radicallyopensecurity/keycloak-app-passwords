package org.radicallyopensecurity.keycloak.app_passwords;

import com.password4j.Argon2Function;
import com.password4j.Password;
import com.password4j.types.Argon2;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.keycloak.events.EventBuilder;
import org.keycloak.events.EventType;
import org.keycloak.models.KeycloakContext;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.UserModel;
import org.keycloak.services.cors.Cors;
import org.keycloak.services.managers.Auth;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfig;
import org.radicallyopensecurity.keycloak.app_passwords.config.AppPasswordConfigAttribute;
import org.radicallyopensecurity.keycloak.app_passwords.dtos.*;

@Provider
public class AppPasswordRestResource {

    private final KeycloakSession session;
    private static final HashBudget HASH_BUDGET = new HashBudget(System::nanoTime);
    private static final Argon2Function HASH_FUNCTION = Argon2Function.getInstance(
        65536,
        5,
        1,
        64,
        Argon2.ID,
        Argon2Function.ARGON2_VERSION_13
    );

    public AppPasswordRestResource(KeycloakSession session) {
        this.session = session;
    }

    @OPTIONS
    @Path("")
    public Response optionsRoot() {
        return Cors.builder().preflight().allowedMethods("GET", "POST", "DELETE").auth().add(Response.ok());
    }

    @GET
    @Path("")
    @Produces(MediaType.APPLICATION_JSON)
    public Response list() {
        Auth auth = AppPasswordUtils.requireAuth(session);

        Cors cors = Cors.builder().checkAllowedOrigins(auth.getToken()).auth();

        UserModel user = auth.getUser();
        KeycloakContext context = session.getContext();
        List<AppPasswordConfigAttribute> allowed = AppPasswordUtils.allowedAttributes(
            AppPasswordUtils.readConfig(auth.getRealm()),
            session,
            auth.getRealm(),
            user
        );

        EventBuilder event = new EventBuilder(context.getRealm(), session)
            .event(EventType.CUSTOM_REQUIRED_ACTION)
            .detail("operation", "keycloak-app-passwords_list")
            .user(user.getId())
            .ipAddress(context.getConnection().getRemoteAddr())
            .client(auth.getClient());

        if (allowed.isEmpty()) {
            event.error("Forbidden");
            throw new ForbiddenException();
        }

        List<AppPasswordListResponseDto> result = allowed
            .stream()
            .map(item ->
                new AppPasswordListResponseDto(item.password, user.getFirstAttribute(item.created), item.label)
            )
            .toList();

        event.success();
        return cors.add(Response.ok(result));
    }

    @POST
    @Path("")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public Response generate(AppPasswordRequestDto request) {
        Auth auth = AppPasswordUtils.requireAuth(session);
        AppPasswordValidator.validate(request);

        Cors cors = Cors.builder().checkAllowedOrigins(auth.getToken()).auth();

        UserModel user = auth.getUser();
        AppPasswordConfig config = AppPasswordUtils.readConfig(auth.getRealm());

        KeycloakContext context = session.getContext();

        EventBuilder event = new EventBuilder(context.getRealm(), session)
            .event(EventType.UPDATE_PROFILE)
            .detail("operation", "app-password-generate")
            .detail("attribute", request.name)
            .ipAddress(context.getConnection().getRemoteAddr())
            .client(auth.getClient())
            .user(user.getId());

        AppPasswordConfigAttribute attribute = AppPasswordUtils.requireAttribute(config, request.name, event, session);

        if (!config.enabled || !AppPasswordUtils.isAllowed(attribute, auth.getRealm(), user)) {
            event.error("Forbidden");
            throw new ForbiddenException();
        }

        String plainText = AppPasswordUtils.generateSecurePassword(
            attribute.length == null ? AppPasswordUtils.DEFAULT_LENGTH : attribute.length
        );

        String hashed = HASH_BUDGET.run(auth.getRealm().getId(), user.getId(), () ->
            Password.hash(plainText).addRandomSalt().with(HASH_FUNCTION).getResult()
        );

        String now = OffsetDateTime.now(ZoneOffset.UTC).toString();

        user.setSingleAttribute(attribute.password, hashed);
        user.setSingleAttribute(attribute.created, now);

        AppPasswordGenerateResponseDto result = new AppPasswordGenerateResponseDto(attribute.password, plainText, now);

        event.success();
        return cors.add(Response.ok(result).header("Cache-Control", "no-store"));
    }

    @DELETE
    @Path("")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response delete(AppPasswordRequestDto request) {
        Auth auth = AppPasswordUtils.requireAuth(session);
        AppPasswordValidator.validate(request);

        Cors cors = Cors.builder().checkAllowedOrigins(auth.getToken()).auth();

        UserModel user = auth.getUser();
        KeycloakContext context = session.getContext();
        EventBuilder event = new EventBuilder(session.getContext().getRealm(), session)
            .event(EventType.REMOVE_CREDENTIAL)
            .detail("operation", "app-password-delete")
            .detail("attribute", request.name)
            .user(user.getId())
            .ipAddress(context.getConnection().getRemoteAddr())
            .client(auth.getClient());

        AppPasswordConfig config = AppPasswordUtils.readConfig(auth.getRealm());
        AppPasswordConfigAttribute attribute = AppPasswordUtils.requireAttribute(config, request.name, event, session);

        if (!config.enabled || !AppPasswordUtils.isAllowed(attribute, auth.getRealm(), user)) {
            event.error("Forbidden");
            throw new ForbiddenException();
        }

        user.removeAttribute(attribute.password);
        user.removeAttribute(attribute.created);

        event.success();

        return cors.add(Response.noContent());
    }

    @OPTIONS
    @Path("/check")
    public Response optionsCheck() {
        return Cors.builder().preflight().allowedMethods("POST").auth().add(Response.ok());
    }

    @POST
    @Path("/check")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response check(AppPasswordCheckPasswordRequestDto request) {
        Auth auth = AppPasswordUtils.requireAuth(session);
        AppPasswordValidator.validate(request);

        Cors cors = Cors.builder().checkAllowedOrigins(auth.getToken()).auth();

        UserModel user = auth.getUser();
        AppPasswordConfig config = AppPasswordUtils.readConfig(auth.getRealm());

        KeycloakContext context = session.getContext();

        EventBuilder event = new EventBuilder(session.getContext().getRealm(), session)
            .event(EventType.CUSTOM_REQUIRED_ACTION)
            .detail("operation", "app-password-check")
            .detail("attribute", request.name)
            .user(user.getId())
            .ipAddress(context.getConnection().getRemoteAddr())
            .client(auth.getClient());

        AppPasswordConfigAttribute attribute = AppPasswordUtils.requireAttribute(config, request.name, event, session);

        if (!AppPasswordUtils.isAllowed(attribute, auth.getRealm(), user)) {
            event.error("Forbidden");
            throw new ForbiddenException();
        }

        String hash = user.getFirstAttribute(attribute.password);

        boolean verified =
            config.enabled &&
            hash != null &&
            HASH_BUDGET.run(auth.getRealm().getId(), user.getId(), () ->
                Password.check(request.password, hash).with(HASH_FUNCTION)
            );

        event.detail("verified", Boolean.toString(verified)).success();
        return cors.add(Response.ok(new AppPasswordCheckPasswordResponseDto(verified)));
    }

    @OPTIONS
    @Path("/enabled")
    public Response optionsEnabled() {
        return Cors.builder().preflight().allowedMethods("GET").auth().add(Response.ok());
    }

    @GET
    @Path("/enabled")
    @Produces(MediaType.APPLICATION_JSON)
    public Response enabled() {
        Auth auth = AppPasswordUtils.requireAuth(session);

        Cors cors = Cors.builder().checkAllowedOrigins(auth.getToken()).auth();

        UserModel user = auth.getUser();

        AppPasswordConfig config = AppPasswordUtils.readConfig(auth.getRealm());
        boolean enabled =
            config.enabled && !AppPasswordUtils.allowedAttributes(config, session, auth.getRealm(), user).isEmpty();

        return cors.add(Response.ok(new AppPasswordEnabledResponseDto(enabled)));
    }
}
