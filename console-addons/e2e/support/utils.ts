import { User } from '../types'

export const signIn = (fixture = 'user.json') => {
  cy.fixture(fixture).then((user: User) => {
    cy.get('#username', { timeout: 30000 })
      .should('be.enabled')
      .type(user.username)
    cy.get('#password').type(user.password, { log: false })
    cy.get('#kc-login').click()
  })
}

export const adminNav = () => cy.get('.keycloak__page_nav__nav nav')

export const examplesNav = () =>
  cy.get('[data-testid=console-addons-nav-examplesGroup]')

export const navLink = (id: string) =>
  cy.get(`[data-testid=console-addons-nav-link-${id}]`)
