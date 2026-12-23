import {
  accountNav,
  byTestId,
  card,
  cards,
  putConfig,
  signIn,
} from '../support/utils'

describe('account console', () => {
  beforeEach(() => putConfig())

  it('opens on the dashboard with the apps the user may use', () => {
    cy.visit('/realms/e2e/account/')
    signIn()
    byTestId('account-dashboard-title').should('contain.text', 'Dashboard')

    card('mail')
      .should('have.attr', 'href', 'https://mail.example.com')
      .and('have.attr', 'target', '_blank')
    card('mail').should('contain.text', 'Webmail')
    card('docs').should('have.attr', 'href', 'https://docs.example.com')

    cy.log('A client app takes its name and link from the client')
    card('wiki')
      .should('have.attr', 'href', 'https://wiki.example.com')
      .and('contain.text', 'Wiki')

    cy.log('A client without a home URL is left out')
    cards().should('have.length', 3)
  })

  it('leaves out the apps whose roles the user lacks', () => {
    cy.visit('/realms/e2e/account/')
    signIn('outsider.json')
    card('docs').should('exist')
    card('mail').should('not.exist')
    card('wiki').should('not.exist')
    byTestId('account-dashboard-group-communication').should('not.exist')
  })

  it('gives a realm admin without a user role no dashboard', () => {
    cy.visit('/realms/e2e/account/')
    signIn('manager.json')
    accountNav()
      .should('contain.text', 'Account security')
      .and('not.contain.text', 'Dashboard')
  })

  it('folds a group of apps', () => {
    cy.visit('/realms/e2e/account/')
    signIn()
    byTestId('account-dashboard-group-documents-toggle')
      .should('have.attr', 'aria-expanded', 'true')
      .click()
    card('docs').should('not.exist')
    card('mail').should('exist')
    byTestId('account-dashboard-group-documents-toggle')
      .should('have.attr', 'aria-expanded', 'false')
      .click()
    card('docs').should('exist')
  })

  it('draws the cards as the settings say', () => {
    putConfig((config) => {
      config.settings.showDescription = false
      config.settings.collapsibleCategories = false
    })
    cy.visit('/realms/e2e/account/')
    signIn()
    card('mail').should('exist').and('not.contain.text', 'Webmail')
    byTestId('account-dashboard-group-documents').should('exist')
    byTestId('account-dashboard-group-documents-toggle').should('not.exist')
  })

  it('is gone when the dashboard is off', () => {
    putConfig((config) => {
      config.enabled = false
    })
    cy.visit('/realms/e2e/account/')
    signIn()
    accountNav()
      .should('contain.text', 'Account security')
      .and('not.contain.text', 'Dashboard')
    card('mail').should('not.exist')
  })
})
