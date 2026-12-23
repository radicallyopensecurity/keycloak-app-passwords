import react from '@vitejs/plugin-react'
import Ajv2020, { type ErrorObject } from 'ajv/dist/2020.js'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { getProperties } from 'properties-file'
import type { Plugin, PluginOption } from 'vite'
import { licenseNotices } from './license-notices.js'

export { licenseNotices } from './license-notices.js'

export type ConsoleAddonsOptions = {
  resources?: string
  react?: 'console' | 'bundled' | false
  devPort?: number
}

type Descriptor = {
  pages: {
    console: string
    id: string
    label: string
    group?: string
    module: string
  }[]
}

const validateDescriptor = new Ajv2020({ allErrors: true }).compile<Descriptor>(
  JSON.parse(
    readFileSync(new URL('../../schema.json', import.meta.url), 'utf8'),
  ),
)

const readMessages = (file: string) =>
  existsSync(file) ? getProperties(readFileSync(file)) : {}

const describeProblem = (error: ErrorObject) => {
  if (error.keyword === 'additionalProperties') {
    return `${error.instancePath || '/'}: no field ${error.params.additionalProperty}`
  }
  if (error.keyword === 'false schema') {
    return `${error.instancePath}: not for this console`
  }
  return `${error.instancePath || '/'}: ${error.message}`
}

const pageEntries = (root: string, extension: string, resources: string) => {
  const file = path.join(resources, 'META-INF/keycloak-console-addons.json')
  if (!existsSync(file)) {
    throw new Error(`console-addons: no ${file}`)
  }

  const descriptor: unknown = JSON.parse(readFileSync(file, 'utf8'))
  if (!validateDescriptor(descriptor)) {
    const problems = (validateDescriptor.errors ?? [])
      .filter((error) => error.keyword !== 'if')
      .map(describeProblem)
    throw new Error(`console-addons: ${file}\n  ${problems.join('\n  ')}`)
  }

  const messages = readMessages(
    path.join(resources, 'theme-resources/messages/messages_en.properties'),
  )
  const problems: string[] = []
  const entries: Record<string, string> = {}

  for (const page of descriptor.pages) {
    const name = `${page.console}/${page.id}`
    for (const key of [page.label, page.group]) {
      if (key && !(key in messages)) {
        problems.push(`${name}: no message ${key} in messages_en.properties`)
      }
    }

    const prefix = `${extension}/`
    if (!page.module.startsWith(prefix) || !page.module.endsWith('.js')) {
      problems.push(`${name}: the module is ${prefix}<path>.js`)
      continue
    }

    const modulePath = page.module.slice(prefix.length, -'.js'.length)
    const source = [
      `${modulePath}.tsx`,
      `${modulePath}/index.tsx`,
      `${modulePath}.ts`,
      `${modulePath}/index.ts`,
    ]
      .map((candidate) => path.join(root, candidate))
      .find((candidate) => existsSync(candidate))
    if (!source) {
      problems.push(
        `${name}: no ${modulePath}.tsx or ${modulePath}/index.tsx for ${page.module}`,
      )
      continue
    }
    entries[modulePath] = source
  }

  if (problems.length) {
    throw new Error(`console-addons: ${file}\n  ${problems.join('\n  ')}`)
  }
  return entries
}

const extensionOf = (root: string, options: ConsoleAddonsOptions) => ({
  extension: JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
    .name as string,
  resources: path.resolve(root, options.resources ?? '../src/main/resources'),
})

const build = (options: ConsoleAddonsOptions): Plugin => {
  return {
    name: 'keycloak-console-addons',
    config(config, { command }) {
      const root = path.resolve(config.root ?? process.cwd())
      const { extension, resources } = extensionOf(root, options)

      return {
        ...(command === 'build'
          ? { define: { 'process.env.NODE_ENV': JSON.stringify('production') } }
          : {}),
        resolve: {
          dedupe: ['react', 'react-dom', '@patternfly/react-core'].filter(
            (name) => existsSync(path.join(root, 'node_modules', name)),
          ),
        },
        build: {
          outDir: path.join(resources, 'theme-resources/resources', extension),
          emptyOutDir: true,
          target: 'es2022',
          lib: {
            entry: pageEntries(root, extension, resources),
            formats: ['es'],
            cssFileName: 'pages',
          },
          rollupOptions: {
            external:
              (options.react ?? 'console') === 'console'
                ? ['react', 'react/jsx-runtime', 'react-dom']
                : [],
            output: { chunkFileNames: 'shared/[name]-[hash].js' },
          },
        },
      }
    },
  }
}

const DEV_PATH = '/console-addons-dev/'

const PREAMBLE = react.preambleCode.replace('__BASE__', '/')

const devServer = (options: ConsoleAddonsOptions): Plugin => {
  let root = ''
  let entries: Record<string, string> = {}
  const port = options.devPort ?? 5173
  const bundledReact = options.react !== false

  return {
    name: 'keycloak-console-addons-dev',
    apply: 'serve',
    config(config) {
      root = path.resolve(config.root ?? process.cwd())
      const { extension, resources } = extensionOf(root, options)
      entries = pageEntries(root, extension, resources)
      return {
        server: {
          host: '127.0.0.1',
          port,
          strictPort: true,
          origin: `http://localhost:${port}`,
        },
        optimizeDeps: {
          entries: Object.values(entries).map((source) =>
            path.relative(root, source),
          ),
        },
      }
    },
    resolveId: (id) => (id.startsWith(DEV_PATH) ? id : undefined),
    load(id) {
      if (!id.startsWith(DEV_PATH)) {
        return
      }
      const name = id.slice(DEV_PATH.length).replace(/\.js$/, '')
      if (name === 'preamble') {
        return PREAMBLE
      }
      const source = Object.hasOwn(entries, name) ? entries[name] : undefined
      if (!source) {
        return
      }
      const page = JSON.stringify(
        `/${path.relative(root, source).split(path.sep).join('/')}`,
      )
      if (!bundledReact) {
        return `export * from ${page};`
      }
      return `import "${DEV_PATH}preamble.js";
import * as page from ${page};
import { createRoot } from "react-dom/client";
import { mountReact } from "@radicallyopensecurity/keycloak-console-addons/mount";
export const mount = page.mount ?? mountReact(page.default, createRoot);`
    },
  }
}

export const consoleAddons = (
  options: ConsoleAddonsOptions = {},
): PluginOption[] => {
  return options.react === false
    ? [build(options), devServer(options), licenseNotices()]
    : [react(), build(options), devServer(options), licenseNotices()]
}
