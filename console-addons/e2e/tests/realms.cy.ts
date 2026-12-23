import { User } from '../types'
import { examplesNav, navLink, signIn } from '../support/utils'

const MARKER = 'set-for-e2e-theme'

const azp = (authorization?: string | string[]) => {
  const token = String(authorization ?? '').replace(/^Bearer /, '')
  const payload = token.split('.')[1] ?? ''
  try {
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).azp
  } catch {
    return undefined
  }
}

const aliasAddonsRequest = (path: string, alias: string) =>
  cy.intercept('GET', path, (request) => {
    if (azp(request.headers.authorization) === 'console-addons-admin') {
      request.alias = alias
    }
  })

describe('a realm managed from the master realm', () => {
  before(() => {
    cy.fixture('admin.json').then((admin: User) => {
      cy.request({
        method: 'POST',
        url: '/realms/master/protocol/openid-connect/token',
        form: true,
        log: false,
        body: {
          grant_type: 'password',
          client_id: 'admin-cli',
          username: admin.username,
          password: admin.password,
        },
      }).then(({ body: { access_token } }) => {
        const auth = { bearer: access_token }

        cy.request({
          method: 'PUT',
          url: '/admin/realms/master',
          auth,
          body: { adminTheme: 'keycloak-console-addons' },
        })

        cy.request({
          method: 'POST',
          url: '/admin/realms/master/clients',
          auth,
          failOnStatusCode: false,
          body: {
            clientId: 'console-addons-admin',
            defaultClientScopes: [
              'basic',
              'roles',
              'web-origins',
              'profile',
              'email',
              'acr',
              'kc-admin-api',
            ],
            name: 'Console addons admin',
            publicClient: true,
            standardFlowEnabled: true,
            directAccessGrantsEnabled: false,
            rootUrl: '${authBaseUrl}',
            redirectUris: ['/realms/master/console-addons/silent-check-sso'],
            webOrigins: ['+'],
            attributes: { 'pkce.code.challenge.method': 'S256' },
          },
        })
          .its('status')
          .should('be.oneOf', [201, 409])

        cy.request({ url: '/admin/realms/e2e-theme', auth }).then(
          ({ body: realm }) => {
            cy.request({
              method: 'PUT',
              url: '/admin/realms/e2e-theme',
              auth,
              body: {
                attributes: {
                  ...realm.attributes,
                  'example-react-shared.config': JSON.stringify({
                    enabled: true,
                    marker: MARKER,
                  }),
                },
              },
            })
          },
        )
      })
    })
  })

  beforeEach(() => {
    cy.visit('/admin/master/console/')
    signIn('admin.json')
    examplesNav().should('exist')
  })

  it('opens an extension page of e2e-theme and fetches from that realm', () => {
    aliasAddonsRequest('/admin/realms/e2e-theme', 'realm')

    cy.visit('/admin/master/console/#/e2e-theme/react-shared')

    cy.wait('@realm').its('response.statusCode').should('eq', 200)
    navLink('react-shared').should(
      'have.attr',
      'href',
      '#/e2e-theme/react-shared',
    )
    cy.get('[data-testid=react-shared-console]').should('have.text', 'admin')
    cy.get('[data-testid=react-shared-user]').should('have.text', 'admin')
    cy.get('[data-testid=react-shared-header-enabled]')
      .should('not.be.disabled')
      .and('be.checked')

    cy.get('[data-testid=react-shared-tab-json-editor]').click()

    cy.location('hash').should('eq', '#/e2e-theme/react-shared/json-editor')
    cy.get('[data-testid=react-shared-json-editor] textarea').should(
      'contain.value',
      MARKER,
    )
  })

  it('renders no extension page for an unknown realm', () => {
    aliasAddonsRequest('/admin/realms/no-such-realm', 'unknown')

    cy.visit('/admin/master/console/#/no-such-realm/vue')

    cy.wait('@unknown')
      .its('response.statusCode')
      .should('be.oneOf', [403, 404])
    cy.get('[data-testid=vue]').should('not.exist')
    cy.get('#kc-main-content-page-container').should(
      'not.have.attr',
      'data-console-addons',
    )
  })
})
