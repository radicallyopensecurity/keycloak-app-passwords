import {
  accountNav,
  byTestId,
  notice,
  putConfig,
  signIn,
} from '../support/utils'

describe('account console', () => {
  beforeEach(() => putConfig())

  it('shows the greeting and the notices the user may see', () => {
    cy.visit('/realms/e2e/account/content/template')
    signIn()
    byTestId('template-greeting-title').should('have.text', 'Welcome')
    notice('maintenance').should('contain.text', 'Maintenance on Saturday.')
    notice('staff').should('contain.text', 'The staff meeting moved.')
  })

  it('leaves out the notices whose roles the user lacks', () => {
    cy.visit('/realms/e2e/account/content/template')
    signIn('outsider.json')
    notice('maintenance').should('exist')
    notice('staff').should('not.exist')
  })

  it('gives a realm admin without a user role no page', () => {
    cy.visit('/realms/e2e/account/')
    signIn('manager.json')
    accountNav()
      .should('contain.text', 'Account security')
      .and('not.contain.text', 'Template')
  })

  it('takes the page away when the template is off', () => {
    putConfig((config) => {
      config.enabled = false
    })
    cy.visit('/realms/e2e/account/')
    signIn()
    accountNav()
      .should('contain.text', 'Account security')
      .and('not.contain.text', 'Template')
  })
})
