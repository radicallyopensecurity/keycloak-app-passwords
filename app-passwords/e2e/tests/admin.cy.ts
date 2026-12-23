import {
  adminNav,
  deleteAddonClient,
  deleteCustomRoles,
  putConfig,
  restoreRoleMappings,
  row,
  saveConfig,
  signIn,
  testId,
} from '../support/utils'

const passwordRow = (name: string) =>
  testId(`app-passwords-password-row-${name}`)
const cell = (name: string, column: string) =>
  testId(`app-passwords-password-row-${name}-${column}`)
const modal = (part = '') =>
  testId(`app-passwords-password-modal${part ? `-${part}` : ''}`)
const customRole = (part: string) => testId(`custom-role-modal-${part}`)
const enabled = () => testId('app-passwords-enabled')

describe('admin console', () => {
  beforeEach(() => {
    putConfig()
    restoreRoleMappings()

    cy.visit('/admin/e2e/console/')

    signIn()
    adminNav().contains('a', 'App passwords').click()

    cy.location('hash').should('eq', '#/e2e/app-passwords')
  })

  it('lists the passwords with their length and the roles that grant them', () => {
    cell('emailPassword', 'name').should('have.text', 'Mail')
    cell('emailPassword', 'length').should('have.text', '32')
    cell('emailPassword', 'access').should('have.text', 'custom-email-password')

    cell('smsPassword', 'length').should('have.text', '24')
    cell('smsPassword', 'access').should('have.text', 'custom-sms-password')
  })

  it('adds a password, which stays hidden until the user profile has its attributes', () => {
    testId('app-passwords-add').click()

    modal('password').type('vpnPassword')
    modal('created').type('vpnPasswordCreated')
    modal('password-undeclared').should('contain.text', 'Missing vpnPassword.')
    modal('label').type('VPN')
    modal('length').type('40')
    modal('save').click()
    testId('alert-success').should('contain.text', 'Saved')

    cell('vpnPassword', 'length').should('have.text', '40')
    cell('vpnPassword', 'access').should('have.text', '')
    cell('vpnPassword', 'problem')
      .should('have.attr', 'aria-label')
      .and(
        'match',
        /^Missing from the user profile: vpnPassword, vpnPasswordCreated\./,
      )

    cell('emailPassword', 'problem').should('not.exist')

    cy.visit('/realms/e2e/account/')
    cy.contains('a', 'App passwords').click()

    row('emailPassword').should('exist')
    row('vpnPassword').should('not.exist')
  })

  it('removes a password after asking', () => {
    cell('smsPassword', 'remove').click()

    testId('app-passwords-delete-modal').should(
      'contain.text',
      'It is no longer granted by custom-sms-password',
    )
    testId('app-passwords-delete-modal-confirm').click()

    testId('alert-success').should('contain.text', 'Saved')
    passwordRow('smsPassword').should('not.exist')
  })

  it('refuses a password that cannot work', () => {
    cell('emailPassword', 'edit').click()

    modal('length').clear().type('8')
    modal('save').click()

    testId('alert-danger').should('contain.text', 'Could not save')
  })

  it('turns app passwords off after asking', () => {
    enabled().should('be.checked').and('not.be.disabled').click({ force: true })

    testId('app-passwords-keep-client').should(
      'contain.text',
      'The client addon-app-passwords and its roles stay.',
    )
    testId('app-passwords-disable-modal-confirm').click()

    testId('alert-success').should('contain.text', 'App passwords are off')

    cy.visit('/realms/e2e/account/')

    cy.get('nav.pf-v5-c-nav')
      .first()
      .should('contain.text', 'Account security')
      .and('not.contain.text', 'App passwords')
  })
})

describe('admin console roles tab', () => {
  beforeEach(() => {
    putConfig()
    deleteCustomRoles()

    cy.visit('/admin/e2e/console/')

    signIn()
    adminNav().contains('a', 'App passwords').click()
    testId('app-passwords-tab-roles').click()
  })

  afterEach(() => {
    restoreRoleMappings()
  })

  it('creates, edits and deletes a custom role', () => {
    testId('custom-roles-create').click()

    customRole('name').type('helpdesk')
    customRole('description').type('Help desk')
    customRole('role-admin-write').should('exist')
    customRole('grant-passwords-smsPassword').should('exist')
    customRole('role-admin-read').check()
    customRole('save').click()

    testId('alert-success').should('contain.text', 'Custom role saved')
    testId('custom-roles-row-custom-helpdesk')
      .should('contain.text', 'Help desk')
      .and('contain.text', 'admin-read')

    testId('custom-roles-edit-custom-helpdesk').click()
    customRole('name').should('be.disabled')
    customRole('grant-passwords-emailPassword').check()
    customRole('save').click()

    testId('custom-roles-grants-custom-helpdesk').should('have.text', 'Mail')

    testId('custom-roles-delete-custom-helpdesk').click()
    testId('custom-roles-delete-modal-confirm').click()

    testId('alert-success').should('contain.text', 'Custom role deleted')
    testId('custom-roles-empty').should('exist')
  })

  it('refuses a name that is not lower case', () => {
    testId('custom-roles-create').click()

    customRole('name').type('Help Desk')
    customRole('save').should('be.disabled')
  })
})

describe('admin console without the client', () => {
  beforeEach(() => {
    putConfig()
    deleteAddonClient()
    saveConfig((config) => {
      config.enabled = false
    })

    cy.visit('/admin/e2e/console/')

    signIn()
    adminNav().contains('a', 'App passwords').click()
  })

  afterEach(() => {
    saveConfig(undefined, true)
    putConfig()
    restoreRoleMappings()
  })

  it('asks before creating the client when turned on', () => {
    testId('app-passwords-tab-roles').click()
    testId('custom-roles-no-client').should('exist')

    enabled().click({ force: true })
    testId('create-client-modal').should('contain.text', 'addon-app-passwords')
    testId('create-client-modal-cancel').click()
    enabled().should('not.be.checked')

    enabled().click({ force: true })
    testId('create-client-modal-confirm').click()

    testId('alert-success').should('contain.text', 'App passwords are on')
    enabled().should('be.checked')
  })
})

describe('admin console with read access', () => {
  beforeEach(() => {
    putConfig()
    restoreRoleMappings()

    cy.visit('/admin/e2e/console/')

    signIn('reader.json')
    adminNav().contains('a', 'App passwords').click()
  })

  it('shows the passwords without changing them', () => {
    cell('emailPassword', 'access').should('have.text', 'custom-email-password')

    testId('app-passwords-add').should('not.exist')
    cell('emailPassword', 'edit').should('not.exist')
    enabled().should('be.disabled')
  })

  it('says why it cannot check the user profile', () => {
    testId('app-passwords-profile-forbidden').should(
      'contain.text',
      "Your roles don't allow checking user profiles",
    )
  })

  it('shows the custom roles without changing them', () => {
    testId('app-passwords-tab-roles').click()

    testId('custom-roles-row-custom-email-password').should('exist')
    testId('custom-roles-create').should('not.exist')
  })

  it('opens the JSON editor without a save button', () => {
    testId('app-passwords-tab-json-editor').click()

    testId('json-editor-editor')
      .find('textarea')
      .should('contain.value', 'emailPassword')
    testId('json-editor-save').should('not.exist')
  })
})
