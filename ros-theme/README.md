<div align="center">
  <img src="../.internal/assets/logo.svg" alt="" width="480" align="center" />
  <h1 align="center">Keycloak ROS Theme</h1>

  <p>
    The Radically Open Security theme for Keycloak.
  </p>

  <p>
    Visit <a href="https://radicallyopensecurity.com">radicallyopensecurity.com</a> to learn more about us.
  </p>

[![Version 2.0.0](https://img.shields.io/badge/Version-2.0.0-blue)](https://github.com/radicallyopensecurity/keycloak-extensions/releases)
[![Keycloak 26.8](https://img.shields.io/badge/Keycloak-26.8-00b8e3?logo=keycloak&logoColor=white)](https://www.keycloak.org/archive/downloads-26.8.0.html)

</div>

---

<p align="center">
  <a href=".internal/assets/admin-console.webp"><img src=".internal/assets/admin-console.webp" alt="The admin console" width="49%" /></a>
  <a href=".internal/assets/login.webp"><img src=".internal/assets/login.webp" alt="The login page" width="49%" /></a>
</p>

---

A theme for the login page, the account console and the admin console. The login page is a terminal window over the stairs photo. The consoles are paper white in light mode and ember brown in dark mode, with the ROS orange for buttons, links and the current page.

Dark mode follows the browser when the realm allows it. A realm with dark mode off stays light throughout.

## AI use

This project was written with the help of AI. Every line of code is reviewed by multiple people before it goes into a release. Documentation is written with the help of AI for drafting and correctness.

## Dependencies

- Keycloak >= 26.8
- [Keycloak Console Addons](../console-addons)
- Bash
- Make
- zip
- inotify-tools (development only)
- Docker (development only)

## Getting started

Download the jar from the releases page and put it in `Keycloak`'s `providers` folder, next to `keycloak-console-addons`, and restart `Keycloak`.

In the admin console, select `keycloak-ros-theme` as the login, account and admin theme:

```text
Realm settings → Themes
  Login theme: keycloak-ros-theme
  Account theme: keycloak-ros-theme
  Admin theme: keycloak-ros-theme
```

To redirect visitors of the server's root to the account console, set the environment variable `KC_SPI_THEME_WELCOME_THEME` to `keycloak-ros-theme`. Do this after bootstrapping `Keycloak`: the bootstrap page lives in the default `welcome` theme, which this one replaces.

## How it works

The account and admin themes extend `keycloak-console-addons`, the login theme extends `keycloak.v2`. All of them load one stylesheet, `css/ros.css`, merged from:

- `src/shared/styles/config/ros.css`: the palette and the light and dark values built from it.
- `src/shared/styles/config/patternfly.css`: the `PatternFly` global tokens those values feed, plus the masthead, sidebar and buttons.
- `src/shared/styles/config/login.css`: the terminal window, the background photo and the logo above it.

`src/shared/images` holds the logos and favicons, copied into every theme's resources. `logo.svg` has white lettering for dark backgrounds, `logo-on-light.svg` dark lettering for light ones.

Dark values sit under `.pf-v5-theme-dark`, the class `Keycloak` puts on the page when dark mode applies.

## Development

```sh
make dev
```

- Account: http://localhost:8080/realms/dev/account/
- Admin: http://localhost:8080/admin/dev/console/
- Username: dev
- Password: dev

`make dev` builds the theme, starts `Keycloak` with it and rebuilds on every change below `src`. Theme caching is off, so a page reload shows the change. It needs the `Keycloak Console Addons` jar: build it with `make build-dev` in [`console-addons`](../console-addons), or point `CONSOLE_ADDONS_JAR` at a released one.

`make dev-reset` drops the development database.

## Building

```sh
make
```

The jar lands in `dist/keycloak-ros-theme.jar`.

## License

[GPL-3.0](../LICENSE.md)
