<div align="center">
  <img src="../.internal/assets/logo.svg" alt="" width="480" align="center" />
  <h1 align="center">Keycloak Console Addons JS</h1>

  <p>
    JavaScript toolchain for building pages for <a href="https://github.com/radicallyopensecurity/keycloak-extensions/tree/main/console-addons">Keycloak Console Addons</a>.
  </p>

  <p>
    Visit <a href="https://radicallyopensecurity.com">radicallyopensecurity.com</a> to learn more about us.
  </p>

[![NPM](https://img.shields.io/npm/v/@radicallyopensecurity/keycloak-console-addons?label=NPM&logo=npm&color=cb3837)](https://www.npmjs.com/package/@radicallyopensecurity/keycloak-console-addons)
[![Node](https://img.shields.io/node/v/@radicallyopensecurity/keycloak-console-addons?label=Node&logo=nodedotjs&logoColor=white&color=339933)](https://nodejs.org/en/download)

</div>

---

See the [repository README](https://github.com/radicallyopensecurity/keycloak-extensions/tree/main/console-addons#readme) for how to set up a complete extension.

## Install

```sh
npm install --save-dev @radicallyopensecurity/keycloak-console-addons react@18 vite@7 @patternfly/react-core@5 @patternfly/react-icons@5
```

`PatternFly` is only needed if you intend to use the packaged components.

## Usage

Add the plugin to `vite.config.ts`.

```ts
import { consoleAddons } from '@radicallyopensecurity/keycloak-console-addons/vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [consoleAddons()] })
```

Write a page as the default export of its module:

```tsx
import {
  usePageData,
  type ConsolePageProps,
} from '@radicallyopensecurity/keycloak-console-addons'
import { PageFrame } from '@radicallyopensecurity/keycloak-console-addons/components'

const MyPage: React.FC<ConsolePageProps> = ({ fetch, t }) => {
  const { data, error, loading } = usePageData<App[]>(fetch, 'apps')

  return (
    <PageFrame
      title={t('appsTitle')}
      loading={loading}
      error={error && t('appsLoadError')}
    >
      <AppList apps={data} />
    </PageFrame>
  )
}

export default MyPage
```

A page with its own `React` exports `mount` instead, and the plugin needs `react: 'bundled'`:

```ts
export default defineConfig({ plugins: [consoleAddons({ react: 'bundled' })] })
```

```tsx
import { mountReact } from '@radicallyopensecurity/keycloak-console-addons/mount'
import { createRoot } from 'react-dom/client'

export const mount = mountReact(App, createRoot)
```

### Paths

Use `encodePath` to put values in a path, such as an id from the subpath:

```tsx
import { encodePath } from '@radicallyopensecurity/keycloak-console-addons'

fetch(encodePath`users/${id}`)
```

## Labels

Use `label` to show a fallback text when a message key has no translation:

```tsx
import { label } from '@radicallyopensecurity/keycloak-console-addons'

label(t, 'myPageTitle', 'My page')
```

### Components

Import components from the [components folder](https://github.com/radicallyopensecurity/keycloak-extensions/tree/main/console-addons-js/src/components) to quickly build `Keycloak` styled pages. The react-shared example shows how they can be used in an [account page](https://github.com/radicallyopensecurity/keycloak-extensions/blob/main/console-addons/examples/react-shared/account/react-shared.tsx) and an [admin page](https://github.com/radicallyopensecurity/keycloak-extensions/blob/main/console-addons/examples/react-shared/admin/react-shared.tsx).

### Descriptor schema

Use the descriptor schema to get editor autocomplete and validation for your extension's descriptor.

```json
{
  "$schema": "https://unpkg.com/@radicallyopensecurity/keycloak-console-addons/schema.json",
  "pages": []
}
```

### Development

Put the `keycloak-console-addons` jar and your extension's jar in `Keycloak`'s `providers` folder.

Add the `npm` script to your `package.json` to start a dev server with hot module replacement:

```json
{
  "scripts": {
    "dev": "init-dev-theme /opt/keycloak/themes/my-extension-dev my-extension && vite"
  }
}
```

Then start the development server.

```sh
npm run dev
```

And select the theme in the realm:

```text
Realm settings → Themes
  Account theme: my-extension-dev
  Admin theme: my-extension-dev
```

To have translation messages update on refresh, use `docker` with volume mounts. Write the theme into the project with `init-dev-theme`:

```json
{
  "scripts": {
    "dev": "init-dev-theme .dev/my-extension-dev my-extension && vite"
  }
}
```

And start a `docker` container:

```yml
services:
  keycloak:
    image: quay.io/keycloak/keycloak:26.8.0
    command: start-dev
    volumes:
      - /path/to/keycloak-console-addons.jar:/opt/keycloak/providers/keycloak-console-addons.jar
      - /path/to/my-extension/target/my-extension-DEV.jar:/opt/keycloak/providers/my-extension.jar
      - /path/to/my-extension/pages/.dev/my-extension-dev:/opt/keycloak/themes/my-extension-dev
      - /path/to/my-extension/src/main/resources/theme-resources/messages:/opt/keycloak/themes/my-extension-dev/account/messages
      - /path/to/my-extension/src/main/resources/theme-resources/messages:/opt/keycloak/themes/my-extension-dev/admin/messages
```

## License

[GPL-3.0](https://github.com/radicallyopensecurity/keycloak-extensions/blob/main/LICENSE.md)
