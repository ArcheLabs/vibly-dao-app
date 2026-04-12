/// <reference types="cypress" />

/**
 * VibDAO E2E test helpers.
 *
 * All VibDAO pages live under the Shell layout and read server-side from
 * Postgres (populated by the indexer).  Client-side wallet interactions go
 * through window.ethereum.
 */

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Cypress {
        interface Chainable {
            /** Visit a VibDAO page, waiting for the Shell sidebar to be present. */
            visitVibDAO(path: string): Chainable<void>;
        }
    }
}

Cypress.Commands.add("visitVibDAO", (path: string) => {
    cy.visit(path);
    // Shell renders a sidebar <aside> with nav links – wait for it
    cy.get("aside.sidebar, nav.nav, nav a", { timeout: 20000 }).should("exist");
});

export { };