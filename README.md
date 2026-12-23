<div align="center">
  <img src=".internal/assets/logo.svg" alt="" width="480" align="center" />
  <h1 align="center">Keycloak Extensions</h1>

  <p>
    Monorepo containing <a href="https://keycloak.org">Keycloak</a> extensions maintained by <a href="https://radicallyopensecurity.com">Radically Open Security</a>.
  </p>

  <p>
    Visit <a href="https://radicallyopensecurity.com">radicallyopensecurity.com</a> to learn more about us.
  </p>
</div>

---

## Contents

| Component                                  | Description                                                                |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| [`console-addons`](./console-addons)       | A framework for composable Keycloak UI add-ons                             |
| [`console-addons-js`](./console-addons-js) | JavaScript toolchain for building pages in Console Addons                  |
| [`account-dashboard`](./account-dashboard) | Add-on: Show quick links to your apps in the Keycloak account console.     |
| [`app-passwords`](./app-passwords)         | Add-on: Self-service secure app passwords for Keycloak users.              |
| [`addon-template`](./addon-template)       | A starting point for add-ons with pages in the account and admin consoles. |
| [`ros-theme`](./ros-theme)                 | The Radically Open Security theme for Keycloak                             |

## Development

See each component's README for its development setup.

Every component has a `Dockerfile` with the stages:

- `lint`
- `build`
- `test`

As well as an `e2e` script that targets a specific extension. They can be run from the repository root:

```sh
docker build --target lint -f app-passwords/Dockerfile .
docker build --target build -f app-passwords/Dockerfile --output type=local,dest=. .
docker build --target test -f app-passwords/Dockerfile .
./.internal/ci/e2e.sh app-passwords
```

`e2e.sh` runs the browser tests against `Keycloak` on port `8080`.

The versions to test can be controlled through environment variables:

- `KEYCLOAK_VERSION`
- `CONSOLE_ADDONS_VERSION`
- `APP_PASSWORDS_VERSION`
- `ACCOUNT_DASHBOARD_VERSION`

Commits follow [Conventional Commits](https://www.conventionalcommits.org) and linting on commit messages is enforced.

## License

[GPL-3.0](./LICENSE.md)
