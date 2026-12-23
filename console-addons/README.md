<div align="center">
  <img src="../.internal/assets/logo.svg" alt="" width="480" align="center" />
  <h1 align="center">Keycloak Console Addons</h1>

  <p>
    A framework for composable Keycloak UI add-ons.
  </p>

  <p>
    Visit <a href="https://radicallyopensecurity.com">radicallyopensecurity.com</a> to learn more about us.
  </p>

[![Version 1.0.2](https://img.shields.io/badge/Version-1.0.2-blue)](https://github.com/radicallyopensecurity/keycloak-extensions/releases)
[![Keycloak 26.8](https://img.shields.io/badge/Keycloak-26.8-00b8e3?logo=keycloak&logoColor=white)](https://www.keycloak.org/archive/downloads-26.8.3.html)
[![Java 21](https://img.shields.io/badge/Java-21-orange?logo=openjdk)](https://adoptium.net/temurin/releases/?version=21)
[![Node 24](https://img.shields.io/badge/Node-24-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/en/download/archive/v24)

</div>

---

<p align="center">
  <a href=".internal/assets/admin-console.webp"><img src=".internal/assets/admin-console.webp" alt="The admin console" width="49%" /></a>
  <a href=".internal/assets/account-console.webp"><img src=".internal/assets/account-console.webp" alt="The account console" width="49%" /></a>
</p>

---

## Why

`Keycloak` lets an extension add pages to the account console only by shipping its own copy of the console as a theme. A realm can only use one theme, so two extensions with custom pages need a third theme that manually combines them. It also means this theme determines the version of the consoles you're running.

This project lets extensions declare their own pages as an _add-on_ to the consoles instead of a _replacement_. Extensions built this way can run side by side and the console stays the one shipped with your `Keycloak` instance.

The ultimate goal of this project is to upstream its features and retire it. Specifically, these features are needed:

- [ ] Extensions add pages on their own, and both consoles load all of them
- [ ] The account menu comes from the server instead of a static `content.json`
- [ ] Pages get the console's context: realm, token, translations and subpath
- [ ] Admin pages without DOM injection
- [ ] `PatternFly` and the console's own components shared with pages
- [ ] Theme scripts and styles that add to the parent's instead of replacing them
- [ ] An extension page as the account console's landing page
- [ ] A development server per extension

See [Upstream](#upstream) for the issues and pull requests tracking this.

---

## Compatible extensions

- [Account Dashboard](../account-dashboard)
- [App Passwords](../app-passwords)

_Please open a pull request to add your extension to the list._

## AI use

This project was written with the help of AI. Every line of code is reviewed by multiple people before it goes into a release. Documentation is written with the help of AI for drafting and correctness.

## Getting started

Download the jar from the [releases page](https://github.com/radicallyopensecurity/keycloak-extensions/releases) and put it in `Keycloak`'s `providers` folder.

Drop in any of the [compatible extensions](#compatible-extensions) in the `providers` folder.

In `Realm settings` select `keycloak-console-addons` as the account theme and the admin theme. A theme of your own works too, as long as `keycloak-console-addons` is its parent.

After a page refresh every add-on will add its pages to the ui.

### Extension developers

The [`addon-template`](../addon-template) directory is a complete extension to quickly get started from.

## Development

Install Docker, Java 21, Maven 3.10, Make and NodeJS 24, then install the project dependencies and run the development server. Java, Maven and NodeJS can be installed with [`mise`](https://mise.jdx.dev) by running `mise install` in the repository root.

```sh
make install
make dev
```

- Account: http://localhost:8080/realms/dev/account/
- Admin: http://localhost:8080/admin/dev/console/
- Username: dev
- Password: dev

The 3 extensions and the theme from the `examples` directory are loaded automatically for a complete development setup. The scripts and the theme's CSS update on reload. The extensions' pages come from their `Vite` dev servers with hot module replacement.

The server hotswaps method bodies when the `Java` code changes. A new method, field or class, or a changed signature needs `make dev` again. `make dev-reset` drops the development database.

To add a real extension, mount its jar with a compose file of your own:

```sh
COMPOSE_FILES="-f /path/to/extension.yml" make dev
```

## Testing

Run the unit and integration tests against an embedded `Keycloak`. `make e2e` runs the browser tests.

```sh
make test
make e2e
```

## Building extensions

The [`addon-template`](../addon-template) and the [`examples`](./examples) directory show full working examples.

The examples are 3 extensions and a CSS-only theme composed together: one on the console's `React`, one with its own `React` and one in `Vue`.

An extension ships its pages in a jar file. Console Addons extensions contain:

- A descriptor
- The pages' modules
- The i18n messages

The [npm package](https://www.npmjs.com/package/@radicallyopensecurity/keycloak-console-addons) provides the frontend tooling: the types of a page's props, a few helpers for writing pages and a `Vite` plugin that builds them.

### How it works

The `keycloak-console-addons` server-side extension reads the descriptor of every extension at startup: `META-INF/keycloak-console-addons.json` in each jar. It builds a list of all the pages and exposes it as a custom `REST` resource.

The `keycloak-console-addons` theme that you select in the realm settings is a child of the stock `Keycloak` themes. It adds one script to each console: `account.js` to the account console and `admin.js` to the admin console.

In the account console, `account.js` wraps the browser's `fetch`. When the console loads its `content.json`, the script adds the extensions' pages from that list to the response. The console then shows them in its menu and loads each one like its own, through a small module that hands the page its props.

The admin console has no `content.json`. Here `admin.js` adds the pages to the stock menu itself, and draws a page into the main area when its address is opened.

The consoles don't hand their token to a page. Instead, the pages sign in silently in a hidden frame on `Keycloak`'s own origin, account pages with the `console-addons` client and admin pages with `console-addons-admin`, and call APIs with that token.

The `console-addons-admin` client needs `kc-admin-api` as a default client scope.

### The descriptor

Lists the pages that the extension claims, in `META-INF/keycloak-console-addons.json`, such as the [react-shared example's](./examples/react-shared/resources/META-INF/keycloak-console-addons.json).

The descriptor follows a JSON Schema, which the package ships as `schema.json`. Point `$schema` at it and your editor completes and checks the fields:

```json
{
  "$schema": "https://unpkg.com/@radicallyopensecurity/keycloak-console-addons/schema.json",
  "pages": []
}
```

The `Vite` plugin fails the build on a descriptor that breaks the schema. At startup the server skips a page that breaks it, logs why and keeps the extension's other pages.

| Field                                                                                                                                   | Required | Default | Description                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `console`                                                                                                                               | required |         | Which console the page goes in: `account` \| `admin`.                                                                                                                       |
| `id`                                                                                                                                    | required |         | The page's unique name. An admin page lives at `#/{realm}/<id>`.                                                                                                            |
| `label`                                                                                                                                 | required |         | The message key for the menu entry.                                                                                                                                         |
| `module`                                                                                                                                | required |         | Where the page's module lives in the theme resources.                                                                                                                       |
| `group`                                                                                                                                 | optional | none    | The menu group to put the page in. Can be a stock one, like `accountSecurity`.                                                                                              |
| `styles`                                                                                                                                | optional | none    | Style sheets to load with the page.                                                                                                                                         |
| `order`                                                                                                                                 | optional | `0`     | Where the page sits in the menu. Lower comes first, ties go by `id`.                                                                                                        |
| `index`                                                                                                                                 | optional | `false` | Account only. Makes the console open on this page.                                                                                                                          |
| `roles`                                                                                                                                 | optional | none    | Client roles as `client/role`, any one of which shows the page. A trailing `*` matches every role that starts with what comes before it, like `addon-my-extension/admin-*`. |
| Admin pages also show to users who can manage the realm. This is only visual, server side validation still required in every extension. |
| `enabledBy`                                                                                                                             | optional | none    | A realm attribute with a JSON object. `"enabled": false` hides the page. A `"roles"` list adds client roles, like those in `roles`, that also show it.                      |

See the [react-shared example's descriptor](./examples/react-shared/resources/META-INF/keycloak-console-addons.json) for a full working example.

### Pages

A page is the default export of its module, a `React` component with these props:

| Prop          | Type                                  | Description                                                                                         |
| ------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `realm`       | `string`                              | The realm the page is for.                                                                          |
| `fetch`       | `(input, init?) => Promise<Response>` | Wrapped `fetch` with the page's token. Paths are relative to the realm, unless they start with `/`. |
| `t`           | `(key, values?) => string`            | Translates a message key.                                                                           |
| `subpath`     | `string`                              | The page's own route, such as `settings` for `my-page/settings`. Empty on the page itself.          |
| `navigate`    | `(subpath) => void`                   | Navigates to a subpath.                                                                             |
| `console`     | `"account" \| "admin"`                | Which console the page is in.                                                                       |
| `page`        | `ConsolePage`                         | The page's own entry from the descriptor.                                                           |
| `environment` | `ConsoleEnvironment`                  | The console's environment, such as `serverBaseUrl`.                                                 |

The [npm package](../console-addons-js) has the types, hooks and components that look like the console's. The [react-shared example](./examples/react-shared) shows how to use them in [an account page](./examples/react-shared/account/react-shared.tsx) and [an admin page](./examples/react-shared/admin/react-shared.tsx).

### Micro frontends

A page can also handle rendering by itself, with its own `React` or another framework entirely. Its module exports `mount` instead of a default component. The console hands it an element and the props, and calls `update` when the props change, such as after `navigate`. Without `update`, the page is unmounted and mounted again. The [vue example](./examples/vue/account/vue.ts) mounts itself this way.

For a `React` app with its own `React`, `mountReact` does this for you, as in the [react-bundled example](./examples/react-bundled/account/react-bundled.tsx).

### The build

The `Vite` plugin builds the pages in the descriptor into the extension's jar, as in the [react-shared example](./examples/react-shared/vite.config.ts).

The `react` option sets where a page's `React` comes from:

| Value       | Description                                                                              |
| ----------- | ---------------------------------------------------------------------------------------- |
| `"console"` | The default. Pages are components on the console's own `React`.                          |
| `"bundled"` | Pages bring their own `React` and export `mount`.                                        |
| `false`     | No `React` at all. Pages export `mount`, and the config adds its framework's own plugin. |

The [vue example's config](./examples/vue/vite.config.ts) builds without `React`.

### Custom roles

An extension that keeps its roles on a client named `addon-<name>` gets custom roles for free. The admin API at `/admin/realms/{realm}/console-addons/custom-roles/addon-<name>` lists, creates, changes and deletes roles named `custom-<name>` on that client, each holding any of the client's other roles. Admins assign a custom role to groups instead of the extension's roles one by one.

Users who can manage the realm, or who have the client's `admin-write` role, change custom roles. The `CustomRolesTab` component from the [`npm` package](../console-addons-js) puts this on a tab of an admin page.

## Upstream

- [#17769](https://github.com/keycloak/keycloak/issues/17769): pages from more than one extension in the consoles
- [#52777](https://github.com/keycloak/keycloak/issues/52777): `UiScriptProvider`, custom elements in the admin console
- [#52778](https://github.com/keycloak/keycloak/pull/52778): the pull request for `UiScriptProvider`
- [#40600](https://github.com/keycloak/keycloak/issues/40600): documentation for `content.json`
- [#52600](https://github.com/keycloak/keycloak/issues/52600): the account console's `modulePath` fix
- [#52514](https://github.com/keycloak/keycloak/issues/52514): the admin console's move to `PatternFly` 6

## License

[GPL-3.0](../LICENSE.md)
