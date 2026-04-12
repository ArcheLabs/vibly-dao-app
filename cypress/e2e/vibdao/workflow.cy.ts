/**
 * VibDAO — Full-chain workflow smoke test
 *
 * A single spec that walks through the entire read-only user journey:
 *   Dashboard → Proposals list → Proposal detail → Donate → Fellowship →
 *   Claim → Treasury → Create Proposal form.
 *
 * This mirrors the typical demo walkthrough and catches any page-load
 * regressions in a single run.
 */

describe("VibDAO Full Workflow Smoke Test", () => {
    it("walks the entire VibDAO UI", () => {
        // 1. Start at Dashboard
        cy.visitVibDAO("/vibdao");
        cy.contains("DAO Dashboard").should("be.visible");
        cy.get(".statCard strong, .statsGrid strong").should(
            "have.length.gte",
            4
        );

        // 2. Navigate to Proposals
        cy.get("nav a").contains("Proposals").click();
        cy.url().should("include", "/vibdao/proposals");
        cy.contains("h2", "Proposals").should("be.visible");

        // 3. If proposals exist, open the first one
        cy.get("body").then(($body) => {
            if (!$body.text().includes("No proposals yet")) {
                cy.get('a[href*="/vibdao/proposals/"]').first().click();
                cy.contains("Back to Proposals").should("be.visible");
                cy.contains("Governance Actions").should("be.visible");
                // Go back
                cy.contains("Back to Proposals").click();
            }
        });

        // 4. Navigate to Donate
        cy.get("nav a").contains("Donate").click();
        cy.url().should("include", "/donate");
        cy.contains("Donation Policy").should("be.visible");
        cy.get('input[type="number"]').should("exist");

        // 5. Navigate to Fellowship
        cy.get("nav a").contains("Fellows").click();
        cy.url().should("include", "/fellowship");
        cy.contains("Active Fellows").should("be.visible");
        cy.contains("h2", "Fellows").should("be.visible");

        // 6. Navigate to Claim
        cy.get("nav a").contains("Claim").click();
        cy.url().should("include", "/claim");
        cy.contains("Claim Rules").should("be.visible");
        cy.contains("Recent Claims").should("be.visible");

        // 7. Navigate to Treasury
        cy.get("nav a").contains("Treasury").click();
        cy.url().should("include", "/vibdao/treasury");
        cy.contains("Treasury Overview").should("be.visible");
        cy.contains("Total Donated").should("be.visible");

        // 8. Navigate to Create Proposal
        cy.get("nav a").contains("Create").click();
        cy.url().should("include", "/proposals/create-proposal");
        cy.contains("Create Proposal").should("be.visible");
        cy.get("select").should("exist");
    });
});
