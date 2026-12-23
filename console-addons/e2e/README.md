# keycloak-console-addons-e2e

End-to-end tests for Keycloak Console Addons.

## Install

```sh
npm install
```

## From root

From the [root directory](../) run the script to start `Keycloak` and the e2e tests.

```sh
make e2e
```

## Manually

Keycloak must be running on `http://localhost:8080`.

### Headless

```sh
npm test
```

### With GUI

```sh
npm run open
```

## License

[GPL-3.0](../LICENSE.md)
