import {
  accountNav,
  adminNav,
  appRow,
  byTestId,
  card,
  groupRow,
  putConfig,
  signIn,
  toast,
} from '../support/utils'

describe('admin console', () => {
  beforeEach(() => {
    putConfig()
    cy.visit('/admin/e2e/console/')
    signIn()
    adminNav().contains('a', 'Account Dashboard').click()
    cy.location('hash').should('eq', '#/e2e/account-dashboard')
  })

  it('lists the apps and groups with their kinds', () => {
    byTestId('account-dashboard-group-communication-kind').should(
      'contain.text',
      'Group',
    )
    byTestId('account-dashboard-app-mail-kind').should('contain.text', 'Custom')
    byTestId('account-dashboard-app-mail-access').should(
      'contain.text',
      'user-app-mail-read',
    )
    byTestId('account-dashboard-app-wiki-kind').should('contain.text', 'Client')
    byTestId('account-dashboard-app-wiki-access').should(
      'contain.text',
      'wiki reader',
    )
    byTestId('account-dashboard-app-docs-access').should(
      'contain.text',
      'user-read',
    )

    cy.log('The preview draws every app')
    byTestId('account-dashboard-preview').click()
    card('mail').should('exist')
    card('wiki').should('exist')
  })

  it('adds an app that the account console then shows', () => {
    byTestId('account-dashboard-add-app').click()
    byTestId('account-dashboard-app-modal-type').select('custom')
    byTestId('account-dashboard-app-modal-id').type('chat')
    byTestId('account-dashboard-app-modal-name').type('Chat')
    byTestId('account-dashboard-app-modal-url').type('https://chat.example.com')
    byTestId('account-dashboard-app-modal-description').type('Talk to the team')
    byTestId('account-dashboard-app-modal-category').select('Communication')
    byTestId('account-dashboard-app-modal-restricted-help').should(
      'contain.text',
      'user-read',
    )
    byTestId('account-dashboard-app-modal-save').click()
    toast('success').should('contain.text', 'Saved')
    appRow('chat').should('exist')

    cy.visit('/realms/e2e/account/')
    card('chat')
      .should('have.attr', 'href', 'https://chat.example.com')
      .and('contain.text', 'Talk to the team')
  })

  it('restricts a group to its own role', () => {
    byTestId('account-dashboard-group-documents-edit').click()
    byTestId('account-dashboard-group-modal-id').type('documents')
    byTestId('account-dashboard-group-modal-restricted').check({ force: true })
    byTestId('account-dashboard-group-modal-restricted-help').should(
      'contain.text',
      'user-group-documents-read',
    )
    byTestId('account-dashboard-group-modal-save').click()
    toast('success').should('contain.text', 'Saved')
    byTestId('account-dashboard-app-docs-access').should(
      'contain.text',
      'user-group-documents-read',
    )

    cy.visit('/realms/e2e/account/')
    card('mail').should('exist')
    card('docs').should('not.exist')
  })

  it('previews the dashboard as a group sees it', () => {
    byTestId('account-dashboard-preview').click()
    card('docs').should('exist')

    byTestId('account-dashboard-preview-group').select('/mail/user')
    card('mail').should('exist')
    card('docs').should('not.exist')
    card('wiki').should('not.exist')

    byTestId('account-dashboard-preview-group').select('All apps')
    card('docs').should('exist')
  })

  it('saves the settings', () => {
    byTestId('account-dashboard-tab-settings').click()
    cy.location('hash').should('eq', '#/e2e/account-dashboard/settings')
    byTestId('account-dashboard-setting-showDescription').uncheck({
      force: true,
    })
    byTestId('account-dashboard-settings-save').click()
    toast('success').should('contain.text', 'Saved')

    cy.visit('/realms/e2e/account/')
    card('mail').should('exist').and('not.contain.text', 'Webmail')
  })

  it('refuses JSON that does not parse', () => {
    byTestId('account-dashboard-tab-json-editor').click()
    cy.location('hash').should('eq', '#/e2e/account-dashboard/json-editor')
    byTestId('account-dashboard-json-editor-editor')
      .find('textarea')
      .should('contain.value', '"Communication"')
      .type('{end}x', { force: true })
    byTestId('account-dashboard-json-editor-save').click()
    toast('danger').should('contain.text', 'the JSON does not parse')
  })

  it('bundles roles in a custom role', () => {
    byTestId('account-dashboard-tab-roles').click()
    cy.location('hash').should('eq', '#/e2e/account-dashboard/roles')

    byTestId('account-dashboard-custom-roles-create').click()
    byTestId('custom-role-modal-role-admin-write').should('exist')
    byTestId('custom-role-modal-role-user-app-mail-read').should('exist')
    byTestId('custom-role-modal-name').type('staff')
    byTestId('custom-role-modal-role-user-read').check({ force: true })
    byTestId('custom-role-modal-save').click()
    toast('success').should('contain.text', 'Custom role saved')
    byTestId('account-dashboard-custom-roles-row-custom-staff').should(
      'contain.text',
      'user-read',
    )
    byTestId('account-dashboard-custom-roles-delete-custom-staff').click()
    byTestId('account-dashboard-custom-roles-delete-modal-confirm').click()
    toast('success').should('contain.text', 'Custom role deleted')
    byTestId('account-dashboard-custom-roles-empty').should('exist')
  })

  it('asks before turning the dashboard off', () => {
    byTestId('account-dashboard-enabled')
      .should('not.be.disabled')
      .and('be.checked')
      .uncheck({ force: true })
    byTestId('account-dashboard-keep-client').should(
      'contain.text',
      'The client addon-account-dashboard and its roles stay.',
    )
    byTestId('account-dashboard-disable-modal-confirm').click()
    toast('success').should('contain.text', 'The dashboard is off')
    byTestId('account-dashboard-enabled').should('not.be.checked')

    cy.visit('/realms/e2e/account/')
    accountNav()
      .should('contain.text', 'Account security')
      .and('not.contain.text', 'Dashboard')
  })
})

describe('admin console with read access', () => {
  beforeEach(() => {
    putConfig()
    cy.visit('/admin/e2e/console/')
    signIn('reader.json')
    adminNav().contains('a', 'Account Dashboard').click()
  })

  it('shows the apps without changing them', () => {
    byTestId('account-dashboard-app-mail-access').should(
      'contain.text',
      'user-app-mail-read',
    )
    byTestId('account-dashboard-add-app').should('not.exist')
    byTestId('account-dashboard-app-mail-edit').should('not.exist')
    groupRow('communication').should('exist')
    byTestId('account-dashboard-enabled').should('be.disabled')
  })

  it('opens the JSON editor without a save button', () => {
    byTestId('account-dashboard-tab-json-editor').click()
    byTestId('account-dashboard-json-editor-editor')
      .find('textarea')
      .should('contain.value', '"Communication"')
    byTestId('account-dashboard-json-editor-save').should('not.exist')
  })
})
