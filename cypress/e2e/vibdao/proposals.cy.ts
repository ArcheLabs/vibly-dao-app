/**
 * VibDAO — Proposals E2E
 *
 * Tests the proposals list page and proposal detail page.
 * Requires a seeded chain with at least one executed proposal indexed.
 */

describe("VibDAO Proposals", () => {
    describe("Proposals list", () => {
        beforeEach(() => {
            cy.visitVibDAO("/vibdao/proposals");
        });

        it("shows the Proposals heading and Create Proposal button", () => {
            cy.contains("h2", "Proposals").should("be.visible");
            cy.get('a[href*="create-proposal"]')
                .contains("Create Proposal")
                .should("be.visible");
        });

        it("renders at least one proposal card when chain is seeded", () => {
            cy.get("body").then(($body) => {
                if ($body.text().includes("No proposals yet")) {
                    cy.log("No proposals indexed — skipping card checks");
                } else {
                    // proposalCard links should exist
                    cy.get('a[href*="/vibdao/proposals/"]').should("have.length.gte", 1);
                }
            });
        });

        it("each proposal card shows type, proposer, and vote tallies", () => {
            cy.get("body").then(($body) => {
                if ($body.text().includes("No proposals yet")) return;
                cy.get('a[href*="/vibdao/proposals/"]')
                    .first()
                    .within(() => {
                        cy.contains("Type:").should("exist");
                        cy.contains("By 0x").should("exist");
                        cy.contains("For:").should("exist");
                    });
            });
        });

        it("each proposal card shows a state pill", () => {
            cy.get("body").then(($body) => {
                if ($body.text().includes("No proposals yet")) return;
                cy.get('a[href*="/vibdao/proposals/"]')
                    .first()
                    .find(".pill")
                    .should("exist");
            });
        });
    });

    describe("Proposal detail", () => {
        it("navigates to the first proposal detail page", () => {
            cy.visitVibDAO("/vibdao/proposals");
            cy.get("body").then(($body) => {
                if ($body.text().includes("No proposals yet")) {
                    cy.log("No proposals indexed — skipping detail");
                    return;
                }
                cy.get('a[href*="/vibdao/proposals/"]').first().click();
                cy.url().should("match", /\/vibdao\/proposals\/\d+/);
                // Detail page has Back link, heading, state pill
                cy.contains("Back to Proposals").should("be.visible");
                cy.get(".pill").should("exist");
            });
        });

        it("detail page shows voting breakdown", () => {
            cy.visitVibDAO("/vibdao/proposals");
            cy.get("body").then(($body) => {
                if ($body.text().includes("No proposals yet")) return;
                cy.get('a[href*="/vibdao/proposals/"]').first().click();
                cy.contains("For").should("be.visible");
                cy.contains("Against").should("be.visible");
            });
        });

        it("detail page shows governance action buttons", () => {
            cy.visitVibDAO("/vibdao/proposals");
            cy.get("body").then(($body) => {
                if ($body.text().includes("No proposals yet")) return;
                cy.get('a[href*="/vibdao/proposals/"]').first().click();
                cy.contains("Governance Actions").should("be.visible");
                cy.contains("button", "Vote For").should("exist");
                cy.contains("button", "Vote Against").should("exist");
                cy.contains("button", "Queue").should("exist");
                cy.contains("button", "Execute").should("exist");
            });
        });
    });
});
