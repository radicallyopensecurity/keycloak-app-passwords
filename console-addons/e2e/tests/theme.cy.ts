import { navLink, signIn } from '../support/utils'

describe('a theme on top of keycloak-console-addons', () => {
  it('styles the account console and keeps its extension pages', () => {
    cy.visit('/realms/e2e-theme/account/')

    signIn()

    cy.get('.pf-v5-c-masthead').should(
      'have.css',
      'background-color',
      'rgb(30, 58, 95)',
    )
    cy.contains('nav a', 'React, shared').click()
    cy.get('[data-testid=react-shared-user]').should('have.text', 'e2e')
  })

  it('styles the admin console and keeps its extension pages', () => {
    cy.visit('/admin/e2e-theme/console/')

    signIn()

    cy.get('.pf-v5-c-masthead').should(
      'have.css',
      'background-color',
      'rgb(30, 58, 95)',
    )

    navLink('vue').click()

    cy.get('[data-testid=vue-user]').should('have.text', 'e2e')
  })
})
