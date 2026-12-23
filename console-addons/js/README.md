# keycloak-console-addons-loader

The scripts the `keycloak-console-addons` theme adds to the stock consoles. They add the extensions' pages to the menus, load the pages and sign them in.

The loader is not published. It builds into `src/main/resources/theme-resources/resources/console-addons` and ships in the jar. `make build-js` in the repository root builds it together with the [npm package](../../console-addons-js), which has to be built first.

## Install

```sh
npm install
```

## Build

```sh
npm run build
```

### Watch

```sh
npm run watch
```

## License

[GPL-3.0](../../LICENSE.md)
