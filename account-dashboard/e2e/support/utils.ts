import { User } from '../types'

export const byTestId = (testId: string) => cy.get(`[data-testid="${testId}"]`)

export const signIn = (fixture = 'user.json') => {
  cy.fixture(fixture).then((user: User) => {
    cy.get('#username', { timeout: 30000 })
      .should('be.enabled')
      .type(user.username)
    cy.get('#password').type(user.password, { log: false })
    cy.get('#kc-login').click()
  })
}

export const putConfig = (
  change: (config: Record<string, any>) => void = () => {},
) => {
  cy.fixture('user.json').then((user: User) => {
    cy.request({
      method: 'POST',
      url: '/realms/e2e/protocol/openid-connect/token',
      form: true,
      body: {
        client_id: 'admin-cli',
        grant_type: 'password',
        username: user.username,
        password: user.password,
      },
      log: false,
    }).then(({ body }) => {
      cy.fixture('config.json').then((config) => {
        change(config)
        cy.request({
          method: 'PUT',
          url: '/admin/realms/e2e/account-dashboard/config',
          headers: { Authorization: `Bearer ${body.access_token}` },
          body: config,
        })
      })
    })
  })
}

export const accountNav = () => cy.get('nav.pf-v5-c-nav').first()
export const adminNav = () => cy.get('.keycloak__page_nav__nav nav')
export const card = (id: string) => byTestId(`account-dashboard-card-${id}`)
export const cards = () => cy.get('[data-testid^="account-dashboard-card-"]')
export const appRow = (id: string) =>
  byTestId(`account-dashboard-app-${id}-row`)
export const groupRow = (name: string) =>
  byTestId(`account-dashboard-group-${name}-row`)
export const toast = (variant: 'success' | 'danger') =>
  byTestId(`alert-${variant}`)
