import { adminNav, byTestId, signIn, toast } from '../support/utils'

describe('admin console in a realm without the client', () => {
  it('asks before creating the client and then manages its roles', () => {
    cy.visit('/admin/fresh/console/')
    signIn()
    adminNav().contains('a', 'Account Dashboard').click()

    byTestId('account-dashboard-enabled').should('not.be.checked')
    byTestId('account-dashboard-tab-roles').click()
    byTestId('account-dashboard-custom-roles-no-client').should(
      'contain.text',
      'Enable the extension to manage its roles.',
    )

    byTestId('account-dashboard-enabled').check({ force: true })
    byTestId('account-dashboard-create-client').should(
      'contain.text',
      'addon-account-dashboard',
    )
    byTestId('account-dashboard-create-client-cancel').click()
    byTestId('account-dashboard-enabled').should('not.be.checked')

    byTestId('account-dashboard-enabled').check({ force: true })
    byTestId('account-dashboard-create-client-confirm').click()
    toast('success').should('contain.text', 'The dashboard is on')
    byTestId('account-dashboard-enabled').should('be.checked')

    byTestId('account-dashboard-tab-roles').click()
    byTestId('account-dashboard-custom-roles-empty').should('exist')
  })
})
