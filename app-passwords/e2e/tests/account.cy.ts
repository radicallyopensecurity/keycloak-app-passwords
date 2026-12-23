import {
  deletePasswords,
  generatedPassword,
  putConfig,
  row,
  signIn,
  testId,
} from '../support/utils'

describe('account console', () => {
  beforeEach(() => {
    putConfig()
    deletePasswords()

    cy.visit('/realms/e2e/account/')

    signIn()

    cy.contains('a', 'App passwords').click()
    testId('app-passwords-list').should('exist')
  })

  it('lists the app passwords the user may have', () => {
    testId('app-passwords-row-emailPassword-label').should('have.text', 'Mail')
    testId('app-passwords-row-emailPassword-created').should(
      'have.text',
      'Not created',
    )
    testId('app-passwords-row-smsPassword-created').should(
      'have.text',
      'Not created',
    )
  })

  it('shows a generated password once', () => {
    testId('app-passwords-row-emailPassword-generate').click()

    testId('app-passwords-generated').should(
      'contain.text',
      'Your Mail Password',
    )

    generatedPassword().invoke('val').should('have.length', 32)

    testId('app-passwords-generated-clear').click()
    testId('app-passwords-generated').should('not.exist')

    testId('app-passwords-row-emailPassword-created')
      .should('contain.text', 'Created')
      .and('not.contain.text', 'Not created')
    testId('app-passwords-row-emailPassword-regenerate').should('exist')
  })

  it('regenerates and deletes a password after asking', () => {
    testId('app-passwords-row-smsPassword-generate').click()

    generatedPassword()
      .invoke('val')
      .then((first) => {
        testId('app-passwords-row-smsPassword-regenerate').click()
        testId('app-passwords-confirm')
          .closest('[role=dialog]')
          .should('contain.text', 'Regenerate SMS Password')
        testId('app-passwords-confirm-confirm').click()
        generatedPassword()
          .invoke('val')
          .should('have.length', 24)
          .and('not.eq', first)
      })

    testId('app-passwords-row-smsPassword-delete').click()
    testId('app-passwords-confirm-confirm').click()

    testId('app-passwords-row-smsPassword-created').should(
      'have.text',
      'Not created',
    )
  })

  it('is gone when app passwords are off', () => {
    putConfig((config) => {
      config.enabled = false
    })

    cy.reload()
    cy.get('nav.pf-v5-c-nav')
      .first()
      .should('contain.text', 'Account security')
      .and('not.contain.text', 'App passwords')
  })

  it('leaves out the passwords whose role the user lacks', () => {
    cy.clearAllCookies()

    deletePasswords('outsider.json')

    cy.visit('/realms/e2e/account/')

    signIn('outsider.json')

    cy.contains('a', 'App passwords').click()

    row('smsPassword').should('exist')
    row('emailPassword').should('not.exist')
  })

  it('gives a realm admin no password without its role', () => {
    cy.clearAllCookies()

    deletePasswords('manager.json')

    cy.visit('/realms/e2e/account/')

    signIn('manager.json')

    cy.contains('a', 'App passwords').click()

    row('smsPassword').should('exist')
    row('emailPassword').should('not.exist')
  })
})
