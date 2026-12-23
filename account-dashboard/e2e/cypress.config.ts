import { defineConfig } from 'cypress'

export default defineConfig({
  port: 8888,
  e2e: {
    baseUrl: process.env.KEYCLOAK_URL ?? 'http://localhost:8080',
    specPattern: 'tests/**/*.cy.ts',
    defaultCommandTimeout: 10000,
    supportFile: false,
    fixturesFolder: 'fixtures',
    screenshotsFolder: 'screenshots',
    viewportWidth: 1920,
    viewportHeight: 1080,
  },
})
