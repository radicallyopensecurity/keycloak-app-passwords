<div align="center">
  <img src="../.internal/assets/logo.svg" alt="" width="480" align="center" />
  <h1 align="center">Keycloak App Passwords</h1>

  <p>
    Self-service secure app passwords for Keycloak users.
  </p>

  <p>
    Visit <a href="https://radicallyopensecurity.com">radicallyopensecurity.com</a> to learn more about us.
  </p>

[![Version 2.0.0](https://img.shields.io/badge/Version-2.0.0-blue)](https://github.com/radicallyopensecurity/keycloak-extensions/releases)
[![Java 21](https://img.shields.io/badge/Java-21-orange?logo=openjdk)](https://adoptium.net/temurin/releases/?version=21)
[![Node 24](https://img.shields.io/badge/Node-24-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/en/download/archive/v24)
[![Keycloak 26.8](https://img.shields.io/badge/Keycloak-26.8-00b8e3?logo=keycloak&logoColor=white)](https://www.keycloak.org/archive/downloads-26.8.0.html)

</div>

---

<p align="center">
  <a href=".internal/assets/admin-console.webp"><img src=".internal/assets/admin-console.webp" alt="The admin console" width="49%" /></a>
  <a href=".internal/assets/account-console.webp"><img src=".internal/assets/account-console.webp" alt="The account console" width="49%" /></a>
</p>

---

Users make their own app passwords in the account console: a generated password per app, such as mail, shown once and kept as a hash in a user attribute. Admins choose which app passwords exist and who may have each on a page of its own under Console Addons in the admin console.

This extension was based off the [Keycloak addon template](../addon-template). Its pages run in the stock consoles through [Keycloak Console Addons](../console-addons).

## AI use

This project was written with the help of AI. Every line of code is reviewed by multiple people before it goes into a release. Documentation is written with the help of AI for drafting and correctness.

## Getting started

Download the jar from the releases page and put it in `Keycloak`'s `providers` folder, next to [`keycloak-console-addons`](../console-addons/). Then restart `Keycloak`.

In the admin console, the settings are in the sidebar under Console Addons. Users find their app passwords on the App passwords page of the account console.

This add-on creates passwords through user attributes on the user profile. To actually use them external tooling is needed. At Radically Open Security we federate the app passwords to [LDAP](#ldap) and make them available to `postfix` and `dovecot`.

## How it works

Each realm keeps its settings in the realm attribute `app-passwords.config`.

```json
{
  "version": 1,
  "enabled": true,
  "passwords": [
    {
      "password": "emailPassword",
      "created": "emailPasswordCreated",
      "label": "Mail",
      "length": 32
    }
  ]
}
```

### Settings

| Field       | Description                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`   | the settings' shape                                                                                                                                  |
| `enabled`   | `false`, the default, takes the App passwords page out of the account console; the API then refuses to generate or delete passwords, and checks fail |
| `passwords` | the app passwords users can make, in order                                                                                                           |

#### Passwords

| Field      | Description                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| `password` | the user attribute holding the hash, also the name clients use                                        |
| `created`  | the user attribute holding when it was made                                                           |
| `label`    | optional, shown to users; without it, the `appPasswordItem<Password>` message or the attribute's name |
| `length`   | optional, length of a generated password, 14 to 256, 32 without it                                    |

### Roles

The extension keeps its roles on the client `addon-app-passwords`.

| Role          | Description                            |
| ------------- | -------------------------------------- |
| `admin-read`  | view the settings in the admin console |
| `admin-write` | change settings includes `admin-read`  |

This addon includes a Roles tab where you can create custom roles. A custom role grants app passwords.

### Access and storage

The account page signs in through the `console-addons` client. The account API accepts tokens issued to this enabled client by default. For one additional trusted application, set the realm attribute `app-passwords.additional-client` to its exact client ID. Remove that attribute to return to the default. Review existing API callers before upgrading. Each user still needs the relevant password grant. When reviewing grants, check the role on `addon-app-passwords`, including inherited roles.

Before enabling a password, declare **both** the hash and creation timestamp under Realm settings → User profile. Set View and Edit to Admin only. The add-on hides entries without protected fields. Before renaming, declare the destination fields with the same permissions and keep the original fields protected. A rename copies values and leaves the originals in place. Retire old mappings and remove obsolete values after verifying the migration. Changing permissions does not invalidate previously stored values.

Generation and verification share two concurrent hashing slots per server process. Each realm/user pair can start 20 hash operations per fixed one-minute window per process. Each window tracks at most 4,096 pairs. Excess work returns HTTP 429 with a 60-second retry delay. Budget heap for two simultaneous hashes plus Keycloak and JVM overhead. For a cluster, enforce any shared quota at the gateway and validate capacity before rollout.

### Revocation procedure

Revoking a grant changes access to the add-on. External consumers may continue to use stored values. On account recovery, account disablement or removal of the last relevant grant:

1. Suspend access at downstream services during the change. For recovery or disablement, include all app passwords. For a grant change, include the affected passwords.
2. Clear the affected hashes and timestamps in the authoritative store, including any old names retained after a rename. Check replication to each mapped directory and invalidate downstream caches and sessions.
3. Verify that every consumer has stopped accepting the retired credentials. Record the completion time and affected services without recording secrets. Restore access only for eligible users with newly generated credentials.

### API Routes

The API routes are defined in the following files:

- [`AppPasswordRestResource.java`](src/main/java/org/radicallyopensecurity/keycloak/app_passwords/AppPasswordRestResource.java): Routes for the account console
- [`AppPasswordAdminResource.java`](src/main/java/org/radicallyopensecurity/keycloak/app_passwords/AppPasswordAdminResource.java): Routes for the admin console

### LDAP

This extension was built for [Radically Open Security](https://radicallyopensecurity.com) to let `dovecot` and `postfix` authenticate with a password separate from the `Keycloak` credentials through LDAP.

Each app password's attribute needs an attribute in an auxiliary class that the federation adds to users.

The development directory defines `emailPassword` and the class `appPasswordUser` with [`app-passwords.ldif`](.internal/openldap/app-passwords.ldif), loaded by [`add-schema.sh`](.internal/openldap/add-schema.sh).

#### Production checks

- Require LDAPS or StartTLS with certificate and hostname verification. Restrict directory access to the required hosts and block anonymous access to credential attributes.
- Use dedicated service accounts with unique secrets. Limit the federation account to required attributes and grant each mail service only the reads it needs. Keep regular login credentials separate from app-password attributes.
- Verify directory ACLs, encrypted connections and revocation propagation with the directory administrator before enabling users.

#### Local development only

The following example uses the disposable Compose directory, plaintext transport and a development administrator. Keep the published port on loopback. Never use these credentials or connection settings in production.

```text
Realm settings → User federation → Add LDAP providers
  Connection URL: ldap://openldap:1389
  Bind DN: cn=admin,dc=example,dc=org
  Bind credentials: admin
  Edit mode: Writable
  Users DN: ou=users,dc=example,dc=org
  User object classes: inetOrgPerson, organizationalPerson, appPasswordUser
```

```text
User federation → ldap → Mappers → Add mapper
  Name: emailPasswordMapper
  Mapper type: user-attribute-ldap-mapper
  User Model Attribute: emailPassword
  LDAP Attribute: emailPassword
```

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
- Admin: http://localhost:8080/admin/dev/console/#/dev/app-passwords
- Username: dev
- Password: dev

The debugger is available on port `8787`.

The pages come from `Vite`'s dev server on `5173` with hot module replacement and `Fast Refresh`. The server hotswaps method bodies when the `Java` code changes.

A changed message requires a full page reload. A full restart using `make dev` is required when making changes to the descriptor or in `Java`: when adding a new method, field or class, or changing a signature.

`OpenLDAP` runs beside `Keycloak` on `1389`, as `cn=admin,dc=example,dc=org` with password `admin`.

Users created in `Keycloak` are automatically written to `OpenLDAP`. See the helper scripts for how to query `Keycloak` and `OpenLDAP`:

- [`bearer.sh`](.internal/keycloak/bearer.sh)
- [`search-all.sh`](.internal/openldap/search-all.sh)

To reset the development databases:

```sh
make dev reset
```

## Testing

Run the unit and integration tests against an embedded `Keycloak`. `make e2e` builds this extension and `Keycloak Console Addons` in `Docker` and runs the browser tests against them. It needs port `8080`: stop `make dev` first.

```sh
make test
make e2e
```

## License

[GPL-3.0](../LICENSE.md)
