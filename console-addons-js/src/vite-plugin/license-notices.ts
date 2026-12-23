import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

type Manifest = {
  name?: string
  version?: string
  license?: string
  repository?: string | { url?: string; directory?: string }
}

type Package = {
  name: string
  version: string
  license: string
  text?: string
}

const LICENSE_FILE = /^(licen[cs]e|copying|notice)(\.(md|txt))?$/i

const readManifest = (dir: string): Manifest =>
  JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')) as Manifest

const packageRoot = (id: string) => {
  const file = id.split('?')[0].replace(/^\0/, '')
  const marker = `${path.sep}node_modules${path.sep}`
  const at = file.lastIndexOf(marker)
  if (at < 0) {
    return undefined
  }
  const rest = file.slice(at + marker.length).split(path.sep)
  const depth = rest[0].startsWith('@') ? 2 : 1
  return file.slice(0, at + marker.length) + rest.slice(0, depth).join(path.sep)
}

const readPackage = (dir: string): Package | undefined => {
  if (!existsSync(path.join(dir, 'package.json'))) {
    return undefined
  }
  const manifest = readManifest(dir)
  const files = readdirSync(dir).filter((file) => LICENSE_FILE.test(file))
  const text = files
    .map((file) => readFileSync(path.join(dir, file), 'utf8').trim())
    .join('\n\n')
  return {
    name: manifest.name ?? path.basename(dir),
    version: manifest.version ?? '',
    license: manifest.license ?? 'UNKNOWN',
    text: text || undefined,
  }
}

const sourceUrl = (manifest: Manifest) => {
  const repository =
    typeof manifest.repository === 'string'
      ? { url: manifest.repository }
      : (manifest.repository ?? {})
  if (!repository.url) {
    return undefined
  }
  const url = repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
  const ref = process.env.CONSOLE_ADDONS_SOURCE_REF ?? 'main'
  return [url, 'tree', ref, repository.directory]
    .filter((part) => part)
    .join('/')
}

const comment = (lines: string[]) =>
  `/*!\n${lines
    .join('\n')
    .replaceAll('*/', '*\\/')
    .split('\n')
    .map((line) => (line ? ` * ${line}` : ' *'))
    .join('\n')}\n */\n`

export const licenseNotices = (root = process.cwd()): Plugin => ({
  name: 'keycloak-console-addons-license-notices',
  apply: 'build',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const own = readManifest(root)
    const source = sourceUrl(own)
    const header = [
      `${own.name ?? path.basename(root)} | ${own.license ?? 'UNKNOWN'}`,
      ...(source ? [`Source: ${source}`] : []),
    ]

    for (const output of Object.values(bundle)) {
      if (output.type !== 'chunk') {
        continue
      }
      const packages = new Map<string, Package>()
      const seen = new Set<string>()
      for (const id of output.moduleIds) {
        const dir = packageRoot(id)
        if (dir && !seen.has(dir)) {
          seen.add(dir)
          const found = readPackage(dir)
          if (found) {
            packages.set(`${found.name}@${found.version}`, found)
          }
        }
      }

      const notices = [...packages.values()]
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((entry) => [
          '',
          `${entry.name}@${entry.version} | ${entry.license}`,
          ...(entry.text ? ['', entry.text] : []),
        ])

      output.code =
        comment(
          notices.length ? [...header, '', 'Includes:', ...notices] : header,
        ) + output.code
    }
  },
})
