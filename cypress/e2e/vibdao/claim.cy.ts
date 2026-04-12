/**
 * VibDAO — Claim page E2E
 *
 * Tests the /claim page: claim card rendering, claim rules sidebar,
 * and recent claims table.
 */

describe("VibDAO Claim", () => {
    beforeEach(() => {
        cy.visitVibDAO("/claim");
    });

    it("shows page header", () => {
        cy.contains("Claim").should("be.visible");
    });

    it("renders the Claim Rules sidebar", () => {
        cy.contains("Claim Rules").should("be.visible");
        cy.contains("Only the connected fellow address").should("be.visible");
    });

    it("renders the ClaimCard component", () => {
        // ClaimCard shows fellow status or a connect prompt
        cy.get("body").then(($body) => {
            const text = $body.text();
            const hasClaimUI =
                text.includes("Claim Salary") ||
                text.includes("Connect Wallet") ||
                text.includes("claimable") ||
                text.includes("Fellow Status") ||
                text.includes("Not a Fellow");
            expect(hasClaimUI).to.be.true;
        });
    });

    it("shows Recent Claims table", () => {
        cy.contains("Recent Claims").should("be.visible");
        cy.get("table").within(() => {
            cy.contains("th", "Member").should("exist");
            cy.contains("th", "Amount").should("exist");
            cy.contains("th", "Block").should("exist");
        });
    });

    it("shows claim rows when chain is seeded and fellow has claimed", () => {
        cy.get("body").then(($body) => {
            if ($body.find("table tbody tr").length > 0) {
                cy.get("table tbody tr").first().should("contain", "0x");
            } else {
                cy.log("No claims indexed yet");
            }
        });
    });
});
