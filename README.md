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

## Releases

A push to `main` runs the Build workflow. After checks pass, the release job commits version updates and changelogs, pushes component tags, then pushes a separate `release-YYYY-MM-DD` tag to start `release.yml`. Additional releases on the same UTC day use a numeric suffix. The template is checked but has no release.

| Component | First component tag | Distribution |
| --- | --- | --- |
| App passwords | `app-passwords-2.0.0` | GitHub JAR |
| ROS theme | `ros-theme-2.0.0` | GitHub JAR |
| Console addons | `console-addons-1.0.0` | GitHub JAR |
| Account dashboard | `account-dashboard-1.0.0` | GitHub JAR |
| Console addons JS | `console-addons-js-1.0.0` | npm and GitHub release notes |

Before the first push, configure both environments:

1. In GitHub, add a write-enabled repository deploy key and store its private key as `DEPLOY_KEY` in the `release` environment. Allow the key to push release commits to `main` and create tags.
2. In the npm settings for `@radicallyopensecurity/keycloak-console-addons`, add a GitHub Actions trusted publisher for `radicallyopensecurity/keycloak-extensions`, workflow filename `release.yml`, environment `npm`, with publish permission. Allow release tags in the GitHub `npm` environment. The workflow uses OIDC without a stored npm token.

After the first component tags, Commitizen calculates each version from conventional commits and the paths in that component's `.cz.toml`. Preview the next release with `./.internal/ci/changed-components.sh` in a full checkout with the release tools installed. To retry publication, run the Release workflow with the existing `release-*` tag. The npm step skips an already published version.
