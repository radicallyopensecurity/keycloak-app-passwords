import type { User } from '../types'
import { examplesNav, navLink, signIn } from '../support/utils'

const REALM = 'e2e-missing-client'

const deleteClients = () => {
  cy.fixture('user.json').then((user: User) => {
    cy.request({
      method: 'POST',
      url: `/realms/${REALM}/protocol/openid-connect/token`,
      form: true,
      body: {
        client_id: 'admin-cli',
        grant_type: 'password',
        username: user.username,
        password: user.password,
      },
      log: false,
    }).then(({ body }) => {
      const headers = { Authorization: `Bearer ${body.access_token}` }
      for (const clientId of ['console-addons', 'console-addons-admin']) {
        cy.request({
          url: `/admin/realms/${REALM}/clients?clientId=${clientId}`,
          headers,
        }).then(({ body: clients }) => {
          for (const client of clients) {
            cy.request({
              method: 'DELETE',
              url: `/admin/realms/${REALM}/clients/${client.id}`,
              headers,
            })
          }
        })
      }
    })
  })
}

describe('the console-addons clients', () => {
  it('are created in a realm that has none', () => {
    cy.visit(`/realms/${REALM}/account/content/vue`)
    signIn()
    cy.get('[data-testid=vue]').should('exist')
    cy.get('[data-testid=console-addons-missing-client]').should('not.exist')
  })

  describe('once deleted', () => {
    before(() => deleteClients())

    it('keep the account menu and say the page cannot sign in', () => {
      cy.visit(`/realms/${REALM}/account/`)
      signIn()

      cy.get('nav.pf-v5-c-nav').should('contain.text', 'Account security')
      cy.contains('nav a', 'Vue').click()

      cy.location('pathname').should(
        'eq',
        `/realms/${REALM}/account/content/vue`,
      )
      cy.get('[data-testid=console-addons-missing-client-title]').should(
        'have.text',
        'This page cannot sign in',
      )
      cy.get('[data-testid=console-addons-missing-client-description]').should(
        'contain.text',
        `a public client named console-addons in the realm ${REALM}`,
      )
      cy.get('[data-testid=vue]').should('not.exist')
    })

    it('keep the admin menu and say the page cannot sign in', () => {
      cy.visit(`/admin/${REALM}/console/`)
      signIn()

      examplesNav().should('exist')
      navLink('vue').click()

      cy.location('hash').should('eq', `#/${REALM}/vue`)
      cy.get('[data-testid=console-addons-missing-client-title]').should(
        'have.text',
        'This page cannot sign in',
      )
      cy.get('[data-testid=console-addons-missing-client-description]').should(
        'contain.text',
        `a public client named console-addons-admin in the realm ${REALM}`,
      )
      cy.get('[data-testid=vue]').should('not.exist')
    })
  })
})
