import { examples } from '../support/examples'
import { adminNav, examplesNav, navLink, signIn } from '../support/utils'

describe('admin console', () => {
  beforeEach(() => {
    cy.visit('/admin/e2e/console/')
    signIn()
    examplesNav().should('exist')
  })

  it('keeps the stock pages', () => {
    adminNav().contains('a', 'Users').click()
    cy.contains('User list').should('exist')
    cy.contains('a', 'e2e').should('exist')
  })

  for (const { id } of examples) {
    it(`loads ${id} with its token and moves along its subpaths`, () => {
      navLink(id).click()

      cy.location('hash').should('eq', `#/e2e/${id}`)
      cy.get(`[data-testid=${id}-console]`).should('have.text', 'admin')
      cy.get(`[data-testid=${id}-user]`).should('have.text', 'e2e')
      cy.get(`[data-testid=${id}-next]`).click()
      cy.location('hash').should('eq', `#/e2e/${id}/detail/42`)
      cy.get(`[data-testid=${id}-subpath]`).should('have.text', 'detail/42')

      cy.log('Back to a stock page and forward again')

      adminNav().contains('a', 'Users').click()
      cy.contains('User list').should('exist')
      cy.get(`[data-testid=${id}]`).should('not.exist')

      cy.go('back')

      cy.get(`[data-testid=${id}-subpath]`).should('have.text', 'detail/42')
    })
  }

  it("turns react-shared's account page off from its json editor and on with its switch", () => {
    navLink('react-shared').click()

    cy.get('[data-testid=react-shared-tab-json-editor]').click()
    cy.location('hash').should('eq', '#/e2e/react-shared/json-editor')
    cy.get('[data-testid=react-shared-json-editor] textarea')
      .clear()
      .type('{{} "enabled": false }')
    cy.get('[data-testid=react-shared-json-save]').click()
    cy.get('[data-testid=alert-success]').should('exist')
    cy.get('[data-testid=react-shared-header-enabled]').should('not.be.checked')

    cy.log('The account console no longer lists it')
    cy.visit('/realms/e2e/account/')

    cy.get('nav.pf-v5-c-nav').should('contain.text', 'Account security')
    cy.get('nav.pf-v5-c-nav').should('not.contain.text', 'React, shared')

    cy.log('On again with the switch, which asks nothing')
    cy.visit('/admin/e2e/console/#/e2e/react-shared')

    cy.get('[data-testid=react-shared-header-enabled]')
      .should('not.be.disabled')
      .and('not.be.checked')
      .check({ force: true })
    cy.get('[data-testid=alert-success]').should('exist')
    cy.get('[data-testid=react-shared-header-enabled]').should('be.checked')

    cy.visit('/realms/e2e/account/')

    cy.get('nav.pf-v5-c-nav').should('contain.text', 'React, shared')
  })
})
