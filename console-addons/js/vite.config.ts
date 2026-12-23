import { licenseNotices } from '@radicallyopensecurity/keycloak-console-addons/vite-plugin'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'

const files = (dir: string): string[] =>
  readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name)
      return statSync(path).isDirectory() ? files(path) : [path]
    })

const hash = createHash('sha256')
for (const file of [
  ...files('src'),
  ...files('public'),
  ...files('../../console-addons-js/src'),
  'package-lock.json',
]) {
  hash.update(file).update(readFileSync(file))
}
const build = hash.digest('hex').slice(0, 12)

const outDir =
  process.env.CONSOLE_ADDONS_OUT ??
  '../src/main/resources/theme-resources/resources/console-addons'
const theme = '../src/main/resources/theme/keycloak-console-addons'

export default defineConfig({
  plugins: [
    licenseNotices(),
    {
      name: 'versioned-entries',
      writeBundle() {
        writeFileSync(
          join(outDir, 'token.html'),
          readFileSync('public/token.html', 'utf8').replace(
            'token.js',
            `token.js?v=${build}`,
          ),
        )
        for (const name of ['account', 'admin']) {
          const file = join(theme, name, 'theme.properties')
          writeFileSync(
            file,
            readFileSync(file, 'utf8').replace(
              /^scripts=.*$/m,
              `scripts=console-addons/${name}.js?v=${build}`,
            ),
          )
        }
      },
    },
  ],
  resolve: { alias: { 'react-dom/client': 'react-dom' } },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    __BUILD__: JSON.stringify(build),
  },
  build: {
    outDir,
    emptyOutDir: true,
    target: 'es2022',
    minify: true,
    lib: {
      entry: {
        account: 'src/entries/account.ts',
        admin: 'src/entries/admin.ts',
        page: 'src/entries/page.tsx',
        token: 'src/entries/token.ts',
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom'],
      output: { chunkFileNames: '[name]-[hash].js' },
    },
  },
})
