<div align="center">
  <img src="../.internal/assets/logo.svg" alt="" width="480" align="center" />
  <h1 align="center">Keycloak Addon Template</h1>

  <p>
    A starting point for <a href="https://keycloak.org">Keycloak</a> extensions with pages in the account and admin consoles.
  </p>

  <p>
    Visit <a href="https://radicallyopensecurity.com">radicallyopensecurity.com</a> to learn more about us.
  </p>

[![Java 21](https://img.shields.io/badge/Java-21-orange?logo=openjdk)](https://adoptium.net/temurin/releases/?version=21)
[![Node 24](https://img.shields.io/badge/Node-24-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/en/download/archive/v24)
[![Keycloak 26.8](https://img.shields.io/badge/Keycloak-26.8-00b8e3?logo=keycloak&logoColor=white)](https://www.keycloak.org/archive/downloads-26.8.0.html)

</div>

---

The template is a small but complete extension: a page in the account console, a page in the admin console and the `Java` routes behind them, with the build and tests around them. Its pages run in the stock consoles through [Keycloak Console Addons](../console-addons).

It follows the other extensions in this repository: settings in a versioned realm attribute, a client of its own holding the extension's roles, admin pages for `manage-realm` or the extension's admin roles, and account pages for the users with one of its user roles.

The example feature is a greeting with notices. Admins set the greeting and the notices; users see the greeting and the notices their roles allow.

## AI use

This project was written with the help of AI. Every line of code is reviewed by multiple people before it goes into a release. Documentation is written with the help of AI for drafting and correctness.

## Dependencies

- Keycloak >= 26.8
- [Keycloak Console Addons](../console-addons)
- Java 21
- Maven >= 3.9
- NodeJS >= 24
- Make
- Docker (development only)

## Getting started

Copy `addon-template` to a directory beside it, add the directory to the `modules` of the root `pom.xml`, then rename the example to your extension. With `my-addon` as the new name:

| Where                                                              | Template                                            | Becomes                                    |
| ------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------ |
| `pom.xml`                                                          | `keycloak-addon-template`                           | `keycloak-my-addon`                        |
| `js/package.json`, the descriptor's `module` and `styles` paths    | `keycloak-addon-template`                           | `keycloak-my-addon`                        |
| `src/main/java`                                                    | package `...keycloak.template`, classes `Template*` | package `...keycloak.my_addon`, `MyAddon*` |
| the factories' `ID`, the routes and the descriptor's page `id`     | `template`                                          | `my-addon`                                 |
| `TemplateRoles.CLIENT_ID`, the descriptor's `roles`, both realms   | `addon-template`                                    | `addon-my-addon`                           |
| `TemplateUtils.ATTRIBUTE` and `PAGE`, the descriptor's `enabledBy` | `template.config`, `template.account`               | `my-addon.config`, `my-addon.account`      |
| `messages_en.properties` and the pages                             | `template*` keys                                    | `myAddon*` keys                            |
| `js/account`, `js/admin`                                           | `template.tsx`                                      | `my-addon.tsx`                             |
| `docker-compose.yml`, `e2e/docker-compose.yml`, `.internal`        | `keycloak-addon-template`                           | `keycloak-my-addon`                        |
| `Dockerfile`, `Makefile`                                           | `addon-template`                                    | `my-addon`                                 |

Every `Dockerfile` copies each module's `pom.xml` and the root `.dockerignore` skips each module's built resources: add a line for yours to all of them. The scripts in the root `.internal/ci` and the workflows in `.github` name the components: add yours there to have it checked, and give it a `.cz.toml` like the other extensions and add it to `changed-components.sh`, `release-tags.sh` and `build-release.sh` to have it released.

To build the extension outside this repository, replace the `parent` in `pom.xml` with the root `pom.xml`'s properties, `dependencyManagement` and `build`, and the `file:` dependency in `js/package.json` with a published version of `@radicallyopensecurity/keycloak-console-addons`.

`make build-prod` puts the jar in `target`. Put it in `Keycloak`'s `providers` folder, next to `keycloak-console-addons`, and restart `Keycloak`.

In the admin console, the page is in the sidebar under Console Addons. The extension starts off in every realm: turn it on with the switch at the top of the page. Users then find theirs on the Template page of the account console.

## How it works

Each realm keeps its settings in the realm attribute `template.config`. A realm without one gets the defaults.

```json
{
  "version": 1,
  "enabled": true,
  "greeting": "Welcome",
  "notices": [
    { "id": "maintenance", "text": "Maintenance on Saturday." },
    { "id": "staff", "text": "The staff meeting moved.", "restricted": true }
  ]
}
```

Saving the settings also writes the realm attribute `template.account`, which Console Addons reads to show or hide the account page.

### Settings

| Field      | Description                                                                    |
| ---------- | ------------------------------------------------------------------------------ |
| `version`  | the settings' shape; a release refuses a newer one than it knows               |
| `enabled`  | `false`, the default, takes the account page away and closes the account route |
| `greeting` | the account page's heading                                                     |
| `notices`  | `id`, lower case letters, digits and dashes, `text` and `restricted`           |

### Roles

The extension keeps its roles on the client `addon-template`.

| Role               | Description                                                      |
| ------------------ | ---------------------------------------------------------------- |
| `admin-read`       | view the settings in the admin console                           |
| `admin-write`      | change them, includes `admin-read`                               |
| `user-read`        | see the account page and the notices without a role of their own |
| `user-notice-<id>` | see a restricted notice, one role per notice, made with it       |

`manage-realm` counts as both admin roles but gives no user role. Assign the roles to groups or users.

This addon includes a Roles tab where you can create custom roles.

The client keeps the version of its roles in its attribute `roles.version`, so a later release can change them once per realm.

### API Routes

The API routes are defined in the following files:

- [`TemplateRestResource.java`](src/main/java/org/radicallyopensecurity/keycloak/template/TemplateRestResource.java): Routes for the account console
- [`TemplateAdminResource.java`](src/main/java/org/radicallyopensecurity/keycloak/template/TemplateAdminResource.java): Routes for the admin console

## Development

```sh
make install
make dev
```

- Account: http://localhost:8080/realms/dev/account/
- Admin: http://localhost:8080/admin/dev/console/#/dev/template
- Username: dev
- Password: dev

`make dev` loads `Keycloak Console Addons` from `../console-addons/target`, built there with `make build-dev`, or the jar in `CONSOLE_ADDONS_JAR`.

The pages come from `Vite`'s dev server on `5173` with hot module replacement and `Fast Refresh`. The server hotswaps method bodies when the `Java` code changes.

A changed message requires a full page reload. A full restart using `make dev` is required when making changes to the descriptor or in `Java`: when adding a new method, field or class, or changing a signature.

`make dev-reset` drops the development database. The debugger is available on port `8787`.

## Testing

Run the unit and integration tests against an embedded `Keycloak`. `make e2e` builds this extension and `Keycloak Console Addons` in `Docker` and runs the browser tests against them. It needs port `8080`: stop `make dev` first.

```sh
make test
make e2e
```

`make lint` runs the same checks as the pull request workflow.

## License

[GPL-3.0](./LICENSE.md)
