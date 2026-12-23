import { byTestId, putConfig, signIn } from '../support/utils'

const roles = 'template-custom-roles'
const modal = 'custom-role-modal'

describe('roles', () => {
  beforeEach(() => putConfig())

  it('creates, edits and deletes a custom role', () => {
    cy.visit('/admin/e2e/console/#/e2e/template/roles')
    signIn()

    byTestId(`${roles}-create`).click()
    byTestId(`${modal}-name`).type('helpdesk')
    byTestId(`${modal}-description`).type('The helpdesk')
    byTestId(`${modal}-role-user-read`).check()
    byTestId(`${modal}-role-admin-read`).should('exist')
    byTestId(`${modal}-role-user-notice-staff`).should('exist')
    byTestId(`${modal}-save`).click()

    byTestId(`${roles}-row-custom-helpdesk`)
      .should('contain.text', 'The helpdesk')
      .and('contain.text', 'user-read')

    byTestId(`${roles}-edit-custom-helpdesk`).click()
    byTestId(`${modal}-name`).should('be.disabled')
    byTestId(`${modal}-role-admin-read`).check()
    byTestId(`${modal}-save`).click()
    byTestId(`${roles}-row-custom-helpdesk`).should(
      'contain.text',
      'admin-read',
    )

    byTestId(`${roles}-delete-custom-helpdesk`).click()
    byTestId(`${roles}-delete-modal-confirm`).click()
    byTestId(`${roles}-row-custom-helpdesk`).should('not.exist')
  })

  it('creates the client after confirmation when it is missing', () => {
    cy.visit('/admin/fresh/console/#/fresh/template/roles')
    signIn()
    byTestId(`${roles}-no-client`).should(
      'contain.text',
      'Enable the extension to manage its roles.',
    )

    byTestId('template-enabled').check({ force: true })
    byTestId('template-create-client').should('contain.text', 'addon-template')
    byTestId('template-create-client-confirm').click()
    byTestId('alert-success').should('contain.text', 'The template is on')

    cy.reload()
    byTestId(`${roles}-create`).should('exist')
  })

  it('tells that the client stays when turned off', () => {
    cy.visit('/admin/e2e/console/#/e2e/template')
    signIn()
    byTestId('template-enabled').uncheck({ force: true })
    byTestId('template-keep-client').should(
      'contain.text',
      'The client addon-template and its roles stay.',
    )
  })
})
