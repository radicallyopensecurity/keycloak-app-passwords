import { examples } from '../support/examples'
import { signIn } from '../support/utils'

describe('account console', () => {
  beforeEach(() => {
    cy.visit('/realms/e2e/account/')
    signIn()
  })

  it('opens on the index page', () => {
    cy.location('pathname').should('eq', '/realms/e2e/account/content/vue')
    cy.get('[data-testid=vue-console]').should('have.text', 'account')
  })

  it('keeps the stock pages', () => {
    cy.contains('nav a', 'Personal info').click()
    cy.get('#firstName').should('have.value', 'E2E')
    cy.contains('nav', 'Account security').should('exist')
  })

  for (const { id, label } of examples) {
    it(`loads ${id} with its token and moves along its subpaths`, () => {
      cy.contains('nav a', label).click()

      cy.location('pathname').should('eq', `/realms/e2e/account/content/${id}`)
      cy.get(`[data-testid=${id}-console]`).should('have.text', 'account')
      cy.get(`[data-testid=${id}-user]`).should('have.text', 'e2e')
      cy.get(`[data-testid=${id}-subpath]`).should('have.text', '(root)')
      cy.get(`[data-testid=${id}-next]`).click()
      cy.get(`[data-testid=${id}-subpath]`).should('have.text', 'detail/42')

      cy.log('A reload keeps the subpath')

      cy.reload()

      cy.get(`[data-testid=${id}-subpath]`).should('have.text', 'detail/42')
    })
  }

  it("runs react-bundled on its own react, not the console's", () => {
    cy.visit('/realms/e2e/account/content/react-bundled')
    cy.get('[data-testid=react-bundled-version]')
      .invoke('text')
      .should('match', /^19\./)
  })
})
