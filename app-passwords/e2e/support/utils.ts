import { User } from '../types'

export const signIn = (fixture = 'user.json') => {
  cy.fixture(fixture).then((user: User) => {
    cy.get('#username', { timeout: 30000 })
      .should('be.enabled')
      .type(user.username)
    cy.get('#password').type(user.password, { log: false })
    cy.get('#kc-login').click()
  })
}

const token = (fixture = 'user.json') =>
  cy.fixture(fixture).then((user: User) =>
    cy
      .request({
        method: 'POST',
        url: '/realms/e2e/protocol/openid-connect/token',
        form: true,
        body: {
          client_id: 'admin-cli',
          grant_type: 'password',
          username: user.username,
          password: user.password,
        },
        log: false,
      })
      .then(({ body }) => body.access_token as string),
  )

export const saveConfig = (
  change: (config: Record<string, any>) => void = () => {},
  createClient = false,
) => {
  token().then((accessToken) => {
    cy.fixture('config.json').then((config) => {
      change(config)
      cy.request({
        method: 'PUT',
        url: `/admin/realms/e2e/app-password/config${createClient ? '?createClient=true' : ''}`,
        headers: { Authorization: `Bearer ${accessToken}` },
        body: config,
      })
    })
  })
}

export const putConfig = (
  change: (config: Record<string, any>) => void = () => {},
) => {
  token().then((accessToken) => {
    cy.fixture('config.json').then((config) => {
      change(config)
      cy.request({
        method: 'PUT',
        url: '/admin/realms/e2e/app-password/config',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: config,
      })
    })
  })
}

export const deletePasswords = (fixture = 'user.json') => {
  token(fixture).then((accessToken) => {
    // Only the default fixture belongs to the group with the email grant.
    const names =
      fixture === 'user.json'
        ? ['emailPassword', 'smsPassword']
        : ['smsPassword']
    for (const name of names) {
      cy.request({
        method: 'DELETE',
        url: '/realms/e2e/app-password',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: { name },
      })
        .its('status')
        .should('eq', 204)
    }
  })
}

const ADMIN = '/admin/realms/e2e'
const CLIENT_ID = 'addon-app-passwords'

const addonClientId = (accessToken: string) =>
  cy
    .request({
      url: `${ADMIN}/clients?clientId=${CLIENT_ID}`,
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    .then(({ body }) => body[0]?.id as string | undefined)

export const deleteCustomRoles = () => {
  token().then((accessToken) => {
    cy.request({
      url: `${ADMIN}/console-addons/custom-roles/${CLIENT_ID}`,
      headers: { Authorization: `Bearer ${accessToken}` },
    }).then(({ body }) => {
      for (const role of body.roles as { name: string }[]) {
        cy.request({
          method: 'DELETE',
          url: `${ADMIN}/console-addons/custom-roles/${CLIENT_ID}/${role.name}`,
          headers: { Authorization: `Bearer ${accessToken}` },
        })
      }
    })
  })
}

export const deleteAddonClient = () => {
  token().then((accessToken) => {
    addonClientId(accessToken).then((id) => {
      if (id) {
        cy.request({
          method: 'DELETE',
          url: `${ADMIN}/clients/${id}`,
          headers: { Authorization: `Bearer ${accessToken}` },
        })
      }
    })
  })
}

const grant = (
  accessToken: string,
  path: string,
  client: string,
  role: string,
) =>
  cy
    .request({
      url: `${ADMIN}/clients/${client}/roles/${role}`,
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    .then(({ body }) =>
      cy.request({
        method: 'POST',
        url: `${ADMIN}/${path}/role-mappings/clients/${client}`,
        headers: { Authorization: `Bearer ${accessToken}` },
        body: [body],
      }),
    )

const GRANTS = {
  'custom-email-password': 'emailPassword',
  'custom-sms-password': 'smsPassword',
}

const ensureGrant = (
  accessToken: string,
  client: string,
  role: string,
  password: string,
) => {
  const body = { name: role, attributes: { 'grant.passwords': [password] } }
  cy.request({
    url: `${ADMIN}/clients/${client}/roles/${role}`,
    headers: { Authorization: `Bearer ${accessToken}` },
    failOnStatusCode: false,
  }).then(({ status }) =>
    cy.request({
      method: status === 404 ? 'POST' : 'PUT',
      url:
        status === 404
          ? `${ADMIN}/clients/${client}/roles`
          : `${ADMIN}/clients/${client}/roles/${role}`,
      headers: { Authorization: `Bearer ${accessToken}` },
      body,
    }),
  )
}

export const restoreRoleMappings = () => {
  token().then((accessToken) => {
    addonClientId(accessToken).then((client) => {
      for (const [role, password] of Object.entries(GRANTS)) {
        ensureGrant(accessToken, String(client), role, password)
      }
      cy.request({
        url: `${ADMIN}/groups?search=staff&exact=true`,
        headers: { Authorization: `Bearer ${accessToken}` },
      }).then(({ body }) =>
        grant(
          accessToken,
          `groups/${body[0].id}`,
          String(client),
          'custom-email-password',
        ),
      )
      cy.request({
        url: `${ADMIN}/users?username=reader&exact=true`,
        headers: { Authorization: `Bearer ${accessToken}` },
      }).then(({ body }) =>
        grant(accessToken, `users/${body[0].id}`, String(client), 'admin-read'),
      )
      for (const username of ['e2e', 'outsider', 'manager']) {
        cy.request({
          url: `${ADMIN}/users?username=${username}&exact=true`,
          headers: { Authorization: `Bearer ${accessToken}` },
        }).then(({ body }) =>
          grant(
            accessToken,
            `users/${body[0].id}`,
            String(client),
            'custom-sms-password',
          ),
        )
      }
    })
  })
}

export const adminNav = () => cy.get('.keycloak__page_nav__nav nav')
export const testId = (id: string) => cy.get(`[data-testid="${id}"]`)
export const row = (name: string) => testId(`app-passwords-row-${name}`)
export const generatedPassword = () => testId('app-passwords-value')
