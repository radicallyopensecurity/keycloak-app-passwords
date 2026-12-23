import { adminNav, byTestId, putConfig, signIn } from '../support/utils'

describe('admin console', () => {
  beforeEach(() => putConfig())

  it('changes the greeting', () => {
    cy.visit('/admin/e2e/console/#/e2e/template')
    signIn()
    byTestId('template-greeting').clear().type('Hello there')
    byTestId('template-settings-save').click()
    byTestId('alert-success').should('exist')

    cy.visit('/realms/e2e/account/content/template')
    byTestId('template-greeting-title').should('have.text', 'Hello there')
  })

  it('lists the notices with their roles', () => {
    cy.visit('/admin/e2e/console/#/e2e/template/notices')
    signIn()
    byTestId('template-notice-role-staff').should(
      'have.text',
      'user-notice-staff',
    )
    byTestId('template-notice-role-maintenance').should(
      'have.text',
      'Everyone with the read role',
    )
  })

  it('shows a reader the settings without saving', () => {
    cy.visit('/admin/e2e/console/#/e2e/template')
    signIn('reader.json')
    byTestId('template-greeting').should('be.disabled')
    byTestId('template-settings-save').should('not.exist')
  })

  it('shows the page in the sidebar under Console Addons', () => {
    cy.visit('/admin/e2e/console/')
    signIn()
    adminNav().should('contain.text', 'Template')
  })
})
