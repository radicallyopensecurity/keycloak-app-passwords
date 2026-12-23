<div align="center">
  <img src="../.internal/assets/logo.svg" alt="" width="480" align="center" />
  <h1 align="center">Keycloak Account Dashboard</h1>

  <p>
    Show quick links to your apps in the Keycloak account console.
  </p>

  <p>
    Visit <a href="https://radicallyopensecurity.com">radicallyopensecurity.com</a> to learn more about us.
  </p>

[![Version 1.0.1](https://img.shields.io/badge/Version-1.0.1-blue)](https://github.com/radicallyopensecurity/keycloak-extensions/releases)
[![Java 21](https://img.shields.io/badge/Java-21-orange?logo=openjdk)](https://adoptium.net/temurin/releases/?version=21)
[![Node 24](https://img.shields.io/badge/Node-24-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/en/download/archive/v24)
[![Keycloak 26.8](https://img.shields.io/badge/Keycloak-26.8-00b8e3?logo=keycloak&logoColor=white)](https://www.keycloak.org/archive/downloads-26.8.3.html)

</div>

---

<p align="center">
  <a href=".internal/assets/admin-console.webp"><img src=".internal/assets/admin-console.webp" alt="The admin console" width="49%" /></a>
  <a href=".internal/assets/account-console.webp"><img src=".internal/assets/account-console.webp" alt="The account console" width="49%" /></a>
</p>

---

The account console opens on a dashboard: a card per app the user may use, by category, each a link to the app. Admins arrange it on a page of its own under Console Addons in the admin console, from the realm's clients or apps written out by hand, each shown to the users with its role.

This extension was based off the [Keycloak addon template](../addon-template). Its pages run in the stock consoles through [Keycloak Console Addons](../console-addons).

## AI use

This project was written with the help of AI. Every line of code is reviewed by multiple people before it goes into a release. Documentation is written with the help of AI for drafting and correctness.

## Getting started

Download the jar from the releases page and put it in `Keycloak`'s `providers` folder, next to `keycloak-console-addons`, and restart `Keycloak`.

In the admin console, the dashboard is in the sidebar under Console Addons. It starts switched off: turn it on with the switch at the top of the page.

## How it works

Each realm keeps its settings in the realm attribute `account-dashboard.config`.

```json
{
  "version": 1,
  "enabled": true,
  "settings": {
    "showIcon": true,
    "showName": true,
    "showDescription": true,
    "collapsibleCategories": true
  },
  "apps": [
    {
      "type": "client",
      "id": "wiki",
      "clientId": "wiki"
    },
    {
      "type": "category",
      "name": "Communication",
      "apps": [
        {
          "type": "client",
          "id": "chat",
          "clientId": "rocketchat",
          "clientRoles": ["user"]
        },
        {
          "type": "custom",
          "id": "mail",
          "name": "Mail",
          "url": "https://mail.example.com",
          "description": "Webmail",
          "icon": "https://example.com/icons/mail.svg",
          "restricted": true
        }
      ]
    }
  ]
}
```

### Settings

| Field      | Description                                                                |
| ---------- | -------------------------------------------------------------------------- |
| `version`  | the settings' shape                                                        |
| `enabled`  | `true` shows the Dashboard page in the account console, `false` by default |
| `settings` | settings                                                                   |
| `apps`     | the apps to display in the dashboard                                       |

#### Settings

| Field                   | Default | Description                                                          |
| ----------------------- | ------- | -------------------------------------------------------------------- |
| `showIcon`              | `true`  | each card shows the app's icon, or just the first letter of its name |
| `showName`              | `true`  | each card shows the app's name                                       |
| `showDescription`       | `true`  | each card shows the app's description, when it has one               |
| `collapsibleCategories` | `true`  | categories can be collapsed by clicking on them                      |

#### Apps

| Field         | Types                | Description                                                                                                                                                        |
| ------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `type`        | all                  | `category`, `custom` or `client`                                                                                                                                   |
| `name`        | `category`, `custom` | the category's heading, or the app's name                                                                                                                          |
| `apps`        | `category`           | the category's apps, in order                                                                                                                                      |
| `id`          | all                  | unique: lower case letters, digits and dashes, optional for a `category` unless it is restricted                                                                   |
| `url`         | `custom`             | where the card links, `https` only                                                                                                                                 |
| `clientId`    | `client`             | reference a client id and use its name, description and home url                                                                                                   |
| `description` | `custom`             | optional, the text under the name                                                                                                                                  |
| `icon`        | `custom`, `client`   | optional, show an image icon                                                                                                                                       |
| `restricted`  | all                  | optional, `true` shows the app only to users with `user-app-<id>-read`, or a category's apps without a role of their own only to users with `user-group-<id>-read` |
| `clientRoles` | `client`             | optional, roles of the app's client, any of which shows the app                                                                                                    |

### Roles

The extension keeps its roles on the client `addon-account-dashboard`. Assign the roles to groups or users.

| Role                   | Description                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `admin-read`           | view the dashboard's settings in the admin console                                       |
| `admin-write`          | change settings, includes `admin-read`                                                   |
| `user-read`            | see the dashboard and every app without a role of its own, outside restricted categories |
| `user-app-<id>-read`   | see a specific restricted app                                                            |
| `user-group-<id>-read` | see the apps of a restricted category that have no role of their own                     |

This addon includes a Roles tab where you can create custom roles. The preview on the admin page can show the dashboard as the members of a chosen group see it.

### API Routes

The API routes are defined in the following files:

- [`AccountDashboardRestResource.java`](src/main/java/org/radicallyopensecurity/keycloak/account_dashboard/AccountDashboardRestResource.java): Routes for the account console
- [`AccountDashboardAdminResource.java`](src/main/java/org/radicallyopensecurity/keycloak/account_dashboard/AccountDashboardAdminResource.java): Routes for the admin console

## Development

Install the dependencies:

- Keycloak >= 26.8
- Java 21
- Maven >= 3.9
- NodeJS >= 24
- Docker
- Make

Then run:

```sh
make install
make dev
```

- Account: http://localhost:8080/realms/dev/account/
- Admin: http://localhost:8080/admin/dev/console/#/dev/account-dashboard
- Username: dev
- Password: dev

The pages come from `Vite`'s dev server on `5173` with hot module replacement and `Fast Refresh`. The server hotswaps method bodies when the `Java` code changes.

A changed message requires a full page reload. A full restart using `make dev` is required when making changes to the descriptor or in `Java`: when adding a new method, field or class, or changing a signture.

The debugger is available on port `8787`.

## Testing

Run the unit and integration tests against an embedded `Keycloak`. `make e2e` builds this extension and `Keycloak Console Addons` in `Docker` and runs the browser tests against them. It needs port `8080`: stop `make dev` first.

```sh
make test
make e2e
```

## License

[GPL-3.0](../LICENSE.md)
