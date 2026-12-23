import { examplesNav, navLink, signIn } from '../support/utils'

describe('admin page access', () => {
  it('hides a page whose roles the admin lacks', () => {
    cy.visit('/admin/e2e/console/')
    signIn('viewer.json')

    examplesNav().should('exist')
    navLink('vue').should('exist')
    navLink('react-shared').should('not.exist')
  })

  it('shows a page to an admin with a role its prefix matches', () => {
    cy.visit('/admin/e2e/console/')
    signIn('viewer.json')

    navLink('react-bundled').should('have.attr', 'href', '#/e2e/react-bundled')
  })

  it('shows every page to an admin who can manage the realm', () => {
    cy.visit('/admin/e2e/console/')
    signIn('manager.json')

    navLink('react-shared').should('have.attr', 'href', '#/e2e/react-shared')
    navLink('react-bundled').should('have.attr', 'href', '#/e2e/react-bundled')
  })
})

describe('account page access', () => {
  it('shows a page to a user with its role through a group', () => {
    cy.visit('/realms/e2e/account/')
    signIn()

    cy.contains('nav a', 'React, bundled').should('exist')
  })

  it('hides it from a user who can manage the realm without the role', () => {
    cy.visit('/realms/e2e/account/')
    signIn('manager.json')

    cy.contains('nav a', 'Vue').should('exist')
    cy.get('nav.pf-v5-c-nav').should('not.contain.text', 'React, bundled')
  })
})
