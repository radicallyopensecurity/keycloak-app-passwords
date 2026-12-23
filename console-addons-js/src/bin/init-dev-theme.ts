#!/usr/bin/env node

import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const USAGE = 'init-dev-theme <theme folder> <extension>[=<dev server>]...'
const DEFAULT_SERVER = 'http://localhost:5173'

const [folder, ...extensions] = process.argv.slice(2)

if (!folder || !extensions.length) {
  console.error(USAGE)
  process.exit(1)
}

const parsed = extensions.map((argument) => {
  const [extension, server = DEFAULT_SERVER] = argument.split(/=(.*)/)
  return { extension, server: server.replace(/\/+$/, '') }
})

const devServers = Object.fromEntries(
  parsed.map(({ extension, server }) => [
    `${extension}/`,
    `${server}/console-addons-dev/`,
  ]),
)
const devServerScript = `globalThis.consoleAddonsDev = { ...globalThis.consoleAddonsDev, ...${JSON.stringify(devServers)} };\n`

for (const type of ['account', 'admin']) {
  const dir = path.join(folder, type)
  const themeProperties = `parent=keycloak-console-addons\nscripts=dev-server.js console-addons/${type}.js\n`

  for (const { extension } of parsed) {
    mkdirSync(path.join(dir, 'resources', extension), { recursive: true })
  }
  mkdirSync(path.join(dir, 'messages'), { recursive: true })

  writeFileSync(path.join(dir, 'theme.properties'), themeProperties)
  writeFileSync(path.join(dir, 'resources', 'dev-server.js'), devServerScript)
}
